// Objective checks: each one solves the circuit and returns {ok, hint}.
import { netlist } from './model.js';
import { createSim, settle } from './solver.js';

const pass = (hint) => ({ ok: true, hint });
const fail = (hint) => ({ ok: false, hint });
const of = (state, type) => state.parts.filter((p) => p.type === type);
const closed = (state, edit = (p) => p) => ({
  wires: state.wires,
  parts: state.parts.map((p) => edit({ ...p, ...(p.type === 'switch' && { closed: true }) })),
});
const mA = (i) => `${(i * 1000).toFixed(1)} mA`;

export const goals = {
  'led-safe'(state) {
    const leds = of(state, 'led');
    if (!leds.length) return fail('Add a battery, a resistor and an LED.');
    const r = settle(state);
    if (r.shorted) return fail('Battery is shorted.');
    if (leds.some((p) => r.parts[p.id].burnt)) return fail('An LED burned out. Use a bigger resistor.');
    const best = leds.map((p) => r.parts[p.id].i).find((i) => i >= 0.005 && i <= 0.02);
    if (best) return pass(`LED runs at ${mA(best)}.`);
    return fail(`LED current is ${mA(r.parts[leds[0].id].i)}. Aim for 5 to 20 mA, and check the switch and LED direction.`);
  },

  'divider-3v3'(state) {
    const bats = of(state, 'battery').filter((b) => Math.abs(b.v - 9) < 0.05);
    if (!bats.length) return fail('Use a 9 V battery.');
    const r = settle(state, 1, 0.2);
    if (r.shorted) return fail('Battery is shorted.');
    const net = netlist(state);
    const at = (p, t) => net.node[net.index.get(`${p.id}:${t}`)];
    const legs = []; // resistive legs as [nodeA, nodeB, amps]
    for (const p of state.parts) {
      const x = r.parts[p.id];
      if (p.type === 'resistor') legs.push([at(p, 0), at(p, 1), x.i]);
      if (p.type === 'pot') legs.push([at(p, 0), at(p, 1), x.into[0]], [at(p, 1), at(p, 2), -x.into[2]]);
    }
    let seen = null;
    for (const b of bats) {
      const gnd = r.parts[b.id].pins[1];
      for (const p of state.parts) {
        if (p.type !== 'resistor' && p.type !== 'pot') continue;
        for (let t = 0; t < r.parts[p.id].pins.length; t++) {
          const n = at(p, t);
          const live = legs.filter((l) => l[0] !== l[1] && (l[0] === n || l[1] === n) && Math.abs(l[2]) > 1e-5);
          if (n === at(b, 0) || n === at(b, 1) || live.length < 2) continue;
          const v = r.parts[p.id].pins[t] - gnd;
          if (Math.abs(v - 3.3) <= 0.165) return pass(`Divider output is ${v.toFixed(2)} V.`);
          seen = v;
        }
      }
    }
    return fail(seen == null ? 'Put two resistances in series across the battery and tap the point between them.'
      : `The tap is at ${seen.toFixed(2)} V. You need 3.14 to 3.47 V.`);
  },

  'rc-1s'(state) {
    const caps = of(state, 'capacitor');
    if (!caps.length || !of(state, 'resistor').length + !of(state, 'pot').length > 1) return fail('Charge a capacitor through a resistor from the battery.');
    const s = closed(state);
    const sim = createSim({ h: 0.002 });
    const trace = [];
    let shorted = false;
    for (let k = 0; k < 500; k++) {
      const r = sim.advance(s, 0.02);
      shorted ||= r.shorted;
      trace.push(caps.map((c) => r.parts[c.id].vNow));
    }
    if (shorted) return fail('Battery is shorted.');
    let measured;
    for (let c = 0; c < caps.length; c++) {
      const end = trace.at(-1)[c];
      if (Math.abs(end) < 1 || Math.abs(end - trace.at(-50)[c]) > 0.02 * Math.abs(end)) continue;
      const tau = (trace.findIndex((row) => row[c] / end >= 0.632) + 1) * 0.02;
      if (tau >= 0.85 && tau <= 1.15) return pass(`Time constant is about ${tau.toFixed(2)} s.`);
      measured = tau;
    }
    return fail(measured == null ? 'The capacitor never settles at a useful voltage. Check the charging path.'
      : `Time constant is ${measured.toFixed(2)} s. Aim for 1 s (tau = R × C).`);
  },

  'pot-dim'(state) {
    const leds = of(state, 'led'), pots = of(state, 'pot');
    if (!leds.length || !pots.length) return fail('You need an LED and a potentiometer.');
    for (const pot of pots) {
      const runs = [0, 0.25, 0.5, 0.75, 1].map((pos) => settle(closed(state, (p) => (p.id === pot.id ? { ...p, pos } : p)), 1, 0.2));
      if (runs.some((r) => r.shorted)) return fail('Turning the knob shorts the battery.');
      if (runs.some((r) => leds.some((l) => r.parts[l.id].burnt || r.parts[l.id].i > 0.03))) {
        return fail('At one end of the knob the LED gets more than 30 mA. Add a series resistor.');
      }
      for (const l of leds) {
        const i = runs.map((r) => r.parts[l.id].i);
        if (Math.max(...i) >= 0.005 && Math.min(...i) <= 0.4 * Math.max(...i)) return pass(`The knob sweeps the LED from ${mA(Math.min(...i))} to ${mA(Math.max(...i))}.`);
      }
    }
    return fail('Turning the knob should take the LED from bright (at least 5 mA) to under half that.');
  },

  'pwm-motor'(state) {
    const motors = of(state, 'motor'), qs = of(state, 'npn'), pwms = of(state, 'pwm');
    if (!motors.length || !qs.length || !pwms.length) return fail('You need a motor, an NPN transistor, a PWM source and a battery.');
    const at = (duty) => settle(closed(state, (p) => (p.type === 'pwm' ? { ...p, duty } : p)), 2, 0.5);
    const lo = at(0.1), hi = at(0.9);
    if (lo.shorted || hi.shorted) return fail('Battery is shorted.');
    if (qs.some((q) => hi.parts[q.id].ib > 0.04)) return fail('Base current is too high. Put a resistor between the PWM output and the base.');
    for (const m of motors) {
      const fast = Math.abs(hi.parts[m.id].omega), slow = Math.abs(lo.parts[m.id].omega);
      const switched = qs.some((q) => hi.parts[q.id].i >= 0.8 * Math.abs(hi.parts[m.id].i));
      if (fast > 60 && fast > 1.8 * slow && switched) return pass(`Duty sets the speed: ${slow.toFixed(0)} to ${fast.toFixed(0)} rad/s.`);
    }
    return fail('Motor speed should follow the PWM duty, with the transistor switching the motor current. Share the grounds.');
  },
};
