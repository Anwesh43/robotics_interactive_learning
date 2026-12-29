// Nodal analysis with Norton-equivalent sources. Backward Euler for capacitors,
// Newton iteration with junction-voltage limiting for LEDs and transistors. No DOM.
import { netlist } from './model.js';

const GMIN = 1e-9;
const VT = 0.02585;
export const BATTERY_R = 0.5;
export const SHORT_AMPS = 1.5;
const PWM_R = 50;
export const MOTOR = { ke: 0.02, j: 4e-6, b: 2e-5 };
export const LED_VF = { red: 2.0, yellow: 2.1, green: 2.2, blue: 3.0 }; // at 10 mA
const LED_NVT = 2 * VT;
const NPN = { is: 1e-14, bf: 100, br: 2 };

const exp = (x) => Math.exp(Math.min(x, 80));

function pnjlim(v, old, nvt, is) {
  const crit = nvt * Math.log(nvt / (Math.SQRT2 * is));
  if (v <= crit || Math.abs(v - old) <= 2 * nvt) return v;
  if (old <= 0) return nvt * Math.log(v / nvt);
  const arg = 1 + (v - old) / nvt;
  return arg > 0 ? old + nvt * Math.log(arg) : crit;
}

function gauss(A, z) {
  const n = z.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [z[c], z[p]] = [z[p], z[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      z[r] -= f * z[c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = z[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;
}

/**
 * createSim().advance(state, seconds) -> result
 * result.parts[id] = {v, i, p, pins: [volts], into: [amps into each terminal], omega?, ib?, burnt?}
 * Values are averages over the advanced interval (vNow is instantaneous).
 */
export function createSim({ h = 0.0005 } = {}) {
  let t = 0;
  let mem = new Map();
  const memo = (id) => {
    if (!mem.has(id)) mem.set(id, { vc: 0, omega: 0, angle: 0, vd: 0, vbe: 0, vbc: 0, iavg: 0, over: 0, burnt: false });
    return mem.get(id);
  };

  function step(state, net, v) {
    const { node, count, terms } = net;
    const firstPin = new Map(terms.map((term, i) => [`${term.part.id}:${term.t}`, node[i]]));
    const nodesOf = (p, n) => Array.from({ length: n }, (_, k) => firstPin.get(`${p.id}:${k}`));
    const ref = state.parts.find((p) => p.type === 'battery') || state.parts.find((p) => p.type === 'pwm');
    const ground = ref ? firstPin.get(`${ref.id}:1`) : 0;
    const list = state.parts.map((p) => ({ p, m: memo(p.id), n: nodesOf(p, p.type === 'pot' || p.type === 'npn' ? 3 : 2) }));

    let x = v;
    let converged = false;
    for (let iter = 0; iter < 100 && !converged; iter++) {
      const A = Array.from({ length: count }, () => new Array(count).fill(0));
      const z = new Array(count).fill(0);
      for (let i = 0; i < count; i++) A[i][i] += GMIN;
      if (count) A[ground][ground] += 1;
      let limited = false;
      const G = (a, b, g) => { A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; };
      const I = (from, to, amps) => { z[from] -= amps; z[to] += amps; };

      for (const { p, m, n: [a, b, c] } of list) {
        switch (p.type) {
          case 'resistor': G(a, b, 1 / p.r); break;
          case 'switch': if (p.closed) G(a, b, 100); break;
          case 'pot': G(a, b, 1 / Math.max(p.r * p.pos, 1)); G(b, c, 1 / Math.max(p.r * (1 - p.pos), 1)); break;
          case 'battery': G(a, b, 1 / BATTERY_R); I(b, a, p.v / BATTERY_R); break;
          case 'pwm': G(a, b, 1 / PWM_R); I(b, a, pwmLevel(p, t) / PWM_R); break;
          case 'capacitor': G(a, b, p.c / h); I(b, a, (p.c / h) * m.vc); break;
          case 'motor': G(a, b, 1 / p.r); I(b, a, (MOTOR.ke * m.omega) / p.r); break;
          case 'led': {
            if (m.burnt) break;
            const is = ledIs(p);
            const raw = x[a] - x[b];
            const vd = pnjlim(raw, m.vd, LED_NVT, is);
            if (Math.abs(vd - raw) > 1e-6) limited = true;
            m.vd = vd;
            const e = exp(vd / LED_NVT);
            const g = (is / LED_NVT) * e + GMIN;
            G(a, b, g);
            I(a, b, is * (e - 1) + GMIN * vd - g * vd);
            break;
          }
          case 'npn': { // a = collector, b = base, c = emitter
            const rawBe = x[b] - x[c], rawBc = x[b] - x[a];
            const vbe = pnjlim(rawBe, m.vbe, VT, NPN.is), vbc = pnjlim(rawBc, m.vbc, VT, NPN.is);
            if (Math.abs(vbe - rawBe) > 1e-6 || Math.abs(vbc - rawBc) > 1e-6) limited = true;
            m.vbe = vbe; m.vbc = vbc;
            const { ic, ib } = npn(vbe, vbc);
            const ef = (NPN.is / VT) * exp(vbe / VT), er = (NPN.is / VT) * exp(vbc / VT);
            const dc = [ef, -er * (1 + 1 / NPN.br)], db = [ef / NPN.bf, er / NPN.br];
            const rows = [[a, ic, ...dc], [b, ib, ...db], [c, -ic - ib, -dc[0] - db[0], -dc[1] - db[1]]];
            for (const [k, i0, g1, g2] of rows) {
              A[k][b] += g1 + g2; A[k][c] -= g1; A[k][a] -= g2;
              z[k] -= i0 - g1 * vbe - g2 * vbc;
            }
            G(a, c, GMIN);
            break;
          }
        }
      }
      const next = gauss(A, z);
      converged = !limited && iter > 0 && next.every((value, i) => Math.abs(value - x[i]) < 1e-6);
      x = next;
    }

    const out = {};
    for (const { p, m, n } of list) {
      const pins = n.map((k) => x[k]);
      let vv = pins[0] - pins[1];
      let into;
      const extra = {};
      let i = 0;
      switch (p.type) {
        case 'resistor': i = vv / p.r; break;
        case 'switch': i = p.closed ? vv * 100 : 0; break;
        case 'battery': i = (p.v - vv) / BATTERY_R; into = [-i, i]; break; // i = delivered
        case 'pwm': i = (pwmLevel(p, t) - vv) / PWM_R; into = [-i, i]; break;
        case 'capacitor': i = (p.c / h) * (vv - m.vc); m.vc = vv; break;
        case 'motor':
          i = (vv - MOTOR.ke * m.omega) / p.r;
          m.omega = (m.omega + (h * MOTOR.ke * i) / MOTOR.j) / (1 + (h * MOTOR.b) / MOTOR.j);
          m.angle += m.omega * h;
          extra.omega = m.omega;
          break;
        case 'led':
          i = m.burnt ? 0 : ledIs(p) * (exp(m.vd / LED_NVT) - 1);
          m.iavg += (i - m.iavg) * Math.min(h / 0.05, 1);
          m.over = m.iavg > 0.03 ? m.over + h : 0;
          if (m.over > 0.25) m.burnt = true;
          break;
        case 'pot': {
          const iaw = (pins[0] - pins[1]) / Math.max(p.r * p.pos, 1);
          const iwb = (pins[1] - pins[2]) / Math.max(p.r * (1 - p.pos), 1);
          vv = pins[1] - pins[2]; i = iwb; into = [iaw, iwb - iaw, -iwb];
          break;
        }
        case 'npn': {
          const { ic, ib } = npn(m.vbe, m.vbc);
          vv = pins[0] - pins[2]; i = ic; into = [ic, ib, -ic - ib]; extra.ib = ib;
          break;
        }
      }
      into ||= [i, -i];
      out[p.id] = { v: vv, i, p: vv * i, pins, into, ...extra };
    }
    t += h;
    return { x, out, converged };
  }

  let last = [];
  return {
    get time() { return t; },
    memory: memo,
    reset() { t = 0; mem = new Map(); last = []; },
    forget(id) { mem.delete(id); },
    advance(state, seconds) {
      const net = netlist(state);
      let v = last.length === net.count ? last : new Array(net.count).fill(0);
      const steps = Math.max(1, Math.round(seconds / h));
      const parts = {};
      let shorted = false, converged = true;
      for (let s = 0; s < steps; s++) {
        const r = step(state, net, v);
        v = r.x;
        converged &&= r.converged;
        for (const p of state.parts) {
          const now = r.out[p.id];
          const sum = (parts[p.id] ||= { v: 0, i: 0, p: 0, into: now.into.map(() => 0), pins: now.pins.map(() => 0), ib: 0 });
          sum.v += now.v / steps; sum.i += now.i / steps; sum.p += now.p / steps;
          sum.ib += (now.ib || 0) / steps;
          now.into.forEach((value, k) => { sum.into[k] += value / steps; });
          now.pins.forEach((value, k) => { sum.pins[k] += value / steps; });
          sum.vNow = now.v;
          if (p.type === 'battery' && Math.abs(now.i) > SHORT_AMPS) shorted = true;
        }
      }
      last = v;
      for (const p of state.parts) {
        const m = memo(p.id);
        if (p.type === 'motor') { parts[p.id].omega = m.omega; parts[p.id].angle = m.angle; }
        if (p.type === 'led') parts[p.id].burnt = m.burnt;
      }
      const errors = [];
      if (shorted) errors.push('Battery is shorted');
      if (state.parts.some((p) => p.type === 'led' && parts[p.id].burnt)) errors.push('An LED burned out: add more resistance, then replace it');
      else if (state.parts.some((p) => p.type === 'led' && parts[p.id].i > 0.03)) errors.push('LED current is above 30 mA');
      if (!converged) errors.push("The simulation can't settle on this circuit");
      return { parts, errors, shorted, wires: wireCurrents(state, net, parts) };
    },
  };
}

export const pwmLevel = (p, t) => ((t * p.f + 1e-9) % 1 < p.duty ? p.v : 0);
const ledIs = (p) => 0.01 * Math.exp(-(LED_VF[p.color] || 2) / LED_NVT);
function npn(vbe, vbc) {
  const f = NPN.is * (exp(vbe / VT) - 1), r = NPN.is * (exp(vbc / VT) - 1);
  return { ic: f - r - r / NPN.br, ib: f / NPN.bf + r / NPN.br };
}

/** Current in each wire (positive from a to b), from a spanning tree of each net. */
function wireCurrents(state, net, parts) {
  const adj = net.terms.map(() => []);
  net.edges.forEach((e) => { adj[e.a].push([e.b, e]); adj[e.b].push([e.a, e]); });
  const seen = new Set(), flow = {};
  const visit = (n) => {
    seen.add(n);
    let need = parts[net.terms[n].part.id].into[net.terms[n].t]; // drawn out of the net here and below
    for (const [m, e] of adj[n]) {
      if (seen.has(m)) continue;
      const sub = visit(m);
      if (e.wire) flow[e.wire] = e.a === n ? sub : -sub;
      need += sub;
    }
    return need;
  };
  net.terms.forEach((_, i) => { if (!seen.has(i)) visit(i); });
  return flow;
}

/** Fresh run for checks: returns the result averaged over the last `window` seconds. */
export function settle(state, seconds = 2, window = 0.5, h = 0.001) {
  const sim = createSim({ h });
  const lead = sim.advance(state, seconds - window);
  const result = sim.advance(state, window);
  result.shorted ||= lead.shorted;
  return result;
}
