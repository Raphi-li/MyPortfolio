// The page-side half of the 3D device layer. The project page imports only this file (and layout.ts /
// ProgressDots.tsx); three.js, the model loader and the meshopt decoder come in through ONE dynamic import() of
// ./runtime after mount, so the page's first paint never waits for them. What reaches the page's bundle: this file,
// choreography.ts (pure), timeline.ts (DOM reading), layout.ts, devices.ts (the device profiles; their model files are
// lazy imports of their own, fetched alongside the runtime), ProgressDots.tsx.
//
// Layers, bottom to top, in the page's one stacking context (Layout.tsx: <main> and the page wrapper form none; the
// <body> isolates, so z −1 / −2 still paint above the page colour):
//   page colour (<body>)
//   · phone stage backdrops on low windows, z −2 (DeviceChapter; where the stages are not sticky)
//   · glow, fixed, z −1 (desktop; phones: per stage backdrop): radial glow in the project colour, x follows the totem;
//     over a `data-device-glow="centre"` section (no device) in the middle of the window, on phones too
//   · [device layer while changing sides, desktop and low phone windows: z −1, after the glow in the DOM]
//   · page content: every text block, the stills; no fill anywhere between <body> and the text (transparent)
//   · ClickSpark sparks z 10 (desktop) · phone stage backdrops z 10 (page colour + glow; the text scrolls under them)
//   · [device layer while changing sides, phones with sticky stages: z 11]
//   · phone stages z 12 (heading column + spot, no fill)
//   · top fade z 20
//   · [device layer at rest, entering and leaving: z 30 – exactly where it was before]
//   · menu pill, switch pill z 40 · logo z 50 · skip link.
// The device layer (WebGL canvas, CSS contact shadow, desktop progress dots) is decoration: aria-hidden, no pointer
// events, nothing focusable – links and buttons under it stay clickable. Its z-index follows the choreography
// (layout.ts DEVICE_Z): while the totem changes sides it passes BEHIND the text, so the text stays readable on top;
// at rest it stands in its own column, clear of the text, and keeps z 30, above the top fade – below the fade the
// fade would wash out the top of the totem, which stands right under the logo row (phones: at the top of the stage).
// While the 3D layer is not running (loading / failed / off) the page shows its stills in the spots (each with its own
// contact shadow); the desktop dots are then drawn inside each spot (a portal), so they scroll with the still exactly.
//
// Hand-over stills → 3D: exactly one totem is visible at any time. When the 3D totem is at rest it covers its still,
// so the layer fades in over that one still while every other still is hidden at once; when it is not at rest
// (travelling, entering, leaving), or the scroll moves it off its rest during the fade, the layer takes over at once.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { useReducedMotion } from "motion/react";
import type { DeviceCrossing, DeviceId, DeviceScreen } from "../../../content/projects";
import { easeInOut, place, screensNear } from "./choreography";
import type { ChoreographyInput, DevicePlacement, TimelineItem } from "./choreography";
import { Timeline } from "./timeline";
import { deviceProfile, isBuiltDevice } from "./devices";
import {
  DEVICE_ATTR,
  DEVICE_FADE_HEIGHT_CLASS,
  DEVICE_VEIL_MASK,
  DEVICE_VEIL_RAMP,
  DEVICE_Z,
  DEVICE_DESKTOP_QUERY,
  DOTS_GAP_PX,
  GLOW_COLOR_CLASS,
  GLOW_GRADIENT,
  GLOW_HIDDEN_CLASS,
  PUCK_SLIDE,
  SCREEN_FADE_MS,
  SCREEN_FADE_REDUCED_MS,
  shadowPaint,
} from "./layout";
import { ProgressDots } from "./ProgressDots";
import type { DeviceEngine } from "./runtime";

export type DeviceStageStatus = "loading" | "ready" | "failed" | "off";

export interface DeviceStageProps {
  /** The prop to show (devices.ts; one that is not built: "off"). */
  device: DeviceId;
  /** How it changes sides (meta.crossing); default: the device's own (devices.ts). */
  crossing?: DeviceCrossing;
  /** The display pictures; index = `data-screen` of the spots. */
  screens: DeviceScreen[];
  /** Project colour (meta.color) for the glow. */
  color: string;
  /** The element with `data-device-root` (holds all chapters and gaps). */
  rootRef: RefObject<HTMLElement | null>;
  onStatusChange?: (status: DeviceStageStatus) => void;
}

