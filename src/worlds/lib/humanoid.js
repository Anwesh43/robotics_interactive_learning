// Kinematic humanoid: FK, foot-on-ground placement, centre of mass and support polygon.
// Y is up, the robot faces +Z and its left side is +X. Angles in degrees.
import { DEG, add, sub, scale, rotate, qAxis, qMul, qInv, lerp } from './vec.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/** Links in parent-first order. joints: [name, axis, sign] applied in order. */
export const LINKS = [
  { name: 'pelvis', mass: 8, com: [0, 0.03, 0] },
  { name: 'torso', parent: 'pelvis', offset: [0, 0.1, 0], joints: [['waist', X, 1]], mass: 16, com: [0, 0.22, 0] },
  { name: 'head', parent: 'torso', offset: [0, 0.45, 0], joints: [['neck', Y, 1]], mass: 4, com: [0, 0.11, 0] },
];
for (const [s, side] of [['l', 1], ['r', -1]]) {
  LINKS.push(
    { name: `${s}_upperarm`, parent: 'torso', offset: [0.24 * side, 0.37, 0], joints: [[`${s}_shoulder_roll`, Z, side], [`${s}_shoulder_pitch`, X, -1]], mass: 2, com: [0, -0.13, 0] },
    { name: `${s}_forearm`, parent: `${s}_upperarm`, offset: [0, -0.28, 0], joints: [[`${s}_elbow`, X, -1]], mass: 1.5, com: [0, -0.13, 0] },
    { name: `${s}_thigh`, parent: 'pelvis', offset: [0.11 * side, -0.04, 0], joints: [[`${s}_hip_roll`, Z, side], [`${s}_hip_pitch`, X, -1]], mass: 6, com: [0, -0.2, 0] },
    { name: `${s}_shin`, parent: `${s}_thigh`, offset: [0, -0.4, 0], joints: [[`${s}_knee`, X, 1]], mass: 4, com: [0, -0.2, 0] },
    { name: `${s}_foot`, parent: `${s}_shin`, offset: [0, -0.4, 0], joints: [[`${s}_ankle_pitch`, X, -1], [`${s}_ankle_roll`, Z, side]], mass: 1, com: [0, -0.05, 0.04] },
  );
}
export const SOLE = [[-0.07, -0.07, -0.08], [0.07, -0.07, -0.08], [0.07, -0.07, 0.16], [-0.07, -0.07, 0.16]];

const LIMITS = { waist: [-30, 60], neck: [-90, 90], shoulder_roll: [0, 170], shoulder_pitch: [-60, 180], elbow: [0, 140], hip_roll: [-25, 45], hip_pitch: [-30, 110], knee: [0, 140], ankle_pitch: [-45, 70], ankle_roll: [-25, 25] };
export const JOINTS = Object.fromEntries(LINKS.flatMap((l) => l.joints ?? []).map(([n]) => [n, LIMITS[n.replace(/^[lr]_/, '')]]));

export const zeroPose = () => Object.fromEntries(Object.keys(JOINTS).map((n) => [n, 0]));
const pose = (values) => ({ ...zeroPose(), l_shoulder_roll: 8, r_shoulder_roll: 8, l_elbow: 10, r_elbow: 10, ...values });
const legs = (v) => Object.fromEntries(Object.entries(v).flatMap(([k, x]) => [[`l_${k}`, x], [`r_${k}`, x]]));

export const PRESETS = {
  stand: pose({}),
  wave: pose({ r_shoulder_roll: 150, r_elbow: 40, neck: -15 }),
  squat: pose({ ...legs({ hip_pitch: 80, knee: 110, ankle_pitch: 50, shoulder_pitch: 80 }), waist: 10 }),
  balance: pose({ l_ankle_roll: 8, r_hip_pitch: 25, r_knee: 70, r_ankle_pitch: 45, l_shoulder_roll: 40, r_shoulder_roll: 20 }),
};
export const waving = (t) => ({ ...PRESETS.wave, r_elbow: 45 + 35 * Math.sin(t * 7) });
export function gait(t) {
  const out = pose({});
  for (const [s, phase] of [['l', 0], ['r', Math.PI]]) {
    const a = t * 4 + phase;
    out[`${s}_hip_pitch`] = 6 + 18 * Math.sin(a);
    out[`${s}_knee`] = 8 + 45 * Math.max(0, Math.cos(a));
    out[`${s}_ankle_pitch`] = out[`${s}_knee`] - out[`${s}_hip_pitch`];
    out[`${s}_ankle_roll`] = -6 * Math.cos(a);
    out[`${s}_shoulder_pitch`] = -18 * Math.sin(a);
  }
  return out;
}
export const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

/** Link transforms {name: {p, q}} in the pelvis frame. */
export function fk(angles) {
  const out = {};
  for (const l of LINKS) {
    const parent = out[l.parent] ?? { p: [0, 0, 0], q: [1, 0, 0, 0] };
    let q = parent.q;
    for (const [name, axis, sign] of l.joints ?? []) q = qMul(q, qAxis(axis, sign * angles[name] * DEG));
    out[l.name] = { p: add(parent.p, rotate(parent.q, l.offset ?? [0, 0, 0])), q };
  }
  return out;
}

const point = (t, local) => add(t.p, rotate(t.q, local));

/** World transform that lays the support foot flat at `anchor` {foot, x, z}. */
function place(local, anchor) {
  const foot = local[`${anchor.foot}_foot`];
  const q = qInv(foot.q);
  const p = sub([anchor.x, 0.07, anchor.z], rotate(q, foot.p));
  return Object.fromEntries(Object.entries(local).map(([n, t]) => [n, { p: add(p, rotate(q, t.p)), q: qMul(q, t.q) }]));
}

export const startAnchor = () => ({ foot: 'l', x: 0.11, z: 0 });

/** Place the robot with its feet on the ground. -> {links, anchor}; pass the anchor back next time. */
export function ground(angles, anchor = startAnchor()) {
  const local = fk(angles);
  let links = place(local, anchor);
  const other = anchor.foot === 'l' ? 'r' : 'l';
  const foot = links[`${other}_foot`];
  const corners = SOLE.map((c) => point(foot, c));
  if (Math.min(...corners.map((c) => c[1])) < -0.002) {
    anchor = { foot: other, x: foot.p[0], z: foot.p[2] };
    links = place(local, anchor);
  }
  return { links, anchor };
}

export function centreOfMass(links) {
  let sum = [0, 0, 0], total = 0;
  for (const l of LINKS) {
    sum = add(sum, scale(point(links[l.name], l.com), l.mass));
    total += l.mass;
  }
  return scale(sum, 1 / total);
}

/** Andrew's monotone chain. Points are [x, z]. */
export function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}

/** True when [x, z] lies inside the counter-clockwise convex polygon. */
export const inside = (p, poly) => poly.length > 2 && poly.every((a, i) => {
  const b = poly[(i + 1) % poly.length];
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
});

/** -> {com, polygon, stable, feet: {l, r} height of each foot's lowest corner} */
export function balance(links) {
  const contacts = [], feet = {};
  for (const s of ['l', 'r']) {
    const corners = SOLE.map((c) => point(links[`${s}_foot`], c));
    feet[s] = Math.min(...corners.map((c) => c[1]));
    contacts.push(...corners.filter((c) => c[1] < 0.015).map((c) => [c[0], c[2]]));
  }
  const com = centreOfMass(links);
  const polygon = convexHull(contacts);
  return { com, polygon, feet, stable: inside([com[0], com[2]], polygon) };
}
