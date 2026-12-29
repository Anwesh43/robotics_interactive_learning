import { demo, line, dot } from './lib/canvas.js';

export default function mount(el) {
  const d = demo(el, { aspect: 4 / 3, label: 'Pinhole projection of a cube', draw });
  const f = d.slider('Focal length', 100, 900, 10, 400, null, (v) => `${v} px`);
  const z = d.slider('Distance', 2, 10, 0.1, 4, null, (v) => `${v.toFixed(1)} m`);
  const yaw = d.slider('Rotation', -180, 180, 5, 30, null, (v) => `${v}°`);
  const tx = d.slider('Sideways', -2, 2, 0.1, 0, null, (v) => `${v.toFixed(1)} m`);
  d.hint('A 1 m cube seen by a 600 x 450 px camera. The dot is the principal point.');

  function draw(ctx, H, colour) {
    const a = (yaw.value * Math.PI) / 180, tilt = 0.4;
    const pixels = Array.from({ length: 8 }, (_, i) => {
      const x = i & 1 ? 0.5 : -0.5, y = i & 2 ? 0.5 : -0.5, w = i & 4 ? 0.5 : -0.5;
      const X = x * Math.cos(a) + w * Math.sin(a);
      const Z0 = -x * Math.sin(a) + w * Math.cos(a);
      const Y = y * Math.cos(tilt) - Z0 * Math.sin(tilt);
      const Z = y * Math.sin(tilt) + Z0 * Math.cos(tilt) + z.value;
      return [(f.value * (X + tx.value)) / Z + 300, (f.value * Y) / Z + H / 2];
    });
    line(ctx, [[0, H / 2], [600, H / 2]], colour('line'));
    line(ctx, [[300, 0], [300, H]], colour('line'));
    for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) line(ctx, [pixels[i], pixels[i | bit]], colour(i & 4 && bit !== 4 ? 'ink' : 'vision'), 2.5);
    dot(ctx, 300, H / 2, 4, colour('ink'));
  }
  return d.cleanup;
}
