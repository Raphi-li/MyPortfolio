// Public types of the 3D character. This file has no runtime code and no three.js import, so the page-side modules
// (CharacterStage, choreography) can use them without pulling the engine into the initial bundle.

/** Where the character stands on the canvas. All lengths are CSS px of the canvas, origin top left. */
export interface Placement {
  /** Horizontal centre of the character (the point between the feet). */
  x: number;
  /** Line the soles stand on. May be below the canvas: the bottom edge then crops the character. */
  feetY: number;
  /** Height of the body on screen, soles to the top of the hair (the model is exactly 1 m tall). */
  height: number;
  /** Rotation about the vertical axis in radians: 0 faces the viewer, +PI/2 walks to the right, -PI/2 to the left. */
  yaw: number;
}

export type BaseState = "idle" | "walk";
export type GestureName = "wave" | "point";
export type EasingName = "linear" | "easeIn" | "easeOut" | "easeInOut";
/** A named curve or the four control values of a CSS cubic-bezier(). */
export type Easing = EasingName | readonly [number, number, number, number];
export type CharacterTheme = "light" | "dark";

export type CharacterFailure =
  /** No WebGL 2, or the context could not be created. */
  | "webgl-unavailable"
  /** The GLB could not be fetched or parsed. */
  | "model-load-failed"
  /** The browser took the WebGL context away after the character was running. */
  | "context-lost"
  /** `signal` was aborted while loading (unmount); nothing to show, nothing to report. */
  | "aborted";

export interface CharacterEngineOptions {
  /** Upper limit for the device pixel ratio of the drawing buffer. Default 2. */
  maxPixelRatio?: number;
  /**
   * Lower the pixel ratio step by step (never below 1) while frames take clearly longer than 60 Hz allows.
   * Default true.
   */
  adaptivePixelRatio?: boolean;
  /** Soft blob under the feet. Default true; `setShadowOpacity` adapts it to the page theme. */
  contactShadow?: boolean;
  /** Seed for the random blink times; omit for `Math.random`. */
  seed?: number;
  /** Abort loading (unmount before the model arrived). */
  signal?: AbortSignal;
  /** Called once if the WebGL context is lost after start-up. The engine has stopped by then. */
  onContextLost?: () => void;
  /** No animation loop of its own: the caller drives `debug.step()`. For the verification harness. */
  manual?: boolean;
}

export interface WalkToOptions {
  /** Playback speed of the walk cycle; the travel speed follows it. Default: unchanged. */
  timeScale?: number;
  /**
   * Also move the sole line to this value: the character then travels along the straight line to (`x`, `feetY`),
   * at `walkSpeed()` along that line. Default: the walk is horizontal and `feetY` is left alone.
   */
  feetY?: number;
  /**
   * "idle": slow down into Idle and stop exactly on `x` (default).
   * "keep": arrive on `x` at full speed and keep walking on the spot – for a following `tweenPlacement`.
   */
  arrive?: "idle" | "keep";
  /** With arrive "idle": called when the walk starts to slow down (the Walk -> Idle fade begins), 0.3 s before. */
  onSlowing?: () => void;
  onArrive?: () => void;
}

export interface TweenOptions {
  duration: number;
  /** Seconds to wait before it starts; the start values are read then. */
  delay?: number;
  ease?: Easing;
  onDone?: () => void;
}

export interface CharacterEngine {
  /** Seconds of animation time since start; stands still while paused. */
  readonly time: number;
  /** False when the procedural pointing gesture is switched off (see `POINT_ENABLED` in engine.ts). */
  readonly canPoint: boolean;

