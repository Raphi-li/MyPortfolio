// Procedural pointing gesture. The model has no Point clip, so one is generated once after loading: a target pose
// for the right arm, the hand and the head is solved on the skeleton, and a one-shot clip is keyed from the Idle
// first-frame pose to that pose and back. The clip has exactly the tracks of the Wave clip (the same 17 joints and the
// morph weights) and starts and ends on the same pose, so the engine layers it the same way as Wave.
import { AnimationClip, NumberKeyframeTrack, Quaternion, QuaternionKeyframeTrack, Vector3 } from "three";
import type { Object3D, SkinnedMesh } from "three";

/** Off = the engine has no point(): set to false if the gesture does not hold up on screen. */
export const POINT_ENABLED = true;

/**
 * Directions are in the character's own space, in degrees: `az` 0 = straight out to its right side, +90 = straight
 * forward; `el` 0 = horizontal, + = up.
 */
export interface PointParams {
  upperArm: { az: number; el: number; twist: number };
  forearm: { az: number; el: number; twist: number };
  /** Where the hand and the index finger point. */
  hand: { az: number; el: number; twist: number };
  clavicleLift: number;
  /** Curl of the first / second joint of middle, ring and little finger. */
  curl: [number, number];
  /** Thumb laid against the fist: first joint about the pointing direction, second joint about the knuckle line. */
  thumb: [number, number];
  spineYaw: number;
  neckYaw: number;
  headYaw: number;
  headTilt: number;
  /** Head tipped back to look up at a high target. */
  headPitch: number;
  smile: number;
  brows: number;
  /** Seconds: raise, hold, lower. */
  timing: { raise: number; hold: number; lower: number };
}

export const POINT_DEFAULTS: PointParams = {
  upperArm: { az: 5, el: -12, twist: 0 },
  forearm: { az: 22, el: 6, twist: 0 },
  hand: { az: 15, el: 4, twist: 0 },
  clavicleLift: 6,
  curl: [75, 90],
  thumb: [-30, 35],
  spineYaw: 4,
  neckYaw: 6,
  headYaw: 10,
  headTilt: 3,
  headPitch: 0,
  smile: 0.55,
  brows: 0.3,
  timing: { raise: 0.4, hold: 1.2, lower: 0.5 },
};

/**
 * Pose for a target seen `elevation` degrees above the horizontal on screen (-10 ... 80), to the character's right.
 * Low targets: the whole arm stretched out along the line. High targets: the upper arm stays out to the side (it
 * cannot go up past the large head) and the forearm, hand and index finger point along the line.
 */
export function pointParamsFor(elevation: number): Partial<PointParams> {
  const el = Math.min(80, Math.max(-10, elevation));
  const up = Math.min(1, Math.max(0, (el - 10) / 50)); // 0 = level pose, 1 = raised pose
  // A target almost straight above: the forearm leans outwards, towards it, instead of standing upright next to
  // the head (the elbow is further out than the shoulder the angle was measured from).
  const lean = 17 * Math.min(1, Math.max(0, (el - 45) / 20));
  const forearmEl = el - lean;
  const cos = Math.cos((el * Math.PI) / 180);
  const sin = Math.sin((el * Math.PI) / 180);
  return {
    upperArm: { az: 5 + 10 * up, el: Math.min(el - 10, 22), twist: 0 },
    forearm: { az: 22 - 8 * up, el: forearmEl + 2 * (1 - up), twist: 0 },
    hand: { az: 15 - 5 * up, el: forearmEl, twist: 0 },
    clavicleLift: 6 + 8 * up,
    spineYaw: 4 * cos,
    neckYaw: 6 * cos + 2 * sin,
    headYaw: 10 * cos + 4 * sin,
    headTilt: 3,
    headPitch: 12 * Math.max(0, sin),
  };
}

const FPS = 30;
const rad = (deg: number) => (deg * Math.PI) / 180;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

/** Character space: its right is -X, forward +Z, up +Y. */
const direction = (az: number, el: number) =>
  new Vector3(-Math.cos(rad(el)) * Math.cos(rad(az)), Math.sin(rad(el)), Math.cos(rad(el)) * Math.sin(rad(az)));

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

