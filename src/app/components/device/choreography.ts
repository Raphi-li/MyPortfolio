// Where the 3D totem stands, as a pure function of the page's current layout (and so of the scroll position): no
// DOM, no three.js, no time. DeviceStage reads the boxes of the page's device spots and gaps (timeline.ts) and passes
// them in; scrolling back plays everything backwards because nothing here remembers anything.
//
// Rules (.work/spryte-3d-totem/contracts.md §4, handoff §3, §5, §8):
// - The timeline is every visible `[data-device-spot]` and every `[data-device-gap]` in DOM order.
// - At rest the totem stands in its spot's box. The box is sticky; the totem keeps the box's pinned height (the
//   `top` the box sticks at) while the box itself is still on its way to that line or is being pushed out by the
//   end of its chapter, so it stays calm beside the text. Only the first spot (page top) comes up with its box, and
//   only the last one (page end, D10) scrolls out with it.
// - Spot → spot: travel while the next chapter's top moves from 75 % to 25 % of the window height (desktop), eased
//   in-out; x from spot to spot, the turn passes through 0° (the display never turns away), a scale dip to 0.86 at
//   the half-way point, the display changes when p crosses 0.5. Phone: the same while the next sticky stage pushes the
//   old one out (its top from the old stage's lower edge to its own sticky line, M3).
// - Spot → gap (desktop): it leaves sideways on its own side and fades out while the gap's top moves 100 % → 70 %;
//   gap → spot: it comes back in from the spot's side, with the new screen already on the display, while the
//   chapter's top moves 30 % → 0 % (layout.ts DESKTOP_TRAVEL: it never passes over the gap's content).
//   Phone and reduced motion: no sideways exit, it scrolls out with its stage / box and comes back with the next.
// - `crossing` marks a change of sides; DeviceStage then draws the totem behind the page's text.
// - Reduced motion: no travel, turn or scale dip (the page puts every spot on the right); the display changes when
//   the next chapter's heading passes the middle of the window.
import type { DeviceSide } from "../../../content/projects";
import { DESKTOP_TRAVEL, TRAVEL_SCALE_DIP, angleFor } from "./layout";

/** The sticky element that holds a spot (desktop: the spot itself; phone: its stage), as measured now. */
export interface PinInput {
  /** Top edge now (px from the window top). */
  liveTop: number;
  /** The `top` it sticks at (px). */
  pinnedTop: number;
  height: number;
}

export interface SpotInput {
  kind: "spot";
  side: DeviceSide;
  /** Index into the device's screens. */
  screen: number;
  /** The spot's box now, in window px. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Its sticky holder; null when nothing around the spot is sticky (then the box is used as it is). */
  pin: PinInput | null;
  /** Top edge of its chapter section now. */
  sectionTop: number;
  /** Vertical centre of the chapter's first heading now (reduced motion: the display changes when it passes the middle). */
  headingY: number;
}

export interface GapInput {
  kind: "gap";
  top: number;
  bottom: number;
}

export type TimelineItem = SpotInput | GapInput;

export interface ChoreographyInput {
  items: TimelineItem[];
  viewport: { width: number; height: number };
  desktop: boolean;
  reducedMotion: boolean;
}

export type Phase = "rest" | "travel" | "exit" | "enter" | "hidden";

