// Episode 1, "Does God leave when you're depressed?": Noah on the kitchen floor at 3 AM, and who has been sitting there all along.
import { THREE, V, PI, scene, light, lerp, ease, back, clamp, prog, group, limb, ball } from '../../engine.js';
import { makePerson, posePerson, hand, blink } from '../../people.js';
import { makeKitchen, makePlant, makeBowl, makeHoop, makeBox, makePhone, makeDesert, makeAltar, makeBread, makeGarden } from '../../sets.js';
import { run, at, mouth, speaking, LINE, END, pin, CUTS } from '../../show.js';

// ---------- cast ----------
const jesus = makePerson({ skin: '#bb7d50', hair: '#3f2418', hairStyle: 'long', beard: '#3a2116', beardLen: 0.07, eye: '#6a4526', lip: '#a8604a', top: '#efe3cc', sash: '#2f5f92', phase: 1 });
const noah = makePerson({ skin: '#d69a70', hair: '#33221c', hairStyle: 'short', stubble: true, tired: true, eye: '#4d6b4f', top: '#c9573a', hood: true, pants: '#5d6378', feet: '#e9dfc9', jaw: 0.26 });
const elijah = makePerson({ skin: '#b07448', hair: '#cfc6ba', hairStyle: 'bald', beard: '#c9c0b4', beardLen: 0.22, browC: '#b9b0a4', eye: '#5b3d24', top: '#5f8479', sash: '#e6d3ae', jaw: 0.24 });
const guys = [['#b9794f', '#6d5a4d', '#6d5a4d', '#5e7f6a', '#47634f', 260], ['#a96b43', '#2c1c16', '#2c1c16', '#b0623f', '#8a4a30', 330], ['#c98a5c', '#5a3422', null, '#8f7fb0', '#6a5b8c', 330]].map(([skin, hair, beard, top, sash, count]) => makePerson({ skin, hair, hairStyle: 'short', beard, eye: '#4a2e1c', top, sash, count }));
const people = [jesus, noah, elijah, ...guys];

// ---------- places and props ----------
const kitchen = makeKitchen(), desert = makeDesert(), garden = makeGarden(), altar = makeAltar(desert), bread = makeBread(scene);
const plant = makePlant(scene), bowl = makeBowl(scene), box = makeBox(scene), hoop = makeHoop(scene), cellphone = makePhone(scene);
const big = group(); { const ph = makePhone(big); big.ph = ph; const h = hand(big, '#d69a70', 1); h.position.set(0.02, -0.66, -0.16); h.rotation.set(-PI / 2 + 0.35, 0, 0); h.scale.setScalar(1.25); h.f.forEach(f => { f.rotation.x = -0.35; }); const th = ball(0.05, '#d69a70', big, -0.3, -0.38, 0.06, 1, 2.4, 0.9, 0.7); th.rotation.z = -0.55; const sl = limb(big, '#c9573a', [0.16, 0.17, 0.2]); sl.move(V(0, -0.45, -0.2), V(0.05, -1.1, -0.2), V(0.16, -1.9, -0.2)); big.th = th; h.visible = false; for (let i = 0; i < 3; i++) ball(0.045, '#d69a70', big, 0.315, -0.2 - i * 0.12, 0.02, 1, 1.15, 1.1, 0.7); }
altar.position.set(0, 0, -0.4); altar.scale.setScalar(1.15);

// ---------- light ----------
const hemi = light(new THREE.HemisphereLight('#ffffff', '#888888', 1)), key = light(new THREE.DirectionalLight('#ffffff', 2)), rim = light(new THREE.DirectionalLight('#ffffff', 2)), fill = light(new THREE.DirectionalLight('#ffffff', 0.5));
key.castShadow = true; key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 5.5, bottom: -3, near: 0.5, far: 24 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
const MOOD = {   // sky, ground, amount | key colour, amount, place | rim colour, amount, place | fill colour, amount | haze
  night: ['#8c86d8', '#6a4a5c', 1.05, '#ffc98a', 2.5, [-3.2, 5.2, 6.5], '#7fa0ff', 2.6, [2.6, 5, -6], '#ffae8a', 0.95, 'radial-gradient(circle at 74% 18%, rgba(255,170,90,.20), transparent 42%)'],
  dawn: ['#ffd9b0', '#a86a5a', 1.35, '#ffd29a', 2.7, [-3.2, 5.2, 6.5], '#ffb050', 4.2, [-1.6, 4.6, -6], '#ff9e7a', 0.6, 'radial-gradient(circle at 42% 26%, rgba(255,190,100,.38), transparent 55%)'],
  desert: ['#ffd0a0', '#b5653f', 1.25, '#ffdba8', 2.6, [3, 6, 6], '#ffae52', 3.6, [-5, 5, -7], '#ff9060', 0.5, 'radial-gradient(circle at 30% 42%, rgba(255,190,110,.34), transparent 52%)'],
  garden: ['#a3b0f0', '#4c6570', 1.5, '#ffe2c0', 2.3, [3, 4.5, 7], '#9fb6ff', 3.4, [3, 6, -6], '#ffb890', 0.6, 'radial-gradient(circle at 64% 30%, rgba(170,190,255,.22), transparent 45%)'] };
