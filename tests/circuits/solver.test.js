import test from 'node:test';
import assert from 'node:assert/strict';
import { makePart, loadExample } from '../../src/circuits/model.js';
import { createSim, settle } from '../../src/circuits/solver.js';
import { goals } from '../../src/circuits/goals.js';

const wire = (a, ta, b, tb) => ({ id: `${a}${ta}-${b}${tb}`, a: { p: a, t: ta }, b: { p: b, t: tb } });
// parts are spread out so only wires connect them
const circuit = (specs, wires) => ({
  parts: specs.map(([id, type, props], i) => makePart(type, id, 0, i * 3, 0, props)),
  wires: wires.map((w) => wire(...w)),
});
const series = (...specs) => circuit(specs, specs.map(([id], i) => (i === specs.length - 1 ? [id, 1, specs[0][0], 1] : [id, i ? 1 : 0, specs[i + 1][0], 0])));

test('divider voltage and wire current', () => {
  const r = settle(series(['b', 'battery'], ['r1', 'resistor', { r: 1000 }], ['r2', 'resistor', { r: 2000 }]));
  assert.ok(Math.abs(r.parts.r2.v - 6) < 0.01);
  assert.ok(Math.abs(Object.values(r.wires)[0] - 0.003) < 1e-4);
});

test('series LED current is plausible', () => {
  const r = settle(loadExample('led'));
  assert.ok(r.parts.p4.i > 0.012 && r.parts.p4.i < 0.018, `${r.parts.p4.i}`);
  assert.deepEqual(r.errors, []);
});

test('LED without resistor burns out', () => {
  const r = settle(series(['b', 'battery'], ['d', 'led']));
  assert.ok(r.parts.d.burnt);
});

test('RC reaches 63% at tau', () => {
  const s = series(['b', 'battery'], ['r', 'resistor', { r: 10000 }], ['c', 'capacitor', { c: 100e-6 }]);
  const r = createSim().advance(s, 1);
  assert.ok(Math.abs(r.parts.c.vNow / 9 - 0.632) < 0.005, `${r.parts.c.vNow}`);
});

test('short is reported without NaN', () => {
  const r = settle(circuit([['b', 'battery']], [['b', 0, 'b', 1]]));
  assert.ok(r.shorted && r.errors.includes('Battery is shorted'));
  assert.ok(Number.isFinite(r.parts.b.i));
});

test('floating nodes are fine', () => {
  const r = settle(circuit([['b', 'battery'], ['r', 'resistor'], ['q', 'npn'], ['c', 'capacitor'], ['d', 'led']], []));
  assert.deepEqual(r.errors, []);
  Object.values(r.parts).forEach((p) => assert.ok(Number.isFinite(p.i) && Number.isFinite(p.v)));
});

test('transistor switches the motor', () => {
  const s = loadExample('motor');
  const run = (duty) => settle({ ...s, parts: s.parts.map((p) => (p.type === 'pwm' ? { ...p, duty } : p)) });
  assert.ok(Math.abs(run(0).parts.p5.omega) < 1);
  assert.ok(run(1).parts.p5.omega > 150);
});

const pot = (withResistor) => series(['b', 'battery'], ['r', 'resistor', { r: withResistor }], ['v', 'pot', { r: 5000 }], ['d', 'led']);
const solutions = {
  'led-safe': loadExample('led'),
  'divider-3v3': series(['b', 'battery'], ['r1', 'resistor', { r: 5700 }], ['r2', 'resistor', { r: 3300 }]),
  'rc-1s': series(['b', 'battery'], ['s', 'switch'], ['r', 'resistor', { r: 10000 }], ['c', 'capacitor']),
  // pot used as a variable resistor: end A to wiper, end B left open
  'pot-dim': pot(470),
  'pwm-motor': loadExample('motor'),
};

test('goals pass on a correct circuit and fail on an empty one', () => {
  for (const [id, check] of Object.entries(goals)) {
    const good = check(solutions[id]);
    assert.ok(good.ok, `${id}: ${good.hint}`);
    assert.equal(check({ parts: [], wires: [] }).ok, false, id);
  }
});
