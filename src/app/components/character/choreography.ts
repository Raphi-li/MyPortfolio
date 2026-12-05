// Every tunable of the character's performance on the page, in one place. No three.js import: this file is part of
// the initial bundle (CharacterStage needs the resting layout before the engine has loaded).
//
// Source of the numbers: .work/3d-character-home/design-spec.md (Figma section 28:2). [F] = drawn in Figma,
// [D] = derived from the drawing, [R] = design's recommendation, [T] = tuned in the browser during integration.
import type { Easing, Placement } from "./types";

export interface StageVariant {
  /** Body height at rest (soles to hair): the smallest of these. Fractions of the window width / height, px cap. */
  restHeight: { ofWidth: number; ofHeight: number; maxPx?: number };
  /** Body height while walking in, as a fraction of the resting height (the whole body is visible). */
  walkRatio: number;
  /** Centre line of the resting character, measured from the right window edge in resting body heights. */
  restFromRight: number;
  /** ... but not further right than half the window plus this many px (very wide windows). */
  restMaxFromCentrePx?: number;
  /** Soles below the bottom window edge at rest, in resting body heights: the edge crops just below the hands. */
  solesBelow: number;
  /** Soles above the bottom window edge while walking, px. */
  walkSolesAbove: number;
  /** Rotation at rest in radians; 0 faces the viewer. */
  restYaw: number;
}

export const choreography = {
  /** Windows at least this wide use `desktop`, narrower ones `mobile` (same breakpoint as the hero layout, `lg`). */
  breakpoint: 1024,

  desktop: {
    restHeight: { ofWidth: 0.5094, ofHeight: 0.815, maxPx: 900 }, // [D] frame 3: 733.5 px at 1440 x 900; cap [R]
    walkRatio: 0.8, // [D] 586.8 / 733.5
    restFromRight: 0.4117, // [D] 302 px at 1440
    restMaxFromCentrePx: 600, // [R]
    solesBelow: 0.1755, // [D] crop line 82.45 % from the top
    walkSolesAbove: 20, // [F] 19.8
    restYaw: 0,
  } satisfies StageVariant,

  mobile: {
    restHeight: { ofWidth: 0.652, ofHeight: 0.301 }, // [D] frame M3: 254.3 px at 390 x 844
    walkRatio: 0.808, // [D]
    restFromRight: 0.2996, // [D] 76.2 px at 390
    solesBelow: 0.1755, // [D]
    walkSolesAbove: 11, // [F] 10.7
    restYaw: 0,
  } satisfies StageVariant,

  intro: {
    /** The walk starts with the body centre this many walking body heights left of the window (fully outside). */
    startOutside: 0.3, // [R] 0.25; 0.3 after review: at 0.25 a swinging hand showed in the first frame
    /** The walk cycle is sped up so that the walk takes about this long ... */
    walkSeconds: 4.0, // [R]
    /** ... within these limits. Travel speed and clip speed scale together, so the feet do not slide. */
    timeScale: [1.2, 1.6] as [number, number], // [R]
    /** Turn from the side view to the viewer; it starts when the walk begins to slow into Idle (0.3 s fade). */
    turn: { duration: 0.6, ease: [0.65, 0, 0.35, 1] as Easing }, // [R]
    /** Grow from walking to resting size with the head top staying put; starts half-way through the turn. */
    stepCloser: { delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] as Easing }, // [R]
    /** Pause between arriving and the first wave. */
    settle: 0.3, // [R]
    /** Play the walk-in only on the first mount after a page load; later mounts (route changes) start at rest. */
    oncePerPageLoad: true, // product decision, listed for Raphi
    /** Wave once when the character starts at rest after a route change. */
    waveOnReturn: true,
    /** Fade when the character appears at rest instead of walking in (return visit, already scrolled past the hero). */
    fadeInMs: 300, // [R]
  },

  idle: {
    /** Seconds between two gestures at rest, measured from the end of the previous one. */
    gestureEvery: [12, 20] as [number, number], // [R]
    /** Share of pointing among the gestures (the rest are waves). */
    pointShare: 0.4, // [R]
    /** Never the same gesture more often in a row than this. */
    maxRepeats: 2, // [R]
    /** No gesture starts until the page has not been scrolled for this long. */
    scrollQuietMs: 1000, // [R]
  },

  /** Height of the fixed site header (px). */
  headerPx: 56,

  point: {
    /** The arm is aimed at the centre of this element, only while it is inside the window; otherwise it waves. */
    targetSelector: "[data-character-target]",
    /** Limits of the aim, degrees above the horizontal. */
    elevation: [-10, 80] as [number, number], // [R]
  },

  /**
   * End of the page. "ride": the character is pushed up by the footer and stands on its upper edge (cropped by that
   * edge, never over footer content) – pure CSS, `position: sticky` inside <main>. "behind": a fixed layer, the
   * footer slides over it. "front": a fixed layer in front of the footer.
   * The pause button always rides up, so it is never hidden or on top of footer content.
   */
  footer: "ride" as "ride" | "behind" | "front",

  /** The character must not hide the control someone is about to use. */
  cover: {
    /** The character's box for these checks: this many body heights either side of its centre line. */
    reach: 0.3,
    /**
     * While the mouse (fine pointers only) is over a link or button behind the character, the character turns
     * translucent. (A control with keyboard focus behind it always makes it disappear – WCAG 2.4.11, no switch.)
     */
    revealOnHover: true,
    hoverOpacity: 0.15,
  },

  /** Round pause / play button next to the character (px). */
  pauseButton: {
    size: 44,
    /** Desktop: right of the character, this many resting body heights from its centre line, bottom corner. */
    desktop: { fromCentre: 0.27, edge: 24, bottom: 24 }, // [T]
    /** Mobile: left of the character (its right margin is too narrow), gap to the hanging hand. */
    mobile: { halfBody: 0.215, gap: 8, bottom: 12 }, // [T]
  },

  /** Contact shadow under the feet (only seen while the feet are on screen, i.e. during the walk-in). */
  shadowOpacity: { light: 0.15, dark: 0 }, // [R] <= 15 % in light, none in dark

  /** Device pixel ratio cap of the canvas. */
  maxPixelRatio: { desktop: 2, mobile: 2 },

  /** sessionStorage key of the pause choice. */
  pausedStorageKey: "raphi.character.paused",

  /**
   * Where the figure sits inside the still render (assets/home/Raphi_Mii_4K.webp, 1080 x 1350), as fractions of the
   * image: top of the hair, soles, centre line; plus the image's aspect ratio. Measured from its alpha channel.
   * Placing the figure on the resting character gives the box of spec section 9 (height 1.3804 x H_rest,
   * left = centre - 0.5358 x H_rest, bottom 0.3524 x H_rest below the window).
   */
  fallbackFigure: { top: 0.1474, bottom: 0.8719, centerX: 0.4852, aspect: 1080 / 1350 },
};

