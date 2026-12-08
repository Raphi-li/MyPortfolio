/*!
 * Liquid Glass — refraction layer (React hook).
 *
 * Ported from the Angular directive of LiquidGlassSkill
 * (https://github.com/stormaref/LiquidGlassSkill) — Copyright (c) 2026 Aref Azizian, MIT.
 *
 * The refraction field is a port of the fragment shader in liquid-glass-js
 * (https://github.com/dashersw/liquid-glass-js) — Copyright (c) 2025 Armagan
 * Amcalar, MIT. Permission is hereby granted, free of charge, to any person
 * obtaining a copy of that software to deal in it without restriction,
 * provided this notice travels with it; it is provided "as is", without
 * warranty of any kind. Keep this header on any copy or port.
 *
 * The port targets an SVG displacement filter fed by a live backdrop instead
 * of the library's html2canvas page snapshot.
 *
 * Pair with the `.glass-pill` class of src/styles/theme.css (tint, wash, rim, fallback blur):
 *   const ref = useLiquidGlass<HTMLUListElement>();
 *   <ul ref={ref} className="glass-pill">…</ul>
 *
 * What this site changed against the directive (everything else is a transcription):
 *  - A frosted core. The directive's glass is clear (blur radius 2); the pills carry text over arbitrary content,
 *    so inside the rim the backdrop is blurred with `--glass-blur` instead. The blue channel of the baked map carries
 *    the core mask (0 at the rim, 1 from `--glass-rim-width` + `--glass-rim-feather` inwards); the rim keeps the
 *    directive's crisp, displaced sample. The matching wash of page colour is CSS (`.glass-pill::before`).
 *  - Saturation of the filtered backdrop (`--glass-saturation`), as the skill's CSS fallback has it.
 *  - Switched off under `prefers-reduced-transparency: reduce` and `forced-colors: active`
 *    (the stylesheet then draws an opaque pill; an inline backdrop-filter would override it).
 */
import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * Mirrors the shader uniforms of liquid-glass-js (dashersw/liquid-glass-js);
 * names match its control panel. Distances are exponential-falloff rates per
 * pixel from the shape edge; intensities are in page-texture fraction units.
 */
export interface LiquidGlassConfig {
  edgeIntensity: number;
  rimIntensity: number;
  baseIntensity: number;
  edgeDistance: number;
  rimDistance: number;
  baseDistance: number;
  cornerBoost: number;
  rippleEffect: number;
  blurRadius: number;
  /** Center distortion ("Enable Center Warp"); off keeps the middle legible. */
  warp: boolean;
}

/** Hand-tuned in the library's demo controls; the tint lives in CSS. */
const GLASS_PRESET: LiquidGlassConfig = {
  edgeIntensity: 0.015,
  rimIntensity: 0.028,
  baseIntensity: 0.05,
  edgeDistance: 0.5,
  rimDistance: 1.7,
  baseDistance: 0.2,
  cornerBoost: 0.06,
  rippleEffect: 0.26,
  blurRadius: 2,
  warp: false,
};

/**
 * Render the displacement map at 2x the element's CSS size. The rim refraction
 * lives in a 1-2px band; a 1x map lets the browser resample it into a wide
 * smear. Supersampling gives feImage enough source detail to keep the edge
 * lens crisp (verified against the reference library render).
 */
const SUPERSAMPLE = 2;

/**
 * Cap the baked map's longest (supersampled) edge. Refraction is edge-local, so
 * a big surface doesn't need a full 2x map through its neutral middle;
 * this keeps the per-pixel bake and the data-URL size bounded.
 */
const MAX_MAP_EDGE = 1400;

/**
 * feGaussianBlur stdDeviation per unit of the config's blurRadius. The library
 * blurs in a 13-tap page-texture kernel that doesn't map 1:1 to an SVG
 * gaussian; this factor was fit so blurRadius 2 matches its frosting.
 */
const BLUR_STD_PER_RADIUS = 0.35;

/** A viewport resize changes pageW/pageH for every instance; settle, then rebuild. */
const WINDOW_RESIZE_DEBOUNCE_MS = 180;

/** The stylesheet draws an opaque pill without any backdrop filter in these modes. */
const OPAQUE_MODES = "(prefers-reduced-transparency: reduce), (forced-colors: active)";

const SVG_NS = "http://www.w3.org/2000/svg";

/** The frosted core, read from the element's `--glass-*` tokens. */
interface CoreFrost {
  /** Width of the clear, refracting rim (CSS px from the edge). */
  rimWidth: number;
  /** Width of the transition from the rim to the full core (CSS px). */
  rimFeather: number;
  /** Blur of the core, a CSS `blur()` radius = gaussian standard deviation (CSS px). */
  blur: number;
  /** Saturation of the filtered backdrop, 1 = unchanged. */
  saturation: number;
}

