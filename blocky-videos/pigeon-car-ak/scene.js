// Blocky Shorts engine: box-built low-poly 3D, pastel sky, soft shadows, karaoke captions and slammed-in stamps.
// Every frame is a pure function of time t, so render.mjs can seek frame by frame.
// Sections marked KEEP are the engine. Sections marked REWRITE are the example story (the example story):
// replace them for a new video. Words, title, stamps and stars come from story.json.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 720, H = 1280, FPS = 30;
const STORY = await (await fetch('story.json')).json();
const T = await (await fetch('build/timings.json')).json();
const L = T.lines, word = (l, w) => L[l].words[w].t;
const CUT = [0, L[1].start - 0.1, L[2].start - 0.1, L[3].start - 0.1, L[4].start - 0.1, T.total];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = k => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const prog = (t, a, d) => clamp((t - a) / d);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- KEEP: renderer, sky, light ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const sky = Object.assign(document.createElement('canvas'), { width: 2, height: 256 }), sg = sky.getContext('2d');
const grad = sg.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0, '#6cbcf2'); grad.addColorStop(0.6, '#a8dbf8'); grad.addColorStop(1, '#d8f1fd');
sg.fillStyle = grad; sg.fillRect(0, 0, 2, 256);
scene.background = new THREE.CanvasTexture(sky); scene.background.colorSpace = THREE.SRGBColorSpace;
scene.fog = new THREE.Fog(0xd8f1fd, 50, 150);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9fcf7f, 1.9));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);

// ---------- KEEP: builders (box, mesh, group) | REWRITE below them: the set ----------
const cache = {};
const M = (c, flat = false) => (cache[c + flat] ??= new THREE.MeshLambertMaterial({ color: c, flatShading: flat }));
function box(w, h, d, c, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function mesh(geo, c, x, y, z, parent = scene, flat = true) {
  const m = new THREE.Mesh(geo, M(c, flat)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ground: big soft checker tiles + a sandy path
const gc = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), gx = gc.getContext('2d');
gx.fillStyle = '#a2e07e'; gx.fillRect(0, 0, 2, 2); gx.fillStyle = '#95d672'; gx.fillRect(0, 0, 1, 1); gx.fillRect(1, 1, 1, 1);
const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.magFilter = THREE.NearestFilter;
gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(60, 60);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), new THREE.MeshLambertMaterial({ map: gt }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// ---------- REWRITE: the set (street, sidewalk, house, picket fence, trees, hills, clouds) ----------
function pine(x, z, s) {
  const t = group(x, 0, z); t.scale.setScalar(s); box(0.5, 1.2, 0.5, '#8a5a34', 0, 0.6, 0, t);
  [[1.8, 2.1, 1.9], [1.4, 1.9, 3.0], [0.95, 1.7, 4.0]].forEach(([r, h, y], i) => mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? '#3f9a52' : '#4cae5c', 0, y, 0, t));
}
function roundTree(x, z, s) {
  const t = group(x, 0, z); t.scale.setScalar(s); box(0.5, 1.6, 0.5, '#8a5a34', 0, 0.8, 0, t);
  mesh(new THREE.IcosahedronGeometry(1.55, 0), '#5cbf5f', 0, 2.6, 0, t);
}
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.5, flatShading: true, fog: false });
function cloud(x, y, z, s) {
  const c = group(x, y, z); c.scale.setScalar(s);
  [[0, 0, 0, 2.3], [2.3, -0.4, 0.3, 1.8], [-2.2, -0.5, 0, 1.7], [0.9, 1.0, -0.2, 1.6]].forEach(([a, b, d, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat); m.position.set(a, b, d); c.add(m);
  });
}
function house(x, z) {
  const b = group(x, 0, z);
  box(11, 5, 7, '#f3e5c8', 0, 2.5, 0, b);
  const tri = new THREE.Shape([new THREE.Vector2(-5.5, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(0, 3.2)]);
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 6.9, bevelEnabled: false }), M('#f3e5c8'));
  gable.position.set(0, 5, -3.45); gable.castShadow = gable.receiveShadow = true; b.add(gable);
  for (const s of [-1, 1]) { const r = box(6.7, 0.4, 7.9, '#c4473d', s * 2.75, 6.8, 0, b); r.rotation.z = -s * 0.527; }
  box(3.4, 3.0, 0.12, '#f6f2e6', 2.8, 1.5, 3.52, b);
  for (let i = 0; i < 4; i++) box(3.4, 0.05, 0.14, '#d9d2c0', 2.8, 0.4 + i * 0.75, 3.55, b);
  box(1.2, 2.3, 0.12, '#8a5a34', -1.2, 1.15, 3.52, b);
  box(1.7, 1.4, 0.12, '#ffffff', -3.8, 2.7, 3.52, b); box(1.4, 1.1, 0.14, '#9fd3f0', -3.8, 2.7, 3.55, b);
  box(1.6, 1.1, 0.12, '#ffffff', 0, 6.2, 3.5, b); box(1.3, 0.8, 0.14, '#9fd3f0', 0, 6.2, 3.53, b);
  box(0.9, 2.2, 0.9, '#a7564a', -3.4, 7.6, -1, b);
}
const flat = (w, h, d, c, x, y, z) => { const m = box(w, h, d, c, x, y, z); m.castShadow = false; return m; };
flat(90, 0.03, 4.6, '#9097a0', 0, 0.015, -3.3);                                     // road
for (let x = -40; x < 42; x += 3) flat(1.4, 0.035, 0.18, '#ffd54a', x, 0.02, -3.3); // center dashes
flat(90, 0.05, 2.0, '#dadde0', 0, 0.025, 0); flat(90, 0.05, 1.4, '#dadde0', 0, 0.025, -6.3); // sidewalks
for (let x = -14; x <= 14; x += 0.8) if (Math.abs(x - 0.3) > 0.9) box(0.22, 1.1, 0.12, '#f6f2e6', x, 0.55, -8);
for (const x0 of [-14, 1.3]) box(12.7, 0.14, 0.1, '#f6f2e6', x0 + 6.35, 0.75, -8.08);
flat(1.6, 0.04, 3.6, '#dadde0', 0.3, 0.02, -9.8);                                   // garden path
house(1.5, -15);
for (let i = 0; i < 80; i++) {
  const a = rnd() * Math.PI * 2, r = 16 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (Math.abs(x) < 18 && z > -12 && z < 18) continue;          // keep the street and camera clear
  if (Math.hypot(x - 1.5, z + 15) < 9 || Math.abs(z + 3.3) < 4) continue;
  (rnd() < 0.55 ? pine : roundTree)(x, z, 0.9 + rnd() * 0.7);
}
for (const [x, z] of [[-9, -10], [10, -10.5], [-12.5, -12], [13, -13]]) roundTree(x, z, 1.1);
for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const h = mesh(new THREE.IcosahedronGeometry(16, 1), i % 2 ? '#7cc36a' : '#86cc74', Math.cos(a) * 110, -2, Math.sin(a) * 110); h.scale.y = 0.42; h.castShadow = false; }
[[-14, 22, -60, 1.4], [16, 27, -70, 1.7], [-2, 31, -85, 1.3], [-18, 20, 70, 1.5], [12, 26, 80, 1.8], [30, 22, 20, 1.4], [-34, 24, 10, 1.6], [4, 34, 95, 1.4]]
  .forEach(c => cloud(...c));

