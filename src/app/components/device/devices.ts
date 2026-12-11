// The device registry: everything that differs between the 3D props a device page can show (the SPRYTE totem, the
// Migros and the SCRJ Lakers iPhone, the MacBook of Beratungsassistenz – SGKB). The page side (DeviceChapter: spot sizes, stills, shadow, glow) and the 3D layer (DeviceStage,
// engine.ts: model, frame, lights) both read their device's profile from here; layout.ts keeps what all devices share.
//
// The model files stay out of the page's bundle: `model()` is a dynamic import of the file's URL, called by
// DeviceStage alongside the three.js runtime (both lazy), so a GLB is referenced only from a lazy chunk and fetched
// only when the 3D layer starts. A device can be replaced on its own by editing its entry.
import type { DeviceCrossing, DeviceId } from "../../../content/projects";
import { DESKTOP_SPOT, PHONE_STAGE, PUCK_SLIDE } from "./layout";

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
  /**
   * "puck-slide": light powers (W, by light name) and world strength the look eases to while the device tips back,
   * reached at `pitchDeg` (smoothstep of pitch / pitchDeg); the world through the environment's intensity, without a
   * new environment map. Without it nothing depends on the pose.
   */
  flat?: { pitchDeg: number; power: Readonly<Record<string, number>>; worldStrength: number };
}

/** A point of a model in metres, glTF axes (Y up, the screen towards +Z). */
export type ModelPoint = readonly [number, number, number];

export interface DeviceProfile {
  id: DeviceId;
  /** URL of the model (GLB, meshopt + WebP), loaded lazily. */
  model: () => Promise<string>;
  /** Name of the mesh whose material shows the screen pictures (UVs 0..1, glTF orientation). */
  screenMesh: string;
  /**
   * Aspect (width / height) of that display where its bounding box does not give it (a laptop screen is tilted in the
   * model). Default: measured from the bounding box (upright screens).
   */
  screenAspect?: number;
  /** A laptop: the node its lid turns about (an empty at the hinge, glTF extras `close_deg`), for "lid-close". */
  lidNode?: string;
  frame: DeviceFrame;
  look: DeviceLook;
  /** Lights in the dark theme, if they differ (switches with the theme, no reload). Default: `look` in both themes. */
  lookDark?: DeviceLook;
  /**
   * "puck-slide": the model's points that can be its lowest on screen while it tips back (with `frame`'s camera); the
   * slide keeps the lowest of them on the ice line, so the device pivots over its bottom edge. Without them it tips
   * about its origin.
   */
  lowPoints?: readonly ModelPoint[];
  /** Desktop spot (sticky box the device stands in): CSS sizes, and its distance from the content edge. */
  desktopSpot: {
    heightCss: string;
    widthCss: string;
    stickyTopCss: string;
    edgeInsetPx: number;
    /**
     * A wide device (the laptop): the box stands `insetPx` from the WINDOW edge, outside the content column, instead
     * of `edgeInsetPx` inside it. The text column narrows from 520 px down to `textMinPx` to keep `gapPx` to the box;
     * below that the box runs past the window edge by up to `bleed` of its width (clipped), then the gap gives.
     */
    windowEdge?: { insetPx: number; gapPx: number; textMinPx: number; bleed: number };
  };
  /** Spot in the phone stage (px). */
  phoneSpot: { widthPx: number; heightPx: number; sideInsetPx: number };
  /**
   * How the phone stage is laid out: "beside" (default) – the spot on its side, the head column (eyebrow, heading,
   * dots) beside it; "above" – a wide device: the spot centred at the top of the stage (`phoneSpotTopPx` down) and
   * the head under it, the dots on the right of its first row (.work/sgkb/handoff.md §5, M1–M3).
   */
  phoneLayout?: "beside" | "above";
  /** "above": the spot's distance from the stage top (px). */
  phoneSpotTopPx?: number;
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
  /**
   * The glow's opacity over a text-only section that keeps it in the middle of the window (`data-device-glow="centre"`,
   * the reflection ending), as a share of its strength beside the device. Default 1.
   */
  centreGlowOpacity?: number;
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

/* ---------- iPhone 18 Pro Max: Migros (Cosmic Orange), SCRJ Lakers (Burgundy) – one mesh, one framing ---------- */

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

/** The glow's centre colour: the project colour at these alphas (%), light / dark theme. */
const alphaGlow =
  (lightPct: number, darkPct: number) =>
  (color: string): Record<string, string> => ({
    "--device-glow-light": `color-mix(in srgb, ${color} ${lightPct}%, transparent)`,
    "--device-glow-dark": `color-mix(in srgb, ${color} ${darkPct}%, transparent)`,
  });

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
  glowVars: alphaGlow(10, 12.8),
  // D01–D12: the same falloff, about 840 px across at 1440 × 900 (measured on D03 / D11: gone ~420 px from the centre;
  // the page glow is 1323 px there), centred on the phone (y 431 at 900 px).
  desktopGlow: { sizeCss: "calc(var(--glow-size, 150vmin) * 0.635)", followY: true },
  crossing: "spin-360",
};

