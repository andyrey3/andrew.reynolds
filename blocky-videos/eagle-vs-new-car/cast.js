// The cast, all built from boxes: people (makeMan), the eagle, the goose, the pigeon, cars, trucks and small props.
import { THREE, group, box, mesh, cyl, glow, M, bake, lerp } from './engine.js';

// ---------- people ----------
export function makeMan(o) {
  const g = group(), P = { g }, skin = o.skin || '#f1c095', dark = o.skin2 || '#e8a97d', sleeve = o.longSleeves ? o.shirt : skin;
  for (const s of [-1, 1]) {
    const leg = group(s * 0.3, 1.25, 0, g); box(0.5, 1.05, 0.55, o.pants, 0, -0.55, 0, leg);
    box(0.58, 0.28, 0.74, o.shoes || '#f4f4f4', 0, -1.11, 0.06, leg); if (o.sole) box(0.6, 0.08, 0.76, o.sole, 0, -1.2, 0.06, leg);
    P[s < 0 ? 'legL' : 'legR'] = leg;
  }
  box(1.35, 1.3, 0.8, o.shirt, 0, 1.9, 0, g); box(1.38, 0.32, 0.83, o.pants, 0, 1.36, 0, g);
  if (o.chain) { for (const s of [-1, 1]) box(0.08, 0.62, 0.04, '#ffcc33', s * 0.17, 2.3, 0.42, g).rotation.z = -s * 0.45; box(0.22, 0.24, 0.05, '#ffcc33', 0, 1.98, 0.43, g); }
  if (o.tie) { box(0.5, 0.7, 0.04, '#ffffff', 0, 2.2, 0.4, g); box(0.16, 0.8, 0.05, o.tie, 0, 2.08, 0.43, g); for (const s of [-1, 1]) box(0.3, 0.75, 0.05, '#2a2d34', s * 0.3, 2.18, 0.42, g).rotation.z = -s * 0.2; }
  P.vest = group(0, 0, 0, g); box(1.42, 1.1, 0.87, '#ff7a1a', 0, 2.02, 0, P.vest); for (const y of [1.75, 2.2]) box(1.45, 0.14, 0.9, '#f3f36a', 0, y, 0, P.vest); P.vest.visible = false;
  for (const s of [-1, 1]) {
    const a = group(s * 0.88, 2.42, 0, g);
    box(0.46, 0.45, 0.52, o.shirt, 0, -0.15, 0, a); box(0.38, 0.85, 0.44, sleeve, 0, -0.72, 0, a); box(0.4, 0.34, 0.46, skin, 0, -1.12, 0, a);
    P[s < 0 ? 'armL' : 'armR'] = a; P[s < 0 ? 'handL' : 'handR'] = group(0, -1.3, 0.05, a);
  }
  const head = P.head = group(0, 2.55, 0, g);
  box(1.2, 1.12, 1.08, skin, 0, 0.58, 0, head);
  for (const s of [-1, 1]) box(0.16, 0.3, 0.26, dark, s * 0.66, 0.55, 0, head);
  P.eyes = []; P.pupils = []; P.brows = [];
  for (const s of [-1, 1]) {
    const e = group(s * 0.26, 0.73, 0.55, head); box(0.28, 0.3, 0.04, '#ffffff', 0, 0, 0, e);
    P.pupils.push(box(0.14, 0.18, 0.04, '#1d1d1d', 0, -0.02, 0.02, e)); P.eyes.push(e);
    P.brows.push(box(0.36, 0.09, 0.06, o.hair, s * 0.26, 0.98, 0.56, head));
  }
  box(0.22, 0.26, 0.2, dark, 0, 0.55, 0.63, head);
  if (o.goatee) box(0.36, 0.14, 0.06, o.hair, 0, 0.07, 0.56, head);
  if (o.stache) box(0.62, 0.14, 0.08, o.hair, 0, 0.38, 0.6, head);
  P.mouth = box(0.38, 0.1, 0.04, '#6e1c22', 0, 0.25, 0.545, head); P.teeth = box(0.3, 0.06, 0.04, '#ffffff', 0, 0.3, 0.56, head);
  if (o.cap) {
    box(1.24, 0.24, 1.12, o.hair, 0, 1.08, 0, head); box(1.26, 0.42, 1.14, o.cap, 0, 1.38, 0, head);
    box(0.95, 0.08, 0.6, o.cap, 0, 1.2, -0.84, head); box(0.16, 0.08, 0.16, '#ffffff', 0, 1.62, 0, head);
  } else if (o.bald) { for (const s of [-1, 1]) box(0.12, 0.4, 0.8, o.hair, s * 0.62, 0.92, -0.12, head); box(1.1, 0.4, 0.12, o.hair, 0, 0.92, -0.55, head); }
  else { box(1.26, 0.34, 1.14, o.hair, 0, 1.2, -0.02, head); box(1.24, 0.6, 0.2, o.hair, 0, 0.8, -0.52, head); }
  P.shades = group(0, 0.73, 0.62, head); box(1.12, 0.3, 0.08, '#15161a', 0, 0, 0, P.shades); for (const s of [-1, 1]) box(0.06, 0.08, 0.7, '#15161a', s * 0.62, 0.06, -0.3, P.shades); box(0.3, 0.05, 0.02, '#6f7684', -0.24, 0.06, 0.05, P.shades);
  P.shades.visible = !!o.shades; P.sweat = box(0.13, 0.22, 0.08, '#8fd8ff', 0.66, 0.9, 0.42, head);
  P.tears = [-1, 1].map(s => box(0.12, 0.2, 0.05, '#7fd0ff', s * 0.3, 0.5, 0.6, head));
  return P;
}
export function poseMan(P, o = {}) {
  P.g.visible = true; P.g.position.set(...(o.at || [0, 0, 0])); P.g.position.y += o.hop || 0; P.g.rotation.y = o.turn || 0;
  for (const k of ['armL', 'armR', 'legL', 'legR']) P[k].rotation.set(...(o[k] || [0, 0, 0]));
  P.head.rotation.set(...(o.head || [0, 0, 0]));
  const { mouth = 0, eye = 1, brow = 0, browY = 0, look = 0, sweat = -1, shut = false, wide = 1, tears = -1 } = o.face || {};
  P.mouth.scale.set((1 + mouth * 0.25) * wide, 1 + mouth * 2.3, 1); P.mouth.position.y = 0.25 - mouth * 0.07;
  P.teeth.visible = mouth > 0.3; P.teeth.position.y = 0.25 - mouth * 0.07 + 0.05 * (1 + mouth * 2.3) - 0.04;
  P.eyes.forEach(e => e.scale.set(shut ? 1.15 : eye, shut ? 0.16 : eye, 1)); P.pupils.forEach(p => (p.position.x = look * 0.06));
  P.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * brow * 0.42; b.position.y = 0.98 + browY * 0.1; });
  P.sweat.visible = sweat >= 0; P.sweat.position.y = 0.9 - sweat * 0.35;
  P.tears.forEach((m, i) => { m.visible = tears >= 0; m.position.y = 0.55 - ((tears + i * 0.5) % 1) * 0.5; });
}
export function makeRifle(parent) {
  const r = group(0, 0.18, -0.05, parent);
  [[0.22, 0.95, 0.3, '#3a3d42', -0.3, 0.05], [0.18, 0.75, 0.3, '#9a5b2e', 0.5, -0.02], [0.2, 0.55, 0.26, '#9a5b2e', -1.0, 0.05],
   [0.09, 0.8, 0.09, '#2b2d31', -1.65, 0.1], [0.06, 0.08, 0.18, '#2b2d31', -1.95, 0.22], [0.15, 0.18, 0.3, '#5a3a22', 0.05, -0.2]].forEach(([w, h, d, c, y, z]) => box(w, h, d, c, 0, y, z, r));
  box(0.16, 0.3, 0.42, '#3a3d42', 0, -0.5, -0.32, r).rotation.x = 0.35; box(0.16, 0.28, 0.42, '#3a3d42', 0, -0.68, -0.66, r).rotation.x = 0.7;
  const port = group(0.2, -0.35, 0.1, r), flash = group(0, -2.25, 0.1, r);
  [['#fff3a0', 0.34, 0.7, 0], ['#ffb020', 0.16, 1.1, 0.8], ['#ff7a1a', 0.16, 1.0, -0.8]].forEach(([c, w, h, x]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), glow(c)); m.rotation.x = x; flash.add(m); });
  return { g: r, port, flash };
}

