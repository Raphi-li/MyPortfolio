// The 3D totem: plain three.js, no React. Reached only through the dynamic import() in DeviceStage.tsx (runtime.ts),
// so three.js, the GLB loader and the meshopt decoder stay out of the project page's first paint.
//
// Renders on demand: one frame per placement change, a short run of frames while the display cross-fades, nothing in
// between – no idle loop. One WebGL context; the 3D character is not on project pages.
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
import type { Material, Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import modelUrl from "../../../assets/devices/DigitalSignage.glb?url";
import { TOTEM_FRAME } from "./layout";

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
}

export interface DeviceEngine {
  /** Place the totem; draws a frame when anything changed. */
  setView(view: DeviceView): void;
  /** Show a screen. `fadeMs` 0 = at once (also when the totem is not drawn at the moment). */
  showScreen(index: number, fadeMs: number): void;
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

// --- look: after media/blender/render_totem.py (TOTEM_LIGHT = "0.46,180,48,110") ---------------------------------------
// Blender (Z up, camera on −Y) → three (Y up, camera on +Z): (x, y, z) → (x, z, −y). Area lights aimed at the aim
// point; as directional lights their intensity is the irradiance they give there, P / (π d²).
const AIM = new Vector3(0, TOTEM_FRAME.aimHeightM, 0);
const LIGHTS = [
  { name: "key", position: [-2.6, 3.4, 3.2], power: 180 }, // upper left, in front (the side of the text)
  { name: "fill", position: [3.0, 1.2, 2.4], power: 48 }, // right, low
  { name: "rim", position: [1.2, 3.0, -3.0], power: 110 }, // behind, top
] as const;
/** Uniform grey world: colour × strength (linear). */
const WORLD = { color: [0.78, 0.79, 0.82], strength: 0.46 } as const;
/**
 * Overall correction of the light intensities (1 = the physical conversion above). 0.85 matched the desktop still
 * best (mean difference 3/255 over the totem box; the stills' ray-traced shadow of the frame on the base top is not
 * reproduced, so that surface stays a little brighter here).
 */
const LIGHT_GAIN = 0.85;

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
    gltf = await loader.loadAsync(modelUrl);
  } catch (error) {
    return giveUp("model-load-failed", error);
  }
  if (options.signal?.aborted) return giveUp("aborted");

  const root = gltf.scene;
  const screenMesh = root.getObjectByName("Screen") as Mesh | undefined;
  if (!screenMesh?.isMesh) return giveUp("model-invalid");

  // The display's aspect (width / height), for the cover fit of the pictures.
  const screenBox = new Box3().setFromObject(screenMesh);
  const screenSize = screenBox.getSize(new Vector3());
  const screenAspect = screenSize.x / screenSize.y;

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
  const pivot = new Group(); // carries the turn; the totem's origin is the centre of its base
  pivot.add(root);
  scene.add(pivot);

  // The world: a uniform grey, as the render's world shader – soft fill and the reflections on the glass and plastic.
  const pmrem = new PMREMGenerator(renderer);
  const worldScene = new Scene();
  worldScene.background = new Color().setRGB(
    WORLD.color[0] * WORLD.strength,
    WORLD.color[1] * WORLD.strength,
    WORLD.color[2] * WORLD.strength,
  );
  const envTarget = pmrem.fromScene(worldScene);
  pmrem.dispose();
  scene.environment = envTarget.texture;

  // Lights fixed to the camera (the camera never turns, only the totem does).
  const lights = LIGHTS.map(({ name, position, power }) => {
    const light = new DirectionalLight(0xffffff, 0);
    light.name = name;
    light.position.set(position[0], position[1], position[2]);
    light.target.position.copy(AIM);
    const d2 = light.position.distanceToSquared(AIM);
    light.intensity = (LIGHT_GAIN * power) / (Math.PI * d2);
    scene.add(light, light.target);
    return light;
  });

  const camera = new PerspectiveCamera(20, 1, TOTEM_FRAME.distanceM - 1.5, TOTEM_FRAME.distanceM + 1.5);
  const elevation = (TOTEM_FRAME.elevationDeg * Math.PI) / 180;
  camera.position.set(
    0,
    AIM.y + Math.sin(elevation) * TOTEM_FRAME.distanceM,
    Math.cos(elevation) * TOTEM_FRAME.distanceM,
  );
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
  const view: DeviceView = { x: 0, top: 0, width: 0, height: 0, scale: 1, angleDeg: 0 };
  let shown = -1; // the screen in mapA
  let wanted = -1;
  let fade: { start: number; duration: number } | null = null;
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
    const pxPerMetre = (view.height * scale) / TOTEM_FRAME.boxHeightM;
    // The aim point on screen: the box scaled about its centre.
    const ax = view.x + (TOTEM_FRAME.aimX - 0.5) * view.width * scale;
    const ay = view.top + view.height / 2 + (TOTEM_FRAME.aimY - 0.5) * view.height * scale;
    pivot.rotation.y = (view.angleDeg * Math.PI) / 180;
    // A lens whose optical axis always passes through the totem; it is moved on screen by shifting the projection,
    // so it looks the same wherever it stands (as in the stills, and as the character's camera does).
    camera.aspect = cssWidth / cssHeight;
    camera.fov = (2 * Math.atan(cssHeight / pxPerMetre / (2 * TOTEM_FRAME.distanceM)) * 180) / Math.PI;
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
        Math.abs(next.angleDeg - view.angleDeg) < 1e-3;
      if (same) return;
      Object.assign(view, next);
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
        active,
        screenAspect,
        loaded: [...loaded.keys()],
      }),
      three: { renderer, scene, camera, pivot, root, lights, display },
    },
  };

  resize();
  return engine;
}
