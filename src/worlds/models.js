// Primitive-built robot parts shared by the four worlds.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLOURS = { shell: 0xf1f2f0, dark: 0x2b3541, accent: 0xe07a1f, blue: 0x1d5fd1, metal: 0x9aa6b2, ok: 0x0b7350, bad: 0xb3261e };
export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.15, ...extra });

export function mesh(parent, geometry, material, position = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, typeof material === 'number' ? mat(material) : material);
  m.position.set(...position);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (parent, [x, y, z], colour, position, radius = 0.015) =>
  mesh(parent, new RoundedBoxGeometry(x, y, z, 3, Math.min(radius, x / 2.01, y / 2.01, z / 2.01)), colour, position);
export const ball = (parent, r, colour, position) => mesh(parent, new THREE.SphereGeometry(r, 24, 16), colour, position);
/** Cylinder along axis 'x', 'y' or 'z'. */
export function cyl(parent, r, length, colour, position, axis = 'y') {
  const m = mesh(parent, new THREE.CylinderGeometry(r, r, length, 28), colour, position);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  return m;
}
export function floor(scene, size = 6) {
  const plane = mesh(scene, new THREE.PlaneGeometry(size, size), mat(0xd3d9de, { roughness: 0.95 }), [0, -0.002, 0]);
  plane.rotation.x = -Math.PI / 2;
  plane.castShadow = false;
  const grid = new THREE.GridHelper(size, size * 4, 0xa9b4bd, 0xc0c8cf);
  scene.add(grid);
  return { plane, grid };
}
