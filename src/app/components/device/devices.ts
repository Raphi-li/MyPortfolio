// The device registry: everything that differs between the 3D props a device page can show (the SPRYTE totem, the
// Migros iPhone). The page side (DeviceChapter: spot sizes, stills, shadow, glow) and the 3D layer (DeviceStage,
// engine.ts: model, frame, lights) both read their device's profile from here; layout.ts keeps what all devices share.
//
// The model files stay out of the page's bundle: `model()` is a dynamic import of the file's URL, called by
// DeviceStage alongside the three.js runtime (both lazy), so a GLB is referenced only from a lazy chunk and fetched
// only when the 3D layer starts. A device can be replaced on its own by editing its entry.
import type { DeviceCrossing, DeviceId } from "../../../content/projects";
import { DESKTOP_SPOT, PHONE_STAGE } from "./layout";

/**
 * How the device fills its box – the framing of its fallback stills, so that the 3D device at rest covers its still
 * exactly. All values measured from the stills' Blender renders, not assumed.
 */
export interface DeviceFrame {
  /** Aspect (width / height) of the device box = of the fallback stills. */
  boxAspect: number;
  /** Height of the box in metres at the aim point. */
  boxHeightM: number;
  /** Where the aim point lies in the box, as fractions of its width and height. */
  aimX: number;
  aimY: number;
  /** The aim point above the model's origin (m). */
  aimHeightM: number;
  /** Camera elevation above the aim point (degrees). */
  elevationDeg: number;
  /** Distance camera → aim point (m). */
  distanceM: number;
  /** Near / far planes at distance ± this (m): a little more than the model's radius. */
  clipM: number;
  /** Where the progress dots hang from (fraction of the box height; they sit DOTS_GAP_PX below it). */
  dotsAnchor: number;
}

/** Lights after the stills' render script. Positions in three.js coordinates (Y up, camera on +Z), metres. */
export interface DeviceLook {
  /** Area lights of the render, approximated as directional lights aimed at the aim point. Power in watts. */
  lights: readonly { name: string; position: readonly [number, number, number]; power: number }[];
  /** Uniform grey world: colour × strength (linear). */
  world: { color: readonly [number, number, number]; strength: number };
  /** Overall correction of the light intensities (1 = the physical conversion P / (π d²)). */
  gain: number;
}

export interface DeviceProfile {
  id: DeviceId;
  /** URL of the model (GLB, meshopt + WebP), loaded lazily. */
  model: () => Promise<string>;
  /** Name of the mesh whose material shows the screen pictures (UVs 0..1, glTF orientation). */
  screenMesh: string;
  frame: DeviceFrame;
  look: DeviceLook;
  /** Desktop spot (sticky box the device stands in): CSS sizes, and its distance from the content edge. */
  desktopSpot: { heightCss: string; widthCss: string; stickyTopCss: string; edgeInsetPx: number };
  /** Spot in the phone stage (px). */
  phoneSpot: { widthPx: number; heightPx: number; sideInsetPx: number };
  /** Intrinsic size of the fallback stills (the <img> width / height attributes). */
  stills: { desktop: { width: number; height: number }; phone: { width: number; height: number } };
  /** Turn at rest (degrees, the sign comes from the side, layout.ts angleFor). */
  restAngles: { desktop: number; phone: number };
  /**
   * CSS contact shadow under the device, in fractions of its box, and its strength per theme (a Tailwind class).
   * `paint`: its own CSS paint (background + mask); default layout.ts SHADOW_GRADIENT.
   */
  shadow: {
    width: number;
    height: number;
    centerY: number;
    strengthClass: string;
    paint?: { background: string; mask: string };
  };
  /** The glow's centre colour per theme (`--device-glow-light` / `--device-glow-dark`) from the project colour. */
  glowVars: (color: string) => Record<string, string>;
  /**
   * Desktop glow: its diameter (CSS; default the page glow's `--glow-size`) and whether its centre follows the device
   * vertically too (default: the window's middle; x always follows the device).
   */
  desktopGlow?: { sizeCss: string; followY: boolean };
  /** How it changes sides when the project does not say (meta.crossing). */
  crossing: DeviceCrossing;
}

