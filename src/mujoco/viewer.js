// 3D playback of a recording written by server/lib/mjlab.py (z-up, quaternions w,x,y,z, sizes are half-extents).
import * as THREE from 'three';
import { createStage } from '../stage.js';

function geometry(g) {
  const [a, b, c] = g.size;
  switch (g.type) {
    case 'plane': return new THREE.PlaneGeometry(2 * (a || 10), 2 * (b || 10));
    case 'sphere': return new THREE.SphereGeometry(a, 32, 20);
    case 'ellipsoid': return new THREE.SphereGeometry(1, 32, 20).scale(a, b, c);
    case 'box': return new THREE.BoxGeometry(2 * a, 2 * b, 2 * c);
    // three builds these along y; MuJoCo's axis is z.
    case 'capsule': return new THREE.CapsuleGeometry(a, 2 * b, 8, 24).rotateX(Math.PI / 2);
    case 'cylinder': return new THREE.CylinderGeometry(a, a, 2 * b, 32).rotateX(Math.PI / 2);
    default: {
      const mesh = new THREE.BufferGeometry();
      mesh.setAttribute('position', new THREE.Float32BufferAttribute(g.vertices, 3));
      mesh.setIndex(g.faces);
      const flat = mesh.toNonIndexed();
      mesh.dispose();
      flat.computeVertexNormals();
      return flat;
    }
  }
}

/** createViewer(el) -> {load(recording), seek(frame), onTick, dispose} */
export function createViewer(el) {
  const stage = createStage(el, { zUp: true, position: [2, -2.4, 1.6], target: [0, 0, 0.4] });
  const root = new THREE.Group();
  stage.scene.add(root);
  let meshes = [], recording = null;

  function clear() {
    for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); }
    root.clear();
    meshes = [];
  }
  function seek(index) {
    const frame = recording.frames[index];
    meshes.forEach((m, i) => {
      m.position.fromArray(frame.p, 3 * i);
      const [w, x, y, z] = frame.q.slice(4 * i, 4 * i + 4);
      m.quaternion.set(x, y, z, w);
    });
  }
  function load(next) {
    clear();
    recording = next;
    meshes = recording.geoms.map((g) => {
      const [r, green, blue, alpha] = g.rgba;
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(r, green, blue, THREE.SRGBColorSpace),
        roughness: g.type === 'plane' ? 0.95 : 0.55, transparent: alpha < 1, opacity: alpha, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geometry(g), material);
      mesh.castShadow = g.type !== 'plane';
      mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    });
    seek(0);
    // Frame everything that is not the ground.
    const box = new THREE.Box3();
    meshes.forEach((m, i) => { if (!['plane', 'hfield'].includes(recording.geoms[i].type)) box.expandByObject(m); });
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const distance = Math.max(sphere.radius, 0.15) * 3 / Math.min(1, stage.camera.aspect);
    stage.controls.target.copy(sphere.center);
    stage.camera.position.copy(sphere.center).addScaledVector(new THREE.Vector3(0.55, -0.75, 0.4).normalize(), distance);
  }
  return { load, seek, onTick: stage.onTick, dispose() { clear(); stage.dispose(); } };
}
