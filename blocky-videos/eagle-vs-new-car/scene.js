// The eagle vs your new car: sets, acting and camera for each scene. Words, stamps and cut points come from story.json.
import { THREE, W, H, FPS, clamp, lerp, ease, out, back, prog, rnd, renderer, scene, hemi, sun, camera, glow, M, mesh, box, group, cyl, bake, shot } from './engine.js';
import { makeMan, poseMan, makeRifle, makeEagle, poseEagle, makeGoose, poseGoose, makePigeon, makeCar, makeTruck, makeHotdog, makeGrill, makeOwl, makeScarecrow, emblem, card } from './cast.js';

await document.fonts.load('60px "Lilita One"'); await document.fonts.load('900 46px Montserrat');
const STORY = await (await fetch('story.json')).json(), T = await (await fetch('build/timings.json')).json(), L = T.lines, NS = L.length;
const ID = Object.fromEntries(L.map((l, i) => [l.id, i])), CUT = [0, ...L.slice(1).map(l => l.start - 0.1), T.total];
const bare = w => w.toLowerCase().replace(/[^a-z']/g, '');
const at = (id, w, n = 0) => {                         // when a word is spoken in a scene
  const hit = L[ID[id]].words.filter(x => bare(x.w).startsWith(w.replace('shit', 'sht')))[n]; if (!hit) throw new Error(`no word "${w}" in ${id}`); return hit.t;
};
const SUB = L.map((l, i) => [CUT[i], ...(l.cuts || []).map(w => (w === 'end' ? l.end + 0.08 : at(l.id, w) - 0.08)), CUT[i + 1]]);   // camera cuts inside a scene
const s0 = id => CUT[ID[id]], s1 = id => CUT[ID[id] + 1];
const PI = Math.PI, S = Math.sin;

// ---------- sets ----------
const street = group(), court = group(0, -60, 0), park = group(0, -140, 0), prop = group(0, 60, 0);
const gc = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), gx = gc.getContext('2d');
gx.fillStyle = '#a2e07e'; gx.fillRect(0, 0, 2, 2); gx.fillStyle = '#95d672'; gx.fillRect(0, 0, 1, 1); gx.fillRect(1, 1, 1, 1);
const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.magFilter = THREE.NearestFilter; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(60, 60);
for (const g of [street, park]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), new THREE.MeshLambertMaterial({ map: gt })); p.rotation.x = -PI / 2; p.receiveShadow = true; g.add(p); }
const st = group(0, 0, 0, street), pk = group(0, 0, 0, park), ct = group(0, 0, 0, court);
const flat = (w, h, d, c, x, y, z, p = st) => { const m = box(w, h, d, c, x, y, z, p); m.castShadow = false; return m; };
function pine(x, z, s, p) { const t = group(x, 0, z, p); t.scale.setScalar(s); box(0.5, 1.2, 0.5, '#8a5a34', 0, 0.6, 0, t); [[1.8, 2.1, 1.9], [1.4, 1.9, 3.0], [0.95, 1.7, 4.0]].forEach(([r, h, y], i) => mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? '#3f9a52' : '#4cae5c', 0, y, 0, t)); }
function tree(x, z, s, p) { const t = group(x, 0, z, p); t.scale.setScalar(s); box(0.5, 1.6, 0.5, '#8a5a34', 0, 0.8, 0, t); mesh(new THREE.IcosahedronGeometry(1.55, 0), '#5cbf5f', 0, 2.6, 0, t); }
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.5, flatShading: true, fog: false });
function cloud(x, y, z, s, p) { const c = group(x, y, z, p); c.scale.setScalar(s); [[0, 0, 0, 2.3], [2.3, -0.4, 0.3, 1.8], [-2.2, -0.5, 0, 1.7], [0.9, 1.0, -0.2, 1.6]].forEach(([a, b, d, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat); m.position.set(a, b, d); c.add(m); }); return c; }
function house(x, z, wall, roof, door) {
  const b = group(x, 0, z, st); box(11, 5, 7, wall, 0, 2.5, 0, b);
  const tri = new THREE.Shape([new THREE.Vector2(-5.5, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(0, 3.2)]), ga = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 6.9, bevelEnabled: false }), M(wall));
  ga.position.set(0, 5, -3.45); ga.castShadow = ga.receiveShadow = true; b.add(ga);
  for (const s of [-1, 1]) box(6.7, 0.4, 7.9, roof, s * 2.75, 6.8, 0, b).rotation.z = -s * 0.527;
  box(3.4, 3.6, 0.12, '#f6f2e6', 2.9, 1.8, 3.52, b); for (let i = 0; i < 5; i++) box(3.4, 0.05, 0.14, '#d9d2c0', 2.9, 0.4 + i * 0.75, 3.55, b);
  box(2.3, 4.5, 0.1, '#f6f2e6', -1.2, 2.25, 3.5, b); box(1.95, 4.25, 0.1, door ? '#8a5a34' : '#20160f', -1.2, 2.12, 3.53, b);
  box(1.7, 1.4, 0.12, '#ffffff', -3.8, 2.7, 3.52, b); box(1.4, 1.1, 0.14, '#9fd3f0', -3.8, 2.7, 3.55, b); box(1.6, 1.1, 0.12, '#ffffff', 0, 6.2, 3.5, b); box(1.3, 0.8, 0.14, '#9fd3f0', 0, 6.2, 3.53, b);
}
flat(120, 0.03, 4.6, '#9097a0', 0, 0.015, -3.3); for (let x = -58; x < 58; x += 3) flat(1.4, 0.035, 0.18, '#ffd54a', x, 0.02, -3.3);
flat(120, 0.05, 2.0, '#dadde0', 0, 0.025, 0); flat(120, 0.05, 1.4, '#dadde0', 0, 0.025, -6.3);
const HOLE = [6.6, 9.8];                               // the stretch of fence the fight goes through
for (let x = -26; x <= 26; x += 0.8) if (Math.abs(x - 0.3) > 1.3 && (x < HOLE[0] || x > HOLE[1])) box(0.22, 1.1, 0.12, '#f6f2e6', x, 0.55, -8, st);
for (const [a, b] of [[-26, -1], [1.6, HOLE[0]], [HOLE[1], 26]]) box(b - a, 0.14, 0.1, '#f6f2e6', (a + b) / 2, 0.75, -8.08, st);
flat(2.0, 0.04, 3.8, '#dadde0', 0.3, 0.02, -9.6);
house(1.5, -15, '#f3e5c8', '#c4473d', false); house(-13.5, -16, '#b9d3e6', '#4d6b8a', true);
for (let i = 0; i < 90; i++) {
  const a = rnd() * PI * 2, r = 16 + rnd() * 60, x = Math.cos(a) * r, z = S(a) * r;
  if ((Math.abs(x) < 26 && z > -12 && z < 20) || Math.hypot(x - 1.5, z + 15) < 9 || Math.hypot(x + 13.5, z + 16) < 9 || Math.abs(z + 3.3) < 4.5) continue;
  (rnd() < 0.55 ? pine : tree)(x, z, 0.9 + rnd() * 0.7, st);
}
for (const [x, z] of [[-5.6, -11.5], [10.5, -12], [-20.5, -11], [15, -13], [21, -10.5]]) tree(x, z, 1.1, st);
for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, h = mesh(new THREE.IcosahedronGeometry(16, 1), i % 2 ? '#7cc36a' : '#86cc74', Math.cos(a) * 110, -2, S(a) * 110, st); h.scale.y = 0.42; h.castShadow = false; }
const HITCLOUD = cloud(-2, 19, -34, 1.3, street);
[[-14, 22, -60, 1.4], [16, 27, -70, 1.7], [-2, 31, -85, 1.3], [-18, 20, 70, 1.5], [12, 26, 80, 1.8], [30, 22, 20, 1.4], [-34, 24, 10, 1.6]].forEach(c => cloud(...c, street));
bake(st);
const chimney = Array.from({ length: 12 }, (_, i) => { const m = box(0.5, 0.55, 0.9, i % 3 ? '#a7564a' : '#93483d', -1.9 + (i % 2 - 0.5) * 0.5, 6.9 + Math.floor(i / 2) * 0.55, -15.2, street); m.userData = { h: m.position.clone(), v: new THREE.Vector3((rnd() - 0.5) * 9, 4 + rnd() * 6, 2 + rnd() * 5), r: rnd() * 9 }; return m; });
const dish = group(-10.6, 6.9, -12.6, street); box(0.14, 1.2, 0.14, '#7d838c', 0, 0.3, 0, dish); const dd = group(0, 1.1, 0.1, dish); dd.rotation.set(0.9, 0.3, 0); cyl(1.0, 0.16, '#eef0f3', 0, 0, 0, dd, 14); cyl(0.75, 0.05, '#c9ced6', 0, 0.1, 0, dd, 14); box(0.08, 0.7, 0.08, '#7d838c', 0, 0.4, 0, dd); box(0.2, 0.2, 0.2, '#d62d2d', 0, 0.75, 0, dd);
const planks = []; for (let x = HOLE[0] + 0.2; x < HOLE[1]; x += 0.62) { const m = box(0.22, 1.1, 0.12, '#f6f2e6', x, 0.55, -8, street); m.userData = { x, v: new THREE.Vector3((rnd() - 0.5) * 7, 4 + rnd() * 5, 4 + rnd() * 6), r: 4 + rnd() * 10 }; planks.push(m); }
const door = group(-0.7, 0, -11.44, street); box(1.9, 4.2, 0.14, '#8a5a34', 0.95, 2.12, 0, door); for (const y of [1.1, 3.0]) box(1.3, 1.3, 0.06, '#77492a', 0.95, y, 0.07, door); box(0.16, 0.16, 0.16, '#ffcc33', 1.65, 2.0, 0.12, door);