// ---------- the bald eagle ----------
const BR = '#5a3a24', BR2 = '#6e4a2e', BR3 = '#43291a', WH = '#fbfaf4', YE = '#ffb81c';
export function makeEagle(size = 1.25) {
  const g = group(); g.scale.setScalar(size);
  const E = { g, body: group(0, 0.6, 0, g), size }, b = E.body;
  box(1.02, 1.15, 1.0, BR, 0, 0.52, 0, b); box(0.84, 0.86, 0.12, BR2, 0, 0.5, 0.52, b);
  for (const [x, y] of [[-0.22, 0.7], [0.2, 0.52], [-0.12, 0.32], [0.26, 0.24]]) box(0.16, 0.12, 0.05, BR3, x, y, 0.58, b);
  box(0.78, 0.3, 0.8, WH, 0, 1.2, 0.02, b); box(0.9, 0.12, 0.88, WH, 0, 1.06, 0.02, b);
  const tail = group(0, 0.05, -0.5, b); tail.rotation.x = 0.5; box(0.72, 0.12, 0.95, WH, 0, 0, -0.35, tail); for (const s of [-1, 1]) box(0.28, 0.1, 0.8, '#efece0', s * 0.42, 0, -0.28, tail).rotation.y = -s * 0.25; E.tail = tail;
  const h = E.head = group(0, 1.28, 0.1, b);
  box(0.84, 0.74, 0.84, WH, 0, 0.38, 0, h); box(0.7, 0.14, 0.7, WH, 0, 0.8, -0.04, h); for (const [x, y, z] of [[0, 0.72, -0.48], [-0.24, 0.55, -0.48], [0.24, 0.5, -0.48], [0, 0.35, -0.5]]) box(0.22, 0.24, 0.2, '#efece0', x, y, z, h).rotation.x = 0.5;
  box(0.36, 0.28, 0.46, YE, 0, 0.32, 0.6, h); box(0.3, 0.2, 0.2, YE, 0, 0.24, 0.88, h); box(0.22, 0.2, 0.12, '#f09c0a', 0, 0.1, 0.94, h);
  E.jaw = group(0, 0.16, 0.42, h); box(0.28, 0.09, 0.4, '#f09c0a', 0, 0, 0.16, E.jaw);
  E.eyes = []; E.brows = [];
  for (const s of [-1, 1]) {
    const e = group(s * 0.28, 0.5, 0.42, h); box(0.22, 0.22, 0.05, '#ffe45c', 0, 0, 0, e); box(0.11, 0.13, 0.05, '#141414', -s * 0.02, 0, 0.02, e); E.eyes.push(e);
    E.brows.push(box(0.36, 0.1, 0.12, '#cfcabb', s * 0.28, 0.66, 0.44, h));
  }
  E.legs = group(0, 0.6, 0, g);
  for (const s of [-1, 1]) {
    box(0.36, 0.34, 0.42, BR3, s * 0.26, -0.08, 0, E.legs); box(0.14, 0.4, 0.14, YE, s * 0.26, -0.36, 0, E.legs);
    for (const x of [-0.12, 0, 0.12]) box(0.09, 0.1, 0.36, YE, s * 0.26 + x, -0.55, 0.14, E.legs); box(0.1, 0.1, 0.2, YE, s * 0.26, -0.55, -0.12, E.legs);
  }
  for (const s of [-1, 1]) {
    const w = group(s * 0.48, 0.98, -0.02, b), w2 = group(s * 1.25, 0, 0, w);
    box(1.3, 0.16, 0.95, BR, s * 0.62, 0, -0.05, w); box(1.3, 0.1, 0.34, BR3, s * 0.62, -0.03, -0.6, w); box(1.3, 0.18, 0.2, BR2, s * 0.62, 0.02, 0.4, w);
    box(0.9, 0.13, 0.85, BR, s * 0.42, 0, -0.06, w2); for (let i = 0; i < 4; i++) box(0.7, 0.08, 0.19, BR3, s * (1.05 - i * 0.05), 0, 0.26 - i * 0.24, w2).rotation.y = s * (0.18 - i * 0.12);
    E[s < 0 ? 'wingL' : 'wingR'] = w; E[s < 0 ? 'tipL' : 'tipR'] = w2;
  }
  // things he wears or steals
  E.hat = group(0, 0.86, 0, h); cyl(0.78, 0.07, '#e2b857', 0, 0, 0, E.hat, 12); cyl(0.44, 0.42, '#e2b857', 0, 0.22, 0, E.hat, 10); cyl(0.46, 0.1, '#b5392f', 0, 0.09, 0, E.hat, 10);
  E.shades = group(0, 0.5, 0.48, h); box(1.0, 0.26, 0.08, '#15161a', 0, 0, 0, E.shades); for (const s of [-1, 1]) box(0.06, 0.07, 0.6, '#15161a', s * 0.47, 0.05, -0.28, E.shades); box(0.26, 0.05, 0.02, '#6f7684', -0.24, 0.05, 0.05, E.shades);
  E.blanket = group(0, 0, 0, b); box(1.5, 1.2, 1.36, '#8796c4', 0, 0.42, 0, E.blanket); box(1.52, 0.14, 1.38, '#dfe5f5', 0, 0.12, 0, E.blanket); box(1.1, 0.24, 1.2, '#8796c4', 0, 1.08, 0, E.blanket);
  E.juice = group(0, 0.92, 0.98, b); box(0.36, 0.5, 0.26, '#ff8c3a', 0, 0, 0, E.juice); box(0.38, 0.16, 0.28, '#ffffff', 0, 0, 0, E.juice); box(0.06, 0.46, 0.06, '#ffffff', 0.04, 0.4, 0.02, E.juice);
  E.robe = group(0, 0, 0, b); box(1.34, 1.3, 1.24, '#1c1d22', 0, 0.46, 0, E.robe); box(0.34, 0.36, 0.06, '#ffffff', 0, 0.9, 0.64, E.robe); for (const s of [-1, 1]) box(0.5, 0.3, 0.6, '#1c1d22', s * 0.6, 0.94, 0, E.robe);
  E.wig = group(0, 0.4, 0, h); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(0.24, 0.24, 0.5, '#e4e0d2', s * 0.52, 0.3 - i * 0.28, -0.1, E.wig); box(1.0, 0.22, 0.8, '#e4e0d2', 0, 0.48, -0.08, E.wig);
  E.bullet = group(0, 0.17, 0.98, h); E.bullet.rotation.y = 0.9; box(0.24, 0.24, 0.62, '#dfe3e8', 0, 0, 0, E.bullet); box(0.26, 0.26, 0.1, '#8b9099', 0, 0, -0.3, E.bullet); box(0.18, 0.18, 0.2, '#b5452c', 0, 0, 0.4, E.bullet);
  E.keys = group(0.02, 0.02, 0.92, h); box(0.24, 0.06, 0.04, '#d8dce2', 0, 0, 0, E.keys); box(0.1, 0.4, 0.05, '#ffcc33', -0.07, -0.22, 0, E.keys).rotation.z = 0.2; box(0.1, 0.36, 0.05, '#d8dce2', 0.09, -0.2, 0, E.keys).rotation.z = -0.25; box(0.22, 0.22, 0.08, '#d62d2d', 0, -0.48, 0, E.keys);
  E.dog = group(0, 0.12, 0.98, h); makeHotdog(E.dog);
  E.mom = group(0, 0, 0, b); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; box(0.13, 0.13, 0.13, '#ffffff', Math.sin(a) * 0.5, 0.98 - Math.cos(a) * 0.12, 0.42 + Math.cos(a) * 0.14, E.mom); }
  E.bag = group(0, 0, 0, E.tipR); box(0.18, 0.7, 0.16, '#7a2430', 0.5, -0.45, 0.2, E.bag); box(0.8, 0.55, 0.36, '#a8323f', 0.5, -1.0, 0.2, E.bag); box(0.16, 0.14, 0.4, '#ffcc33', 0.5, -0.8, 0.2, E.bag);
  E.props = ['hat', 'shades', 'blanket', 'juice', 'robe', 'wig', 'bullet', 'keys', 'dog', 'mom', 'bag'];
  return E;
}
// wings: folded by default; { flap } spreads both; { wl, wr } set one wing: { a: raise angle, f: folded 0..1, x, y, b: tip bend }
export function poseEagle(E, o = {}) {
  E.g.visible = true; E.g.position.set(...(o.at || [0, 0, 0])); E.g.rotation.set(o.pitch || 0, o.turn || 0, o.roll || 0, 'YXZ');
  E.g.scale.setScalar(o.size || E.size); E.body.rotation.set(o.tilt || 0, 0, 0); E.tail.rotation.x = 0.5 - (o.tailUp || 0);
  const h = o.head || [0, 0, 0]; E.head.rotation.set(h[0] - (o.tilt || 0) * 0.85, h[1], h[2]);
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const v = o['w' + k.toLowerCase()] || (o.flap !== undefined ? { a: o.flap, f: 0, b: o.flap * 0.5 } : { a: -1.32, f: 1 });
    E['wing' + k].rotation.set(v.x || 0, s * (v.y || 0), s * v.a); E['wing' + k].scale.x = lerp(1, 0.48, v.f || 0); E['tip' + k].rotation.z = s * (v.b || 0);
  }
  E.jaw.rotation.x = 0.04 + (o.jaw || 0) * 0.6; const eye = o.eye ?? 1;
  E.eyes.forEach(e => e.scale.set(1, o.shut ? 0.15 : eye, 1)); E.brows.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (o.brow ?? 0.6) * 0.5; m.position.y = 0.66 + (o.browY || 0) * 0.08; });
  E.legs.rotation.x = o.tuck ? 1.1 * o.tuck : 0; E.props.forEach(p => (E[p].visible = (o.wear || '').split(' ').includes(p)));
}

