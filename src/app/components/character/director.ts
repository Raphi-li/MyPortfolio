// Runs the character's performance on an engine: walk in -> turn to the viewer and step closer -> wave -> rest,
// with an occasional wave or point; and it takes the character to the place the page asks for (the resting place,
// the Contact place, ducked on phones). It only uses the engine's public API and keeps time on the engine's clock,
// so it pauses with the engine and can be stepped deterministically in the verification harness. It knows nothing
// about the DOM: what depends on the page (scrolling, where the point target is, which place is wanted) comes in
// through callbacks and `setPage()`. All numbers come from choreography.ts.
import { blockSink, choreography, spotPlacement, stageLayout } from "./choreography";
import type { Choreography, PageState, StageLayout } from "./choreography";
import type { CharacterEngine, GestureName, Placement } from "./types";

/**
 * "walk" = on its way between two places (desktop: Walk clip, side view).
 * "still" = frozen where the page wants it (reduced motion or paused by the visitor).
 */
export type DirectorPhase = "enter" | "arrive" | "greet" | "rest" | "walk" | "still";

export interface DirectorOptions {
  width: number;
  height: number;
  /** "walk-in": the entrance from the left. "rest": it is simply there. */
  start: "walk-in" | "rest";
  /** With start "rest": wave once after appearing. */
  greet?: boolean;
  /** Never move: one frozen frame (prefers-reduced-motion, or the visitor paused the animation). */
  frozen?: boolean;
  /** Where the page wants the character at the start. Default: the resting place. */
  page?: PageState;
  /** May a gesture start now? (False while the page is being scrolled.) */
  canGesture?: () => boolean;
  /** Where to point, or null when the target is not in the window (then it waves instead). */
  pointAim?: () => { elevation: number } | null;
  config?: Choreography;
  /** Random source for the gesture timing and choice; default Math.random. */
  random?: () => number;
}

export interface Director {
  readonly phase: DirectorPhase;
  readonly layout: StageLayout;
  /** True while the character changes its place on the stage (entrance, walk, moving up or down). */
  readonly moving: boolean;
  /** The stage was resized. `page`: what the page wants in the new size (read after the resize). */
  setViewport(width: number, height: number, page?: PageState): void;
  /**
   * The page wants the character somewhere else (or the Contact block moved). It walks or slides there; frozen, it
   * is placed there at once.
   */
  setPage(page: PageState): void;
  /** Stand still where the page wants it, frozen (also out of the middle of a walk or a gesture). */
  freeze(): void;
  /** Continue after `freeze()`: Idle, then gestures as usual. The caller resumes the engine. */
  unfreeze(): void;
  dispose(): void;
}

const SIDE = Math.PI / 2;
const sameSpot = (a: Placement, b: Placement) =>
  Math.abs(a.x - b.x) < 0.5 && Math.abs(a.feetY - b.feetY) < 0.5 && Math.abs(a.height - b.height) < 0.5;