/* ---------- SPRYTE: the digital-signage totem (values unchanged from the totem's first build) ---------- */

/** Desktop totem box: about 78 % of the window (ASSUMPTION, clamped 520–760 px), 18 px below the middle. */
const TOTEM_HEIGHT_CSS = "clamp(520px, 78vh, 760px)";

/**
 * The stills are an 838 × 1681 crop (x 181, y 84) of 1200 × 1800 Blender renders (media/blender/render_totem.py):
 * 85 mm lens on a 36 mm high sensor, aimed at the point 0.83 m above the base centre from 5° above, the full
 * render height being 1.92 m at that point.
 */
export const TOTEM_FRAME: DeviceFrame = {
  boxAspect: 349 / 700,
  /** 1681 / 1800 × 1.92 m. */
  boxHeightM: (1681 / 1800) * 1.92,
  /** (600 − 181) / 838, (900 − 84) / 1681. */
  aimX: (600 - 181) / 838,
  aimY: (900 - 84) / 1681,
  aimHeightM: 0.83,
  elevationDeg: 5,
  /** Half the 1.92 m frame over tan(atan(18 / 85)). */
  distanceM: 0.96 / (18 / 85),
  clipM: 1.5,
  /** Lower edge of the base (1668 / 1681 at ±28°). */
  dotsAnchor: 1668 / 1681,
};

const signage: DeviceProfile = {
  id: "signage",
  model: () => import("../../../assets/devices/DigitalSignage.glb?url").then((m) => m.default),
  screenMesh: "Screen",
  frame: TOTEM_FRAME,
  // After media/blender/render_totem.py (TOTEM_LIGHT = "0.46,180,48,110").
  look: {
    lights: [
      { name: "key", position: [-2.6, 3.4, 3.2], power: 180 }, // upper left, in front (the side of the text)
      { name: "fill", position: [3.0, 1.2, 2.4], power: 48 }, // right, low
      { name: "rim", position: [1.2, 3.0, -3.0], power: 110 }, // behind, top
    ],
    world: { color: [0.78, 0.79, 0.82], strength: 0.46 },
    // 0.85 matched the desktop still best (mean difference 3/255 over the totem box; the stills' ray-traced shadow of
    // the frame on the base top is not reproduced, so that surface stays a little brighter here).
    gain: 0.85,
  },
  desktopSpot: {
    heightCss: TOTEM_HEIGHT_CSS,
    widthCss: `calc(${TOTEM_HEIGHT_CSS} * ${349 / 700})`,
    // Centred in the window, 18 px lower than the exact middle so it clears the logo (top 118 px at 900 px).
    stickyTopCss: `calc((100vh - ${TOTEM_HEIGHT_CSS}) / 2 + 18px)`,
    // Centre of the totem at 71.5 % / 28.5 % of a 1440 px window.
    edgeInsetPx: 44,
  },
  phoneSpot: { widthPx: 168, heightPx: 337, sideInsetPx: 24 },
  stills: { desktop: { width: 698, height: 1400 }, phone: { width: 504, height: 1011 } },
  restAngles: { desktop: DESKTOP_SPOT.angleDeg, phone: PHONE_STAGE.angleDeg },
  // ASSUMPTION, matched by eye against D01/D03.
  shadow: { width: 0.94, height: 0.07, centerY: 0.975, strengthClass: "[--device-shadow:0.3] dark:[--device-shadow:0.6]" },
  glowVars: (color) => ({
    "--device-glow-light": `color-mix(in oklch, ${color} 38%, white)`,
    "--device-glow-dark": `color-mix(in oklch, ${color} 34%, black)`,
  }),
  crossing: "turn-front",
};

