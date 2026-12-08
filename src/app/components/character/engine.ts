// The 3D character engine: plain three.js, no React. Loaded with a dynamic import() (see CharacterStage.tsx) so that
// three.js and the model stay out of the initial bundle.
//
// Animation layering follows export/README-integration.md of the model (masked override for the gestures, additive
// blink, clamp of the morph weights); what was confirmed in the browser is noted next to the code.
import {
  AnimationClip,
  AnimationMixer,
  AnimationUtils,
  CanvasTexture,
  DirectionalLight,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  SkinnedMesh,
  WebGLRenderer,
} from "three";
import type { AnimationAction, KeyframeTrack, Material, Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import modelUrl from "../../../assets/character/Raphi_Mii.glb?url";
import { buildPointClip, POINT_ENABLED, pointParamsFor } from "./pointGesture";
import type { PointParams } from "./pointGesture";
import type {
  BaseState,
  CharacterEngine,
  CharacterEngineOptions,
  CharacterFailure,
  Easing,
  EasingName,
  GestureName,
  Placement,
  TweenOptions,
} from "./types";

export class CharacterEngineError extends Error {
  constructor(
    readonly reason: CharacterFailure,
    cause?: unknown,
  ) {
    super(`character: ${reason}`);
    this.name = "CharacterEngineError";
    if (cause !== undefined) (this as { cause?: unknown }).cause = cause;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------------------------------------------

/** Ground speed of the Walk clip in m/s at timeScale 1 and model scale 1 (model README). */
export const WALK_SPEED_M_PER_S = 0.3833;

/** The bones the Wave clip owns; the base clips are split along this set (model README). */
const UPPER_BONES = new Set([
  "spine_02",
  "neck",
  "head",
  "clavicle_R",
  "upper_arm_R",
  "forearm_R",
  "hand_R",
  ...["thumb", "index", "middle", "ring", "pinky"].flatMap((f) => [`${f}_01_R`, `${f}_02_R`]),
]);
const isUpperTrack = (t: KeyframeTrack) =>
  UPPER_BONES.has(t.name.split(".")[0]) || t.name.endsWith(".morphTargetInfluences");

const SKINNED_MESHES = ["Body", "Head", "Hair", "Eyes", "Hands", "Shoes"].map((n) => `SK_Raphi_Mii_${n}`);
const HEAD_MESH = "SK_Raphi_Mii_Head";

const GESTURE_FADE = 0.25; // s, cross-fade into and out of a gesture
const BASE_FADE = 0.3; // s, default Idle <-> Walk cross-fade

// Camera: a long lens whose optical axis always passes through the character; the character is moved on screen by
// shifting the projection (view offset), not by moving it through the frustum. The image plane is parallel to the
// plane the character stands in, so 1 m there is exactly `placement.height` px everywhere on the canvas, and the
// character looks the same at the left edge, in the middle and at the right edge (no parallax while it walks).
const CAMERA_DISTANCE = 7; // m; the model is 1 m tall, so this is a "7 body heights away" portrait lens
const CAMERA_HEIGHT = 0.62; // m above the soles: about chin height, the shoes are seen slightly from above
const CAMERA_DEPTH = 2.5; // m of depth kept in front of and behind the character

const LOOK = {
  light: { fill: 0.5, rim: 0.8, rimColor: 0xffffff },
  // Strong, because the black parts of the jacket only answer with a faint sheen; judged on #000000 and #1d1d1f.
  dark: { fill: 0.6, rim: 8, rimLeft: 5, rimColor: 0xd6e0ff },
};

const EASE: Record<EasingName, (k: number) => number> = {
  linear: (k) => k,
  easeIn: (k) => k * k * k,
  easeOut: (k) => 1 - (1 - k) ** 3,
  easeInOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
};

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of the time fraction. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const curve = (a: number, b: number, t: number) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  return (k: number) => {
    if (k <= 0 || k >= 1) return Math.min(1, Math.max(0, k));
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (curve(x1, x2, mid) < k) lo = mid;
      else hi = mid;
    }
    return curve(y1, y2, (lo + hi) / 2);
  };
}
const bezierCache = new Map<string, (k: number) => number>();
function easing(ease: Easing | undefined): (k: number) => number {
  if (ease === undefined) return EASE.easeInOut;
  if (typeof ease === "string") return EASE[ease];
  const id = ease.join(",");
  let fn = bezierCache.get(id);
  if (!fn) bezierCache.set(id, (fn = cubicBezier(ease[0], ease[1], ease[2], ease[3])));
  return fn;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shadowTexture(): CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}

// ---------------------------------------------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------------------------------------------

export async function createCharacterEngine(
  canvas: HTMLCanvasElement,
  options: CharacterEngineOptions = {},
): Promise<CharacterEngine> {
  const maxPixelRatio = options.maxPixelRatio ?? 2;
  const manual = options.manual ?? false;

  // --- renderer -------------------------------------------------------------------------------------------------
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    throw new CharacterEngineError("webgl-unavailable", error);
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  // Khronos PBR Neutral: keeps the base colours of the texture (skin, jacket) as authored and only rolls off the
  // highlights. ACES / AgX desaturate and darken the character visibly against a white page.
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  // --- model ----------------------------------------------------------------------------------------------------
  let gltf: GLTF;
  try {
    gltf = await new GLTFLoader().loadAsync(modelUrl); // bare loader: no Draco / meshopt / KTX2 needed
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new CharacterEngineError(options.signal?.aborted ? "aborted" : "model-load-failed", error);
  }

  const root = gltf.scene;
  const meshes: SkinnedMesh[] = [];
  root.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) {
      const m = o as SkinnedMesh;
      m.frustumCulled = false; // bounding boxes are from the rest pose (model README)
      meshes.push(m);
    }
  });
  const headMesh = meshes.find((m) => m.name === HEAD_MESH);
  const clipByName = new Map(gltf.animations.map((c) => [c.name, c]));
  const clipIdle = clipByName.get("Idle");
  const clipWalk = clipByName.get("Walk");
  const clipWave = clipByName.get("Wave");
  const clipBlink = clipByName.get("Blink");

  const freeModel = () => {
    const textures = new Set<Texture>();
    const materials = new Set<Material>();
    root.traverse((o) => {
      const m = o as SkinnedMesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      if (m.isSkinnedMesh) m.skeleton.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) materials.add(mat);
    });
    for (const mat of materials) {
      for (const value of Object.values(mat)) {
        if (value && (value as Texture).isTexture) textures.add(value as Texture);
      }
      mat.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
      (tex.image as { close?: () => void } | null)?.close?.(); // ImageBitmap from the loader
    }
  };

  const complete = SKINNED_MESHES.every((name) => meshes.some((m) => m.name === name));
  if (options.signal?.aborted || !complete || !headMesh?.morphTargetInfluences || !clipIdle || !clipWalk || !clipWave || !clipBlink) {
    freeModel();
    renderer.dispose();
    renderer.forceContextLoss();
    throw new CharacterEngineError(options.signal?.aborted ? "aborted" : "model-load-failed");
  }
  const morphs = headMesh.morphTargetInfluences;

  const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  for (const m of meshes) {
    for (const value of Object.values(m.material as Material)) {
      if (value && (value as Texture).isTexture) (value as Texture).anisotropy = maxAnisotropy;
    }
  }

  // --- scene ----------------------------------------------------------------------------------------------------
  const scene = new Scene();
  const pivot = new Group(); // carries the yaw
  pivot.add(root);
  scene.add(pivot);

  // Soft studio light that does not depend on the page behind the canvas: a small room environment for the fill
  // and the reflections, one key light from the upper front left, and a weak rim from behind so that the dark hair
  // and the navy sleeves keep an edge on a near-black page.
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = envTarget.texture;
  const key = new DirectionalLight(0xffffff, 1.9); // 2.2 clipped the forehead against a white page
  key.position.set(-2.0, 2.94, 2.87); // front upper left (the side of the text): 35 deg to the side, 40 deg up
  const rim = new DirectionalLight(0xffffff, 0.8);
  rim.position.set(2.6, 1.4, -1.8); // upper right, behind: grazes the silhouette on the viewer's right
  const rimLeft = new DirectionalLight(0xffffff, 0);
  rimLeft.position.set(-2.6, 1.4, -1.8); // the same from the left: dark theme only
  scene.add(key, rim, rimLeft);

  // Key light and colours are the same in both themes, so it reads as the same character. On a black page the
  // dark hair, the black sleeve stripes and the jeans need a cool edge light to separate from the background.
  const setTheme = (theme: "light" | "dark") => {
    const dark = theme === "dark";
    scene.environmentIntensity = dark ? LOOK.dark.fill : LOOK.light.fill;
    rim.intensity = dark ? LOOK.dark.rim : LOOK.light.rim;
    rim.color.set(dark ? LOOK.dark.rimColor : LOOK.light.rimColor);
    rimLeft.intensity = dark ? LOOK.dark.rimLeft : 0;
    rimLeft.color.set(LOOK.dark.rimColor);
  };
  setTheme("light");

  let shadow: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null;
  if (options.contactShadow ?? true) {
    shadow = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ map: shadowTexture(), color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.001, 0.045); // the shoes reach further forward than back
    shadow.scale.set(0.5, 0.42, 1);
    shadow.renderOrder = -1;
    pivot.add(shadow); // turns with the character
  }

  const camera = new PerspectiveCamera(10, 1, CAMERA_DISTANCE - CAMERA_DEPTH, CAMERA_DISTANCE + CAMERA_DEPTH);
  camera.position.set(0, CAMERA_HEIGHT, CAMERA_DISTANCE);
  camera.lookAt(0, CAMERA_HEIGHT, 0);

  // --- animation --------------------------------------------------------------------------------------------------
  const mixer = new AnimationMixer(root);

  const split = (clip: AnimationClip) => ({
    upper: mixer.clipAction(new AnimationClip(`${clip.name}_upper`, clip.duration, clip.tracks.filter(isUpperTrack))),
    lower: mixer.clipAction(
      new AnimationClip(`${clip.name}_lower`, clip.duration, clip.tracks.filter((t) => !isUpperTrack(t))),
    ),
  });
  const base: Record<BaseState, { upper: AnimationAction; lower: AnimationAction }> = {
    idle: split(clipIdle),
    walk: split(clipWalk),
  };

  const oneShot = (clip: AnimationClip, clamp: boolean) => {
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = clamp;
    return action;
  };
  // clampWhenFinished is required for the gestures: the last frame is held while the base clip fades back in.
  const gestures: Partial<Record<GestureName, AnimationAction>> = { wave: oneShot(clipWave, true) };
  const blinkAction = oneShot(AnimationUtils.makeClipAdditive(clipBlink), false);

  let pointElevation: number | null = null; // elevation the current Point clip was solved for
  const buildPoint = (params?: Partial<PointParams>) => {
    const yaw = pivot.rotation.y;
    pivot.rotation.y = 0;
    const clip = buildPointClip(root, clipIdle, headMesh, UPPER_BONES, params);
    pivot.rotation.y = yaw;
    if (gestures.point) {
      gestures.point.stop();
      mixer.uncacheAction(gestures.point.getClip());
    }
    gestures.point = oneShot(clip, true);
    pointElevation = null;
  };
  if (POINT_ENABLED) buildPoint();

  // Right shoulder in the Idle first-frame pose, for aiming the pointing arm from the page side.
  mixer.clipAction(clipIdle).play();
  mixer.update(0);
  root.updateWorldMatrix(true, true);
  const shoulderMatrix = root.getObjectByName("upper_arm_R")?.matrixWorld.elements;
  const shoulder = { x: shoulderMatrix?.[12] ?? -0.08, y: shoulderMatrix?.[13] ?? 0.54 };
  mixer.clipAction(clipIdle).stop();
  mixer.uncacheAction(clipIdle);

  // --- state --------------------------------------------------------------------------------------------------------
  let time = 0;
  let disposed = false;
  let current: BaseState = "idle";
  let walkTimeScale = 1;
  let baseFadeUntil = -1;
  let pendingBase: { state: BaseState; fade: number } | null = null;
  let gesture: { name: GestureName; action: AnimationAction; phase: "playing" | "returning"; onDone?: () => void } | null =
    null;
  let queuedGesture: { name: GestureName; onDone?: () => void } | null = null;
  let autoBlink = true;
  let random = options.seed === undefined ? Math.random : mulberry32(options.seed);
  let nextBlinkAt = 2 + random() * 4;

  const placement: Placement = { x: 0, feetY: 0, height: 300, yaw: 0 };
  let placementSet = false;
  /** Drawn this many px lower than the placement (see `setSink`). */
  let sink = 0;
  let tweens: { from: Placement | null; to: Partial<Placement>; start: number; options: TweenOptions }[] = [];
  /** A walk along a straight line to (x, feetY); `ux`, `uy`: its direction. Without `feetY` it is horizontal. */
  let travel: {
    x: number;
    feetY?: number;
    ux: number;
    uy: number;
    arrive: "idle" | "keep";
    stopping: boolean;
    onSlowing?: () => void;
    onArrive?: () => void;
  } | null = null;
  /** Take these fields away from the running tweens (a tween left without fields ends without its onDone). */
  const releaseFields = (fields: string[]) => {
    for (const t of tweens) for (const f of fields) delete t.to[f as keyof Placement];
    tweens = tweens.filter((t) => Object.keys(t.to).length > 0);
  };

  let cssWidth = 0;
  let cssHeight = 0;
  let pixelRatio = 1;

  /** A walk owns x, and feetY when it has a target for it: placing or tweening one of those ends the walk. */
  const endsTravel = (p: Partial<Placement>) =>
    travel !== null && (p.x !== undefined || (p.feetY !== undefined && travel.feetY !== undefined));

  const tickListeners = new Set<(dt: number, time: number) => void>();
  let timers: { at: number; fn: () => void }[] = [];
  const schedule = (delay: number, fn: () => void) => {
    timers.push({ at: time + delay, fn });
  };

  base.idle.lower.play();
  base.idle.upper.play();

  /** Let go of the actions of the base clip that is not current, once nothing fades any more. */
  const releaseInactive = () => {
    if (time < baseFadeUntil) return;
    const other = base[current === "idle" ? "walk" : "idle"];
    other.lower.stop();
    if (!gesture) other.upper.stop();
  };

  const applyPending = () => {
    if (pendingBase && time >= baseFadeUntil && gesture?.phase !== "returning") {
      const next = pendingBase;
      pendingBase = null;
      if (next.state !== current) switchBase(next.state, next.fade);
    }
    if (queuedGesture && !gesture && time >= baseFadeUntil) {
      const next = queuedGesture;
      queuedGesture = null;
      beginGesture(next.name, next.onDone);
    }
  };

  function switchBase(state: BaseState, fade: number) {
    const from = base[current];
    const to = base[state];
    current = state;
    to.lower.reset().play();
    if (fade > 0) to.lower.crossFadeFrom(from.lower, fade, false);
    else from.lower.stop();
    if (!gesture) {
      // No gesture: the upper halves cross-fade together with the legs, in phase with them.
      to.upper.reset().play();
      to.upper.time = to.lower.time;
      if (fade > 0) to.upper.crossFadeFrom(from.upper, fade, false);
      else from.upper.stop();
    }
    // With a gesture playing only the legs change; the `finished` handler fades in the upper half of whatever
    // base clip is current then.
    if (state === "walk") nextBlinkAt = time + 2 + random() * 4;
    baseFadeUntil = time + fade;
    schedule(fade + 0.02, () => {
      releaseInactive();
      applyPending();
    });
  }

  function beginGesture(name: GestureName, onDone?: () => void) {
    const action = gestures[name]!;
    action.reset().play(); // reset(): time 0, enabled, weight 1, no old fade
    action.crossFadeFrom(base[current].upper, GESTURE_FADE, false); // gesture 0 -> 1, base upper 1 -> 0
    gesture = { name, action, phase: "playing", onDone };
  }

  function startGesture(name: GestureName, onDone?: () => void): boolean {
    if (disposed || !gestures[name] || gesture || queuedGesture) return false;
    if (time < baseFadeUntil) queuedGesture = { name, onDone }; // starts when the Idle <-> Walk fade is over
    else beginGesture(name, onDone);
    return true;
  }

  mixer.addEventListener("finished", (event) => {
    if (event.action === blinkAction) {
      blinkAction.stop(); // release the face
      return;
    }
    if (!gesture || event.action !== gesture.action || gesture.phase !== "playing") return;
    const finished = gesture;
    finished.phase = "returning";
    const upper = base[current].upper;
    upper.reset().play(); // it was disabled when its fade-out reached 0
    upper.time = base[current].lower.time; // back in phase with the legs
    upper.crossFadeFrom(finished.action, GESTURE_FADE, false); // base upper 0 -> 1, the clamped gesture 1 -> 0
    schedule(GESTURE_FADE + 0.05, () => {
      finished.action.stop(); // release its bindings (bones and morph weights)
      gesture = null;
      releaseInactive();
      applyPending();
      finished.onDone?.();
    });
  });

  // --- frame ----------------------------------------------------------------------------------------------------------
  const walkWeight = () => (base.walk.lower.isRunning() ? base.walk.lower.getEffectiveWeight() : 0);
  const walkSpeed = (timeScale = walkTimeScale) => WALK_SPEED_M_PER_S * placement.height * timeScale;

  function step(dt: number) {
    time += dt;
    for (const listener of tickListeners) listener(dt, time);

    if (timers.length) {
      const due = timers.filter((t) => t.at <= time);
      if (due.length) {
        timers = timers.filter((t) => t.at > time);
        for (const t of due) t.fn();
      }
    }

    if (tweens.length) {
      const finished: TweenOptions[] = [];
      for (const t of tweens) {
        if (time < t.start) continue;
        const from = (t.from ??= { ...placement });
        const o = t.options;
        const k = o.duration > 0 ? Math.min(1, (time - t.start) / o.duration) : 1;
        const e = easing(o.ease)(k);
        for (const field of Object.keys(t.to) as (keyof Placement)[]) {
          placement[field] = from[field] + (t.to[field]! - from[field]) * e;
        }
        if (k >= 1) finished.push(o);
      }
      if (finished.length) {
        tweens = tweens.filter((t) => !finished.includes(t.options));
        for (const o of finished) o.onDone?.();
      }
    }

    if (autoBlink && current === "walk" && time >= nextBlinkAt) {
      nextBlinkAt = time + 2 + random() * 4;
      if (!gesture && !blinkAction.isRunning()) blinkAction.reset().play();
    }

    mixer.update(dt);

    if (travel) {
      // After mixer.update, so that the weight of the walk clip is the one this frame was posed with: the travel
      // follows the weight while Idle <-> Walk cross-fade, which keeps the feet as planted as a blend allows.
      const t = travel;
      const speed = walkSpeed();
      const remaining =
        (t.x - placement.x) * t.ux + (t.feetY === undefined ? 0 : (t.feetY - placement.feetY) * t.uy);
      if (!t.stopping && t.arrive === "idle" && remaining <= speed * BASE_FADE * 0.5) {
        t.stopping = true;
        setBase("idle", { fade: BASE_FADE });
        t.onSlowing?.();
      }
      const dx = speed * walkWeight() * dt;
      if (dx >= remaining || (t.stopping && current === "idle" && time >= baseFadeUntil)) {
        placement.x = t.x;
        if (t.feetY !== undefined) placement.feetY = t.feetY;
        travel = null;
        t.onArrive?.();
      } else {
        placement.x += t.ux * dx;
        if (t.feetY !== undefined) placement.feetY += t.uy * dx;
      }
    }

    // An additive blink can meet a blink inside Idle / Wave (sum > 1): clamp (model README).
    for (let i = 0; i < morphs.length; i++) morphs[i] = Math.min(1, Math.max(0, morphs[i]));
  }

  function render() {
    if (disposed || cssWidth === 0 || cssHeight === 0) return;
    const pxPerMetre = Math.max(1, placement.height);
    pivot.rotation.y = placement.yaw;
    camera.aspect = cssWidth / cssHeight;
    camera.fov = (2 * Math.atan(cssHeight / pxPerMetre / (2 * CAMERA_DISTANCE)) * 180) / Math.PI;
    // The optical axis meets the character plane at (placement.x, feetY - CAMERA_HEIGHT * pxPerMetre).
    camera.setViewOffset(
      cssWidth,
      cssHeight,
      cssWidth / 2 - placement.x,
      cssHeight / 2 - (placement.feetY + sink - CAMERA_HEIGHT * pxPerMetre),
      cssWidth,
      cssHeight,
    );
    renderer.render(scene, camera);
  }

  function resize() {
    if (disposed) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio, pixelRatioLimit);
    if (w === cssWidth && h === cssHeight && ratio === pixelRatio) return;
    if (!placementSet) {
      placement.x = w / 2;
      placement.feetY = h * 0.9;
      placement.height = h * 0.8;
    }
    cssWidth = w;
    cssHeight = h;
    pixelRatio = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if (paused || manual) render(); // setSize clears the drawing buffer
  }

  // --- loop ---------------------------------------------------------------------------------------------------------
  let rafId = 0;
  let paused = true;
  let lastFrame = 0;
  let pixelRatioLimit = Infinity;
  let slowFrames = 0;
  let framesSinceStart = 0;
  const STAT_SIZE = 240;
  const statCpu = new Float32Array(STAT_SIZE);
  const statInterval = new Float32Array(STAT_SIZE);
  let statCount = 0;

  function frame(now: number) {
    rafId = requestAnimationFrame(frame);
    const interval = now - lastFrame;
    lastFrame = now;
    const t0 = performance.now();
    // A long gap (debugger, throttled tab) must not fast-forward the scene; and the first frame after a busy main
    // thread can carry a timestamp from before resume(), which must not run it backwards.
    step(Math.min(Math.max(interval, 0) / 1000, 0.1));
    render();
    statCpu[statCount % STAT_SIZE] = performance.now() - t0;
    statInterval[statCount % STAT_SIZE] = interval;
    statCount++;

    // Clearly below 30 fps for a second: render fewer pixels. One-way, never below a ratio of 1. The threshold is
    // under the 30 Hz of battery-saving modes on purpose, those are not a reason to blur the character.
    framesSinceStart++;
    if ((options.adaptivePixelRatio ?? true) && framesSinceStart > 30 && pixelRatio > 1) {
      slowFrames = interval > 40 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 30) {
        slowFrames = 0;
        framesSinceStart = 0;
        pixelRatioLimit = Math.max(1, pixelRatio - 0.5);
        resize();
      }
    }
  }

  function resume() {
    if (disposed || manual || !paused) return;
    paused = false;
    lastFrame = performance.now();
    framesSinceStart = 0;
    slowFrames = 0;
    rafId = requestAnimationFrame(frame);
  }

  function pause() {
    if (paused) return;
    paused = true;
    cancelAnimationFrame(rafId);
  }

  const onContextLost = (event: Event) => {
    event.preventDefault();
    pause();
    options.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  function setBase(state: BaseState, o: { fade?: number; timeScale?: number } = {}) {
    if (disposed) return;
    if (o.timeScale !== undefined) {
      walkTimeScale = o.timeScale;
      base.walk.lower.setEffectiveTimeScale(walkTimeScale);
      base.walk.upper.setEffectiveTimeScale(walkTimeScale);
    }
    const fade = o.fade ?? BASE_FADE;
    if (time < baseFadeUntil || gesture?.phase === "returning") {
      pendingBase = { state, fade }; // one cross-fade at a time: restarting a running fade would pop
      return;
    }
    pendingBase = null;
    if (state !== current) switchBase(state, fade);
  }

  /** Drop everything that is running and hold the first frame of Idle. */
  function toIdleStart() {
    mixer.stopAllAction();
    timers = [];
    current = "idle";
    baseFadeUntil = -1;
    pendingBase = null;
    gesture = null;
    queuedGesture = null;
    tweens = [];
    travel = null;
    base.idle.lower.reset().play();
    base.idle.upper.reset().play();
    mixer.update(0);
  }

  function reset() {
    mixer.setTime(0);
    time = 0;
    walkTimeScale = 1;
    base.walk.lower.setEffectiveTimeScale(1);
    base.walk.upper.setEffectiveTimeScale(1);
    random = options.seed === undefined ? Math.random : mulberry32(options.seed);
    nextBlinkAt = 2 + random() * 4;
    toIdleStart();
  }

  const engine: CharacterEngine = {
    get time() {
      return time;
    },
    canPoint: POINT_ENABLED,
    shoulder,

    setPlacement(p) {
      placementSet = true;
      releaseFields(Object.keys(p));
      if (endsTravel(p)) travel = null;
      Object.assign(placement, p);
    },
    getPlacement: () => ({ ...placement, feetY: placement.feetY + sink }),
    setSink(px) {
      sink = px;
    },
    tweenPlacement(to, o) {
      placementSet = true;
      releaseFields(Object.keys(to));
      if (endsTravel(to)) travel = null;
      tweens.push({ from: null, to: { ...to }, start: time + (o.delay ?? 0), options: o });
    },

    setBase,
    getBase: () => current,
    walkSpeed,
    walkTo(x, o = {}) {
      if (disposed) return;
      placementSet = true;
      releaseFields(o.feetY === undefined ? ["x"] : ["x", "feetY"]);
      const dx = x - placement.x;
      const dy = o.feetY === undefined ? 0 : o.feetY - placement.feetY;
      const length = Math.hypot(dx, dy);
      travel = {
        x,
        feetY: o.feetY,
        ux: length > 0 ? dx / length : 1,
        uy: length > 0 ? dy / length : 0,
        arrive: o.arrive ?? "idle",
        stopping: false,
        onSlowing: o.onSlowing,
        onArrive: o.onArrive,
      };
      setBase("walk", { timeScale: o.timeScale });
    },
    stopTravel() {
      travel = null;
    },

    wave: (onDone) => startGesture("wave", onDone),
    point(onDone, aim) {
      if (disposed || !gestures.point || gesture || queuedGesture) return false;
      const elevation = aim ? Math.round(Math.min(80, Math.max(-10, aim.elevation))) : null;
      if (elevation !== pointElevation) {
        buildPoint(elevation === null ? undefined : pointParamsFor(elevation));
        pointElevation = elevation;
      }
      return startGesture("point", onDone);
    },
    isGesturing: () => gesture !== null || queuedGesture !== null,
    blink() {
      if (!disposed && !gesture && !blinkAction.isRunning()) blinkAction.reset().play();
    },
    setAutoBlink(on) {
      autoBlink = on;
    },

    setShadowOpacity(opacity) {
      if (shadow) {
        shadow.material.opacity = opacity;
        shadow.visible = opacity > 0;
      }
    },
    setTheme,
    standStill() {
      if (disposed) return;
      toIdleStart();
      pause();
      render();
    },

    onTick(listener) {
      tickListeners.add(listener);
      return () => tickListeners.delete(listener);
    },

    pause,
    resume,
    isPaused: () => paused,
    renderOnce: render,
    resize,

    dispose() {
      if (disposed) return;
      pause();
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      tickListeners.clear();
      timers = [];
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      freeModel();
      if (shadow) {
        shadow.geometry.dispose();
        shadow.material.map?.dispose();
        shadow.material.dispose();
      }
      scene.environment = null;
      envTarget.dispose();
      renderer.dispose();
      // Give the context back now, not at the next garbage collection (unless the browser already took it).
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },

    debug: {
      step(dt, draw = true) {
        step(dt);
        if (draw) render();
      },
      reset,
      info: () => ({
        three: renderer.info.render,
        memory: renderer.info.memory,
        programs: renderer.info.programs?.length,
        pixelRatio,
        cssSize: [cssWidth, cssHeight],
        buffer: [canvas.width, canvas.height],
        clips: gltf.animations.map((c) => ({ name: c.name, duration: c.duration, tracks: c.tracks.length })),
        meshes: meshes.map((m) => m.name),
        morphTargets: Object.keys(headMesh.morphTargetDictionary ?? {}).length,
        base: current,
        gesture: gesture ? `${gesture.name}:${gesture.phase}` : null,
        weights: {
          idleLower: base.idle.lower.isRunning() ? base.idle.lower.getEffectiveWeight() : 0,
          idleUpper: base.idle.upper.isRunning() ? base.idle.upper.getEffectiveWeight() : 0,
          walkLower: base.walk.lower.isRunning() ? base.walk.lower.getEffectiveWeight() : 0,
          walkUpper: base.walk.upper.isRunning() ? base.walk.upper.getEffectiveWeight() : 0,
          wave: gestures.wave!.isRunning() ? gestures.wave!.getEffectiveWeight() : 0,
          point: gestures.point?.isRunning() ? gestures.point.getEffectiveWeight() : 0,
        },
      }),
      frameStats() {
        const n = Math.min(statCount, STAT_SIZE);
        const intervals = Array.from(statInterval.subarray(0, n)).sort((a, b) => a - b);
        const cpu = Array.from(statCpu.subarray(0, n));
        return {
          frames: n,
          cpuMsAvg: n ? cpu.reduce((a, b) => a + b, 0) / n : 0,
          cpuMsMax: n ? Math.max(...cpu) : 0,
          intervalMsAvg: n ? intervals.reduce((a, b) => a + b, 0) / n : 0,
          intervalMsP95: n ? intervals[Math.min(n - 1, Math.floor(n * 0.95))] : 0,
        };
      },
      three: { renderer, scene, camera, pivot, root, mixer, meshes, headMesh, key, rim, rimLeft, shadow, base, gestures, buildPoint, LOOK, setTheme },
    },
  };

  resize();
  mixer.update(0);
  if (manual) render();
  else resume();
  return engine;
}