// court room (its own floor far below the street) and the lawyer's table with its own wall
flat(60, 0.1, 40, '#c99b66', 8, -0.05, 0, ct); for (let x = -20; x < 36; x += 2) flat(0.06, 0.02, 40, '#b5854f', x, 0.01, 0, ct);
box(24, 16, 0.4, '#efe3cb', 0, 8, -9.2, ct); box(24, 3, 0.5, '#8a5a34', 0, 1.5, -9.05, ct); for (const x of [-9, -4.6, 4.6, 9]) box(1.1, 16, 0.9, '#fbf5e6', x, 8, -8.9, ct);
box(0.4, 16, 24, '#efe3cb', -13.5, 8, 2, ct); box(0.5, 3, 24, '#8a5a34', -13.35, 1.5, 2, ct);
box(16, 12, 0.4, '#efe3cb', 17, 6, -4.2, ct); box(16, 3, 0.5, '#8a5a34', 17, 1.5, -4.05, ct); for (const x of [12, 17, 22]) box(0.9, 12, 0.7, '#fbf5e6', x, 6, -3.95, ct);
box(8, 3.0, 1.8, '#7a4a2a', 0, 1.5, -5, ct); box(8.4, 0.24, 2.1, '#a0683c', 0, 3.1, -5, ct); for (const x of [-2.7, 0, 2.7]) box(2.1, 1.9, 0.1, '#8d5832', x, 1.5, -4.08, ct); box(5, 1.9, 2.4, '#5e3820', 0, 0.95, -7.2, ct);
for (let r = 0; r < 3; r++) box(1.8, 1.2 * r + 0.3, 9.4, '#7a4a2a', -8.2 - r * 1.8, 0.6 * r + 0.15, 0, ct); box(0.3, 1.5, 9.8, '#a0683c', -7.0, 0.75, 0, ct); box(0.5, 0.2, 10, '#8a5a34', -7.0, 1.55, 0, ct);
box(4.6, 0.22, 1.9, '#a0683c', 17.9, 1.9, 1.2, ct); for (const x of [16, 19.8]) box(0.3, 1.8, 1.5, '#7a4a2a', x, 0.9, 1.2, ct); box(4.2, 1.5, 0.12, '#8d5832', 17.9, 1.05, 2.05, ct); box(0.7, 0.06, 0.5, '#ffffff', 17.2, 2.04, 1.5, ct).rotation.y = 0.3;
bake(ct); card(3, 3, 0.2, 300, (c, w, h) => { c.fillStyle = '#ffcc33'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2c5e'; c.fillRect(16, 16, w - 32, h - 32); emblem(c, w / 2, h / 2 - 10, 15); }, '#c99700', court).position.set(0, 10.2, -8.9);
const gavel = group(2.5, 3.25, -4.6, court); box(0.5, 0.42, 0.42, '#5e3820', 0, 0.3, 0.7, gavel); box(0.12, 0.12, 1.2, '#a0683c', 0, 0.3, 0.1, gavel); box(0.7, 0.12, 0.7, '#5e3820', 2.5, 3.28, -3.9, court);

// park with a pond
flat(18, 0.05, 9, '#dcc891', 0, 0.02, -9, pk); flat(16.6, 0.06, 7.8, '#5db7ea', 0, 0.04, -9, pk); for (let i = 0; i < 8; i++) flat(1.2, 0.02, 0.12, '#bfe6fb', -7 + rnd() * 14, 0.08, -12 + rnd() * 6, pk); flat(60, 0.04, 2.4, '#e2d3a4', 0, 0.02, 0.6, pk);
for (let i = 0; i < 46; i++) { const a = rnd() * PI, r = 17 + rnd() * 34; (rnd() < 0.5 ? pine : tree)(Math.cos(a) * r, -5 - S(a) * r, 1 + rnd() * 0.8, pk); } for (const [x, z] of [[-6.5, -3.5], [7.2, -4], [-10, 1.5], [10.5, 2]]) tree(x, z, 1.15, pk);
for (const y of [1.0, 1.7]) box(3, y < 1.5 ? 0.14 : 0.5, y < 1.5 ? 0.9 : 0.14, '#a0683c', 5, y, y < 1.5 ? -1.6 : -2.05, pk); for (const x of [3.9, 6.1]) box(0.16, 1.0, 0.8, '#3a3d42', x, 0.5, -1.6, pk);
for (let i = 0; i < 14; i++) box(0.1, 1 + rnd() * 0.9, 0.1, '#6d9a45', -8.4 + rnd() * 3, 0.6, -6 - rnd() * 1.2, pk);
[[-10, 20, -50, 1.4], [14, 24, -60, 1.6]].forEach(c => cloud(...c, park)); bake(pk);

// the money and the passport, floating in the sky
const bill = card(9, 4.1, 0.12, 900, (c, w, h) => { c.fillStyle = '#d5e6c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3c7a4c'; c.lineWidth = 22; c.strokeRect(26, 26, w - 52, h - 52); c.lineWidth = 4; c.strokeRect(50, 50, w - 100, h - 100);
  c.fillStyle = '#b4d2a4'; c.beginPath(); c.arc(w / 2, h / 2, 140, 0, 7); c.fill(); c.stroke(); emblem(c, w / 2, h / 2 - 10, 14, { all: '#2f6b40', gap: '#d5e6c8' }); c.fillStyle = '#2f6b40'; c.font = '110px "Lilita One"'; c.textAlign = 'center'; for (const [x, y] of [[125, 160], [w - 125, 160], [125, h - 75], [w - 125, h - 75]]) c.fillText('1', x, y); c.font = '40px "Lilita One"'; c.fillText('ONE', 230, h / 2 + 14); c.fillText('EAGLE', w - 235, h / 2 + 14); }, '#8fb584', prop);
const pass = card(3.6, 5, 0.3, 500, (c, w, h) => { c.fillStyle = '#1d2c5e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9c24a'; c.font = '84px "Lilita One"'; c.textAlign = 'center'; c.fillText('PASSPORT', w / 2, 130); emblem(c, w / 2, h / 2 + 10, 20, { all: '#e9c24a', gap: '#1d2c5e' }); c.fillRect(w / 2 - 60, h - 110, 120, 16); c.fillRect(w / 2 - 60, h - 80, 120, 16); }, '#f3efe2', prop);
[[-9, 6, -30, 1.3], [10, -5, -36, 1.6], [2, 12, -50, 1.5]].forEach(c => cloud(...c, prop));

// ---------- cast ----------
const hero = makeMan({ shirt: '#f7f7f7', pants: '#3a5f9e', hair: '#3b2a1f', cap: '#d62d2d', chain: true, goatee: true, sole: '#d62d2d' });
const ned = makeMan({ shirt: '#5fa36a', pants: '#cdb98d', hair: '#9b9b9b', skin: '#f3c9a5', bald: true, stache: true, shoes: '#6b4a30' });
const suits = [['#f1c095', '#2b211b'], ['#8d5a3b', '#17120f'], ['#e3ab7c', '#3b2a1f']].map(([skin, hair]) => makeMan({ skin, skin2: skin, hair, shirt: '#22252b', pants: '#1b1d22', shoes: '#101114', longSleeves: true, shades: true, tie: '#b3262c' }));
const gun = makeRifle(hero.handR), eagle = makeEagle(1.25), judge = makeEagle(1.5), goose = makeGoose(1.15), pigeon = makePigeon();
const car = makeCar('#e53935'), blue = makeCar('#3f86d8'), trucks = Array.from({ length: 6 }, makeTruck);
const juror = makeEagle(1.0); poseEagle(juror, { brow: 0.9 }); juror.props.forEach(p => juror[p].removeFromParent()); bake(juror.g); const jm = juror.g.children.filter(c => c.isMesh)[0];
const jury = Array.from({ length: 12 }, (_, i) => { const g = group(-8.2 - Math.floor(i / 4) * 1.8, Math.floor(i / 4) * 1.2 + 0.3, -3.3 + (i % 4) * 2.2, court); g.rotation.y = PI / 2; g.add(new THREE.Mesh(jm.geometry, jm.material)); g.children[0].castShadow = g.children[0].receiveShadow = true; return g; }); juror.g.removeFromParent();
const CAR = [3.4, 0, -2.2], HOOD = [1.65, 1.17, 0], ROOF = [-0.25, 2.05, 0], hoodW = [5.05, 1.17, -2.2], roofW = [3.15, 2.05, -2.2];
const own = (p, f) => { const g = group(0, 0, 0, p); f(g); return g; };
const noodles = own(hero.handR, g => { box(0.7, 0.7, 0.7, '#ffffff', 0, 0, 0.15, g); box(0.72, 0.24, 0.72, '#e8202a', 0, -0.05, 0.15, g); box(0.6, 0.1, 0.6, '#f2cf6b', 0, 0.38, 0.15, g); });
const sticks = own(hero.handL, g => { for (const x of [-0.07, 0.07]) box(0.06, 0.06, 1.3, '#8a5a34', x, -0.1, 0.45, g); box(0.22, 0.6, 0.12, '#f2cf6b', 0, -0.35, 0.95, g); });
const hdog = own(hero.handR, g => { g.rotation.x = 1.4; makeHotdog(g); }), bread = own(hero.handR, g => { box(0.62, 1.25, 0.6, '#d99a55', 0, -0.2, 0.05, g); box(0.66, 0.5, 0.64, '#ffffff', 0, -0.2, 0.05, g); });
const pic = own(hero.handR, g => { g.rotation.x = 1.45; card(1.3, 1.5, 0.05, 260, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fd0f5'; c.fillRect(16, 16, w - 32, h - 70); emblem(c, w / 2, h / 2 - 18, 13); }, '#ffffff', g).position.set(0, 0.3, 0.3); });
const sponge = own(hero.handR, g => { box(0.6, 0.34, 0.46, '#ffd23f', 0, 0, 0.05, g); box(0.6, 0.08, 0.46, '#3fae5a', 0, 0.2, 0.05, g); }), hkeys = own(hero.handR, g => { box(0.1, 0.4, 0.05, '#ffcc33', -0.07, -0.2, 0.1, g); box(0.22, 0.22, 0.08, '#d62d2d', 0, -0.45, 0.1, g); });
const hprops = { noodles, sticks, hdog, bread, pic, sponge, hkeys };
const hose = own(ned.handR, g => { cyl(0.1, 0.7, '#3fae5a', 0, -0.2, 0.2, g).rotation.x = 1.2; box(0.16, 0.16, 0.3, '#ffcc33', 0, -0.32, 0.55, g); }), phone = own(ned.handL, g => box(0.3, 0.6, 0.1, '#22252b', 0, 0, 0.2, g));
const POT = [-5.75, 0, -5.3], plant = group(...POT, street), pot = own(plant, g => { cyl(0.55, 0.8, '#c96f3b', 0, 0.4, 0, g, 8); cyl(0.62, 0.18, '#b55f2e', 0, 0.78, 0, g, 8); }), leaves = own(plant, g => { box(0.12, 0.9, 0.12, '#4f8f3f', 0, 1.2, 0, g); for (let i = 0; i < 9; i++) { const a = i * 2.2, m = box(0.7, 0.12, 0.34, i % 2 ? '#55b85a' : '#3f9a52', Math.cos(a) * 0.4, 1.1 + i * 0.1, S(a) * 0.4, g); m.rotation.set(0, -a, 0.4); } box(0.36, 0.36, 0.36, '#ff8fca', 0, 2.05, 0, g); box(0.16, 0.16, 0.4, '#ffd23f', 0, 2.05, 0, g); });
const shards = Array.from({ length: 16 }, (_, i) => { const m = box(0.3, 0.3, 0.12, ['#c96f3b', '#55b85a', '#5b3a22'][i % 3], 0, 0, 0, street); m.userData = { v: new THREE.Vector3((rnd() - 0.5) * 8, 4 + rnd() * 5, 1 + rnd() * 5), r: rnd() * 12 }; return m; });
const puddle = flat(1, 0.03, 1, '#7cc8f2', POT[0], 0.035, POT[2] + 0.2, street), grill = makeGrill(), owl = makeOwl(), crow = makeScarecrow(), cover = group();
const buildCover = c => { box(4.85, 0.9, 2.2, '#2f78d8', 0, 0.82, 0, c); box(2.6, 0.92, 2.02, '#2f78d8', -0.25, 1.65, 0, c); box(4.87, 0.1, 2.22, '#245fb0', 0, 0.42, 0, c); box(2.62, 0.08, 2.04, '#245fb0', -0.25, 1.24, 0, c); }; buildCover(cover);
const cape = own(eagle.tipR, g => { box(0.12, 2.4, 1.6, '#2f78d8', 0.7, -1.1, 0.4, g); box(0.14, 2.4, 0.14, '#245fb0', 0.7, -1.1, 0.4, g); });
const film = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.84, 1.9), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })); film.position.set(...CAR).add(new THREE.Vector3(-0.25, 1.54, 0)); scene.add(film);
const tag = own(car.g, g => { box(1.0, 0.7, 0.04, '#fff27a', -0.3, 1.5, 0.98, g); box(0.7, 0.1, 0.05, '#1d1d1d', -0.3, 1.62, 0.99, g); box(0.5, 0.1, 0.05, '#e8202a', -0.3, 1.42, 0.99, g); });
const splatGeo = g => { for (const [w, d, x, z, r] of [[1.0, 0.8, 0, 0, 0], [0.6, 1.2, 0.1, 0.05, 0.3], [1.3, 0.36, -0.1, -0.1, 0.4], [0.3, 0.3, 0.75, 0.4, 0], [0.24, 0.24, -0.7, 0.5, 0.5]]) { const m = box(w, 0.07, d, '#f6f6ee', x, 0.03 + rnd() * 0.02, z, g); m.rotation.y = r; } box(0.4, 0.09, 0.36, '#d9d9cc', -0.05, 0.06, 0, g); box(0.2, 0.1, 0.2, '#8b8f7a', 0.14, 0.07, 0.12, g); bake(g); };
const mkSplat = (p, x, y, z, s) => { const g = group(x, y, z, p); splatGeo(g); g.userData.s = s; return g; };
const sHood = mkSplat(car.g, ...HOOD, 1.05), sRoof = mkSplat(car.g, 0.3, ROOF[1], 0.05, 0.85), sBlue = mkSplat(blue.g, ...ROOF, 1.0), sLast = mkSplat(car.g, HOOD[0] - 0.1, HOOD[1], 0.5, 0.95), drop = box(0.5, 0.6, 0.5, '#f6f6ee'); box(0.3, 0.4, 0.3, '#f6f6ee', 0, 0.45, 0, drop);
const dent = own(car.g, g => { box(0.6, 0.03, 0.6, '#8f1f1c', 2.0, 1.17, 0.6, g).rotation.y = 0.6; box(0.34, 0.035, 0.34, '#4a1210', 2.0, 1.175, 0.6, g); for (let i = 0; i < 5; i++) { const a = i * 1.26, m = box(0.4, 0.03, 0.05, '#4a1210', 2 + Math.cos(a) * 0.4, 1.172, 0.6 + S(a) * 0.35, g); m.rotation.y = -a; } });
const blink = own(car.g, g => { for (const x of [2.33, -2.33]) box(0.08, 0.26, 0.3, glow('#ffb000'), x, 0.92, 0.88, g); box(0.3, 0.16, 0.06, glow('#ffb000'), 1.9, 0.95, 1.01, g); });
const sparks = [[1.7, 1.45, 1.08], [-0.6, 2.25, 0.98], [-1.9, 1.4, 1.08], [0.3, 0.9, 1.1], [2.2, 1.2, 1.0]].map(p => { const g = group(...p, car.g); for (const r of [0, PI / 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.02), glow('#ffffff')); m.rotation.z = r; g.add(m); } return g; });
const shadow = own(scene, g => {                       // the eagle's shadow sweeping over the street
  const half = [[0, 2.6], [0.45, 2.3], [0.55, 1.5], [1.4, 1.35], [3.2, 1.7], [4.6, 0.9], [4.5, 0.4], [4.0, 0.5], [3.9, 0.0], [3.3, 0.2], [3.1, -0.3], [2.4, 0.0], [1.2, -0.5], [0.6, -0.8], [0.9, -2.3], [0, -2.0]];
  const sh = new THREE.Shape([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: '#0c1a10', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = PI / 2; g.add(m);
});
const bucket = own(scene, g => { cyl(0.5, 0.8, '#8a8f98', 0, 0.4, 0, g, 10); cyl(0.44, 0.1, '#ffffff', 0, 0.82, 0, g, 8); for (let i = 0; i < 5; i++) box(0.24, 0.24, 0.24, '#ffffff', -0.3 + i * 0.15, 0.9 + (i % 2) * 0.12, (i % 3) * 0.15 - 0.1, g); bake(g); });
const inst = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = !!sh; scene.add(m); return m; };
const water = inst(new THREE.BoxGeometry(0.12, 0.12, 0.12), M('#7fd0ff'), 26), suds = inst(new THREE.BoxGeometry(0.28, 0.28, 0.28), M('#ffffff'), 24), tracer = inst(new THREE.BoxGeometry(0.09, 0.09, 1.5), glow('#ffe26a'), 14), shells = inst(new THREE.BoxGeometry(0.07, 0.07, 0.16), M('#d4a72c'), 40, true);
const NF = 260, feathers = inst(new THREE.BoxGeometry(0.1, 0.36, 0.18), new THREE.MeshLambertMaterial({ color: '#ffffff' }), NF);
const FEA = Array.from({ length: NF }, (_, i) => { feathers.setColorAt(i, new THREE.Color(['#5a3a24', '#fbfaf4', '#8d7a63', '#15171a'][i % 4])); return { u: i / NF, d: new THREE.Vector3(rnd() - 0.5, rnd() * 0.9, rnd() - 0.5).normalize().multiplyScalar(2 + rnd() * 4), w: rnd() * 6, p: rnd() * 8 }; });
const ball = own(scene, g => { for (let i = 0; i < 9; i++) mesh(new THREE.IcosahedronGeometry(0.75 + rnd() * 0.55, 0), new THREE.MeshLambertMaterial({ color: i % 2 ? '#efe9dc' : '#dcd3c0', flatShading: true }), (rnd() - 0.5) * 2, (rnd() - 0.5) * 1.8, (rnd() - 0.5) * 1.6, g); });
const mob = own(scene, g => { const w = box(2.2, 0.16, 1.0, '#5a3a24', 1.3, 0, 0, group(0, 0, 0, g)); w.userData.a = 1; const n = group(0, 0, 0, g); box(0.34, 2.4, 0.34, '#15171a', 0, 1.3, 0, n); box(0.54, 0.5, 0.9, '#15171a', 0, 2.5, 0.2, n); box(0.58, 0.24, 0.26, '#ffffff', 0, 2.4, 0.1, n); const e = group(0, 0, 0, g); box(0.8, 0.7, 0.8, '#fbfaf4', 0, 1.7, 0, e); box(0.34, 0.26, 0.6, '#ffb81c', 0, 1.65, 0.6, e); });
const POW = own(scene, g => { for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.3, 0.08), glow(i % 2 ? '#ffd23a' : '#ff7a1a')); m.position.set(Math.cos(i * 1.05) * 2.0, S(i * 1.05) * 2.0, 0.8); m.rotation.z = i * 1.05 - PI / 2; g.add(m); } });
const all = [hero.g, ned.g, ...suits.map(s => s.g), eagle.g, judge.g, goose.g, pigeon.g, car.g, blue.g, ...trucks.map(t => t.g), grill, owl, crow.g, cover, film, drop, shadow, bucket, ball, mob, POW];

