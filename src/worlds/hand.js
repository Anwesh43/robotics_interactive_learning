import * as THREE from 'three';
import { h } from '../dom.js';
import { FINGERS, PRESETS, COUNT, BALL, FINGER_RADIUS, fingerPoints, advance, isHeld } from './lib/hand.js';
import { num, word, secs, tween } from './lib/script.js';
import { COLOURS as C, box, cyl, ball, floor, mat, mesh } from './models.js';
import { slider, buttons, group } from './shell.js';

const WRIST_Y = 0.5;
const UP = new THREE.Vector3(0, 1, 0);
const BALL_HOME = [BALL.centre[0], BALL.centre[1] + WRIST_Y, BALL.centre[2]];
const POSES = [...Object.keys(PRESETS), 'count'];

export default {
  id: 'hand',
  title: 'Five-finger hand',
  intro: 'Curl, spread and oppose the fingers. A curling finger stops when it touches the ball.',
  goal: 'Grasp the ball so that the thumb opposes at least two fingers, and hold it for one second.',
  camera: [0.75, 1.25, 1.55],
  target: [0, 0.75, 0],
  starter: 'pose open\nwait 0.5\npose point\nwait 0.5\npose peace\nwait 0.5\npose count\npose open\n# Now try to hold the ball.\n',
  help: [
    ['pose <name> [seconds]', `Names: ${POSES.join(', ')}.`],
    ['curl <finger> <0..1> [seconds]', `Fingers: ${FINGERS.join(', ')}, all.`],
    ['spread <0..1> [seconds]', 'Fan the fingers apart.'],
    ['thumb <0..1> [seconds]', 'Thumb opposition: 1 swings it across the palm.'],
    ['wrist flex|roll <deg> [seconds]', 'Tilt or turn the whole hand.'],
    ['reset', 'Put the ball back on its stand.'],
    ['wait <seconds>', 'Pause.'],
  ],
  build({ stage, solved, stop }) {
    const { scene } = stage;
    floor(scene, 3);
    cyl(scene, 0.13, 0.05, C.dark, [0, 0.025, 0]);
    cyl(scene, 0.075, 0.42, C.shell, [0, 0.24, 0]);
    const wrist = new THREE.Group();
    wrist.position.y = WRIST_Y;
    scene.add(wrist);
    ball(wrist, 0.085, C.accent);
    box(wrist, [0.37, 0.3, 0.08], C.shell, [0, 0.19, -0.012], 0.05);
    box(wrist, [0.24, 0.09, 0.09], C.dark, [0, 0.07, -0.012], 0.03);
    const pad = mat(C.dark);
    const fingers = FINGERS.map((name) => {
      const segments = [0, 1, 2].map((i) => mesh(wrist, new THREE.CylinderGeometry(FINGER_RADIUS * 0.82, FINGER_RADIUS * 0.9, 1, 20), C.shell));
      const knuckles = [0, 1, 2, 3].map((i) => ball(wrist, FINGER_RADIUS * (i === 3 ? 0.95 : 1), i === 3 ? pad : C.metal));
      return { name, segments, knuckles };
    });
    const orb = ball(scene, BALL.radius, mat(C.blue, { roughness: 0.35 }), BALL_HOME);
    const stand = cyl(scene, 0.015, BALL_HOME[1] - BALL.radius, C.metal, [0, (BALL_HOME[1] - BALL.radius) / 2, BALL_HOME[2]]);

    let pose = { ...PRESETS.open, wristFlex: 0, wristRoll: 0 };
    let want = { ...pose };
    let held = false, heldFor = 0, mode = 'stand', fall = 0, counting = null;
    const status = h('p', { class: 'hint', role: 'status' });

    const controls = {};
    const bind = (key, label, min = 0, max = 1, step = 0.01, unit = '') => {
      controls[key] = slider(label, { min, max, step, unit, value: want[key], oninput: (v) => { stop(); counting = null; want[key] = v; } });
      return controls[key].el;
    };
    const sync = () => Object.entries(controls).forEach(([k, s]) => s.set(want[k]));
    const apply = (name) => { counting = name === 'count' ? 0 : null; if (name !== 'count') Object.assign(want, PRESETS[name]); sync(); };
    const reset = () => { scene.attach(orb); orb.position.set(...BALL_HOME); orb.rotation.set(0, 0, 0); mode = 'stand'; held = false; heldFor = 0; };

    const change = (values, seconds) => {
      const from = { ...want };
      return tween(seconds, (k) => {
        for (const [key, v] of Object.entries(values)) want[key] = from[key] + (v - from[key]) * k;
        sync();
      });
    };
    const sequence = (tasks) => ({ update(dt) { if (tasks[0]?.().update(dt)) tasks.shift(); return !tasks.length; } });
    const lazy = (make) => { let task; return () => (task ??= make()); };

    return {
      nodes: [
        group('Presets', buttons([...POSES.map((p) => [p, () => { stop(); apply(p); }]), ['Reset ball', reset]]), status),
        group('Fingers', h('div', { class: 'controls' }, FINGERS.map((f) => bind(f, `${f} curl`)), bind('spread', 'spread'), bind('opposition', 'thumb opposition'))),
        group('Wrist', h('div', { class: 'controls' }, bind('wristFlex', 'flex', -60, 60, 1, '°'), bind('wristRoll', 'roll', -90, 90, 1, '°'))),
      ],
      spec: {
        pose: [word('name', POSES), secs(0.8)],
        curl: [word('finger', [...FINGERS, 'all']), num('amount', 0, 1), secs(0.6)],
        spread: [num('amount', 0, 1), secs(0.5)],
        thumb: [num('amount', 0, 1), secs(0.5)],
        wrist: [word('axis', ['flex', 'roll']), num('deg', -90, 90), secs()],
        reset: [],
        wait: [secs()],
      },
      actions: {
        pose(name, s) {
          counting = null;
          if (name !== 'count') return sequence([lazy(() => change(PRESETS[name], s)), lazy(() => tween(0.3, () => {}))]);
          return sequence(COUNT.flatMap((p) => [lazy(() => change(p, 0.4)), lazy(() => tween(Math.max(s, 0.5), () => {}))]));
        },
        curl: (finger, v, s) => change(Object.fromEntries((finger === 'all' ? FINGERS : [finger]).map((f) => [f, v])), s),
        spread: (v, s) => change({ spread: v }, s),
        thumb: (v, s) => change({ opposition: v }, s),
        wrist: (axis, v, s) => change({ [axis === 'flex' ? 'wristFlex' : 'wristRoll']: axis === 'flex' ? Math.max(-60, Math.min(60, v)) : v }, s),
        reset,
        wait: (s) => tween(s, () => {}),
      },
      interrupt() { counting = null; },
      update(dt) {
        if (counting != null) {
          counting += dt;
          Object.assign(want, COUNT[Math.floor(counting) % COUNT.length]);
          sync();
        }
        for (const key of ['wristFlex', 'wristRoll']) pose[key] += Math.max(-90 * dt, Math.min(90 * dt, want[key] - pose[key]));
        wrist.rotation.set(pose.wristFlex * Math.PI / 180, pose.wristRoll * Math.PI / 180, 0, 'YXZ');
        scene.updateMatrixWorld();
        const local = mode === 'falling' ? null : { centre: wrist.worldToLocal(orb.getWorldPosition(new THREE.Vector3())).toArray(), radius: BALL.radius };
        const next = advance(pose, want, 1.6 * dt, local);
        pose = next.pose;
        for (const f of fingers) {
          const points = fingerPoints(f.name, pose).map((p) => new THREE.Vector3(...p));
          points.forEach((p, i) => f.knuckles[i].position.copy(p));
          f.segments.forEach((seg, i) => {
            const d = points[i + 1].clone().sub(points[i]);
            seg.scale.y = d.length();
            seg.position.copy(points[i]).addScaledVector(d, 0.5);
            seg.quaternion.setFromUnitVectors(UP, d.normalize());
          });
        }
        const grip = isHeld(next.contacts);
        if (grip && !held) { held = true; mode = 'held'; wrist.attach(orb); }
        if (!grip && held) { held = false; mode = 'falling'; fall = 0; scene.attach(orb); }
        if (mode === 'falling') {
          fall += 9.81 * dt;
          orb.position.y = Math.max(BALL.radius, orb.position.y - fall * dt);
          // Beside the foot of the stand once it lands, not inside the arm.
          orb.position.z += dt * (orb.position.y > BALL.radius ? 0.35 : 0);
        }
        stand.visible = mode === 'stand';
        heldFor = held ? heldFor + dt : 0;
        if (heldFor > 1 && heldFor - dt <= 1) solved('Solved: the ball is held by an opposing grip.');
        const text = `Touching the ball: ${next.contacts.join(', ') || 'nothing'}.${held ? ' Holding it.' : ''}`;
        if (status.textContent !== text) status.textContent = text;
      },
    };
  },
};
