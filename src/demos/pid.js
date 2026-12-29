import { demo, line } from './lib/canvas.js';

export default function mount(el) {
  const d = demo(el, { label: 'Step response of a motor under PID control', draw });
  const kp = d.slider('Kp', 0, 20, 0.5, 6);
  const ki = d.slider('Ki', 0, 20, 0.5, 4);
  const kd = d.slider('Kd', 0, 5, 0.1, 0.5);
  d.hint('Target position 1 (dashed). Plant: mass with friction and a constant load; actuator limited to ±10.');

  function simulate() {
    const dt = 0.005, out = [];
    let x = 0, v = 0, integral = 0, prev = 1;
    for (let t = 0; t <= 6; t += dt) {
      const e = 1 - x;
      const D = (e - prev) / dt;
      prev = e;
      let u = kp.value * e + ki.value * (integral + e * dt) + kd.value * D;
      if (!(Math.abs(u) > 10 && u * e > 0)) integral += e * dt;
      u = Math.max(-10, Math.min(10, kp.value * e + ki.value * integral + kd.value * D));
      v += (u - 2 * v - 1.5) * dt;
      x += v * dt;
      out.push([t, x]);
    }
    return out;
  }

  function draw(ctx, H, colour) {
    const sx = (t) => 30 + (t / 6) * 560;
    const sy = (x) => H - 30 - (x / 2) * (H - 50);
    for (const x of [0, 0.5, 1, 1.5, 2]) {
      line(ctx, [[30, sy(x)], [590, sy(x)]], colour('line'));
      ctx.fillStyle = colour('ink'); ctx.fillText(String(x), 6, sy(x) + 4);
    }
    for (let t = 0; t <= 6; t++) ctx.fillText(`${t} s`, sx(t) - 8, H - 10);
    ctx.setLineDash([6, 4]); line(ctx, [[30, sy(1)], [590, sy(1)]], colour('ink')); ctx.setLineDash([]);
    ctx.save(); ctx.beginPath(); ctx.rect(30, 0, 560, H - 28); ctx.clip();
    line(ctx, simulate().map(([t, x]) => [sx(t), sy(x)]), colour('algorithms'), 3);
    ctx.restore();
  }
  return d.cleanup;
}