/* ---------- Migros: iPhone 18 Pro Max, Cosmic Orange ---------- */

/**
 * The stills come from 1100 × 2000 Blender renders (.work/detail-migros/scripts/render_phone.py): 85 mm lens on a
 * 36 mm high sensor, aimed at the phone's centre (its origin) from 5° above, the full render height being
 * FRAME_H = 0.185 m there; cropped to a common 918 × 1877 box at (90, 63). The phone (78 × 163 mm) spans
 * x 66–855, y 24–1853 of the box at ±28°.
 */
const PHONE_FRAME: DeviceFrame = {
  boxAspect: 918 / 1877,
  boxHeightM: (1877 / 2000) * 0.185,
  /** The render centre (550, 1000) in the crop. */
  aimX: (550 - 90) / 918,
  aimY: (1000 - 63) / 1877,
  aimHeightM: 0,
  elevationDeg: 5,
  /** Half the 0.185 m frame over tan(atan(18 / 85)). */
  distanceM: 0.0925 / (18 / 85),
  clipM: 0.2,
  /** Lower edge of the contact shadow (D01: dots 20 px under it). */
  dotsAnchor: 1.0196 + 0.0332,
};

/** Desktop phone box: 662 px at a 900 px window (about 74 %, ASSUMPTION clamped 480–720 px), top 100 px there. */
const PHONE_HEIGHT_CSS = `clamp(480px, ${(662 / 900) * 100}vh, 720px)`;

