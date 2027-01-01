// Engine: renderer, soft background blur, lights, builders. Every frame is a pure function of time.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const W = 720, H = 1280, FPS = 30, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, prog = (t, a, d) => clamp((t - a) / d);
export const back = k => { const c = 1.7; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 7; export const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 300);
const BG = 1;                                            // layer 1 = set (can go out of focus), layer 0 = people and props
export const toBack = g => { g.traverse(m => m.layers.set(BG)); return g; };
export const light = l => { l.layers.enableAll(); scene.add(l); if (l.target) scene.add(l.target); return l; };

const cache = {};
export const mat = (c, rough = 0.8, o = {}) => (c.isMaterial ? c : (cache[c + rough + JSON.stringify(o)] ??= new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...o })));
export const glow = c => (cache['g' + c] ??= new THREE.MeshBasicMaterial({ color: c }));
export function add(geo, c, p, x = 0, y = 0, z = 0, rough) { const m = new THREE.Mesh(geo, mat(c, rough)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
export const rbox = (w, h, d, c, p, x, y, z, r = 0.04, rough) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, p, x, y, z, rough);
export const ball = (r, c, p, x, y, z, sx = 1, sy = 1, sz = 1, rough) => { const m = add(new THREE.SphereGeometry(r, 24, 18), c, p, x, y, z, rough); m.scale.set(sx, sy, sz); return m; };
export const cyl = (r1, r2, h, c, p, x, y, z, rough) => add(new THREE.CylinderGeometry(r1, r2, h, 28), c, p, x, y, z, rough);
export const caps = (r, h, c, p, x, y, z, rough) => add(new THREE.CapsuleGeometry(r, h, 6, 14), c, p, x, y, z, rough);
export const group = (p = scene, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
export function canvasTex(w, h, draw) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.ctx = x; return t; }

// a tapered, slightly flattened tube along a smooth curve: hair locks, stems, folds
export function lock(pts, r0, r1, { seg = 12, rad = 7, flat = 0.55, up = V(0, 0, 1), belly = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts), pos = [], nor = [], idx = [], p = V(), n = V(), b = V();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; c.getPoint(t, p); const tan = c.getTangent(t); b.crossVectors(tan, up); if (b.lengthSq() < 1e-4) b.set(1, 0, 0); b.normalize(); n.crossVectors(b, tan).normalize();
    const r = (lerp(r0, r1, t) * (1 + belly * Math.sin(PI * t))) * (i === seg || i === 0 ? 0.3 : 1);
    for (let j = 0; j < rad; j++) { const a = j / rad * 2 * PI, x = Math.cos(a), y = Math.sin(a), q = V().addScaledVector(b, x).addScaledVector(n, y); pos.push(p.x + b.x * x * r + n.x * y * r * flat, p.y + b.y * x * r + n.y * y * r * flat, p.z + b.z * x * r + n.z * y * r * flat); nor.push(q.x, q.y, q.z); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, d = i * rad + (j + 1) % rad; idx.push(a, a + rad, d, d, a + rad, d + rad); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// merge many [geometry, color] pairs into one mesh
export function merged(list, p, rough = 0.7) {
  const gs = list.map(([g, c]) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; });
  const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
// a bendable limb (sleeve, leg): move() re-shapes it every frame through three points
export function limb(p, c, radii, rough = 0.85) {
  const S = 18, R = 14, g = new THREE.BufferGeometry(), pos = new Float32Array((S + 1) * R * 3), nor = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * R + j, d = i * R + (j + 1) % R; idx.push(a, a + R, d, d, a + R, d + R); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat(c, rough, { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; p.add(m);
  const rr = t => { const u = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(u)); return lerp(radii[i], radii[i + 1], ease(u - i)); };
  m.move = (a, b, c2) => {
    const cv = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.55), b.clone().lerp(a.clone().lerp(c2, 0.5), 0.16), b.clone().lerp(c2, 0.45), c2], false, 'centripetal'), q = V(), side = V(), n = V(), up = V(0.13, 0.2, 1).normalize();
    for (let i = 0; i <= S; i++) { const t = i / S; cv.getPoint(t, q); const tan = cv.getTangent(t); side.crossVectors(tan, up).normalize(); n.crossVectors(side, tan); const r = rr(t) * (1 + 0.035 * Math.sin(t * 38));
      for (let j = 0; j < R; j++) { const k = j / R * 2 * PI, x = Math.cos(k), y = Math.sin(k), o = (i * R + j) * 3; for (const [e, ax] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const d = side[ax] * x + n[ax] * y; nor[o + e] = d; pos[o + e] = q[ax] + d * r; } } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return m;
}

// ---------- draw: shadows for everything, then the set (blurred if asked), then the people on top ----------
const rtO = { type: THREE.HalfFloatType, depthBuffer: true }, rtA = new THREE.WebGLRenderTarget(W / 2, H / 2, rtO), rtB = new THREE.WebGLRenderTarget(W / 2, H / 2, { type: THREE.HalfFloatType, depthBuffer: false }), tiny = new THREE.WebGLRenderTarget(2, 2), away = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02); away.position.set(0, 500, 0); away.layers.enableAll();
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quadScene.add(quad);
const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const blurM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec4 s = vec4(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float f = float(i) / 7., g = exp(-2.2 * f * f); s += texture2D(t, clamp(u + d * f, .001, .999)) * g; w += g; } gl_FragColor = s / w; }' });
const outM = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
export function draw(blur) {
  renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(tiny); renderer.render(scene, away); camera.layers.enableAll();   // shadows only: this camera looks at nothing, so the picture itself costs nothing
  if (!blur) { renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); return; }
  camera.layers.set(BG); renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, camera);
  for (const k of [1, 0.55]) for (const [from, to, x, y] of [[rtA, rtB, 1, 0], [rtB, rtA, 0, 1]]) { quad.material = blurM; blurM.uniforms.t.value = from.texture; blurM.uniforms.d.value.set(x * blur * k / W, y * blur * k / H); renderer.setRenderTarget(to); renderer.render(quadScene, quadCam); }
  renderer.setRenderTarget(null); renderer.clear(); quad.material = outM; outM.uniforms.t.value = rtA.texture; renderer.render(quadScene, quadCam); renderer.clearDepth(); camera.layers.set(0); renderer.render(scene, camera);
}
