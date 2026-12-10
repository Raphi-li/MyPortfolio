// The 3D device (SPRYTE's totem, the Migros iPhone – one engine, the device's profile from devices.ts): plain three.js,
// no React. Reached only through the dynamic import() in DeviceStage.tsx (runtime.ts), so three.js, the GLB loader and
// the meshopt decoder stay out of the project page's first paint. The model's URL comes from the profile's own lazy
// import, fetched alongside.
//
// Renders on demand: one frame per placement change, a short run of frames while the display cross-fades, nothing in
// between – no idle loop. One WebGL context; the 3D character is not on project pages.
//
// The turn is R = Ry(yaw) · Rx(pitch) about the model's origin (Euler order YXZ): the yaw about the vertical axis,
// the pitch ("puck-slide": tipping back) about the yawed device's own horizontal axis. Pitch 0 gives exactly the
// yaw-only matrix of before. A laptop ("lid-close") also turns its lid: the node `lidNode` (an empty at the hinge)
// about its own X axis, +lidDeg (0 = open as modelled), capped at the model's `close_deg` (glTF extras).
//
// Renderer setup on purpose duplicated from character/engine.ts (WebGLRenderer with alpha, sRGB output, pixel-ratio
// cap `min(devicePixelRatio, maxPixelRatio)`, webglcontextlost → callback). It is about ten lines, and a shared module
// would have to be threaded through the character's engine, whose behaviour must not change. Differences, on purpose:
// no tone mapping (the stills are Blender "Standard" renders, i.e. no tone curve), lights after the stills' render
// script, and the display is an unlit shader that shows the screen pictures with their own colours.
import {
  Box3,
  Color,
  DataTexture,
  DirectionalLight,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import type { Material, Texture, WebGLRenderTarget } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { DeviceFrame, DeviceLook } from "./devices";

export type DeviceFailure = "webgl-unavailable" | "model-load-failed" | "model-invalid" | "aborted";

export class DeviceEngineError extends Error {
  constructor(
    readonly reason: DeviceFailure,
    cause?: unknown,
  ) {
    super(`device: ${reason}`);
    this.name = "DeviceEngineError";
    if (cause !== undefined) (this as { cause?: unknown }).cause = cause;
  }
}

export interface DeviceEngineOptions {
  /** The model (GLB) URL, from the device profile's `model()`. */
  modelUrl: string;
  /** Name of the mesh that shows the screen pictures. */
  screenMesh: string;
  /** Aspect (width / height) of the display, when its bounding box does not tell (a tilted laptop screen). */
  screenAspect?: number;
  /** Name of the node the lid turns about (the hinge), if the device has one. */
  lidNode?: string;
  /** Framing and look of the device (devices.ts). */
  frame: DeviceFrame;
  look: DeviceLook;
  /** The display pictures (URLs), by screen index. */
  screens: string[];
  maxPixelRatio?: number;
  signal?: AbortSignal;
  onContextLost?: () => void;
}

/** Where and how the totem is drawn: its box in canvas CSS px at scale 1, the scale about the box centre, the turn. */
export interface DeviceView {
  x: number;
  top: number;
  width: number;
  height: number;
  scale: number;
  angleDeg: number;
  /** Tip after the turn, degrees (negative: top away from the viewer); default 0. */
  pitchDeg?: number;
  /** How far the lid is closed, degrees (0 = open as modelled); default 0. Only for a device with a lid. */
  lidDeg?: number;
}

export interface DeviceEngine {
  /** Place the totem; draws a frame when anything changed. */
  setView(view: DeviceView): void;
  /** Show a screen. `fadeMs` 0 = at once (also when the totem is not drawn at the moment). */
  showScreen(index: number, fadeMs: number): void;
  /**
   * Show screen `from` cross-faded into `to` by `amount` (0…1), set by the caller (the scroll), not by time. Until both
   * pictures are loaded the nearer one is shown alone. The next showScreen() ends it.
   */
  blendScreens(from: number, to: number, amount: number): void;
  /** Switch the lights and the world (the page theme changed). */
  setLook(look: DeviceLook): void;
  /** Load (and upload) these screens ahead of time. */
  preload(indices: number[]): void;
  /** Resolves when the screen's picture is loaded and the totem can be drawn without a shader-compile stall. */
  ready(index: number): Promise<void>;
  /** false: nothing to draw (out of view, tab hidden) – clears the canvas once and stops drawing. */
  setActive(active: boolean): void;
  resize(): void;
  /** Draw now (synchronously). */
  renderNow(): void;
  dispose(): void;
  debug: {
    info(): Record<string, unknown>;
    three: Record<string, unknown>;
  };
}

// --- look: after the stills' render scripts (devices.ts `look`) -------------------------------------------------------
// Blender (Z up, camera on −Y) → three (Y up, camera on +Z): (x, y, z) → (x, z, −y). Area lights aimed at the aim
// point; as directional lights their intensity is the irradiance they give there, P / (π d²), times the device's gain.

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Unlit, not tone-mapped: the screen pictures keep their colours on the display. Two pictures and a mix value for the
// cross-fade; each picture is fitted by cover (uv * scale + offset).
const FRAGMENT = /* glsl */ `
uniform sampler2D mapA;
uniform sampler2D mapB;
uniform vec4 uvA;
uniform vec4 uvB;
uniform float mixAmount;
varying vec2 vUv;
void main() {
  vec3 a = texture2D(mapA, vUv * uvA.xy + uvA.zw).rgb;
  vec3 b = texture2D(mapB, vUv * uvB.xy + uvB.zw).rgb;
  gl_FragColor = vec4(mix(a, b, mixAmount), 1.0);
  #include <colorspace_fragment>
}`;

const smooth = (k: number) => k * k * (3 - 2 * k);

export async function createDeviceEngine(canvas: HTMLCanvasElement, options: DeviceEngineOptions): Promise<DeviceEngine> {
  const maxPixelRatio = options.maxPixelRatio ?? 2;
  const { frame: FRAME, look: LOOK } = options;
  const AIM = new Vector3(0, FRAME.aimHeightM, 0);

  // --- renderer (see the note at the top) --------------------------------------------------------------------------
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    throw new DeviceEngineError("webgl-unavailable", error);
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;

  const giveUp = (reason: DeviceFailure, error?: unknown): never => {
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    throw new DeviceEngineError(options.signal?.aborted ? "aborted" : reason, error);
  };

  // --- model -------------------------------------------------------------------------------------------------------
  let gltf: GLTF;
  try {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    gltf = await loader.loadAsync(options.modelUrl);
  } catch (error) {
    return giveUp("model-load-failed", error);
  }
  if (options.signal?.aborted) return giveUp("aborted");

  const root = gltf.scene;
  const screenMesh = root.getObjectByName(options.screenMesh) as Mesh | undefined;
  if (!screenMesh?.isMesh) return giveUp("model-invalid");

  // The display's aspect (width / height), for the cover fit of the pictures: from the profile where the screen is
  // tilted in the model (its bounding box would be too low), otherwise from its bounding box.
  const screenAspect =
    options.screenAspect ??
    (() => {
      const size = new Box3().setFromObject(screenMesh).getSize(new Vector3());
      return size.x / size.y;
    })();

  // The lid's hinge (an empty), and how far it may close (glTF extras → userData; 110° if the model does not say).
  const lid = options.lidNode ? root.getObjectByName(options.lidNode) : undefined;
  if (options.lidNode && !lid) return giveUp("model-invalid");
  const closeDeg = Number(lid?.userData.close_deg) > 0 ? Number(lid?.userData.close_deg) : 110;

  // --- display material --------------------------------------------------------------------------------------------
  const blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  const display = new ShaderMaterial({
    uniforms: {
      mapA: { value: blank },
      mapB: { value: blank },
      uvA: { value: new Vector4(1, 1, 0, 0) },
      uvB: { value: new Vector4(1, 1, 0, 0) },
      mixAmount: { value: 0 },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    toneMapped: false,
  });
  const original = screenMesh.material as Material;
  const originalMap = (original as Material & { emissiveMap?: Texture | null }).emissiveMap;
  screenMesh.material = display;
  original.dispose();
  originalMap?.dispose();

  // --- scene -------------------------------------------------------------------------------------------------------
  const scene = new Scene();
  const pivot = new Group(); // carries the turn; the model's origin (totem: centre of its base; phone: its centre)
  pivot.add(root);
  scene.add(pivot);

  // The world: a uniform grey, as the render's world shader – soft fill and the reflections on the glass and plastic.
  const pmrem = new PMREMGenerator(renderer);
  const worldScene = new Scene();
  worldScene.background = new Color().setRGB(
    LOOK.world.color[0] * LOOK.world.strength,
    LOOK.world.color[1] * LOOK.world.strength,
    LOOK.world.color[2] * LOOK.world.strength,
  );
  let envTarget: WebGLRenderTarget = pmrem.fromScene(worldScene);
  pmrem.dispose();
  scene.environment = envTarget.texture;
  let look = LOOK;

  // Lights fixed to the camera (the camera never turns, only the totem does).
  const lights = LOOK.lights.map(({ name, position, power }) => {
    const light = new DirectionalLight(0xffffff, 0);
    light.name = name;
    light.position.set(position[0], position[1], position[2]);
    light.target.position.copy(AIM);
    const d2 = light.position.distanceToSquared(AIM);
    light.intensity = (LOOK.gain * power) / (Math.PI * d2);
    scene.add(light, light.target);
    return light;
  });

  pivot.rotation.order = "YXZ"; // yaw, then the pitch about the turned device's own axis

  /** Another look: the lights' intensities (and places) and a new world for the reflections. */
  function applyLook(next: DeviceLook) {
    if (next === look || disposed) return;
    look = next;
    worldScene.background = new Color().setRGB(
      next.world.color[0] * next.world.strength,
      next.world.color[1] * next.world.strength,
      next.world.color[2] * next.world.strength,
    );
    const generator = new PMREMGenerator(renderer);
    const previous = envTarget;
    envTarget = generator.fromScene(worldScene);
    generator.dispose();
    scene.environment = envTarget.texture;
    previous.dispose();
    for (const { name, position, power } of next.lights) {
      const light = lights.find((l) => l.name === name);
      if (!light) continue;
      light.position.set(position[0], position[1], position[2]);
      light.intensity = (next.gain * power) / (Math.PI * light.position.distanceToSquared(AIM));
    }
    flatShown = 0;
    scene.environmentIntensity = 1;
    requestRender();
  }

  /** How far the lights stand towards the look's `flat` powers (0: its own powers). */
  let flatShown = 0;
  /** A look with `flat` powers: the lights follow the pitch (the puck slide's lying back). Others: untouched. */
  function applyFlat() {
    const flat = look.flat;
    if (!flat) return;
    const k = Math.min(1, Math.max(0, view.pitchDeg / flat.pitchDeg));
    const t = k * k * (3 - 2 * k);
    if (Math.abs(t - flatShown) < 1e-4) return;
    flatShown = t;
    for (const { name, power } of look.lights) {
      const light = lights.find((l) => l.name === name);
      if (!light) continue;
      const p = power + ((flat.power[name] ?? power) - power) * t;
      light.intensity = (look.gain * p) / (Math.PI * light.position.distanceToSquared(AIM));
    }
    scene.environmentIntensity = 1 + (flat.worldStrength / look.world.strength - 1) * t;
  }

  const camera = new PerspectiveCamera(20, 1, FRAME.distanceM - FRAME.clipM, FRAME.distanceM + FRAME.clipM);
  const elevation = (FRAME.elevationDeg * Math.PI) / 180;
  camera.position.set(0, AIM.y + Math.sin(elevation) * FRAME.distanceM, Math.cos(elevation) * FRAME.distanceM);
  camera.lookAt(AIM);
  // Compile the shader programs before the totem is shown, not in its first visible frame (that would stall the
  // hand-over fade): in parallel where the browser offers KHR_parallel_shader_compile, otherwise right here
  // (compileAsync would log a warning without it, e.g. in Safari).
  const compiled: Promise<unknown> = renderer.extensions.has("KHR_parallel_shader_compile")
    ? renderer.compileAsync(scene, camera)
    : Promise.resolve(renderer.compile(scene, camera));

  // --- screens -----------------------------------------------------------------------------------------------------
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textureLoader = new TextureLoader();
  const textures = new Map<number, Promise<Texture>>();
  const loaded = new Map<number, Texture>();

  const load = (index: number): Promise<Texture> => {
    let pending = textures.get(index);
    if (pending) return pending;
    const url = options.screens[index];
    pending = url
      ? textureLoader.loadAsync(url).then((texture) => {
          texture.colorSpace = SRGBColorSpace;
          texture.flipY = false; // glTF UVs: v runs downwards
          texture.anisotropy = anisotropy;
          texture.minFilter = LinearMipmapLinearFilter;
          texture.magFilter = LinearFilter;
          texture.generateMipmaps = true;
          if (!disposed) {
            renderer.initTexture(texture); // upload now, not in the frame that first shows it
            loaded.set(index, texture);
          } else texture.dispose();
          return texture;
        })
      : Promise.reject(new Error(`device: no screen ${index}`));
    pending.catch(() => textures.delete(index)); // a later request tries again
    textures.set(index, pending);
    return pending;
  };

  /** Cover fit of a picture on the display. */
  const coverUv = (texture: Texture, out: Vector4) => {
    const image = texture.image as { width?: number; height?: number } | undefined;
    const aspect = image?.width && image?.height ? image.width / image.height : screenAspect;
    if (aspect < screenAspect) {
      const sy = aspect / screenAspect; // picture taller than the display: cut top and bottom
      out.set(1, sy, 0, (1 - sy) / 2);
    } else {
      const sx = screenAspect / aspect; // wider: cut the sides
      out.set(sx, 1, (1 - sx) / 2, 0);
    }
  };

  // --- state -------------------------------------------------------------------------------------------------------
  let disposed = false;
  let active = true;
  let cssWidth = 0;
  let cssHeight = 0;
  let pixelRatio = 1;
  const view: Required<DeviceView> = { x: 0, top: 0, width: 0, height: 0, scale: 1, angleDeg: 0, pitchDeg: 0, lidDeg: 0 };
  let shown = -1; // the screen in mapA
  let wanted = -1;
  let fade: { start: number; duration: number } | null = null;
  /** A cross-fade set by blendScreens (mapA → mapB by mixAmount); null: none. */
  let blend: { from: number; to: number; amount: number } | null = null;
  let frame = 0;

  const uniforms = display.uniforms as {
    mapA: { value: Texture };
    mapB: { value: Texture };
    uvA: { value: Vector4 };
    uvB: { value: Vector4 };
    mixAmount: { value: number };
  };

  function apply(index: number, fadeMs: number) {
    const texture = loaded.get(index);
    if (!texture || disposed) return;
    if (fade) finishFade(); // one cross-fade at a time: the running one jumps to its end
    if (blend) {
      // From a scroll-driven blend: start from whichever picture it was closer to.
      if (uniforms.mixAmount.value >= 0.5) {
        uniforms.mapA.value = uniforms.mapB.value;
        uniforms.uvA.value.copy(uniforms.uvB.value);
        shown = blend.to;
      } else shown = blend.from;
      uniforms.mixAmount.value = 0;
      blend = null;
      if (index === shown) {
        requestRender();
        return;
      }
    }
    if (fadeMs <= 0 || shown < 0 || !active) {
      uniforms.mapA.value = texture;
      coverUv(texture, uniforms.uvA.value);
      uniforms.mixAmount.value = 0;
      shown = index;
      requestRender();
      return;
    }
    uniforms.mapB.value = texture;
    coverUv(texture, uniforms.uvB.value);
    uniforms.mixAmount.value = 0;
    fade = { start: performance.now(), duration: fadeMs };
    shown = index;
    requestRender();
  }

  function finishFade() {
    uniforms.mapA.value = uniforms.mapB.value;
    uniforms.uvA.value.copy(uniforms.uvB.value);
    uniforms.mixAmount.value = 0;
    fade = null;
  }

  function draw() {
    if (disposed || !active || cssWidth === 0 || cssHeight === 0 || view.height <= 0) return;
    if (fade) {
      const k = Math.min(1, (performance.now() - fade.start) / fade.duration);
      uniforms.mixAmount.value = smooth(k);
      if (k >= 1) finishFade();
      else requestRender();
    }
    const scale = view.scale;
    const pxPerMetre = (view.height * scale) / FRAME.boxHeightM;
    // The aim point on screen: the box scaled about its centre.
    const ax = view.x + (FRAME.aimX - 0.5) * view.width * scale;
    const ay = view.top + view.height / 2 + (FRAME.aimY - 0.5) * view.height * scale;
    pivot.rotation.y = (view.angleDeg * Math.PI) / 180;
    pivot.rotation.x = (view.pitchDeg * Math.PI) / 180;
    if (lid) lid.rotation.x = (Math.min(Math.max(view.lidDeg, 0), closeDeg) * Math.PI) / 180;
    applyFlat();
    // A lens whose optical axis always passes through the totem; it is moved on screen by shifting the projection,
    // so it looks the same wherever it stands (as in the stills, and as the character's camera does).
    camera.aspect = cssWidth / cssHeight;
    camera.fov = (2 * Math.atan(cssHeight / pxPerMetre / (2 * FRAME.distanceM)) * 180) / Math.PI;
    camera.setViewOffset(cssWidth, cssHeight, cssWidth / 2 - ax, cssHeight / 2 - ay, cssWidth, cssHeight);
    renderer.render(scene, camera);
  }

  function requestRender() {
    if (!frame && !disposed && active) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    }
  }

  function resize() {
    if (disposed) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    if (w === cssWidth && h === cssHeight && ratio === pixelRatio) return;
    cssWidth = w;
    cssHeight = h;
    pixelRatio = ratio;
    // One reallocation of the drawing buffer: setPixelRatio + setSize would resize the canvas twice, and every resize
    // is a GPU sync point (with software GL the second one alone cost ~80 ms on the way to "ready").
    renderer.setDrawingBufferSize(w, h, ratio);
    draw(); // resizing clears the drawing buffer
  }

  const onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
    options.onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const engine: DeviceEngine = {
    setView(next) {
      const same =
        Math.abs(next.x - view.x) < 0.05 &&
        Math.abs(next.top - view.top) < 0.05 &&
        Math.abs(next.width - view.width) < 0.05 &&
        Math.abs(next.height - view.height) < 0.05 &&
        Math.abs(next.scale - view.scale) < 1e-4 &&
        Math.abs(next.angleDeg - view.angleDeg) < 1e-3 &&
        Math.abs((next.pitchDeg ?? 0) - view.pitchDeg) < 1e-3 &&
        Math.abs((next.lidDeg ?? 0) - view.lidDeg) < 1e-3;
      if (same) return;
      Object.assign(view, next);
      view.pitchDeg = next.pitchDeg ?? 0;
      view.lidDeg = next.lidDeg ?? 0;
      requestRender();
    },
    showScreen(index, fadeMs) {
      if (index < 0 || index === wanted) return;
      wanted = index;
      if (loaded.has(index)) apply(index, fadeMs);
      else
        load(index).then(
          () => {
            if (wanted === index) apply(index, fadeMs);
          },
          () => {}, // the display keeps its picture
        );
    },
    blendScreens(from, to, amount) {
      if (disposed || from < 0 || to < 0) return;
      const a = loaded.get(from);
      const b = loaded.get(to);
      if (!a || !b) {
        // Not both there yet: the nearer one alone (the other one loads and the next call blends).
        const near = amount < 0.5 ? from : to;
        if (loaded.has(near)) {
          if (!blend) engine.showScreen(near, 0);
        } else load(near).catch(() => {});
        load(amount < 0.5 ? to : from).catch(() => {});
        return;
      }
      if (fade) finishFade();
      if (blend && blend.from === from && blend.to === to && Math.abs(blend.amount - amount) < 1e-4) return;
      uniforms.mapA.value = a;
      coverUv(a, uniforms.uvA.value);
      uniforms.mapB.value = b;
      coverUv(b, uniforms.uvB.value);
      uniforms.mixAmount.value = amount;
      blend = { from, to, amount };
      wanted = -1; // the next showScreen() applies whatever it is given
      shown = -1;
      requestRender();
    },
    setLook: applyLook,
    preload(indices) {
      for (const i of indices) if (i >= 0 && i < options.screens.length) load(i).catch(() => {});
    },
    ready: (index) => Promise.all([load(index), compiled]).then(() => undefined),
    setActive(next) {
      if (next === active || disposed) return;
      active = next;
      if (!next) {
        cancelAnimationFrame(frame);
        frame = 0;
        if (fade) finishFade();
        renderer.clear(); // nothing stale stays on the canvas
      } else requestRender();
    },
    resize,
    renderNow: draw,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      root.traverse((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((m) => m.dispose());
      });
      loaded.forEach((t) => t.dispose());
      loaded.clear();
      blank.dispose();
      scene.environment = null;
      envTarget.dispose();
      renderer.dispose();
      // Give the context back now, not at the next garbage collection (unless the browser already took it).
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
    debug: {
      info: () => ({
        render: renderer.info.render,
        memory: renderer.info.memory,
        pixelRatio,
        cssSize: [cssWidth, cssHeight],
        buffer: [canvas.width, canvas.height],
        view: { ...view },
        shown,
        wanted,
        fading: !!fade,
        blend,
        look: look.world.strength,
        active,
        screenAspect,
        loaded: [...loaded.keys()],
      }),
      three: { renderer, scene, camera, pivot, root, lights, display, lid },
    },
  };

  resize();
  return engine;
}
