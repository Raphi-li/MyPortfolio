// The page-side half of the 3D character. The page only imports `CharacterStage` and must not depend on anything
// else in this folder – except pause.ts, the pause choice that the button here sets and that the page's other endless
// animation (onepager/ScrollGlow) reads.
//
// three.js, the model and the choreography runner are loaded with a dynamic import() after mount; this file and
// choreography.ts are all that reaches the initial bundle.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { blockSink, choreography, fallbackBox, sinksInPlace, spotPlacement, stageLayout } from "./choreography";
import type { PageState, StageLayout } from "./choreography";
import type { CharacterEngine, Placement } from "./types";
import type { Director } from "./runtime";
import { setAnimationsPaused, useAnimationsPaused, useHasPausableAnimation } from "./pause";

export interface CharacterStageProps {
  /** Still render shown only when WebGL or the model is unavailable (never while loading). */
  fallbackSrc: string;
  /** Extra classes for the stage – the page sets the stacking order here (e.g. "z-30"). */
  className?: string;
  /** Accessible name of the button while the animations run (it pauses them). */
  pauseLabel: string;
  /** Accessible name of the button while the animations are paused (it resumes them). */
  playLabel: string;
}

type Status = "loading" | "ready" | "failed";
type Box = { left: number; right: number; top: number; bottom: number };

/** The walk-in plays once per page load; later mounts (coming back to the page) start at rest. */
let walkInPlayed = false;

/** One window height. svh: the smallest one, so that the box is never taller than what a phone shows (see below). */
const STAGE_HEIGHT = "h-[100vh] supports-[height:100svh]:h-svh";

const AT_REST: PageState = { spot: "rest", contactX: null, contactFloor: null };
const near = (a: number | null, b: number | null) => (a === null || b === null ? a === b : Math.abs(a - b) < 0.5);
const samePage = (a: PageState, b: PageState) =>
  a.spot === b.spot && near(a.contactX, b.contactX) && near(a.contactFloor, b.contactFloor);

/** Where the still stands: the character's place for `page`, drawn without the engine. */
function stillPlacementFor(layout: StageLayout, page: PageState): Placement {
  const at = spotPlacement(layout, page);
  // The sink keeps the head below the Contact block.
  return sinksInPlace(layout, page) ? { ...at, feetY: at.feetY + blockSink(layout, page, at) } : at;
}

const isDarkTheme = () => document.documentElement.classList.contains("dark");
const intersects = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * The character: a decorative layer that never takes pointer events and is hidden from assistive technology (the
 * page provides the text alternative), plus one real control next to it, the pause / play button. The button holds
 * the pause choice of the whole page (pause.ts): it stops the character and every other endless animation that has
 * registered there, and it shows as long as one of them can run.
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
 *
 * The page tells the character where to stand with data attributes only (choreography.contact). Desktop: when the
 * footer is reached (the end of the container comes into the window) it walks to the Contact place, under the block
 * `[data-character-contact]`. Phones: it comes up in its corner while that block is in the window and ducks while
 * `[data-character-duck]` is where it would stand; the button is fixed in the top right window corner. It never
 * stands in front of the Contact block.
 */
