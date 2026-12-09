// Sizes and positions shared by the project page (ProjectDetail: chapters, device spots, sticky phone stages) and the
// 3D device layer (DeviceStage). One place, so the 3D totem, the fallback stills and the empty spot boxes agree.
// Values from the build notes (".work/…/handoff.md", sections 3, 5, 6); the ones marked ASSUMPTION are the designer's.

import type { DeviceSide } from "../../../content/projects";

/** Desktop layout from Tailwind `lg` up; below that the phone layout with sticky stages. */
export const DEVICE_DESKTOP_QUERY = "(min-width: 1024px)";

/** Aspect (width / height) of the totem box = of the fallback stills (desktop 698 × 1400, phone 504 × 1011). */
export const TOTEM_BOX_ASPECT = 349 / 700;

/**
 * Desktop: the totem box. Height about 78 % of the window (ASSUMPTION, clamped 520–760 px), width from the aspect.
 * The spot is sticky: it stays in view while its chapter is read; `top` centres it in the window, 18 px lower than
 * the exact middle so it clears the logo (top 118 px at 900 px window height).
 */
export const DESKTOP_SPOT = {
  heightCss: "clamp(520px, 78vh, 760px)",
  widthCss: `calc(clamp(520px, 78vh, 760px) * ${349 / 700})`,
  stickyTopCss: "calc((100vh - clamp(520px, 78vh, 760px)) / 2 + 18px)",
  /** Turn of the totem (degrees about the vertical axis): the display faces the text column. */
  angleDeg: 28,
  /** Text column width. */
  textColumnPx: 520,
} as const;

/**
 * Phone (below `lg`): a stage at the start of each device chapter (ASSUMPTION, M1–M4). It is sticky only where the
 * window is high enough for the stage AND some text below it (WCAG 1.4.10 / 2.4.11: a landscape phone at 390 px or a
 * desktop window at 200 % zoom must not be filled by a pinned stage); below that it scrolls with the page.
 * `heightPx` is the stage's minimum height: with larger text spacing (WCAG 1.4.12) it grows.
 */
export const PHONE_STAGE = {
  heightPx: 344,
  stickyTopPx: 64,
  /** Where the stage is sticky. Keep in sync with PHONE_STAGE_CLASS. */
  stickyQuery: "(min-height: 640px)",
  /** Soft lower edge of the stage (page colour fading out). */
  edgePx: 28,
  /**
   * The stage's glow: an ellipse centred on the spot, as wide as the page glow on phones (theme.css
   * `--glow-size-mobile`, 568 px at 390 × 844) and as high as the stage, so it has faded out at the stage's edges and
   * nothing marks the edge where the text scrolls under it. Being lower than the page glow, it keeps its strength
   * further out (falloff stops, theme.css defaults 35 % / 68 %), so it reads like M1/M2.
   */
  glow: { widthCss: "var(--glow-size-mobile, 568px)", midStop: "50%", farStop: "80%" },
  spot: { widthPx: 168, heightPx: 337, sideInsetPx: 24 },
  headColumnPx: 158,
  angleDeg: 14,
} as const;

/**
 * Stacking (z-index in the page's stacking context, see Layout.tsx and the layer notes in DeviceStage.tsx).
 * The phone stage is two sticky boxes on top of each other: the backdrop (page colour, glow, soft lower edge) that the
 * chapter's text scrolls under, and the stage itself (heading column + spot), so the totem can pass between them.
 */
export const DEVICE_Z = {
  /** The 3D layer at rest and while entering / leaving: above the top fade (20), below the pills (40). */
  layerRest: 30,
  /** The 3D layer while changing sides: below all page content (above the desktop glow, z −1, by DOM order). */
  layerBehind: -1,
  /** … on phones with sticky stages: above the stage backdrops, below the stages' text. */
  layerBehindStage: 11,
} as const;

/**
 * Behind the text, the totem is also below the top fade (z 20), which washes out its top (it stands right under the
 * logo row). So that this does not happen in one frame when a change of sides begins, the layer – still above the
 * fade – first fades its own top out with the fade's profile (theme.css `.top-fade`: page colour 100 % → hold opacity
 * at the hold stop → 0 at the fade's height), `--veil` 0 → 1 over the first DEVICE_VEIL_RAMP of the travel (the eased
 * totem has not left its spot yet), and only then drops behind the text: the picture does not change at that moment.
 * The same backwards at the end. Two mask layers: the gradient as high as the fade, opaque below it.
 */