// ---------- story clock ----------
const K = { land: at('splat', 'lands'), again: at('again', 'again'), cover: at('cover', 'put') + 0.15, rip: at('cover', 'rips'), spray0: at('snap', 'nope'), spray1: s1('spray') - 0.1, chim: at('spray', 'chimney') + 0.15, dish: at('spray', 'satellite') + 0.25, cloud: at('spray', 'cloud') + 0.05,
  catch: at('bullet', 'catches') + 0.1, dent: at('bullet', 'back'), fall: at('actor', 'falls') + 0.1, take: at('hotdog', 'takes'), blueHit: at('service', 'guess') + 0.35, fence: 0, pot: 0, wash: at('clean', 'wash'), last: s1('thanks') - 0.66, mom: s0('mom') };
const FS = SUB[ID.fight]; K.fence = lerp(FS[1], FS[2], 0.42); K.pot = lerp(FS[2], FS[3], 0.36);
function ballAt(t, v) {                                // the dust ball of the fight: over the roof, through the fence, across the yard
  if (t < FS[1]) { const x = lerp(-5.5, 8.5, prog(t, FS[0], FS[1] - FS[0])); return v.set(x, 8.6 - 0.58 * Math.abs(x - 1.5) + 1.2 + Math.abs(S(t * 9)) * 1.1, -12.2); }
  if (t < FS[2]) { const k = prog(t, FS[1], FS[2] - FS[1]); return v.set(8.2 - k * 1.2, 1.5 + Math.abs(S(t * 9)) * 0.7, lerp(-12.5, 0, k)); }
  const k = prog(t, FS[2], FS[3] - FS[2]); return v.set(lerp(1.5, -13.5, k), 1.6 + Math.abs(S(t * 8)) * 0.8, -5.2);
}

// ---------- acting ----------
const PROUD = { mouth: 0.55, brow: -0.2, browY: 0.3, wide: 1.3 }, SHOCK = { mouth: 0.8, brow: -0.9, browY: 0.6, eye: 1.35 }, MAD = { mouth: 0.3, brow: 1.1, eye: 1 }, CALM = { mouth: 0.05, shut: true, brow: -0.35, browY: 0.2, wide: 1.4 };
const HM = o => { poseMan(hero, o); for (const k in hprops) hprops[k].visible = (o.hold || '').split(' ').includes(k); hero.shades.visible = !!o.shades; hero.vest.visible = !!o.vest; gun.g.visible = !!o.gun; gun.flash.visible = false; };
const EG = o => { poseEagle(eagle, o); cape.visible = !!o.cape; };
const X = [-0.9, 0, 0.2];                              // where you stand
const fly = (t, a = 0.7, f = 11) => a * S(t * f);
const nedWater = (t, o = {}) => { poseMan(ned, { at: [-7.6, 0, -5.6], turn: 0.35, armR: [-0.95, 0, 0.35], armL: o.phone ? [-2.2, 0, -0.14] : [0, 0, -0.12], head: o.head || [0, 0.1 + 0.04 * S(t * 2), 0], face: o.face || { mouth: 0.05, brow: 0.9, look: 1, eye: 1 }, ...o.pose }); phone.visible = !!o.phone; hose.visible = true; W_ON = true; };
let W_ON = false, SUDS = null, FLASH = 0, DIM = 0;
const carAt = (c, x = CAR[0], y = 0, z = CAR[2]) => { c.g.visible = true; c.g.position.set(x, y, z); c.g.rotation.set(0, 0, 0); };
const parked = [[-6.2, -4.3], [-12.6, -4.0], [-19, -4.4], [11.2, -4.3], [17.6, -4.0], [24, -4.4]];
const trucksAt = (t, t0) => trucks.forEach((tr, i) => {
  const left = i < 3, k = out((t - t0 - (i % 3) * 0.14) / 1.5), x = lerp(left ? parked[i][0] - 55 : parked[i][0] + 55, parked[i][0], k);
  tr.g.visible = true; tr.g.position.set(x, 0, parked[i][1]); tr.g.rotation.y = (left ? 0 : PI) + (1 - k) * 0.5 * (i % 2 ? 1 : -1) + 0.12 * (i % 2 ? 1 : -1); const on = Math.floor(t * 7 + i) % 2; tr.red.visible = !!on; tr.blue.visible = !on;
});
const spray = (t, o = {}) => { HM({ at: X, gun: true, armR: [-(PI / 2 + 0.75 + 0.1 * S(t * 9)) + 0.05 * S(t * 70), 0, 0], armL: [-(PI / 2 + 0.6), 0, 0.42], legL: [-0.2, 0, 0], legR: [0.25, 0, 0], turn: 1.75 + 0.2 * S(t * 5), face: { mouth: 0.6 + 0.4 * Math.abs(S(t * 14)), brow: 1.2, eye: 0.9 }, ...o }); };
const guns = t => t >= K.spray0 && t < K.spray1;
const EON = [3.1, 2.0, -2.2];                          // eagle standing on the car roof