// ---------- the goose ----------
export function makeGoose(size = 1.15) {
  const g = group(); g.scale.setScalar(size); const G = { g, size, body: group(0, 0.95, 0, g) }, b = G.body;
  box(1.0, 0.85, 1.55, '#8d7a63', 0, 0.1, -0.05, b); box(0.86, 0.6, 0.3, '#d6cab4', 0, 0.06, 0.78, b); box(0.8, 0.3, 0.4, '#ffffff', 0, -0.1, -0.9, b); box(0.6, 0.14, 0.6, '#15171a', 0, 0.22, -1.05, b);
  for (const s of [-1, 1]) { const w = group(s * 0.5, 0.42, 0.3, b); box(0.95, 0.12, 1.05, '#6f5e4a', s * 0.46, 0, -0.4, w); box(0.5, 0.1, 0.9, '#4d4034', s * 1.1, 0, -0.42, w); G[s < 0 ? 'wingL' : 'wingR'] = w; }
  G.legs = [-1, 1].map(s => { const l = group(s * 0.26, 0.55, 0, g); box(0.13, 0.5, 0.13, '#23262b', 0, -0.25, 0, l); box(0.34, 0.08, 0.44, '#23262b', 0, -0.5, 0.12, l); return l; });
  const n = G.neck = group(0, 0.35, 0.66, b); box(0.34, 1.15, 0.34, '#15171a', 0, 0.5, 0, n);
  const h = G.head = group(0, 1.1, 0, n); box(0.54, 0.5, 0.66, '#15171a', 0, 0.12, 0.08, h); box(0.58, 0.24, 0.26, '#ffffff', 0, 0.0, -0.02, h);
  box(0.28, 0.16, 0.4, '#2c3036', 0, 0.06, 0.58, h); G.jaw = group(0, -0.04, 0.4, h); box(0.24, 0.08, 0.36, '#2c3036', 0, 0, 0.16, G.jaw); box(0.14, 0.04, 0.3, '#e5637a', 0, 0.05, 0.14, G.jaw);
  G.eyes = []; G.brows = [];
  for (const s of [-1, 1]) { const e = group(s * 0.17, 0.24, 0.42, h); box(0.17, 0.17, 0.04, '#ffffff', 0, 0, 0, e); G.eyes.push(box(0.08, 0.1, 0.04, '#111111', -s * 0.02, 0, 0.02, e)); G.brows.push(box(0.26, 0.08, 0.08, '#8d7a63', s * 0.17, 0.35, 0.43, h)); }
  return G;
}
export function poseGoose(G, o = {}) {
  G.g.visible = true; G.g.position.set(...(o.at || [0, 0, 0])); G.g.rotation.set(0, o.turn || 0, 0); G.body.rotation.x = o.tilt || 0;
  G.neck.rotation.x = o.neck || 0; const h = o.head || [0, 0, 0]; G.head.rotation.set(h[0] - (o.neck || 0) * 0.9, h[1], h[2]); G.jaw.rotation.x = (o.jaw || 0) * 0.6;
  [['wingL', -1], ['wingR', 1]].forEach(([k, s]) => { const open = o.flap !== undefined; G[k].rotation.z = s * (open ? o.flap : -1.45); G[k].scale.x = open ? 1.5 : 0.75; });
  G.brows.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (o.brow ?? 0.3) * 0.36)); G.legs.forEach((l, i) => (l.rotation.x = (i ? 1 : -1) * (o.step || 0)));
}

