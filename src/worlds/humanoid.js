import * as THREE from 'three';
import { h } from '../dom.js';
import * as hum from './lib/humanoid.js';
import { num, word, secs, tween } from './lib/script.js';
import { COLOURS as C, box, cyl, ball, floor, mat } from './models.js';
import { slider, buttons, group } from './shell.js';

const NAMES = Object.keys(hum.JOINTS);
const POSES = Object.keys(hum.PRESETS);
const HOLD = 3;

function buildBody(scene) {
  const g = Object.fromEntries(hum.LINKS.map((l) => { const x = new THREE.Group(); scene.add(x); return [l.name, x]; }));
  box(g.pelvis, [0.28, 0.14, 0.17], C.dark, [0, 0.01, 0], 0.05);
  cyl(g.torso, 0.07, 0.1, C.metal, [0, 0.02, 0]);
  box(g.torso, [0.38, 0.36, 0.22], C.shell, [0, 0.25, 0], 0.09);
  box(g.torso, [0.16, 0.08, 0.02], C.blue, [0, 0.3, 0.11]);
  cyl(g.head, 0.045, 0.07, C.metal, [0, 0.01, 0]);
  box(g.head, [0.22, 0.19, 0.2], C.shell, [0, 0.14, 0], 0.08);
  box(g.head, [0.17, 0.06, 0.02], C.dark, [0, 0.15, 0.095]);
  for (const x of [-0.04, 0.04]) ball(g.head, 0.012, mat(C.accent, { emissive: C.accent }), [x, 0.15, 0.108]);
  for (const s of ['l', 'r']) {
    ball(g[`${s}_upperarm`], 0.07, C.accent);
    cyl(g[`${s}_upperarm`], 0.045, 0.22, C.shell, [0, -0.14, 0]);
    ball(g[`${s}_forearm`], 0.048, C.dark);
    cyl(g[`${s}_forearm`], 0.04, 0.2, C.shell, [0, -0.12, 0]);
    box(g[`${s}_forearm`], [0.06, 0.09, 0.07], C.dark, [0, -0.27, 0], 0.025);
    ball(g[`${s}_thigh`], 0.07, C.accent);
    cyl(g[`${s}_thigh`], 0.06, 0.32, C.shell, [0, -0.2, 0]);
    ball(g[`${s}_shin`], 0.058, C.dark);
    cyl(g[`${s}_shin`], 0.048, 0.34, C.shell, [0, -0.2, 0]);
    ball(g[`${s}_foot`], 0.042, C.accent);
    box(g[`${s}_foot`], [0.14, 0.05, 0.24], C.dark, [0, -0.045, 0.04], 0.015);
  }
  return g;
}