const iphoneOrange: DeviceProfile = {
  id: "iphone-orange",
  model: () => import("../../../assets/devices/iPhone18ProMax_Orange.glb?url").then((m) => m.default),
  screenMesh: "Screen",
  frame: PHONE_FRAME,
  // After render_phone.py (PHONE_LIGHT = "0.45,60,18,45"): Blender (x, y, z) → three (x, z, −y).
  look: {
    lights: [
      { name: "key", position: [-0.45, 0.55, 0.55], power: 60 }, // upper left, in front
      { name: "fill", position: [0.55, 0.1, 0.4], power: 18 }, // right, low
      { name: "rim", position: [0.25, 0.45, -0.5], power: 45 }, // behind, top
    ],
    world: { color: [0.8, 0.8, 0.82], strength: 0.45 },
    // Matched against the renders (canvas at DPR 2 vs the 918 × 1877 crop, over white; headless Chromium, software
    // GL): mean difference 3.4/255 at −28° (rest), 6.6/255 at 180° (back), 11.6/255 at 90° (edge-on, mostly
    // silhouette). EEVEE's ray-traced reflections on the camera plateau are not reproduced.
    gain: 0.85,
  },
  desktopSpot: {
    heightCss: PHONE_HEIGHT_CSS,
    widthCss: `calc(${PHONE_HEIGHT_CSS} * ${918 / 1877})`,
    // Centred 19 px above the middle (top 100 at 900 px, D01), but on low windows never into the logo row (its lower
    // edge at 91 px; the phone's glass starts 1.3 % below the box top) – unless the dots would leave the window then
    // (box + shadow + 20 px gap + dots, 34 px).
    stickyTopCss:
      `min(max(93px, calc((100vh - ${PHONE_HEIGHT_CSS}) / 2 - 19px)), ` +
      `calc(100vh - ${PHONE_HEIGHT_CSS} * ${PHONE_FRAME.dotsAnchor.toFixed(4)} - 34px))`,
    // Centre of the phone at x 1030 / 410 of a 1440 px window (D01, D03).
    edgeInsetPx: 56,
  },
  phoneSpot: { widthPx: 162, heightPx: 330, sideInsetPx: 24 },
  stills: { desktop: { width: 648, height: 1324 }, phone: { width: 486, height: 990 } },
  restAngles: { desktop: 28, phone: 14 },
  // D01 / D03 / D05: a blurred ellipse, 210 × 44 px at a 662 px box, centred 13 px under the box. Measured on the
  // frames (light): the darkest 20 % black at its centre, flat to ±70 px and gone at ±105 px across, peaked
  // vertically (gone at ±22 px). Drawn separably – the vertical profile as the background, the horizontal one as the
  // mask. Dark: the strength stays the earlier ASSUMPTION (on the near-black page it only dims the glow a little).
  shadow: {
    width: 210 / 324,
    height: 0.0664,
    centerY: 1.0196,
    strengthClass: "[--device-shadow:0.2] dark:[--device-shadow:0.5]",
    paint: {
      background:
        "linear-gradient(to bottom, transparent, rgb(0 0 0 / calc(var(--device-shadow) * 0.08)) 4.5%, " +
        "rgb(0 0 0 / calc(var(--device-shadow) * 0.17)) 13.6%, rgb(0 0 0 / calc(var(--device-shadow) * 0.34)) 22.7%, " +
        "rgb(0 0 0 / calc(var(--device-shadow) * 0.62)) 31.8%, rgb(0 0 0 / calc(var(--device-shadow) * 0.85)) 40.9%, " +
        "rgb(0 0 0 / var(--device-shadow)) 50%, rgb(0 0 0 / calc(var(--device-shadow) * 0.85)) 59.1%, " +
        "rgb(0 0 0 / calc(var(--device-shadow) * 0.62)) 68.2%, rgb(0 0 0 / calc(var(--device-shadow) * 0.34)) 77.3%, " +
        "rgb(0 0 0 / calc(var(--device-shadow) * 0.17)) 86.4%, rgb(0 0 0 / calc(var(--device-shadow) * 0.08)) 95.5%, transparent)",
      mask:
        "linear-gradient(to right, transparent, rgb(0 0 0 / 0.08) 2.4%, rgb(0 0 0 / 0.39) 7.1%, rgb(0 0 0 / 0.67) 11.9%, " +
        "rgb(0 0 0 / 0.82) 16.7%, rgb(0 0 0 / 0.88) 21.4%, rgb(0 0 0 / 0.92) 26.2%, #000 35.7%, #000 64.3%, " +
        "rgb(0 0 0 / 0.92) 73.8%, rgb(0 0 0 / 0.88) 78.6%, rgb(0 0 0 / 0.82) 83.3%, rgb(0 0 0 / 0.67) 88.1%, " +
        "rgb(0 0 0 / 0.39) 92.9%, rgb(0 0 0 / 0.08) 97.6%, transparent)",
    },
  },
  // Handoff §4 "Glow": the project colour at 10 % (light) / 12.8 % (dark) alpha at the centre.
  glowVars: (color) => ({
    "--device-glow-light": `color-mix(in srgb, ${color} 10%, transparent)`,
    "--device-glow-dark": `color-mix(in srgb, ${color} 12.8%, transparent)`,
  }),
  // D01–D12: the same falloff, about 840 px across at 1440 × 900 (measured on D03 / D11: gone ~420 px from the centre;
  // the page glow is 1323 px there), centred on the phone (y 431 at 900 px).
  desktopGlow: { sizeCss: "calc(var(--glow-size, 150vmin) * 0.635)", followY: true },
  crossing: "spin-360",
};

export const DEVICES: Partial<Record<DeviceId, DeviceProfile>> = {
  signage,
  "iphone-orange": iphoneOrange,
};

/** The device has a 3D build (any other id: the page keeps the standard layout / stills). */
export const isBuiltDevice = (id?: DeviceId): id is DeviceId => !!id && !!DEVICES[id];

/** The profile of a device; SPRYTE's totem for an id that is not built (callers check isBuiltDevice first). */
export const deviceProfile = (id: DeviceId = "signage"): DeviceProfile => DEVICES[id] ?? signage;
