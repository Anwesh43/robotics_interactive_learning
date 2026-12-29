// Pure description of parts and boards. No DOM, no three.js.
export const BOARD = { x: 7, z: 4 }; // posts run from -x..x and -z..z

const two = [[-1, 0], [1, 0]];
const three = [[-1, 0], [0, 1], [1, 0]];

/** fields: [key, label, unit, min, max, scale (stored = shown * scale)] */
export const TYPES = {
  battery: { name: 'Battery', pins: two, labels: ['+', '-'], defaults: { v: 9 }, fields: [['v', 'Voltage', 'V', 0, 24, 1]] },
  resistor: { name: 'Resistor', pins: two, labels: ['1', '2'], defaults: { r: 470 }, fields: [['r', 'Resistance', 'Ω', 1, 1e7, 1]] },
  led: { name: 'LED', pins: two, labels: ['anode +', 'cathode -'], defaults: { color: 'red' }, fields: [] },
  capacitor: { name: 'Capacitor', pins: two, labels: ['+', '-'], defaults: { c: 100e-6 }, fields: [['c', 'Capacitance', 'µF', 0.1, 1e5, 1e-6]] },
  switch: { name: 'Switch', pins: two, labels: ['1', '2'], defaults: { closed: false }, fields: [] },
  pot: { name: 'Potentiometer', pins: three, labels: ['end A', 'wiper', 'end B'], defaults: { r: 10000, pos: 0.5 }, fields: [['r', 'Track resistance', 'Ω', 10, 1e7, 1]] },
  motor: { name: 'DC motor', pins: two, labels: ['+', '-'], defaults: { r: 20 }, fields: [['r', 'Winding resistance', 'Ω', 1, 1000, 1]] },
  npn: { name: 'NPN transistor', pins: three, labels: ['collector', 'base', 'emitter'], defaults: {}, fields: [] },
  pwm: { name: 'PWM source', pins: two, labels: ['out', 'ground'], defaults: { v: 5, duty: 0.5, f: 20 }, fields: [['v', 'High level', 'V', 0, 24, 1], ['f', 'Frequency', 'Hz', 0.5, 200, 1]] },
};

export function pinPos(part, i) {
  let [x, z] = TYPES[part.type].pins[i];
  for (let r = 0; r < (part.rot || 0); r++) [x, z] = [-z, x];
  return [part.x + x, part.z + z];
}

export function makePart(type, id, x = 0, z = 0, rot = 0, props = {}) {
  return { id, type, x, z, rot, ...TYPES[type].defaults, ...props };
}

export const clampPos = (part) => {
  const pins = TYPES[part.type].pins.map((_, i) => pinPos(part, i));
  for (const [axis, k] of [['x', 0], ['z', 1]]) {
    const lo = Math.min(...pins.map((p) => p[k])), hi = Math.max(...pins.map((p) => p[k]));
    if (lo < -BOARD[axis]) part[axis] += -BOARD[axis] - lo;
    if (hi > BOARD[axis]) part[axis] -= hi - BOARD[axis];
  }
  return part;
};

/** Nets: terminals joined by wires or by sharing a post. */
export function netlist({ parts, wires }) {
  const terms = [], index = new Map(), edges = [], posts = new Map();
  for (const p of parts) {
    TYPES[p.type].pins.forEach((_, t) => {
      const n = terms.length;
      index.set(`${p.id}:${t}`, n);
      terms.push({ part: p, t });
      const post = pinPos(p, t).join();
      if (posts.has(post)) edges.push({ a: posts.get(post), b: n });
      else posts.set(post, n);
    });
  }
  for (const w of wires) {
    const a = index.get(`${w.a.p}:${w.a.t}`), b = index.get(`${w.b.p}:${w.b.t}`);
    if (a != null && b != null) edges.push({ a, b, wire: w.id });
  }
  const root = terms.map((_, i) => i);
  const find = (i) => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const e of edges) root[find(e.a)] = find(e.b);
  const ids = new Map();
  const node = terms.map((_, i) => {
    const r = find(i);
    if (!ids.has(r)) ids.set(r, ids.size);
    return ids.get(r);
  });
  return { terms, index, edges, node, count: ids.size };
}

export const EXAMPLES = {
  led: { title: 'LED + resistor', parts: [
    ['battery', -4, 0, 1], ['switch', -1, -2, 0, { closed: true }], ['resistor', 2, -2], ['led', 4, 0, 1],
  ], wires: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 0], [3, 1, 0, 1]] },
  divider: { title: 'Voltage divider with pot', parts: [['battery', -3, 0, 1], ['pot', 2, 0, 1]],
    wires: [[0, 0, 1, 0], [0, 1, 1, 2]] },
  rc: { title: 'RC charging', parts: [
    ['battery', -4, 0, 1], ['switch', -1, -2], ['resistor', 2, -2, 0, { r: 22000 }], ['capacitor', 4, 0, 1],
  ], wires: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 0], [3, 1, 0, 1]] },
  motor: { title: 'Transistor motor driver (PWM)', parts: [
    ['battery', -5, -1, 1], ['pwm', -5, 3, 1], ['resistor', -1, 2, 0, { r: 1000 }], ['npn', 3, 2, 1], ['motor', 3, -2, 1],
  ], wires: [[0, 0, 4, 0], [4, 1, 3, 0], [3, 2, 0, 1], [1, 0, 2, 0], [2, 1, 3, 1], [1, 1, 3, 2]] },
};

export function loadExample(name) {
  const e = EXAMPLES[name];
  return {
    parts: e.parts.map(([type, x, z, rot, props], i) => makePart(type, `p${i + 1}`, x, z, rot, props)),
    wires: e.wires.map(([a, ta, b, tb], i) => ({ id: `w${i + 1}`, a: { p: `p${a + 1}`, t: ta }, b: { p: `p${b + 1}`, t: tb } })),
  };
}
