// Where the 3D totem stands, as a pure function of the page's current layout (and so of the scroll position): no
// DOM, no three.js, no time. DeviceStage reads the boxes of the page's device spots and gaps (timeline.ts) and passes
// them in; scrolling back plays everything backwards because nothing here remembers anything.
//
// Rules (.work/spryte-3d-totem/contracts.md §4, handoff §3, §5, §8):
// - The timeline is every visible `[data-device-spot]` and every `[data-device-gap]` in DOM order.
// - At rest the totem stands in its spot's box. The box is sticky; the totem keeps the box's pinned height (the
//   `top` the box sticks at) while the box itself is still on its way to that line or is being pushed out by the
//   end of its chapter, so it stays calm beside the text. Only the first spot (page top) comes up with its box, and
//   only the last one (page end, D10) scrolls out with it – also when a section without the device ends the page
//   (Migros' reflection ending): it does not leave sideways then.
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
//
// The move of a change of sides (ChoreographyInput.crossing, each project its own; .work/migros-3d-phone/contracts.md §2):
// - "turn-front" (SPRYTE): the turn passes through 0°, the display never turns away (above).
// - "spin-360" (Migros): a full turn plus the change of side, in the direction of travel – start yaw a, end yaw
//   b + 360° (right → left: −28° → +388°, counter-clockwise seen from above; left → right: +28° → −388°; phones ±14°
//   → ±374°). x, top, size and the scale dip are eased as in "turn-front"; the yaw follows spinEase(p), which is
//   symmetric about p = 0.5, so the back faces the viewer (yaw 180°) exactly at p = 0.5 – where the screen changes
//   (DeviceStage shows it without a fade: a hard cut while the screen faces away, in both scroll directions).
// - "puck-slide" (SCRJ Lakers, .work/lakers/handoff.md §4): R = Ry(yaw) · Rx(pitch) (three.js axes; = Rz · Rx with
//   the model's Z up). yaw linear in p from a to b (right → left: −28° → +28°, phones ±14°); pitch = −86° · sin(πp),
//   the top tipping away until the phone lies almost flat, screen up, at p = 0.5. x, width and height eased as above,
//   no scale dip. Its lowest point on screen (ChoreographyInput.pivot, devices.ts `lowPoints`) stays on the "ice line",
//   eased from the old spot's resting lower edge to the new one's: the phone pivots over its bottom edge. The display
//   cross-fades a → b while p runs 0.45 → 0.55 (`screenBlend`, a pure function of p: the same both ways). `baseTop` is
//   the box top without that drop: the contact shadow, the dots and the glow stay on the ground.
// - "lid-close" (Beratungsassistenz – SGKB, .work/sgkb/handoff.md §4): the laptop closes its lid on the way and opens
//   it on the other side. lidDeg = 110° · smoothstep(0, 0.42, p) for p ≤ 0.5, mirrored above (shut from 0.42 to
//   0.58; layout.ts LID_CLOSE); yaw linear in p from a to b (right → left: −18° → +18°, so it is straight while
//   shut; phones 0° → 0°, the lid closes in place). x eased from spot to spot, the top as "turn-front" (on the desktop
//   both spots stand at the same height: the base stays on one line), no scale dip, full opacity. The display changes
//   at p = 0.5 with a hard cut (no screenBlend), while the lid is shut – the same in both scroll directions.
import type { DeviceCrossing, DeviceSide } from "../../../content/projects";
import type { DeviceFrame, ModelPoint } from "./devices";
import { DESKTOP_TRAVEL, LID_CLOSE, PUCK_SLIDE, TRAVEL_SCALE_DIP, angleFor } from "./layout";
import type { RestAngles } from "./layout";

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
  /** How the device changes sides (default "turn-front"). */
  crossing?: DeviceCrossing;
  /** Turn at rest (devices.ts `restAngles`; default layout.ts DESKTOP_SPOT / PHONE_STAGE). */
  restAngles?: RestAngles;
  /** "puck-slide": the points that can be lowest on screen and the framing (devices.ts); without: it tips about its centre. */
  pivot?: { points: readonly ModelPoint[]; frame: DeviceFrame };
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
  /** Tip about the device's horizontal axis after the turn, degrees (negative: top away from the viewer). 0 except "puck-slide". */
  pitchDeg: number;
  /** The box top without the drop of a tipping device (= `top` except "puck-slide"): shadow, dots and glow keep to it. */
  baseTop: number;
  /** How far a laptop's lid is closed, degrees (0 = open as modelled). 0 except "lid-close". */
  lidDeg: number;
  opacity: number;
  /** The screen the display should show. */
  screen: number;
  /** "puck-slide" mid-way: show `from` cross-faded into `to` by `amount` (0…1) instead of `screen`; otherwise null. */
  screenBlend: { from: number; to: number; amount: number } | null;
  /** Timeline index of the spot whose box the totem stands in or comes from (-1: none). */
  item: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Cubic ease-in-out, symmetric: crosses 0.5 at p = 0.5. */
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
/** Scale through a change of sides: 1 → dip at the half-way point → 1. */
export const dipScale = (e: number, dip = TRAVEL_SCALE_DIP) => 1 - (1 - dip) * 4 * e * (1 - e);
/**
 * Yaw progress of a "spin-360" crossing: half linear, half smoothstep – it starts and ends at half speed (no standstill
 * while the scroll barely moves, no jolt either) and is symmetric, crossing 0.5 at p = 0.5 (back to the viewer).
 */
