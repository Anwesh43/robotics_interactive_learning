import './circuits.css';
import { h } from '../dom.js';
import { isDone, onProgress, setDone } from '../progress.js';
import challenges from './challenges.js';
import { goals } from './goals.js';
import { BOARD, EXAMPLES, TYPES, clampPos, loadExample, makePart, pinPos } from './model.js';
import { createSim } from './solver.js';
import { createView, si, valueText } from './view.js';

const SAVE = 'robotics-bench-circuit';

function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    const parts = s.parts.filter((p) => TYPES[p.type] && Number.isFinite(p.x) && Number.isFinite(p.z));
    return { parts: parts.map((p) => ({ ...TYPES[p.type].defaults, ...p })), wires: [...s.wires] };
  } catch { return loadExample('led'); }
}

export function mount(el) {
  let state = restore();
  let selected = null; // part or wire id
  let pending = null; // first terminal of a wire being drawn
  let running = true;
  let result = null;
  const sim = createSim();

  const stageEl = h('div', { class: 'stage', role: 'application', 'aria-label': '3D circuit board' });
  const status = h('p', { class: 'circuit-status', role: 'status' });
  const inspector = h('section', { class: 'inspector' });
  const goalList = h('ol', { class: 'goals' });
  let readouts = () => {};

  const newId = (prefix, list) => `${prefix}${list.reduce((n, x) => Math.max(n, Number(x.id.slice(1)) || 0), 0) + 1}`;
  const partById = (id) => state.parts.find((p) => p.id === id);
  const pinName = ({ p, t }) => {
    const part = partById(p);
    return `${TYPES[part.type].name} ${p.slice(1)}: ${TYPES[part.type].labels[t]}`;
  };

  function save() { localStorage.setItem(SAVE, JSON.stringify(state)); }
  /** Call after any change. `panel: false` keeps the inspector (and input focus) in place. */
  function changed({ panel = true } = {}) {
    save();
    view.sync(state, selected, pending);
    if (panel) renderInspector();
    if (!running) { result = null; view.animate(null, 0); readouts(); }
    showStatus();
  }
  function select(id) {
    selected = id;
    pending = null;
    view.sync(state, selected, pending);
    renderInspector();
    showStatus();
  }

  function add(type) {
    const part = makePart(type, newId('p', state.parts));
    const taken = state.parts.flatMap((p) => [[p.x, p.z], ...TYPES[p.type].pins.map((_, i) => pinPos(p, i))]);
    const spots = [];
    for (let x = -BOARD.x + 1; x < BOARD.x; x++) for (let z = -BOARD.z + 1; z < BOARD.z; z++) spots.push([x, z]);
    spots.sort((a, b) => Math.hypot(a[0], a[1] * 1.5) - Math.hypot(b[0], b[1] * 1.5));
    const free = spots.find(([x, z]) => [[x, z], [x - 1, z], [x + 1, z], [x, z + 1]].every(([a, b]) => taken.every(([c, d]) => Math.abs(a - c) + Math.abs(b - d) > 1)));
    [part.x, part.z] = free || [0, 0];
    state.parts.push(part);
    selected = part.id;
    pending = null;
    changed();
  }
  function moveTo(id, x, z) {
    const p = partById(id);
    if (!p) return;
    const next = clampPos({ ...p, x, z });
    if (next.x === p.x && next.z === p.z) return;
    Object.assign(p, next);
    selected = id;
    changed();
  }
  const nudge = (dx, dz) => { const p = partById(selected); if (p) moveTo(p.id, p.x + dx, p.z + dz); };
  function rotate() {
    const p = partById(selected);
    if (!p) return;
    p.rot = ((p.rot || 0) + 1) % 4;
    clampPos(p);
    changed();
  }
  function remove() {
    if (partById(selected)) {
      state.parts = state.parts.filter((p) => p.id !== selected);
      state.wires = state.wires.filter((w) => w.a.p !== selected && w.b.p !== selected);
      sim.forget(selected);
    } else state.wires = state.wires.filter((w) => w.id !== selected);
    selected = pending = null;
    changed();
  }
  function connect(a, b) {
    const same = (x, y) => x.p === y.p && x.t === y.t;
    pending = null;
    if (!same(a, b) && !state.wires.some((w) => (same(w.a, a) && same(w.b, b)) || (same(w.a, b) && same(w.b, a)))) {
      state.wires.push({ id: newId('w', state.wires), a, b });
    }
    changed();
  }
  function replaceState(next) {
    state = next;
    selected = pending = null;
    sim.reset();
    result = null;
    changed();
  }

  const view = createView(stageEl, {
    drag: moveTo,
    click({ pin, part, wire, toggle }) {
      if (pin) {
        if (pending) connect(pending, pin);
        else { pending = pin; selected = pin.p; view.sync(state, selected, pending); renderInspector(); showStatus(); }
        return;
      }
      if (toggle) { const p = partById(part); p.closed = !p.closed; selected = part; pending = null; changed(); return; }
      select(part || wire || null);
    },
  });

  function showStatus() {
    const errors = result?.errors || [];
    status.dataset.state = errors.length ? 'bad' : '';
    const text = pending ? `Wiring from ${pinName(pending)}. Click another terminal, or press Escape.`
      : errors.length ? errors.join('. ')
        : !state.parts.length ? 'The board is empty. Add a part or load an example.'
          : running ? 'Running. Click a terminal, then another, to draw a wire.' : 'Paused.';
    if (status.textContent !== text) status.textContent = text;
  }

  const button = (text, onclick, props = {}) => h('button', { type: 'button', onclick, ...props }, text);

  function renderInspector() {
    readouts = () => {};
    const pick = h('select', { 'aria-label': 'Selected part or wire', onchange: (e) => select(e.target.value || null) },
      h('option', { value: '' }, 'Nothing selected'),
      state.parts.map((p) => h('option', { value: p.id }, `${TYPES[p.type].name} ${p.id.slice(1)} (${valueText(p)})`)),
      state.wires.map((w) => h('option', { value: w.id }, `Wire ${w.id.slice(1)}`)));
    pick.value = selected || '';
    const rows = [h('h2', {}, 'Inspector'), pick];
    const p = partById(selected);
    const w = state.wires.find((x) => x.id === selected);

    if (w) {
      const live = h('p', { class: 'readout' });
      readouts = () => { live.textContent = `Current ${result ? si(Math.abs(result.wires[w.id] || 0), 'A') : '-'}`; };
      rows.push(h('p', {}, `${pinName(w.a)} to ${pinName(w.b)}`), live, button('Delete wire', remove));
    }
    if (p) {
      const update = (key, value) => { p[key] = value; changed({ panel: false }); };
      const controls = h('div', { class: 'controls' });
      for (const [key, name, unit, min, max, scale] of TYPES[p.type].fields) {
        controls.append(h('label', {}, name, h('input', {
          type: 'number', min, max, step: 'any', value: String(Number((p[key] / scale).toPrecision(6))),
          onchange: (e) => {
            const v = Math.min(Math.max(Number(e.target.value) || min, min), max);
            e.target.value = v;
            update(key, v * scale);
          },
        }), h('span', {}, unit)));
      }
      const slider = (key, name) => {
        const out = h('output', {}, `${Math.round(p[key] * 100)}%`);
        controls.append(h('label', {}, name, h('input', {
          type: 'range', min: 0, max: 1, step: 0.01, value: String(p[key]),
          oninput: (e) => { out.textContent = `${Math.round(e.target.value * 100)}%`; update(key, Number(e.target.value)); },
        }), out));
      };
      if (p.type === 'pot') slider('pos', 'Knob');
      if (p.type === 'pwm') slider('duty', 'Duty cycle');
      if (p.type === 'led') {
        const color = h('select', { onchange: (e) => update('color', e.target.value) }, ['red', 'yellow', 'green', 'blue'].map((c) => h('option', { value: c }, c)));
        color.value = p.color;
        controls.append(h('label', {}, 'Colour', color));
      }
      const live = h('dl', { class: 'readout' });
      readouts = () => {
        const r = result?.parts[p.id];
        const items = !r ? [['Readings', 'press Run']] : [
          [p.type === 'npn' ? 'V collector-emitter' : p.type === 'pot' ? 'V wiper-B' : 'Voltage', si(r.v, 'V')],
          [p.type === 'npn' ? 'Collector current' : 'Current', si(r.i, 'A')],
          ['Power', si(r.p, 'W')],
          p.type === 'npn' && ['Base current', si(r.ib, 'A')],
          p.type === 'motor' && ['Speed', `${Math.round((r.omega * 30) / Math.PI)} rpm`],
          p.type === 'led' && r.burnt && ['State', 'burned out'],
        ].filter(Boolean);
        live.replaceChildren(...items.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
      };
      rows.push(controls, live, h('div', { class: 'row' },
        p.type === 'switch' && button(p.closed ? 'Open switch' : 'Close switch', () => { p.closed = !p.closed; changed(); }, { class: 'primary' }),
        p.type === 'capacitor' && button('Discharge', () => { sim.memory(p.id).vc = 0; }),
        p.type === 'led' && button('Replace LED', () => { sim.forget(p.id); changed(); }),
        button('Rotate (R)', rotate), button('Delete', remove),
        [['←', -1, 0, 'left'], ['↑', 0, -1, 'back'], ['↓', 0, 1, 'forward'], ['→', 1, 0, 'right']].map(([icon, dx, dz, name]) =>
          button(icon, () => nudge(dx, dz), { 'aria-label': `Move ${name}`, title: `Move ${name}` }))));
    }

    const pins = state.parts.flatMap((part) => TYPES[part.type].pins.map((_, t) => ({ p: part.id, t })));
    if (pins.length > 1) {
      const option = (pin) => h('option', { value: `${pin.p}:${pin.t}` }, pinName(pin));
      const from = h('select', { 'aria-label': 'Wire from terminal' }, pins.map(option));
      const to = h('select', { 'aria-label': 'Wire to terminal' }, pins.map(option));
      from.value = p ? `${p.id}:0` : from.value;
      to.selectedIndex = pins.findIndex((pin) => `${pin.p}:${pin.t}`.split(':')[0] !== from.value.split(':')[0]);
      const parse = (v) => { const [id, t] = v.split(':'); return { p: id, t: Number(t) }; };
      rows.push(h('details', {}, h('summary', {}, 'Wire without the mouse'),
        h('div', { class: 'row' }, from, to, button('Connect', () => connect(parse(from.value), parse(to.value))))));
    }
    inspector.replaceChildren(...rows);
    readouts();
  }

  const verdicts = {};
  function renderGoals() {
    goalList.replaceChildren(...challenges.map((c) => h('li', {},
      h('div', { class: 'row' },
        h('span', { class: 'goal-title' }, c.title, isDone(c.key || `electronics/challenge:${c.id}`) && h('strong', {}, ' Done')),
        button('Check', () => {
          let verdict;
          try { verdict = goals[c.id](structuredClone(state)); } catch (e) { console.error(e); verdict = { ok: false, hint: "Couldn't check this circuit." }; }
          verdicts[c.id] = verdict;
          if (verdict.ok) setDone(`electronics/challenge:${c.id}`);
          renderGoals();
        }, { 'aria-label': `Check: ${c.title}` })),
      verdicts[c.id] && h('p', { class: 'verdict', role: 'status', 'data-state': verdicts[c.id].ok ? 'ok' : 'bad' }, `${verdicts[c.id].ok ? 'Passed. ' : 'Not yet. '}${verdicts[c.id].hint}`))));
  }

  const runButton = button('Pause', () => {
    running = !running;
    runButton.textContent = running ? 'Pause' : 'Run';
    showStatus();
  }, { class: 'primary' });
  const examples = h('select', { 'aria-label': 'Example circuit' }, Object.entries(EXAMPLES).map(([k, e]) => h('option', { value: k }, e.title)));

  el.dataset.track = 'electronics';
  el.append(h('div', { class: 'split circuits' },
    h('div', { class: 'reading' },
      h('h1', {}, 'Circuit bench'),
      h('p', { class: 'hint' }, 'Drag parts onto posts. Terminals connect by wires, or by sharing a post. Red marks the first (+) terminal.'),
      h('h2', {}, 'Add a part'),
      h('div', { class: 'row palette' }, Object.entries(TYPES).map(([type, t]) => button(t.name, () => add(type)))),
      inspector,
      h('h2', {}, 'Challenges'), goalList),
    h('div', { class: 'bench' },
      h('div', { class: 'bar' }, runButton,
        examples, button('Load example', () => replaceState(loadExample(examples.value))),
        button('Clear', () => replaceState({ parts: [], wires: [] })),
        button('Rotate', rotate), button('Delete', remove),
        button('+', () => view.zoom(0.8), { 'aria-label': 'Zoom in' }),
        button('−', () => view.zoom(1.25), { 'aria-label': 'Zoom out' }),
        button('Fit', () => view.fit())),
      status, stageEl)));

  const keys = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, select, textarea')) return;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key === 'r' || e.key === 'R') rotate();
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) remove();
    else if (e.key === 'Escape') select(null);
    else if (arrows[e.key] && partById(selected)) nudge(...arrows[e.key]);
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', keys);
  const offProgress = onProgress(renderGoals);

  let since = 0;
  view.onTick((dt) => {
    if (running && dt > 0) result = sim.advance(state, dt);
    view.animate(result, running ? dt : 0);
    since += dt;
    if (since > 0.15) { since = 0; readouts(); showStatus(); }
  });

  view.sync(state, selected, pending);
  renderInspector();
  renderGoals();
  showStatus();

  return () => {
    removeEventListener('keydown', keys);
    offProgress();
    view.dispose();
  };
}