// the car: a made-up red sports coupe, side-on along x
const CAR = new THREE.Vector3(3.4, 0, -2.2), car = group(CAR.x, 0, CAR.z);
box(4.6, 0.75, 2.0, '#e53935', 0, 0.78, 0, car);
box(2.3, 0.78, 1.82, '#27384a', -0.25, 1.53, 0, car); box(2.1, 0.12, 1.86, '#e53935', -0.25, 1.98, 0, car);
for (const x of [0.86, -1.36]) for (const z of [0.9, -0.9]) box(0.14, 0.8, 0.14, '#e53935', x, 1.53, z, car);
const wheelG = new THREE.CylinderGeometry(0.43, 0.43, 0.36, 12).rotateX(Math.PI / 2), hubG = new THREE.CylinderGeometry(0.2, 0.2, 0.38, 8).rotateX(Math.PI / 2);
for (const x of [1.5, -1.5]) for (const z of [0.92, -0.92]) { mesh(wheelG, '#1e1e1e', x, 0.43, z, car, false); mesh(hubG, '#c9ced6', x, 0.43, z, car); }
for (const z of [0.6, -0.6]) { box(0.06, 0.22, 0.5, '#fff6c4', 2.31, 0.92, z, car); box(0.06, 0.2, 0.5, '#b71c1c', -2.31, 0.95, z, car); box(0.1, 0.4, 0.1, '#1e1e1e', -2.0, 1.35, z, car); }
box(0.5, 0.08, 1.9, '#1e1e1e', -2.0, 1.58, 0, car);
for (const z of [0.22, -0.22]) { box(1.3, 0.02, 0.18, '#ffffff', 1.65, 1.165, z, car); box(0.9, 0.02, 0.18, '#ffffff', -1.85, 1.165, z, car); }
const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const sparks = [[1.7, 1.3, 1.08], [-0.6, 2.15, 0.98], [-1.9, 1.3, 1.08], [0.3, 0.75, 1.08]].map(([x, y, z]) => {
  const g = group(x, y, z, car); for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.02), sparkMat); m.rotation.z = r; g.add(m); } return g;
});