const ACT = {
  car(t, s) { carAt(car); if (s === 0) HM({ at: [-0.25, 0, 0.2], shades: true, armR: [-1.35, 0, 0.25], armL: [0, 0, -0.45], head: [0, -0.15 + 0.05 * S(t * 3), 0], turn: -0.2, face: PROUD });
    else if (s === 1) HM({ at: X, hold: 'noodles sticks', armR: [-0.8, 0, -0.35], armL: [-1.5 + 0.35 * S(t * 9), 0, 0.42], head: [0.12, 0, 0], face: { mouth: 0.5 + 0.4 * S(t * 9), brow: -0.5, browY: 0.2, look: 0 } });
    else HM({ at: [0.4, 0, -4.3], shades: true, armR: [-0.3, 0, 2.3], armL: [0, 0, -2.3], turn: 0.5, hop: Math.abs(S(t * 7)) * 0.3, face: PROUD }); },
  neighbor(t, s) { carAt(car); film.visible = true; tag.visible = true; nedWater(t); },
  splat(t, s, k) { carAt(car); if (s === 0) { shadow.visible = true; shadow.position.set(lerp(-9, 11, k), 0.07, lerp(3.4, 1.6, k)); shadow.rotation.y = 1.65; HM({ at: X, turn: 1.2, armR: [-1.2, 0, 0.3], face: PROUD }); }
    if (s === 1) { HM({ at: [1.0, 0, -4.6], turn: 1.1, face: t > K.land ? SHOCK : PROUD }); }
    if (s === 2) { HM({ at: [2.2, 0, 0.3], turn: 0.55, armL: [0, 0, -2.7], armR: [0, 0, 2.7], head: [0.12, 0.35, 0.05 * S(t * 26)], face: { ...SHOCK, sweat: prog(t, SUB[ID.splat][2], 2) } }); EG({ at: [lerp(5.6, 3.6, k), lerp(6.4, 7.4, k), -7], turn: -0.6, flap: fly(t), tilt: 0.9, tuck: 1, jaw: 0.4 }); } },
  question(t, s) { const d = ease(prog(t, s0('question') + 0.7, 1.1)); carAt(car); HM({ at: [-1.75, 0, 0.3], turn: 1.2, armL: [-0.35, 0, -0.35], armR: [-0.35, 0, 0.35], head: [-0.25 * (1 - d), 0, 0], face: MAD });
    EG({ at: [lerp(7, 1.75, d), lerp(8.5, 0.05, d), 0.3], turn: -1.15, ...(d < 0.97 ? { flap: fly(t), tilt: 0.5 * (1 - d) } : t < at('question', 'touch') ? {} : { flap: 0.35 + 0.1 * S(t * 6) }), brow: 1, tuck: 1 - d, jaw: t > at('question', 'touch') ? 0.7 : 0 }); },
  law(t, s) { carAt(car); if (s === 0 || s === 3) EG({ at: EON, turn: s ? 0.1 : 0.35, flap: s ? undefined : 0.55 + 0.08 * S(t * 5), brow: s ? 0.9 : 0.6, head: s ? [0, 0, 0.1 * S(t * 2)] : [0, 0.2, 0], jaw: s && t > at('law', 'year') ? 0.5 : 0 });
    bill.visible = s === 1; pass.visible = s === 2; const u = S(t * 2.4); bill.rotation.set(0.05 * u, 0.4 * u, 0.06); pass.rotation.set(0.06 * u, 0.45 * u, -0.05); },
  again(t, s) { carAt(car); const d = ease(prog(t, s0('again') + 0.2, 1.1)); HM({ at: [-0.3, 0, -0.3], turn: 1.0, head: [-0.2, 0, 0], armL: [0, 0, -0.4], armR: [0, 0, 0.4], face: s === 2 ? { ...SHOCK, sweat: 0.5 } : MAD });
    if (s === 0) EG({ at: [lerp(9, 3.1, d), lerp(9, 2.0, d), -2.2], turn: -0.75, ...(d < 0.97 ? { flap: fly(t), tilt: 0.5 * (1 - d), tuck: 1 - d } : {}) });
    if (s === 1) EG({ at: EON, turn: -0.1, brow: 1.1, eye: 1 - 0.25 * prog(t, SUB[ID.again][1], 0.6) });
    if (s === 2) { const q = prog(t, K.again - 0.35, 0.25); EG({ at: [2.45, 2.0, -2.2], turn: 0.5 - 1.9 * q, tilt: 0.5 * q, tailUp: 1.1 * q, brow: 0.2 }); } },
  hotdog(t, s, k) { carAt(car); grill.visible = true; if (s === 0) { const g = ease(prog(t, K.take - 0.05, 0.18)) * (1 - prog(t, K.take + 0.3, 0.3)), got = t > K.take + 0.12; grill.position.set(-3.4, 0, -1.3);
      HM({ at: [-1.55, 0, 0.3], turn: 1.05, hold: got ? '' : 'hdog', armR: [-1.45, 0, -0.1], armL: [0, 0, -0.2], face: got ? { mouth: 0.1, brow: -0.6, eye: 1.2 } : { mouth: 0.5, brow: -0.6, browY: 0.3, wide: 1.3 } }); EG({ at: [1.6, 0.05, 0.3], turn: -1.05, tilt: 0.45 * g, wear: got && t < K.take + 0.75 ? 'dog' : '', jaw: got ? 0.3 : 0.2 + 0.1 * S(t * 6), brow: 0.4 }); }
    else { const y = lerp(1.7, 8.4, k * k), x = lerp(-1.2, 2.8, k); grill.position.set(x, y, -1.4); grill.rotation.z = 0.14 * S(t * 8); EG({ at: [x, y + 2.05, -1.5], turn: 0.5, flap: fly(t, 0.8, 15), tilt: 0.35, jaw: 0.5 }); HM({ at: [-1.55, 0, 0.6], turn: 0.7, armL: [0, 0, -2.4], armR: [0, 0, 2.4], head: [-0.4, 0, 0], face: SHOCK }); } },
  owl(t, s) { carAt(car); owl.visible = true; if (s === 0) { owl.position.set(1.3, 0, 0.3); owl.rotation.y = -0.2; HM({ at: [-1.0, 0, 0.1], turn: 0.25, armR: [-1.5, 0, -0.35], armL: [0, 0, -0.45], face: PROUD }); }
    else { owl.position.set(1.15, 0, 0.5); owl.rotation.y = -0.15; owl.rotation.z = 0.05 * S(t * 5); EG({ at: [-0.6, 0.05, 0.4], turn: 0.15, wl: { a: -1.32, f: 1 }, wr: { a: 0.12, f: 0.3, x: 0, b: -0.2 }, head: [0, 0.3, 0.12 * S(t * 5)], brow: -0.4, jaw: 0.35 + 0.35 * S(t * 11) }); HM({ at: [-3.0, 0, -4.4], turn: 0.5, armL: [0, 0, -0.5], armR: [0, 0, 0.5], face: { mouth: 0.05, brow: 0.9 } }); } },
  scarecrow(t, s) { carAt(car); crow.g.visible = true; crow.g.position.set(1.35, 0, 0); crow.g.rotation.y = -0.15; crow.dummy.visible = s === 0; if (s === 0) HM({ at: [-1.4, 0, 0.2], turn: 0.3, armR: [-1.4, 0, 0.1], armL: [-0.5, 0, -0.3], face: PROUD });
    else EG({ at: [-0.75, 0.05, 0.6], turn: 0.2, wear: 'hat', brow: 0.8, head: [0, 0, 0.16 * S(t * 3)], wl: { a: -1.32, f: 1 }, wr: { a: -0.95, f: 0.75 } }); },
  cover(t, s) { carAt(car); const T0 = K.rip, r = ease(prog(t, T0 - 0.05, 0.4)); if (s === 0) { cover.visible = t > K.cover; cover.position.set(CAR[0], lerp(3.4, 0, back(prog(t, K.cover, 0.38))), CAR[2]); const f = ease(prog(t, K.cover - 0.2, 0.3)); HM({ at: [-0.4, 0, -0.4], turn: 1.3, armR: [0.6 - 2.5 * f, 0, 0.2], armL: [0.6 - 2.5 * f, 0, -0.2], face: { mouth: 0.4, brow: 0.8 } }); }
    else { cover.visible = r < 1; cover.position.set(CAR[0] - 1.5 * r, 5.5 * r, CAR[2]); cover.scale.setScalar(1 - 0.7 * r); const bow = ease(prog(t, at('cover', 'bow') - 0.35, 0.3)); HM({ at: [-2.0, 0, -0.4], turn: 1.0, armL: [0, 0, -0.3], armR: [0, 0, 0.3], face: r > 0.3 ? SHOCK : PROUD });
      EG({ at: [1.0, 0.05, 0.5], turn: 0.1, cape: r > 0.6, tilt: 0.75 * bow, wl: { a: -0.9 - 0.5 * bow, f: 0.2, y: -0.5 * bow }, wr: { a: lerp(-0.9, 0.42, r) - 0.4 * bow, f: 0.35 }, head: [0.3 * bow, 0, 0], brow: r > 0.5 ? -0.2 : 0.8 }); } },
  calm(t, s) { carAt(car); if (s === 0) HM({ at: X, hold: '', head: [-0.1 - 0.06 * S(t * 2.6), 0, 0.03 * S(t * 2)], armL: [0, 0, -0.15], armR: [0, 0, 0.15], face: CALM });
    else { const e = at('calm', 'sponge'), k = prog(t, SUB[ID.calm][1], e - SUB[ID.calm][1]); if (k < 1) HM({ at: [0.3, 0, lerp(-7.6, -12.6, k)], turn: PI, legL: [0.5 * S(t * 11), 0, 0], legR: [-0.5 * S(t * 11), 0, 0], armL: [-0.4 * S(t * 11), 0, -0.1], armR: [0.4 * S(t * 11), 0, 0.1] }); door.rotation.y = k < 0.97 ? 1.9 * ease(prog(k, 0.15, 0.4)) : 1.9 * (1 - ease(prog(t, e, 0.22))); } },
  snap(t) { carAt(car); const u = t - K.spray0; HM({ at: [0.3, 0, lerp(-12.4, -10.6, out(u / 0.25))], gun: true, armR: [-(PI / 2 + 0.38) + 0.04 * S(t * 70), 0, -0.1], armL: [-(PI / 2 + 0.3), 0, 0.42], legL: [-0.2, 0, -0.1], legR: [0.2, 0, 0.1], face: { mouth: 0.7 + 0.3 * S(t * 15), brow: 1.3, eye: 1.1 } }); const d = Math.max(0, u + 0.06); door.position.set(-0.7 - 2.6 * d, 3.2 * d - 6 * d * d, -11.44 + 9 * d); door.rotation.set(5 * d, 3 * d, 4 * d); },
  spray(t, s) { carAt(car); if (s !== 3) spray(t, s === 0 ? {} : { turn: s === 1 ? PI - 0.35 : -PI + 0.55 }); EG({ at: s === 3 ? EON : [3.4, 6.6 + 0.3 * S(t * 3), -4.4], turn: s === 3 ? 0.1 : -0.7, ...(s === 3 ? {} : { flap: fly(t, 0.6, 9), tilt: 0.3 }), brow: s === 3 ? 0.1 : 0.5 }); },
  bullet(t, s) { carAt(car); const got = t > K.catch, spat = t > at('bullet', 'spits') + 0.12; EG({ at: s === 0 ? EON : [3.5, 2.0, -2.2], turn: s === 0 ? -0.1 : 0.75, wear: got && !spat ? 'bullet' : '', jaw: got ? 0.12 : 0.9, brow: got ? 1 : 0.5, head: s === 0 ? [got ? 0.12 * Math.exp(-(t - K.catch) * 6) : 0, 0, 0] : [spat ? 0.35 : -0.15, 0.3, 0], tilt: s && !spat ? -0.15 : 0.1 }); if (s) HM({ at: [1.0, 0, -4.6], turn: 0.9, gun: true, armR: [-0.2, 0, 0.2], face: t > K.dent ? SHOCK : { mouth: 0.2, brow: -0.4 } }); },
  sirens(t, s) { carAt(car); FLASH = 1; if (s === 0) HM({ at: X, gun: true, armR: [0.55, 0, 0.1], armL: [0.45, 0, -0.1], head: [0, 0.6 * S(t * 3.2), 0], face: { mouth: 0.35, brow: -0.9, browY: 0.5, eye: 1.25, look: S(t * 3.2), sweat: prog(t, s0('sirens'), 1.4) } });
    nedWater(t, s ? { phone: true, head: [0, -0.1, 0], face: { mouth: 0.05, brow: -0.3, browY: 0.4, look: S(t * 4.5) > 0 ? 1 : -1, wide: 0.8 } } : {}); },
  trucks(t, s) { FLASH = 1; carAt(car); trucksAt(t, s0('trucks') + 0.1); const j = at('trucks', 'jumps'); if (s >= 1) suits.forEach((m, i) => poseMan(m, { at: [-5.3 + i * 1.65, 0, -0.3 + (i === 1 ? 0.5 : 0)], hop: s === 1 ? 1.4 * S(PI * prog(t, j - 0.35 + i * 0.12, 0.45)) : 0, turn: s === 2 ? 0.9 : 0.1, armL: s === 1 ? [-1.2, 0, 0.75] : [0, 0, -0.1], armR: s === 1 ? [-1.25, 0, -0.75] : [-1.5, 0, 0], face: { mouth: 0.02, brow: 0.9 } }));
    if (s === 2) { HM({ at: X, turn: -0.15, armL: [0, 0, -2.75], armR: [0, 0, 2.75], head: [0, -0.2, 0.03 * S(t * 20)], face: { ...SHOCK, mouth: 0.4, sweat: prog(t, SUB[ID.trucks][2], 1.5) } }); EG({ at: [1.35, 0.05, -0.9], turn: -0.3, brow: 0.9, jaw: 0.4 + 0.3 * S(t * 12), wl: { a: 0.5, f: 0.3 } }); } },
  actor(t, s) { FLASH = 0.6; carAt(car); trucksAt(t, -9); if (s === 0) { HM({ at: [0.9, 0, 0.4], turn: 0.75, armR: [-1.35 + 0.08 * S(t * 10), 0, 0.1], armL: [-0.7 + 0.3 * S(t * 8), 0, -0.6], face: { mouth: 0.5 + 0.5 * S(t * 15), brow: -0.6, sweat: 0.4 } }); poseMan(suits[1], { at: [-1.2, 0, 0.0], turn: 0.7, armL: [-1.2, 0, 0.75], armR: [-1.25, 0, -0.75], face: { brow: 0.8 } }); }
    else { const f = ease(prog(t, K.fall, 0.5)), wink = t < K.fall - 0.25; EG({ at: [-1.7 - 1.5 * f, 0.05 + 0.65 * f, 0.9], turn: 0.1, roll: -1.45 * f, brow: wink ? 0.7 : -1.2, browY: 0.4, jaw: wink ? 0 : 0.7 + 0.2 * S(t * 12), wl: { a: lerp(-1.32, 0.5 + 0.12 * S(t * 9), f), f: 1 - f * 0.6, b: 0.5 * f }, wr: { a: -1.32, f: 1 }, head: [0, 0.15, 0.25 * f * S(t * 3)], shut: !wink && f > 0.9 && S(t * 2.4) > 0 });
      suits.forEach((m, i) => poseMan(m, { at: [-4.1 + i * 2.1, 0, -1.6], turn: 0.1, armL: f > 0.3 ? [0, 0, -2.6] : [0, 0, -0.1], armR: f > 0.3 ? [0, 0, 2.6] : [0, 0, 0.1], face: f > 0.3 ? { mouth: 0.8, brow: -0.8, browY: 0.5 } : { brow: 0.6 } })); } },
  blanket(t, s) { FLASH = 0.5; carAt(car); trucksAt(t, -9); const j = t > at('blanket', 'give'); EG({ at: [-1.5, -0.35, 0.5], turn: 0.05, wear: j ? 'blanket juice' : 'blanket', brow: -1.1, browY: 0.3, jaw: 0.1, head: [0.15, 0, 0.04 * S(t * 9)] });
    poseMan(suits[0], { at: [-3.4, 0, 0.0], turn: 0.75, armR: [-0.9, 0, 0.1], armL: [-0.7, 0, 0], head: [0.25, 0, 0], face: { mouth: 0.15, brow: -0.9, browY: 0.3 } }); poseMan(suits[2], { at: [0.4, 0, 0.0], turn: -0.75, armL: [j ? -1.1 : -0.7, 0, 0], armR: [-0.6, 0, 0], head: [0.25, 0, 0], face: { mouth: 0.15, brow: -0.9, browY: 0.3 } });
    if (s === 1) poseMan(suits[1], { at: [4.5, 0, 0.6], turn: 0, armR: [-2.0, 0, -0.5], head: [0.12 + 0.05 * S(t * 16), 0, 0.12], face: { mouth: 0.6 + 0.3 * S(t * 16), brow: -1.2, browY: 0.3, wide: 1.2, tears: t * 1.7 } }); },
  court(t, s) { poseEagle(judge, { at: [0, -58.1, -6.6], wear: 'robe wig', brow: 1, head: [0.12, 0.25 * S(t * 1.6), 0] }); jury.forEach((g, i) => (g.children[0].rotation.y = 0.18 * S(t * 2 + i))); lawyer(t, 0); HM({ at: [19.3, -60, 0.0], turn: -0.12, armL: [-0.3, 0, 0.2], armR: [-0.3, 0, -0.2], head: [0.05, -0.55 * prog(t, at('court', 'pigeon') - 0.1, 0.3), 0], face: t > at('court', 'pigeon') ? { mouth: 0.15, brow: -0.7, browY: 0.4, eye: 1.2, look: -1 } : { mouth: 0.05, brow: -0.6, sweat: 0.3 } }); },
  guilty(t, s) { const up = prog(t, at('guilty', 'stands'), 0.25) - prog(t, at('guilty', 'sits') + 0.1, 0.25), c = at('guilty', 'coo'); lawyer(t, up, t > c && t < c + 0.4); const g = at('guilty', 'guilty'); HM({ at: [19.3, -60, 0.0], turn: s === 2 ? 0 : -0.12, armL: s === 2 ? [0, 0, -2.6] : [-0.3, 0, 0.2], armR: s === 2 ? [0, 0, 2.6] : [-0.3, 0, -0.2], head: [0.05, s === 2 ? 0 : -0.5, 0], face: s === 2 ? { ...SHOCK, sweat: prog(t, SUB[ID.guilty][2], 1.5) } : { mouth: 0.1, brow: -0.7, browY: 0.4, look: -1 } });
    const b = t < g ? out((t - g + 0.35) / 0.3) : 1 - prog(t, g, 0.07); GAVEL = t < g ? -1.1 * b : -1.1 * b; poseEagle(judge, { at: [0, -58.1, -6.6], wear: 'robe wig', brow: 1.2, jaw: t > g && t < g + 0.45 ? 1 : 0.15, wr: { a: lerp(-0.5, 0.6, b), f: 0.2, y: -0.7 }, head: [t > g ? 0.2 : 0, 0, 0] }); },
  sentence(t, s) { poseEagle(judge, { at: [0, -58.1, -6.6], wear: 'robe wig', brow: 1, jaw: 0.4 + 0.4 * S(t * 13), wr: { a: 0.1, f: 0, y: -1.0 } }); lawyer(t, 0); if (s === 1) { const c = at('sentence', 'car'); EG({ at: [16.8, -57.98 + Math.abs(S(t * 7)) * 0.3, 0.9], size: 0.95, turn: 0.1, wear: 'keys', brow: -0.3, flap: 0.5 + 0.35 * S(t * 14), head: [0, 0, 0.14 * S(t * 9)] }); HM({ at: [19.3, -60, -0.3], turn: -0.5, armL: [0, 0, -0.3], armR: [0, 0, 0.3], face: { ...SHOCK, look: -1 } }); pigeon.g.visible = false; } },
  service(t, s) { carAt(blue); bucket.visible = true; bucket.position.set(0.6, 0, 0.4); const cy = S(t * 9), hit = t > K.blueHit + 0.3; if (s === 0) { HM({ at: [2.4, 0, -4.1], vest: true, hold: 'sponge', armR: [-1.45 + 0.15 * cy, 0, 0.35 * cy], armL: [-0.9, 0, -0.35], head: [0.2, 0, 0.05 * cy], face: { mouth: 0.05, brow: -0.5, look: 0, sweat: (t * 0.8) % 1 } }); SUDS = [2.4, 2.1, -2.7]; }
    else { HM({ at: [-0.7, 0, 0.2], vest: true, hold: 'sponge', turn: 0.5, armR: [-0.2, 0, 0.3], armL: [0, 0, -0.3], head: [hit ? 0 : -0.35 * prog(t, K.blueHit - 0.5, 0.3), 0.3, 0], face: hit ? { mouth: 0.02, brow: 0.9, shut: false } : { mouth: 0.3, brow: -0.4 } }); const k = prog(t, K.blueHit - 0.9, 2.0); EG({ at: [lerp(-7, 11, k), 7.6 + 0.6 * S(k * 6), -3.2], turn: PI / 2, flap: fly(t), tilt: 0.95, tuck: 1, jaw: 0.5 }); } },
  driver(t, s, k) { const x = lerp(-19, 9, prog(t, s0('driver'), s1('driver') - s0('driver'))); CARX = x; carAt(car, x, 0.03 * Math.abs(S(t * 13)), -3.0); for (const p of [sHood, sRoof, dent]) p.visible = false; const v = s === 1 && t > at('driver', 'waves') - 0.2; blink.visible = t > at('driver', 'blinker') - 0.5 && Math.floor(t * 5) % 2 === 0;
    EG({ at: [x - 0.25, 0.42, -3.0], turn: PI / 2 - (s ? 0.75 : 0.25), wear: s ? 'shades' : '', brow: s ? 0.2 : 0.4, wl: { a: v ? 0.75 + 0.45 * S(t * 11) : -0.1 + 0.05 * S(t * 4), f: 0.1, b: v ? 0.4 * S(t * 11 - 0.7) : -0.15 }, wr: { a: -1.32, f: 1 }, head: [0, 0.1, 0.05 * S(t * 5)], jaw: v ? 0.4 : 0 }); HM({ at: [8.6, 0, -6.6], vest: true, hold: 'sponge', turn: -0.6, armR: [-0.2, 0, 0.3], armL: [0, 0, -0.3], face: { mouth: 0.02, brow: 0.8, look: -1 } }); },
  goose(t, s, k) { if (s === 0) HM({ at: [lerp(-2.4, 1.6, k), -140, 0.6], turn: 1.0, hold: 'bread', armR: [-0.9, 0, 0.1], armL: [0.5 * S(t * 9), 0, -0.1], legL: [0.55 * S(t * 9), 0, 0], legR: [-0.55 * S(t * 9), 0, 0], face: { mouth: 0.02, brow: 1.1 } });
    else { const r = s === 2 ? 1 : 0; poseGoose(goose, { at: [0.3, -140, -3.4], turn: r ? lerp(PI, 0, back(prog(t, SUB[ID.goose][2] - 0.02, 0.3))) : PI, brow: 1.2, neck: r ? 0.25 : 0.1 * S(t * 2), head: [0, r ? 0 : 0.2 * S(t * 1.5), 0], jaw: r && t > at('goose', 'goose') + 0.3 ? 0.9 : 0 }); if (!r) HM({ at: [-1.6, -140, 1.0], turn: PI - 0.3, hold: 'bread', armR: [-0.6, 0, 0.1] }); } },
  picture(t, s) { const h = at('picture', 'reason'); if (s === 0) HM({ at: [-1.6, -140, -1.2], turn: 1.15, hold: 'pic', armR: [-1.4, 0, 0.0], armL: [-0.5, 0, -0.2], face: { mouth: 0.4 + 0.3 * S(t * 14) * (t < at('picture', 'he') ? 1 : 0), brow: 0.9 } });
    poseGoose(goose, { at: s ? [0.3, -140, -1.2] : [1.7, -140, -1.2], turn: s ? 0 : -1.15, brow: 1.4, neck: s ? 0.35 - 0.25 * S(prog(t, h, 0.5) * PI) : 0.3 + 0.12 * prog(t, at('picture', 'he'), 0.4), head: [0, 0, s ? 0.12 * S(t * 2) : 0.25 * prog(t, at('picture', 'he'), 0.3)], jaw: s ? 0.5 + 0.5 * S(t * 18) : 0, flap: s ? 0.35 + 0.35 * S(t * 16) : undefined }); },
  fight(t, s) { carAt(car); ball.visible = mob.visible = true; POW.visible = Math.floor(t * 9) % 3 === 0; const b = ballAt(t, new THREE.Vector3()), fr = Math.floor(t * 12); for (const g of [ball, mob, POW]) g.position.copy(b); mob.scale.setScalar(1.3); ball.rotation.set(t * 7, t * 3, t * 9); ball.scale.setScalar(1.05 + 0.12 * S(t * 31)); mob.children.forEach((c, i) => { c.visible = (fr + i) % 3 !== 0; c.rotation.set(0, (fr * 1.7 + i) % 1.2 - 0.6, (fr * 2.4 + i * 2.1) % 6.28); }); POW.rotation.z = fr;
    if (s === 2) { const h = t > K.pot; nedWater(t, { head: [0, h ? 0.3 : 0.8, 0], face: h ? SHOCK : { mouth: 0.4, brow: -0.8, browY: 0.5, look: 1, eye: 1.2 }, pose: h ? { armR: [-0.95 - 1.1 * prog(t, K.pot, 0.2), 0, 0.35], armL: [0, 0, -2.6], at: [-7.6, 0, -6.6] } : { at: [-7.6, 0, -6.6] } }); if (h) W_ON = false; } else if (s === 1) HM({ at: [2.0, 0, 0.4], turn: 1.2, armL: [0, 0, -2.6], armR: [0, 0, 2.6], face: SHOCK }); },
  clean(t, s) { carAt(car); if (s === 0) { const c = at('clean', 'keys'), got = t > c; HM({ at: [-0.4, 0, 0.3], turn: 0.1, hold: got ? 'hkeys' : '', armR: got ? [-0.3, 0, 2.5] : [-1.2, 0, 0.3], armL: [0, 0, -0.35], head: [-0.15, 0, 0], hop: got ? Math.abs(S((t - c) * 8)) * 0.3 : 0, face: PROUD }); }
    else { HM({ at: [3.0, 0, -4.1], hold: 'sponge', armR: [-1.5 + 0.18 * S(t * 9), 0, 0.25 + 0.2 * Math.cos(t * 9)], armL: [-0.9, 0, -0.35], head: [0.2, 0.12 * S(t * 2), 0], face: { mouth: 0.45, brow: -0.25, browY: 0.35, wide: 1.25 } }); if (t < at('clean', 'perfect')) SUDS = [3.2, 2.1, -2.6]; } },
  thanks(t, s) { carAt(car); const h = t > K.last; if (s === 0) { const r = ease(prog(t, s0('thanks') + 0.1, 0.6)); HM({ at: [-0.8, 0, 0.3], turn: lerp(-1.6, 1.0, r), armR: [-1.0 * r, 0, 0.6], armL: [-0.6 * r, 0, -0.6], face: PROUD }); }
    if (s === 2) HM({ at: [2.4, 0, -4.7], turn: 0.9, armL: [0, 0, -0.5], armR: [0, 0, 0.5], face: h ? { mouth: 0.02, brow: -0.9, browY: 0.3, eye: 1.1 } : PROUD });
    poseGoose(goose, { at: [4.9, 1.17, -2.5], turn: s === 2 ? 0.7 : s ? 0.0 : -0.6, brow: 1.3, neck: 0.12, head: [0, 0, 0.06 * S(t * 1.5)], tilt: h ? -0.12 : 0 }); if (s) goose.g.position.y += h ? -0.08 * S(prog(t, K.last, 0.3) * PI) : 0; },
  mom(t, s) { carAt(car); const u = prog(t, SUB[ID.mom][1] - 0.35, 0.75), r = back(u); if (s === 0) { HM({ at: X, head: [0, 0.5 * prog(t, at('mom', 'baby') - 0.2, 0.3), 0], armL: [0, 0, -0.2], armR: [0, 0, 0.2], face: { mouth: 0.1 + 0.3 * prog(t, at('mom', 'eagle'), 0.5), brow: -0.8, browY: 0.5, eye: 1.2, sweat: prog(t, s0('mom'), 2.6), look: S(t * 3) } }); poseGoose(goose, { at: [1.5, 0, -0.3], turn: -0.2, brow: -1, neck: 0.1 }); }
    else { HM({ at: X, turn: PI - 0.25, armL: [0, 0, -2.5], armR: [0, 0, 2.5], head: [-0.4, 0, 0] }); poseGoose(goose, { at: [1.7, 0, 0], turn: PI + 0.2, neck: -0.2, flap: 0.3 + 0.5 * S(t * 22) }); EG({ at: [1.6, lerp(-26, -0.5, r), -31], size: 9.2, turn: -0.03, wear: 'mom bag', flap: 0.35 + 0.22 * S(t * 4), brow: 1.2, jaw: t > at('mom', 'home') ? 0.75 + 0.2 * S(t * 20) : 0, head: [0.32, 0, 0] }); }
    DIM = 0.3 * prog(t, at('mom', 'baby'), 0.8); },
};
let GAVEL = 0, CARX = 0;
function lawyer(t, up, coo = false) { pigeon.g.visible = true; pigeon.g.position.set(17.0, -60 + 2.02 + (up ? 0.12 : 0), 1.0); pigeon.g.scale.set(1.7, 1.7 * (0.82 + 0.3 * up), 1.7); pigeon.g.rotation.y = 0.1; pigeon.head.rotation.set(coo ? -0.35 : 0.06 * S(t * 3), 0.3 * S(t * 1.3), 0); pigeon.head.position.z = 0.24 + 0.05 * S(t * 6); pigeon.jaw.position.y = coo ? -0.02 : 0.05; }

