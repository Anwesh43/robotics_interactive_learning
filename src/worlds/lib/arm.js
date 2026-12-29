// 6-DOF arm: forward kinematics and damped-least-squares inverse kinematics. Y is up, angles in degrees.
import { DEG, add, sub, scale, dot, len, cross, rotate, qAxis, qMul, clamp, solve } from './vec.js';

export const JOINTS = [
  { name: 'base', axis: [0, 1, 0], offset: [0, 0.08, 0], min: -180, max: 180 },
  { name: 'shoulder', axis: [0, 0, -1], offset: [0, 0.17, 0], min: -100, max: 100 },
  { name: 'elbow', axis: [0, 0, -1], offset: [0, 0.45, 0], min: -140, max: 140 },
  { name: 'forearm', axis: [0, 1, 0], offset: [0, 0.2, 0], min: -180, max: 180 },
  { name: 'wrist', axis: [0, 0, -1], offset: [0, 0.2, 0], min: -120, max: 120 },
  { name: 'tool', axis: [0, 1, 0], offset: [0, 0.08, 0], min: -180, max: 180 },
];
export const TOOL = [0, 0.16, 0];
export const HOME = [0, 20, 80, 0, 80, 0];
const DOWN = [0, -1, 0];

/** -> {frames: [{p, q, axis}], tip, dir (tool axis), q (tool orientation)} */
export function fk(angles) {
  let p = [0, 0, 0], q = [1, 0, 0, 0];
  const frames = JOINTS.map((j, i) => {
    p = add(p, rotate(q, j.offset));
    const axis = rotate(q, j.axis);
    q = qMul(q, qAxis(j.axis, angles[i] * DEG));
    return { p, q, axis };
  });
  return { frames, tip: add(p, rotate(q, TOOL)), dir: rotate(q, [0, 1, 0]), q };
}

function descend(angles, target, down, iterations) {
  const a = [...angles];
  const weight = down ? 0.25 : 0;
  const error = (f) => [...sub(target, f.tip), ...scale(sub(DOWN, f.dir), weight)];
  for (let it = 0; it < iterations; it++) {
    const f = fk(a);
    const e = error(f);
    if (len(e.slice(0, 3)) < 0.002 && len(e.slice(3)) < 0.01) break;
    // Geometric Jacobian: d(tip)/dθ = axis × (tip − joint), d(dir)/dθ = axis × dir
    const J = f.frames.map(({ p, axis }) => [...cross(axis, sub(f.tip, p)), ...scale(cross(axis, f.dir), weight)]);
    const A = J.map((ci, i) => J.map((cj, k) => ci.reduce((s, v, r) => s + v * cj[r], 0) + (i === k ? 0.004 : 0)));
    const step = solve(A, J.map((c) => c.reduce((s, v, r) => s + v * e[r], 0)));
    step.forEach((d, i) => { a[i] = clamp(a[i] + clamp(d / DEG, -12, 12), JOINTS[i].min, JOINTS[i].max); });
  }
  const f = fk(a);
  return { angles: a, error: len(sub(target, f.tip)), tilt: Math.acos(clamp(dot(f.dir, DOWN), -1, 1)) / DEG };
}

/** Find joint angles that put the tool tip at target, keeping the gripper pointing down when `down`. */
export function ik(target, start = HOME, { down = true, iterations = 60 } = {}) {
  let best = descend(start, target, down, iterations);
  if (best.error < 0.01 && (!down || best.tilt < 8)) return best;
  // Retry from a neutral pose already facing the target, in case `start` was stuck against a limit.
  const yaw = Math.atan2(-target[2], target[0]) / DEG;
  for (const seed of [[yaw, 30, 90, 0, 60, 0], [yaw, -10, 100, 0, 90, 0]]) {
    const next = descend(seed, target, down, iterations * 2);
    if (next.error + next.tilt / 500 < best.error + best.tilt / 500) best = next;
  }
  return best;
}
