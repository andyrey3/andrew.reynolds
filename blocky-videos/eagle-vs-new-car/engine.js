// Engine: renderer, sky, light, box builders, bake() and camera presets. Every frame is a pure function of time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const W = 720, H = 1280, FPS = 30;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const out = k => 1 - (1 - clamp(k)) ** 3;
export const back = k => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
export const prog = (t, a, d) => clamp((t - a) / d);
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
const sky = Object.assign(document.createElement('canvas'), { width: 2, height: 256 }), sg = sky.getContext('2d');
const grad = sg.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0, '#6cbcf2'); grad.addColorStop(0.6, '#a8dbf8'); grad.addColorStop(1, '#d8f1fd');
sg.fillStyle = grad; sg.fillRect(0, 0, 2, 256);
scene.background = new THREE.CanvasTexture(sky); scene.background.colorSpace = THREE.SRGBColorSpace;
scene.fog = new THREE.Fog(0xd8f1fd, 50, 150);
export const hemi = new THREE.HemisphereLight(0xffffff, 0x9fcf7f, 1.9); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
scene.add(sun, sun.target);
export const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);

const cache = {};
export const M = (c, flat = false) => (c.isMaterial ? c : (cache[c + flat] ??= new THREE.MeshLambertMaterial({ color: c, flatShading: flat })));
export const glow = c => (cache['g' + c] ??= new THREE.MeshBasicMaterial({ color: c }));
export function mesh(geo, c, x, y, z, parent = scene, flat = true) {
  const m = new THREE.Mesh(geo, M(c, flat)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
export const box = (w, h, d, c, x = 0, y = 0, z = 0, parent = scene) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, parent, false);
export const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
export const cyl = (r, h, c, x, y, z, parent, n = 10) => mesh(new THREE.CylinderGeometry(r, r, h, n), c, x, y, z, parent);

// bake: merge everything under a group into one or two meshes (static things only), so the frame draws fast
const VC = new THREE.MeshLambertMaterial({ vertexColors: true });
export function bake(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), sets = { true: [], false: [] }, old = [];
  g.traverse(m => {
    if (!m.isMesh || m.userData.keep) return;
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); q.computeVertexNormals();
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const n = q.attributes.position.count, a = new Float32Array(n * 3), c = m.material.color;
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); sets[m.castShadow].push(q); old.push(m);
  });
  old.forEach(m => m.removeFromParent());
  for (const k in sets) if (sets[k].length) { const m = new THREE.Mesh(mergeGeometries(sets[k]), VC); m.castShadow = k === 'true'; m.receiveShadow = true; g.add(m); }
  return g;
}

// Camera presets: shot(kind, [x, y, z] of the subject, { yaw, dist, fov, push, up, shake }). yaw 0 looks from +z.
export function shot(kind, at, o = {}) {
  const [dist, h, fov, push] = { close: [3.4, 0.2, 50, 0.86], medium: [6.2, 0.5, 50, 0.9], wide: [11, 1.8, 52, 0.92],
    low: [7.2, -2.1, 50, 0.88], high: [10, 8, 46, 0.92] }[kind];
  const yaw = o.yaw || 0, d = dist * (o.dist || 1), p = o.push ?? push, [x, y, z] = at, up = (o.up || 0) + (kind === 'low' ? 0.6 : 0);
  const pos = r => [x + Math.sin(yaw) * r, y + (o.h ?? h) * (r / dist), z + Math.cos(yaw) * r];
  return { cam: [pos(d), pos(d * p)], look: [[x, y + up, z], [x, y + up + 0.04, z]], fov: o.fov || fov, sun: [x, o.floor || 0, z], shake: o.shake || 0,
           sunOff: [10 * Math.cos(yaw) + 12 * Math.sin(yaw), 22, 12 * Math.cos(yaw) - 10 * Math.sin(yaw)] };
}