// ---------- REWRITE: hero (articulated boxes, posed by pose() and face()) ----------
const hero = group(); const P = {};
for (const s of [-1, 1]) {
  const leg = group(s * 0.3, 1.25, 0, hero); box(0.5, 1.05, 0.55, '#3a5f9e', 0, -0.55, 0, leg);
  box(0.58, 0.28, 0.74, '#f4f4f4', 0, -1.11, 0.06, leg); box(0.6, 0.08, 0.76, '#d62d2d', 0, -1.2, 0.06, leg);
  P[s < 0 ? 'legL' : 'legR'] = leg;
}
box(1.35, 1.3, 0.8, '#f7f7f7', 0, 1.9, 0, hero); box(1.38, 0.32, 0.83, '#3a5f9e', 0, 1.36, 0, hero);
for (const s of [-1, 1]) { const c = box(0.08, 0.62, 0.04, '#ffcc33', s * 0.17, 2.3, 0.42, hero); c.rotation.z = -s * 0.45; }
box(0.22, 0.24, 0.05, '#ffcc33', 0, 1.98, 0.43, hero);
for (const s of [-1, 1]) {
  const a = group(s * 0.88, 2.42, 0, hero);
  box(0.46, 0.45, 0.52, '#f7f7f7', 0, -0.15, 0, a); box(0.38, 0.85, 0.44, '#f1c095', 0, -0.72, 0, a); box(0.4, 0.34, 0.46, '#f1c095', 0, -1.12, 0, a);
  P[s < 0 ? 'armL' : 'armR'] = a;
}
const head = group(0, 2.55, 0, hero);
box(1.2, 1.12, 1.08, '#f1c095', 0, 0.58, 0, head);
for (const s of [-1, 1]) box(0.16, 0.3, 0.26, '#e9ae82', s * 0.66, 0.55, 0, head);
P.eyes = []; P.pupils = []; P.brows = [];
for (const s of [-1, 1]) {
  const e = group(s * 0.26, 0.73, 0.55, head); box(0.28, 0.3, 0.04, '#ffffff', 0, 0, 0, e);
  P.pupils.push(box(0.14, 0.18, 0.04, '#1d1d1d', 0, -0.02, 0.02, e)); P.eyes.push(e);
  P.brows.push(box(0.36, 0.09, 0.06, '#3b2a1f', s * 0.26, 0.98, 0.56, head));
}
box(0.22, 0.26, 0.2, '#e8a97d', 0, 0.55, 0.63, head);
box(0.36, 0.14, 0.06, '#3b2a1f', 0, 0.07, 0.56, head);                     // goatee
P.mouth = box(0.38, 0.1, 0.04, '#6e1c22', 0, 0.25, 0.545, head);
P.teeth = box(0.3, 0.06, 0.04, '#ffffff', 0, 0.3, 0.56, head);
box(1.24, 0.24, 1.12, '#3b2a1f', 0, 1.08, 0, head);                         // hair under the cap
box(1.26, 0.42, 1.14, '#d62d2d', 0, 1.38, 0, head); box(0.95, 0.08, 0.6, '#d62d2d', 0, 1.2, -0.84, head); // backwards cap
box(0.16, 0.08, 0.16, '#ffffff', 0, 1.62, 0, head);
P.sweat = box(0.13, 0.22, 0.08, '#8fd8ff', 0.66, 0.9, 0.42, head);
P.capSplat = group(0.18, 1.6, 0.12, head);
box(0.5, 0.07, 0.42, '#f6f6ee', 0, 0, 0, P.capSplat); box(0.26, 0.1, 0.24, '#d8d8cc', -0.03, 0.05, 0, P.capSplat);
box(0.09, 0.28, 0.06, '#f6f6ee', 0.08, -0.16, 0.47, P.capSplat); box(0.08, 0.18, 0.06, '#f6f6ee', -0.14, -0.1, 0.47, P.capSplat);
P.sponge = group(0.72, 0.32, 0.74, head);            // held at the cheek (close-up only)
box(0.44, 0.34, 0.46, '#f1c095', 0, -0.3, 0, P.sponge);
box(0.54, 0.32, 0.4, '#ffd23f', 0, 0, 0, P.sponge); box(0.54, 0.08, 0.4, '#3fae5a', 0, -0.2, 0, P.sponge);
P.rifle = group(0, -1.12, 0, P.armR);
[[0.22, 0.95, 0.3, '#3a3d42', -0.3, 0.05], [0.18, 0.75, 0.3, '#9a5b2e', 0.5, -0.02], [0.2, 0.55, 0.26, '#9a5b2e', -1.0, 0.05],
 [0.09, 0.8, 0.09, '#2b2d31', -1.65, 0.1], [0.06, 0.08, 0.18, '#2b2d31', -1.95, 0.22], [0.15, 0.18, 0.3, '#5a3a22', 0.05, -0.2]]
  .forEach(([w, h, d, c, y, z]) => box(w, h, d, c, 0, y, z, P.rifle));
