// Blocky Shorts engine: box-built low-poly 3D, pastel sky, soft shadows, karaoke captions and slammed-in stamps.
// Every frame is a pure function of time t, so render.mjs can seek frame by frame.
// Sections marked KEEP are the engine. Sections marked REWRITE are the example story (farmer vs 100 chickens):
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
box(4.6, 0.04, 70, '#ecd9a2', 0, 0.02, 31).castShadow = false;

function barn(x, z, ry) {
  const b = group(x, 0, z); b.rotation.y = ry;
  box(8, 5, 7, '#d8443a', 0, 2.5, 0, b);
  const tri = new THREE.Shape([new THREE.Vector2(-4, 0), new THREE.Vector2(4, 0), new THREE.Vector2(0, 2.7)]);
  const gable = mesh(new THREE.ExtrudeGeometry(tri, { depth: 6.9, bevelEnabled: false }), '#d8443a', 0, 5, -3.45, b);
  gable.material = M('#d8443a');
  for (const s of [-1, 1]) { const r = box(4.95, 0.35, 7.8, '#8f2c27', s * 2.05, 6.4, 0, b); r.rotation.z = -s * 0.6; }
  for (const [cx, cz] of [[-4, 3.5], [4, 3.5], [-4, -3.5], [4, -3.5]]) box(0.32, 5, 0.32, '#f6f2e6', cx, 2.5, cz, b);
  box(3.3, 3.7, 0.12, '#f6f2e6', 0, 1.85, 3.52, b); box(2.8, 3.2, 0.14, '#b3342c', 0, 1.85, 3.55, b);
  for (const s of [-1, 1]) { const xb = box(0.22, 4.1, 0.1, '#f6f2e6', 0, 1.85, 3.64, b); xb.rotation.z = s * 0.72; }
  box(1.5, 1.3, 0.12, '#f6f2e6', 0, 6.0, 3.52, b); box(1.1, 0.9, 0.14, '#5b2421', 0, 6.0, 3.55, b);
}
function fence(x0, x1, z) {
  for (let x = x0; x <= x1; x += 2) box(0.26, 1.3, 0.26, '#a8743f', x, 0.65, z);
  box(x1 - x0, 0.18, 0.12, '#bd8752', (x0 + x1) / 2, 0.98, z); box(x1 - x0, 0.18, 0.12, '#bd8752', (x0 + x1) / 2, 0.5, z);
}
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

barn(-9, -13, 0.35);
fence(-17, -3, -4); fence(3, 17, -4);
box(1.6, 1.1, 1.1, '#e8c35a', -4.2, 0.55, -7); box(1.6, 1.1, 1.1, '#e2b94e', -3.6, 1.65, -7.2); box(1.6, 1.1, 1.1, '#e8c35a', 5.5, 0.55, -6.5);
for (let i = 0; i < 70; i++) {
  const a = rnd() * Math.PI * 2, r = 18 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (Math.abs(x) < 16 && z > -2 && z < 58) continue;            // keep the chickens' run clear
  if (Math.hypot(x + 9, z + 13) < 8) continue;                     // keep the barn clear
  (rnd() < 0.6 ? pine : roundTree)(x, z, 0.9 + rnd() * 0.7);
}
for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const h = mesh(new THREE.IcosahedronGeometry(16, 1), i % 2 ? '#7cc36a' : '#86cc74', Math.cos(a) * 110, -2, Math.sin(a) * 110); h.scale.y = 0.42; h.castShadow = false; }
[[-14, 22, -60, 1.4], [16, 27, -70, 1.7], [-2, 31, -85, 1.3], [-18, 20, 70, 1.5], [12, 26, 80, 1.8], [30, 22, 20, 1.4], [-34, 24, 10, 1.6], [4, 34, 95, 1.4]]
  .forEach(c => cloud(...c));

