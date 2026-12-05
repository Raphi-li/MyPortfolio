// The page-side half of the 3D character. The page only imports `CharacterStage` and must not depend on anything
// else in this folder.
//
// three.js, the model and the choreography runner are loaded with a dynamic import() after mount; this file and
// choreography.ts are all that reaches the initial bundle.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { choreography, fallbackBox, stageLayout } from "./choreography";
import type { CharacterEngine, Placement } from "./types";
import type { Director } from "./runtime";

export interface CharacterStageProps {
  /** Still render shown only when WebGL or the model is unavailable (never while loading). */
  fallbackSrc: string;
  /** Extra classes for the stage – the page sets the stacking order here (e.g. "z-30"). */
  className?: string;
  /** Accessible name of the button while the character is animated (it pauses). */
  pauseLabel: string;
  /** Accessible name of the button while the character is paused (it plays). */
  playLabel: string;
}

type Status = "loading" | "ready" | "failed";
type Box = { left: number; right: number; top: number; bottom: number };

/** The walk-in plays once per page load; later mounts (coming back to the page) start at rest. */
let walkInPlayed = false;

/** One window height. svh: the smallest one, so that the box is never taller than what a phone shows (see below). */
const STAGE_HEIGHT = "h-[100vh] supports-[height:100svh]:h-svh";

/** Controls the hover reveal reacts to. Not bare [tabindex]: focusable regions (the hobby book) are too large. */
const INTERACTIVE = 'a[href], button, input, select, textarea, summary, [role="button"], [role="tab"], [role="link"]';

const isDarkTheme = () => document.documentElement.classList.contains("dark");
const intersects = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function readPaused(): boolean {
  try {
    return window.sessionStorage.getItem(choreography.pausedStorageKey) === "1";
  } catch {
    return false; // storage blocked: the choice just does not survive a reload
  }
}

function storePaused(paused: boolean) {
  try {
    if (paused) window.sessionStorage.setItem(choreography.pausedStorageKey, "1");
    else window.sessionStorage.removeItem(choreography.pausedStorageKey);
  } catch {
    /* see readPaused */
  }
}

/**
 * The character: a decorative layer that never takes pointer events and is hidden from assistive technology (the
 * page provides the text alternative), plus one real control next to it, the pause / play button.
 *
 * Mount it once, as a direct part of the page inside a positioned ancestor that ends where the footer begins
 * (`<main>`), and before the page content so that the button comes early in the focus order.
 *
 * Layout: an absolutely positioned container covers that ancestor; at its end sits a box one window high with
 * `position: sticky; bottom: 0`. The browser keeps the box on the bottom window edge while the page scrolls and
 * pushes it up when the end of the container (the footer's upper edge) comes into the window – in the compositor,
 * in step with the scroll, also during elastic overscroll. No scroll-driven script is involved.
 * The box is 100svh high: with 100lvh / 100vh it would be taller than a phone's window while the browser toolbar
 * is showing and, being held inside its container at the top of the page, would hang out below the window edge.
 */