box(0.16, 0.3, 0.42, '#3a3d42', 0, -0.5, -0.32, P.rifle).rotation.x = 0.35;   // curved magazine
box(0.16, 0.28, 0.42, '#3a3d42', 0, -0.68, -0.66, P.rifle).rotation.x = 0.7;
P.port = group(0.2, -0.35, 0.1, P.rifle);
P.flash = group(0, -2.25, 0.1, P.rifle);
[['#fff3a0', 0.34, 0.7, 0], ['#ffb020', 0.16, 1.1, 0.8], ['#ff7a1a', 0.16, 1.0, -0.8]].forEach(([c, w, h, r]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = r; P.flash.add(m);
});

function face({ mouth = 0, eye = 1, brow = 0, browY = 0, look = 0, sweat = -1, shut = false, wide = 1 }) {
  P.mouth.scale.set((1 + mouth * 0.25) * wide, 1 + mouth * 2.3, 1); P.mouth.position.y = 0.25 - mouth * 0.07;
  P.teeth.visible = mouth > 0.3; P.teeth.position.y = 0.25 - mouth * 0.07 + 0.05 * (1 + mouth * 2.3) - 0.04;
  P.eyes.forEach(e => e.scale.set(shut ? 1.15 : eye, shut ? 0.16 : eye, 1)); P.pupils.forEach(p => (p.position.x = look * 0.06));
  P.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * brow * 0.42; b.position.y = 0.98 + browY * 0.1; });
  P.sweat.visible = sweat >= 0; P.sweat.position.y = 0.9 - sweat * 0.35;
}
function pose(o = {}) {
  for (const k of ['armL', 'armR', 'legL', 'legR']) P[k].rotation.set(...(o[k] || [0, 0, 0]));
  head.rotation.set(...(o.head || [0, 0, 0])); hero.position.y = o.hop || 0; hero.rotation.y = o.turn || 0;
}

