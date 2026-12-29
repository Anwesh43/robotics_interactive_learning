import * as THREE from 'three';
import { h } from '../dom.js';
import { JOINTS, HOME, TOOL, fk, ik } from './lib/arm.js';
import { clamp } from './lib/vec.js';
import { num, word, secs, tween } from './lib/script.js';
import { COLOURS as C, box, cyl, ball, floor, mat } from './models.js';
import { slider, buttons, group } from './shell.js';

const CUBE_HOME = [0.6, 0.04, 0.25];
const BIN = { x: -0.1, z: -0.6, half: 0.15 };
const NAMES = JOINTS.map((j) => j.name);

export function buildArm(scene) {
  const pivots = [];
  let parent = scene;
  for (const j of JOINTS) {
    const g = new THREE.Group();
    g.position.set(...j.offset);
    parent.add(g);
    pivots.push(g);
    parent = g;
  }
  cyl(scene, 0.17, 0.08, C.dark, [0, 0.04, 0]);
  const [base, shoulder, elbow, forearm, wrist, tool] = pivots;
  cyl(base, 0.11, 0.13, C.shell, [0, 0.07, 0]);
  for (const [joint, length, r] of [[shoulder, 0.45, 0.055], [elbow, 0.2, 0.048]]) {
    cyl(joint, r * 1.45, 0.17, C.accent, [0, 0, 0], 'z');
    box(joint, [r * 1.8, length, r * 1.5], C.shell, [0, length / 2, 0], 0.035);
  }
  cyl(forearm, 0.042, 0.2, C.shell, [0, 0.1, 0]);
  cyl(forearm, 0.048, 0.04, C.dark, [0, 0.01, 0]);
  cyl(wrist, 0.05, 0.12, C.accent, [0, 0, 0], 'z');
  cyl(wrist, 0.032, 0.08, C.shell, [0, 0.04, 0]);
  box(tool, [0.17, 0.035, 0.07], C.dark, [0, 0.085, 0]);
  const fingers = [-1, 1].map((side) => {
    const f = box(tool, [0.022, 0.11, 0.045], C.metal, [0.065 * side, 0.15, 0], 0.008);
    f.userData.side = side;
    return f;
  });
  return { pivots, tool, fingers };
}