export function buildPointClip(
  root: Object3D,
  idle: AnimationClip,
  headMesh: SkinnedMesh,
  joints: ReadonlySet<string>,
  overrides: Partial<PointParams> = {},
): AnimationClip {
  const p: PointParams = { ...POINT_DEFAULTS, ...overrides };
  const node = (name: string) => {
    const o = root.getObjectByName(name);
    if (!o) throw new Error(`character: joint ${name} missing`);
    return o;
  };

  // --- put the skeleton into the Idle first-frame pose (the pose every gesture starts and ends on) ----------------
  const saved = new Map<Object3D, { q: Quaternion; p: Vector3 }>();
  const idlePose = new Map<string, Quaternion>();
  for (const track of idle.tracks) {
    const [name, property] = track.name.split(".");
    if (property !== "quaternion" && property !== "position") continue;
    const o = node(name);
    if (!saved.has(o)) saved.set(o, { q: o.quaternion.clone(), p: o.position.clone() });
    if (property === "quaternion") {
      o.quaternion.fromArray(track.values, 0);
      idlePose.set(name, o.quaternion.clone());
    } else {
      o.position.fromArray(track.values, 0);
    }
  }
  root.updateWorldMatrix(true, true);

  // --- solve the target pose, parents first -----------------------------------------------------------------------
  const worldQ = (o: Object3D) => o.getWorldQuaternion(new Quaternion());
  const worldP = (o: Object3D) => o.getWorldPosition(new Vector3());
  const setWorldQ = (o: Object3D, q: Quaternion) => {
    o.quaternion.copy(worldQ(o.parent!).invert().multiply(q));
    o.updateWorldMatrix(false, true);
  };
  /** Rotate a joint about an axis given in character space. */
  const turn = (o: Object3D, axis: Vector3, degrees: number) => {
    if (degrees) setWorldQ(o, new Quaternion().setFromAxisAngle(axis, rad(degrees)).multiply(worldQ(o)));
  };
  /** Direction a bone points in: towards its first child joint, or its own +Y for a leaf (Blender bone axis). */
  const boneDir = (o: Object3D) => {
    const child = o.children.find((c) => (c as { isBone?: boolean }).isBone);
    return child ? worldP(child).sub(worldP(o)).normalize() : Y.clone().applyQuaternion(worldQ(o)).normalize();
  };
  /** Swing a bone (shortest arc, no added twist) so that it points along `dir`, then twist it about itself. */
  const aim = (o: Object3D, dir: Vector3, twist = 0) => {
    setWorldQ(o, new Quaternion().setFromUnitVectors(boneDir(o), dir).multiply(worldQ(o)));
    turn(o, dir, twist);
  };

  turn(node("spine_02"), Y, -p.spineYaw); // towards the character's right
  turn(node("neck"), Y, -p.neckYaw);
  turn(node("head"), Y, -p.headYaw);
  turn(node("head"), Z, -p.headTilt);
  turn(node("head"), X, -p.headPitch); // about the axis through the ears: a negative turn tips the face up
  turn(node("clavicle_R"), Z, -p.clavicleLift);

  aim(node("upper_arm_R"), direction(p.upperArm.az, p.upperArm.el), p.upperArm.twist);
  aim(node("forearm_R"), direction(p.forearm.az, p.forearm.el), p.forearm.twist);
  const pointing = direction(p.hand.az, p.hand.el);
  aim(node("hand_R"), pointing, p.hand.twist);
  aim(node("index_01_R"), pointing);
  aim(node("index_02_R"), pointing);

  // Curl axis: across the knuckles, index towards little finger; a negative turn about it closes the fingers
  // towards the palm on this rig (checked on screen, a positive one bends them over the back of the hand).
  const across = worldP(node("pinky_01_R")).sub(worldP(node("index_01_R"))).normalize();
  for (const finger of ["middle", "ring", "pinky"]) {
    turn(node(`${finger}_01_R`), across, -p.curl[0]);
    turn(node(`${finger}_02_R`), across, -p.curl[1]);
  }
  turn(node("thumb_01_R"), pointing, p.thumb[0]);
  turn(node("thumb_02_R"), across, p.thumb[1]);

  const target = new Map<string, Quaternion>();
  for (const name of joints) target.set(name, node(name).quaternion.clone());

  // --- back to where the skeleton was -----------------------------------------------------------------------------
  for (const [o, s] of saved) {
    o.quaternion.copy(s.q);
    o.position.copy(s.p);
  }
  root.updateWorldMatrix(true, true);

  // --- key the clip -------------------------------------------------------------------------------------------------
  const { raise, hold, lower } = p.timing;
  const duration = raise + hold + lower;
  const frames = Math.round(duration * FPS);
  const times = Array.from({ length: frames + 1 }, (_, i) => i / FPS);
  /** 0 -> 1 over the raise (optionally a little early or late), 1 during the hold, 1 -> 0 over the lowering. */
  const envelope = (t: number, lead = 0, span = 1) =>
    t <= raise + hold
      ? easeInOut(clamp01((t - lead * raise) / (raise * span)))
      : 1 - easeInOut(clamp01((t - raise - hold) / lower));
  const weightOf = (name: string, t: number) => {
    if (name === "neck" || name === "head" || name === "spine_02") return envelope(t, 0, 0.8); // the look leads
    if (/^(thumb|index|middle|ring|pinky)_/.test(name)) return envelope(t, 0.15, 0.7); // hand shaped before arrival
    return envelope(t, 0.1, 0.9);
  };

  const tracks = [];
  const q = new Quaternion();
  for (const name of joints) {
    const from = idlePose.get(name);
    const to = target.get(name);
    if (!from || !to) continue;
    const values: number[] = [];
    for (const t of times) {
      q.copy(from).slerp(to, weightOf(name, t));
      values.push(q.x, q.y, q.z, q.w);
    }
    tracks.push(new QuaternionKeyframeTrack(`${name}.quaternion`, times, values));
  }

  // The face is owned by the gesture while it plays (the Idle face track is in the faded-out upper half), so the
  // smile is keyed here instead of being set by hand; all weights are 0 on the first and the last key.
  const dict = headMesh.morphTargetDictionary ?? {};
  const count = headMesh.morphTargetInfluences?.length ?? 0;
  const face: number[] = [];
  for (const t of times) {
    const w = envelope(t, 0, 0.8);
    const row = new Array<number>(count).fill(0);
    for (const [name, value] of [
      ["mouthSmileLeft", p.smile],
      ["mouthSmileRight", p.smile],
      ["browOuterUpLeft", p.brows],
      ["browOuterUpRight", p.brows],
      ["browInnerUp", p.brows * 0.6],
    ] as const) {
      if (name in dict) row[dict[name]] = value * w;
    }
    face.push(...row);
  }
  if (count) tracks.push(new NumberKeyframeTrack(`${headMesh.name}.morphTargetInfluences`, times, face));

  return new AnimationClip("Point", duration, tracks);
}