// ---------- camera: one entry per cut ----------
const cam = (a, b, la, lb, fov = 50, o = {}) => ({ cam: [a, b], look: [la, lb || la], fov, sun: [la[0], 0, la[2]], ...o });
const HD = [X[0], 3.2, X[2]], CT = { floor: -60 }, PARK = { floor: -140 };
const SHOTS = {
  car: [cam([2.25, 1.3, 15.4], [2.25, 1.4, 14.2], [2.25, 3.3, -1.2]), shot('close', [X[0], 2.7, X[2]], { dist: 1.75, up: 0.5, yaw: 0.12 }), cam([10.6, 1.1, 5.4], [9.2, 1.0, 4.6], [3.3, 1.9, -2.4], null, 48)],
  neighbor: [cam([1.2, 2.0, 3.4], [4.4, 2.1, 3.2], [2.2, 1.5, -2.2], [4.0, 1.5, -2.2], 52), cam([-3.6, 3.2, 1.6], [-4.4, 3.2, 0.4], [-6.7, 2.4, -5.5], null, 48)],
  splat: [cam([1.5, 13, 9.5], [2.2, 12, 8.5], [1.5, 0.8, -2.6], [2.2, 0.8, -2.4], 48), cam([8.8, 3.6, 1.7], [8.0, 3.3, 1.2], [4.4, 1.7, -2.4], null, 50, { shake: t => 0.14 * Math.exp(-Math.max(0, t - K.land) * 7) * (t > K.land) }), cam([4.6, 3.3, 9.2], [4.4, 3.2, 8.4], [3.1, 3.3, -1.0], null, 50)],
  question: [cam([0.0, 2.0, 12.4], [0.0, 2.3, 10.4], [0.0, 2.9, 0], [0.0, 2.6, 0], 50)],
  law: [cam([1.3, 1.6, 5.4], [1.6, 1.9, 4.4], [3.1, 4.6, -2.2], [3.1, 4.5, -2.2], 56), { ...shot('wide', [0, 60.4, 0], { dist: 2.0, push: 0.88 }), floor: 60 }, { ...shot('wide', [0, 60.4, 0], { dist: 0.95, push: 0.85 }) }, shot('close', [3.1, 4.75, -1.95], { dist: 1.5, push: 0.82, up: -0.25 })],
  again: [cam([-2.6, 2.4, 8.2], [-2.3, 2.5, 7.6], [1.5, 3.7, -1.6], null, 56), shot('close', [3.1, 4.72, -1.95], { dist: 1.35, push: 0.7, up: -0.2 }), cam([7.6, 3.9, 5.4], [6.9, 3.7, 4.6], [2.2, 3.0, -1.8], null, 54, { shake: t => 0.1 * Math.exp(-Math.max(0, t - K.again - 0.12) * 7) * (t > K.again + 0.12) })],
  hotdog: [cam([0, 2.4, 10.2], [0.05, 2.5, 9.0], [0.05, 2.7, 0.2]), cam([-0.4, 1.6, 10.4], [-0.2, 1.8, 10.2], [0, 3.6, 0], [0.5, 6.2, -0.6], 56)],
  owl: [cam([0.15, 2.5, 9.0], [0.2, 2.5, 8.2], [0.15, 2.7, 0.2]), cam([0.2, 2.2, 8.0], [0.25, 2.2, 7.2], [0.2, 2.4, 0.4])],
  scarecrow: [cam([0, 2.5, 10.6], [0.1, 2.5, 9.6], [0.05, 3.0, 0]), cam([-0.1, 2.2, 8.4], [0.0, 2.3, 7.4], [0.1, 2.7, 0.3])],
  cover: [cam([-3.6, 3.0, 7.6], [-3.2, 3.0, 6.9], [1.9, 1.9, -1.6], null, 54), cam([1.7, 2.3, 11.0], [1.7, 2.3, 10.0], [1.6, 3.1, -0.4], null, 50)],
  calm: [shot('close', HD, { dist: 1.12, push: 0.76, up: 0.05 }), cam([0.3, 2.6, -3.2], [0.3, 2.6, -4.4], [0.3, 2.5, -11.4], null, 52)],
  snap: [cam([0.75, 1.3, -2.8], [0.7, 1.1, -4.0], [0.7, 3.1, -11], [0.7, 3.4, -10.8], 52, { shake: 0.09 })],
  spray: [cam([-6.4, 2.1, 2.2], [-6.9, 1.9, 2.6], [1.8, 5.2, -2.2], [1.8, 5.6, -2.2], 54, { sunOff: [-12, 22, 8], shake: 0.06 }), cam([-0.6, 7.6, -4.6], [-0.8, 8.0, -5.4], [-1.9, 8.6, -15.2], null, 48, { shake: 0.03 }), cam([-8.8, 6.6, -2.6], [-9.2, 7.0, -3.6], [-10.6, 7.6, -12.6], null, 46, { shake: 0.03 }), shot('close', [3.1, 4.72, -1.95], { dist: 1.4, push: 0.72, up: -0.2 })],
  bullet: [shot('close', [3.1, 4.72, -1.95], { dist: 1.5, push: 0.8, up: -0.2, shake: t => 0.1 * Math.exp(-Math.max(0, t - K.catch) * 7) * (t > K.catch) }), cam([9.6, 4.6, 3.6], [8.9, 4.2, 2.8], [4.3, 3.0, -2.2], [4.5, 2.7, -2.0], 52, { shake: t => 0.08 * Math.exp(-Math.max(0, t - K.dent) * 7) * (t > K.dent) })],
  sirens: [shot('close', HD, { dist: 1.2, push: 0.82 }), cam([-6.0, 3.3, 0.6], [-6.3, 3.3, -0.2], [-7.7, 2.9, -5.6], null, 48)],
  trucks: [cam([1.6, 2.0, 3.4], [1.2, 2.2, 3.0], [-8, 2.6, -4.4], [-7, 2.6, -4.4], 56, { shake: 0.04 }), cam([-3.65, 1.5, 9.4], [-3.65, 1.8, 8.4], [-3.65, 3.0, -0.2]), cam([0.1, 2.9, 8.8], [0.15, 3.0, 7.8], [0.15, 3.1, 0])],
  actor: [cam([1.5, 2.8, 8.6], [1.7, 2.8, 7.8], [1.4, 2.5, 0], null, 52), cam([-1.8, 2.3, 9.0], [-1.8, 2.2, 7.8], [-1.8, 2.7, 0.3], [-1.8, 2.1, 0.4], 50, { shake: t => 0.08 * Math.exp(-Math.max(0, t - K.fall - 0.4) * 7) * (t > K.fall + 0.4) })],
  blanket: [cam([-1.5, 2.4, 9.0], [-1.5, 2.3, 7.8], [-1.5, 2.6, 0.3]), shot('close', [4.5, 3.15, 0.6], { dist: 1.15, push: 0.82 })],
  court: [cam([0, -56.4, 4.0], [0, -55.8, 1.6], [0, -54.8, -6.6], [0, -55.3, -6.6], 52, CT), cam([-0.4, -56.6, 5.6], [-0.4, -56.4, 1.8], [-9.6, -57.3, 1.8], [-9.6, -57.2, -1.2], 50, CT), cam([18.2, -57.0, 10.0], [18.0, -56.9, 7.8], [18.1, -57.0, 0.4], [17.9, -56.9, 0.6], 48, CT)],
  guilty: [cam([17.9, -56.8, 8.6], [17.6, -56.6, 7.6], [17.8, -56.6, 0.6], [17.6, -56.4, 0.6], 48, CT), cam([0.6, -55.6, 1.6], [0.7, -55.4, 0.6], [0.6, -55.0, -6.2], null, 52, { ...CT, shake: t => 0.12 * Math.exp(-Math.max(0, t - at('guilty', 'guilty')) * 6) * (t > at('guilty', 'guilty')) }), shot('close', [19.3, -56.8, 0], { dist: 1.2, push: 0.85, ...CT })],
  sentence: [cam([1.4, -55.8, 1.8], [1.2, -55.6, 0.6], [0.4, -54.9, -6.4], null, 52, CT), cam([17.8, -56.6, 10.6], [17.6, -56.5, 9.4], [17.8, -56.2, 0.2], [17.6, -56.2, 0.2], 50, CT)],
  service: [cam([-0.6, 3.4, 5.2], [0.0, 3.4, 4.6], [2.3, 2.3, -3.2], null, 52), cam([1.3, 4.6, 9.6], [1.4, 4.6, 9.0], [1.5, 3.6, -1.6], null, 58, { shake: t => 0.06 * Math.exp(-Math.max(0, t - K.blueHit - 0.3) * 7) * (t > K.blueHit + 0.3) })],
  driver: [t => cam([CARX + 1.6, 1.9, 7.4], [CARX + 1.6, 1.9, 7.4], [CARX, 2.3, -3.0], null, 54), t => cam([CARX + 5.6, 3.2, 1.9], [CARX + 5.2, 3.1, 1.6], [CARX + 0.3, 2.8, -2.8], null, 50)],
  goose: [cam([1.6, -137.3, 8.6], [2.4, -137.3, 8.2], [0.2, -137.3, 0.6], [1.8, -137.3, 0.6], 50, PARK), cam([-0.8, -135.9, 6.4], [-0.7, -136.4, 4.6], [0.0, -137.9, -3.4], null, 50, PARK), cam([0.3, -138.0, 1.8], [0.3, -137.5, 0.0], [0.3, -137.6, -3.2], [0.3, -137.3, -2.8], 46, PARK)],
  picture: [cam([0.0, -137.5, 7.2], [0.1, -137.5, 6.4], [0.1, -137.6, -1.2], null, 50, PARK), cam([0.3, -137.9, 3.6], [0.3, -137.6, 2.5], [0.3, -137.5, -1.0], null, 48, { ...PARK, shake: 0.02 })],
  fight: [t => { const b = ballAt(t, new THREE.Vector3()); return cam([1.5, 5.6, 1.5], [1.5, 5.8, 1.0], [lerp(1.5, b.x, 0.7), 8.2, -12.2], null, 54, { shake: 0.04 }); }, cam([4.6, 2.0, 5.4], [4.4, 2.0, 5.8], [7.6, 2.0, -7], [7.2, 1.9, -5], 56, { shake: 0.06 }), cam([-5.4, 2.7, 3.4], [-5.7, 2.6, 2.6], [-6.2, 2.3, -5.6], null, 54, { shake: 0.05 })],
  clean: [cam([0.8, 1.7, 10.4], [0.7, 1.8, 9.6], [0.8, 3.2, -0.4], null, 52), cam([-0.4, 3.2, 5.6], [7.0, 3.0, 5.2], [3.1, 2.0, -2.8], [3.3, 1.9, -2.6], 52)],
  thanks: [cam([-2.6, 3.4, 9.2], [-2.4, 3.4, 8.4], [2.2, 3.0, -1.6], null, 54), cam([5.0, 4.2, 3.4], [5.0, 4.4, 1.0], [5.0, 3.6, -2.2], [5.0, 4.0, -1.6], 48), cam([9.4, 4.4, 3.2], [9.0, 4.2, 2.8], [4.4, 2.6, -2.4], null, 50, { shake: t => 0.12 * Math.exp(-Math.max(0, t - K.last - 0.12) * 7) * (t > K.last + 0.12) })],
  mom: [cam([-0.2, 3.3, 7.0], [-0.4, 3.3, 5.4], [-0.3, 3.1, 0], null, 50, { shake: t => 0.05 * prog(t, at('mom', 'eagle'), 1.4) }), cam([-0.5, 1.5, 9.4], [-0.3, 1.7, 8.6], [0.6, 7.6, -8], [0.6, 8.4, -8], 58, { shake: t => 0.12 * Math.exp(-Math.max(0, t - SUB[ID.mom][1] - 0.2) * 2.2) })],
};

