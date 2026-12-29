import { h } from '../dom.js';
import { demo, random } from './lib/canvas.js';

const W = 80, H = 80;
const KERNELS = {
  Identity: [0, 0, 0, 0, 1, 0, 0, 0, 0],
  'Box blur': Array(9).fill(1 / 9),
  Sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0],
  'Sobel x (absolute value)': [1, 0, -1, 2, 0, -2, 1, 0, -1],
  Laplacian: [0, 1, 0, 1, -4, 1, 0, 1, 0],
};

export default function mount(el) {
  const image = Float32Array.from({ length: W * H }, (_, i) => {
    const x = i % W, y = Math.floor(i / W);
    let v = 50;
    if (x > 10 && x < 36 && y > 14 && y < 50) v = 200;
    if (Math.hypot(x - 54, y - 48) < 17) v = 140;
    if (y > 66) v = x * 3;
    return v;
  });
  const source = document.createElement('canvas'), result = document.createElement('canvas');
  source.width = result.width = W; source.height = result.height = H;
  const noisy = new Float32Array(W * H);

  const d = demo(el, { aspect: 2, label: 'A synthetic image and its convolution with the chosen kernel', draw });
  const select = h('select', {}, Object.keys(KERNELS).map((k) => h('option', { value: k }, k)));
  select.value = 'Box blur';
  select.addEventListener('change', () => { d.redraw(); });
  d.controls.append(h('label', {}, 'Kernel', select));
  const noise = d.slider('Noise', 0, 60, 5, 20);

  function paint(canvas, values) {
    const ctx = canvas.getContext('2d'), data = ctx.createImageData(W, H);
    values.forEach((v, i) => data.data.set([v, v, v, 255], i * 4));
    ctx.putImageData(data, 0, 0);
  }

  function draw(ctx, height, colour) {
    const r = random(9);
    image.forEach((v, i) => { noisy[i] = Math.max(0, Math.min(255, v + noise.value * r.normal())); });
    const k = KERNELS[select.value];
    const out = Array.from(noisy, (_, i) => {
      const x = i % W, y = Math.floor(i / W);
      let sum = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const yy = y - a, xx = x - b;
        if (yy >= 0 && yy < H && xx >= 0 && xx < W) sum += k[(a + 1) * 3 + b + 1] * noisy[yy * W + xx];
      }
      return select.value.startsWith('Sobel') || select.value === 'Laplacian' ? Math.abs(sum) : sum;
    });
    paint(source, noisy);
    paint(result, out);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 10, 25, 265, 265);
    ctx.drawImage(result, 325, 25, 265, 265);
    ctx.fillStyle = colour('ink');
    ctx.fillText('input', 10, 17);
    ctx.fillStyle = colour('vision');
    ctx.fillText(`output: ${select.value}`, 325, 17);
  }
  return d.cleanup;
}