// ---------- REWRITE: hero character (articulated boxes, posed by pose() and face()) ----------
const farmer = group(); const P = {};
for (const s of [-1, 1]) {
  const leg = group(s * 0.3, 1.25, 0, farmer); box(0.5, 1.05, 0.55, '#3a6cb5', 0, -0.55, 0, leg); box(0.56, 0.26, 0.72, '#5b3a22', 0, -1.12, 0.06, leg);
  P[s < 0 ? 'legL' : 'legR'] = leg;
}
box(1.35, 1.3, 0.8, '#d6493d', 0, 1.9, 0, farmer);
box(1.0, 0.9, 0.06, '#3a6cb5', 0, 1.75, 0.41, farmer); box(1.38, 0.46, 0.83, '#3a6cb5', 0, 1.43, 0, farmer);
box(0.34, 0.26, 0.06, '#2d5797', 0, 1.75, 0.45, farmer);
for (const s of [-1, 1]) {
  box(0.17, 0.72, 0.06, '#3a6cb5', s * 0.42, 2.24, 0.41, farmer); box(0.13, 0.13, 0.07, '#ffd54a', s * 0.42, 1.98, 0.45, farmer);
  box(0.17, 0.06, 0.82, '#3a6cb5', s * 0.42, 2.58, 0, farmer);
  const a = group(s * 0.88, 2.42, 0, farmer); box(0.42, 1.0, 0.48, '#d6493d', 0, -0.45, 0, a); box(0.4, 0.36, 0.44, '#f1c095', 0, -1.12, 0, a);
  P[s < 0 ? 'armL' : 'armR'] = a;
}
const head = group(0, 2.55, 0, farmer);
box(1.2, 1.12, 1.08, '#f1c095', 0, 0.58, 0, head);
for (const s of [-1, 1]) box(0.16, 0.3, 0.26, '#e9ae82', s * 0.66, 0.55, 0, head);
P.eyes = []; P.pupils = []; P.brows = [];
for (const s of [-1, 1]) {
  const e = group(s * 0.26, 0.73, 0.55, head); box(0.28, 0.3, 0.04, '#ffffff', 0, 0, 0, e);
  P.pupils.push(box(0.14, 0.18, 0.04, '#1d1d1d', 0, -0.02, 0.02, e)); P.eyes.push(e);
  P.brows.push(box(0.36, 0.09, 0.06, '#6b4026', s * 0.26, 0.98, 0.56, head));
}
box(0.22, 0.26, 0.2, '#e8a97d', 0, 0.55, 0.63, head);
box(0.62, 0.13, 0.08, '#6b4026', 0, 0.39, 0.58, head);
P.mouth = box(0.38, 0.1, 0.04, '#6e1c22', 0, 0.25, 0.545, head);
P.teeth = box(0.3, 0.06, 0.04, '#ffffff', 0, 0.3, 0.56, head);
box(1.95, 0.1, 1.85, '#e8c568', 0, 1.17, 0, head); box(1.25, 0.5, 1.12, '#e8c568', 0, 1.45, 0, head); box(1.27, 0.13, 1.14, '#c8423a', 0, 1.27, 0, head);
P.sweat = box(0.13, 0.22, 0.08, '#8fd8ff', 0.66, 0.9, 0.42, head);
P.bucket = group(0, -1.3, 0.05, P.armR);
const bucketGeo = new THREE.CylinderGeometry(0.42, 0.33, 0.62, 8);
mesh(bucketGeo, '#9aa6b2', 0, -0.32, 0, P.bucket); mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.06, 8), '#ffd23f', 0, -0.03, 0, P.bucket);
const droppedBucket = group(1.5, 0.38, 1.0); droppedBucket.rotation.set(0.2, 0.4, 1.45);
mesh(bucketGeo, '#9aa6b2', 0, 0, 0, droppedBucket);

function face({ mouth = 0, eye = 1, brow = 0, browY = 0, look = 0, sweat = -1 }) {
  P.mouth.scale.set(1 + mouth * 0.25, 1 + mouth * 2.3, 1); P.mouth.position.y = 0.25 - mouth * 0.07;
  P.teeth.visible = mouth > 0.3; P.teeth.position.y = 0.25 - mouth * 0.07 + 0.05 * (1 + mouth * 2.3) - 0.04;
  P.eyes.forEach(e => e.scale.set(eye, eye, 1)); P.pupils.forEach(p => (p.position.x = look * 0.06));
  P.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * brow * 0.42; b.position.y = 0.98 + browY * 0.1; });
  P.sweat.visible = sweat >= 0; P.sweat.position.y = 0.9 - sweat * 0.35;
}
function pose(o = {}) {
  for (const k of ['armL', 'armR', 'legL', 'legR']) P[k].rotation.set(...(o[k] || [0, 0, 0]));
  head.rotation.set(...(o.head || [0, 0, 0])); farmer.position.y = o.hop || 0; farmer.rotation.y = o.turn || 0;
}

