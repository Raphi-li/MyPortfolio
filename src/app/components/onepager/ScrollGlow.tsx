// The one background glow of the one-pager: a single soft radial colour glow behind the whole page. Its colour and
// its horizontal position follow the scroll position from section to section; on its own it breathes slowly.
//
// Mounted once by the home page. The layer is fixed to the window at z-index -1: it shows because nothing between
// <body> (which paints the page colour) and the sections paints a background – see Layout.tsx.
//
// The sections say what the glow shows while they are read (Section.tsx):
//   <section data-glow="var(--glow-color-me)" data-glow-x="var(--glow-x-me)">
// Both attributes take a literal (`#FFE7A3`, `15vw`) or a `var(--token)` reference, resolved on <html>. The tokens
// (colours and offsets per section, per theme; --glow-size, --glow-falloff-*, --glow-opacity) and the rules that
// switch the layer off live in src/styles/theme.css ("One-pager").
//
// One painted element: a square with a radial gradient that falls off to transparent (no `filter: blur()`). Only its
// `transform` and the gradient colour ever change; no React render per frame – everything runs on motion values.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { MotionStyle } from "motion/react";
import { getAnimationsPaused, registerPausableAnimation, subscribeAnimationPause } from "../character/pause";

/** The stylesheet hides the layer in these modes (plain page colour); the component then does no work either. */
const OPAQUE_MODES = "(prefers-reduced-transparency: reduce), (forced-colors: active)";
/** "Desktop" as everywhere on the one-pager: from Tailwind `lg` up. */
const DESKTOP = "(min-width: 1024px)";
/** Below `lg` the glow stays closer to the middle: the sections' horizontal offsets count half. */
const PHONE_X_FACTOR = 0.5;

/**
 * The idle motion, independent of scrolling. Three loops with periods that share no small multiple, so the glow
 * never repeats a path one could follow. Scale in steps with ease-in-out, the drift as a sine around the centre.
 */
const BREATHING = {
  scale: { keyframes: [1, 0.92, 1.15, 1], times: [0, 0.22, 0.66, 1], period: 24 },
  /** Per cent of the glow's own box. */
  x: { amplitude: 6, period: 29 },
  y: { amplitude: 4, period: 21 },
};
const sine = (progress: number) => Math.sin(2 * Math.PI * progress);

/**
 * The one gradient: the section colour (--scroll-glow-color, set per frame) at the centre, two softer steps on the
 * way out, transparent at the edge of the element. The steps are the design's falloff tokens; without them
 * (fallback values) it is the straight line from the colour to transparent.
 */
const share = (strength: string) => `color-mix(in srgb, var(--scroll-glow-color) ${strength}, transparent)`;
const GRADIENT =
  "radial-gradient(closest-side, var(--scroll-glow-color) 0%, " +
  `${share("var(--glow-falloff-mid-strength, 65%)")} var(--glow-falloff-mid-stop, 35%), ` +
  `${share("var(--glow-falloff-far-strength, 32%)")} var(--glow-falloff-far-stop, 68%), ` +
  `${share("0%")} 100%)`;

// --- colour: OKLCH -----------------------------------------------------------------------------------------------------
// The colours of two neighbouring sections are blended in OKLCH (lightness, chroma and hue each on its own, the hue
// along the shorter arc). A straight mix in RGB – or in any rectangular space – runs through grey wherever the two
// hues lie far apart (amber → blue, green → purple); this way the glow keeps its strength and passes through the
// hues in between.

interface Oklch {
  l: number;
  c: number;
  /** Radians. */
  h: number;
  alpha: number;
}

const TRANSPARENT = "rgb(0 0 0 / 0)";
/** Below this chroma a colour has no hue of its own. */
const ACHROMATIC = 0.002;

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** sRGB (0–1 per channel) → OKLCH. */
function toOklch(red: number, green: number, blue: number, alpha: number): Oklch {
  const r = toLinear(red);
  const g = toLinear(green);
  const b = toLinear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, bb), h: Math.atan2(bb, a), alpha };
}