// ---------- pigeon lawyer ----------
export function makePigeon() {
  const g = group(), P = { g };
  box(0.62, 0.56, 0.82, '#94a2c6', 0, 0.55, 0, g); box(0.46, 0.14, 0.5, '#5f6778', 0, 0.62, -0.58, g); for (const s of [-1, 1]) { box(0.08, 0.36, 0.6, '#7c8399', s * 0.34, 0.6, -0.05, g); box(0.07, 0.3, 0.07, '#e88a8a', s * 0.13, 0.15, 0, g); box(0.16, 0.04, 0.22, '#e88a8a', s * 0.13, 0.02, 0.06, g); }
  box(0.46, 0.26, 0.46, '#3fae8a', 0, 0.92, 0.2, g); box(0.48, 0.08, 0.48, '#7a4fa3', 0, 0.8, 0.2, g);
  box(0.12, 0.42, 0.04, '#d62d2d', 0, 0.56, 0.44, g); box(0.18, 0.1, 0.05, '#a81f1f', 0, 0.78, 0.45, g);
  const h = P.head = group(0, 0.98, 0.24, g); box(0.38, 0.36, 0.4, '#5f6d92', 0, 0.18, 0.04, h);
  for (const s of [-1, 1]) { box(0.12, 0.12, 0.04, '#ff8c1a', s * 0.12, 0.22, 0.25, h); box(0.05, 0.06, 0.04, '#111111', s * 0.12, 0.22, 0.275, h); }
  box(0.13, 0.08, 0.18, '#333333', 0, 0.12, 0.31, h); P.jaw = box(0.11, 0.05, 0.14, '#333333', 0, 0.05, 0.29, h);
  P.case = group(0.8, 0, 0.1, g); box(0.6, 0.42, 0.22, '#7a4a2a', 0, 0.22, 0, P.case); box(0.2, 0.08, 0.06, '#3b2413', 0, 0.47, 0, P.case); box(0.1, 0.08, 0.24, '#ffcc33', 0, 0.3, 0, P.case);
  return P;
}