export function CharacterStage({ fallbackSrc, className = "", pauseLabel, playLabel }: CharacterStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const controlRef = useRef<{ setPaused(paused: boolean): void } | null>(null);
  /** Where the character is on the stage right now (engine), or where the still stands. */
  const placementRef = useRef<() => Placement | null>(() => null);
  /** Re-check whether the character covers the control with keyboard focus (set by the cover effect). */
  const recheckRef = useRef<() => void>(() => {});

  const [status, setStatus] = useState<Status>("loading");
  const [fadeIn, setFadeIn] = useState(false);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  /** Where the page wants the character; as state for the still, as a ref for everything that runs outside React. */
  const [page, setPage] = useState<PageState>(AT_REST);
  const pageRef = useRef<PageState>(AT_REST);
  const paused = useAnimationsPaused();
  const pausedRef = useRef(paused);
  const otherAnimation = useHasPausableAnimation();
  const reducedMotion = !!useReducedMotion();
  const riding = choreography.footer === "ride";

  // --- never in the way: hidden while the control with keyboard focus is behind it ---------------------------------
  useEffect(() => {
    let focusCovered = false;
    let frame = 0;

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

    const check = () => {
      frame = 0;
      focusCovered = covers(keyboardFocus());
      // WCAG 2.4.11: the element with keyboard focus is never hidden behind the character.
      if (layerRef.current) layerRef.current.style.opacity = focusCovered ? "0" : "";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const recheck = () => {
      if (keyboardFocus() || focusCovered) schedule();
    };
    recheckRef.current = recheck; // called while the character moves, and when it was moved

    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    window.addEventListener("scroll", recheck, { passive: true });
    window.addEventListener("resize", recheck);
    return () => {
      cancelAnimationFrame(frame);
      recheckRef.current = () => {};
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      window.removeEventListener("scroll", recheck);
      window.removeEventListener("resize", recheck);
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
    /** Until the model is there (and if it never comes): nothing, or the still where the page wants the character. */
    const stillPlacement = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      return w && h ? stillPlacementFor(stageLayout(w, h), pageRef.current) : null;
    };
    placementRef.current = () => null;

    // --- where the page wants the character ---------------------------------------------------------------------------
    let contactInView = false;
    /**
     * Read the page: footer reached (desktop)? Contact block at least half in the window (phones)? Where is the
     * block? Is a marked element (hobby pile) where the character would stand (phones)?
     */
    const readPage = (): PageState => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === 0 || height === 0) return pageRef.current;
      const c = choreography.contact;
      const layout = stageLayout(width, height);
      const origin = stage.getBoundingClientRect();
      const windowBottom = window.innerHeight;
      const block = document.querySelector(c.selector)?.getBoundingClientRect();
      const blockThere = !!block && block.width > 0 && block.height > 0;
      const contactX = blockThere ? block.left + block.width / 2 - origin.left : null;
      // Kept within the stage, so that it only changes (and is only passed on) while the block's end is in it.
      const floor = blockThere ? Math.min(height, Math.max(0, block.bottom - origin.top)) : null;

      /** The block only matters while it is in the window and above where the character stands (x from - to). */
      const near = (from: number, to: number, bottom: number) =>
        blockThere && block.top < bottom && block.left < origin.left + to && block.right > origin.left + from;

      if (layout.desktop) {
        // The footer is reached when the end of the container (<main>'s lower edge = the footer's upper edge)
        // is inside the window: from then on the browser pushes the sticky stage up.
        const container = stage.parentElement?.getBoundingClientRect();
        const footerPx = container ? windowBottom - container.bottom : 0;
        contactInView = false;
        const reach = choreography.cover.reach * layout.rest.height;
        const contactAt = spotPlacement(layout, { spot: "contact", contactX, contactFloor: null }).x;
        const blockNear = near(contactAt - reach, layout.rest.x + reach, Math.min(origin.bottom, windowBottom));
        return {
          spot: footerPx >= c.desktop.footerPx ? "contact" : "rest",
          contactX,
          contactFloor: blockNear ? floor : null,
        };
      }

      // Phones: up while the block is in the window; ducked while a marked element overlaps the box it would stand in.
      if (blockThere) {
        const visible = Math.min(block.bottom, windowBottom) - Math.max(block.top, 0);
        const share = c.mobile.visibleShare;
        contactInView = visible / block.height >= (contactInView ? share.leave : share.enter);
      } else {
        contactInView = false;
      }
      const spot: PageState["spot"] = contactInView ? "contact" : "rest";
      const p = spotPlacement(layout, { spot, contactX, contactFloor: null });
      const reach = choreography.cover.reach * p.height;
      const bottom = Math.min(origin.bottom, windowBottom);
      const standing: PageState = { spot, contactX, contactFloor: near(p.x - reach, p.x + reach, bottom) ? floor : null };
      const box: Box = {
        left: origin.left + p.x - reach,
        right: origin.left + p.x + reach,
        top: origin.top + p.feetY - p.height - c.duck.marginPx,
        bottom,
      };
      for (const element of document.querySelectorAll(c.duck.selector)) {
        const pile = element.getBoundingClientRect();
        if (pile.width > 0 && pile.height > 0 && intersects(pile, box)) return { ...standing, spot: "duck" };
      }
      return standing;
    };
    /** The engine side reads the ref; React only needs the page for the still (no re-render per scroll step). */
    let stillShown = false;
    const commitPage = (next: PageState) => {
      pageRef.current = next;
      if (stillShown) setPage((current) => (samePage(current, next) ? current : next));
      return next;
    };
    let pageFrame = 0;
    const updatePage = () => {
      pageFrame = 0;
      const next = readPage();
      if (samePage(next, pageRef.current)) return;
      commitPage(next);
      director?.setPage(next); // walks or slides there; frozen: it is there at once
      recheckRef.current();
    };
    const schedulePage = () => {
      if (!pageFrame) pageFrame = requestAnimationFrame(updatePage);
    };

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
      placementRef.current = stillPlacement; // the still takes the character's place
      stillShown = true;
      setPage(pageRef.current);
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
      const next = commitPage(readPage());
      director?.setViewport(width, height, next);
      recheckRef.current();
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
      schedulePage();
    };

    /** The point target on screen, as an elevation seen from the character's shoulder; null = do not point. */
    const pointAim = () => {
      const target = document.querySelector(choreography.point.targetSelector);
      if (!engine || !target) return null;
      const box = target.getBoundingClientRect();
      const origin = layer.getBoundingClientRect();
      const inWindow =
        box.width > 0 &&
        box.bottom > choreography.topInsetPx &&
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
        ? target.getBoundingClientRect().bottom <= choreography.topInsetPx
        : window.scrollY > window.innerHeight;
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(stage);
    // The container is as high as the page content: when that grows or shrinks, the marked elements have moved.
    const pageObserver = new ResizeObserver(schedulePage);
    if (stage.parentElement) pageObserver.observe(stage.parentElement);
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
          const startPage = commitPage(readPage());
          // No entrance when the page opens further down (e.g. on Contact): it is simply at its place there.
          const walkIn =
            !frozen &&
            !scrolledPast &&
            startPage.spot === "rest" &&
            !(choreography.intro.oncePerPageLoad && walkInPlayed);
          walkInPlayed = true; // also when it was skipped: no entrance later in this page load
          const made = runtime.createDirector(created, {
            width: stage.clientWidth,
            height: stage.clientHeight,
            start: walkIn ? "walk-in" : "rest",
            greet: choreography.intro.waveOnReturn && !scrolledPast && startPage.spot === "rest",
            frozen,
            page: startPage,
            canGesture: () => performance.now() - lastScroll > choreography.idle.scrollQuietMs,
            pointAim,
          });
          director = made;
          placementRef.current = () => created.getPlacement();
          // While it changes its place it can come to stand on the control that has keyboard focus.
          let wasMoving = false;
          created.onTick(() => {
            const moving = made.moving;
            if (moving || wasMoving) recheckRef.current();
            wasMoving = moving;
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
            (window as unknown as Record<string, unknown>).__characterStage = {
              engine: created,
              director: made,
              pointAim,
              page: () => pageRef.current,
            };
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
      cancelAnimationFrame(pageFrame);
      resizeObserver.disconnect();
      pageObserver.disconnect();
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
    setAnimationsPaused(next); // stored for the session; the page's other endless animations follow
    controlRef.current?.setPaused(next);
  };

  const layout = size ? stageLayout(size.width, size.height) : null;
  const still = layout ? fallbackBox(stillPlacementFor(layout, page)) : null;
  // Nothing to pause when nothing moves: under reduced motion, and – unless another endless animation of the page
  // can run (the background glow) – with the fallback still or before the model is there.
  const showButton = (status === "ready" || otherAnimation) && !reducedMotion && layout !== null;
  const button = layout?.button;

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
          {showButton && button && (
            <button
              ref={buttonRef}
              type="button"
              onClick={togglePaused}
              aria-label={paused ? playLabel : pauseLabel}
              className={`pointer-events-auto ${button.anchor === "window" ? "fixed" : "absolute"} scroll-m-0 flex items-center justify-center rounded-full border border-[#d2d2d7] dark:border-[#424245] bg-white/80 dark:bg-black/80 backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-white dark:[@media(prefers-reduced-transparency:reduce)]:bg-black [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none text-[#5e5e63] dark:text-[#b8b8b8] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2 ring-offset-white dark:ring-offset-black`}
              style={
                button.anchor === "window"
                  ? {
                      // Phones: the top right window corner. Fixed, so neither the browser toolbar (the stage is
                      // one small viewport high) nor the footer pushing the stage up moves it.
                      top: `calc(${button.top}px + env(safe-area-inset-top, 0px))`,
                      right: `calc(${button.right}px + env(safe-area-inset-right, 0px))`,
                      width: button.size,
                      height: button.size,
                    }
                  : { left: button.left, bottom: button.bottom, width: button.size, height: button.size }
              }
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
