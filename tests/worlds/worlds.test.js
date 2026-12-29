import test from 'node:test';
import assert from 'node:assert/strict';
import { fk, ik, HOME } from '../../src/worlds/lib/arm.js';
import { PRESETS as HAND, BALL, advance, gap, isHeld, FINGERS } from '../../src/worlds/lib/hand.js';
import * as hum from '../../src/worlds/lib/humanoid.js';
import * as rv from '../../src/worlds/lib/rover.js';
import { parse, createRunner, tween, num, word, secs, ScriptError } from '../../src/worlds/lib/script.js';
import challenges from '../../src/worlds/challenges.js';

test('arm: IK reaches the cube and the bin with the gripper down', () => {
  for (const target of [[0.6, 0.04, 0.25], [0.6, 0.3, 0.25], [-0.1, 0.35, -0.6], [0.45, 0.5, 0]]) {
    const r = ik(target, HOME);
    assert.ok(r.error < 0.01 && r.tilt < 8, `${target}: ${r.error} ${r.tilt}`);
    assert.ok(Math.hypot(...fk(r.angles).tip.map((v, i) => v - target[i])) < 0.01);
  }
  assert.ok(ik([3, 3, 3]).error > 1);
});

const run = (start, target) => {
  let s = { pose: start, contacts: [] };
  for (let i = 0; i < 100; i++) s = advance(s.pose, target, 0.03, BALL);
  return s;
};
test('hand: fingers stop on the ball and the fist holds it', () => {
  const s = run(HAND.open, HAND.fist);
  assert.ok(isHeld(s.contacts), s.contacts.join());
  for (const f of FINGERS) assert.ok(gap(f, s.pose) > -0.004, f);
  assert.ok(s.pose.middle < 1);
  assert.ok(!isHeld(run(HAND.open, HAND.open).contacts));
  assert.equal(advance(s.pose, HAND.open, 2, BALL).pose.index, 0);
});

test('humanoid: feet on the ground, centre of mass against the support polygon', () => {
  const state = (p) => hum.balance(hum.ground(p).links);
  for (const name of ['stand', 'squat', 'wave']) {
    const b = state(hum.PRESETS[name]);
    assert.ok(b.stable, name);
    assert.ok(Math.abs(b.feet.l) < 0.005 && Math.abs(b.feet.r) < 0.005, name);
  }
  const one = state(hum.PRESETS.balance);
  assert.ok(one.stable && one.feet.r > 0.05, JSON.stringify(one.feet));
  assert.ok(!state({ ...hum.PRESETS.balance, l_ankle_roll: 0 }).stable);
  const mirrored = Object.fromEntries(Object.entries(hum.PRESETS.balance).map(([k, v]) => [k.replace(/^([lr])_/, (_, s) => (s === 'l' ? 'r_' : 'l_')), v]));
  let g = hum.ground(mirrored, hum.ground(mirrored).anchor);
  const right = hum.balance(g.links);
  assert.ok(right.stable && right.feet.l > 0.05, 'right leg');
  g = hum.ground(hum.gait(0));
  for (let t = 0; t < 6; t += 1 / 60) {
    g = hum.ground(hum.gait(t), g.anchor);
    const f = hum.balance(g.links).feet;
    assert.ok(Math.min(f.l, f.r) > -0.02 && Math.min(f.l, f.r) < 0.02);
  }
  assert.ok(g.anchor.z > 0.8, `walked ${g.anchor.z}`);
});

test('rover: integration, lidar, collision and go-to-goal', () => {
  assert.ok(Math.abs(rv.drive({ x: 0, y: 0, th: 0 }, 1, 1, 2).x - 2) < 1e-9);
  const spin = rv.drive({ x: 0, y: 0, th: 0 }, -0.18, 0.18, Math.PI / 2);
  assert.ok(Math.abs(spin.th - Math.PI / 2) < 1e-9 && Math.abs(spin.x) < 1e-9);
  assert.ok(Math.abs(rv.raycast(0, 0, 0, [{ x: 2, y: 0, r: 0.5 }]) - 1.5) < 1e-9);
  assert.equal(rv.raycast(0, 0, 0, []), 4);
  assert.ok(rv.collides({ x: 3.9, y: 0 }) && !rv.collides(rv.START));
  let p = { ...rv.START };
  const memory = {};
  let done = false;
  for (let i = 0; i < 3000 && !done; i++) {
    const c = rv.goToGoal(p, rv.GOAL, rv.lidar(p), memory);
    done = c.done;
    p = rv.drive(p, c.vl, c.vr, 1 / 60);
    assert.ok(!rv.collides(p), `collision at ${p.x},${p.y}`);
  }
  assert.ok(done, `stuck at ${p.x},${p.y}`);
});

test('script: parses, reports line numbers, runs in order', () => {
  const spec = { move: [word('joint', ['a']), num('angle', -90, 90), secs()], wait: [secs()] };
  assert.deepEqual(parse('# hi\nmove a 45  # c\n\nwait 0.5', spec), [{ cmd: 'move', args: ['a', 45, 1], line: 2 }, { cmd: 'wait', args: [0.5], line: 4 }]);
  for (const [text, line] of [['jump', 1], ['wait\nmove b 1', 2], ['move a x', 1], ['move a 100', 1], ['constructor', 1], ['wait 1 2', 1]]) {
    assert.throws(() => parse(text, spec), (e) => e instanceof ScriptError && e.line === line, text);
  }
  const log = [];
  const r = createRunner(parse('wait 0.1\nwait 0.1', spec), { wait: (s) => tween(s, () => {}) }, { onStep: (s) => log.push(s.line), onDone: () => log.push('done') });
  while (r.tick(0.05));
  assert.deepEqual(log, [1, 2, 'done']);
});

test('challenges', () => {
  assert.equal(challenges.length, 4);
});