// ---------- vehicles (side-on along x, facing +x) ----------
const wheel = new THREE.CylinderGeometry(0.43, 0.43, 0.36, 12).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.38, 8).rotateX(Math.PI / 2);
const wheels = (g, xs, z, s = 1) => { for (const x of xs) for (const q of [z, -z]) { mesh(wheel, '#1e1e1e', x, 0.43 * s, q, g, false).scale.setScalar(s); mesh(hub, '#c9ced6', x, 0.43 * s, q, g).scale.setScalar(s); } };
export function makeCar(c) {
  const root = group(), g = group(0, 0, 0, root);
  box(4.6, 0.75, 2.0, c, 0, 0.78, 0, g); box(2.3, 0.78, 1.82, '#27384a', -0.25, 1.53, 0, g); box(2.1, 0.12, 1.86, c, -0.25, 1.98, 0, g);
  for (const x of [0.86, -1.36]) for (const z of [0.9, -0.9]) box(0.14, 0.8, 0.14, c, x, 1.53, z, g);
  wheels(g, [1.5, -1.5], 0.92);
  for (const z of [0.6, -0.6]) { box(0.06, 0.22, 0.5, '#fff6c4', 2.31, 0.92, z, g); box(0.06, 0.2, 0.5, '#b71c1c', -2.31, 0.95, z, g); box(0.1, 0.4, 0.1, '#1e1e1e', -2.0, 1.35, z, g); }
  box(0.5, 0.08, 1.9, '#1e1e1e', -2.0, 1.58, 0, g);
  for (const z of [0.22, -0.22]) { box(1.3, 0.02, 0.18, '#ffffff', 1.65, 1.165, z, g); box(0.9, 0.02, 0.18, '#ffffff', -1.85, 1.165, z, g); }
  bake(g); return { g: root };
}
export function makeTruck() {
  const root = group(), g = group(0, 0, 0, root), K = '#1b1d22';
  box(5.6, 1.35, 2.3, K, 0, 1.3, 0, g); box(3.9, 1.05, 2.1, K, -0.65, 2.5, 0, g); box(3.5, 0.62, 2.14, '#46607a', -0.65, 2.5, 0, g); box(3.94, 0.62, 1.8, '#46607a', -0.65, 2.5, 0, g); for (const x of [-1.2, 0.2]) box(0.16, 0.7, 2.18, K, x, 2.5, 0, g);
  box(0.1, 0.5, 1.4, '#4a4f58', 2.82, 1.3, 0, g); for (const z of [0.88, -0.88]) box(0.1, 0.3, 0.36, '#fff6c4', 2.82, 1.45, z, g); box(0.24, 0.34, 2.3, '#33363d', 2.85, 0.8, 0, g);
  wheels(g, [1.8, -1.8], 1.02, 1.3); bake(g);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.8), glow('#ff2a2a')), blue = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.8), glow('#2a6bff'));
  red.position.set(-0.2, 3.14, 0.45); blue.position.set(-0.2, 3.14, -0.45); root.add(red, blue);
  return { g: root, red, blue };
}

