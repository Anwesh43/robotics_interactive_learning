import { demo, line, random } from './lib/canvas.js';

export default function mount(el) {
  const d = demo(el, { label: 'A noisy square wave before and after an RC low-pass filter', draw });
  const r = d.slider('R', 1, 100, 1, 10, null, (v) => `${v} kΩ`);
  const c = d.slider('C', 0.1, 10, 0.1, 1, null, (v) => `${v.toFixed(1)} µF`);
  const noise = d.slider('Noise', 0, 1, 0.05, 0.3, null, (v) => `${v.toFixed(2)} V`);

  function draw(ctx, H, colour) {
    const dt = 0.001, tau = r.value * 1e3 * c.value * 1e-6, alpha = dt / (tau + dt), rand = random(3);
    const sx = (i) => i, sy = (v) => H - 40 - (v / 4) * (H - 70);
    for (let v = 0; v <= 3; v++) { line(ctx, [[0, sy(v)], [600, sy(v)]], colour('line')); ctx.fillStyle = colour('ink'); ctx.fillText(`${v} V`, 4, sy(v) - 3); }
    let y = 0;
    const input = [], output = [];
    for (let i = 0; i <= 600; i++) {
      const x = (Math.floor(i / 150) % 2 ? 0.5 : 2.5) + noise.value * rand.normal();
      y += alpha * (x - y);
      input.push([sx(i), sy(x)]);
      output.push([sx(i), sy(y)]);
    }
    ctx.globalAlpha = 0.45; line(ctx, input, colour('ink')); ctx.globalAlpha = 1;
    line(ctx, output, colour('electronics'), 3);
    ctx.fillStyle = colour('ink');
    ctx.fillText(`tau = ${(tau * 1000).toFixed(1)} ms, cutoff = ${(1 / (2 * Math.PI * tau)).toFixed(1)} Hz (600 ms shown)`, 10, H - 12);
  }
  return d.cleanup;
}