/**
 * The iPhone mesh's points that can be its lowest on screen with PHONE_FRAME's camera for any yaw −30…30° and pitch
 * −90…0° (R = Ry(yaw) · Rx(pitch) about its centre): the lowest vertex of every pose on a 1° grid, thinned while the
 * lowest point stays within 0.1 mm (0.4 px at a 662 px box) on a 0.5° grid. Taken from the GLB's vertices; at the
 * drawn poses they match the slide renders' lower edges (rest 322.7 px under the centre, flat 66.4 px; the renders
 * 323 and 66.7). Metres, glTF axes. Both colours share the mesh.
 */
const PHONE_LOW_POINTS: readonly ModelPoint[] = [
  [-0.02906, -0.07892, -0.00187], [-0.02788, -0.07961, -0.00182], [-0.02686, -0.08157, 0.00403],
  [-0.02685, -0.08157, 0.00095], [-0.02684, -0.08148, -0.00003], [-0.02684, -0.08148, 0.00521],
  [-0.02681, -0.08126, -0.00077], [-0.02677, -0.08108, -0.00112], [-0.02672, -0.08084, -0.0014],
  [-0.02666, -0.08053, -0.00161], [-0.02077, -0.08168, 0.00406], [-0.02053, -0.0815, -0.0004],
  [-0.00348, -0.08168, 0.00071], [0.02528, -0.08134, -0.00077], [0.02529, -0.08142, 0.00568],
  [0.02531, -0.08164, 0.00403], [0.02662, -0.08053, -0.00161], [0.02669, -0.08084, -0.0014],
  [0.02681, -0.08148, -0.00003], [0.02682, -0.08154, 0.00046], [0.02824, -0.08091, -0.00112],
  [0.02836, -0.08137, 0.00467], [0.0292, -0.07934, -0.00182],
];

/** Light powers (W) of the dark theme, handoff §10. */
const PHONE_DARK_POWER: Record<string, number> = { key: 100, fill: 34, rim: 95 };

/**
 * SCRJ Lakers: the same iPhone in its original Burgundy (the third-party model's own colour, ATTRIBUTIONS.md). Frame,
 * spots, stills, shadow, light look and desktop glow are the orange phone's; its own: the model, stronger lights in the
 * dark theme, the glow strength and the puck slide.
 */