// ---------- props ----------
export function makeHotdog(p) { box(0.86, 0.16, 0.3, '#e6b26a', 0, -0.04, 0, p); box(1.0, 0.16, 0.15, '#b5452c', 0, 0.06, 0, p); for (let i = 0; i < 4; i++) box(0.1, 0.04, 0.16, '#ffd23f', -0.3 + i * 0.2, 0.16, 0, p).rotation.y = i % 2 ? 0.5 : -0.5; return p; }
export function makeGrill() {
  const g = group(); box(1.5, 0.5, 1.0, '#2b2d31', 0, 1.35, 0, g); box(1.4, 0.06, 0.9, '#8a8f98', 0, 1.62, 0, g); box(1.5, 0.7, 0.16, '#d62d2d', 0, 1.95, -0.5, g).rotation.x = -0.25;
  for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) box(0.1, 1.15, 0.1, '#55595f', x, 0.57, z, g); for (const x of [-0.4, 0, 0.4]) { box(0.2, 0.14, 0.7, '#b5452c', x, 1.72, 0, g); } box(0.7, 0.08, 0.5, '#8a5a34', 1.1, 1.5, 0, g); return bake(g);
}
export function makeOwl() {
  const g = group(); cyl(0.55, 0.16, '#3d4148', 0, 0.08, 0, g); box(1.1, 1.5, 0.95, '#9b7a55', 0, 0.9, 0, g); box(0.8, 0.9, 0.1, '#d9c39b', 0, 0.72, 0.5, g); for (let i = 0; i < 6; i++) box(0.14, 0.1, 0.04, '#7a5c3c', -0.24 + (i % 3) * 0.24, 0.95 - Math.floor(i / 3) * 0.3, 0.57, g);
  box(1.2, 0.8, 1.0, '#9b7a55', 0, 1.95, 0, g); for (const s of [-1, 1]) { box(0.46, 0.46, 0.06, '#f3e5c8', s * 0.27, 1.98, 0.52, g); box(0.3, 0.3, 0.06, '#ffb300', s * 0.27, 1.98, 0.55, g); box(0.15, 0.15, 0.06, '#111111', s * 0.27, 1.98, 0.58, g); box(0.24, 0.3, 0.2, '#7a5c3c', s * 0.48, 2.45, 0, g); box(0.16, 1.0, 0.7, '#7a5c3c', s * 0.6, 0.9, -0.05, g); }
  box(0.16, 0.22, 0.14, '#3d4148', 0, 1.8, 0.58, g); return bake(g);
}
export function makeScarecrow() {
  const g = group(), S = { g, dummy: group(0, 0, 0, g) }, d = S.dummy;
  box(0.2, 3.6, 0.2, '#8a5a34', 0, 1.8, -0.1, g); box(3.2, 0.18, 0.18, '#8a5a34', 0, 2.5, -0.1, g);
  box(1.2, 1.3, 0.6, '#c4473d', 0, 2.1, 0, d); for (const x of [-0.35, 0, 0.35]) box(0.1, 1.32, 0.62, '#8f2f28', x, 2.1, 0, d); for (const y of [1.8, 2.2, 2.6]) box(1.22, 0.1, 0.63, '#e9b04a', 0, y, 0, d);
  for (const s of [-1, 1]) { box(1.0, 0.42, 0.44, '#c4473d', s * 1.05, 2.5, 0, d); box(0.34, 0.2, 0.3, '#e8c565', s * 1.7, 2.5, 0, d); box(0.46, 1.0, 0.44, '#3a5f9e', s * 0.3, 1.0, 0, d); }
  box(1.0, 0.95, 0.9, '#dcc08a', 0, 3.3, 0, d); for (const s of [-1, 1]) box(0.2, 0.2, 0.05, '#2b2018', s * 0.22, 3.42, 0.46, d); for (let i = 0; i < 5; i++) box(0.05, 0.14, 0.05, '#2b2018', -0.28 + i * 0.14, 3.08, 0.46, d);
  cyl(0.95, 0.08, '#e2b857', 0, 3.8, 0, d, 12); cyl(0.55, 0.5, '#e2b857', 0, 4.05, 0, d, 10); cyl(0.57, 0.12, '#b5392f', 0, 3.9, 0, d, 10); bake(d); return S;
}
export function emblem(c, x, y, s, col = {}) {              // a blocky eagle, drawn on a canvas
  const r = (cl, a, b, w, h) => { c.fillStyle = col.all || cl; c.fillRect(x + a * s, y + b * s, w * s, h * s); };
  r('#5a3a24', -3, 1, 6, 5); r('#43291a', -8, 0, 5, 2.4); r('#43291a', 3, 0, 5, 2.4); r('#43291a', -7, 2.4, 4, 1.6); r('#43291a', 3, 2.4, 4, 1.6); r('#fbfaf4', -2.4, -4, 4.8, 5); r('#fbfaf4', -2, 6, 4, 1.6);
  if (col.all) c.fillStyle = col.gap; const e = (cl, a, b, w, h) => { c.fillStyle = col.gap || cl; c.fillRect(x + a * s, y + b * s, w * s, h * s); };
  e('#141414', -1.6, -2.6, 1, 1); e('#141414', 0.6, -2.6, 1, 1); e('#ffb81c', -0.7, -1.6, 1.4, 1.9);
}
export function card(w, h, d, px, draw, edge, parent) {
  const cv = Object.assign(document.createElement('canvas'), { width: px, height: Math.round(px * h / w) }), c = cv.getContext('2d'); draw(c, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const side = M(edge), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, new THREE.MeshLambertMaterial({ map: t }), side]); m.castShadow = true; parent.add(m); m.userData.keep = true; return m;
}