export const spinEase = (p: number) => 0.5 * p + 0.5 * p * p * (3 - 2 * p);
const smoothstep = (k: number) => k * k * (3 - 2 * k);
/**
 * "lid-close": how far the lid is closed at progress p (degrees): 110° · smoothstep(0, 0.42, p) up to p = 0.5 and the
 * mirror image after it, so it is shut from p 0.42 to 0.58 and the same scrolling up as down.
 */
export const lidAngle = (p: number) =>
  LID_CLOSE.closeDeg * smoothstep(clamp01(Math.min(p, 1 - p) / LID_CLOSE.shutAt));

/**
 * How far below the aim point the device's lowest point is drawn, as a fraction of the box height, for a turn
 * R = Ry(yaw) · Rx(pitch) about the model's origin – with the frame's camera (as engine.ts: aimed at the aim point
 * from `elevationDeg` above at `distanceM`, the box `boxHeightM` high at the aim point), perspective included.
 */
export function lowestBelowAim(points: readonly ModelPoint[], frame: DeviceFrame, yawDeg: number, pitchDeg: number): number {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const elevation = (frame.elevationDeg * Math.PI) / 180;
  const ce = Math.cos(elevation), se = Math.sin(elevation);
  const d = frame.distanceM;
  let lowest = -Infinity;
  for (const [px, py, pz] of points) {
    // Rx(pitch), then Ry(yaw); the camera sits in the yz plane, so the rotated x only moves a point sideways.
    const y1 = py * cp - pz * sp;
    const z1 = py * sp + pz * cp;
    const z = -px * sy + z1 * cy;
    // Relative to the camera (aim + (0, se·d, ce·d)): up = (0, ce, −se), forward = (0, −se, −ce).
    const ry = y1 - frame.aimHeightM - se * d;
    const rz = z - ce * d;
    const up = ry * ce - rz * se;
    const depth = -ry * se - rz * ce;
    const below = (-up * d) / depth;
    if (below > lowest) lowest = below;
  }
  return lowest / frame.boxHeightM;
}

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
  pitchDeg: 0,
  baseTop: 0,
  lidDeg: 0,
  opacity: 0,
  screen: -1,
  screenBlend: null,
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
  const { items, viewport, desktop, reducedMotion, restAngles } = input;
  const spin = input.crossing === "spin-360";
  const slide = input.crossing === "puck-slide";
  const lid = input.crossing === "lid-close";
  const vh = viewport.height;
  const vw = viewport.width;
  if (items.length === 0 || vh <= 0 || vw <= 0) return HIDDEN;
  /** Desktop with motion: leaves sideways at gaps. Otherwise it scrolls out with its box. */
  const slideGaps = desktop && !reducedMotion;
  /**
   * A gap with no spot after it (the page's ending, e.g. Migros' reflection): the last device is not pinned past its
   * chapter and scrolls out with it instead of leaving sideways (handoff §4: nothing over the ending).
   */
  const lastSpot = items.reduce((last, item, i) => (item.kind === "spot" ? i : last), -1);
  const trailingGap = (i: number) => i > lastSpot && items[i]?.kind === "gap";

  // --- the totem's height in the window while resting at a spot -------------------------------------------------
  const restTop = (i: number): number => {
    const spot = items[i] as SpotInput;
    const prev = items[i - 1];
    const next = items[i + 1];
    const followUp = !next || (!slideGaps && next.kind === "gap") || trailingGap(i + 1);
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
    if (slideGaps && !trailingGap(i + 1)) {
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
      angleDeg: angleFor(item.side, desktop, restAngles),
      pitchDeg: 0,
      baseTop: top,
      lidDeg: 0,
      opacity: 1,
      screen: screenAtRest(i),
      screenBlend: null,
      item: i,
    };
  };

  /** "puck-slide" between the spots k (a) and k + 1 (b) on opposite sides, at progress p (eased: e). */
  const puckSlide = (
    k: number,
    a: SpotInput,
    b: SpotInput,
    p: number,
    e: number,
    fromAngle: number,
    toAngle: number,
  ): DevicePlacement => {
    const angleDeg = lerp(fromAngle, toAngle, p);
    const pitchDeg = -PUCK_SLIDE.pitchDeg * Math.sin(Math.PI * p);
    const width = lerp(a.width, b.width, e);
    const height = lerp(a.height, b.height, e);
    const baseTop = lerp(restTop(k), restTop(k + 1), e);
    let top = baseTop;
    const pivot = input.pivot;
    if (pivot) {
      // The ice line: from a's resting lower edge to b's; the box is placed so that the lowest point sits on it.
      const { aimY } = pivot.frame;
      const low = (yaw: number, pitch: number) => aimY + lowestBelowAim(pivot.points, pivot.frame, yaw, pitch);
      const ice = lerp(restTop(k) + low(fromAngle, 0) * a.height, restTop(k + 1) + low(toAngle, 0) * b.height, e);
      top = ice - low(angleDeg, pitchDeg) * height;
    }
    const { from, to } = PUCK_SLIDE.blend;
    const amount = smoothstep(clamp01((p - from) / (to - from)));
    return {
      visible: true,
      phase: "travel",
      progress: p,
      crossing: true,
      x: lerp(a.left + a.width / 2, b.left + b.width / 2, e),
      top,
      width,
      height,
      scale: 1,
      angleDeg,
      pitchDeg,
      baseTop,
      lidDeg: 0,
      opacity: 1,
      screen: p < 0.5 ? a.screen : b.screen,
      screenBlend: amount > 0 && amount < 1 ? { from: a.screen, to: b.screen, amount } : null,
      item: p < 0.5 ? k : k + 1,
    };
  };

  /** "lid-close" between the spots k (a) and k + 1 (b) on opposite sides, at progress p (eased: e). */
  const lidClose = (
    k: number,
    a: SpotInput,
    b: SpotInput,
    p: number,
    e: number,
    fromAngle: number,
    toAngle: number,
  ): DevicePlacement => {
    const top = lerp(restTop(k), restTop(k + 1), e);
    return {
      visible: true,
      phase: "travel",
      progress: p,
      crossing: true,
      x: lerp(a.left + a.width / 2, b.left + b.width / 2, e),
      top,
      width: lerp(a.width, b.width, e),
      height: lerp(a.height, b.height, e),
      scale: 1,
      angleDeg: lerp(fromAngle, toAngle, p),
      pitchDeg: 0,
      baseTop: top,
      lidDeg: lidAngle(p),
      opacity: 1,
      screen: p < 0.5 ? a.screen : b.screen,
      screenBlend: null,
      item: p < 0.5 ? k : k + 1,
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
    const fromAngle = angleFor(a.side, desktop, restAngles);
    const toAngle = angleFor(b.side, desktop, restAngles);
    if (slide && !sameSide && !reducedMotion) return puckSlide(k, a, b, p, e, fromAngle, toAngle);
    if (lid && !sameSide && !reducedMotion) return lidClose(k, a, b, p, e, fromAngle, toAngle);
    // A full turn more, in the direction of travel (yaw increasing when travelling left).
    const angleDeg =
      spin && !sameSide && !reducedMotion
        ? lerp(fromAngle, toAngle + 360 * Math.sign(toAngle - fromAngle), spinEase(p))
        : lerp(fromAngle, toAngle, e);
    const top = lerp(restTop(k), restTop(k + 1), e);
    return {
      visible: true,
      phase: "travel",
      progress: p,
      crossing: !sameSide,
      x: lerp(a.left + a.width / 2, b.left + b.width / 2, e),
      top,
      width: lerp(a.width, b.width, e),
      height: lerp(a.height, b.height, e),
      scale: sameSide || reducedMotion ? 1 : dipScale(e),
      angleDeg,
      pitchDeg: 0,
      baseTop: top,
      lidDeg: 0,
      opacity: 1,
      screen,
      screenBlend: null,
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
      angleDeg: angleFor(a.side, desktop, restAngles),
      pitchDeg: 0,
      baseTop: restTop(k),
      lidDeg: 0,
      opacity: 1 - e,
      screen: a.screen,
      screenBlend: null,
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
      angleDeg: angleFor(b.side, desktop, restAngles),
      pitchDeg: 0,
      baseTop: restTop(k + 1),
      lidDeg: 0,
      opacity: e,
      screen: b.screen,
      screenBlend: null,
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