// ---------- REWRITE: crowd (100 pigeons as instances: body + two flapping wings) and particles ----------
function piece(w, h, d, c, x, y, z, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z);
  const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const pigeonGeo = mergeGeometries([
  piece(0.62, 0.56, 0.82, '#94a2c6', 0, 0.55, 0), piece(0.46, 0.14, 0.5, '#5f6778', 0, 0.62, -0.58),
  piece(0.46, 0.26, 0.46, '#3fae8a', 0, 0.92, 0.2), piece(0.48, 0.08, 0.48, '#7a4fa3', 0, 0.8, 0.2),
  piece(0.38, 0.36, 0.4, '#5f6d92', 0, 1.16, 0.28),
  piece(0.1, 0.1, 0.04, '#ff8c1a', -0.12, 1.2, 0.48), piece(0.1, 0.1, 0.04, '#ff8c1a', 0.12, 1.2, 0.48),
  piece(0.05, 0.06, 0.04, '#111111', -0.12, 1.2, 0.505), piece(0.05, 0.06, 0.04, '#111111', 0.12, 1.2, 0.505),
  piece(0.16, 0.045, 0.04, '#222222', -0.12, 1.29, 0.49, -0.5), piece(0.16, 0.045, 0.04, '#222222', 0.12, 1.29, 0.49, 0.5),
  piece(0.13, 0.08, 0.18, '#333333', 0, 1.1, 0.55), piece(0.13, 0.05, 0.08, '#e8e8e8', 0, 1.16, 0.5),
  piece(0.07, 0.3, 0.07, '#e88a8a', -0.13, 0.15, 0), piece(0.07, 0.3, 0.07, '#e88a8a', 0.13, 0.15, 0),
  piece(0.16, 0.04, 0.22, '#e88a8a', -0.13, 0.02, 0.06), piece(0.16, 0.04, 0.22, '#e88a8a', 0.13, 0.02, 0.06),
]);
const wingGeo = s => mergeGeometries([piece(0.8, 0.08, 0.56, '#8d96a8', s * 0.4, 0, 0), piece(0.12, 0.09, 0.5, '#4a5060', s * 0.35, 0.005, 0), piece(0.12, 0.09, 0.5, '#4a5060', s * 0.6, 0.005, 0)]);
const birdMat = new THREE.MeshLambertMaterial({ vertexColors: true }), N = 100;
const birds = new THREE.InstancedMesh(pigeonGeo, birdMat, N), wingR = new THREE.InstancedMesh(wingGeo(1), birdMat, N), wingL = new THREE.InstancedMesh(wingGeo(-1), birdMat, N);
for (const m of [birds, wingR, wingL]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
const SPRAY0 = word(3, 1), SPRAY1 = CUT[4] + 0.12, SPLAT_CAP = word(2, 4) - 0.15, REVEAL = word(4, 4);
const B = [], ranks = [...Array(N).keys()].sort(() => rnd() - 0.5);
for (let i = 0; i < N; i++) B.push({ r: 2.5 + rnd() * 7.5, h: 7 + rnd() * 5.5, w: (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.6), a0: rnd() * 6.28, ph: rnd() * 6.28,
  t0: CUT[1] - 1.1 + rnd() * 1.6, from: new THREE.Vector3(30 + rnd() * 25, 14 + rnd() * 8, -25 + rnd() * 25),
  vx: (rnd() - 0.5) * 4, vy: 1.5 + rnd() * 2.5, vz: (rnd() - 0.5) * 4, th: SPRAY0 + 0.04 + ranks[i] / N * (SPRAY1 - SPRAY0 - 0.06) });
const fly = (b, t, out) => {
  const a = b.a0 + b.w * t; out.set(CAR.x + Math.cos(a) * b.r, b.h + 0.4 * Math.sin(2 * t + b.ph), CAR.z - 1 + Math.sin(a) * b.r * 0.55);
  return out.lerpVectors(b.from, out, ease(prog(t, b.t0, 1.6)));
};
const FEATHERS = 6, feathers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.26, 0.13), new THREE.MeshLambertMaterial({ color: '#ffffff' }), N * FEATHERS);
feathers.frustumCulled = false; scene.add(feathers);
const FD = Array.from({ length: N * FEATHERS }, (_, i) => {
  feathers.setColorAt(i, new THREE.Color(['#e9ecf2', '#9aa3b5', '#6b7487'][i % 3]));
  return { d: new THREE.Vector3(rnd() - 0.5, rnd() * 0.8, rnd() - 0.5).normalize().multiplyScalar(1.5 + rnd() * 2.5), sw: rnd() * 6, sp: rnd() * 8 };
});
const splatGeo = mergeGeometries([piece(0.42, 0.05, 0.36, '#f6f6ee', 0, 0.025, 0), piece(0.22, 0.07, 0.5, '#f6f6ee', 0.05, 0.03, 0.02), piece(0.2, 0.08, 0.18, '#d9d9cc', -0.02, 0.05, 0)]);
const POOP = Array.from({ length: 36 }, () => ({ t: CUT[1] + 0.45 + rnd() * (CUT[3] - CUT[1] - 0.7), x: (rnd() - 0.5) * 4.2, z: (rnd() - 0.5) * 1.7, s: 1.1 + rnd() * 0.7, ry: rnd() * 3 }));
const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), M('#f6f6ee'), POOP.length);
const splats = new THREE.InstancedMesh(splatGeo, birdMat, POOP.length);
for (const m of [drops, splats]) { m.frustumCulled = false; scene.add(m); }
const CASINGS = 10, casings = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.16), M('#d4a72c'), CASINGS);
casings.castShadow = true; casings.frustumCulled = false; scene.add(casings);
const CV = Array.from({ length: CASINGS }, () => new THREE.Vector3(rnd() - 0.5, 2.5 + rnd() * 1.5, -2 - rnd() * 1.5));
const boss = group(1.5, -36, -34); boss.scale.setScalar(18);
boss.add(new THREE.Mesh(pigeonGeo, birdMat));
const bossW = [1, -1].map(s => { const g = group(s * 0.3, 0.72, 0.05, boss); g.add(new THREE.Mesh(wingGeo(s), birdMat)); return g; });
const hemi = scene.children.find(o => o.isHemisphereLight);