export function CharacterStage({ fallbackSrc, className = "", pauseLabel, playLabel }: CharacterStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const controlRef = useRef<{ setPaused(paused: boolean): void } | null>(null);
  /** Where the character is on the stage right now (engine), or where the still stands (rest layout). */
  const placementRef = useRef<() => Placement | null>(() => null);
  /** Re-check whether the character covers the focused / hovered control (set by the cover effect). */
  const recheckRef = useRef<() => void>(() => {});

  const [status, setStatus] = useState<Status>("loading");
  const [fadeIn, setFadeIn] = useState(false);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [paused, setPaused] = useState(readPaused);
  const pausedRef = useRef(paused);
  const reducedMotion = !!useReducedMotion();
  const riding = choreography.footer === "ride";

  // --- never in the way: fade for the focused control, turn translucent for the hovered one --------------------------
  useEffect(() => {
    let focusCovered = false;
    let hoverCovered = false;
    let hovered: Element | null = null;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    /** The character's box in the window: 0.3 body heights either side of its centre, head top to stage bottom. */
    const characterBox = (): Box | null => {
      const layer = layerRef.current;
      const p = placementRef.current();
      if (!layer || !p) return null;
      const r = layer.getBoundingClientRect();
      const reach = choreography.cover.reach * p.height;
      return { left: r.left + p.x - reach, right: r.left + p.x + reach, top: r.top + p.feetY - p.height, bottom: r.bottom };
    };
    const covers = (el: Element | null) => {
      if (!el || el === buttonRef.current) return false; // never for the pause button itself
      const box = characterBox();
      return box !== null && intersects(el.getBoundingClientRect(), box);
    };
    const keyboardFocus = (): Element | null => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      try {
        return el.matches(":focus-visible") ? el : null;
      } catch {
        return el; // no :focus-visible support: treat every focus as keyboard focus
      }
    };

    const apply = () => {
      const layer = layerRef.current;
      if (!layer) return;
      // WCAG 2.4.11: the element with keyboard focus is never hidden behind the character.
      layer.style.opacity = focusCovered ? "0" : hoverCovered ? String(choreography.cover.hoverOpacity) : "";
    };
    const check = () => {
      frame = 0;
      focusCovered = covers(keyboardFocus());
      hoverCovered = choreography.cover.revealOnHover && covers(hovered?.closest(INTERACTIVE) ?? null);
      apply();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    recheckRef.current = () => {
      if (keyboardFocus()) schedule(); // the engine calls this while the character walks in
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !finePointer.matches) return; // not on touch
      pointer = { x: event.clientX, y: event.clientY };
      hovered = event.target instanceof Element ? event.target : null; // the layer ignores pointer events
      schedule();
    };
    const onPointerGone = () => {
      pointer = null;
      hovered = null;
      schedule();
    };
    const onScrollOrResize = () => {
      // The page moved under a resting pointer: look up what is under it now. Once per frame, one hit test.
      if (pointer) hovered = document.elementFromPoint(pointer.x, pointer.y);
      if (pointer || keyboardFocus() || focusCovered) schedule();
    };

    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);
    if (choreography.cover.revealOnHover) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerGone);
    }
    return () => {
      cancelAnimationFrame(frame);
      recheckRef.current = () => {};
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      document.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerGone);
    };
  }, []);

  // --- engine ---------------------------------------------------------------------------------------------------------
  useEffect(() => {
    const stage = stageRef.current;
    const layer = layerRef.current;
    const host = canvasHostRef.current;
    if (!stage || !layer || !host) return;

    let cancelled = false;
    let engine: CharacterEngine | null = null;
    let director: Director | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let lastScroll = -Infinity;
    const abort = new AbortController();
    // Dev only: ?characterHold freezes the engine at its first frame so that it can be stepped by hand.
    const held = import.meta.env.DEV && new URLSearchParams(window.location.search).has("characterHold");

    setStatus("loading");
    /** Until the model is there (and if it never comes): nothing, or the still at rest. */
    const restPlacement = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      return w && h ? stageLayout(w, h).rest : null;
    };
    placementRef.current = () => null;

    const releaseEngine = () => {
      controlRef.current = null;
      director?.dispose();
      director = null;
      engine?.dispose(); // frees the GPU resources and the WebGL context
      engine = null;
      canvas?.remove();
      canvas = null;
    };

    const fail = () => {
      if (cancelled) return;
      releaseEngine();
      placementRef.current = restPlacement; // the still takes the resting place
      setStatus("failed");
      recheckRef.current();
    };

    const applyTheme = () => {
      if (!engine) return;
      const dark = isDarkTheme();
      engine.setTheme(dark ? "dark" : "light");
      engine.setShadowOpacity(dark ? choreography.shadowOpacity.dark : choreography.shadowOpacity.light);
      if (engine.isPaused()) engine.renderOnce();
    };

    const applySize = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === 0 || height === 0) return;
      setSize((s) => (s && s.width === width && s.height === height ? s : { width, height }));
      engine?.resize();
      director?.setViewport(width, height);
    };
    let sizeFrame = 0;
    const onResize = () => {
      if (!sizeFrame) {
        sizeFrame = requestAnimationFrame(() => {
          sizeFrame = 0;
          applySize();
        });
      }
    };

    const mayRun = () => !reducedMotion && !pausedRef.current && !document.hidden && !held;
    const onVisibility = () => {
      if (!engine) return;
      if (document.hidden) engine.pause();
      else if (mayRun()) engine.resume();
    };
    const onScroll = () => {
      lastScroll = performance.now();
    };

    /** The point target on screen, as an elevation seen from the character's shoulder; null = do not point. */
    const pointAim = () => {
      const target = document.querySelector(choreography.point.targetSelector);
      if (!engine || !target) return null;
      const box = target.getBoundingClientRect();
      const origin = layer.getBoundingClientRect();
      const inWindow =
        box.width > 0 &&
        box.bottom > choreography.headerPx &&
        box.top < Math.min(window.innerHeight, origin.bottom) &&
        box.right > 0 &&
        box.left < window.innerWidth;
      if (!inWindow) return null;
      const p = engine.getPlacement();
      const shoulderX = origin.left + p.x + engine.shoulder.x * p.height;
      const shoulderY = origin.top + p.feetY - engine.shoulder.y * p.height;
      const dx = shoulderX - (box.left + box.width / 2); // the arm points to the viewer's left
      const dy = shoulderY - (box.top + box.height / 2);
      if (dx <= 0) return null;
      const [min, max] = choreography.point.elevation;
      return { elevation: Math.min(max, Math.max(min, (Math.atan2(dy, dx) * 180) / Math.PI)) };
    };

    /** Has the visitor already scrolled past the hero? (The point target is the hero's main button.) */
    const pastHero = () => {
      const target = document.querySelector(choreography.point.targetSelector);
      return target
        ? target.getBoundingClientRect().bottom <= choreography.headerPx
        : window.scrollY > window.innerHeight;
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(stage);
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
    applySize();

    if (!("WebGL2RenderingContext" in window)) {
      fail();
    } else {
      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
      host.appendChild(canvas);
      const target = canvas;

      import("./runtime")
        .then(async (runtime) => {
          if (cancelled) return;
          const desktop = stage.clientWidth >= choreography.breakpoint;
          const created = await runtime.createCharacterEngine(target, {
            signal: abort.signal,
            maxPixelRatio: desktop ? choreography.maxPixelRatio.desktop : choreography.maxPixelRatio.mobile,
            onContextLost: fail,
          });
          if (cancelled) {
            created.dispose();
            return;
          }
          engine = created;
          applyTheme();

          const frozen = reducedMotion || pausedRef.current;
          const scrolledPast = pastHero();
          const walkIn = !frozen && !scrolledPast && !(choreography.intro.oncePerPageLoad && walkInPlayed);
          walkInPlayed = true; // also when it was skipped: no entrance later in this page load
          const made = runtime.createDirector(created, {
            width: stage.clientWidth,
            height: stage.clientHeight,
            start: walkIn ? "walk-in" : "rest",
            greet: choreography.intro.waveOnReturn && !scrolledPast,
            frozen,
            canGesture: () => performance.now() - lastScroll > choreography.idle.scrollQuietMs,
            pointAim,
          });
          director = made;
          placementRef.current = () => created.getPlacement();
          // While it crosses the page it can walk over the control that has keyboard focus.
          created.onTick(() => {
            if (made.phase === "enter" || made.phase === "arrive") recheckRef.current();
          });
          controlRef.current = {
            setPaused(next) {
              if (next) made.freeze();
              else {
                made.unfreeze();
                if (mayRun()) created.resume();
              }
              recheckRef.current();
            },
          };
          if (!mayRun()) created.pause();
          if (import.meta.env.DEV) {
            (window as unknown as Record<string, unknown>).__characterStage = { engine: created, director: made, pointAim };
          }
          // It walks in from outside the window at full opacity; when it is simply there, it fades in.
          setFadeIn(!walkIn);
          setStatus("ready");
          recheckRef.current();
        })
        .catch(() => {
          // Chunk or model not loadable, WebGL context refused; an abort (unmount) ends up here too and is ignored.
          fail();
        });
    }

    return () => {
      cancelled = true;
      abort.abort();
      cancelAnimationFrame(sizeFrame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
      placementRef.current = () => null;
      releaseEngine();
    };
  }, [reducedMotion]);

  const togglePaused = () => {
    const next = !paused;
    pausedRef.current = next; // read by the engine side before the next render
    setPaused(next);
    storePaused(next);
    controlRef.current?.setPaused(next);
  };

  const layout = size ? stageLayout(size.width, size.height) : null;
  const still = layout ? fallbackBox(layout) : null;
  // Nothing to pause when nothing moves: reduced motion, the fallback still, or before the model is there.
  const showButton = status === "ready" && !reducedMotion && layout !== null;

  // The decorative layer. Its opacity is driven from the cover effect above (style.opacity), not from React.
  const layer = (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden transition-opacity duration-150 ${
        riding ? "absolute inset-0" : `fixed inset-x-0 bottom-0 ${STAGE_HEIGHT} ${className}`
      }`}
    >
      {status === "failed" && still && (
        <img
          src={fallbackSrc}
          alt=""
          draggable={false}
          className="absolute max-w-none select-none animate-in fade-in duration-300"
          style={{ left: still.left, top: still.top, width: still.width, height: still.height }}
        />
      )}
      <div
        ref={canvasHostRef}
        className="absolute inset-0"
        style={{
          opacity: status === "ready" ? 1 : 0,
          transition: fadeIn ? `opacity ${choreography.intro.fadeInMs}ms ease` : "none",
        }}
      />
    </div>
  );

  return (
    <>
      {!riding && (choreography.footer === "front" ? createPortal(layer, document.body) : layer)}
      <div className={`pointer-events-none absolute inset-0 flex flex-col justify-end ${className}`}>
        <div ref={stageRef} className={`sticky bottom-0 w-full shrink-0 ${STAGE_HEIGHT}`}>
          {riding && layer}
          {showButton && layout && (
            <button
              ref={buttonRef}
              type="button"
              onClick={togglePaused}
              aria-label={paused ? playLabel : pauseLabel}
              className="pointer-events-auto absolute flex items-center justify-center rounded-full border border-[#d2d2d7] dark:border-[#424245] bg-white/80 dark:bg-black/80 backdrop-blur-xl text-[#5e5e63] dark:text-[#b8b8b8] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2 ring-offset-white dark:ring-offset-black"
              style={{
                left: layout.button.left,
                bottom: layout.button.bottom,
                width: layout.button.size,
                height: layout.button.size,
              }}
            >
              {paused ? (
                <Play size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
