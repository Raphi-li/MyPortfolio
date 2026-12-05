// Runs the character's performance on an engine: walk in -> turn to the viewer and step closer -> wave -> rest,
// with an occasional wave or point. It only uses the engine's public API and keeps time on the engine's clock, so
// it pauses with the engine and can be stepped deterministically in the verification harness. It knows nothing
// about the DOM: what depends on the page (scrolling, where the point target is) comes in through callbacks.
// All numbers come from choreography.ts.
import { choreography, stageLayout } from "./choreography";
import type { Choreography, StageLayout } from "./choreography";
import type { CharacterEngine, GestureName } from "./types";

/** "still" = frozen at rest (reduced motion or paused by the visitor). */
export type DirectorPhase = "enter" | "arrive" | "greet" | "rest" | "still";

export interface DirectorOptions {
  width: number;
  height: number;
  /** "walk-in": the entrance from the left. "rest": it is simply there. */
  start: "walk-in" | "rest";
  /** With start "rest": wave once after appearing. */
  greet?: boolean;
  /** Never move: one frozen frame at rest (prefers-reduced-motion, or the visitor paused the animation). */
  frozen?: boolean;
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
  /** The stage was resized. */
  setViewport(width: number, height: number): void;
  /** Stand still at rest, frozen (also out of the middle of the walk-in or a gesture). */
  freeze(): void;
  /** Continue after `freeze()`: Idle, then gestures as usual. The caller resumes the engine. */
  unfreeze(): void;
  dispose(): void;
}

export function createDirector(engine: CharacterEngine, options: DirectorOptions): Director {
  const config = options.config ?? choreography;
  const random = options.random ?? Math.random;
  let layout: StageLayout = stageLayout(options.width, options.height, config);
  let phase: DirectorPhase = "still";
  let disposed = false;
  let nextGestureAt = Infinity;
  let waveAt = Infinity;
  const history: GestureName[] = [];

  const scheduleGesture = () => {
    const [min, max] = config.idle.gestureEvery;
    nextGestureAt = engine.time + min + random() * (max - min);
  };

  const rest = () => {
    phase = "rest";
    scheduleGesture();
  };

  const greet = (delay: number) => {
    phase = "greet";
    waveAt = engine.time + delay;
  };

  /** Jump to the resting placement, standing. */
  const standAtRest = () => {
    engine.stopTravel();
    engine.setPlacement(layout.rest);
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

  const unsubscribe = engine.onTick((_dt, time) => {
    if (disposed) return;
    if (phase === "greet" && time >= waveAt) {
      waveAt = Infinity;
      history.push("wave");
      if (!engine.wave(() => !disposed && phase === "greet" && rest())) rest();
    } else if (phase === "rest" && time >= nextGestureAt && !engine.isGesturing()) {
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

  /** The walk from wherever the character is now to the resting x, then turn + step closer + first wave. */
  const walkToRest = () => {
    phase = "enter";
    const { turn, stepCloser, settle } = config.intro;
    engine.walkTo(layout.walkEnd.x, {
      timeScale: layout.walkTimeScale,
      arrive: "idle",
      onSlowing: () => {
        if (disposed || phase !== "enter") return;
        phase = "arrive";
        engine.tweenPlacement({ yaw: layout.rest.yaw }, { duration: turn.duration, ease: turn.ease });
        engine.tweenPlacement(
          { feetY: layout.rest.feetY, height: layout.rest.height },
          {
            delay: stepCloser.delay,
            duration: stepCloser.duration,
            ease: stepCloser.ease,
            onDone: () => {
              if (disposed || phase !== "arrive") return;
              engine.setPlacement(layout.rest);
              greet(settle);
            },
          },
        );
      },
    });
  };

  if (options.frozen) {
    engine.setPlacement(layout.rest);
    engine.standStill();
  } else if (options.start === "walk-in") {
    engine.setPlacement(layout.enter);
    engine.setBase("walk", { fade: 0, timeScale: layout.walkTimeScale });
    walkToRest();
  } else {
    standAtRest();
    if (options.greet) greet(config.intro.settle);
    else rest();
  }

  return {
    get phase() {
      return phase;
    },
    get layout() {
      return layout;
    },
    setViewport(width, height) {
      if (disposed) return;
      const before = layout;
      layout = stageLayout(width, height, config);
      if (phase === "enter" && before.desktop === layout.desktop) {
        // Keep the progress of the walk and continue in the new size.
        const span = before.walkEnd.x - before.enter.x;
        const progress = span > 0 ? Math.min(1, Math.max(0, (engine.getPlacement().x - before.enter.x) / span)) : 1;
        engine.setPlacement({
          ...layout.enter,
          x: layout.enter.x + progress * (layout.walkEnd.x - layout.enter.x),
        });
        walkToRest();
      } else if (phase === "enter" || phase === "arrive") {
        // Across the breakpoint, or in the middle of the turn: snap to the new resting state. No replay.
        standAtRest();
        greet(config.intro.settle);
      } else {
        engine.setPlacement(layout.rest);
        if (phase === "still") engine.renderOnce();
      }
    },
    freeze() {
      if (disposed) return;
      phase = "still";
      nextGestureAt = Infinity;
      waveAt = Infinity;
      engine.setPlacement(layout.rest);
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