/** OKLCH → linear sRGB (may lie outside 0–1 when the colour is outside the sRGB gamut). */
function toLinearRgb(l: number, c: number, h: number): [number, number, number] {
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s3 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ];
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** OKLCH → a CSS colour in sRGB. A colour outside the gamut gives up chroma, never hue or lightness. */
function toCss({ l, c, h, alpha }: Oklch): string {
  if (alpha <= 0) return TRANSPARENT;
  let rgb = toLinearRgb(l, c, h);
  for (let i = 0; i < 24 && !inGamut(rgb); i++) {
    c *= 0.92;
    rgb = toLinearRgb(l, c, h);
  }
  const [r, g, b] = rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 2550) / 10);
  return alpha >= 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${Math.round(alpha * 1000) / 1000})`;
}

function mixOklch(from: Oklch, to: Oklch, t: number): Oklch {
  // A fully transparent end only fades: it takes the colour of the other end.
  if (from.alpha <= 0) return { ...to, alpha: to.alpha * t };
  if (to.alpha <= 0) return { ...from, alpha: from.alpha * (1 - t) };
  // A grey end has no hue: it takes the hue of the other end.
  const h0 = from.c < ACHROMATIC ? to.h : from.h;
  const h1 = to.c < ACHROMATIC ? from.h : to.h;
  let turn = h1 - h0;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  else if (turn < -Math.PI) turn += 2 * Math.PI;
  return {
    l: from.l + (to.l - from.l) * t,
    c: from.c + (to.c - from.c) * t,
    h: h0 + turn * t,
    alpha: from.alpha + (to.alpha - from.alpha) * t,
  };
}

// --- reading the sections ---------------------------------------------------------------------------------------------

/** `var(--token)` or `var(--token, fallback)` → the token's value on <html>; anything else as it is. */
function resolveReference(value: string, root: CSSStyleDeclaration): string {
  const reference = /^var\(\s*(--[\w-]+)\s*(?:,(.*))?\)$/s.exec(value.trim());
  if (!reference) return value.trim();
  return root.getPropertyValue(reference[1]).trim() || (reference[2] ?? "").trim();
}

let canvasContext: CanvasRenderingContext2D | null | undefined;

/** A colour as the browser serialises it (`rgb()`, `rgba()`, `color(srgb …)`, anything else through a canvas) → OKLCH. */
function parseComputedColor(color: string): Oklch | null {
  const legacy = /^rgba?\(([^)]+)\)$/.exec(color);
  const srgb = /^color\(srgb ([^)]+)\)$/.exec(color);
  const numbers = (legacy ?? srgb)?.[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (numbers && numbers.length >= 3 && numbers.every(Number.isFinite)) {
    const scale = legacy ? 255 : 1;
    return toOklch(numbers[0] / scale, numbers[1] / scale, numbers[2] / scale, numbers[3] ?? 1);
  }
  if (canvasContext === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    canvasContext = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!canvasContext) return null;
  canvasContext.clearRect(0, 0, 1, 1);
  canvasContext.fillStyle = "#000";
  canvasContext.fillStyle = color;
  canvasContext.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvasContext.getImageData(0, 0, 1, 1).data;
  return toOklch(r / 255, g / 255, b / 255, a / 255);
}

/**
 * A section's `data-glow` → OKLCH, or null when it names no colour. `probe` is any element of the page: the browser
 * parses the value on it (every CSS colour syntax, `color-mix()` included); the inline style is taken off again at once.
 */
function resolveColor(value: string | undefined, root: CSSStyleDeclaration, probe: HTMLElement): Oklch | null {
  const color = value ? resolveReference(value, root) : "";
  if (!color) return null;
  probe.style.color = "";
  probe.style.color = color;
  const parsed = probe.style.color ? parseComputedColor(getComputedStyle(probe).color) : null;
  probe.style.color = "";
  return parsed;
}

/** A section's `data-glow-x` (a length: `15vw`, `-80px`, `calc(…)`) → px; 0 when it names none. */
function resolveLength(value: string | undefined, root: CSSStyleDeclaration, probe: HTMLElement): number {
  const length = value ? resolveReference(value, root) : "";
  if (!length) return 0;
  // outline-offset takes any length, negative ones too, computes to px and moves nothing while there is no outline.
  probe.style.outlineOffset = "";
  probe.style.outlineOffset = length;
  const px = probe.style.outlineOffset ? parseFloat(getComputedStyle(probe).outlineOffset) : 0;
  probe.style.outlineOffset = "";
  return Number.isFinite(px) ? px : 0;
}

/** One section: at scroll position `at` its centre is in the centre of the window and the glow is all its. */
interface GlowStop {
  at: number;
  color: Oklch | null;
  x: number;
}

/** The two stops around a scroll position and how far it is from the first to the second (0–1). */
function around(stops: GlowStop[], scrollY: number): [GlowStop, GlowStop, number] | null {
  if (stops.length === 0) return null;
  // The last stop that has been reached. Before the first one: the first; from the last one on: the last.
  let i = -1;
  while (i + 1 < stops.length && stops[i + 1].at <= scrollY) i++;
  if (i < 0) return [stops[0], stops[0], 0];
  if (i === stops.length - 1) return [stops[i], stops[i], 0];
  return [stops[i], stops[i + 1], (scrollY - stops[i].at) / (stops[i + 1].at - stops[i].at)];
}

function colorAt(stops: GlowStop[], scrollY: number): string {
  const span = around(stops, scrollY);
  if (!span) return TRANSPARENT;
  const [from, to, t] = span;
  const none: Oklch = { l: 0, c: 0, h: 0, alpha: 0 };
  return toCss(t === 0 ? (from.color ?? none) : mixOklch(from.color ?? none, to.color ?? none, t));
}

function offsetAt(stops: GlowStop[], scrollY: number): number {
  const span = around(stops, scrollY);
  if (!span) return 0;
  const [from, to, t] = span;
  return from.x + (to.x - from.x) * t;
}

// --- component --------------------------------------------------------------------------------------------------------

function subscribeOpaque(listener: () => void) {
  const query = window.matchMedia(OPAQUE_MODES);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const isOpaque = () => window.matchMedia(OPAQUE_MODES).matches;

/**
 * Render once, as part of the home page. Under reduced transparency and forced colours there is no glow: nothing is
 * rendered, nothing listens, nothing loops.
 */
export function ScrollGlow() {
  const opaque = useSyncExternalStore(subscribeOpaque, isOpaque);
  return opaque ? null : <GlowLayer />;
}

function GlowLayer() {
  const layerRef = useRef<HTMLDivElement>(null);
  const blobRef = useRef<HTMLDivElement>(null);
  const reducedMotion = !!useReducedMotion();

  /** The sections as last measured; `measured` counts the measurements so that the values below follow them. */
  const stops = useRef<GlowStop[]>([]);
  const measured = useMotionValue(0);
  const still = useRef(reducedMotion);
  still.current = reducedMotion;

  // --- scroll: colour and horizontal position -------------------------------------------------------------------------
  const { scrollY } = useScroll();
  const color = useTransform(() => {
    measured.get();
    return colorAt(stops.current, scrollY.get());
  });
  const scrollX = useTransform(() => {
    measured.get();
    // Reduced motion: no sideways movement, the glow stays in the middle. Only its colour follows the scroll.
    return still.current ? 0 : Math.round(offsetAt(stops.current, scrollY.get()) * 10) / 10;
  });

  // --- breathing ------------------------------------------------------------------------------------------------------
  const breatheScale = useMotionValue(1);
  const breatheX = useMotionValue(0);
  const breatheY = useMotionValue(0);
  // Scroll position and breathing in one transform: neither overwrites the other, and it stays one painted element.
  const transform = useMotionTemplate`translate3d(calc(${scrollX}px + ${breatheX}%), ${breatheY}%, 0) scale(${breatheScale})`;

  // Where the sections are and what they ask for. Measured again when the window, a section or the page height
  // changes (images load late, the phone layout differs) and when the theme changes (the tokens resolve anew).
  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const desktop = window.matchMedia(DESKTOP);
    let frame = 0;

    const measure = () => {
      frame = 0;
      const root = getComputedStyle(document.documentElement);
      // The layer is as high as the window (the large one on phones): its centre is the centre the sections pass.
      const view = layer.clientHeight || window.innerHeight;
      const end = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const factor = desktop.matches ? 1 : PHONE_X_FACTOR;
      let before = 0;
      stops.current = [...document.querySelectorAll<HTMLElement>("section[data-glow]")].map((section) => {
        const box = section.getBoundingClientRect();
        // Never beyond the ends of the page (the last section's colour is reached at the latest at the page end,
        // and held from there: the footer brings no jump) and never before the section above.
        const centred = box.top + window.scrollY + box.height / 2 - view / 2;
        const at = Math.max(before, Math.min(end, Math.max(0, centred)));
        before = at;
        return {
          at,
          color: resolveColor(section.dataset.glow, root, layer),
          x: resolveLength(section.dataset.glowX, root, layer) * factor,
        };
      });
      measured.set(measured.get() + 1);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    const sizes = new ResizeObserver(schedule);
    document.querySelectorAll("section[data-glow]").forEach((section) => sizes.observe(section));
    sizes.observe(document.documentElement);
    const theme = new MutationObserver(schedule);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [measured, reducedMotion]);

  // The breathing loop. Not under reduced motion; held while the visitor has paused the animations (the button of
  // the 3D character, WCAG 2.2.2) and while the tab is hidden. Pausing holds the glow where it is; playing goes on
  // from there. The colour change with the scroll position is not part of it and always stays.
  useEffect(() => {
    if (reducedMotion) return;
    const blob = blobRef.current;
    const unregister = registerPausableAnimation();
    let loops: ReturnType<typeof animate>[] | null = null;

    const start = () => {
      const { scale, x, y } = BREATHING;
      return [
        animate(breatheScale, scale.keyframes, {
          times: scale.times,
          duration: scale.period,
          ease: "easeInOut",
          repeat: Infinity,
        }),
        animate(breatheX, [0, x.amplitude], { duration: x.period, ease: sine, repeat: Infinity }),
        animate(breatheY, [0, y.amplitude], { duration: y.period, ease: sine, repeat: Infinity }),
      ];
    };
    const sync = () => {
      const run = !getAnimationsPaused() && !document.hidden;
      if (run && !loops) loops = start();
      loops?.forEach((loop) => (run ? loop.play() : loop.pause()));
      // Its own compositor layer only while it moves.
      if (blob) blob.style.willChange = run ? "transform" : "";
    };

    const unsubscribe = subscribeAnimationPause(sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      unregister();
      unsubscribe();
      document.removeEventListener("visibilitychange", sync);
      loops?.forEach((loop) => loop.stop());
      breatheScale.set(1);
      breatheX.set(0);
      breatheY.set(0);
      if (blob) blob.style.willChange = "";
    };
  }, [reducedMotion, breatheScale, breatheX, breatheY]);

  return (
    // `h-lvh` on top of `inset-0`: on phones the layer keeps the height of the large window, so it does not jump when
    // the browser bar shows or hides (browsers without `lvh` drop the height and keep `inset: 0`).
    <div
      ref={layerRef}
      data-scroll-glow=""
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[-1] flex h-lvh items-center justify-center overflow-hidden"
    >
      {/* Centred by the flex box, so the transform belongs to the motion values alone. A square of about 150 % of the
          window's shorter side (--glow-size, smaller below `lg`): the gradient's own falloff is the softness. The
          stylesheet adds the overall strength (opacity: --glow-opacity). */}
      <motion.div
        ref={blobRef}
        data-scroll-glow-blob=""
        className="size-[var(--glow-size-mobile,130vmin)] shrink-0 lg:size-[var(--glow-size,150vmin)]"
        style={
          {
            transform,
            "--scroll-glow-color": color,
            background: GRADIENT,
          } as MotionStyle
        }
      />
    </div>
  );
}