/** Device pixel ratio cap, as the character's (character/choreography.ts maxPixelRatio). */
const MAX_PIXEL_RATIO = 2;
/** Fade of the device layer over the still it replaces (hand-over at rest). */
const HANDOVER_MS = 300;

/** The device layer: not shown yet · fading in over the still under it · shown. */
type Reveal = "hidden" | "fading" | "shown";

function subscribeDesktop(listener: () => void) {
  const query = window.matchMedia(DEVICE_DESKTOP_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const isDesktop = () => window.matchMedia(DEVICE_DESKTOP_QUERY).matches;

const isVisiblePlacement = (p: DevicePlacement | null) => !!p && p.visible && p.opacity > 0.02;
const isDarkTheme = () => document.documentElement.classList.contains("dark");

/** The top fade's veil on the device layer, 0 (none, no mask at all) … 1 (as the fade). */
function setVeil(layer: HTMLElement, veil: number) {
  const on = veil > 0;
  if (on) layer.style.setProperty("--veil", veil.toFixed(3));
  if (on === layer.hasAttribute("data-veil")) return;
  layer.toggleAttribute("data-veil", on);
  const style = layer.style;
  style.maskImage = style.webkitMaskImage = on ? DEVICE_VEIL_MASK.image : "";
  style.maskSize = style.webkitMaskSize = on ? DEVICE_VEIL_MASK.size : "";
  style.maskPosition = style.webkitMaskPosition = on ? DEVICE_VEIL_MASK.position : "";
  style.maskRepeat = style.webkitMaskRepeat = on ? DEVICE_VEIL_MASK.repeat : "";
  if (!on) style.removeProperty("--veil");
}

export function DeviceStage({ device, crossing: crossingProp, screens, color, rootRef, onStatusChange }: DeviceStageProps) {
  const reducedMotion = !!useReducedMotion();
  const desktop = useSyncExternalStore(subscribeDesktop, isDesktop, () => true);
  // Phones under reduced motion: no 3D – the stills per stage do the same job, without a GPU.
  const off = !isBuiltDevice(device) || screens.length === 0 || (!desktop && reducedMotion);
  const profile = deviceProfile(device);
  const crossing = crossingProp ?? profile.crossing;

  const [status, setStatus] = useState<DeviceStageStatus>(off ? "off" : "loading");
  const [reveal, setReveal] = useState<Reveal>("hidden");
  const [activeScreen, setActiveScreen] = useState(-1);
  const [spots, setSpots] = useState<HTMLElement[]>([]);

  const layerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const glowWrapRef = useRef<HTMLDivElement>(null);

  // Read by the frame loop (outside React).
  const engineRef = useRef<DeviceEngine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef({ desktop, reducedMotion, profile, crossing });
  modeRef.current = { desktop, reducedMotion, profile, crossing };
  const placementRef = useRef<DevicePlacement | null>(null);
  const itemsRef = useRef<TimelineItem[]>([]);
  const statusRef = useRef(status);
  statusRef.current = status;
  /** Collect the page again and update in the next frame (set by the loop effect). */
  const scheduleRef = useRef<() => void>(() => {});
  /** Update now, synchronously (set by the loop effect). */
  const updateNowRef = useRef<() => void>(() => {});
  /** Element of a timeline item (set by the loop effect). */
  const elementAtRef = useRef<(item: number) => HTMLElement | null>(() => null);
  /** A running hand-over: the timeline item whose still the layer fades in over, and how to end it now. */
  const handoverRef = useRef<{ item: number; finish: () => void } | null>(null);
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  useEffect(() => {
    onStatusRef.current?.(status);
  }, [status]);

  // --- frame loop: read the page, place the totem, move the layers ---------------------------------------------------
  useEffect(() => {
    let timeline: Timeline | null = null;
    let frame = 0;
    let wasVisible = false;
    /** Sections that keep the glow in the middle of the window (DEVICE_ATTR.glowCentre="centre"). */
    let glowCentres: HTMLElement[] = [];

    const ensureTimeline = () => {
      const root = rootRef.current;
      if (!root) return null;
      if (!timeline) timeline = new Timeline(root);
      return timeline;
    };

    const update = () => {
      frame = 0;
      const layer = layerRef.current;
      const t = ensureTimeline();
      if (!layer || !t) return;
      const { desktop: isDesk, reducedMotion: reduced, profile: prof, crossing: move } = modeRef.current;
      const items = t.read();
      const input: ChoreographyInput = {
        items,
        viewport: { width: layer.clientWidth, height: layer.clientHeight },
        desktop: isDesk,
        reducedMotion: reduced,
        crossing: move,
        restAngles: prof.restAngles,
        ...(move === "puck-slide" && prof.lowPoints && { pivot: { points: prof.lowPoints, frame: prof.frame } }),
      };
      const p = place(input);
      itemsRef.current = items;
      placementRef.current = p;
      const visible = isVisiblePlacement(p);

      // Changing sides: behind the text (DEVICE_Z). Phones with sticky stages: between the stage backdrops and the
      // stages' text; elsewhere below all page content. At both ends of the travel the layer first takes on the top
      // fade's veil itself (layout.ts DEVICE_VEIL_MASK), so the drop below the fade does not show. The totem keeps its
      // full opacity throughout.
      const ramp = p.crossing ? Math.min(p.progress, 1 - p.progress) / DEVICE_VEIL_RAMP : 0;
      const behind = ramp >= 1;

      // Contact shadow and dots: the box scaled about its centre – on the ground (`baseTop`) while it tips back; the
      // shadow widens as it lies flat (PUCK_SLIDE.shadow).
      const s = p.scale;
      const cy = p.baseTop + p.height / 2;
      const flat = p.pitchDeg / -PUCK_SLIDE.pitchDeg;
      const shadow = shadowRef.current;
      if (shadow) {
        const w = prof.shadow.width * p.width * s * (flat ? 1 + (PUCK_SLIDE.shadow.width - 1) * flat : 1);
        const h = prof.shadow.height * p.height * s * (flat ? 1 + (PUCK_SLIDE.shadow.height - 1) * flat : 1);
        const y = cy + (prof.shadow.centerY - 0.5) * p.height * s;
        shadow.style.transform = `translate3d(${p.x - w / 2}px, ${y - h / 2}px, 0) scale(${w / 100}, ${h / 100})`;
        shadow.style.opacity = visible ? String(p.opacity) : "0";
      }
      const dots = dotsRef.current;
      if (dots) {
        const y = cy + (prof.frame.dotsAnchor - 0.5) * p.height * s + DOTS_GAP_PX;
        dots.style.transform = `translate3d(${p.x}px, ${y}px, 0) translateX(-50%)`;
        // While changing sides the dots fade out towards the half-way point (they would cross the next heading).
        const travel =
          p.phase === "travel" && (p.scale < 1 || p.pitchDeg !== 0 || p.lidDeg > 0)
            ? Math.abs(1 - 2 * easeInOut(p.progress))
            : 1;
        dots.style.opacity = visible ? String(p.opacity * travel) : "0";
      }
      const glow = glowRef.current;
      if (glow) {
        // A glow-centre section across the middle of the window (and no device on the desktop): the glow in the middle
        // of the window. From the middle, not from its first pixel: the section before it (Lakers' awards) has none.
        const middle = layer.clientHeight / 2;
        const centre =
          glowCentres.length > 0 && (!isDesk || !p.visible) && glowCentres.some((el) => {
            const box = el.getBoundingClientRect();
            return box.top < middle && box.bottom > middle;
          });
        const wrap = glowWrapRef.current;
        // Phones: the stages paint their own glow; this one shows only over a glow-centre section.
        const wrapDisplay = !isDesk && glowCentres.length > 0 ? "flex" : "";
        if (wrap && wrap.style.display !== wrapDisplay) wrap.style.display = wrapDisplay;
        if (centre) {
          glow.style.transform = "translate3d(0px, 0px, 0)";
          glow.style.opacity = String(prof.centreGlowOpacity ?? 1);
        } else if (!isDesk && glowCentres.length > 0) {
          glow.style.opacity = "0";
        } else {
          const dy = prof.desktopGlow?.followY ? p.baseTop + p.height / 2 - layer.clientHeight / 2 : 0;
          if (p.visible) glow.style.transform = `translate3d(${p.x - layer.clientWidth / 2}px, ${dy}px, 0)`;
          glow.style.opacity = p.visible ? String(p.opacity) : "0";
        }
      }
      if (canvasRef.current) canvasRef.current.style.opacity = String(p.opacity);

      const pinnedStages = !isDesk && items.some((item) => item.kind === "spot" && item.pin);
      const z = behind ? String(pinnedStages ? DEVICE_Z.layerBehindStage : DEVICE_Z.layerBehind) : "";
      if (layer.style.zIndex !== z) layer.style.zIndex = z;
      setVeil(layer, behind ? 0 : ramp);

      const engine = engineRef.current;
      if (engine) {
        engine.setActive(visible && !document.hidden);
        if (visible) {
          engine.setView({
            x: p.x,
            top: p.top,
            width: p.width,
            height: p.height,
            scale: s,
            angleDeg: p.angleDeg,
            pitchDeg: p.pitchDeg,
            lidDeg: p.lidDeg,
          });
          // Out of view the display changes at once (it comes back with the new screen already on). "spin-360": always
          // a hard cut – while travelling it comes at p = 0.5, with the back to the viewer; under reduced motion a
          // plain swap (handoff §4, §9). "puck-slide": the cross-fade follows the scroll (screenBlend); otherwise
          // a plain swap too. "lid-close": a hard cut at p = 0.5 while the lid is shut; a plain swap under reduced
          // motion (SGKB handoff §4, §9).
          const fadeMs =
            !wasVisible || move === "spin-360" || move === "puck-slide" || move === "lid-close"
              ? 0
              : reduced
                ? SCREEN_FADE_REDUCED_MS
                : SCREEN_FADE_MS;
          if (p.screenBlend) engine.blendScreens(p.screenBlend.from, p.screenBlend.to, p.screenBlend.amount);
          else engine.showScreen(p.screen, fadeMs);
          // The neighbours' pictures only once the 3D totem has taken over: their upload is synchronous and would
          // stall the hand-over fade (finishHandover preloads them right after it).
          if (statusRef.current === "ready") engine.preload(screensNear(items, p));
        }
      }
      wasVisible = visible;
      if (p.screen >= 0) setActiveScreen(p.screen);
      // The totem left the still it is fading in over: the still would show a second totem – take over now.
      const handover = handoverRef.current;
      if (handover && (p.phase !== "rest" || p.item !== handover.item)) handover.finish();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const recollect = () => {
      timeline?.collect();
      const root = rootRef.current;
      if (root) {
        glowCentres = [...root.querySelectorAll<HTMLElement>(`[${DEVICE_ATTR.glowCentre}="centre"]`)];
        const found = [...root.querySelectorAll<HTMLElement>(`[${DEVICE_ATTR.spot}]`)];
        setSpots((current) =>
          current.length === found.length && current.every((el, i) => el === found[i]) ? current : found,
        );
      }
      schedule();
    };
    scheduleRef.current = recollect;
    updateNowRef.current = () => {
      cancelAnimationFrame(frame);
      update();
    };
    elementAtRef.current = (item) => timeline?.elementAt(item) ?? null;

    const onResize = () => {
      engineRef.current?.resize();
      recollect();
    };
    const onVisibility = () => {
      if (document.hidden) engineRef.current?.setActive(false);
      else schedule();
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    // The page's own layout changes (images, fonts, the language) move the chapters: measure again.
    const sizes = new ResizeObserver(recollect);
    const dom = new MutationObserver(recollect);
    const root = rootRef.current;
    if (root) {
      sizes.observe(root);
      dom.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [DEVICE_ATTR.side, DEVICE_ATTR.screen, DEVICE_ATTR.glowCentre, "class", "style"],
      });
    }
    recollect();

    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__deviceStage = {
        status: () => statusRef.current,
        placement: () => placementRef.current,
        items: () => itemsRef.current,
        engine: () => engineRef.current?.debug.info() ?? null,
        three: () => engineRef.current?.debug.three ?? null,
        update,
      };
    }

    return () => {
      cancelAnimationFrame(frame);
      scheduleRef.current = () => {};
      updateNowRef.current = () => {};
      elementAtRef.current = () => null;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      sizes.disconnect();
      dom.disconnect();
      if (import.meta.env.DEV) delete (window as unknown as Record<string, unknown>).__deviceStage;
    };
  }, [rootRef]);

  // A change of layout or of the motion preference: the page renders other spots / sides.
  useEffect(() => {
    scheduleRef.current();
  }, [desktop, reducedMotion, device, crossing]);

  // --- engine --------------------------------------------------------------------------------------------------------
  const screensKey = screens.map((s) => s.src).join("\n");
  useEffect(() => {
    setReveal("hidden");
    if (off) {
      setStatus("off");
      return;
    }
    const host = canvasHostRef.current;
    if (!host) return;
    setStatus("loading");

    let cancelled = false;
    let timer = 0;
    const abort = new AbortController();
    let canvas: HTMLCanvasElement | null = null;
    /** Stills hidden for the hand-over, with the opacity to give back. */
    const hiddenStills: { el: HTMLElement; opacity: string }[] = [];
    const restoreStills = () => {
      for (const { el, opacity } of hiddenStills.splice(0)) el.style.opacity = opacity;
    };

    const release = () => {
      engineRef.current?.dispose(); // frees the GPU resources and the WebGL context
      engineRef.current = null;
      canvas?.remove();
      canvas = null;
      canvasRef.current = null;
    };
    const fail = () => {
      if (cancelled) return;
      window.clearTimeout(timer);
      handoverRef.current = null;
      restoreStills();
      release();
      setReveal("hidden");
      setStatus("failed");
    };

    if (!("WebGL2RenderingContext" in window)) {
      fail();
      return;
    }
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
    host.appendChild(canvas);
    canvasRef.current = canvas;
    const target = canvas;
    const urls = screensKey.split("\n");

    /** The screen the display shows first: the current placement's, or the first spot's (page loaded in a gap). */
    const firstScreen = () => {
      updateNowRef.current();
      const p = placementRef.current;
      const spot = itemsRef.current.find((i) => i.kind === "spot");
      return p && p.screen >= 0 ? p.screen : spot && spot.kind === "spot" ? spot.screen : 0;
    };
    // Fetch that picture alongside three.js and the model instead of after them (the texture loader then finds it in
    // the cache; same CORS mode as three's loader, or the cache entry would not match).
    const warm = new Image();
    warm.crossOrigin = "anonymous";
    warm.src = urls[firstScreen()] ?? "";

    /** Stills hidden, layer shown: the 3D totem is the only one. */
    const finishHandover = () => {
      window.clearTimeout(timer);
      handoverRef.current = null;
      if (cancelled) return;
      // One commit: the page hides its stills in the same frame as the layer is fully shown (the page is told here,
      // not by the status effect, which runs after a paint).
      flushSync(() => {
        setReveal("shown");
        setStatus("ready");
        onStatusRef.current?.("ready");
      });
      restoreStills(); // the page's stills are visually hidden from now on (sr-only)
      const p = placementRef.current;
      if (p) engineRef.current?.preload(screensNear(itemsRef.current, p));
    };

    const handOver = (engine: DeviceEngine) => {
      updateNowRef.current(); // placement and view for the current scroll position
      engine.renderNow(); // the totem is on the canvas before the layer shows
      const p = placementRef.current;
      const atRest = !document.hidden && !!p && p.phase === "rest" && isVisiblePlacement(p);
      const keep = atRest ? elementAtRef.current(p.item) : null;
      const root = rootRef.current;
      if (root) {
        for (const el of root.querySelectorAll<HTMLElement>(`[${DEVICE_ATTR.spot}]`)) {
          if (el === keep) continue;
          // Opacity, not visibility: the still stays in the accessibility tree.
          hiddenStills.push({ el, opacity: el.style.opacity });
          el.style.opacity = "0";
        }
      }
      if (!p || !keep) {
        finishHandover();
        return;
      }
      handoverRef.current = { item: p.item, finish: finishHandover };
      flushSync(() => setReveal("fading"));
      // Two frames more than the fade: the transition starts with the next frame, the still goes once it has ended.
      timer = window.setTimeout(finishHandover, HANDOVER_MS + 34);
    };

    // The runtime (three.js) and the model's URL (a chunk of its own per device) load in parallel.
    const { model, screenMesh, screenAspect, lidNode, frame, look, lookDark } = deviceProfile(device);
    // A device with its own dark-theme lights follows the theme toggle (the `dark` class on <html>) without a reload.
    const themeLook = () => (lookDark && isDarkTheme() ? lookDark : look);
    const themeObserver = lookDark ? new MutationObserver(() => engineRef.current?.setLook(themeLook())) : null;
    themeObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    Promise.all([import("./runtime"), model()])
      .then(async ([runtime, modelUrl]) => {
        if (cancelled) return;
        const engine = await runtime.createDeviceEngine(target, {
          modelUrl,
          screenMesh,
          screenAspect,
          lidNode,
          frame,
          look: themeLook(),
          screens: urls,
          maxPixelRatio: MAX_PIXEL_RATIO,
          signal: abort.signal,
          onContextLost: fail,
        });
        if (cancelled) {
          engine.dispose();
          return;
        }
        // The first picture the display shows must be there before the totem is (only that one: the others load
        // while the visitor reads).
        const first = firstScreen();
        await engine.ready(first);
        if (cancelled) {
          engine.dispose();
          return;
        }
        engineRef.current = engine;
        engine.setLook(themeLook()); // the theme may have changed while it loaded
        engine.showScreen(first, 0);
        handOver(engine);
      })
      .catch(() => {
        // Chunk, model or first picture not loadable, WebGL context refused; an abort (unmount) ends up here too.
        fail();
      });

    return () => {
      cancelled = true;
      themeObserver?.disconnect();
      abort.abort();
      window.clearTimeout(timer);
      handoverRef.current = null;
      restoreStills();
      release();
    };
  }, [off, device, screensKey, rootRef]);

  const dotCount = screens.length;

  return (
    <>
      {/* Glow behind the page content, desktop. On phones each sticky stage paints its own (DeviceChapter): the
          stage's page-colour fill would hide a window-wide glow and leave an edge where it continues below. */}
      <div
        ref={glowWrapRef}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[-1] hidden h-lvh items-center justify-center overflow-hidden lg:flex ${GLOW_HIDDEN_CLASS}`}
      >
        {/* GLOW_HIDDEN_CLASS here too: on phones the update may show the wrapper (display: flex) over a glow-centre
            section, which overrides the wrapper's own hidden. */}
        <div
          ref={glowRef}
          className={`shrink-0 ${profile.desktopGlow ? "" : "size-[var(--glow-size,150vmin)]"} opacity-0 transition-opacity duration-300 motion-reduce:transition-none ${GLOW_COLOR_CLASS} ${GLOW_HIDDEN_CLASS}`}
          style={
            {
              ...profile.glowVars(color),
              ...(profile.desktopGlow && { width: profile.desktopGlow.sizeCss, height: profile.desktopGlow.sizeCss }),
              background: GLOW_GRADIENT,
            } as CSSProperties
          }
        />
      </div>

      {/* The device layer. */}
      <div
        ref={layerRef}
        aria-hidden="true"
        // z-30 = DEVICE_Z.layerRest; the update sets the z-index while the totem changes sides.
        className={`pointer-events-none fixed inset-0 z-30 overflow-hidden ${DEVICE_FADE_HEIGHT_CLASS}`}
        style={{
          opacity: reveal === "hidden" ? 0 : 1,
          transition: reveal === "fading" ? `opacity ${HANDOVER_MS}ms ease` : "none",
          visibility: status === "failed" || status === "off" ? "hidden" : undefined,
        }}
      >
        <div
          ref={shadowRef}
          className={`absolute left-0 top-0 size-[100px] origin-top-left ${profile.shadow.strengthClass}`}
          style={{ ...shadowPaint(profile.shadow.paint), opacity: 0 }}
        />
        <div ref={canvasHostRef} className="absolute inset-0" />
        {desktop && (
          <div ref={dotsRef} className="absolute left-0 top-0" style={{ opacity: 0 }}>
            <ProgressDots count={dotCount} active={activeScreen} />
          </div>
        )}
      </div>

      {/* Without the 3D layer (desktop): the dots under each still, inside its spot. */}
      {desktop &&
        status !== "ready" &&
        spots.map((spot, i) =>
          createPortal(<SpotDots count={dotCount} spot={spot} anchor={profile.frame.dotsAnchor} />, spot, i),
        )}
    </>
  );
}

/** Progress dots under a still, drawn inside its spot (a positioned box: the desktop spot is sticky). */
function SpotDots({ spot, count, anchor }: { spot: HTMLElement; count: number; anchor: number }) {
  const screen = Number(spot.getAttribute(DEVICE_ATTR.screen) ?? 0);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 -translate-x-1/2"
      style={{ top: `calc(${anchor * 100}% + ${DOTS_GAP_PX}px)` }}
    >
      <ProgressDots count={count} active={screen} />
    </div>
  );
}