const c2 = new THREE.Color(), mix = (l, a, b, k) => l.color.set(a).lerp(c2.set(b), k);
function mood(a, b = a, k = 0) { const A = MOOD[a], B = MOOD[b]; mix(hemi, A[0], B[0], k); hemi.groundColor.set(A[1]).lerp(c2.set(B[1]), k); hemi.intensity = lerp(A[2], B[2], k); mix(key, A[3], B[3], k); key.intensity = lerp(A[4], B[4], k); key.position.set(...A[5].map((v, i) => lerp(v, B[5][i], k))); mix(rim, A[6], B[6], k); rim.intensity = lerp(A[7], B[7], k); rim.position.set(...A[8].map((v, i) => lerp(v, B[8][i], k))); mix(fill, A[9], B[9], k); fill.intensity = lerp(A[10], B[10], k); fill.position.set(4, 2.5, 6); document.getElementById('haze').style.background = k > 0.5 ? B[11] : A[11]; }
const dawn = t => ease(prog(t, at('try', 'can'), END + 1.2 - at('try', 'can')));                 // the night starts to end when he answers Sam

// ---------- camera: [x, y, z, distance, yaw, pitch, push, blur] ----------
const JX = -0.86, NX = 0.86;
const SHOTS = {
  wide: [0, 1.72, 0, 9.4, 0, 0.05, 0.07, 4], two: [0, 1.95, 0, 7.6, 0.1, 0.02, 0.05, 6], end: [0, 1.9, 0, 9.6, 0, 0.04, 0.08, 4],
  jesus: [JX + 0.06, 1.92, 0.1, 5.0, 0.16, 0.0, 0.05, 13], noah: [NX - 0.06, 1.9, 0.1, 5.0, -0.16, 0.0, 0.05, 13],
  'milk:jesus': [JX + 0.1, 1.72, 0.1, 5.7, 0.12, 0.04, 0.04, 11], 'yep:jesus': [JX + 0.08, 1.95, 0.1, 5.3, 0.1, 0, 0.1, 12], 'twice:jesus': [JX + 0.1, 1.9, 0.1, 4.7, 0.16, 0, 0.03, 13], 'worst:jesus': [JX + 0.06, 1.98, 0.1, 4.7, 0.2, -0.02, 0.1, 14], 'ask:jesus': [JX + 0.06, 2.0, 0.1, 4.4, 0.16, 0, 0.05, 14], 'bringmilk:jesus': [JX + 0.2, 1.9, 0.1, 5.3, 0.12, 0, 0.04, 12],
  tear: [NX - 0.05, 2.02, 0.1, 4.4, -0.1, 0.0, 0.1, 14], 'broken:noah': [NX - 0.05, 1.88, 0.1, 5.4, -0.18, 0.05, 0.1, 12],
  reach: [0.22, 1.12, 0.9, 5.2, 0.02, 0.1, 0.08, 9], splint: [-0.02, 1.12, 0.9, 4.0, -0.05, 0.06, 0.12, 12],
  fire: [-0.35, 2.7, 0, 12.5, 0.04, -0.03, 0.06, 3], tree: [0.1, 1.95, 0, 9.0, -0.12, 0.03, 0.08, 4], snack: [-0.19, 0.95, 0.5, 7.5, 0.04, 0.08, 0.06, 6], bread: [0.02, 1.62, 0.4, 5.4, 0.1, 0.03, 0.08, 9],
  friends: [0, 1.5, 0, 10.2, 0.02, 0.04, 0.08, 4],
  phone: [0, 4.02, 2, 3.7, 0, 0, 0.06, 15], typing: [0, 4.02, 2, 3.5, 0, 0, 0.05, 15], ring: [0, 4.02, 2, 3.7, 0, 0, 0.06, 15], call: [NX - 0.1, 1.9, 0.1, 5.0, -0.12, 0, 0.08, 12],
};

