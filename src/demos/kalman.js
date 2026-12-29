import { demo, line, dot, random } from './lib/canvas.js';

export default function mount(el) {
  const d = demo(el, { label: 'Kalman filter tracking a moving object from noisy position readings', draw });
  const noise = d.slider('Sensor noise', 0.05, 1, 0.05, 0.4, null, (v) => `${v.toFixed(2)} m`);
  const accel = d.slider('Model accel.', -3, 1, 0.25, -1, null, (v) => (10 ** v).toPrecision(2));
  let shown = 0;
  d.button('Replay', () => { shown = 0; });
  d.hint('Line: true position. Dots: measurements. Thick line: estimate. "Model accel." is accel_var.');

  const N = 120, dt = 0.1;
  const truth = (k) => 2 + 0.35 * k * dt + 0.8 * Math.sin(0.6 * k * dt);

  function draw(ctx, H, colour) {
    const rand = random(7);
    const q = 10 ** accel.value, r = noise.value ** 2;
    const sx = (k) => 10 + (k / (N - 1)) * 580, sy = (p) => H - 15 - (p / 8) * (H - 30);
    for (let p = 0; p <= 8; p += 2) { line(ctx, [[10, sy(p)], [590, sy(p)]], colour('line')); ctx.fillStyle = colour('ink'); ctx.fillText(`${p} m`, 12, sy(p) - 3); }
    let x = 0, v = 0, P00 = 1000, P01 = 0, P11 = 1000;
    const est = [], real = [];
    for (let k = 0; k < Math.min(N, Math.floor(shown)); k++) {
      const z = truth(k) + noise.value * rand.normal();
      x += v * dt;
      P00 += 2 * dt * P01 + dt * dt * P11 + (q * dt ** 4) / 4;
      P01 += dt * P11 + (q * dt ** 3) / 2;
      P11 += q * dt * dt;
      const k0 = P00 / (P00 + r), k1 = P01 / (P00 + r), y = z - x;
      x += k0 * y; v += k1 * y;
      P11 -= k1 * P01; P01 -= k0 * P01; P00 -= k0 * P00;
      est.push([sx(k), sy(x)]);
      real.push([sx(k), sy(truth(k))]);
      dot(ctx, sx(k), sy(z), 2.5, colour('vision'));
    }
    line(ctx, real, colour('ink'), 1);
    line(ctx, est, colour('algorithms'), 3);
    ctx.fillStyle = colour('ink');
    ctx.fillText(`estimated velocity ${v.toFixed(2)} m/s`, 440, H - 20);
  }

  d.animate((t) => { shown = Math.min(N, shown + t * 40); });
  return d.cleanup;
}
