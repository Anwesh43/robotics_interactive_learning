import { h } from '../../dom.js';

const W = 600;

/** Canvas in a fixed 600 x (600/aspect) coordinate space, plus sliders. `draw(ctx, H, colour)` repaints it. */
export function demo(el, { aspect = 1.6, label, draw }) {
  const H = W / aspect;
  const canvas = h('canvas', { role: 'img', 'aria-label': label });
  canvas.style.aspectRatio = String(aspect);
  const controls = h('div', { class: 'controls' });
  el.append(canvas, controls);
  const ctx = canvas.getContext('2d');
  let frame = 0;
  const cleanups = [];

  const colour = (name) => getComputedStyle(el).getPropertyValue(`--${name}`).trim();
  const redraw = () => {
    if (!canvas.width) return;
    const s = canvas.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.font = '13px sans-serif';
    draw(ctx, H, colour);
  };
  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round((canvas.clientWidth / aspect) * dpr);
    redraw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    canvas, controls, redraw, W, H,
    slider(text, min, max, step, value, oninput, format = String) {
      const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step) });
      input.value = value;
      const output = h('output', {}, format(+value));
      const set = (v) => { input.value = v; output.textContent = format(+input.value); };
      input.addEventListener('input', () => { set(input.value); oninput?.(+input.value); redraw(); });
      controls.append(h('label', {}, text, input, output));
      return { get value() { return +input.value; }, set };
    },
    button(text, onclick) {
      controls.append(h('div', {}, h('button', { type: 'button', onclick: () => { onclick(); redraw(); } }, text)));
    },
    hint(text) { controls.append(h('div', { class: 'hint' }, text)); },
    /** Call tick(seconds) then repaint, once per animation frame. */
    animate(tick) {
      let last;
      const loop = (now) => {
        tick(last === undefined ? 0 : Math.min((now - last) / 1000, 0.05));
        last = now;
        redraw();
        frame = requestAnimationFrame(loop);
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    },
    /** Pointer position in canvas coordinates. */
    point(e) {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    },
    onCleanup(fn) { cleanups.push(fn); },
    cleanup() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      cleanups.forEach((fn) => fn());
      el.replaceChildren();
    },
  };
}

export function line(ctx, points, style, width = 1) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

export function dot(ctx, x, y, r, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

/** Seeded pseudo-random generator, so demos are repeatable. */
export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return next;
}