export type Choreography = typeof choreography;

/** Ground speed of the Walk clip in body heights per second at timeScale 1 (model README). */
const WALK_SPEED = 0.3833;

export interface StageLayout {
  desktop: boolean;
  /** Start of the walk-in: off screen on the left, side view. */
  enter: Placement;
  /** End of the walk: same size, at the resting x. */
  walkEnd: Placement;
  /** Resting placement: large, cropped by the bottom edge, facing the viewer. */
  rest: Placement;
  walkTimeScale: number;
  /** Top-left corner of the pause button, measured from the left and the bottom window edge. */
  button: { left: number; bottom: number; size: number };
}

/**
 * Placements in CSS px for a stage of `width` x `height`. The stage is one small viewport high (100svh), so on
 * phones the browser toolbar does not resize the character.
 */
export function stageLayout(width: number, height: number, config: Choreography = choreography): StageLayout {
  const desktop = width >= config.breakpoint;
  const v: StageVariant = desktop ? config.desktop : config.mobile;

  const restHeight = Math.min(
    v.restHeight.ofWidth * width,
    v.restHeight.ofHeight * height,
    v.restHeight.maxPx ?? Infinity,
  );
  let restX = width - v.restFromRight * restHeight;
  if (v.restMaxFromCentrePx !== undefined) restX = Math.min(restX, width / 2 + v.restMaxFromCentrePx);
  const rest: Placement = { x: restX, feetY: height + v.solesBelow * restHeight, height: restHeight, yaw: v.restYaw };

  const walkHeight = v.walkRatio * restHeight;
  const side = Math.PI / 2; // walking to the right
  const enter: Placement = {
    x: -config.intro.startOutside * walkHeight,
    feetY: height - v.walkSolesAbove,
    height: walkHeight,
    yaw: side,
  };
  const [slow, fast] = config.intro.timeScale;
  const natural = (restX - enter.x) / (WALK_SPEED * walkHeight * config.intro.walkSeconds);

  const b = config.pauseButton;
  const button = desktop
    ? {
        left: Math.min(width - b.desktop.edge - b.size, restX + b.desktop.fromCentre * restHeight),
        bottom: b.desktop.bottom,
        size: b.size,
      }
    : {
        left: Math.max(8, restX - b.mobile.halfBody * restHeight - b.mobile.gap - b.size),
        bottom: b.mobile.bottom,
        size: b.size,
      };

  return {
    desktop,
    enter,
    walkEnd: { ...enter, x: restX },
    rest,
    walkTimeScale: Math.min(fast, Math.max(slow, natural)),
    button,
  };
}

/** CSS box (px) of the still image so that its figure covers the resting character (spec section 9). */
export function fallbackBox(layout: StageLayout, config: Choreography = choreography) {
  const f = config.fallbackFigure;
  const imageHeight = layout.rest.height / (f.bottom - f.top);
  const imageWidth = imageHeight * f.aspect;
  return {
    left: layout.rest.x - f.centerX * imageWidth,
    top: layout.rest.feetY - f.bottom * imageHeight,
    width: imageWidth,
    height: imageHeight,
  };
}
