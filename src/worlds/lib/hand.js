// Five-finger hand kinematics and ball contact. Palm faces +Z, fingers point +Y, palm origin at the wrist.
import { DEG, add, scale, dot, sub, norm, lerp, clamp, segmentDistance } from './vec.js';

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];
export const BALL = { centre: [0, 0.45, 0.175], radius: 0.12 };
export const FINGER_RADIUS = 0.035;

const open = { thumb: 0, index: 0, middle: 0, ring: 0, little: 0, spread: 0.5, opposition: 0 };
export const PRESETS = {
  open,
  fist: { ...open, thumb: 0.75, index: 1, middle: 1, ring: 1, little: 1, spread: 0, opposition: 0.85 },
  point: { ...open, thumb: 0.7, index: 0, middle: 1, ring: 1, little: 1, spread: 0, opposition: 0.9 },
  pinch: { ...open, thumb: 0.45, index: 0.55, middle: 0.1, ring: 0.1, little: 0.1, opposition: 0.8 },
  peace: { ...open, thumb: 0.8, index: 0, middle: 0, ring: 1, little: 1, spread: 1, opposition: 0.9 },
};
/** Poses for counting 1..5. */
export const COUNT = [1, 2, 3, 4, 5].map((n) => ({
  ...open, spread: 0.6,
  ...Object.fromEntries(['index', 'middle', 'ring', 'little'].map((f, i) => [f, i < n ? 0 : 1])),
  thumb: n === 5 ? 0 : 0.8, opposition: n === 5 ? 0 : 0.9,
}));

/** Joint positions (base .. tip) of one finger for a pose. */
export function fingerPoints(name, pose) {
  let base, d, b, lengths, bends;
  if (name === 'thumb') {
    const o = pose.opposition;
    const mix = (u, v) => u.map((x, i) => lerp(x, v[i], o));
    base = [-0.17, 0.1, 0.02];
    d = norm(mix([-0.75, 0.66, 0], [0.28, 0.6, 0.75]));
    const bend = mix([0.3, 0.3, 0.9], [0.75, 0.55, -0.35]);
    b = norm(sub(bend, scale(d, dot(bend, d))));
    lengths = [0.17, 0.12, 0.09];
    bends = [35, 55, 60];
  } else {
    const i = FINGERS.indexOf(name) - 1;
    const fan = (i - 1.5) * pose.spread * 12 * DEG;
    base = [-0.135 + 0.09 * i, 0.36 - (i === 3 ? 0.03 : 0), 0];
    d = [Math.sin(fan), Math.cos(fan), 0];
    b = [0, 0, 1];
    const k = [1, 1.07, 1, 0.82][i];
    lengths = [0.16 * k, 0.12 * k, 0.09 * k];
    bends = [80, 95, 75];
  }
  const points = [base];
  let angle = 0;
  lengths.forEach((length, i) => {
    angle += bends[i] * pose[name] * DEG;
    points.push(add(points[i], add(scale(d, length * Math.cos(angle)), scale(b, length * Math.sin(angle)))));
  });
  return points;
}

/** Smallest gap between a finger's surface and the ball (negative = overlapping). */
export function gap(name, pose, ball = BALL) {
  const p = fingerPoints(name, pose);
  return Math.min(...p.slice(1).map((end, i) => segmentDistance(ball.centre, p[i], end))) - ball.radius - FINGER_RADIUS;
}

/**
 * Move `current` toward `target` by at most `step`. A curling finger stops where it meets the ball.
 * -> {pose, contacts: names of fingers touching the ball}
 */
export function advance(current, target, step, ball = null) {
  const pose = { ...current };
  const toward = (key) => clamp(target[key], current[key] - step, current[key] + step);
  for (const key of ['spread', 'opposition']) {
    const next = toward(key);
    const trial = { ...pose, [key]: next };
    const names = key === 'spread' ? FINGERS.slice(1) : ['thumb'];
    if (!ball || names.every((f) => gap(f, trial, ball) >= Math.min(0, gap(f, pose, ball)))) pose[key] = next;
  }
  for (const name of FINGERS) {
    const next = toward(name);
    if (!ball || next <= pose[name]) { pose[name] = next; continue; }
    let lo = pose[name], hi = next;
    if (gap(name, { ...pose, [name]: hi }, ball) >= 0) lo = hi;
    else for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (gap(name, { ...pose, [name]: mid }, ball) >= 0) lo = mid; else hi = mid;
    }
    pose[name] = lo;
  }
  const contacts = ball ? FINGERS.filter((f) => gap(f, pose, ball) < 0.006) : [];
  return { pose, contacts };
}

/** A grasp holds when the thumb opposes at least two other fingers. */
export const isHeld = (contacts) => contacts.includes('thumb') && contacts.length >= 3;