const iphoneBurgundy: DeviceProfile = {
  ...iphoneOrange,
  id: "iphone-burgundy",
  model: () => import("../../../assets/devices/iPhone18ProMax_Burgundy.glb?url").then((m) => m.default),
  // Handoff §10: on black the burgundy rim reaches only 2.6:1 with the standard lights; ×1.7 (render
  // `phone_s3_m28_dk`: world 0.75, key 100, fill 34, rim 95 instead of 0.45 / 60 / 18 / 45) gives 3.6:1 on black
  // and 3.4:1 on the 13 % glow. Same light positions and world colour.
  lookDark: {
    ...iphoneOrange.look,
    lights: iphoneOrange.look.lights.map((light) => ({ ...light, power: PHONE_DARK_POWER[light.name] ?? light.power })),
    world: { ...iphoneOrange.look.world, strength: 0.75 },
    // Lying flat in the puck slide the lit bottom edge faces the camera: with the ×1.7 lights it turns light pink.
    // The standard lights and world there (handoff §10: the flat pose reaches 3.7:1 on the 13 % glow with them); the
    // rest pose keeps the stronger ones.
    flat: {
      pitchDeg: -PUCK_SLIDE.pitchDeg,
      power: Object.fromEntries(iphoneOrange.look.lights.map((light) => [light.name, light.power])),
      worldStrength: iphoneOrange.look.world.strength,
    },
  },
  lowPoints: PHONE_LOW_POINTS,
  // Handoff §5 / §10: 10 % (light) / 13 % (dark).
  glowVars: alphaGlow(10, 13),
  crossing: "puck-slide",
};

/* ---------- MacBook Pro 16: Beratungsassistenz – SGKB ---------- */

/**
 * The stills come from 1600 × 1280 Blender renders ($SRC = /Users/raphi/orca/projects/MyPortfolio/.work/detail-sgkb,
 * scripts/render_macbook.py, crop in scripts/prep_assets.py): 85 mm lens on a 36 mm WIDE sensor (sensor_fit
 * horizontal), aimed from 14° above at the point AIM_Z above the base's underside centre (the model's origin), the full
 * render WIDTH being FRAME_W = 0.50 m there – so 0.40 m high; cropped to one box for every pose, 1368 × 1042 at
 * (116, 88) (renders/meta.json). The laptop (base 355 × 247 mm) fills it to its outer edge at ±18°.
 */
const MACBOOK_FRAME_W = 0.5;
const MACBOOK_FRAME: DeviceFrame = {
  boxAspect: 1368 / 1042,
  boxHeightM: (1042 / 1280) * MACBOOK_FRAME_W * (1280 / 1600),
  /** The render centre (800, 640) in the crop. */
  aimX: (800 - 116) / 1368,
  aimY: (640 - 88) / 1042,
  /**
   * AIM_Z of the renders. Not written down with them; fitted on their silhouettes (alpha > 8) with this camera in
   * three.js: 0.100 m gives an overlap (IoU) of 0.996–0.998 at −18° / +18° open, the lid at 55° / 93° and shut;
   * 0.095 and 0.105 give 0.87–0.96.
   */
  aimHeightM: 0.1,
  elevationDeg: 14,
  /** Half the 0.50 m frame width over tan(atan(18 / 85)). */
  distanceM: MACBOOK_FRAME_W / 2 / (18 / 85),
  /** The open lid's top is 0.24 m above the base; the base's corners 0.22 m from its centre. */
  clipM: 0.4,
  /** The box's lower edge (handoff §5: dots 20 px under the box, y 712 at 1440 × 900). */
  dotsAnchor: 1,
};

/** Desktop laptop box (handoff §5): 640 × 488 at 1440 px (44.5 % of the window width, clamped 520–760 px). */
const MACBOOK_WIDTH_CSS = "clamp(520px, 44.5vw, 760px)";
const MACBOOK_HEIGHT_CSS = `calc(${MACBOOK_WIDTH_CSS} / ${(1368 / 1042).toFixed(5)})`;

