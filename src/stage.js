import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Shared three.js setup: renderer, lights, orbit camera, resize handling and render loop.
 * Units are metres. Pass zUp for robotics/MuJoCo conventions (default is three's Y-up).
 * background: null makes the canvas transparent. pauseOffscreen stops ticking while scrolled out of view.
 * createStage(el, {position, target, zUp, background}) -> {scene, camera, renderer, controls, onTick(fn(dt, t)), dispose}
 */
export function createStage(el, { position = [3, 3, 4], target = [0, 0, 0], zUp = false, background = 0xe4e9ed, pauseOffscreen = false } = {}) {
  const scene = new THREE.Scene();
  if (background !== null) scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 200);
  if (zUp) camera.up.set(0, 0, 1);
  camera.position.set(...position);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: background === null });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.display = 'block';
  el.append(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a949c, 1.8));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(...(zUp ? [4, -5, 9] : [4, 9, 5]));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...target);
  controls.enableDamping = true;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();

  let visible = true;
  const inView = pauseOffscreen && new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  if (inView) inView.observe(el);

  const ticks = new Set();
  let last = performance.now();
  const start = last;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    if (!visible) return;
    ticks.forEach((fn) => fn(dt, (now - start) / 1000));
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    scene, camera, renderer, controls,
    onTick: (fn) => { ticks.add(fn); return () => ticks.delete(fn); },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      if (inView) inView.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); });
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