// ---------- particles and world state ----------
const o3 = new THREE.Object3D(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Vector3(), put = (m, i) => { o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); };
const h = (i, k) => { const x = S(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function world(id, i, sub, t) {
  const after = n => i > ID[n], show = (g, t0, on) => { g.visible = on && t >= t0; const k = back(prog(t, t0, 0.13)); g.scale.set(g.userData.s * k, 1, g.userData.s * k); };
  const dirty = t < K.wash && i < ID.driver || (i >= ID.fight && t < K.wash);
  if (id !== 'driver') { show(sHood, K.land + 0.02, dirty && !cover.visible); show(sRoof, K.again + 0.14, dirty && !cover.visible); dent.visible = t > K.dent && t < s1('clean') - 1 && i !== ID.neighbor; }
  show(sBlue, K.blueHit + 0.3, i === ID.service); show(sLast, K.last + 0.12, i === ID.thanks);
  sparks.forEach((g, j) => g.scale.setScalar(i <= ID.neighbor || (id === 'clean' && sub) ? Math.max(0, S(t * 5 + j * 1.7)) ** 3 * 1.25 : 0));
  if (id !== 'driver') blink.visible = false; if (id !== 'neighbor') tag.visible = false;
  // falling drops
  drop.visible = false; const fall = (t0, d, a, b) => { const u = (t - t0 + d) / d; if (u > 0 && u < 1) { drop.visible = true; drop.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u * u), lerp(a[2], b[2], u)); } };
  if (id === 'splat') fall(K.land + 0.02, 0.5, [5.0, 12, -2.2], hoodW); if (id === 'again') fall(K.again + 0.14, 0.12, [3.6, 2.9, -2.2], [3.7, 2.05, -2.15]); if (id === 'service') fall(K.blueHit + 0.3, 0.42, [2.2, 7.2, -2.8], roofW); if (id === 'thanks') fall(K.last + 0.12, 0.14, [4.95, 2.1, -1.9], [4.95, 1.2, -1.7]);
  // chimney, dish, cloud, fence, door, plant
  chimney.forEach(m => { const u = Math.max(0, t - K.chim - m.userData.h.y * 0.01), d = m.userData; m.visible = i <= ID.spray || i >= ID.goose; if (i !== ID.spray) { m.position.copy(d.h); m.rotation.set(0, 0, 0); return; } m.position.set(d.h.x + d.v.x * u, d.h.y + d.v.y * u - 9 * u * u, d.h.z + d.v.z * u); m.rotation.set(d.r * u, d.r * 0.7 * u, d.r * u); });
  const du = i === ID.spray ? Math.max(0, t - K.dish) : i > ID.spray ? 9 : 0; dish.visible = du < 3; dish.position.set(-10.6 + 1.2 * du, 6.9 + 3 * du - 8 * du * du, -12.6 + 3.5 * du); dish.rotation.set(6 * du, 2 * du, -7 * du);
  HITCLOUD.scale.setScalar(1.3 * (i === ID.spray && t > K.cloud ? 1 - prog(t, K.cloud, 0.12) : 1));
  planks.forEach(m => { const d = m.userData, u = i > ID.fight ? 9 : i === ID.fight ? Math.max(0, t - K.fence - Math.abs(d.x - 7.7) * 0.02) : 0; m.visible = u < 2.5; m.position.set(d.x + d.v.x * u, 0.55 + d.v.y * u - 5 * u * u, -8 + d.v.z * u); m.rotation.set(d.r * u, 0, d.r * 0.6 * u); });
  if (id !== 'calm' && id !== 'snap') { door.position.set(-0.7, 0, -11.44); door.rotation.set(0, 0, 0); door.visible = i !== ID.spray; } else { door.visible = true; if (id === 'calm') { door.position.set(-0.7, 0, -11.44); door.rotation.x = door.rotation.z = 0; if (!sub) door.rotation.y = 0; } }
  const pu = i === ID.fight ? t - K.pot : i > ID.fight ? 9 : -1; plant.visible = pu < 0; leaves.rotation.z = 0.05 * S(t * 3);
  shards.forEach((m, j) => { const d = m.userData; m.visible = pu > 0 && pu < 3; m.position.set(POT[0] + d.v.x * pu, Math.max(0.1, 0.8 + d.v.y * pu - 6 * pu * pu), POT[2] + d.v.z * pu); m.rotation.set(d.r * pu, d.r * pu, 0); });
  puddle.visible = i >= ID.neighbor; const ps = i === ID.neighbor ? lerp(1.4, 3.4, prog(t, s0('neighbor'), 5)) : 3.6; puddle.scale.set(ps, 1, ps * 0.7);
  // gun: muzzle flash, tracers, shells
  const fr = Math.round(t * FPS), firing = guns(t) && (id === 'snap' || id === 'spray'); if (hero.g.visible) { gun.flash.visible = firing && fr % 2 === 0; gun.flash.rotation.y = fr * 1.3; gun.flash.scale.setScalar(1.3 + 0.4 * (fr % 3)); }
  hero.g.updateMatrixWorld(true); gun.flash.getWorldPosition(v1); gun.port.getWorldPosition(v2); gun.g.getWorldPosition(q1); const dir = v1.clone().sub(q1).normalize();
  for (let j = 0; j < 14; j++) { const u = ((t * 6 + j / 14) % 1), on = firing && (id === 'spray') && sub !== 3 || (id === 'spray' && sub === 3 && t < K.spray1); if (!on) o3.scale.setScalar(0); else { o3.scale.setScalar(1);
      if (sub === 3) { const y = 3.6 + h(j, 1) * 3, z = -3.5 - h(j, 2) * 3; o3.position.set(lerp(-3, 9, u), y + u * 1.5, z); o3.lookAt(o3.position.x + 6, o3.position.y + 0.8, z); } else if (sub === 0) { const sp = 34 * u; o3.position.copy(v1).addScaledVector(dir, sp).add(q1.set((h(j, 3) - 0.5) * sp * 0.16, (h(j, 4) - 0.5) * sp * 0.16, (h(j, 5) - 0.5) * sp * 0.16)); o3.lookAt(o3.position.clone().add(dir)); }
      else { const [tx, ty, tz] = sub === 1 ? [-1.9, 8.2, -15.2] : [-10.6, 7.8, -12.6]; const a = [tx + 5 + h(j, 6) * 2, 4 + h(j, 7), 2]; o3.position.set(lerp(a[0], tx + (h(j, 8) - 0.5) * 2.5, u), lerp(a[1], ty + (h(j, 9) - 0.5) * 2.5, u), lerp(a[2], tz, u)); o3.lookAt(tx, ty, tz); } } put(tracer, j); }
  for (let j = 0; j < 40; j++) { const b = Math.floor((t - K.spray0) * 16) - j, u = t - K.spray0 - b / 16; if (!firing && !(id === 'spray' && t < K.spray1 + 1) || b < 0 || sub > 0 || !hero.g.visible) o3.scale.setScalar(0); else { const vy = 2.5 + h(b, 1) * 1.5, land = (vy + Math.sqrt(vy * vy + 19.6 * v2.y)) / 9.8, s = Math.min(u, land); o3.scale.setScalar(1); o3.position.set(v2.x + (h(b, 2) - 0.5) * 1.4 * s, Math.max(0.06, v2.y + vy * s - 4.9 * s * s), v2.z + (1 + h(b, 3) * 1.5) * s); o3.rotation.set(s * 20, s * 13, 0); } put(shells, j); }
  // hose water
  if (W_ON) { ned.g.updateMatrixWorld(true); hose.children[1].getWorldPosition(v1); } for (let j = 0; j < 26; j++) { const u = (t * 1.9 + j / 26) % 1; o3.rotation.set(j, t * 5, 0); if (!W_ON) o3.scale.setScalar(0); else { o3.scale.setScalar(1.1 - 0.4 * u); o3.position.set(lerp(v1.x, POT[0] + (h(j, 1) - 0.5) * 0.7, u), lerp(v1.y, 1.7, u) + 1.1 * u * (1 - u) * 4 * 0.5, lerp(v1.z, POT[2] + (h(j, 2) - 0.5) * 0.7, u)); } put(water, j); }
  for (let j = 0; j < 24; j++) { const u = (t * 0.7 + h(j, 1)) % 1; if (!SUDS) o3.scale.setScalar(0); else { o3.scale.setScalar((0.5 + h(j, 2) * 0.7) * S(PI * u)); o3.rotation.set(j, u * 3, 0); o3.position.set(SUDS[0] + (h(j, 3) - 0.5) * 2.2, SUDS[1] + u * 0.7 - 0.1, SUDS[2] + (h(j, 4) - 0.5) * 1.3); } put(suds, j); }
  // feathers from the fight, still drifting when it is over
  const fOn = i === ID.fight || (i === ID.clean && !sub); for (let j = 0; j < NF; j++) { const f = FEA[j], t0 = lerp(FS[0], FS[3], f.u), u = t - t0; let dead = !fOn || u < 0 || u > 1.8; if (i === ID.clean) dead = !fOn; if (dead) o3.scale.setScalar(0);
    else if (i === ID.clean) { const w = t - s0('clean'), y = 1 + h(j, 5) * 9 - w * 1.1; o3.position.set(-5 + h(j, 6) * 13 + 0.5 * S(w * 2 + f.w), y, -7 + h(j, 7) * 11); o3.scale.setScalar(y > 0.05 ? (1 - prog(t, SUB[ID.clean][1] - 0.7, 0.6)) : 0); o3.rotation.set(f.p + w * 2, f.w + w, S(w * 3 + f.w)); }
    else { ballAt(t0, v2); const g = (1 - Math.exp(-2.2 * u)) / 2.2; o3.position.set(v2.x + f.d.x * g, Math.max(0.06, v2.y + f.d.y * g - 0.9 * u), v2.z + f.d.z * g); o3.rotation.set(f.p * u, f.w + u, S(u * 4 + f.w)); o3.scale.setScalar(clamp(u / 0.06) * (1 - prog(u, 1.2, 0.6))); } put(feathers, j); }
  for (const m of [water, suds, tracer, shells, feathers]) m.instanceMatrix.needsUpdate = true;
  gavel.rotation.x = GAVEL;
  street.visible = !['court', 'guilty', 'sentence', 'goose', 'picture'].includes(id) && !(id === 'law' && (sub === 1 || sub === 2)); court.visible = ['court', 'guilty', 'sentence'].includes(id); park.visible = ['goose', 'picture'].includes(id); prop.visible = id === 'law';
  const f = FLASH * Math.max(0, S(t * 22)), g = FLASH * Math.max(0, -S(t * 22)); hemi.color.setRGB(1 + 0.5 * f - 0.25 * g, 1 - 0.3 * f - 0.15 * g, 1 - 0.3 * f + 0.7 * g); hemi.intensity = 1.9 * (1 - DIM); sun.intensity = 2.4 * (1 - DIM); hemi.groundColor.set(court.visible ? '#d9b98c' : '#9fcf7f');
}