const o3 = new THREE.Object3D(), mW = new THREE.Matrix4(), mT = new THREE.Matrix4(), mR = new THREE.Matrix4();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), hp = new THREE.Vector3();
let PORT = null;
function crowdAt(t) {
  const fr = Math.round(t * FPS);
  B.forEach((b, i) => {
    let flap;
    o3.rotation.order = 'YXZ';
    if (t < b.th) {                                         // flying in, then circling the car
      fly(b, t, v1); fly(b, t + 0.03, v2); v2.sub(v1);
      o3.position.copy(v1); o3.rotation.set(-0.15, Math.atan2(v2.x, v2.z), -b.w * 0.3);
      o3.scale.setScalar(t < b.t0 ? 0 : 0.8); flap = 0.9 * Math.sin(t * 22 + b.ph);
    } else {                                                // hit: tumble down, land on its side
      fly(b, b.th, hp); const u = t - b.th, land = (b.vy + Math.sqrt(b.vy * b.vy + 19.6 * (hp.y - 0.3))) / 9.8, s = Math.min(u, land);
      let x = hp.x + b.vx * s, z = hp.z + b.vz * s;
      if (u >= land) {
        if (Math.abs(x - CAR.x) < 2.6 && Math.abs(z - CAR.z) < 1.25) z = CAR.z + Math.sign(z - CAR.z || 1) * 1.6;
        if (Math.hypot(x, z) < 1.2) x += 1.6;
        z = Math.min(z, 1.6); o3.position.set(x, 0.22, z); o3.rotation.set(0, b.ph, Math.PI / 2); flap = 0.15;
      } else {
        o3.position.set(x, hp.y + b.vy * s - 4.9 * s * s, z); o3.rotation.set(9 * s, b.ph, 6 * s); flap = 1.2 * Math.sin(t * 40 + b.ph);
      }
      o3.scale.setScalar(0.8);
    }
    o3.updateMatrix(); birds.setMatrixAt(i, o3.matrix);
    for (const [m, s] of [[wingR, 1], [wingL, -1]]) {
      mW.copy(o3.matrix).multiply(mT.makeTranslation(s * 0.3, 0.72, 0.05)).multiply(mR.makeRotationZ(s * flap));
      m.setMatrixAt(i, mW);
    }
    for (let j = 0; j < FEATHERS; j++) {
      const k = i * FEATHERS + j, f = FD[k], u = t - b.th;
      if (u < 0) o3.scale.setScalar(0);
      else {
        fly(b, b.th, hp); const g = (1 - Math.exp(-2.5 * u)) / 2.5;
        o3.position.set(hp.x + f.d.x * g + 0.3 * Math.sin(u * 3 + f.sw), Math.max(0.05, hp.y + f.d.y * g - 0.7 * u), Math.min(2, hp.z + f.d.z * g));
        o3.rotation.set(f.sp * u, f.sw + u, Math.sin(u * 4 + f.sw)); o3.scale.setScalar(clamp(u / 0.08) * (1 - prog(u, 1.8, 1.0)));
      }
      o3.updateMatrix(); feathers.setMatrixAt(k, o3.matrix);
    }
  });
  POOP.forEach((p, i) => {
    const u = t - p.t, xl = p.x, ys = Math.abs(xl + 0.25) < 1.1 && Math.abs(p.z) < 0.9 ? 2.04 : 1.155;
    o3.rotation.set(0, p.ry, 0);
    if (u < 0 || u > 0.45) o3.scale.setScalar(0);
    else { o3.position.set(CAR.x + xl, 7.5 - (7.5 - ys) * (u / 0.45) ** 2, CAR.z + p.z); o3.scale.setScalar(1); }
    o3.updateMatrix(); drops.setMatrixAt(i, o3.matrix);
    o3.position.set(CAR.x + xl, ys, CAR.z + p.z); o3.scale.set(p.s * back(prog(u, 0.45, 0.12)), 1, p.s * back(prog(u, 0.45, 0.12)));
    if (u < 0.45) o3.scale.setScalar(0);
    o3.updateMatrix(); splats.setMatrixAt(i, o3.matrix);
  });
  for (let j = 0; j < CASINGS; j++) {
    const u = t - (SPRAY0 + j * 0.09);
    if (u < 0 || !PORT) o3.scale.setScalar(0);
    else {
      const c = CV[j], land = (c.y + Math.sqrt(c.y * c.y + 19.6 * (PORT.y - 0.05))) / 9.8, s = Math.min(u, land);
      o3.position.set(PORT.x + c.x * s, PORT.y + c.y * s - 4.9 * s * s, PORT.z + c.z * s); o3.rotation.set(s * 20, s * 13, 0); o3.scale.setScalar(1);
    }
    o3.updateMatrix(); casings.setMatrixAt(j, o3.matrix);
  }
  for (const m of [birds, wingR, wingL, feathers, drops, splats, casings]) m.instanceMatrix.needsUpdate = true;
  feathers.instanceColor.needsUpdate = true;
  sparks.forEach((g, i) => g.scale.setScalar(t < CUT[1] ? Math.max(0, Math.sin(t * 5 + i * 1.7)) ** 3 * 1.2 : 0));
  P.capSplat.scale.setScalar(t < SPLAT_CAP ? 0 : back(prog(t, SPLAT_CAP, 0.12)));
  P.flash.visible = t >= SPRAY0 && t < SPRAY1 && fr % 2 === 0;
  P.flash.rotation.y = fr * 1.3; P.flash.scale.setScalar(1.3 + 0.4 * (fr % 3));
  const rise = back(prog(t, word(4, 1), REVEAL - word(4, 1) + 0.15));
  boss.position.y = lerp(-36, 1.5, rise); boss.visible = t > word(4, 1);
  bossW.forEach((g, i) => (g.rotation.z = (i ? -1 : 1) * (0.5 + 0.5 * Math.sin(t * 5))));
  const dim = 0.32 * prog(t, word(4, 3), 0.6); hemi.intensity = 1.9 * (1 - dim); sun.intensity = 2.4 * (1 - dim);
}

