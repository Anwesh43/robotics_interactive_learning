// Differential-drive kinematics, lidar ray casting, collision and a go-to-goal controller.
// The ground plane is (x, y); heading is radians counter-clockwise from +x.
import { clamp } from './vec.js';

export const ROVER = { radius: 0.24, base: 0.36, maxSpeed: 1 };
export const ARENA = { w: 8, h: 6 };
export const OBSTACLES = [
  { x: -1.6, y: -1.3, r: 0.45 }, { x: -0.4, y: 0.4, r: 0.55 }, { x: 1.4, y: -0.8, r: 0.5 },
  { x: 1.3, y: 1.6, r: 0.4 }, { x: -2.3, y: 1.2, r: 0.35 }, { x: 3, y: 0.2, r: 0.3 },
];
export const START = { x: -3, y: -2, th: 0 };
export const GOAL = { x: 3, y: 2, r: 0.3 };

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Exact arc integration of wheel speeds vl, vr (m/s) over dt. */
export function drive({ x, y, th }, vl, vr, dt, base = ROVER.base) {
  const v = (vl + vr) / 2, w = (vr - vl) / base;
  if (Math.abs(w) < 1e-9) return { x: x + v * Math.cos(th) * dt, y: y + v * Math.sin(th) * dt, th };
  const t2 = th + w * dt;
  return { x: x + (v / w) * (Math.sin(t2) - Math.sin(th)), y: y - (v / w) * (Math.cos(t2) - Math.cos(th)), th: wrap(t2) };
}

export const collides = ({ x, y }, obstacles = OBSTACLES, arena = ARENA, radius = ROVER.radius) =>
  Math.abs(x) > arena.w / 2 - radius || Math.abs(y) > arena.h / 2 - radius
  || obstacles.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + radius);

export function raycast(x, y, angle, obstacles = OBSTACLES, arena = ARENA, max = 5) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let best = max;
  if (dx > 1e-9) best = Math.min(best, (arena.w / 2 - x) / dx);
  if (dx < -1e-9) best = Math.min(best, (-arena.w / 2 - x) / dx);
  if (dy > 1e-9) best = Math.min(best, (arena.h / 2 - y) / dy);
  if (dy < -1e-9) best = Math.min(best, (-arena.h / 2 - y) / dy);
  for (const o of obstacles) {
    const fx = x - o.x, fy = y - o.y;
    const b = fx * dx + fy * dy;
    const disc = b * b - (fx * fx + fy * fy - o.r * o.r);
    if (disc < 0) continue;
    const t = -b - Math.sqrt(disc);
    if (t >= 0) best = Math.min(best, t);
  }
  return Math.max(best, 0);
}

/** -> [{angle (relative to heading), range}] */
export const lidar = (pose, n = 72, obstacles = OBSTACLES, arena = ARENA) => Array.from({ length: n }, (_, i) => {
  const angle = (i / n) * Math.PI * 2;
  return { angle, range: raycast(pose.x, pose.y, pose.th + angle, obstacles, arena) };
});

/**
 * Steer for the goal using only the lidar scan: take the heading closest to the goal whose corridor
 * is clear. `memory` keeps the side chosen to pass an obstacle so it does not dither.
 */
export function goToGoal(pose, goal, scan, memory = {}) {
  const gx = goal.x - pose.x, gy = goal.y - pose.y, d = Math.hypot(gx, gy);
  if (d < goal.r * 0.6) return { vl: 0, vr: 0, done: true };
  const bearing = wrap(Math.atan2(gy, gx) - pose.th);
  const hits = scan.filter((s) => s.range < 2).map((s) => [s.angle, s.range]);
  const clear = (heading) => Math.min(Infinity, ...hits.map(([a, r]) => {
    const u = r * Math.cos(a - heading), v = r * Math.sin(a - heading);
    return u > 0 && Math.abs(v) < ROVER.radius + 0.1 ? u : Infinity;
  }));
  const need = Math.min(0.75, d);
  const side = memory.side || 1;
  let heading = bearing, offset = 0;
  for (let i = 0; i <= 18; i++) {
    const step = (i * Math.PI) / 18;
    const pick = [side, -side].find((s) => clear(bearing + s * step) >= need);
    if (pick) { offset = pick * step; heading = bearing + offset; break; }
  }
  if (Math.abs(offset) > 0.1) memory.side = Math.sign(offset);
  const err = wrap(heading);
  const v = Math.abs(err) < 0.8 ? 0.6 * Math.cos(err) * clamp(d, 0.3, 1) : 0;
  const w = clamp(4 * err, -3, 3);
  return { vl: v - (w * ROVER.base) / 2, vr: v + (w * ROVER.base) / 2, done: false };
}