// ---------- overlays: title, karaoke captions, stamps ----------
const $ = id => document.getElementById(id), ui = (text, cls, p) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; p.appendChild(d); return d; };
const title = STORY.title.map(l => { const d = ui(l.text, '', $('title')); d.style.color = l.color; return [d, at('car', l.word)]; });
const chunks = L.map(l => { const o = []; let c = []; l.words.forEach((w, i) => { c.push(w); const n = l.words[i + 1]; if (c.length === 3 || !n || /[.!?,]$/.test(w.w) || c.map(x => x.w).join(' ').length + n.w.length > 19) { o.push(c); c = []; } }); return o; });
const stamps = STORY.stamps.map(([id, text, kind, w, top, tilt = 0, n = 0, plus = 0]) => { const el = ui(text, `stamp ${kind}`, $('stage')); el.style.top = `${top}px`; const t0 = at(id, w, n) + plus, i = ID[id], b = SUB[i].find(x => x > t0 + 0.12); return [el, t0, tilt, b]; });
let last = null;
function overlays(t, i) {
  title.forEach(([el, t0]) => { el.style.transform = `scale(${back(prog(t, t0, 0.22))})`; el.style.opacity = i === 0 && t >= t0 ? 1 : 0; });
  let cur = null; for (const c of chunks[i]) if (t >= c[0].t - 0.06) cur = c; if (t > L[i].end + 0.35) cur = null;
  if (cur !== last) { $('cap').innerHTML = cur ? cur.map(w => `<span>${w.w}</span>`).join(' ') : ''; last = cur; }
  if (cur) { [...$('cap').children].forEach((s, j) => s.classList.toggle('on', t >= cur[j].t)); $('cap').style.transform = `scale(${0.82 + 0.18 * back(prog(t, cur[0].t - 0.06, 0.14))})`; }
  stamps.forEach(([el, t0, rot, t1]) => { const k = prog(t, t0, 0.16), on = t >= t0 && t < t1; el.style.opacity = on ? Math.min(1, k * 3) : 0; el.style.transform = `translateX(-50%) rotate(${rot}deg) scale(${lerp(2.1, 1, back(k))})`; });
}

