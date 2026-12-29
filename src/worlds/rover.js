import * as THREE from 'three';
import { h } from '../dom.js';
import * as rv from './lib/rover.js';
import { num, secs, tween } from './lib/script.js';
import { COLOURS as C, box, cyl, ball, floor, mat } from './models.js';
import { slider, group } from './shell.js';

function buildRover(scene) {
  const g = new THREE.Group();
  scene.add(g);
  box(g, [0.4, 0.11, 0.25], C.shell, [0, 0.13, 0], 0.05);
  box(g, [0.14, 0.03, 0.2], C.accent, [0.11, 0.19, 0]);
  const wheels = [1, -1].map((side) => {
    const w = new THREE.Group();
    w.position.set(0, 0.09, (side * rv.ROVER.base) / 2 - side * 0.015);
    g.add(w);
    cyl(w, 0.09, 0.06, C.dark, [0, 0, 0], 'z');
    box(w, [0.11, 0.025, 0.064], C.metal);
    return w;
  }); // [left (+y of the plane, -z in three), right]
  wheels.reverse();
  ball(g, 0.03, C.metal, [0.16, 0.045, 0]);
  cyl(g, 0.055, 0.06, C.dark, [-0.04, 0.215, 0]);
  cyl(g, 0.04, 0.02, C.blue, [-0.04, 0.255, 0]);
  return { g, wheels };
}