export function createDirector(engine: CharacterEngine, options: DirectorOptions): Director {
  const config = options.config ?? choreography;
  const random = options.random ?? Math.random;
  let layout: StageLayout = stageLayout(options.width, options.height, config);
  let page: PageState = options.page ?? { spot: "rest", contactX: null, contactFloor: null };
  let phase: DirectorPhase = "still";
  let disposed = false;
  let nextGestureAt = Infinity;
  let waveAt = Infinity;
  const history: GestureName[] = [];

  /** Where the page wants the character. */
  const wanted = () => spotPlacement(layout, page, config);
  /** Where the character stands, or where it is on its way to; `goalIsContact`: that is the Contact place. */
  let goal: Placement = wanted();
  let goalIsContact = page.spot === "contact";
  const setGoal = (to: Placement, contact = page.spot === "contact") => {
    goal = to;
    goalIsContact = contact;
  };
  /**
   * The walk between two places: `at` = engine time at which the legs start (the turn leads), `id` = which leg,
   * `fromX` / `fromShare` = where it started and how much of the sink it carried there.
   */
  let walk: { id: number; at: number; walking: boolean; fromX: number; fromShare: number } | null = null;
  let walkId = 0;
  /** A move without a walk (`contact.slide`) runs until this engine time. */
  let slideUntil = -Infinity;

  // The sink: the head stays below the Contact block, so the character is drawn lower than its place while the
  // block reaches further down, and follows it while the page scrolls. `sinkShare`: how much of it applies –
  // desktop: 1 at the Contact place, 0 at the resting place, in between along the walk (with `clearAtRest`: 1
  // everywhere); phones: 1 wherever it stands; 0 during the entrance, growing while it steps closer.
  let sink = 0;
  let sinkShare = 0;
  const sinkTarget = () => {
    const everywhere = !layout.desktop || config.contact.desktop.clearAtRest;
    if (phase === "enter") sinkShare = 0; // the entrance walks on the floor
    else if (phase === "arrive") {
      // ... and sinks in while it steps closer (the size tells how far that is).
      const span = goal.height - layout.enter.height;
      const done = span > 0 ? Math.min(1, Math.max(0, (engine.getPlacement().height - layout.enter.height) / span)) : 1;
      sinkShare = goalIsContact || everywhere ? done : 0;
    } else if (everywhere) sinkShare = 1;
    else if (phase === "walk" && walk) {
      const span = Math.abs(goal.x - walk.fromX);
      const done = span < 1 ? 1 : Math.min(1, Math.abs(engine.getPlacement().x - walk.fromX) / span);
      sinkShare = goalIsContact ? walk.fromShare + (1 - walk.fromShare) * done : walk.fromShare * (1 - done);
    } else sinkShare = goalIsContact ? 1 : 0;
    if (sinkShare === 0) return 0;
    // Measured from where the character is on its way (everywhere), or from the Contact place (desktop default).
    let at: Placement;
    if (!layout.desktop) at = goal;
    else if (everywhere) {
      const now = engine.getPlacement();
      at = { ...now, feetY: now.feetY - sink, height: goal.height };
    } else at = spotPlacement(layout, { ...page, spot: "contact" }, config);
    return sinkShare * blockSink(layout, page, at, config);
  };
  /** Put the sink where it belongs right now (start, resize, frozen). */
  const snapSink = () => {
    sink = sinkTarget();
    engine.setSink(sink);
  };

  const scheduleGesture = () => {
    const [min, max] = config.idle.gestureEvery;
    nextGestureAt = engine.time + min + random() * (max - min);
  };

  const rest = () => {
    phase = "rest";
    walk = null;
    scheduleGesture();
  };

  const greet = (delay: number) => {
    phase = "greet";
    waveAt = engine.time + delay;
  };

  /** Jump to the place the page wants, standing. */
  const standThere = () => {
    walk = null;
    slideUntil = -Infinity;
    setGoal(wanted());
    engine.stopTravel();
    engine.setPlacement(goal);
    engine.setBase("idle", { fade: 0 });
  };

  /** Wave or point: about 60 / 40, never the same more than twice in a row, point only with a target in view. */
  const chooseGesture = (): { name: GestureName; aim?: { elevation: number } } => {
    let name: GestureName = engine.canPoint && random() < config.idle.pointShare ? "point" : "wave";
    const recent = history.slice(-config.idle.maxRepeats);
    if (recent.length === config.idle.maxRepeats && recent.every((g) => g === name)) {
      name = name === "wave" ? "point" : "wave";
    }
    if (name === "point") {
      const aim = engine.canPoint ? options.pointAim?.() : null;
      if (aim) return { name, aim };
      name = "wave"; // nothing to point at right now
    }
    return { name };
  };

  // --- the entrance ---------------------------------------------------------------------------------------------------

  /**
   * The walk from wherever the character is now to the x of the wanted place, then turn + step closer + first wave.
   * If that x is already behind it (the page changed its mind late), it walks on to the resting place.
   */
  const walkIn = () => {
    phase = "enter";
    const there = wanted();
    if (there.x < engine.getPlacement().x - 0.5) setGoal(layout.rest, false);
    else setGoal(there);
    const { turn, stepCloser, settle } = config.intro;
    engine.walkTo(goal.x, {
      timeScale: layout.walkTimeScale,
      arrive: "idle",
      onSlowing: () => {
        if (disposed || phase !== "enter") return;
        phase = "arrive";
        // Same x, but the page may want it higher or lower by now (phones): step closer into that place directly.
        const now = wanted();
        if (Math.abs(now.x - goal.x) < 0.5) setGoal(now);
        const end = goal;
        engine.tweenPlacement({ yaw: end.yaw }, { duration: turn.duration, ease: turn.ease });
        engine.tweenPlacement(
          { feetY: end.feetY, height: end.height },
          {
            delay: stepCloser.delay,
            duration: stepCloser.duration,
            ease: stepCloser.ease,
            onDone: () => {
              if (disposed || phase !== "arrive") return;
              engine.setPlacement(end);
              // The first wave belongs to the arrival; if it is wanted elsewhere by now, it goes there first.
              if (page.spot !== "duck" && sameSpot(end, wanted())) greet(settle);
              else rest();
            },
          },
        );
      },
    });
  };

  // --- between the places -----------------------------------------------------------------------------------------------

  /** Turn to the side and walk along the straight line to `to` (from the resting place, or from mid-walk). */
  const walkOver = (to: Placement) => {
    const from = engine.getPlacement();
    const { turnOut, lead } = config.contact.walk;
    const dx = to.x - from.x;
    const facing = Math.abs(dx) < 0.5 ? (page.spot === "contact" ? -1 : 1) : Math.sign(dx);
    // 1 = a quarter turn from the viewer, 2 = a turn-around, 0 = it faces that way already.
    const turnShare = Math.min(2, Math.abs(facing * SIDE - from.yaw) / SIDE);
    phase = "walk";
    setGoal(to);
    nextGestureAt = Infinity;
    engine.stopTravel(); // a turn-around is made on the spot
    engine.tweenPlacement({ yaw: facing * SIDE }, { duration: turnOut.duration * turnShare, ease: turnOut.ease });
    walk = { id: ++walkId, at: engine.time + lead * turnShare, walking: false, fromX: from.x, fromShare: sinkShare };
  };

  const startLegs = () => {
    if (!walk) return;
    const { id } = walk;
    const to = goal;
    walk.walking = true;
    engine.walkTo(to.x, {
      feetY: to.feetY,
      timeScale: config.contact.walk.timeScale,
      arrive: "idle",
      onSlowing: () => {
        if (disposed || phase !== "walk" || walk?.id !== id) return;
        const { turn } = config.intro;
        engine.tweenPlacement(
          { yaw: to.yaw },
          {
            duration: turn.duration,
            ease: turn.ease,
            onDone: () => {
              if (disposed || phase !== "walk" || walk?.id !== id) return;
              engine.setPlacement(to); // ends what is left of the walk (it has slowed to a stop by now)
              rest();
            },
          },
        );
      },
    });
  };

  /** Move without a walk: phones (up / down in the corner), and small corrections on desktop. */
  const slide = (to: Placement) => {
    const { duration, ease } = config.contact.slide;
    setGoal(to);
    slideUntil = engine.time + duration;
    engine.tweenPlacement({ x: to.x, feetY: to.feetY }, { duration, ease });
  };

  /** Once per frame: is the character where the page wants it, or on its way there? If not, send it. */
  const follow = (time: number) => {
    if (walk && !walk.walking && time >= walk.at) startLegs();
    if (phase === "still" || phase === "arrive") return; // frozen: placed by setPage; arriving: it finishes first
    const to = wanted();
    if (sameSpot(goal, to)) return;

    if (phase === "enter") {
      // Desktop: the entrance ends at the Contact place instead (or at the resting place again) as long as that
      // place is still ahead. Otherwise it arrives where it was going and walks over from there.
      if (Math.abs(to.x - goal.x) >= 0.5 && to.x >= engine.getPlacement().x) walkIn();
      return;
    }
    // Only a way across the stage is walked; up and down on the spot is a slide.
    const distance = Math.abs(to.x - engine.getPlacement().x);
    if (layout.desktop && (phase === "walk" || distance >= config.contact.walk.minPx)) {
      // At once: a wave or a point that is playing goes on over the walk, a greeting that has not started is dropped.
      waveAt = Infinity;
      walkOver(to);
    } else {
      // Phones (and small corrections on desktop): at once, also in the middle of a gesture.
      if (phase === "greet" && !engine.isGesturing()) {
        waveAt = Infinity;
        rest();
      }
      slide(to);
    }
  };

  const unsubscribe = engine.onTick((dt, time) => {
    if (disposed) return;
    follow(time);
    if (phase !== "still") {
      const target = sinkTarget();
      if (sink !== target) {
        const gap = target - sink;
        sink = Math.abs(gap) < 0.25 ? target : sink + gap * (1 - Math.exp(-dt / config.contact.followSeconds));
        engine.setSink(sink);
      }
    }
    if (phase === "greet" && time >= waveAt) {
      waveAt = Infinity;
      history.push("wave");
      if (!engine.wave(() => !disposed && phase === "greet" && rest())) rest();
    } else if (phase === "rest" && time >= nextGestureAt && !engine.isGesturing()) {
      if (page.spot === "duck") {
        scheduleGesture(); // no hand over the prints while it is ducked
        return;
      }
      if (options.canGesture && !options.canGesture()) return; // try again on the next frame
      nextGestureAt = Infinity;
      const { name, aim } = chooseGesture();
      const done = () => {
        if (!disposed && phase === "rest") scheduleGesture(); // interval counts from the end of the gesture
      };
      const started = name === "point" ? engine.point(done, aim) : engine.wave(done);
      if (started) history.push(name);
      else scheduleGesture();
    }
  });

  if (options.frozen) {
    engine.setPlacement(goal);
    snapSink();
    engine.standStill();
  } else if (options.start === "walk-in") {
    engine.setPlacement(layout.enter);
    engine.setBase("walk", { fade: 0, timeScale: layout.walkTimeScale });
    walkIn();
  } else {
    standThere();
    if (options.greet) greet(config.intro.settle);
    else rest();
    snapSink();
  }

  return {
    get phase() {
      return phase;
    },
    get layout() {
      return layout;
    },
    get moving() {
      return (
        phase === "enter" ||
        phase === "arrive" ||
        phase === "walk" ||
        engine.time < slideUntil ||
        Math.abs(sinkTarget() - sink) > 0.5
      );
    },
    setViewport(width, height, next) {
      if (disposed) return;
      const before = layout;
      layout = stageLayout(width, height, config);
      if (next) page = next;
      if (phase === "enter" && before.desktop === layout.desktop) {
        // Keep the progress of the walk and continue in the new size.
        const span = before.walkEnd.x - before.enter.x;
        const progress = span > 0 ? Math.min(1, Math.max(0, (engine.getPlacement().x - before.enter.x) / span)) : 1;
        engine.setPlacement({
          ...layout.enter,
          x: layout.enter.x + progress * (layout.walkEnd.x - layout.enter.x),
        });
        walkIn();
      } else if (phase === "enter" || phase === "arrive") {
        // Across the breakpoint, or in the middle of the turn: snap to the new place. No replay.
        standThere();
        if (page.spot === "duck") rest();
        else greet(config.intro.settle);
      } else if (phase === "walk") {
        // In the middle of a walk between two places: it is simply there in the new size.
        standThere();
        rest();
      } else {
        slideUntil = -Infinity;
        setGoal(wanted());
        engine.setPlacement(goal);
      }
      snapSink();
      if (phase === "still") engine.renderOnce();
    },
    setPage(next) {
      if (disposed) return;
      page = next;
      if (phase !== "still") return; // `follow` takes it there on the next frame
      setGoal(wanted());
      engine.setPlacement(goal);
      snapSink();
      engine.renderOnce();
    },
    freeze() {
      if (disposed) return;
      phase = "still";
      nextGestureAt = Infinity;
      waveAt = Infinity;
      walk = null;
      slideUntil = -Infinity;
      setGoal(wanted());
      engine.setPlacement(goal);
      snapSink();
      engine.standStill();
    },
    unfreeze() {
      if (disposed || phase !== "still") return;
      rest();
    },
    dispose() {
      disposed = true;
      unsubscribe();
    },
  };
}