// ---------- REWRITE: the five shots (camera moves) and the acting in each ----------
const SHOTS = [
  { cam: [[1.45, 1.1, 12.2], [1.4, 1.25, 11.0]], look: [[1.45, 3.0, -1.2], [1.45, 3.05, -1.2]], fov: 50, sun: [1.7, 0, -1] },           // stakes
  { cam: [[7.4, 3.4, 5.6], [6.8, 3.6, 4.9]], look: [[3.2, 4.6, -2.4], [3.2, 5.0, -2.4]], fov: 60, sun: [3.4, 0, -2] },             // big question
  { cam: [[0.4, 3.2, 3.6], [0.25, 3.15, 2.6]], look: [[0.15, 2.92, 0], [0.15, 2.92, 0]], fov: 50, sun: [0, 0, 0] },                  // head fake
  { cam: [[-6.6, 2.1, 1.0], [-7.2, 1.9, 1.3]], look: [[2.6, 5.4, -2.2], [2.6, 5.8, -2.2]], fov: 52, sun: [1.5, 0, -1], sunOff: [-12, 22, 8] }, // the snap
  { cam: [[-0.9, 1.5, 8.6], [-0.7, 1.7, 7.6]], look: [[0.6, 6.4, -6], [0.6, 6.9, -6]], fov: 54, sun: [0, 0, -3] },                  // re-hook
];
const AIM = (t, k) => ({ x: -(Math.PI / 2 + 0.9 + 0.12 * Math.sin(t * 9)) + 0.05 * Math.sin(t * 70), turn: 1.94 + 0.22 * Math.sin(t * 6) });
function act(i, t, k) {
  P.sponge.visible = i === 2; P.rifle.visible = i >= 3;
  if (i === 0) {                                     // proud owner, thumbs up
    pose({ armR: [-1.35, 0, 0.25], armL: [0, 0, -0.45], head: [0, -0.15 + 0.05 * Math.sin(t * 3), 0], turn: -0.25 });
    face({ mouth: 0.55, brow: -0.2, browY: 0.3, wide: 1.3 });
  } else if (i === 1) {                              // looking up in horror
    pose({ head: [-0.5, 0.5, 0], armL: [0, 0, -0.5], armR: [0, 0, 0.5], turn: 0.6 });
    face({ mouth: 0.75, brow: -0.9, browY: 0.6, eye: 1.35, sweat: prog(t, CUT[1], 1.2) });
  } else if (i === 2) {                              // zen calm with the sponge, then the eye snaps open
    const snap = t > CUT[3] - 0.28;
    pose({ head: [0, 0, snap ? 0 : 0.04 * Math.sin(t * 2)] });
    face(snap ? { mouth: 0.1, brow: 1.2, eye: 1.2 } : { mouth: 0.05, shut: true, brow: -0.35, browY: 0.2, wide: 1.4 });
  } else if (i === 3) {                              // spraying the flock
    const a = AIM(t, k);
    pose({ armR: [a.x, 0, 0], armL: [a.x + 0.1, 0, 0.38], legL: [-0.2, 0, 0], legR: [0.25, 0, 0], turn: a.turn });
    face({ mouth: 0.6 + 0.4 * Math.abs(Math.sin(t * 14)), brow: 1.2, eye: 0.9 });
  } else {                                           // celebrating... then looks behind him
    const look = prog(t, REVEAL + 0.1, 0.25);
    pose({ armR: [0, 0, 2.55 - 0.9 * look], armL: [0, 0, -2.4 + 0.9 * look], hop: (1 - look) * Math.abs(Math.sin((t - CUT[4]) * 7)) * 0.35, head: [-0.3 * look, 0.5 * look, 0] });
    face(look > 0.5 ? { mouth: 0.75, brow: -0.9, browY: 0.6, eye: 1.35 } : { mouth: 0.7, brow: -0.3, browY: 0.4, wide: 1.2 });
  }
}
pose(); act(3, SPRAY0, 0); hero.updateMatrixWorld(true); PORT = P.port.getWorldPosition(new THREE.Vector3());
function shakeAt(i, t) {
  if (i === 1) return 0.02;
  if (i === 2) return 0.05 * Math.max(0, 1 - Math.abs(t - SPLAT_CAP) * 6);
  if (i === 3) return t >= SPRAY0 ? 0.07 : 0;
  if (i === 4) return t < SPRAY1 ? 0.04 : 0.06 * Math.max(0, 1 - Math.abs(t - REVEAL) * 2.5);
  return 0;
}