// ---------- faces: what each line feels like, for whoever talks and whoever listens ----------
const F = { calm: { brow: 0.2, smile: 0.35 }, warm: { brow: 0.35, smile: 0.75 }, kind: { brow: 0.3, sad: 0.35, smile: 0.25 }, soft: { sad: 0.55, brow: 0.2, smile: 0.1 }, grin: { brow: 0.5, smile: 1, squint: 0.6 }, dead: { brow: -0.2, smile: 0 },
  low: { sad: 0.8, brow: 0, smile: -0.5, open: 0.8 }, flat: { sad: 0.45, brow: -0.3, smile: -0.25, open: 0.74 }, puzzled: { brow: 0.7, sad: 0.1, smile: -0.2, open: 1.08 }, cry: { sad: 1, brow: 0.1, smile: -0.7, open: 0.82, wet: 1 }, hope: { sad: 0.45, brow: 0.4, smile: 0.25 }, laugh: { brow: 0.45, smile: 1, squint: 0.7, open: 0.85 } };
const MOODS = {  // line: [Noah, Jesus]
  here: ['low', 'calm'], yep: ['puzzled', 'dead'], howlong: ['puzzled', 'calm'], milk: ['puzzled', 'dead'], weeks: ['low', 'kind'], stayed: ['low', 'kind'], broken: ['low', 'soft'], elijah: ['flat', 'calm'], yell: ['puzzled', 'calm'], twice: ['puzzled', 'grin'], bible: ['puzzled', 'warm'], journey: ['hope', 'kind'], toss: ['flat', 'calm'], bent: ['hope', 'warm'],
  toomuch: ['cry', 'soft'], worst: ['low', 'soft'], didthey: ['puzzled', 'soft'], ask: ['hope', 'kind'], nobody: ['flat', 'kind'], sam: ['puzzled', 'grin'], what: ['low', 'kind'], try: ['hope', 'warm'], tuesday: ['hope', 'calm'], okay: ['puzzled', 'warm'], doctor: ['hope', 'grin'], hey: ['hope', 'warm'], bringmilk: ['laugh', 'grin'], end: ['hope', 'warm'] };
const face = (name, who, t, gx, o = {}) => { const f = { ...F[name], gx, ...o }, b = blink(t, who === 'NOAH' ? 0.4 : 1.9); f.open = (f.open ?? 1) * b; f.mouth = mouth(who, t) * 0.85; return f; };

