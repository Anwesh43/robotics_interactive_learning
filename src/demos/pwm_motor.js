import { demo, line, dot } from './lib/canvas.js';

export default function mount(el) {
  const d = demo(el, { label: 'PWM waveform, its average voltage and the resulting motor speed', draw });
  const duty = d.slider('Duty cycle', 0, 100, 1, 40, null, (v) => `${v}%`);
  const load = d.slider('Load torque', 0, 30, 1, 5, null, (v) => `${v} mN·m`);
  d.hint('12 V supply, R = 2 Ω, k = 0.02. Rotor drawn slowed 100 times.');
  let angle = 0;
  const speed = () => Math.max(0, ((duty.value / 100) * 12 - (load.value / 1000 / 0.02) * 2) / 0.02);

  function draw(ctx, H, colour) {
    const top = 50, bottom = H - 80, on = duty.value / 100;
    const points = [];
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 95;
      points.push([x, bottom], [x, on ? top : bottom], [x + 95 * on, on ? top : bottom], [x + 95 * on, on === 1 ? top : bottom], [x + 95, on === 1 ? top : bottom]);
    }
    line(ctx, [[20, bottom], [400, bottom]], colour('line'));
    line(ctx, points, colour('ink'), 2);
    const avg = bottom - on * (bottom - top);
    ctx.setLineDash([7, 4]); line(ctx, [[20, avg], [400, avg]], colour('electronics'), 3); ctx.setLineDash([]);
    ctx.fillStyle = colour('ink');
    ctx.fillText('12 V', 20, top - 8);
    ctx.fillText(`average ${(12 * on).toFixed(2)} V`, 20, bottom + 24);
    const cx = 500, cy = H / 2 - 15;
    ctx.strokeStyle = colour('ink'); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, 2 * Math.PI); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const a = angle + (k * 2 * Math.PI) / 3;
      line(ctx, [[cx, cy], [cx + 62 * Math.cos(a), cy + 62 * Math.sin(a)]], colour('electronics'), 7);
    }
    dot(ctx, cx, cy, 11, colour('ink'));
    ctx.fillStyle = colour('ink');
    ctx.fillText(speed() ? `${speed().toFixed(0)} rad/s` : 'stalled', cx - 30, cy + 100);
  }

  d.animate((dt) => { angle += (speed() / 100) * dt; });
  return d.cleanup;
}