// ---------- REWRITE: crowd (one merged box model drawn as instances) and particles ----------
function piece(w, h, d, c, x, y, z, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z);
  const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const chickenGeo = mergeGeometries([
  piece(0.72, 0.62, 0.82, '#ffffff', 0, 0.72, 0), piece(0.42, 0.5, 0.3, '#f2f2f2', 0, 0.98, -0.48),
  piece(0.12, 0.4, 0.55, '#e6e6e6', -0.42, 0.74, -0.02), piece(0.12, 0.4, 0.55, '#e6e6e6', 0.42, 0.74, -0.02),
  piece(0.46, 0.48, 0.44, '#ffffff', 0, 1.22, 0.3), piece(0.14, 0.22, 0.34, '#e53935', 0, 1.55, 0.28),
  piece(0.22, 0.13, 0.22, '#ffb300', 0, 1.2, 0.6), piece(0.1, 0.16, 0.08, '#e53935', 0, 1.06, 0.56),
  piece(0.08, 0.12, 0.04, '#1b1b1b', -0.12, 1.3, 0.53), piece(0.08, 0.12, 0.04, '#1b1b1b', 0.12, 1.3, 0.53),
  piece(0.18, 0.05, 0.04, '#1b1b1b', -0.12, 1.41, 0.53, -0.5), piece(0.18, 0.05, 0.04, '#1b1b1b', 0.12, 1.41, 0.53, 0.5),
  piece(0.09, 0.42, 0.09, '#ff9800', -0.16, 0.21, 0.02), piece(0.09, 0.42, 0.09, '#ff9800', 0.16, 0.21, 0.02),
  piece(0.2, 0.05, 0.28, '#ff9800', -0.16, 0.025, 0.08), piece(0.2, 0.05, 0.28, '#ff9800', 0.16, 0.025, 0.08),
]);
const N = 100, chickens = new THREE.InstancedMesh(chickenGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), N);
chickens.castShadow = chickens.receiveShadow = true; chickens.frustumCulled = false; scene.add(chickens);
const C = [];
for (let i = 0; i < N; i++) {
  const row = Math.floor(i / 10), col = i % 10, xs = (col - 4.5) * 2.3 + (rnd() - 0.5);
  C.push({ xs, zs: 28 + row * 1.6 + rnd() * 1.2, px: xs * 0.62 + (rnd() - 0.5) * 1.2, pz: 2.8 + row * 0.95 + rnd() * 0.8,
           v: 4.2 + rnd() * 0.8, ph: rnd() * 6.28, ry: (rnd() - 0.5) * 1.4 });
}
const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0),
  new THREE.MeshLambertMaterial({ color: '#f3ead2', flatShading: true }), 40);
puffs.frustumCulled = false; scene.add(puffs);
const corn = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), M('#ffd23f'), 80);
corn.castShadow = true; corn.frustumCulled = false; scene.add(corn);
const K = Array.from({ length: 80 }, () => ({ vx: (rnd() - 0.5) * 7, vy: 2.5 + rnd() * 4.5, vz: 2.5 + rnd() * 6, dt: rnd() * 0.22, spin: rnd() * 9 }));

const o3 = new THREE.Object3D();
const tRun = CUT[1] - 0.3, tThrow = word(3, 0) + 0.3, hand = new THREE.Vector3(0.88, 3.3, 1.1);
function chickensAt(t) {
  C.forEach((c, i) => {
    let z = c.zs - (Math.max(0, Math.min(t, tThrow) - tRun) + Math.max(0, t - tThrow) * 1.7) * c.v; const arrived = z <= c.pz; if (arrived) z = c.pz;
    const k = clamp((c.zs - z) / (c.zs - c.pz)), x = lerp(c.xs, c.px, ease(k));
    o3.rotation.order = 'YXZ';
    if (arrived) {                                       // pecking at the corn
      const p = (t * 2.3 + c.ph) % 1;
      o3.position.set(x, 0, z); o3.rotation.set(p < 0.3 ? Math.sin((p / 0.3) * Math.PI) * 0.8 : 0, Math.PI + c.ry, 0);
    } else {                                             // charging: hop, lean, wobble
      const s = t * 11 + c.ph;
      o3.position.set(x, Math.abs(Math.sin(s)) * 0.34, z); o3.rotation.set(0.18, Math.PI + (c.px - c.xs) * 0.03, Math.sin(s) * 0.12);
    }
    o3.scale.setScalar(1.1); o3.updateMatrix(); chickens.setMatrixAt(i, o3.matrix);
    if (i % 2 === 0 && i < 80) {                         // dust kicked up behind runners
      const f = (t * 2.2 + c.ph) % 1, sc = arrived || t < tRun ? 0 : 0.9 * (1 - f) + 0.1;
      o3.position.set(x + Math.sin(c.ph) * 0.3, 0.25 + f * 0.5, z + 0.7 + f * 1.4); o3.rotation.set(f, c.ph, 0); o3.scale.setScalar(sc);
      o3.updateMatrix(); puffs.setMatrixAt(i / 2, o3.matrix);
    }
  });
  chickens.instanceMatrix.needsUpdate = puffs.instanceMatrix.needsUpdate = true;
  K.forEach((k, i) => {
    const u = t - tThrow - k.dt;
    if (u < 0) o3.scale.setScalar(0);
    else {
      const land = (k.vy + Math.sqrt(k.vy * k.vy + 2 * 9.8 * (hand.y - 0.08))) / 9.8, s = Math.min(u, land);
      o3.position.set(hand.x + k.vx * s, hand.y + k.vy * s - 4.9 * s * s, hand.z + k.vz * s);
      o3.rotation.set(k.spin * s, k.spin * s * 0.7, 0); o3.scale.setScalar(1);
    }
    o3.updateMatrix(); corn.setMatrixAt(i, o3.matrix);
  });
  corn.instanceMatrix.needsUpdate = true;
}