// ---------- phone screen ----------
function screenText(ph, mode, k) {
  const x = ph.ctx, w = 560, h = 1176, call = mode === 'ring'; x.fillStyle = call ? '#2b2450' : '#15131f'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 30px Pix'; if (!call) x.fillText('3:41', 76, 52);
  x.fillStyle = '#e0876a'; x.beginPath(); x.arc(w / 2, call ? 360 : 132, call ? 110 : 52, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `600 ${call ? 120 : 58}px Pix`; x.fillText('S', w / 2, call ? 402 : 152); x.font = `600 ${call ? 84 : 38}px Pix`; x.fillText('Sam', w / 2, call ? 580 : 226);
  if (call) { x.font = '600 38px Pix'; x.fillStyle = '#c9c2ec'; x.fillText('calling' + '.'.repeat(1 + Math.floor(k * 6) % 3), w / 2, 644); for (const [cx, c, r] of [[150, '#e2574c', 0], [410, '#4fbf6a', 1]]) { x.fillStyle = c; x.beginPath(); x.arc(cx, 940, 74 + (r ? 7 * Math.sin(k * 30) : 0), 0, 7); x.fill(); x.save(); x.translate(cx, 940); x.rotate(r ? -0.75 : 2.35); x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); x.arc(0, -26, 44, 0.5, PI - 0.5); x.stroke(); x.restore(); } ph.tex.needsUpdate = true; return; }
  const bub = (txt, y, mine, c, a = 1, s = 1) => { x.font = '600 40px Pix'; const tw = Math.max(...txt.map(q => x.measureText(q).width)) + 56, bh = txt.length * 50 + 34, bx = mine ? w - tw - 26 : 26; x.save(); x.globalAlpha = a; x.translate(mine ? w - 26 : 26, y + bh); x.scale(s, s); x.translate(mine ? -(w - 26) : -26, -(y + bh)); x.fillStyle = c; x.beginPath(); x.roundRect(bx, y, tw, bh, 30); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; txt.forEach((q, i) => x.fillText(q, bx + 28, y + 56 + i * 50)); x.restore(); };
  const day = (s, y) => { x.fillStyle = '#8b86a5'; x.font = '600 27px Pix'; x.textAlign = 'center'; x.fillText(s, w / 2, y); };
  day('Sunday', 300); bub(['missed you today'], 322, 0, '#39354d'); day('Wednesday', 454); bub(['you good?'], 476, 0, '#39354d'); day('Today 3:41 AM', 612); const s = mode === 'phone' ? back(k / 0.12) : 1; bub(['you up?'], 636, 0, '#4a6fb5', 1, Math.max(0.01, s));
  if (mode === 'typing') { const full = 'not really. can you call me?', n = Math.floor(clamp(k / 0.8) * full.length), q = full.slice(0, n), a = q.slice(0, 11), b = q.slice(12); if (k > 0.88) bub(['not really.', 'can you call me?'], 768, 1, '#3f9f76', 1, back((k - 0.88) / 0.1)); else { x.fillStyle = '#2a2739'; x.beginPath(); x.roundRect(w - 410, 768, 384, 134, 34); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '600 38px Pix'; x.fillText(a, w - 380, 824); x.fillText(b + (Math.floor(k * 22) % 2 ? '|' : ''), w - 380, 874); } }
  ph.tex.needsUpdate = true;
}