// ---------- KEEP: overlays, driven by story.json ----------
const $ = id => document.getElementById(id);
const ui = (text, cls, parent) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; parent.appendChild(d); return d; };
const titleLines = STORY.title.map(l => { const d = ui(l.text, '', $('title')); d.style.color = l.color; return d; });
const titleAt = STORY.title.map(l => word(0, l.word));
const chunks = [];                                    // captions: lines 2-5, up to 3 words a chunk
for (let l = 1; l < L.length; l++) {
  const w = L[l].words, n = Math.ceil(w.length / 3), size = Math.ceil(w.length / n);
  for (let i = 0; i < w.length; i += size) chunks.push(w.slice(i, i + size));
}
const stamps = STORY.stamps.map(s => {
  const el = ui(s.text, `stamp ${s.kind}`, $('stage')); el.style.top = `${s.top}px`;
  return [el, word(s.line, s.word) + (s.plus || 0), s.tilt || 0, s.shot - 1];
});
const STAR = '<svg viewBox="0 0 100 100"><polygon points="50,6 61,38 95,38 68,58 78,92 50,72 22,92 32,58 5,38 39,38" fill="#ffd23a" stroke="#3a2600" stroke-width="7" stroke-linejoin="round"/></svg>';
$('stars').innerHTML = STORY.stars ? STAR.repeat(3) : '';
const stars = [...$('stars').children], sl = STORY.stars ? STORY.stars.line : 4;
const starAt = [word(sl, 0) - 0.05, word(sl, 0) + 0.22, word(sl, Math.min(1, L[sl].words.length - 1)) + 0.05];
let lastChunk = null;
function overlays(t, shot) {
  titleLines.forEach((el, i) => { const s = back(prog(t, titleAt[i], 0.22)); el.style.transform = `scale(${s})`; el.style.opacity = shot === 0 && t >= titleAt[i] ? 1 : 0; });
  let cur = null;
  for (const c of chunks) if (t >= c[0].t - 0.06) cur = c;
  if (t < CUT[1]) cur = null;                         // shot 1 shows the title instead of captions
  if (cur !== lastChunk) { $('cap').innerHTML = cur ? cur.map(w => `<span>${w.w}</span>`).join(' ') : ''; lastChunk = cur; }
  if (cur) {
    [...$('cap').children].forEach((s, i) => s.classList.toggle('on', t >= cur[i].t));
    $('cap').style.transform = `scale(${0.82 + 0.18 * back(prog(t, cur[0].t - 0.06, 0.14))})`;
  }
  stamps.forEach(([el, at, rot, sh]) => {
    const k = prog(t, at, 0.16), vis = t >= at && shot === sh;
    el.style.opacity = vis ? Math.min(1, k * 3) : 0;
    el.style.transform = `translateX(-50%) rotate(${rot}deg) scale(${lerp(2.1, 1, back(k))})`;
  });
  stars.forEach((el, i) => { const k = prog(t, starAt[i], 0.2); el.style.opacity = t >= starAt[i] ? 1 : 0; el.style.transform = `scale(${back(k)}) rotate(${(1 - k) * -40}deg)`; });
}

// ---------- KEEP: seek ----------
window.seek = f => {
  const t = f / FPS; let i = 0; while (i < 4 && t >= CUT[i + 1]) i++;
  const S = SHOTS[i], k = ease(prog(t, CUT[i], CUT[i + 1] - CUT[i]));
  pose(); act(i, t, k); crowdAt(t);
  camera.position.set(...S.cam[0].map((v, j) => lerp(v, S.cam[1][j], k)));
  const look = new THREE.Vector3(...S.look[0].map((v, j) => lerp(v, S.look[1][j], k)));
  const shake = shakeAt(i, t);
  camera.position.x += Math.sin(t * 53) * shake; camera.position.y += Math.sin(t * 61 + 1) * shake;
  camera.fov = S.fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  sun.target.position.set(...S.sun); const so = S.sunOff || [10, 22, 12]; sun.position.set(S.sun[0] + so[0], so[1], S.sun[2] + so[2]);
  overlays(t, i);
  renderer.render(scene, camera);
  return i;
};
window.FRAMES = Math.round(T.total * FPS);
await document.fonts.load('60px "Lilita One"'); await document.fonts.load('900 46px Montserrat');
window.seek(0); window.ready = true;
