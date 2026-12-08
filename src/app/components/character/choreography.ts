// Every tunable of the character's performance on the page, in one place. No three.js import: this file is part of
// the initial bundle (CharacterStage needs the resting layout before the engine has loaded).
//
// Source of the numbers: .work/3d-character-home/design-spec.md (Figma section 28:2). [F] = drawn in Figma,
// [D] = derived from the drawing, [R] = design's recommendation, [T] = tuned in the browser during integration.
// One-pager (the `contact` block, the phone pause button, `topInsetPx`): .work/onepager/handoff.md section 4 and
// the frames D1 / D7 / D8 and M1 / M6 / M7.
import type { Easing, Placement } from "./types";

/**
 * The places the character can stand in. "rest": its corner. "contact": the Contact place (desktop: under the
 * Contact block; phones: its corner, raised). "duck": phones only, lowered in its corner while the hobby pile is
 * where it would stand.
 */
export type Spot = "rest" | "contact" | "duck";

/** What the page asks of the character right now (read from the DOM by CharacterStage). */
export interface PageState {
  spot: Spot;
  /** Centre of the Contact block, px from the left edge of the stage; null while the block is not on the page. */
  contactX: number | null;
  /**
   * Lower edge of the Contact block, px from the top edge of the stage (kept within the stage). Null while the
   * block is not on the page, not in the window, or not above where the character stands.
   */
  contactFloor: number | null;
}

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

  /**
   * Top band of the window (px) in which page content does not count as visible: there is no header any more, but
   * the upper part of the top fade (140 px high, 120 px on phones, opaque at the very top) hides what scrolls under
   * the logo. Used for "is the point target in view" and for "has the visitor scrolled past the hero".
   */
  topInsetPx: 48, // [D] about the upper third of the fade (was headerPx 56, the fixed header)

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
   * The pause button rides up with the stage on desktop, so it is never hidden or on top of footer content; on
   * phones it is fixed in the top right window corner (see `pauseButton.mobile`).
   */
  footer: "ride" as "ride" | "behind" | "front",

  /** The Contact place and, on phones, the ducked place. */
  contact: {
    /**
     * The Contact section's block with name / links / university. Desktop: the character stands centred under it.
     * Everywhere: the character never covers it (see `gapPx`). Phones: it also triggers the raise.
     */
    selector: "[data-character-contact]",
    /**
     * The head keeps this many px below the block wherever that is needed: the character then stands lower than
     * its place (and follows the block while the page scrolls) ...
     */
    gapPx: 20, // [F] D7: "about 20 px under the university line"
    /** ... with this time constant (s); at once when frozen. */
    followSeconds: 0.08, // [T]
    desktop: {
      /**
       * The character goes to the Contact place when the footer is reached: the lower edge of <main> (= the upper
       * edge of the footer, where the stage starts to ride up) is at least this many px above the bottom window
       * edge. It walks back as soon as it is not.
       */
      footerPx: 1, // Raphi 2026-12-07: "only when reaching the footer", "start instantly"
      /**
       * Soles below the bottom edge of the stage at the Contact place, in resting body heights (at rest: 0.1755).
       * The edge crops under the collar: head and shoulders show.
       */
      solesBelow: 0.53, // [T] Raphi 2026-12-07: "down to the shoulders" (D7 drew 0.4073 = 170 px lower than at rest)
      /** The block wins over the place as long as this share of the body height still shows (hair and eyes). */
      minVisible: 0.2, // [T]
      /**
       * false: the head only keeps below the block at the Contact place; at the resting place the block passes
       * behind the character until the footer is reached (Raphi: it moves "only when reaching the footer").
       * true: the resting character also goes down for the block and comes up under it.
       */
      clearAtRest: false,
      /**
       * The centre line is the centre of the block, but never right of the resting place and never so far left that
       * the figure (`halfBody` either side) comes closer to the window centre than this many px: the menu pill sits
       * there, and the message window ends left of it.
       */
      clearOfCentrePx: 114, // [D] half the menu pill (196 px in D7) + 16 px
      halfBody: 0.215, // [T] centre line to the hanging hand, in body heights
    },
    /** The walk between the resting place and the Contact place (desktop). Walk clip, straight line, side view. */
    walk: {
      /** Playback speed of the walk cycle; the travel speed along the line follows it (0.3833 body heights / s). */
      timeScale: 1, // [T] the natural pace of the clip
      /** Quarter turn from the viewer to the side view; a turn-around takes twice as long. */
      turnOut: { duration: 0.4, ease: [0.65, 0, 0.35, 1] as Easing }, // [T]
      /** The legs start this long after the turn has begun (twice as long for a turn-around). */
      lead: 0, // Raphi 2026-12-07: it starts at once (was 0.15 [T])
      /** Shorter distances than this (px) are not walked: the character is simply moved over `slide`. */
      minPx: 40, // [T]
      // The turn back to the viewer is `intro.turn`, started when the walk begins to slow into Idle.
    },
    mobile: {
      /**
       * Phones: the character comes up while at least `enter` of the block's height is inside the window, and goes
       * back when less than `leave` of it is (the gap keeps it from flickering on the threshold) ...
       */
      visibleShare: { enter: 0.5, leave: 0.4 }, // [R] handoff: "half of the block visible"; leave [T]
      /** ... by this many resting body heights ... */
      raise: 0.315, // [D] frames M1 / M7: stand-in 80 px higher, 80 / 254
      /** ... but its soles never come higher above the bottom edge than this (px): it must not float. */
      maxSolesAbove: 11, // [T] = mobile.walkSolesAbove, the line it walks in on
      /** The block wins over the place completely: the character may go all the way under the edge for it. */
      minVisible: 0, // [T]
    },
    /**
     * Phones: lowered in its corner while a marked element (the hobby pile; any number of elements may carry the
     * attribute) is where it would stand.
     */
    duck: {
      selector: "[data-character-duck]",
      /** Share of the body height that still shows above the bottom edge: the hair and the eyes. */
      visible: 0.23, // [D] frame M6: about 59 px of the stand-in
      /** The pile counts as "there" this many px before it reaches the character (rotated prints hang over). */
      marginPx: 40, // [T]
    },
    /** Moves without a walk (phones: up / down; desktop: small corrections). Immediate when frozen. */
    slide: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as Easing }, // [T]
  },

  /** The character must not hide the control someone is about to use. */
  cover: {
    /** The character's box for these checks: this many body heights either side of its centre line. */
    reach: 0.3,
    // A control with keyboard focus behind the character makes the character disappear (WCAG 2.4.11). There is no
    // other reaction: the hover reveal (translucent under the mouse) was removed on Raphi's request, 2026-12-07.
  },

  /** Round pause / play button next to the character (px). */
  pauseButton: {
    size: 44,
    /** Desktop: right of the character, this many resting body heights from its centre line, bottom corner. */
    desktop: { fromCentre: 0.27, edge: 24, bottom: 24 }, // [T]
    /**
     * Phones: top right corner of the window (the menu pill has the bottom left now), fixed, plus the safe area.
     */
    mobile: { top: 12, right: 12 }, // [F] frames M1-M8: 44 px circle at x 334, y 12 of 390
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
  /** The stage the layout was made for (CSS px). */
  width: number;
  height: number;
  desktop: boolean;
  /** Start of the walk-in: off screen on the left, side view. */
  enter: Placement;
  /** End of the walk: same size, at the resting x. */
  walkEnd: Placement;
  /** Resting placement: large, cropped by the bottom edge, facing the viewer. */
  rest: Placement;
  walkTimeScale: number;
  /**
   * The pause button. "stage": inside the stage, `left` / `bottom` from its left and bottom edge (desktop).
   * "window": fixed in the window, `top` / `right` from its edges, plus the safe area (phones).
   */
  button:
    | { anchor: "stage"; left: number; bottom: number; size: number }
    | { anchor: "window"; top: number; right: number; size: number };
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
  const button: StageLayout["button"] = desktop
    ? {
        anchor: "stage",
        left: Math.min(width - b.desktop.edge - b.size, restX + b.desktop.fromCentre * restHeight),
        bottom: b.desktop.bottom,
        size: b.size,
      }
    : { anchor: "window", top: b.mobile.top, right: b.mobile.right, size: b.size };

  return {
    width,
    height,
    desktop,
    enter,
    walkEnd: { ...enter, x: restX },
    rest,
    walkTimeScale: Math.min(fast, Math.max(slow, natural)),
    button,
  };
}

