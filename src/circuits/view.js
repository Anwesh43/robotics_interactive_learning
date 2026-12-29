// three.js side of the bench: board, part models, wires and pointer picking.
import * as THREE from 'three';
import { createStage } from '../stage.js';
import { BOARD, TYPES, pinPos } from './model.js';

const WIRE_COLORS = [0x1d5fd1, 0xc2410c, 0x0b7350, 0x7c3aed, 0x334155];
const LED_HEX = { red: 0xff3b30, yellow: 0xffc400, green: 0x22c55e, blue: 0x3b82f6 };

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
const box = (w, ht, d, color, x, y, z) => mesh(new THREE.BoxGeometry(w, ht, d), mat(color), x, y, z);
function cyl(r, len, color, x, y, z, axis, extra) {
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 24), mat(color, extra), x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

function canvasSprite(width, height, draw, sx, sy) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  draw(c.getContext('2d'));
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
  s.scale.set(sx, sy, 1);
  s.renderOrder = 2;
  s.raycast = () => {};
  return s;
}
const label = (text, scale = 1) => canvasSprite(256, 64, (g) => {
  g.font = '600 34px "Archivo Variable", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(g.measureText(text).width + 24, 256);
  g.fillStyle = 'rgba(255,255,255,.9)';
  g.fillRect(128 - w / 2, 8, w, 48);
  g.fillStyle = '#16202b';
  g.fillText(text, 128, 34, 240);
}, 2.2 * scale, 0.55 * scale);

export const si = (value, unit) => {
  const a = Math.abs(value);
  if (a < 1e-9) return `0 ${unit}`;
  const [k, p] = a >= 1e6 ? [1e6, 'M'] : a >= 1e3 ? [1e3, 'k'] : a >= 1 ? [1, ''] : a >= 1e-3 ? [1e-3, 'm'] : [1e-6, 'µ'];
  return `${Number((value / k).toPrecision(3))} ${p}${unit}`;
};
export const valueText = (p) => ({
  battery: () => `${p.v} V`,
  resistor: () => si(p.r, 'Ω'),
  led: () => `${p.color} LED`,
  capacitor: () => si(p.c, 'F'),
  switch: () => (p.closed ? 'closed' : 'open'),
  pot: () => `${si(p.r, 'Ω')} at ${Math.round(p.pos * 100)}%`,
  motor: () => 'motor',
  npn: () => 'NPN  C B E',
  pwm: () => `PWM ${Math.round(p.duty * 100)}% ${p.f} Hz`,
})[p.type]();