export const DEVICE_VEIL_RAMP = 0.1;
/**
 * Behind the text, the totem (canvas, contact shadow, dots) is dimmed to this opacity, so the text over it keeps its
 * contrast (WCAG 1.4.3): the white bezel behind light text in dark mode, the dark edges behind dark text in light mode.
 * Ramped with the veil (same DEVICE_VEIL_RAMP), full strength at rest; the theme is the `dark` class on <html>.
 */
export const DEVICE_CROSSING_DIM = { light: 0.12, dark: 0.2 } as const;
export const DEVICE_VEIL_MASK = {
  image:
    "linear-gradient(to bottom, rgb(0 0 0 / calc(1 - var(--veil))) 0%, " +
    "rgb(0 0 0 / calc(1 - var(--veil) * var(--top-fade-hold-opacity))) var(--top-fade-hold-stop), #000 100%), " +
    "linear-gradient(#000, #000)",
  size: "100% var(--device-fade-h), 100% calc(100% - var(--device-fade-h))",
  position: "top, bottom",
  repeat: "no-repeat",
} as const;
/** The fade's height on the device layer (theme.css: `--top-fade-height-mobile`, from `lg` `--top-fade-height`). */
export const DEVICE_FADE_HEIGHT_CLASS = "[--device-fade-h:var(--top-fade-height-mobile)] lg:[--device-fade-h:var(--top-fade-height)]";

/**
 * Classes of the phone stage's two boxes. Sticky (top `--stage-top`) only in PHONE_STAGE.stickyQuery; otherwise in the
 * flow, the backdrop below everything (z −2: under the 3D layer's z −1 too, so a passing totem shows over its glow).
 */
export const PHONE_STAGE_CLASS = {
  backdrop:
    "relative -z-[2] [@media(min-height:640px)]:sticky [@media(min-height:640px)]:top-[var(--stage-top)] [@media(min-height:640px)]:z-10",
  stage:
    "relative [@media(min-height:640px)]:sticky [@media(min-height:640px)]:top-[var(--stage-top)] [@media(min-height:640px)]:z-[12]",
  /** Focused links / buttons in the text keep clear of the pinned stage (only where it is pinned). */
  textClearance:
    "[@media(min-height:640px)]:[&_a]:scroll-mt-[var(--stage-clearance)] [@media(min-height:640px)]:[&_button]:scroll-mt-[var(--stage-clearance)]",
} as const;

/** Scale of the totem at the half-way point of a change of sides, so it passes between the logo and the menu pill. */
export const TRAVEL_SCALE_DIP = 0.86;

/** Display change: cross-fade on scroll (ms), and under reduced motion (ms). */
export const SCREEN_FADE_MS = 300;
export const SCREEN_FADE_REDUCED_MS = 200;

/**
 * How the totem fills its box – the framing of the fallback stills, so that the 3D totem at rest covers its still.
 * The stills are an 838 × 1681 crop (x 181, y 84) of 1200 × 1800 Blender renders (media/blender/render_totem.py):
 * 85 mm lens on a 36 mm high sensor, aimed at the point 0.83 m above the base centre from 5° above, the full
 * render height being 1.92 m at that point. Measured from the renders, not assumed.
 */
export const TOTEM_FRAME = {
  /** Height of the box in metres at the aim point (1681 / 1800 × 1.92 m). */
  boxHeightM: (1681 / 1800) * 1.92,
  /** Where the aim point lies in the box, as fractions of its width and height ((600 − 181) / 838, (900 − 84) / 1681). */
  aimX: (600 - 181) / 838,
  aimY: (900 - 84) / 1681,
  /** The aim point above the base centre (m) and the camera's elevation (degrees). */
  aimHeightM: 0.83,
  elevationDeg: 5,
  /** Distance camera → aim point (m): half the 1.92 m frame over tan(atan(18 / 85)). */
  distanceM: 0.96 / (18 / 85),
  /** Lower edge of the base in the box (fraction of its height; 1668 / 1681 at ±28°). */
  baseBottom: 1668 / 1681,
} as const;