/** Where the character stands for `page.spot`: always the resting size, facing the viewer. */
export function spotPlacement(layout: StageLayout, page: PageState, config: Choreography = choreography): Placement {
  const { rest } = layout;
  const c = config.contact;
  if (layout.desktop) {
    if (page.spot !== "contact") return rest; // nothing to duck for on desktop
    const d = c.desktop;
    const leftmost = layout.width / 2 + d.clearOfCentrePx + d.halfBody * rest.height;
    const x = Math.min(rest.x, Math.max(leftmost, page.contactX ?? rest.x)); // the right limit wins
    return { ...rest, x, feetY: layout.height + d.solesBelow * rest.height };
  }
  if (page.spot === "duck") return { ...rest, feetY: layout.height + (1 - c.duck.visible) * rest.height };
  if (page.spot === "contact") {
    const highest = Math.min(rest.feetY, layout.height - c.mobile.maxSolesAbove);
    return { ...rest, feetY: Math.max(highest, rest.feetY - c.mobile.raise * rest.height) };
  }
  return rest;
}

/**
 * How many px lower than `at` the character must be drawn so that its head stays `gapPx` below the Contact block
 * (as far as `minVisible` allows). 0 where the block ends above the head anyway, while the block is not near
 * (`contactFloor` null), and for a ducked character.
 */
export function blockSink(
  layout: StageLayout,
  page: PageState,
  at: Placement,
  config: Choreography = choreography,
): number {
  if (page.contactFloor === null || (!layout.desktop && page.spot === "duck")) return 0;
  const c = config.contact;
  const lowest = layout.height - (layout.desktop ? c.desktop.minVisible : c.mobile.minVisible) * at.height;
  return Math.max(0, Math.min(page.contactFloor + c.gapPx, lowest) - (at.feetY - at.height));
}

/** Is the sink applied where the character stands for `page`? (Desktop: at the Contact place, or everywhere.) */
export function sinksInPlace(layout: StageLayout, page: PageState, config: Choreography = choreography): boolean {
  return !layout.desktop || page.spot === "contact" || config.contact.desktop.clearAtRest;
}

/** CSS box (px) of the still image so that its figure covers the character standing at `at` (spec section 9). */
export function fallbackBox(at: Placement, config: Choreography = choreography) {
  const f = config.fallbackFigure;
  const imageHeight = at.height / (f.bottom - f.top);
  const imageWidth = imageHeight * f.aspect;
  return {
    left: at.x - f.centerX * imageWidth,
    top: at.feetY - f.bottom * imageHeight,
    width: imageWidth,
    height: imageHeight,
  };
}