/** Builds the recognisable body of a part, in local coordinates with pins at y = 0.25. */
function body(p, g) {
  const live = {};
  switch (p.type) {
    case 'battery':
      g.add(cyl(0.38, 0.9, 0x1f2937, 0.12, 0.45, 0, 'x'), cyl(0.385, 0.35, 0xd97706, -0.5, 0.45, 0, 'x'), cyl(0.12, 0.12, 0xcbd5e1, -0.73, 0.45, 0, 'x'));
      break;
    case 'resistor': {
      g.add(cyl(0.23, 1.1, 0xd9b98a, 0, 0.3, 0, 'x'));
      const colors = [0x111111, 0x7c4a21, 0xdc2626, 0xf97316, 0xfacc15, 0x16a34a, 0x2563eb, 0x7c3aed, 0x808080, 0xffffff];
      const exponent = Math.max(Math.floor(Math.log10(p.r)) - 1, 0);
      const digits = Math.round(p.r / 10 ** exponent);
      [Math.floor(digits / 10) % 10, digits % 10, exponent % 10].forEach((d, i) => g.add(cyl(0.245, 0.09, colors[d], -0.3 + i * 0.2, 0.3, 0, 'x')));
      g.add(cyl(0.245, 0.08, 0xc9a227, 0.38, 0.3, 0, 'x'));
      break;
    }
    case 'led': {
      const color = LED_HEX[p.color] || LED_HEX.red;
      const glass = mat(color, { transparent: true, opacity: 0.85, emissive: color, emissiveIntensity: 0 });
      g.add(cyl(0.34, 0.12, color, 0, 0.3, 0), mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 24), glass, 0, 0.52, 0),
        mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.695, 0));
      const hex = `#${color.toString(16).padStart(6, '0')}`;
      const glow = canvasSprite(64, 64, (c) => {
        const grad = c.createRadialGradient(32, 32, 2, 32, 32, 32);
        grad.addColorStop(0, hex); grad.addColorStop(0.35, `${hex}aa`); grad.addColorStop(1, `${hex}00`);
        c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
      }, 2.4, 2.4);
      glow.position.y = 0.65;
      glow.material.opacity = 0;
      g.add(glow);
      live.led = { glass, glow };
      break;
    }
    case 'capacitor':
      g.add(cyl(0.42, 0.85, 0x1e3a8a, 0, 0.62, 0), cyl(0.34, 0.04, 0xcbd5e1, 0, 1.06, 0), box(0.06, 0.8, 0.22, 0xe2e8f0, 0.41, 0.62, 0));
      break;
    case 'switch': {
      g.add(box(1.2, 0.3, 0.6, 0x475569, 0, 0.25, 0));
      const lever = new THREE.Group();
      lever.position.set(0, 0.4, 0);
      lever.add(box(0.14, 0.6, 0.2, p.closed ? 0x0b7350 : 0xb3261e, 0, 0.28, 0));
      lever.rotation.z = p.closed ? -0.55 : 0.55;
      lever.children[0].userData.toggle = true;
      g.add(lever);
      break;
    }
    case 'pot': {
      g.add(box(1, 0.45, 0.7, 0x1d4ed8, 0, 0.35, -0.05));
      const knob = new THREE.Group();
      knob.position.set(0, 0.75, -0.05);
      knob.add(cyl(0.3, 0.35, 0xe2e8f0, 0, 0, 0), box(0.06, 0.04, 0.28, 0x16202b, 0, 0.19, -0.13));
      knob.rotation.y = (0.5 - p.pos) * 4.7;
      g.add(knob);
      break;
    }
    case 'motor': {
      g.add(cyl(0.48, 1, 0x94a3b8, -0.1, 0.62, 0, 'x', { metalness: 0.6 }), cyl(0.4, 0.14, 0x334155, -0.66, 0.62, 0, 'x'));
      const shaft = new THREE.Group();
      shaft.position.set(0.55, 0.62, 0);
      shaft.add(cyl(0.07, 0.5, 0xe2e8f0, 0, 0, 0, 'x'), cyl(0.45, 0.1, 0xf59e0b, 0.28, 0, 0, 'x'), box(0.12, 0.34, 0.12, 0x16202b, 0.29, 0.22, 0));
      g.add(shaft);
      live.shaft = shaft;
      break;
    }
    case 'npn':
      g.add(cyl(0.38, 0.7, 0x111827, 0, 0.62, 0), box(0.76, 0.7, 0.05, 0x374151, 0, 0.62, 0.36));
      break;
    case 'pwm':
      g.add(box(1.3, 0.5, 0.85, 0x0f766e, 0, 0.35, 0));
      [-0.28, 0, 0.28].forEach((x, i) => g.add(box(0.33, 0.05, 0.05, 0xecfeff, x, 0.63, i === 1 ? -0.18 : 0.18)));
      [-0.14, 0.14].forEach((x) => g.add(box(0.05, 0.05, 0.41, 0xecfeff, x, 0.63, 0)));
      break;
  }
  return live;
}

