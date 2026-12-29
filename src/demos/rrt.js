import { demo, line, dot, random } from './lib/canvas.js';

const OBSTACLES = [[200, 130, 70], [330, 270, 80], [430, 100, 60], [130, 290, 45]];
const start = [40, 340], goal = [550, 40];

function hits(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy;
  return OBSTACLES.some(([cx, cy, r]) => {
    const t = n ? Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / n)) : 0;
    return Math.hypot(a[0] + t * dx - cx, a[1] + t * dy - cy) <= r;
  });
}

export default function mount(el) {
  let tree, path, shown;
  const d = demo(el, { label: 'RRT tree growing around circular obstacles', draw });
  const step = d.slider('Step length', 10, 60, 5, 25, grow);
  const bias = d.slider('Goal bias', 0, 50, 5, 10, grow, (v) => `${v}%`);
  const seed = d.slider('Random seed', 1, 50, 1, 3, grow);
  d.button('Replay growth', () => { shown = 0; });

  function grow() {
    const rand = random(seed.value);
    tree = [{ p: start, parent: null }];
    path = [];
    for (let i = 0; i < 4000 && !path.length; i++) {
      const s = rand() * 100 < bias.value ? goal : [rand() * d.W, rand() * d.H];
      let near = tree[0];
      for (const n of tree) if (Math.hypot(n.p[0] - s[0], n.p[1] - s[1]) < Math.hypot(near.p[0] - s[0], near.p[1] - s[1])) near = n;
      const dist = Math.hypot(s[0] - near.p[0], s[1] - near.p[1]);
      if (!dist) continue;
      const k = Math.min(1, step.value / dist);
      const p = [near.p[0] + k * (s[0] - near.p[0]), near.p[1] + k * (s[1] - near.p[1])];
      if (hits(near.p, p)) continue;
      const node = { p, parent: near };
      tree.push(node);
      if (Math.hypot(p[0] - goal[0], p[1] - goal[1]) <= step.value && !hits(p, goal)) {
        for (let n = { p: goal, parent: node }; n; n = n.parent) path.push(n.p);
      }
    }
    shown = 0;
  }

  function draw(ctx, H, colour) {
    for (const [x, y, r] of OBSTACLES) dot(ctx, x, y, r, colour('line'));
    const count = Math.min(tree.length, Math.floor(shown));
    for (let i = 1; i < count; i++) line(ctx, [tree[i].parent.p, tree[i].p], colour('algorithms'), 1);
    if (count === tree.length && path.length) line(ctx, path, colour('vision'), 4);
    dot(ctx, ...start, 9, colour('electronics'));
    dot(ctx, ...goal, 9, colour('vision'));
    ctx.fillStyle = colour('ink');
    ctx.fillText(`${count} nodes${count === tree.length && !path.length ? ', no path found' : ''}`, 8, 18);
  }

  grow();
  d.animate((dt) => { shown = Math.min(tree.length, shown + dt * Math.max(150, tree.length / 2)); });
  return d.cleanup;
}