export default {
  id: 'rover',
  title: 'Differential-drive rover',
  intro: 'Set each wheel speed, or drive with the arrow keys or buttons. The red rays are what the lidar sees.',
  goal: 'Drive from the start to the green goal without touching anything, yourself (keys, sliders or script). The go-to-goal autopilot does not count.',
  camera: [-1.2, 6.2, 5.2],
  target: [0, 0, 0.2],
  starter: '# Wheel speeds in m/s, then seconds.\ndrive 0.5 0.5 2\nturn 45\nforward 1\ndrive 0.3 0.6 1\n',
  help: [
    ['drive <left> <right> <seconds>', 'Wheel speeds from -1 to 1 m/s.'],
    ['forward <metres>', 'Straight ahead; negative reverses.'],
    ['turn <deg>', 'Turn on the spot; positive is left.'],
    ['goal', 'Autopilot to the goal using the lidar.'],
    ['reset', 'Back to the start.'],
    ['wait <seconds>', 'Pause.'],
  ],
  build({ stage, solved, stop }) {
    const { scene, camera } = stage;
    const { w, h: depth } = rv.ARENA;
    floor(scene, 10);
    for (const [sx, sz, x, z] of [[w + 0.1, 0.06, 0, depth / 2], [w + 0.1, 0.06, 0, -depth / 2], [0.06, depth, w / 2, 0], [0.06, depth, -w / 2, 0]]) box(scene, [sx, 0.2, sz], C.dark, [x, 0.1, z]);
    for (const o of rv.OBSTACLES) cyl(scene, o.r, 0.4, 0x8997a5, [o.x, 0.2, -o.y]);
    cyl(scene, rv.GOAL.r, 0.01, C.ok, [rv.GOAL.x, 0.006, -rv.GOAL.y]);
    cyl(scene, 0.015, 0.6, C.metal, [rv.GOAL.x, 0.3, -rv.GOAL.y]);
    box(scene, [0.24, 0.14, 0.015], C.ok, [rv.GOAL.x + 0.12, 0.53, -rv.GOAL.y], 0.004);
    const robot = buildRover(scene);
    const dynamic = (points, material, Type) => {
      const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3));
      const o = new Type(geometry, material);
      o.frustumCulled = false;
      scene.add(o);
      return o;
    };
    const rays = dynamic(144, new THREE.LineBasicMaterial({ color: C.bad, transparent: true, opacity: 0.4 }), THREE.LineSegments);
    const trail = dynamic(3000, new THREE.LineBasicMaterial({ color: C.blue }), THREE.Line);

    let pose, speed, auto, collided, assisted, arrived, trailCount, memory;
    let manual = false;
    const keys = new Set();
    const status = h('p', { class: 'hint', role: 'status' });
    const wheels = ['left', 'right'].map((side, i) => slider(`${side} wheel`, {
      min: -1, max: 1, step: 0.05, unit: ' m/s',
      oninput: (v) => { stop(); auto = false; speed[i] = v; },
    }));
    const halt = () => { speed = [0, 0]; auto = false; wheels.forEach((s) => s.set(0)); };
    function reset() {
      pose = { ...rv.START };
      halt();
      collided = assisted = arrived = false;
      trailCount = 0;
      memory = {};
      trail.geometry.setDrawRange(0, 0);
    }
    reset();

    const press = (name, on) => { if (on) { stop(); auto = false; keys.add(name); } else keys.delete(name); };
    const pad = h('div', { class: 'buttons drivepad' }, [['ArrowLeft', 'Turn left'], ['ArrowUp', 'Forward'], ['ArrowDown', 'Back'], ['ArrowRight', 'Turn right']].map(([key, label]) =>
      h('button', { type: 'button', onpointerdown: () => press(key, true), onpointerup: () => press(key, false), onpointerleave: () => press(key, false), onpointercancel: () => press(key, false),
        onkeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(key, true); } }, onkeyup: () => press(key, false) }, label)));
    const onKey = (e) => {
      if (!e.key.startsWith('Arrow') || e.target.closest?.('input, .cm-editor, select, textarea')) return;
      e.preventDefault();
      press(e.key, e.type === 'keydown');
    };
    const clearKeys = () => keys.clear();
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    addEventListener('blur', clearKeys);

    const drivingTask = (seconds, vl, vr) => {
      let t = 0;
      return {
        update(dt) {
          if (collided) throw new Error('The rover hit something. Add "reset" or press Reset.');
          const k = seconds ? Math.min(1, (seconds - t) / dt) : 0;
          t += dt;
          speed = [vl * k, vr * k];
          return t >= seconds - 1e-9;
        },
      };
    };

    return {
      nodes: [
        group('Drive', h('div', { class: 'controls' }, wheels.map((s) => s.el)), pad,
          h('div', { class: 'buttons' },
            h('button', { onclick: () => { stop(); halt(); auto = true; assisted = true; memory = {}; } }, 'Go to goal'),
            h('button', { onclick: () => { stop(); halt(); } }, 'Stop wheels'),
            h('button', { onclick: () => { stop(); reset(); } }, 'Reset')),
          status),
      ],
      spec: {
        drive: [num('left', -1, 1), num('right', -1, 1), num('seconds', 0, 60)],
        forward: [num('metres', -8, 8)],
        turn: [num('deg', -720, 720)],
        goal: [],
        reset: [],
        wait: [secs()],
      },
      actions: {
        drive: (l, r, s) => drivingTask(s, l, r),
        forward: (m) => drivingTask(Math.abs(m) / 0.5, 0.5 * Math.sign(m), 0.5 * Math.sign(m)),
        turn(deg) {
          const v = 0.25 * Math.sign(deg);
          return drivingTask(Math.abs(deg * Math.PI / 180) * rv.ROVER.base / 0.5, -v, v);
        },
        goal() {
          auto = assisted = true;
          memory = {};
          let t = 0;
          return { update(dt) { t += dt; if (t > 40 || collided) throw new Error('The autopilot could not reach the goal.'); return !auto; } };
        },
        reset,
        wait: (s) => { speed = [0, 0]; return tween(s, () => {}); },
      },
      interrupt: halt,
      update(dt) {
        const scan = rv.lidar(pose);
        let [vl, vr] = speed;
        manual = keys.size > 0;
        if (manual) {
          const v = 0.7 * (keys.has('ArrowUp') - keys.has('ArrowDown'));
          const turn = 0.3 * (keys.has('ArrowLeft') - keys.has('ArrowRight'));
          [vl, vr] = [v - turn, v + turn];
        } else if (auto) {
          const c = rv.goToGoal(pose, rv.GOAL, scan, memory);
          [vl, vr] = [c.vl, c.vr];
          if (c.done) auto = false;
        }
        if (collided) [vl, vr] = [0, 0];
        const next = rv.drive(pose, vl, vr, dt);
        if (rv.collides(next)) { collided = true; halt(); }
        else {
          const moved = Math.hypot(next.x - pose.x, next.y - pose.y);
          pose = next;
          if (moved > 0 && trailCount < 3000) {
            const last = trail.geometry.attributes.position;
            if (!trailCount || Math.hypot(last.getX(trailCount - 1) - pose.x, last.getZ(trailCount - 1) + pose.y) > 0.04) {
              last.setXYZ(trailCount++, pose.x, 0.012, -pose.y);
              last.needsUpdate = true;
              trail.geometry.setDrawRange(0, trailCount);
            }
          }
        }
        robot.g.position.set(pose.x, 0, -pose.y);
        robot.g.rotation.y = pose.th;
        robot.wheels[0].rotation.z -= (vl * dt) / 0.09;
        robot.wheels[1].rotation.z -= (vr * dt) / 0.09;
        const points = rays.geometry.attributes.position;
        scan.forEach((s, i) => {
          const a = pose.th + s.angle;
          points.setXYZ(i * 2, pose.x, 0.255, -pose.y);
          points.setXYZ(i * 2 + 1, pose.x + s.range * Math.cos(a), 0.255, -(pose.y + s.range * Math.sin(a)));
        });
        points.needsUpdate = true;
        // Keep the whole arena visible on narrow screens.
        const zoom = Math.min(1, camera.aspect / 1.15);
        if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }

        const away = Math.hypot(rv.GOAL.x - pose.x, rv.GOAL.y - pose.y);
        if (away < rv.GOAL.r && !arrived && !collided) {
          arrived = true;
          if (!assisted) solved('Solved: you reached the goal without a collision.');
        }
        const text = collided ? 'Collision. Press Reset to try again.'
          : arrived ? (assisted ? 'At the goal. The autopilot was used, so reset and drive it yourself for the challenge.' : 'At the goal with no collision.')
          : `Distance to goal ${away.toFixed(1)} m.`;
        if (status.textContent !== text) status.textContent = text;
      },
      dispose() {
        removeEventListener('keydown', onKey);
        removeEventListener('keyup', onKey);
        removeEventListener('blur', clearKeys);
      },
    };
  },
};
