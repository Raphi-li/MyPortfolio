import { RefObject, useEffect, useRef } from "react";

/** Wheel travel (px) that makes one step. */
const STEP_DISTANCE = 30;
/** Pause between two steps (ms). */
const STEP_LOCK = 500;
/** After a step, the rest of the same gesture is ignored while it fades (trackpad momentum) – at most this long (ms). */
const TAIL_CAP = 3000;
/** "Fades" = the wheel deltas have dropped below this share of the strongest one since the step. */
const FADED = 0.7;
/** No wheel event for this long (ms) = the next one starts a new gesture. */
const GESTURE_GAP = 180;
/** Distance (px) the pointer has to travel over the stack before the stack counts as "pointed at". */
const POINT_DISTANCE = 8;

interface Options {
  /** Index of the station in front (0 = oldest). */
  active: number;
  /** Index of the newest station. */
  last: number;
  onStep: (index: number) => void;
}

/**
 * Mouse wheel / trackpad over the window stack travels through time: down = older, up = newer, one station per
 * wheel step or trackpad flick, about half a second apart. The stack sits in the middle of a long page, so it only
 * takes the wheel when the visitor means it:
 *
 * - The stack must be engaged: the pointer was moved over it (not merely left where the page scrolled the stack
 *   under it), it was clicked, or it has keyboard focus. Leaving the stack with the pointer ends this.
 * - A scroll gesture that started as a page scroll stays a page scroll, also when the stack passes under the pointer.
 * - At the oldest station a further scroll down, and at the newest a further scroll up, goes to the page.
 * - Pinch-zoom (ctrl + wheel) and sideways scrolling are left alone. Touch never gets here.
 */
export function useWheelTimeTravel(ref: RefObject<HTMLElement | null>, { active, last, onStep }: Options) {
  const activeRef = useRef(active);
  activeRef.current = active;
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Engagement by pointer
    let pointed = false;
    let anchor: { x: number; y: number } | null = null;
    const onPointerEnter = (e: PointerEvent) => {
      anchor = { x: e.clientX, y: e.clientY };
      pointed = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointed) return;
      // Browsers also send moves when the page scrolls under a resting pointer – those keep their coordinates.
      if (!anchor) anchor = { x: e.clientX, y: e.clientY };
      else if (Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) >= POINT_DISTANCE) pointed = true;
    };
    const onPointerDown = () => {
      pointed = true;
    };
    const onPointerLeave = () => {
      pointed = false;
      anchor = null;
    };
    const hasKeyboardFocus = () => {
      const focused = document.activeElement;
      return !!focused && el.contains(focused) && focused.matches(":focus-visible");
    };

    // Gesture bookkeeping
    let lastWheelAt = -Infinity;
    let fresh = true; // the current event starts a new gesture
    let owner: "page" | "stack" | null = null; // who has the current gesture
    let lastAbs = 0;
    let lastSign = 0;
    let acc = 0; // wheel travel collected towards the next step
    let accSign = 0;
    let accAt = -Infinity;
    let steppedAt = -Infinity;
    let tail = false; // a step was made; the rest of that gesture is still running
    let tailPeak = 0; // strongest wheel delta since that step

    // Every wheel event of the page, before it reaches its target (passive: never blocks scrolling)
    const track = (e: WheelEvent) => {
      const now = e.timeStamp;
      fresh = now - lastWheelAt > GESTURE_GAP;
      lastWheelAt = now;
      if (fresh) owner = null;
      if (!(e.target instanceof Node) || !el.contains(e.target)) owner = "page";
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (owner === "page") return;
      if (owner === null && !pointed && !hasKeyboardFocus()) {
        owner = "page";
        return;
      }

      const now = e.timeStamp;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const abs = Math.abs(e.deltaY) * unit;
      const sign = Math.sign(e.deltaY);
      const sameRun = !fresh && sign === lastSign;
      const prevAbs = sameRun ? lastAbs : 0;
      lastAbs = abs;
      lastSign = sign;

      // Right after a step nothing moves – neither the stack nor the page
      if (tail) tailPeak = Math.max(tailPeak, abs);
      if (now - steppedAt < STEP_LOCK) {
        e.preventDefault();
        return;
      }
      if (tail) {
        // Trackpad momentum only fades. A steady stream (mouse wheel, fingers still dragging) or a clear rise
        // (a new push – "clear" because browsers sometimes merge two events) counts again.
        const fading = abs < tailPeak * FADED;
        const pushing = abs > prevAbs * 2 + 3;
        if (sameRun && fading && !pushing && now - steppedAt < TAIL_CAP) {
          e.preventDefault();
          return;
        }
        tail = false;
        acc = 0;
      }

      const target = activeRef.current + (sign > 0 ? -1 : 1); // scrolling down goes back in time
      if (target < 0 || target > last) {
        owner = "page"; // at either end the page scrolls on
        return;
      }
      e.preventDefault();
      owner = "stack";
      // Slow single notches add up; a change of direction or a second of rest starts from zero
      if (sign !== accSign || now - accAt > 1000) acc = 0;
      accSign = sign;
      accAt = now;
      acc += abs;
      if (acc < STEP_DISTANCE) return;
      acc = 0;
      steppedAt = now;
      tail = true;
      tailPeak = abs;
      onStepRef.current(target);
    };

    window.addEventListener("wheel", track, { capture: true, passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerenter", onPointerEnter);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerleave", onPointerLeave);
    return () => {
      window.removeEventListener("wheel", track, { capture: true });
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerenter", onPointerEnter);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [ref, last]);
}