export interface DevicePlacement {
  /** Anything to draw at all (false: hidden in a gap, or the box is out of the window). */
  visible: boolean;
  phase: Phase;
  /** Linear progress of the current change (0 at rest). */
  progress: number;
  /** Changing sides (travel between a left and a right spot): the totem passes the text, behind it. */
  crossing: boolean;
  /** The totem box at scale 1: centre x, top, width, height (window px). */
  x: number;
  top: number;
  width: number;
  height: number;
  /** Uniform scale about the box centre. */
  scale: number;
  /** Turn about the vertical axis, degrees (negative: display towards the left). */
  angleDeg: number;
  opacity: number;
  /** The screen the display should show. */
  screen: number;
  /** Timeline index of the spot whose box the totem stands in or comes from (-1: none). */
  item: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Cubic ease-in-out, symmetric: crosses 0.5 at p = 0.5. */
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
/** Scale through a change of sides: 1 → dip at the half-way point → 1. */
export const dipScale = (e: number, dip = TRAVEL_SCALE_DIP) => 1 - (1 - dip) * 4 * e * (1 - e);

const HIDDEN: DevicePlacement = {
  visible: false,
  phase: "hidden",
  progress: 0,
  crossing: false,
  x: 0,
  top: 0,
  width: 0,
  height: 0,
  scale: 1,
  angleDeg: 0,
  opacity: 0,
  screen: -1,
  item: -1,
};

/** The spot's top at its sticky line (where it stands while pinned). */
export function pinnedTop(spot: SpotInput): number {
  return spot.pin ? spot.pin.pinnedTop + (spot.top - spot.pin.liveTop) : spot.top;
}

/**
 * Place the totem. Pure: same input, same output.
 */
export function place(input: ChoreographyInput): DevicePlacement {
  const { items, viewport, desktop, reducedMotion } = input;
  const vh = viewport.height;
  const vw = viewport.width;
  if (items.length === 0 || vh <= 0 || vw <= 0) return HIDDEN;
  /** Desktop with motion: leaves sideways at gaps. Otherwise it scrolls out with its box. */
  const slideGaps = desktop && !reducedMotion;

  // --- the totem's height in the window while resting at a spot -------------------------------------------------
  const restTop = (i: number): number => {
    const spot = items[i] as SpotInput;
    const prev = items[i - 1];
    const next = items[i + 1];
    const followUp = !next || (!slideGaps && next.kind === "gap");
    const followDown = !prev || (!slideGaps && prev.kind === "gap");
    const pinned = pinnedTop(spot);
    let y = spot.top;
    if (!followUp) y = Math.max(y, pinned);
    if (!followDown) y = Math.min(y, pinned);
    return y;
  };

  // --- progress of each change between neighbours ------------------------------------------------------------------
  const desktopWindow = (top: number, from: number = DESKTOP_TRAVEL.travelFrom, to: number = DESKTOP_TRAVEL.travelTo) =>
    clamp01((from * vh - top) / ((from - to) * vh));
  const progress = (i: number): number => {
    const a = items[i];
    const b = items[i + 1];
    if (a.kind === "spot" && b.kind === "spot") {
      if (!desktop && a.pin && b.pin) {
        // Phone: while the next stage pushes the old one out.
        const from = a.pin.pinnedTop + a.pin.height;
        const to = b.pin.pinnedTop;
        return from > to ? clamp01((from - b.pin.liveTop) / (from - to)) : b.pin.liveTop <= to ? 1 : 0;
      }
      return desktopWindow(b.sectionTop);
    }
    if (slideGaps) {
      return b.kind === "gap"
        ? desktopWindow(b.top, DESKTOP_TRAVEL.exitFrom, DESKTOP_TRAVEL.exitTo)
        : desktopWindow(b.sectionTop, DESKTOP_TRAVEL.enterFrom, DESKTOP_TRAVEL.enterTo);
    }
    // Scrolling out and in with the box: switch once the old box has gone (its chapter ended above the window) and
    // as soon as the new box comes up from below.
    return b.kind === "gap" ? (b.top <= 0 ? 1 : 0) : b.top < vh ? 1 : 0;
  };

  // The latest change that has begun (windows follow the DOM order, so later ones begin later).
  let k = -1;
  let p = 0;
  for (let i = 0; i < items.length - 1; i++) {
    const pi = progress(i);
    if (pi > 0) {
      k = i;
      p = pi;
    }
  }

  const restAt = (i: number): DevicePlacement => {
    const item = items[i];
    if (item.kind !== "spot") return HIDDEN;
    const top = restTop(i);
    return {
      visible: top < vh && top + item.height > 0,
      phase: "rest",
      progress: 0,
      crossing: false,
      x: item.left + item.width / 2,
      top,
      width: item.width,
      height: item.height,
      scale: 1,
      angleDeg: angleFor(item.side, desktop),
      opacity: 1,
      screen: screenAtRest(i),
      item: i,
    };
  };

  /** Reduced motion: the display changes when the heading of the spot's chapter passes the middle of the window. */
  const screenAtRest = (i: number): number => {
    const spot = items[i] as SpotInput;
    const prev = items[i - 1];
    if (reducedMotion && prev?.kind === "spot" && spot.headingY >= vh / 2) return prev.screen;
    return spot.screen;
  };

  if (k < 0) return restAt(0);
  if (p >= 1) return restAt(k + 1);

  const a = items[k];
  const b = items[k + 1];
  const e = easeInOut(p);

  if (a.kind === "spot" && b.kind === "spot") {
    const sameSide = a.side === b.side;
    const screen = reducedMotion ? (b.headingY < vh / 2 ? b.screen : a.screen) : p < 0.5 ? a.screen : b.screen;
    return {
      visible: true,
      phase: "travel",
      progress: p,
      crossing: !sameSide,
      x: lerp(a.left + a.width / 2, b.left + b.width / 2, e),
      top: lerp(restTop(k), restTop(k + 1), e),
      width: lerp(a.width, b.width, e),
      height: lerp(a.height, b.height, e),
      scale: sameSide || reducedMotion ? 1 : dipScale(e),
      angleDeg: lerp(angleFor(a.side, desktop), angleFor(b.side, desktop), e),
      opacity: 1,
      screen,
      item: p < 0.5 ? k : k + 1,
    };
  }

  if (a.kind === "spot" && b.kind === "gap") {
    // Only reached with slideGaps (otherwise the progress is 0 or 1).
    const from = a.left + a.width / 2;
    const to = DESKTOP_TRAVEL.exitCentre[a.side] * vw;
    return {
      visible: true,
      phase: "exit",
      progress: p,
      crossing: false,
      x: lerp(from, to, e),
      top: restTop(k),
      width: a.width,
      height: a.height,
      scale: 1,
      angleDeg: angleFor(a.side, desktop),
      opacity: 1 - e,
      screen: a.screen,
      item: k,
    };
  }

  if (a.kind === "gap" && b.kind === "spot") {
    const from = DESKTOP_TRAVEL.exitCentre[b.side] * vw;
    const to = b.left + b.width / 2;
    return {
      visible: true,
      phase: "enter",
      progress: p,
      crossing: false,
      x: lerp(from, to, e),
      top: restTop(k + 1),
      width: b.width,
      height: b.height,
      scale: 1,
      angleDeg: angleFor(b.side, desktop),
      opacity: e,
      screen: b.screen,
      item: k + 1,
    };
  }

  return HIDDEN; // gap → gap
}

/** The screens the display may need soon: the current spot's, and those of the spots right before and after it. */
export function screensNear(items: TimelineItem[], placement: DevicePlacement): number[] {
  const out = new Set<number>();
  if (placement.screen >= 0) out.add(placement.screen);
  const at = placement.item >= 0 ? placement.item : 0;
  // The neighbouring spots, looking across gaps.
  for (const dir of [-1, 1]) {
    for (let i = at + dir; i >= 0 && i < items.length; i += dir) {
      const item = items[i];
      if (item.kind === "spot") {
        out.add(item.screen);
        break;
      }
    }
  }
  return [...out];
}