export function createView(el, hooks) {
  const stage = createStage(el, { position: [0, 14, 10], background: 0xdfe5ea });
  const { scene, camera, controls, renderer } = stage;
  const canvas = renderer.domElement;
  controls.maxPolarAngle = 1.35;
  controls.minDistance = 4;
  controls.maxDistance = 70;
  scene.traverse((o) => { if (o.isDirectionalLight) Object.assign(o.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8 }); });

  const board = box(BOARD.x * 2 + 1.6, 0.4, BOARD.z * 2 + 1.6, 0xf4f1e8, 0, -0.2, 0);
  board.receiveShadow = true;
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 12), mat(0x8d99a3, { metalness: 0.4 }), (BOARD.x * 2 + 1) * (BOARD.z * 2 + 1));
  const at = new THREE.Matrix4();
  let n = 0;
  for (let x = -BOARD.x; x <= BOARD.x; x++) for (let z = -BOARD.z; z <= BOARD.z; z++) posts.setMatrixAt(n++, at.makeTranslation(x, 0.04, z));
  scene.add(board, posts);

  const parts = new Map(); // id -> {group, key, live}
  const wires = new Map(); // id -> {tube, curve, dots, phase, key}
  const dotGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: 0xf2a900 }));
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  const drop = (object) => {
    object.traverse((o) => {
      if (o.geometry && o.geometry !== dotGeo) o.geometry.dispose?.();
      [o.material].flat().forEach((m) => { if (m && m !== dotMat) { m.map?.dispose(); m.dispose(); } });
    });
    scene.remove(object);
  };

  function buildPart(p) {
    const group = new THREE.Group();
    const spin = new THREE.Group(); // rotated body; labels stay upright outside it
    spin.rotation.y = (-(p.rot || 0) * Math.PI) / 2;
    const model = new THREE.Group();
  if (p.type === 'battery' || p.type === 'motor') model.scale.setScalar(0.72);
  const live = body(p, model);
  spin.add(model);
  TYPES[p.type].pins.forEach(([x, z]) => {
    const len = Math.hypot(x, z);
    spin.add(cyl(0.045, len, 0x9aa5ad, x / 2, 0.25, z / 2, x ? 'x' : 'z', { metalness: 0.7 }));
  });
    TYPES[p.type].pins.forEach(([x, z], t) => {
      spin.add(mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(t === 0 && ['battery', 'led', 'capacitor', 'motor', 'pwm'].includes(p.type) ? 0xdc2626 : 0xd4a017, { metalness: 0.5 }), x, 0.25, z));
      const hit = mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), x, 0.25, z);
      hit.userData.pin = { p: p.id, t };
      spin.add(hit);
    });
    const name = label(valueText(p));
    name.position.set(0, 1.55, 0);
    group.add(spin, name);
    group.traverse((o) => { o.userData.part = p.id; });
    group.position.set(p.x, 0, p.z);
    scene.add(group);
    return { group, live };
  }

  const pinVector = (p, t) => { const [x, z] = pinPos(p, t); return new THREE.Vector3(x, 0.3, z); };

  /** Make the scene match the state; only changed objects are rebuilt. */
  function sync(state, selected, pending) {
    const seen = new Set();
    for (const p of state.parts) {
      seen.add(p.id);
      const key = JSON.stringify({ ...p, x: 0, z: 0 });
      let item = parts.get(p.id);
      if (item?.key !== key) {
        if (item) drop(item.group);
        parts.set(p.id, (item = { ...buildPart(p), key }));
      }
      item.group.position.set(p.x, 0, p.z);
    }
    for (const [id, item] of parts) if (!seen.has(id)) { drop(item.group); parts.delete(id); }

    const byId = new Map(state.parts.map((p) => [p.id, p]));
    const kept = new Set();
    state.wires.forEach((w, i) => {
      const a = byId.get(w.a.p), b = byId.get(w.b.p);
      if (!a || !b) return;
      kept.add(w.id);
      const from = pinVector(a, w.a.t), to = pinVector(b, w.b.t);
      const key = [...from.toArray(), ...to.toArray(), selected === w.id].join();
      let item = wires.get(w.id);
      if (item?.key === key) return;
      if (item) drop(item.tube);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      mid.y = 1.1 + from.distanceTo(to) * 0.22;
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      const color = selected === w.id ? 0xf2a900 : WIRE_COLORS[Number(w.id.slice(1)) % WIRE_COLORS.length];
      const tube = mesh(new THREE.TubeGeometry(curve, 32, selected === w.id ? 0.11 : 0.065, 8), mat(color));
      tube.userData.wire = w.id;
      const dots = [0, 1, 2].map(() => new THREE.Mesh(dotGeo, dotMat));
      dots.forEach((d) => { d.visible = false; d.raycast = () => {}; tube.add(d); });
      scene.add(tube);
      wires.set(w.id, { tube, curve, dots, key, phase: item?.phase || 0 });
    });
    for (const [id, item] of wires) if (!kept.has(id)) { drop(item.tube); wires.delete(id); }

    const sel = byId.get(selected);
    const pin = pending && byId.get(pending.p);
    ring.visible = !!(pin || sel);
    if (pin) { ring.position.copy(pinVector(pin, pending.t)); ring.scale.setScalar(1); }
    else if (sel) { ring.position.set(sel.x, 0.06, sel.z); ring.scale.setScalar(3.6); }
  }

  function animate(result, dt) {
    for (const [id, { live }] of parts) {
      const r = result?.parts[id];
      if (live.led) {
        const level = r && !r.burnt ? Math.min(Math.max(r.i / 0.02, 0), 1.3) : 0;
        live.led.glass.emissiveIntensity = level * 1.4;
        live.led.glow.material.opacity = Math.min(level, 1) * 0.85;
        if (r?.burnt) live.led.glass.color.setHex(0x3f3f46);
      }
      // shown 20 times slower than real so direction and speed stay visible
      if (live.shaft && r) live.shaft.rotation.x += r.omega * dt * 0.05;
    }
    for (const [id, w] of wires) {
      const i = result?.wires[id] || 0;
      const flowing = Math.abs(i) > 2e-5;
      if (flowing) w.phase = (w.phase + dt * Math.sign(i) * (0.1 + 0.25 * Math.log10(1 + Math.abs(i) * 1000)) + 1) % 1;
      w.dots.forEach((d, k) => { d.visible = flowing; if (flowing) w.curve.getPointAt((w.phase + k / 3) % 1, d.position); });
    }
  }

  // Camera
  const direction = new THREE.Vector3(0, 0.82, 0.57).normalize();
  let aspect = 0;
  function fit() {
    const a = el.clientWidth / el.clientHeight || 1;
    controls.target.set(0, 0, 0.3);
    camera.position.copy(direction).multiplyScalar(Math.max(13, 20.5 / a)).add(controls.target);
    aspect = a;
  }
  const zoom = (factor) => camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
  const observer = new ResizeObserver(() => { if (Math.abs(el.clientWidth / el.clientHeight - aspect) > 0.15) fit(); });
  observer.observe(el);
  fit();

  // Pointer: capture on the container so orbiting can be switched off before it starts.
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
  const cast = (e) => {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2), camera);
  };
  function pick(e) {
    cast(e);
    const hits = ray.intersectObjects([...[...parts.values()].map((i) => i.group), ...[...wires.values()].map((w) => w.tube)], true);
    const pin = hits.find((hit) => hit.object.userData.pin);
    if (pin) return { pin: pin.object.userData.pin };
    const hit = hits.find((x) => x.object.userData.wire || (x.object.userData.part && x.object.material.visible));
    if (!hit) return {};
    const { wire, part, toggle } = hit.object.userData;
    return { wire, part, toggle };
  }
  let press = null;
  const down = (e) => {
    if (e.button !== 0 || e.target !== canvas) return;
    const target = pick(e);
    press = { x: e.clientX, y: e.clientY, target, moved: false };
    if (target.pin || target.part || target.wire) controls.enabled = false;
    if (target.part) {
      const point = ray.ray.intersectPlane(ground, new THREE.Vector3());
      const group = parts.get(target.part).group;
      press.grab = point && { x: point.x - group.position.x, z: point.z - group.position.z };
      canvas.setPointerCapture(e.pointerId);
    }
  };
  const move = (e) => {
    if (!press) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true;
    if (!press.moved || !press.grab) return;
    cast(e);
    const point = ray.ray.intersectPlane(ground, new THREE.Vector3());
    if (point) hooks.drag(press.target.part, Math.round(point.x - press.grab.x), Math.round(point.z - press.grab.z));
  };
  const up = () => {
    if (press && !press.moved) hooks.click(press.target);
    press = null;
    controls.enabled = true;
  };
  const cancel = () => { press = null; controls.enabled = true; };
  el.addEventListener('pointerdown', down, true);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);

  /** Client coordinates of a terminal (used by browser tests). */
  el.screenOf = (p, t) => {
    const item = parts.get(p);
    let found;
    item.group.traverse((o) => { if (o.userData.pin?.t === t) found = o.getWorldPosition(new THREE.Vector3()); });
    const v = found.project(camera), rect = canvas.getBoundingClientRect();
    return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height];
  };

  return {
    sync, animate, fit, zoom, onTick: stage.onTick,
    dispose() {
      el.removeEventListener('pointerdown', down, true);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', cancel);
      observer.disconnect();
      dotGeo.dispose(); dotMat.dispose();
      posts.dispose();
      stage.dispose();
    },
  };
}