// ---------- seek ----------
window.seek = f => {
  const t = f / FPS; let i = 0; while (i < NS - 1 && t >= CUT[i + 1]) i++; const u = SUB[i]; let s = 0; while (s < u.length - 2 && t >= u[s + 1]) s++;
  const id = L[i].id, k = prog(t, u[s], u[s + 1] - u[s]);
  all.forEach(g => (g.visible = false)); bill.visible = pass.visible = false; cover.scale.setScalar(1); grill.rotation.set(0, 0, 0); W_ON = false; SUDS = null; FLASH = DIM = GAVEL = 0;
  ACT[id](t, s, k); world(id, i, s, t);
  let C = SHOTS[id][s]; if (typeof C === 'function') C = C(t); const e = ease(k) * 0.5 + k * 0.5;
  camera.position.set(...C.cam[0].map((v, j) => lerp(v, C.cam[1][j], e))); v1.set(...C.look[0].map((v, j) => lerp(v, C.look[1][j], e)));
  const sh = typeof C.shake === 'function' ? C.shake(t) : C.shake || 0; camera.position.x += S(t * 53) * sh; camera.position.y += S(t * 61 + 1) * sh;
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.lookAt(v1);
  const fl = C.floor || (C.look[0][1] < -100 ? -140 : C.look[0][1] < -20 ? -60 : C.look[0][1] > 40 ? 60 : 0), so = C.sunOff || [10, 22, 12]; sun.target.position.set(C.sun[0], fl, C.sun[2]); sun.position.set(C.sun[0] + so[0], fl + so[1], C.sun[2] + so[2]);
  overlays(t, i); renderer.render(scene, camera); return id;
};
window.FRAMES = Math.round(T.total * FPS); window.STILLS = SUB.flatMap(u => u.slice(0, -1).map((a, j) => Math.round((a * 0.35 + u[j + 1] * 0.65) * FPS)));
window.seek(0); window.ready = true;