export default {
  id: 'arm',
  title: '6-DOF arm',
  intro: 'Move each joint, or drag the orange target and let inverse kinematics solve for the joints.',
  goal: 'Put the blue cube in the bin. Close the gripper around the cube, carry it over the bin, then open.',
  camera: [1.5, 1.35, 1.35],
  target: [0.1, 0.3, -0.1],
  starter: '# Move above the cube, then work out the rest.\ngrip open\ngoto 0.6 0.3 0.25 1.5\nwait 0.5\nmove base 30 1\nhome\n',
  help: [
    ['move <joint> <deg> [seconds]', `Joints: ${NAMES.join(', ')}.`],
    ['goto <x> <y> <z> [seconds]', 'Put the gripper tip there, pointing down. y is height in metres.'],
    ['grip open|close', 'Close within 6 cm of the cube centre to pick it up.'],
    ['home [seconds]', 'Return to the ready pose.'],
    ['wait <seconds>', 'Pause.'],
  ],
  build({ stage, solved, stop }) {
    const { scene } = stage;
    floor(scene, 3);
    const arm = buildArm(scene);
    const bin = new THREE.Group();
    bin.position.set(BIN.x, 0, BIN.z);
    scene.add(bin);
    const binColour = mat(0x4b5866);
    box(bin, [0.32, 0.015, 0.32], binColour, [0, 0.008, 0], 0.004);
    for (const s of [-1, 1]) {
      box(bin, [0.015, 0.13, 0.32], binColour, [s * BIN.half, 0.065, 0], 0.004);
      box(bin, [0.32, 0.13, 0.015], binColour, [0, 0.065, s * BIN.half], 0.004);
    }
    const cube = box(scene, [0.08, 0.08, 0.08], C.blue, CUBE_HOME, 0.008);
    const handle = ball(scene, 0.035, mat(C.accent, { emissive: C.accent, emissiveIntensity: 0.35, transparent: true, opacity: 0.85, depthTest: false }));
    handle.renderOrder = 2;

    let angles = [...HOME], goal = [...HOME], closed = false, held = false, fall = 0, resting = true;
    const target = new THREE.Vector3(...fk(HOME).tip);
    const status = h('p', { class: 'hint', role: 'status' });

    const joints = JOINTS.map((j, i) => slider(j.name, {
      min: j.min, max: j.max, value: HOME[i], unit: '°',
      oninput: (v) => { stop(); goal[i] = v; target.set(...fk(goal).tip); syncTarget(); },
    }));
    const axes = ['x', 'y', 'z'].map((axis) => slider(`target ${axis}`, {
      min: axis === 'y' ? 0.02 : -1, max: axis === 'y' ? 1.1 : 1, step: 0.01, value: target[axis], unit: ' m',
      oninput: (v) => { stop(); target[axis] = v; solve(); },
    }));
    const syncTarget = () => ['x', 'y', 'z'].forEach((a, i) => axes[i].set(target[a]));
    const syncJoints = () => joints.forEach((s, i) => s.set(goal[i]));
    function solve() {
      const r = ik(target.toArray(), goal);
      goal = r.angles;
      status.textContent = r.error > 0.02 ? 'Target is out of reach: showing the closest pose.' : '';
      syncJoints();
    }
    function setGrip(close) {
      closed = close;
      const tip = new THREE.Vector3(...fk(angles).tip);
      if (close && !held && tip.distanceTo(cube.position) < 0.065) { held = true; status.textContent = 'Holding the cube.'; }
      if (!close && held) { held = false; resting = false; fall = 0; status.textContent = ''; }
    }
    const reset = () => { held = false; resting = true; cube.position.set(...CUBE_HOME); cube.rotation.set(0, 0, 0); status.textContent = ''; };
    const goHome = () => { stop(); goal = [...HOME]; target.set(...fk(HOME).tip); syncJoints(); syncTarget(); };
    const overCube = () => { stop(); target.set(cube.position.x, cube.position.y + 0.25, cube.position.z); syncTarget(); solve(); };

    const moveTo = (to, seconds) => {
      const from = [...angles];
      return tween(seconds, (k) => {
        angles = from.map((a, i) => a + (to[i] - a) * k);
        goal = [...angles];
        target.set(...fk(angles).tip);
        syncJoints();
        syncTarget();
      });
    };

    // Dragging the target moves it in the plane facing the camera.
    const host = stage.renderer.domElement.parentElement;
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), pointer = new THREE.Vector2();
    let dragging = false;
    const aim = (e) => {
      const r = stage.renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(pointer, stage.camera);
    };
    const down = (e) => {
      aim(e);
      if (ray.ray.distanceToPoint(handle.position) > 0.08) return;
      stop();
      dragging = true;
      stage.controls.enabled = false;
      plane.setFromNormalAndCoplanarPoint(stage.camera.getWorldDirection(new THREE.Vector3()), handle.position);
    };
    const move = (e) => {
      if (!dragging) return;
      aim(e);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      target.set(clamp(hit.x, -1, 1), clamp(hit.y, 0.02, 1.1), clamp(hit.z, -1, 1));
      syncTarget();
      solve();
    };
    const up = () => { dragging = false; stage.controls.enabled = true; };
    host.addEventListener('pointerdown', down, true);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);

    return {
      nodes: [
        group('Gripper and presets', buttons([['Open gripper', () => setGrip(false)], ['Close gripper', () => setGrip(true)], ['Over the cube', overCube], ['Home', goHome], ['Reset cube', reset]]), status),
        group('Target (inverse kinematics)', h('div', { class: 'controls' }, axes.map((s) => s.el))),
        group('Joints', h('div', { class: 'controls' }, joints.map((s) => s.el))),
      ],
      spec: {
        move: [word('joint', NAMES), num('deg', -180, 180), secs()],
        goto: [num('x', -1.2, 1.2), num('y', 0.02, 1.3), num('z', -1.2, 1.2), secs(1.5)],
        grip: [word('state', ['open', 'close'])],
        home: [secs()],
        wait: [secs()],
      },
      actions: {
        move(name, deg, s) {
          const i = NAMES.indexOf(name), { min, max } = JOINTS[i];
          if (deg < min || deg > max) throw new Error(`${name} only moves from ${min} to ${max} degrees.`);
          return moveTo(angles.map((a, k) => (k === i ? deg : a)), s);
        },
        goto(x, y, z, s) {
          const r = ik([x, y, z], angles);
          if (r.error > 0.02) throw new Error(`(${x}, ${y}, ${z}) is out of reach.`);
          return moveTo(r.angles, s);
        },
        grip(state) { setGrip(state === 'close'); return tween(0.4, () => {}); },
        home: (s) => moveTo(HOME, s),
        wait: (s) => tween(s, () => {}),
      },
      interrupt() { goal = [...angles]; },
      update(dt) {
        angles = angles.map((a, i) => a + clamp(goal[i] - a, -150 * dt, 150 * dt));
        arm.pivots.forEach((p, i) => p.quaternion.setFromAxisAngle(new THREE.Vector3(...JOINTS[i].axis), angles[i] * Math.PI / 180));
        arm.fingers.forEach((f) => {
          const want = f.userData.side * (closed ? (held ? 0.052 : 0.015) : 0.065);
          f.position.x += clamp(want - f.position.x, -0.25 * dt, 0.25 * dt);
        });
        handle.position.copy(target);
        if (held) {
          scene.updateMatrixWorld();
          cube.position.copy(arm.tool.localToWorld(new THREE.Vector3(...TOOL)));
          arm.tool.getWorldQuaternion(cube.quaternion);
        } else if (!resting) {
          const inBin = Math.abs(cube.position.x - BIN.x) < BIN.half && Math.abs(cube.position.z - BIN.z) < BIN.half;
          const rest = inBin ? 0.056 : 0.04;
          fall += 9.81 * dt;
          cube.position.y = Math.max(rest, cube.position.y - fall * dt);
          if (cube.position.y <= rest) {
            resting = true;
            cube.rotation.set(0, cube.rotation.y, 0);
            if (inBin) { status.textContent = 'The cube is in the bin.'; solved('Solved: the cube is in the bin.'); }
          }
        }
      },
      dispose() {
        host.removeEventListener('pointerdown', down, true);
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
      },
    };
  },
};