interface FilterEntry {
  id: string;
  node: SVGFilterElement;
  refs: number;
}

const filters = new Map<string, FilterEntry>();
let defs: SVGSVGElement | null = null;
let nextId = 0;

/**
 * Backdrop-filters referencing SVG filters are Chromium-only. Feature
 * queries can't tell (Safari parses but paints nothing), so gate on engine.
 */
export function isRefractionSupported(): boolean {
  if (typeof navigator === "undefined") return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  if (brands) {
    return brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand));
  }
  return /Chrome\//.test(navigator.userAgent);
}

function ensureDefs(): SVGSVGElement {
  if (!defs || !defs.isConnected) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "fixed";
    svg.setAttribute("aria-hidden", "true");
    svg.appendChild(document.createElementNS(SVG_NS, "defs"));
    document.body.appendChild(svg);
    defs = svg;
  }
  return defs;
}

function svgNode(name: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

/** Same-size surfaces share one filter. */
function acquireFilter(
  key: string,
  w: number,
  h: number,
  radius: number,
  pageW: number,
  pageH: number,
  cfg: LiquidGlassConfig,
  core: CoreFrost,
): FilterEntry {
  let entry = filters.get(key);
  // Reuse only if the cached node is still in the live document — if the shared
  // defs <svg> was ever detached, its `url(#id)` no longer resolves.
  if (entry && entry.node.isConnected) {
    entry.refs++;
    return entry;
  }
  if (entry) {
    filters.delete(key);
  }
  const { mapUrl, scale } = buildDisplacementMap(w, h, radius, pageW, pageH, cfg, core);
  const id = `liquid-glass-${nextId++}`;
  const rimStd = cfg.blurRadius * BLUR_STD_PER_RADIUS;

  // Edge pixels sample the backdrop up to `maxAbs` (= scale/2) away, plus the
  // blur spread; the region must extend past the box by at least that or the
  // refraction clips to transparent at the corners. Displacement is
  // viewport-proportional, so on a small element this margin can exceed the
  // box — size it from the actual field, not a fixed 30%. The core blur needs its own 3 sigma.
  const marginPx = Math.max(scale / 2 + 3 * rimStd, 3 * core.blur);
  const mx = (marginPx / w) * 100;
  const my = (marginPx / h) * 100;
  const filter = svgNode("filter", {
    id,
    x: `${-mx}%`,
    y: `${-my}%`,
    width: `${100 + 2 * mx}%`,
    height: `${100 + 2 * my}%`,
    "color-interpolation-filters": "sRGB",
  }) as SVGFilterElement;
  filter.dataset.key = key;

  const feImage = svgNode("feImage", { href: mapUrl, x: 0, y: 0, width: w, height: h, preserveAspectRatio: "none", result: "map" });

  // The rim: the directive's output — the displaced backdrop with its light frosting (see BLUR_STD_PER_RADIUS).
  const feDisplacement = svgNode("feDisplacementMap", {
    in: "SourceGraphic",
    in2: "map",
    scale,
    xChannelSelector: "R",
    yChannelSelector: "G",
    result: "displaced",
  });
  const feRimBlur = svgNode("feGaussianBlur", { in: "displaced", stdDeviation: rimStd, result: "rim" });

  // The core: the backdrop frosted with the stylesheet's blur, cut out with the mask in the map's blue channel
  // (alpha := B) and laid over the rim.
  const feCoreBlur = svgNode("feGaussianBlur", { in: "SourceGraphic", stdDeviation: core.blur, result: "frost" });
  const feMask = svgNode("feColorMatrix", {
    in: "map",
    type: "matrix",
    values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0",
    result: "coreMask",
  });
  const feCore = svgNode("feComposite", { in: "frost", in2: "coreMask", operator: "in", result: "core" });
  const feMerge = svgNode("feMerge", { result: "glass" });
  feMerge.append(svgNode("feMergeNode", { in: "rim" }), svgNode("feMergeNode", { in: "core" }));

  filter.append(feImage, feDisplacement, feRimBlur, feCoreBlur, feMask, feCore, feMerge);
  if (core.saturation !== 1) {
    filter.append(svgNode("feColorMatrix", { in: "glass", type: "saturate", values: core.saturation }));
  }
  ensureDefs().querySelector("defs")!.appendChild(filter);

  entry = { id, node: filter, refs: 1 };
  filters.set(key, entry);
  return entry;
}

function releaseFilter(key: string): void {
  const entry = filters.get(key);
  if (entry && --entry.refs <= 0) {
    filters.delete(key);
    entry.node.remove();
  }
}

/**
 * Bake the shader's refraction field into a displacement map: R/G encode the
 * x/y sample offset around neutral 128, scaled so the extremes span the
 * feDisplacementMap `scale`. Formulas transcribed 1:1 from container.js.
 * (This site: B carries the mask of the frosted core instead of a constant 128.)
 *
 * The canvas is rendered at SUPERSAMPLE× the element size; feImage displays it
 * back at 1× so the browser has extra detail for the narrow rim band. `w`/`h`
 * are CSS pixels; all shader falloffs stay in CSS-pixel space regardless.
 */
function buildDisplacementMap(
  w: number,
  h: number,
  radius: number,
  pageW: number,
  pageH: number,
  cfg: LiquidGlassConfig,
  core: CoreFrost,
): { mapUrl: string; scale: number } {
  // Supersample small elements for a crisp rim; for surfaces wider than
  // MAX_MAP_EDGE let ss drop below 1 (a coarser map, stretched by feImage) so
  // the bake and data-URL stay bounded. Floor keeps at least ~1 map px per 4 CSS px.
  const ss = Math.max(0.25, Math.min(SUPERSAMPLE, MAX_MAP_EDGE / Math.max(w, h)));
  const bw = Math.max(1, Math.round(w * ss));
  const bh = Math.max(1, Math.round(h * ss));
  const r = radius * ss;
  const minDim = Math.min(w, h);
  const dx = new Float32Array(bw * bh);
  const dy = new Float32Array(bw * bh);
  const coreMask = new Uint8ClampedArray(bw * bh);
  let maxAbs = 0;

  for (let py = 0; py < bh; py++) {
    for (let px = 0; px < bw; px++) {
      const cx = (px + 0.5) / bw;
      const cy = (py + 0.5) / bh;

      // Signed distance to the rounded-rect edge (supersampled px → CSS px).
      const tx = Math.abs(px + 0.5 - bw / 2) - (bw / 2 - r);
      const ty = Math.abs(py + 0.5 - bh / 2) - (bh / 2 - r);
      const outside = Math.hypot(Math.max(tx, 0), Math.max(ty, 0));
      const inside = Math.min(Math.max(tx, ty), 0);
      const distPx = Math.max(-(outside + inside - r), 0) / ss;

      const edgeFall = Math.exp(-distPx * cfg.edgeDistance);
      const rimFall = Math.exp(-distPx * cfg.rimDistance);
      const baseFall = 1 - Math.exp(-distPx * cfg.baseDistance);
      const baseComponent = cfg.warp ? baseFall * cfg.baseIntensity : 0;
      const total = baseComponent + edgeFall * cfg.edgeIntensity + rimFall * cfg.rimIntensity;

      // The shader's rounded-rect normal is taken in texcoord space.
      let nx = cx - 0.5;
      let ny = cy - 0.5;
      const len = Math.hypot(nx, ny);
      if (len > 0) {
        nx /= len;
        ny /= len;
      }

      const cornerNorm = Math.max(Math.min(cx, 1 - cx), Math.min(cy, 1 - cy)) * minDim;
      const corner = Math.exp(-cornerNorm * 0.3) * cfg.cornerBoost;

      const ripple = Math.sin((distPx / minDim) * 25) * cfg.rippleEffect * rimFall;

      // normal * (refraction + corner boost) + perpendicular * ripple,
      // converted from page-texture fractions to pixels.
      const fx = (nx * (total + corner) - ny * ripple) * pageW;
      const fy = (ny * (total + corner) + nx * ripple) * pageH;

      const i = py * bw + px;
      dx[i] = fx;
      dy[i] = fy;
      maxAbs = Math.max(maxAbs, Math.abs(fx), Math.abs(fy));

      // Core mask: 0 in the rim, smoothstep to 1 over the feather.
      const t = core.rimFeather > 0 ? Math.min(Math.max((distPx - core.rimWidth) / core.rimFeather, 0), 1) : distPx >= core.rimWidth ? 1 : 0;
      coreMask[i] = 255 * t * t * (3 - 2 * t);
    }
  }

  const scale = Math.max(maxAbs * 2, 1e-4);
  // feDisplacementMap decodes byte b as scale*(b/255 - 0.5); since 128/255 ≠ 0.5,
  // a naive neutral (128) would shift the whole interior by scale/510 px.
  // Pre-subtract that decode bias so zero displacement stays put (warp off ⇒
  // the middle must read undistorted).
  const bias = scale * (128 / 255 - 0.5);
  const canvas = document.createElement("canvas");
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(bw, bh);
  const data = image.data;
  for (let i = 0; i < bw * bh; i++) {
    data[i * 4] = clampByte(255 * (0.5 + (dx[i] - bias) / scale));
    data[i * 4 + 1] = clampByte(255 * (0.5 + (dy[i] - bias) / scale));
    data[i * 4 + 2] = coreMask[i];
    data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return { mapUrl: canvas.toDataURL("image/png"), scale };
}

/** Resolve a computed border-radius (px or %) to CSS pixels. */
function resolveRadius(computed: string, w: number, h: number): number {
  const value = parseFloat(computed) || 0;
  return computed.trim().endsWith("%") ? (value / 100) * Math.min(w, h) : value;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/** A `--glass-*` token of the element as a number (px or unitless). */
function token(style: CSSStyleDeclaration, name: string, fallback: number): number {
  const value = parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Liquid-glass surface for a rounded-rect element.
 *
 * Ports the fragment shader of liquid-glass-js to an SVG displacement filter
 * consumed via `backdrop-filter: url(...)`: the same edge/rim exponential
 * refraction, corner boost and rim ripple are baked per element size into a
 * canvas displacement map. Unlike the library's html2canvas snapshot, the backdrop is sampled live, so
 * the effect tracks scrolling, theme switches and content changes for free.
 *
 * SVG-referenced backdrop filters only render in Chromium; elsewhere the
 * hook is inert and the stylesheet's plain `backdrop-filter: blur(...)`
 * fallback stays in effect. The tint and the wash are CSS too.
 *
 * `enabled = false` leaves the stylesheet's fallback in place (e.g. to spare small screens the filter).
 */
export function useLiquidGlass<T extends HTMLElement>(
  enabled = true,
  config?: Partial<LiquidGlassConfig>,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const configKey = config ? JSON.stringify(config) : "";

  useEffect(() => {
    const host = ref.current;
    if (!host || !enabled || !isRefractionSupported() || !("ResizeObserver" in window)) return;

    const opaque = window.matchMedia(OPAQUE_MODES);
    const cfg: LiquidGlassConfig = { ...GLASS_PRESET, ...(configKey ? (JSON.parse(configKey) as Partial<LiquidGlassConfig>) : {}) };
    let currentKey: string | null = null;
    let rebuildHandle = 0;
    let resizeDebounce = 0;

    const release = () => {
      if (!currentKey) return;
      releaseFilter(currentKey);
      currentKey = null;
      host.style.backdropFilter = "";
      delete host.dataset.refraction;
    };

    const rebuild = () => {
      if (opaque.matches) {
        release();
        return;
      }
      const w = Math.round(host.offsetWidth);
      const h = Math.round(host.offsetHeight);
      if (w < 2 || h < 2) return;
      const style = getComputedStyle(host);
      const radius = Math.min(resolveRadius(style.borderTopLeftRadius, w, h), Math.min(w, h) / 2);
      // The shader displaces in fractions of the page snapshot; the live
      // equivalent of that snapshot is the viewport.
      const pageW = window.innerWidth;
      const pageH = window.innerHeight;
      const core: CoreFrost = {
        rimWidth: token(style, "--glass-rim-width", 3),
        rimFeather: token(style, "--glass-rim-feather", 6),
        blur: token(style, "--glass-blur", 20),
        saturation: token(style, "--glass-saturation", 1),
      };

      const key = [w, h, radius, pageW, pageH, JSON.stringify(cfg), JSON.stringify(core)].join("|");
      if (key === currentKey) return;
      const entry = acquireFilter(key, w, h, radius, pageW, pageH, cfg, core);
      if (currentKey) releaseFilter(currentKey);
      currentKey = key;
      host.style.backdropFilter = `url(#${entry.id})`;
      host.dataset.refraction = "on";
    };

    // Coalesce resize bursts into one rebuild per frame.
    const scheduleRebuild = () => {
      window.cancelAnimationFrame(rebuildHandle);
      rebuildHandle = window.requestAnimationFrame(rebuild);
    };
    const onWindowResize = () => {
      window.clearTimeout(resizeDebounce);
      resizeDebounce = window.setTimeout(scheduleRebuild, WINDOW_RESIZE_DEBOUNCE_MS);
    };

    const resizeObserver = new ResizeObserver(scheduleRebuild);
    resizeObserver.observe(host);
    window.addEventListener("resize", onWindowResize, { passive: true });
    opaque.addEventListener("change", scheduleRebuild);
    scheduleRebuild();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", onWindowResize);
      opaque.removeEventListener("change", scheduleRebuild);
      window.clearTimeout(resizeDebounce);
      window.cancelAnimationFrame(rebuildHandle);
      release();
    };
  }, [enabled, configKey]);

  return ref;
}