/** CSS contact shadow under the base, in fractions of the totem box (ASSUMPTION, matched by eye against D01/D03). */
export const CONTACT_SHADOW = { width: 0.94, height: 0.07, centerY: 0.975 } as const;
/** The contact shadow's paint, the same under the 3D totem and under a still (so the hand-over does not change it). */
export const SHADOW_GRADIENT =
  "radial-gradient(closest-side, rgb(0 0 0 / var(--device-shadow)), rgb(0 0 0 / calc(var(--device-shadow) * 0.4)) 55%, transparent 100%)";
/** Sets `--device-shadow` for the light and the dark theme. */
export const SHADOW_STRENGTH_CLASS = "[--device-shadow:0.3] dark:[--device-shadow:0.6]";

/**
 * The glow in the project colour behind the device: desktop one fixed layer that follows the totem (DeviceStage),
 * phone one per sticky stage (DeviceChapter). The colour is mixed towards the page colour, like the one-pager's tints;
 * `glowVars()` gives both themes' colours, `GLOW_COLOR_CLASS` picks the theme's one as `--device-glow`.
 */
export const GLOW_GRADIENT =
  "radial-gradient(closest-side, var(--device-glow) 0%, " +
  "color-mix(in srgb, var(--device-glow) var(--glow-falloff-mid-strength, 58%), transparent) var(--glow-falloff-mid-stop, 35%), " +
  "color-mix(in srgb, var(--device-glow) var(--glow-falloff-far-strength, 20%), transparent) var(--glow-falloff-far-stop, 68%), " +
  "transparent 100%)";
export const glowVars = (color: string) => ({
  "--device-glow-light": `color-mix(in oklch, ${color} 38%, white)`,
  "--device-glow-dark": `color-mix(in oklch, ${color} 34%, black)`,
});
export const GLOW_COLOR_CLASS = "[--device-glow:var(--device-glow-light)] dark:[--device-glow:var(--device-glow-dark)]";
/** No glow with reduced transparency or forced colours (plain page colour). */
export const GLOW_HIDDEN_CLASS = "[@media(prefers-reduced-transparency:reduce)]:hidden forced-colors:hidden";

/** Desktop progress dots: gap between the lower edge of the base and the dots (px). */
export const DOTS_GAP_PX = 20;

/**
 * The change of sides is tied to where the NEXT chapter's top edge is in the window: it starts when that edge is at
 * `travelFrom` of the window height and ends at `travelTo` (desktop). The totem leaves on its own side to
 * `exitCentre` of the window width when a section without the device follows, and comes back from there.
 * Leaving and coming back have windows of their own, so the totem never passes over that section's content (it is
 * drawn above the page): it leaves while the section's top moves from `exitFrom` to `exitTo` – its tiles are still
 * below the totem's base then – and comes back while the next chapter's top moves from `enterFrom` to `enterTo`,
 * once the section's last content has moved above the totem's head. With the 75 → 25 % window it crossed the Process
 * and Testing tiles (checked at 1440 × 900, 1280 × 720, 1024 × 768, German).
 */
export const DESKTOP_TRAVEL = {
  travelFrom: 0.75,
  travelTo: 0.25,
  exitFrom: 1,
  exitTo: 0.7,
  enterFrom: 0.3,
  enterTo: 0,
  exitCentre: { right: 1.15, left: -0.15 },
} as const;

/** Rotation of the totem in degrees for a side: right = turned towards text on the left (negative), left = positive. */
export const angleFor = (side: DeviceSide, desktop: boolean) =>
  (side === "right" ? -1 : 1) * (desktop ? DESKTOP_SPOT.angleDeg : PHONE_STAGE.angleDeg);

/**
 * DOM contract between the page and the 3D layer (see .work/spryte-3d-totem/contracts.md):
 * - `data-device-root` on the element that holds all chapters (DeviceStage gets its ref),
 * - `data-device-chapter="<StoryChapter>"` on each chapter section that shows the device,
 * - `data-device-spot` + `data-side` + `data-screen` on the empty box the totem stands in (one per chapter and
 *   layout – the page renders the spot of the active layout only),
 * - `data-device-gap` on each section between device chapters that has no device (the totem leaves to its side).
 */
export const DEVICE_ATTR = {
  root: "data-device-root",
  chapter: "data-device-chapter",
  spot: "data-device-spot",
  side: "data-side",
  screen: "data-screen",
  gap: "data-device-gap",
} as const;
