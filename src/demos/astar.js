import { demo, line, dot } from './lib/canvas.js';

const COLS = 24, ROWS = 15, S = 25;

export default function mount(el) {
  const walls = new Set();
  for (let r = 2; r < 13; r++) walls.add(r * COLS + 9);
  for (let r = 0; r < 10; r++) walls.add(r * COLS + 16);
  const start = 7 * COLS + 2, goal = 7 * COLS + 21;
  let cursor = 7 * COLS + 9, focused = false;

  const d = demo(el, { label: 'A* grid. Click cells to toggle walls, or use arrow keys and space.', draw });
  d.hint('Click to toggle walls (keyboard: focus the grid, arrows, then space). Shaded cells were expanded.');
  d.button('Clear walls', () => walls.clear());

  const toggle = (i) => { if (i !== start && i !== goal && !walls.delete(i)) walls.add(i); d.redraw(); };
  d.canvas.tabIndex = 0;
  d.canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = d.point(e);
    cursor = Math.min(ROWS - 1, Math.floor(y / S)) * COLS + Math.min(COLS - 1, Math.floor(x / S));
    toggle(cursor);
  });
  d.canvas.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (move) {
      const next = cursor + move;
      if (next >= 0 && next < COLS * ROWS && (Math.abs(move) === COLS || Math.floor(next / COLS) === Math.floor(cursor / COLS))) cursor = next;
      d.redraw();
    } else if (e.key === ' ' || e.key === 'Enter') toggle(cursor);
    else return;
    e.preventDefault();
  });
  d.canvas.addEventListener('focus', () => { focused = true; d.redraw(); });
  d.canvas.addEventListener('blur', () => { focused = false; d.redraw(); });

  function search() {
    const h = (i) => Math.abs((i % COLS) - (goal % COLS)) + Math.abs(Math.floor(i / COLS) - Math.floor(goal / COLS));
    const g = new Map([[start, 0]]), parent = new Map(), open = new Set([start]), closed = new Set();
    while (open.size) {
      let best;
      for (const i of open) {
        if (best === undefined || g.get(i) + h(i) < g.get(best) + h(best) || (g.get(i) + h(i) === g.get(best) + h(best) && h(i) < h(best))) best = i;
      }
      open.delete(best); closed.add(best);
      if (best === goal) break;
      const c = best % COLS;
      for (const [n, ok] of [[best - 1, c > 0], [best + 1, c < COLS - 1], [best - COLS, best >= COLS], [best + COLS, best < COLS * (ROWS - 1)]]) {
        if (ok && !walls.has(n) && g.get(best) + 1 < (g.get(n) ?? Infinity)) { g.set(n, g.get(best) + 1); parent.set(n, best); open.add(n); }
      }
    }
    const path = [];
    for (let i = goal; closed.has(goal) && i !== undefined; i = parent.get(i)) path.push(i);
    return { closed, path };
  }

  function draw(ctx, H, colour) {
    const xy = (i) => [(i % COLS) * S, Math.floor(i / COLS) * S];
    const centre = (i) => xy(i).map((v) => v + S / 2);
    const { closed, path } = search();
    const cell = (i, style, alpha = 1) => { ctx.globalAlpha = alpha; ctx.fillStyle = style; ctx.fillRect(...xy(i), S, S); ctx.globalAlpha = 1; };
    closed.forEach((i) => cell(i, colour('algorithms'), 0.16));
    walls.forEach((i) => cell(i, colour('ink')));
    for (let c = 0; c <= COLS; c++) line(ctx, [[c * S, 0], [c * S, H]], colour('line'));
    for (let r = 0; r <= ROWS; r++) line(ctx, [[0, r * S], [d.W, r * S]], colour('line'));
    if (path.length) line(ctx, path.map(centre), colour('algorithms'), 5);
    dot(ctx, ...centre(start), 8, colour('electronics'));
    dot(ctx, ...centre(goal), 8, colour('vision'));
    if (focused) { ctx.strokeStyle = '#f2a900'; ctx.lineWidth = 3; ctx.strokeRect(...xy(cursor), S, S); }
    ctx.fillStyle = colour('ink');
    ctx.fillText(path.length ? `path: ${path.length - 1} steps, ${closed.size} cells expanded` : 'no path', 8, H - 8);
  }
  return d.cleanup;
}