// ---------- REWRITE: the five shots (camera moves) and the acting in each ----------
const SHOTS = [
  { cam: [[0.25, 1.3, 7.8], [0.1, 1.5, 6.4]], look: [[0, 3.5, 0], [0, 3.55, 0]], fov: 50, sun: [0, 0, 0] },      // title, farmer shouting
  { cam: [[0, 1.05, 12.5], [0, 1.2, 10.4]], look: [[0, 1.9, 30], [0, 2.05, 30]], fov: 56, sun: [0, 0, 20], sunOff: [10, 22, -14] },        // the stampede
  { cam: [[0.25, 3.2, 3.5], [0.05, 3.15, 2.4]], look: [[0, 2.88, 0], [0, 2.88, 0]], fov: 50, sun: [0, 0, 0] },   // face close-up
  { cam: [[1.9, 3.7, -4.7], [2.3, 4.0, -5.5]], look: [[0, 1.7, 8], [0, 1.5, 8]], fov: 56, sun: [0, 0, 6], sunOff: [10, 22, -12] },      // over-the-shoulder throw
  { cam: [[6.5, 17, 25], [5.5, 15.5, 22.5]], look: [[0, 1.6, 3.2], [0, 1.8, 3.0]], fov: 32, sun: [0, 0, 5] },  // victory wide
];
function act(i, t, k) {
  P.bucket.visible = i === 3; droppedBucket.visible = i === 4;
  if (i === 0) {                                     // shaking a fist, shouting
    pose({ armR: [0, 0, 2.6 + Math.sin(t * 15) * 0.18], armL: [Math.sin(t * 4) * 0.1, 0, -0.15], head: [Math.sin(t * 9) * 0.05, 0, 0] });
    face({ mouth: 0.55 + 0.45 * Math.abs(Math.sin(t * 9)), brow: 1, eye: 1 });
  } else if (i === 2) {                              // shock, then a determined squint
    const d = t >= word(2, 2) - 0.05;
    pose({ head: [0, d ? -0.08 : 0, d ? 0 : Math.sin(t * 40) * 0.02] });
    face(d ? { mouth: 0.05, brow: 1.1, eye: 0.78, look: 1 } : { mouth: 0.75, brow: -0.9, browY: 0.6, eye: 1.35, sweat: prog(t, CUT[2], 0.6) });
  } else if (i === 3) {                              // wind up, throw the corn
    const wind = prog(t, tThrow - 0.35, 0.3), go = prog(t, tThrow - 0.05, 0.18);
    const rx = lerp(lerp(0, 0.9, ease(wind)), -2.2, ease(go));
    pose({ armR: [rx, 0, 0.12], armL: [0, 0, -0.2], legL: [-0.25 * go, 0, 0], legR: [0.25 * go, 0, 0] });
    P.bucket.rotation.x = -rx * 0.4 + go * 1.4; face({ mouth: 0.4, brow: 1 });
  } else if (i === 4) {                              // victory hop
    const hop = Math.abs(Math.sin((t - CUT[4]) * 7)) * 0.45;
    pose({ armL: [0, 0, -2.55 + Math.sin(t * 14) * 0.1], armR: [0, 0, 2.55 - Math.sin(t * 14) * 0.1], hop, legL: [0.2, 0, 0], legR: [-0.2, 0, 0] });
    face({ mouth: 0.6, brow: -0.3, browY: 0.4, eye: 1.05 });
  }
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
  pose(); act(i, t, k); chickensAt(t);
  camera.position.set(...S.cam[0].map((v, j) => lerp(v, S.cam[1][j], k)));
  const look = new THREE.Vector3(...S.look[0].map((v, j) => lerp(v, S.look[1][j], k)));
  const shake = i === 1 ? 0.035 : i === 2 ? 0.05 * (1 - prog(t, CUT[2], 0.35)) : i === 3 ? 0.04 * Math.max(0, 1 - Math.abs(t - tThrow) * 5) : 0;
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