// ---------- acting ----------
const T_SPLINT = at('bent', 'start') - 0.5, T_TEXT = at('youup', 'start') - 1;
function atKitchen(t, c, k) {
  const id = c.id, d = dawn(t); kitchen.visible = true; kitchen.sky.set(d, t); mood('night', 'dawn', d); const m = MOODS[id] || ['hope', 'calm'];
  const nt = mouth('NOAH', t), jt = mouth('JESUS', t), nodJ = jt * 0.05, nodN = nt * 0.05, breath = Math.sin(t * 1.1) * 0.015;
  // the plant: collapsed, then tied to a popsicle stick, then a little taller every time we see it
  const fix = prog(t, T_SPLINT, 1.9), bend = lerp(1, 0.12, ease(fix / 0.62)) * (1 - 0.95 * d); plant.visible = true; plant.position.set(0.02, 0, 0.95); plant.set(bend, clamp((fix - 0.15) / 0.7), Math.sin(t * 1.3) * 0.008);
  box.visible = true; box.position.set(-1.78, 0, 0.55); box.rotation.y = 0.35;
  // Noah: knees up, arms around them; looks up more as the talk goes on
  const N = { at: [NX, 0, 0], turn: -0.1, t, armL: [[0.1, 0.92, 1.18], [1.2, 0.7, 0.4], [0.15, -1.25, 0]], armR: [[-0.1, 0.84, 1.16], [-1.2, 0.7, 0.4], [0.15, 1.25, 0]], grip: 0.5, lean: 0.07, head: [0.1 + nodN + breath, -0.42, 0.03], legL: [[0.26, 1.02, 0.86], [0.24, 0.06, 1.3]], legR: [[-0.26, 1.02, 0.86], [-0.24, 0.06, 1.3]] };
  let nf = face(m[0], 'NOAH', t, -0.75);
  // Jesus: a bowl of dry cereal in his lap
  const J = { at: [JX, 0, 0], turn: 0.1, t, lean: 0.02, armL: [[0.2, 0.98, 0.72], [1.1, 0.5, 0.2], [0.1, -0.75, 0]], gripL: 0.55, armR: [[-0.18, 1.08, 0.72], [-1.1, 0.4, 0.2], [0.45, 0.6, 0]], gripR: 0.6, head: [0.02 + nodJ + breath, 0.42, -0.02], legL: [[0.62, 0.55, 0.85], [0.1, 0.06, 1.32]], legR: [[-0.62, 0.5, 0.85], [-0.2, 0.06, 1.2]] };
  let jf = face(m[1], 'JESUS', t, 0.75); bowl.visible = true; let bp = [0.03, 0.82, 0.78], eat = 0;
  const bite = (a, dur = 1.1) => { const u = prog(t, a, dur); if (u > 0 && u < 1) eat = Math.max(eat, Math.sin(Math.min(1, u * 1.15) * PI)); return u; };
  const chew = (a, b) => { if (t > a && t < b) { jf.mouth = 0.14 + 0.12 * Math.sin((t - a) * 15); jf.smile = 0.3; } };

  if (id === 'here') { N.head = [0.42 - 0.5 * ease(prog(t, 0.3, 0.9)), -0.05, 0.03]; nf.gx = 0; nf.gy = 0.8 * ease(prog(t, 0.4, 0.6)); J.head[1] = 0.1; jf.gx = 0.3; bite(0.1, 1.3); chew(1.0, 3.2); }
  if (id === 'yep') { J.head = [0.0, 0.1 + 0.4 * ease(prog(t, c.t, 0.35)), 0]; jf.gx = 0.5; if (!jt) jf.smile = 0.25; }
  if (id === 'howlong') { N.head = [0.02, -0.55, 0.06]; nf.open *= 1.1; }
  if (id === 'milk') { const a = at('milk', "you're"); J.head[0] = t > a ? 0.16 : 0.02; jf.gy = t > a - 0.1 && t < a + 0.5 ? -0.8 : 0; if (t > a - 0.1 && t < a + 0.6) bp = [0.05, 0.98, 0.84]; if (t > a + 0.5) jf.brow = 0.8; }
  if (id === 'weeks') { N.head = [0.3, -0.12, 0.06]; nf.gx = -0.1; nf.gy = -0.7; }
  if (id === 'stayed') J.head[2] = -0.1;
  if (id === 'broken') { N.head = [0.28 - 0.12 * k, -0.2, 0.08]; nf.gx = -0.3; nf.gy = -0.6; }
  if (id === 'elijah') { const u = ease(prog(t, c.t + 0.1, 0.4)); J.armR = [[lerp(-0.18, -0.55, u), lerp(1.08, 1.5, u), lerp(0.72, 0.85, u)], [-1.3, 0.6, 0.1], [-0.9 * u, 0.3, 0]]; J.gripR = lerp(0.6, 0.15, u); }
  if (id === 'twice') { J.armR = [[-0.42, 1.72, 0.86], [-1.2, 0.5, 0.2], [-1.35, 0.15, 0]]; J.gripR = [1.5, 0.02, 0.02, 1.5]; jf.brow = 0.7; J.head[2] = 0.05; }
  if (id === 'bible') { N.head = [0, -0.5, 0.1]; }
  if (id === 'journey') J.head[2] = -0.06;
  if (id === 'toss' || id === 'bent') {
    N.head = [0.2, -0.45, 0.05]; nf.gy = -0.6; J.turn = 0.3; J.lean = 0.26; J.head = [0.28 + nodJ, 0.25, 0]; jf.gy = -0.7; jf.gx = 0.5; bp = null; bowl.position.set(-1.35, 0, 1.25); bowl.rotation.set(0, 0, 0);
    const r = id === 'toss' ? ease(prog(t, c.t + 0.1, 1.0)) : 1, sway = id === 'bent' ? Math.sin(t * 9) * 0.035 * (1 - fix) : 0, hx = lerp(0.4, 0.56, r); J.armR = [[0.34, lerp(0.8, 1.02, r) + sway, 1.1 * r + 0.1], [-1.2, 0.3, 0.6], [0.0, 0.9, 0]]; J.armL = [[0.86, lerp(0.9, 1.12, r) - sway, lerp(0.8, 1.02, r)], [1.3, 1.1, -0.2], [0.05, 0.35, 0]]; J.gripL = J.gripR = lerp(0.5, 0.85, r); J.head[1] = 0.25;
    if (id === 'bent') { const u = ease(prog(t, at('bent', 'bent'), 0.4)); J.head = [0.28 - 0.26 * u + nodJ, 0.25 + 0.05 * u, -0.05 * u]; jf.gy = -0.7 * (1 - u); N.head = [0.16, -0.5, 0.08]; }
  }
  if (id === 'toomuch') { N.head = [0.22, -0.05, 0.06]; nf.gx = -0.15; nf.gy = -0.55; nf.tear = clamp(prog(t, c.t + 0.55, 1.9)); if (!nt) nf.mouth = 0.05; }
  if (id === 'worst') { J.head = [0.08 + nodJ, 0.3, -0.05]; jf.gy = -0.3 * (1 - ease(prog(t, at('worst', 'i'), 0.5))); }
  if (id === 'didthey') nf.wet = 1;
  if (id === 'ask') { const u = ease(prog(t, at('ask', 'so'), 0.35)); J.head[0] += 0.1 * u; jf.brow = 0.3 + 0.3 * u; J.armR = [[-0.1, lerp(1.1, 1.3, u), 0.85], [-1.1, 0.5, 0.2], [-0.3 * u, 0.5, 0]]; }
  if (id === 'nobody') { N.head = [0.05, -0.35, -0.05]; nf.gy = 0.1; }
  if (id === 'sam') { const a = at('sam', "i've"); bite(a + 1.1, 1.2); J.head[2] = -0.08; }
  if (id === 'what' || id === 'try' || id === 'tuesday' || id === 'okay' || id === 'doctor') { cellphone.visible = true; N.armR = [[-0.14, 1.12, 0.96], [-1.2, 0.5, 0.3], [-0.9, 0.35, 0]]; N.gripR = 0.9; if (id === 'what') { N.head = [0.24 - 0.2 * ease(prog(t, at('what', 'i'), 0.3)), -0.25, 0.04]; nf.gy = -0.5 * (1 - prog(t, at('what', 'i'), 0.3)); } }
  if (id === 'tuesday') { J.armR = [[-0.05, 1.4, 0.95], [-1.2, 0.5, 0.2], [-0.8, 0.3, 0]]; J.gripR = [0.05, 1.4, 1.5, 1.5]; }
  if (id === 'doctor') { const u = prog(t, LINE.doctor.end - 0.5, 0.25); J.head[2] = 0.08 * u; if (u > 0.3) jf.wink = 1; }
  if (id === 'hey' || id === 'bringmilk' || id === 'end') {
    cellphone.visible = true; N.armL = [[0.44, 2.16, 0.24], [1.5, 1.2, 0.4], [-1.25, -0.5, 0.15]]; N.gripL = 0.7; N.head = [0.04 + nodN, -0.25, 0.12]; nf.gx = -0.4; nf.wet = 1;
    if (id === 'hey') { const u = prog(t, at('hey', 'not'), 0.5); nf.sad = lerp(0.3, 0.9, u); nf.smile = lerp(0.4, 0, u); nf.gy = -0.3 * u; }
    if (id === 'bringmilk') { const u = ease(prog(t, c.t + 0.15, 0.4)); J.lean = 0.05; J.tip = -0.09 * u; J.head = [0.02 + nodJ, 0.5, -0.14 * u]; bp = [0.1, 0.82 + 0.2 * u, 0.8 + 0.08 * u]; }
    if (id === 'end') { const e = t - END; N.head = [0.02, -0.3 + 0.12 * ease(prog(e, 2.5, 1)), 0.1]; nf = face(e < 2.2 ? 'laugh' : 'hope', 'NOAH', t, -0.5); nf.mouth = e < 2.2 ? 0.25 + 0.18 * Math.abs(Math.sin(e * 9)) : 0; J.head = [0, 0.35, -0.04]; bite(END + 1.4, 1.3); chew(END + 2.3, END + 5); bite(END + 6, 1.3); chew(END + 7, END + 10); }
  }
  if (bp) { J.armL[0] = [bp[0] + 0.24, bp[1] + 0.08, bp[2] - 0.03]; bowl.position.set(JX + bp[0], bp[1], bp[2]); bowl.rotation.set(0.05, 0.1, 0); }
  if (eat > 0) { J.armR = [[lerp(-0.18, 0.02, eat), lerp(1.08, 1.98, eat), lerp(0.72, 0.68, eat)], [-1.2, 0.8, 0.5], [lerp(0.45, -1.1, eat), lerp(0.6, 0.35, eat), 0]]; J.gripR = 1.0; J.head[0] += 0.05 * eat; if (eat > 0.85) jf.mouth = 0.5; }
  if (jf.wink) jf.open = 0.1;
  posePerson(noah, { ...N, face: nf }); posePerson(jesus, { ...J, face: jf });
  if (eat > 0.15) { hoop.visible = true; jesus.arm.R.hand.hold.getWorldPosition(hoop.position); }
  if (cellphone.visible) { const A = id === 'hey' || id === 'bringmilk' || id === 'end' ? noah.arm.L : noah.arm.R; A.hand.updateWorldMatrix(true, false); A.hand.hold.getWorldPosition(cellphone.position); A.hand.getWorldQuaternion(cellphone.quaternion); cellphone.scale.setScalar(0.52); if (A === noah.arm.L) { cellphone.position.set(NX + 0.475, 2.2, 0.16); cellphone.rotation.set(0.12, 1.45, 0.22); } else { cellphone.rotation.set(-0.5, PI + 0.3, 0); } }
}
function phoneShot(t, c, k) {
  const d = dawn(t); kitchen.visible = true; kitchen.sky.set(d, t); mood('night', 'dawn', d); big.visible = true; const buzz = c.shot === 'ring' ? Math.sin(t * 70) * 0.008 * (Math.sin(t * 9) > -0.2) : c.shot === 'phone' && t - c.t < 0.5 ? Math.sin(t * 75) * 0.012 : 0;
  big.position.set(0.02 + buzz, 4.12 + 0.12 * (1 - ease(prog(t, c.t, 0.3))) * (c.shot === 'phone' ? -1 : 0), 2); big.rotation.set(-0.06, 0.05, -0.04 + buzz); big.scale.setScalar(1.3); big.th.position.y = -0.38 + (c.shot === 'typing' && k < 0.86 ? 0.03 * Math.sin(t * 24) : 0); screenText(big.ph, c.shot, c.shot === 'phone' ? t - c.t : k);
}
const zz = (x, y, z, t, ph) => [0, 1, 2].map(i => { const u = (t * 0.45 + i / 3 + ph) % 1; return ['Z', x + u * 0.5 + Math.sin(u * 7) * 0.06, y + u * 1.1, z, Math.sin(u * PI), 0.45 + u * 0.55]; });
function desertShot(t, c, k) {
  desert.visible = true; desert.sky.set(0, t); mood('desert'); desert.tree.visible = c.shot !== 'fire'; altar.visible = c.shot === 'fire';
  if (c.shot === 'fire') { const u = t - c.t; altar.set(t, u > 0.25 ? u - 0.25 : 0); hemi.intensity = u > 0.35 ? 1.7 + 0.25 * Math.sin(t * 27) : 1.1; posePerson(elijah, { at: [-1.3, 0, 1.0], turn: PI - 0.75, t, armL: [[0.8, 2.1, 0.75], [1.4, 0.8, 0.2], [-1.2, 0.2, 0]], armR: [[-0.8, 2.1, 0.75], [-1.4, 0.8, 0.2], [-1.2, -0.2, 0]], grip: 0.05, head: [-0.35, 0, 0], legL: [[0.35, 0.5, 0.75], [0.3, 0.06, 0.3]], legR: [[-0.35, 0.5, 0.75], [-0.3, 0.06, 0.3]] }); return; }
  const nap = c.shot === 'snack', eatB = c.shot === 'bread';
  const E = { at: [0.25, 0, -0.1], turn: -0.12, t, lean: -0.06, legL: [[0.3, 0.6, 1.0], [0.34, 0.06, 1.75]], legR: [[-0.3, 0.75, 0.95], [-0.3, 0.06, 1.5]], armL: [[0.5, 0.45, 0.6], [1.2, 0.8, 0], [0.5, 0, 0]], armR: [[-0.55, 0.42, 0.55], [-1.2, 0.8, 0], [0.5, 0, 0]] };
  if (nap) { E.at = [0.42, 0, -0.1]; E.turn = -0.05; const a = at('snack', 'snack'), u = prog(t, a - 0.15, 0.4); E.head = [0.34 + Math.sin(t * 1.9) * 0.03, -0.1, 0.22]; E.face = { open: 0, mouth: 0.16 + 0.1 * Math.sin(t * 1.9), smile: 0.1, brow: 0.1, sad: 0.3 }; bread.visible = u > 0; bread.position.set(-0.7, 0, 1.05); bread.scale.setScalar(1.1); bread.jar.position.x = 0.27; bread.loaf.scale.setScalar(Math.max(0.01, back(u))); bread.jar.scale.setScalar(Math.max(0.01, back(u - 0.25))); if (u > 0.9) { E.face.open = 0.9; E.face.gx = -0.8; E.face.gy = -0.6; E.face.brow = 0.9; E.face.mouth = 0; E.head = [0.2, -0.35, 0.05]; } else pin(zz(0.62, 2.5, 0.2, t, 0)); }
  else if (eatB) { E.armR = [[-0.14, 1.25, 0.78], [-1.2, 0.6, 0.2], [-0.2, 0.8, 0]]; E.armL = [[0.16, 1.25, 0.78], [1.2, 0.6, 0.2], [-0.2, -0.8, 0]]; E.grip = 0.45; E.head = [0.16 - 0.12 * k, -0.1, 0.03]; E.face = { ...F.hope, sad: 0.6, gy: -0.6 + 0.5 * k, wet: 1, open: blink(t) }; bread.visible = true; bread.position.set(0.55, 1.22, 0.76); bread.scale.setScalar(1.05); bread.loaf.scale.setScalar(1); bread.jar.scale.setScalar(0.001); bread.children[0].visible = false; }
  else { E.head = [0.3 - 0.3 * ease(prog(t, at('enough', "i've") - 0.1, 0.4)) + 0.02, 0.1, 0.06]; const u = ease(prog(t, at('enough', "i've") - 0.1, 0.35)); E.armL = [[lerp(0.5, 0.95, u), lerp(0.45, 1.5, u), 0.6], [1.2, 0.5, 0], [lerp(0.5, -0.6, u), 0.2, 0]]; E.armR = [[lerp(-0.55, -0.95, u), lerp(0.42, 1.5, u), 0.55], [-1.2, 0.5, 0], [lerp(0.5, -0.6, u), -0.2, 0]]; E.grip = 0.15; E.face = { ...F.low, gy: lerp(-0.5, 0.9, u), mouth: u > 0.5 ? mouth('JESUS', t) * 0.9 : 0, open: 0.95 * blink(t) }; }
  if (!eatB) bread.children[0].visible = true; posePerson(elijah, E);
}
function gardenShot(t, c) {
  garden.visible = true; garden.sky.set(0, t); mood('garden'); const s = (i, o) => { const b = Math.sin(t * 1.7 + i * 1.4); return { t, face: { open: 0, mouth: 0.18 + 0.16 * b * (i === 1 ? 1.4 : 0.6), smile: 0.1, brow: 0.1 }, ...o, head: o.head.map((v, k) => v + (k === 0 ? b * 0.03 : 0)) }; }, jolt = Math.sin(prog(t, at('asleep', 'times') - 0.1, 0.35) * PI) * 0.12;
  const sit = { legL: [[0.34, 0.6, 1.0], [0.4, 0.06, 1.7]], legR: [[-0.3, 0.72, 0.95], [-0.3, 0.06, 1.5]], armL: [[0.5, 0.4, 0.62], [1.2, 0.8, 0], [0.5, 0, 0]], armR: [[-0.5, 0.4, 0.62], [-1.2, 0.8, 0], [0.5, 0, 0]] };
  posePerson(guys[0], s(0, { ...sit, at: [-1.22, 0, 0], turn: 0.12, tip: -0.1, head: [0.16 - jolt, 0.2, -0.26] })); posePerson(guys[1], s(1, { ...sit, at: [0.02, 0, -0.45], turn: 0, head: [-0.2 + jolt, 0.05, 0.1] })); posePerson(guys[2], s(2, { ...sit, at: [1.24, 0, 0.05], turn: -0.12, tip: 0.1, head: [0.2 - jolt, -0.2, 0.28] }));
  pin([...zz(-0.95, 2.75, 0, t, 0), ...zz(0.15, 2.95, 0, t, 0.4), ...zz(1.05, 2.7, 0, t, 0.7)]);
}
run({ shots: SHOTS, act(t, c, k) {
  for (const o of [kitchen, desert, garden, altar, bread, plant, bowl, box, hoop, cellphone, big, ...people.map(p => p.g)]) o.visible = false;
  (['phone', 'typing', 'ring'].includes(c.shot) ? phoneShot : ['fire', 'tree', 'snack', 'bread'].includes(c.shot) ? desertShot : c.shot === 'friends' ? gardenShot : atKitchen)(t, c, k);
} });