const macbook: DeviceProfile = {
  id: "macbook",
  model: () => import("../../../assets/devices/MacBookPro16.glb?url").then((m) => m.default),
  screenMesh: "Screen",
  // contracts §1: the display is 343.9 × 222.5 mm incl. the black strip beside the notch; the screen pictures
  // (2880 × 1864 / 1440 × 932) have the same aspect, so the cover fit cuts nothing.
  screenAspect: 343.9 / 222.5,
  lidNode: "Lid",
  frame: MACBOOK_FRAME,
  // After render_macbook.py (MB_LIGHT "0.32,5,2.5,7", handoff §13): area lights aimed at (0, 0, AIM_Z); Blender
  // (x, y, z) → three (x, z, −y). Same look in the dark theme (handoff §7).
  look: {
    lights: [
      { name: "key", position: [-0.9, 1.1, 1.0], power: 5 }, // upper left, in front
      { name: "fill", position: [1.0, 0.3, 0.8], power: 2.5 }, // right, low
      { name: "rim", position: [0.5, 0.9, -1.0], power: 7 }, // behind, top
    ],
    world: { color: [0.8, 0.8, 0.82], strength: 0.32 },
    gain: 0.85,
  },
  desktopSpot: {
    heightCss: MACBOOK_HEIGHT_CSS,
    widthCss: MACBOOK_WIDTH_CSS,
    // Centred between the logo row and the menu pill: top 204 at 900 px (2 px above the window's middle).
    stickyTopCss: `calc((100vh - 4px - ${MACBOOK_HEIGHT_CSS}) / 2)`,
    edgeInsetPx: 24,
    // Box x 776 (right) / 24 (left) at 1440: 24 px from the window edge, 64 px to the 520 px text column; text column
    // at least 440 px; from 1024 to ~1100 px the box runs past the window edge by up to 8 % of its width.
    windowEdge: { insetPx: 24, gapPx: 64, textMinPx: 440, bleed: 0.08 },
  },
  // Phone (M1–M3): 300 × 229, centred, 8 px under the stage top; the head under it.
  phoneSpot: { widthPx: 300, heightPx: 229, sideInsetPx: 45 },
  phoneLayout: "above",
  phoneSpotTopPx: 8,
  // media (sgkb/images/index.ts): desktop renders 1368 × 1042 (the crop box), phone front views 600 × 458.
  stills: { desktop: { width: 1368, height: 1042 }, phone: { width: 600, height: 458 } },
  // Handoff §4: turned 18° towards the page centre on the desktop, facing front on phones.
  restAngles: { desktop: 18, phone: 0 },
  // The renders have no shadow (transparent film) and the frames show none beyond the glow: a faint ellipse under
  // the base's footprint (its centre, the model's origin, at 0.86 of the box height with this camera; the footprint
  // about 0.85 × 0.18 of the box at ±18°), a little larger than it so that only a soft edge shows under the front.
  // ASSUMPTION – the strength is the designer's call.
  shadow: { width: 0.9, height: 0.2, centerY: 0.86, strengthClass: "[--device-shadow:0.12] dark:[--device-shadow:0.35]" },
  // Handoff §10: 10 % (light) / 20 % (dark).
  glowVars: alphaGlow(10, 20),
  desktopGlow: { sizeCss: "calc(var(--glow-size, 150vmin) * 0.695)", followY: true },
  // Handoff §10: 6 % behind the text-only ending (text/secondary on it 4.70:1; at 10 % it would be 4.45:1) – 0.6 of
  // the 10 % light glow, 12 % in the dark theme.
  centreGlowOpacity: 0.6,
  crossing: "lid-close",
};

export const DEVICES: Partial<Record<DeviceId, DeviceProfile>> = {
  signage,
  "iphone-orange": iphoneOrange,
  "iphone-burgundy": iphoneBurgundy,
  macbook,
};

/** The device has a 3D build (any other id: the page keeps the standard layout / stills). */
export const isBuiltDevice = (id?: DeviceId): id is DeviceId => !!id && !!DEVICES[id];

/** The profile of a device; SPRYTE's totem for an id that is not built (callers check isBuiltDevice first). */
export const deviceProfile = (id: DeviceId = "signage"): DeviceProfile => DEVICES[id] ?? signage;
