// The arm from the robot worlds, reaching for the pointer with the same inverse kinematics.
import * as THREE from 'three';
import { createStage } from '../stage.js';
import { calm } from '../motion.js';
import { buildArm } from '../worlds/arm.js';
import { JOINTS, HOME, ik } from '../worlds/lib/arm.js';
import { DEG, lerp, clamp } from '../worlds/lib/vec.js';

export function mountArm(el, hero) {
  const stage = createStage(el, { position: [0.1, 0.75, 2.5], target: [0.02, 0.52, 0], background: null, pauseOffscreen: true });
  stage.controls.enabled = false;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  stage.scene.add(ground);

  const { pivots } = buildArm(stage.scene);
  const axes = JOINTS.map((j) => new THREE.Vector3(...j.axis));
  const show = (angles) => angles.forEach((a, i) => pivots[i].quaternion.setFromAxisAngle(axes[i], a * DEG));

  let angles = ik([-0.45, 0.75, 0.3], HOME, { down: false }).angles;
  show(angles);
  if (calm()) return stage.dispose;

  let pointer = null;
  const move = (e) => {
    const r = el.getBoundingClientRect();
    pointer = [
      clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -0.75, 0.75),
      clamp(1.25 - ((e.clientY - r.top) / r.height) * 1.2, 0.2, 1.05),
      0.35,
    ];
  };
  const leave = () => { pointer = null; };
  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerleave', leave);

  const at = [-0.45, 0.75, 0.3];
  stage.onTick((dt, t) => {
    const goal = pointer ?? [Math.sin(t * 0.5) * 0.5, 0.7 + Math.sin(t) * 0.14, 0.35];
    const k = 1 - Math.exp(-dt * 4);
    goal.forEach((g, i) => { at[i] = lerp(at[i], g, k); });
    const next = ik(at, angles, { down: false, iterations: 8 }).angles;
    angles = angles.map((a, i) => lerp(a, next[i], 1 - Math.exp(-dt * 9)));
    show(angles);
  });
  return () => {
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', leave);
    stage.dispose();
  };
}