export default {
  id: 'humanoid',
  title: 'Humanoid',
  intro: 'The dot on the floor is the centre of mass projected down. It must stay inside the green outline (the support polygon) or the robot would tip over.',
  goal: 'Stand on the right leg, left foot clear of the floor and centre of mass supported, for 3 seconds. The balance preset shows how on the other leg.',
  camera: [1.7, 1.4, 2.6],
  target: [0, 0.75, 0],
  starter: 'pose squat\nwait 0.5\npose stand\npose wave\nwait 2\npose balance\nwait 2\npose stand\nwalk 4\npose stand\n',
  help: [
    ['pose <name> [seconds]', `Names: ${POSES.join(', ')}.`],
    ['move <joint> <deg> [seconds]', 'Joints are named as on the sliders, for example r_knee.'],
    ['walk <seconds>', 'Walking gait.'],
    ['wait <seconds>', 'Pause.'],
  ],
  build({ stage, solved, stop }) {
    const { scene, camera, controls } = stage;
    const ground = floor(scene, 30);
    ground.grid.position.y = 0.001;
    const body = buildBody(scene);
    const comBall = ball(scene, 0.035, mat(C.ok, { depthTest: false, transparent: true, opacity: 0.9 }));
    const comDot = cyl(scene, 0.03, 0.004, mat(C.ok));
    comBall.renderOrder = comDot.renderOrder = 3;
    const line = (colour, n) => {
      const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const l = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: colour, depthTest: false, transparent: true }));
      l.frustumCulled = false;
      l.renderOrder = 2;
      scene.add(l);
      return l;
    };
    const plumb = line(C.dark, 2), outline = line(C.ok, 10);

    let pose = { ...hum.PRESETS.stand }, anchor = hum.startAnchor(), anim = null, clock = 0, held = 0, won = false;
    const status = h('p', { class: 'hint', role: 'status' });
    const sliders = Object.fromEntries(NAMES.map((n) => [n, slider(n.replaceAll('_', ' '), {
      min: hum.JOINTS[n][0], max: hum.JOINTS[n][1], value: pose[n], unit: '°',
      oninput: (v) => { stop(); anim = null; pose[n] = v; },
    })]));
    const sync = () => NAMES.forEach((n) => sliders[n].set(pose[n]));
    sync();
    const blendTo = (to, seconds) => { const from = { ...pose }; return tween(seconds, (k) => { pose = hum.blend(from, to, k); sync(); }); };
    const moving = (seconds, fn) => { let t = 0; const from = { ...pose }; return { update(dt) { t += dt; pose = hum.blend(from, fn(t), Math.min(t / 0.5, 1)); sync(); return t >= seconds; } }; };
    let task = null;
    const apply = (name) => {
      stop();
      anim = null;
      if (name === 'stand') anchor = hum.startAnchor();
      if (name === 'wave') anim = moving(Infinity, hum.waving);
      else if (name === 'walk') anim = moving(Infinity, hum.gait);
      else task = blendTo(hum.PRESETS[name], 1.2);
    };
    const groups = [['Trunk', (n) => !/^[lr]_/.test(n)], ['Left side', (n) => n.startsWith('l_')], ['Right side', (n) => n.startsWith('r_')]];

    return {
      nodes: [
        group('Presets', buttons([...POSES, 'walk'].map((p) => [p === 'balance' ? 'balance on left leg' : p, () => apply(p)])), status),
        group('Joints', ...groups.map(([title, match], i) => h('details', { open: i === 2 }, h('summary', {}, title), h('div', { class: 'controls' }, NAMES.filter(match).map((n) => sliders[n].el))))),
      ],
      spec: {
        pose: [word('name', POSES), secs(1.2)],
        move: [word('joint', NAMES), num('deg', -180, 180), secs()],
        walk: [num('seconds', 0, 60)],
        wait: [secs()],
      },
      actions: {
        pose: (name, s) => (name === 'wave' ? moving(Math.max(s, 2), hum.waving) : blendTo(hum.PRESETS[name], s)),
        move(name, deg, s) {
          const [min, max] = hum.JOINTS[name];
          if (deg < min || deg > max) throw new Error(`${name} only moves from ${min} to ${max} degrees.`);
          return blendTo({ ...pose, [name]: deg }, s);
        },
        walk: (s) => moving(s, hum.gait),
        wait: (s) => tween(s, () => {}),
      },
      interrupt() { anim = null; task = null; },
      update(dt) {
        anim?.update(dt);
        if (task?.update(dt)) task = null;
        const placed = hum.ground(pose, anchor);
        anchor = placed.anchor;
        for (const [name, t] of Object.entries(placed.links)) {
          body[name].position.set(...t.p);
          body[name].quaternion.set(t.q[1], t.q[2], t.q[3], t.q[0]);
        }
        const b = hum.balance(placed.links);
        const [x, y, z] = b.com;
        comBall.position.set(x, y, z);
        comDot.position.set(x, 0.006, z);
        plumb.geometry.attributes.position.array.set([x, y, z, x, 0.006, z]);
        plumb.geometry.attributes.position.needsUpdate = true;
        const loop = [...b.polygon, b.polygon[0]].flatMap(([px, pz]) => [px, 0.008, pz]);
        outline.geometry.attributes.position.array.set(loop);
        outline.geometry.attributes.position.needsUpdate = true;
        outline.geometry.setDrawRange(0, b.polygon.length + 1);
        const colour = b.stable ? C.ok : C.bad;
        for (const o of [comBall, comDot, outline]) o.material.color.setHex(colour);

        // Keep the camera with the robot as it walks.
        const shift = new THREE.Vector3((x - controls.target.x) * Math.min(1, 3 * dt), 0, (z - controls.target.z) * Math.min(1, 3 * dt));
        controls.target.add(shift);
        camera.position.add(shift);

        const onRight = b.stable && !anim && b.feet.l > 0.04 && b.feet.r < 0.01;
        held = onRight ? held + dt : 0;
        if (held >= HOLD && !won) { won = true; solved('Solved: you balanced on the right leg for 3 seconds.'); }
        clock += dt;
        if (clock < 0.15) return;
        clock = 0;
        status.textContent = `${b.stable ? 'Centre of mass is supported.' : 'Would tip over: centre of mass is outside the support polygon.'}`
          + (held ? ` Right-leg balance: ${Math.min(held, HOLD).toFixed(1)} of ${HOLD} s.` : '');
      },
    };
  },
};