  /** Place the character immediately. Cancels a running `tweenPlacement` / `walkTo` for the given fields. */
  setPlacement(placement: Partial<Placement>): void;
  /** Where the character is drawn: the placement, with the sink added to `feetY`. */
  getPlacement(): Placement;
  /**
   * Draw the character this many px lower than its placement. A separate channel: tweens, walks and
   * `setPlacement` do not touch it (the caller keeps it up to date, e.g. while the page scrolls).
   */
  setSink(px: number): void;
  /**
   * Move / scale / turn over time. Runs on engine time, so it pauses with the engine. Several tweens may run at
   * once on different fields; a new one takes its fields away from the older ones.
   */
  tweenPlacement(to: Partial<Placement>, options: TweenOptions): void;
  /** Right shoulder joint in the Idle pose, in metres: x from the centre line (negative = its right), y above the soles. */
  readonly shoulder: { readonly x: number; readonly y: number };

  /** Cross-fade the looping base clip. `fade` in seconds (default 0.3; 0 switches at once). */
  setBase(state: BaseState, options?: { fade?: number; timeScale?: number }): void;
  getBase(): BaseState;
  /** Travel speed in px/s that keeps the feet planted: 0.3833 m/s x height x timeScale. */
  walkSpeed(timeScale?: number): number;
  /** Walk to `x` (horizontally, or along a line with `feetY`) at `walkSpeed()`. Sets the base state; the caller sets `yaw`. */
  walkTo(x: number, options?: WalkToOptions): void;
  /** Stop a running `walkTo` where it is (the base state is left as it is). */
  stopTravel(): void;

  /** Play the Wave clip over the current base clip. False if a gesture is already running. */
  wave(onDone?: () => void): boolean;
  /**
   * Play the pointing gesture with the right arm, towards the character's right (= the viewer's left when it faces
   * the viewer). `aim.elevation`: degrees above the horizontal, -10 ... 80; default: the level pose.
   * False if busy or unavailable.
   */
  point(onDone?: () => void, aim?: { elevation: number }): boolean;
  isGesturing(): boolean;
  /** One blink now (ignored while a gesture is playing or a blink is running). */
  blink(): void;
  /** Random blinks every 2-6 s while walking (Idle and Wave blink by themselves). Default on. */
  setAutoBlink(on: boolean): void;

  /** Opacity of the contact shadow, 0-1 (e.g. lower on a dark page). */
  setShadowOpacity(opacity: number): void;
  /** Lighting for the page theme: "dark" adds the rim light that separates the figure from a black page. */
  setTheme(theme: CharacterTheme): void;
  /**
   * Stop everything (gesture, walk, tweens), hold the first frame of Idle, pause the loop and draw that frame.
   * `resume()` continues with Idle from there.
   */
  standStill(): void;

  /** Called once per frame before the animation is advanced. Returns the unsubscribe function. */
  onTick(listener: (dt: number, time: number) => void): () => void;

  /** Stop / restart the render loop (hidden tab, off screen). Animation time does not jump on resume. */
  pause(): void;
  resume(): void;
  isPaused(): boolean;
  /** Draw one frame now, also while paused (e.g. the resting pose for reduced motion). */
  renderOnce(): void;
  /** Re-read the canvas' CSS size and the device pixel ratio. */
  resize(): void;
  /** Free geometries, textures, the renderer and its context. The engine is unusable afterwards. */
  dispose(): void;

  /** Verification hooks; not used by the site. */
  readonly debug: CharacterDebug;
}

export interface CharacterDebug {
  /** Advance the animation by `dt` seconds and draw (manual mode); `draw: false` only advances. */
  step(dt: number, draw?: boolean): void;
  /** Back to the state right after loading: Idle at time 0, no gesture, blink timer reseeded. */
  reset(): void;
  /** Facts for the verification report. */
  info(): Record<string, unknown>;
  /** CPU time per frame (update + draw call submission) in ms over the last frames. */
  frameStats(): { frames: number; cpuMsAvg: number; cpuMsMax: number; intervalMsAvg: number; intervalMsP95: number };
  /** Raw three.js objects for experiments in the harness. */
  readonly three: Record<string, unknown>;
}
