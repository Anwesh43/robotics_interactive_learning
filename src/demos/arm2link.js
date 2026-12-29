import { demo, line, dot } from './lib/canvas.js';

const deg = Math.PI / 180;

export default function mount(el) {
  const L1 = 140, L2 = 100;
  let target = null;
  const d = demo(el, { label: 'Two-link planar arm. Set the joint angles with the sliders or drag the tip.', draw });
  const t1 = d.slider('theta1', -180, 180, 1, 40, () => { target = null; }, (v) => `${v}°`);
  const t2 = d.slider('theta2', -180, 180, 1, 60, () => { target = null; }, (v) => `${v}°`);
  d.hint('Drag in the picture to solve inverse kinematics for a target.');
  const base = [d.W / 2, d.H * 0.65];

  function solve([px, py]) {
    const x = px - base[0], y = base[1] - py;
    target = [px, py];
    const c2 = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
    // Out of reach: point as close as possible
    const b = (t2.value < 0 ? -1 : 1) * Math.acos(Math.max(-1, Math.min(1, c2)));
    const a = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
    t1.set(Math.round(Math.atan2(Math.sin(a), Math.cos(a)) / deg));
    t2.set(Math.round(b / deg));
    d.redraw();
  }
  d.canvas.style.touchAction = 'none';
  d.canvas.addEventListener('pointerdown', (e) => { d.canvas.setPointerCapture(e.pointerId); solve(d.point(e)); });
  d.canvas.addEventListener('pointermove', (e) => { if (d.canvas.hasPointerCapture(e.pointerId)) solve(d.point(e)); });

  function draw(ctx, H, colour) {
    const a = t1.value * deg, b = a + t2.value * deg;
    const elbow = [base[0] + L1 * Math.cos(a), base[1] - L1 * Math.sin(a)];
    const tip = [elbow[0] + L2 * Math.cos(b), elbow[1] - L2 * Math.sin(b)];
    for (const r of [L1 + L2, L1 - L2]) {
      ctx.strokeStyle = colour('line');
      ctx.beginPath(); ctx.arc(...base, r, 0, 2 * Math.PI); ctx.stroke();
    }
    line(ctx, [base, elbow], colour('ink'), 10);
    line(ctx, [elbow, tip], colour('algorithms'), 8);
    dot(ctx, ...base, 9, colour('ink'));
    dot(ctx, ...elbow, 7, colour('ink'));
    dot(ctx, ...tip, 7, colour('algorithms'));
    if (target) { ctx.strokeStyle = colour('vision'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(...target, 11, 0, 2 * Math.PI); ctx.stroke(); }
    ctx.fillStyle = colour('ink');
    ctx.fillText(`tip x = ${((tip[0] - base[0]) / 100).toFixed(2)} m, y = ${((base[1] - tip[1]) / 100).toFixed(2)} m  (links 1.4 m, 1.0 m)`, 10, 20);
  }
  return d.cleanup;
}
