// People: smooth sculpted heads with faces painted on a canvas every frame, sculpted hair, bendable arms and legs.
// makePerson(options) builds one sitting on the floor; posePerson(P, pose) sets head, arms, face.
import { THREE, V, PI, rnd, clamp, lerp, ease, add, ball, caps, rbox, group, lock, merged, limb, canvasTex, mat } from './engine.js';

const FS = 640, U = FS / 1.16;                            // face canvas: 1.16 units across, centre = head centre
const fx = x => FS / 2 + x * U, fy = y => FS / 2 - y * U;
const shade = (c, k) => { const q = new THREE.Color(c); q.offsetHSL(0, 0, k); return '#' + q.getHexString(); };
const rgba = (c, a) => { const q = new THREE.Color(c).convertLinearToSRGB(); return `rgba(${Math.round(q.r * 255)},${Math.round(q.g * 255)},${Math.round(q.b * 255)},${a})`; };

function headGeo(o) {
  const g = new THREE.SphereGeometry(1, 96, 72), p = g.attributes.position, uv = g.attributes.uv, jw = o.jaw ?? 0.3;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = Math.max(0, -y);
    x *= 0.4 * (1 - jw * Math.pow(d, 1.5)); z *= 0.43 * (1 - 0.13 * d) * (z > 0 ? 0.93 : 1.04); y *= 0.51; if (z > 0 && y < -0.3) z += 0.03 * Math.exp(-((x / 0.14) ** 2));
    if (z > 0) {
      const w = 0.036 + 0.03 * clamp((0.06 - y) / 0.2), up = clamp((0.13 - y) / 0.2), dn = clamp((y + 0.165) / 0.035); z += (o.nose ?? 0.105) * up * up * dn * Math.exp(-((x / w) ** 2));   // nose ridge
      z -= 0.022 * Math.exp(-(((Math.abs(x) - 0.155) / 0.075) ** 2) - (((y - 0.03) / 0.055) ** 2));                                                                                         // eye sockets
      z += 0.018 * Math.exp(-((x / 0.1) ** 2) - (((y + 0.245) / 0.045) ** 2));                                                                                                             // lips
      z += 0.016 * Math.exp(-(((Math.abs(x) - 0.21) / 0.08) ** 2) - (((y + 0.08) / 0.07) ** 2));                                                                                          // cheekbones
    }
    p.setXYZ(i, x, y, z); uv.setXY(i, 0.5 + x / 1.16, 0.5 + y / 1.16);
  }
  g.computeVertexNormals(); return g;
}
function skinLayer(o) {                                   // everything on the face that never moves
  const c = Object.assign(document.createElement('canvas'), { width: FS, height: FS }), x = c.getContext('2d'), blob = (cx, cy, rx, ry, col, a) => { x.save(); x.translate(fx(cx), fy(cy)); x.scale(rx * U, ry * U); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  x.fillStyle = o.skin; x.fillRect(0, 0, FS, FS); const dk = shade(o.skin, -0.16), rd = o.blush || '#c4553f';
  for (const s of [-1, 1]) { blob(s * 0.23, -0.11, 0.13, 0.1, rd, 0.3); blob(s * 0.155, 0.04, 0.13, 0.09, dk, 0.42); blob(s * 0.06, -0.06, 0.035, 0.13, dk, 0.3); blob(s * 0.045, -0.155, 0.03, 0.022, dk, 0.75); if (o.tired) blob(s * 0.155, -0.035, 0.095, 0.035, '#5a3350', 0.42); }
  blob(0, -0.17, 0.09, 0.03, dk, 0.55); blob(0, -0.335, 0.1, 0.03, dk, 0.35); blob(0, -0.06, 0.02, 0.1, '#fff1dd', 0.22);
  if (o.freckles) for (let i = 0; i < 34; i++) blob(rnd(-0.25, 0.25), rnd(-0.14, -0.03), 0.006, 0.006, dk, 0.7);
  if (o.stubble) for (let i = 0; i < 2600; i++) { const a = rnd(-0.36, 0.36), b = rnd(-0.5, -0.14); if (b > -0.2 - 0.0 * a && Math.abs(a) < 0.24 && !(Math.abs(a) < 0.15 && b > -0.215)) continue; if (Math.abs(a) < 0.105 && b > -0.29 && b < -0.2) continue; x.fillStyle = rgba(o.hair, 0.34); x.fillRect(fx(a), fy(b), 2, 3); }
  if (o.beard) {
    const inB = (a, b) => { const q = Math.abs(a), line = q < 0.2 ? -0.185 : -0.185 + (q - 0.2) * 1.9; return b < line && !(q < 0.105 && b > -0.3 && b < -0.212) && !(q < 0.2 && q > 0.13 && b > -0.215); };
    x.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 5200; i++) { const a = rnd(-0.42, 0.42), b = rnd(-0.56, 0.14); if (!inB(a, b)) continue; x.strokeStyle = shade(o.beard, pass ? rnd(-0.01, 0.1) : 0.01); x.lineWidth = pass ? 2.5 : 7; x.beginPath(); x.moveTo(fx(a), fy(b)); x.lineTo(fx(a + a * 0.05 + rnd(-0.008, 0.008)), fy(b - rnd(0.015, 0.035))); x.stroke(); }
  }
  return c;
}
function paint(P, e) {
  const x = P.ctx, o = P.o, skin = o.skin, ink = '#23130f'; x.drawImage(P.skin, 0, 0);
  const open = clamp(e.open ?? 1, 0, 1.3), sad = e.sad ?? 0, gx = e.gx ?? 0, gy = e.gy ?? 0, squ = e.squint ?? 0;
  for (const s of [-1, 1]) {
    const cx = s * 0.155, cy = 0.035, w = 0.083, h = 0.052 * open, inn = cx - s * w, ou = cx + s * w, oy = cy + 0.006 - sad * 0.012;
    const lid = (dy, k) => { x.moveTo(fx(inn), fy(cy - 0.008)); x.bezierCurveTo(fx(inn + s * 0.035), fy(cy + h * k + dy), fx(ou - s * 0.05), fy(cy + h * k * 1.1 + dy), fx(ou), fy(oy)); };
    const low = () => x.bezierCurveTo(fx(ou - s * 0.035), fy(cy - 0.036 * open * (1 - squ * 0.6) - 0.004), fx(inn + s * 0.045), fy(cy - 0.044 * open * (1 - squ * 0.6) - 0.004), fx(inn), fy(cy - 0.008));
    if (open > 0.12) {
      x.save(); x.beginPath(); lid(0, 1.32); low(); x.closePath(); x.clip(); x.fillStyle = '#f6f0e6'; x.fillRect(fx(-0.4), fy(0.2), FS, FS);
      const ix = fx(cx + gx * 0.03), iy = fy(cy + 0.004 + gy * 0.02), r = 0.0385 * U; x.fillStyle = shade(o.eye, -0.14); x.beginPath(); x.arc(ix, iy, r, 0, 7); x.fill();
      const g = x.createRadialGradient(ix, iy + r * 0.45, r * 0.1, ix, iy, r * 0.9); g.addColorStop(0, shade(o.eye, 0.17)); g.addColorStop(1, o.eye); x.fillStyle = g; x.beginPath(); x.arc(ix, iy, r * 0.84, 0, 7); x.fill();
      x.fillStyle = '#120a08'; x.beginPath(); x.arc(ix, iy, r * 0.44, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ix - r * 0.32, iy - r * 0.36, r * 0.24, 0, 7); x.fill(); x.globalAlpha = 0.6; x.beginPath(); x.arc(ix + r * 0.34, iy + r * 0.34, r * 0.12, 0, 7); x.fill(); x.globalAlpha = 1;
      const sh = x.createLinearGradient(0, fy(cy + h * 1.1), 0, fy(cy + h * 0.2)); sh.addColorStop(0, 'rgba(50,20,20,.55)'); sh.addColorStop(1, 'rgba(50,20,20,0)'); x.fillStyle = sh; x.fillRect(fx(-0.4), fy(0.2), FS, 0.3 * U);
      if (e.wet) { x.fillStyle = 'rgba(190,225,255,.75)'; x.beginPath(); x.ellipse(fx(cx), fy(cy - 0.03 * open), 0.06 * U, 0.009 * U, 0, 0, 7); x.fill(); } x.restore();
    }
    x.lineCap = 'round'; x.strokeStyle = ink; x.lineWidth = (o.lash ? 0.0145 : 0.0095) * U; x.beginPath(); if (open > 0.12) lid(0, 1.32); else { x.moveTo(fx(inn), fy(cy - 0.008)); x.quadraticCurveTo(fx(cx), fy(cy - 0.034), fx(ou), fy(oy - 0.006)); } x.stroke();
    if (o.lash) { x.lineWidth = 0.008 * U; x.beginPath(); x.moveTo(fx(ou), fy(oy)); x.lineTo(fx(ou + s * 0.016), fy(oy + (open > 0.12 ? 0.012 : -0.012))); x.stroke(); }
    x.strokeStyle = rgba(shade(skin, -0.24), 0.7); x.lineWidth = 0.006 * U; x.beginPath(); lid(0.026, 1.25 * Math.max(0.6, open)); x.stroke();
    const by = 0.128 + (e.brow ?? 0) * 0.03, a = (e.mad ?? 0) * 0.035 - sad * 0.042, th = o.browW ?? 0.032; x.fillStyle = o.browC || shade(o.hair, -0.03); x.beginPath();   // brow: inner end drops when mad, lifts when sad
    x.moveTo(fx(s * 0.062), fy(by - a)); x.quadraticCurveTo(fx(s * 0.15), fy(by + 0.034 + th / 2), fx(s * 0.262), fy(by + a * 0.4 - 0.006)); x.quadraticCurveTo(fx(s * 0.15), fy(by + 0.034 - th / 2), fx(s * 0.066), fy(by - a - th)); x.closePath(); x.fill();
  }
  const m = clamp(e.mouth ?? 0), sm = e.smile ?? 0, my = -0.252, w = (0.074 + 0.018 * Math.max(0, sm) - 0.02 * m) * (e.wide ?? 1), lip = o.lip || shade(skin, -0.1), cy = my + sm * 0.02, off = (e.side ?? 0) * 0.02;
  x.fillStyle = lip; x.beginPath(); x.ellipse(fx(off), fy(my - 0.012 - m * 0.03), (w * 0.82) * U, (0.021 + m * 0.032) * U, 0, 0, 7); x.fill();
  if (m > 0.07) {
    const h = 0.012 + m * 0.052; x.save(); x.beginPath(); x.moveTo(fx(off - w), fy(cy)); x.quadraticCurveTo(fx(off), fy(my + 0.022), fx(off + w), fy(cy)); x.quadraticCurveTo(fx(off), fy(my - h * 1.9), fx(off - w), fy(cy)); x.closePath(); x.fillStyle = '#3a1013'; x.fill(); x.clip();
    x.fillStyle = '#f7f1ea'; x.fillRect(fx(off - w * 0.72), fy(my + 0.03), w * 1.44 * U, (0.03 + 0.012) * U); x.fillStyle = '#b4484a'; x.beginPath(); x.ellipse(fx(off), fy(my - h * 1.15), w * 0.55 * U, h * 0.5 * U, 0, 0, 7); x.fill(); x.restore();
    x.strokeStyle = shade(lip, -0.12); x.lineWidth = 0.007 * U; x.beginPath(); x.moveTo(fx(off - w), fy(cy)); x.quadraticCurveTo(fx(off), fy(my + 0.022), fx(off + w), fy(cy)); x.stroke();
  } else { x.strokeStyle = '#4a1c1a'; x.lineWidth = 0.0095 * U; x.beginPath(); x.moveTo(fx(off - w), fy(cy)); x.quadraticCurveTo(fx(off), fy(my - sm * 0.018 + 0.002), fx(off + w), fy(cy)); x.stroke(); }
  for (const s of [-1, 1]) if (sm > 0.3) { x.strokeStyle = rgba(shade(skin, -0.25), 0.5 * sm); x.lineWidth = 0.006 * U; x.beginPath(); x.arc(fx(s * (w + 0.012)), fy(cy + 0.004), 0.016 * U, s > 0 ? -0.9 : PI - 0.9, s > 0 ? 0.9 : PI + 0.9); x.stroke(); }
  if (e.tear > 0) { const k = e.tear, tx = fx(0.2 + 0.02 * k), y0 = fy(-0.01), y1 = fy(-0.01 - 0.2 * k); x.strokeStyle = 'rgba(200,230,255,.45)'; x.lineWidth = 0.018 * U; x.beginPath(); x.moveTo(fx(0.19), y0); x.lineTo(tx, y1); x.stroke(); x.fillStyle = 'rgba(205,235,255,.95)'; x.beginPath(); x.ellipse(tx, y1, 0.02 * U, 0.03 * U, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(tx - 3.5, y1 - 4, 3.4, 0, 7); x.fill(); }
  P.tex.needsUpdate = true;
}

function hairLong(h, c) {                                     // parted in the middle, over the shoulders
  const L = [], tone = () => shade(c, rnd(-0.035, 0.045));
  for (let layer = 0; layer < 2; layer++) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const k = i / 11, z0 = lerp(0.3, -0.42, k), lift = layer * 0.035, front = Math.max(0, 1 - k * 3.2), wv = rnd(-0.03, 0.03), x1 = lerp(0.37, 0.43, Math.sin(k * PI)) + lift, len = rnd(-0.98, -0.72) + (i === 0 ? 0.12 : 0);
    const zt = lerp(0.27, -0.36, k); L.push([lock([V(s * -0.03, 0.53 * Math.sqrt(1 - (lerp(0.14, -0.38, k) / 0.47) ** 2) - 0.02 + lift, lerp(0.14, -0.38, k)), V(s * (0.15 + front * 0.03), 0.475 - front * 0.045 - Math.max(0, k - 0.6) * 0.4 + lift, lerp(0.27, -0.42, k)), V(s * (x1 - 0.06), 0.27 - front * 0.02, zt * 1.04), V(s * (x1 + 0.03), -0.02, zt * 0.98), V(s * (x1 + 0.05 + wv), -0.4, zt * 0.85 + 0.04), V(s * (x1 + 0.03 - wv), len, zt * 0.7 + 0.13)], 0.085, 0.045, { seg: 20, flat: 0.6, up: V(s, 0.25, 0), belly: 0.25 }), tone()]);
  }
  for (let i = 0; i < 15; i++) { const a = lerp(-1.25, 1.25, i / 14); L.push([lock([V(Math.sin(a) * 0.1, 0.5, -0.2), V(Math.sin(a) * 0.36, 0.22, -0.34 - Math.cos(a) * 0.1), V(Math.sin(a) * 0.42, -0.25, -0.3 - Math.cos(a) * 0.14), V(Math.sin(a) * 0.4, rnd(-0.98, -0.8), -0.22 - Math.cos(a) * 0.1)], 0.1, 0.05, { seg: 14, flat: 0.6, up: V(Math.sin(a), 0, -1), belly: 0.2 }), tone()]); }
  merged(L, h, 0.62).castShadow = false;
}
function hairShort(h, c, o = {}) {                         // messy: a few layers of tufts, some falling on the forehead
  const L = [], n = o.count || 330; for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * (o.bald ? 1.5 : 1.15), a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), d = V(Math.cos(a) * r, y, Math.sin(a) * r), lim = d.z > 0 ? 0.5 + 0.1 * Math.abs(d.x) - Math.abs(d.x) * 0.55 : -0.12; if (o.bald ? d.y > 0.3 + d.z * 0.1 || d.z > 0.12 || d.y < -0.45 : d.y < lim) continue;
    const p = V(d.x * 0.4, d.y * 0.5, d.z * 0.43), len = rnd(0.13, 0.25) * (o.len || 1), sw = V(d.x * 0.75 + rnd(-0.35, 0.35) + 0.28, d.y * 0.4 + rnd(-0.1, 0.35), d.z * 0.8 + rnd(-0.3, 0.3)).normalize(), drop = d.y > 0.85 ? 0.02 : 0.1;
    L.push([lock([p.clone().multiplyScalar(0.96), p.clone().addScaledVector(d, 0.05).addScaledVector(sw, len * 0.45), p.clone().addScaledVector(d, 0.05).addScaledVector(sw, len).add(V(0, -drop, d.z > 0.3 ? 0.03 : 0))], 0.046, 0.014, { seg: 7, flat: 0.8, up: d, belly: 0.25 }), shade(c, rnd(-0.03, 0.04))]);
  }
  merged(L, h, 0.78).castShadow = false;
}
function cap(h, c, face) { const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position, keep = [], ix = g.index.array; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.415, p.getY(i) * 0.525, p.getZ(i) * (p.getZ(i) > 0 ? 0.415 : 0.462)); for (let i = 0; i < ix.length; i += 3) { const y = (p.getY(ix[i]) + p.getY(ix[i + 1]) + p.getY(ix[i + 2])) / 3, z = (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3; if (z > -0.02 ? y > face : y > -0.3) keep.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(keep); g.computeVertexNormals(); add(g, c, h, 0, 0, 0, 0.8); }

function torso(p, o) {
  const R = 40, rings = [[0, .47, .36, .02], [.18, .5, .38, .03], [.5, .47, .35, .02], [.85, .5, .33, .0], [1.08, .545, .31, -.01], [1.24, .53, .28, -.02], [1.35, .42, .245, -.02], [1.43, .28, .21, 0], [1.5, .205, .19, .02], [1.56, .2, .185, .03]], pos = [], uv = [], idx = [];
  const cr = [0, 1, 2, 3].map(k => new THREE.CatmullRomCurve3(rings.map((r, i) => V(r[k], i, 0)))), N = 34;
  for (let i = 0; i <= N; i++) { const [y, a, b, z] = cr.map(c => c.getPoint(i / N).x); for (let j = 0; j <= R; j++) { const t = j / R * 2 * PI, c = Math.sin(t), s = Math.cos(t), e = 0.86; pos.push(Math.sign(c) * Math.abs(c) ** e * a, y, Math.sign(s) * Math.abs(s) ** e * b + z); uv.push(j / R, y / 1.56); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j; idx.push(a, a + 1, a + R + 1, a + 1, a + R + 2, a + R + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = o.top; x.fillRect(0, 0, w, h); x.lineCap = 'round';   // u: 0 = chest centre, 0.25 = their left side, 0.75 = right
    for (let i = 0; i < 46; i++) { const a = rnd(0, w), b = rnd(0, h); x.strokeStyle = rgba(shade(o.top, rnd() < 0.5 ? -0.07 : 0.05), 0.4); x.lineWidth = rnd(5, 14); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + rnd(-30, 30), b + 50, a + rnd(-40, 40), b + rnd(70, 150)); x.stroke(); }
    if (o.sash) { const at = (u, v) => [((u + 1) % 1) * w, (1 - v) * h]; for (const dx of [0, -w]) { x.fillStyle = o.sash; x.beginPath(); const pts = [[1.045, 1.02], [1.01, .8], [.985, .55], [.93, .3], [.88, 0], [1.5, 0], [1.5, 1.02]]; pts.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * w + dx, (1 - v) * h)); x.closePath(); x.fill(); x.strokeStyle = shade(o.sash, 0.09); x.lineWidth = 9; x.beginPath(); pts.slice(0, 5).forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * w + dx, (1 - v) * h)); x.stroke(); x.strokeStyle = rgba(shade(o.sash, -0.1), 0.6); x.lineWidth = 8; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo((1.06 + i * 0.045) * w + dx, 0.06 * h); x.quadraticCurveTo((1.02 + i * 0.05) * w + dx, 0.5 * h, (0.95 + i * 0.06) * w + dx, h); x.stroke(); } } } });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
export function hand(p, skin, s) { const g = group(p); ball(0.105, skin, g, 0, 0, 0.07, 0.95, 0.62, 1.15, 0.7); g.f = [-0.066, -0.022, 0.022, 0.066].map((x, i) => { const f = group(g, x, 0.005, 0.165); caps(0.0265, 0.075, skin, f, 0, 0, 0.035, 0.7).rotation.x = PI / 2; const f2 = group(f, 0, 0, 0.085); caps(0.0245, 0.055, skin, f2, 0, 0, 0.025, 0.7).rotation.x = PI / 2; f.t = f2; return f; }); const th = group(g, s * 0.085, -0.01, 0.04); caps(0.03, 0.08, skin, th, s * 0.025, 0, 0.05, 0.7).rotation.set(PI / 2, 0, -s * 0.5); g.hold = group(g, 0, -0.07, 0.17); return g; }

export function makePerson(o) {
  const g = group(), P = { g, o }; P.body = group(g, 0, 0.2, 0); torso(P.body, o);
  P.neck = group(P.body, 0, 1.47, 0.03); add(new THREE.CylinderGeometry(0.15, 0.175, 0.34, 24), o.skin, P.neck, 0, 0.06, 0, 0.7);
  const h = P.head = group(P.neck, 0, 0.62, 0.05); P.tex = canvasTex(FS, FS, () => {}); P.ctx = P.tex.ctx; P.skin = skinLayer(o);
  const hm = new THREE.Mesh(headGeo(o), new THREE.MeshStandardMaterial({ map: P.tex, roughness: 0.62 })); hm.castShadow = hm.receiveShadow = true; h.add(hm);
  for (const s of [-1, 1]) { ball(0.085, o.skin, h, s * 0.4, -0.02, -0.02, 0.45, 1.1, 0.75, 0.65); ball(0.05, shade(o.skin, -0.1), h, s * 0.425, -0.02, 0.0, 0.3, 1, 0.7, 0.65); }
  if (o.hairStyle === 'long') { cap(h, shade(o.hair, -0.02), 0.33); hairLong(h, o.hair); } else if (o.hairStyle === 'short') { cap(h, shade(o.hair, -0.03), 0.34); hairShort(h, o.hair, o); } else if (o.hairStyle === 'bald') hairShort(h, o.hair, { bald: true, count: 420, len: 0.8 });
  if (o.beard) { const L = [], n = o.beardLen || 0.1; for (let i = 0; i < 90; i++) { const a = rnd(-1, 1), row = rnd(), y = lerp(-0.34, -0.475, row) + Math.abs(a) * 0.1, x = a * lerp(0.25, 0.15, row), z = Math.sqrt(Math.max(0.01, 1 - (x / 0.34) ** 2)) * lerp(0.33, 0.25, row) + 0.03; L.push([lock([V(x * 0.95, y + 0.04, z - 0.03), V(x * 1.05, y - n * 0.35, z + 0.02), V(x * 0.85, y - n - 0.02, z - 0.01)], 0.034, 0.016, { seg: 6, rad: 6, flat: 0.7, belly: 0.2 }), shade(o.beard, rnd(-0.02, 0.06))]); } merged(L, h, 0.8); }
  if (o.hood) { const L = [], pts = []; for (let i = 0; i <= 10; i++) { const a = lerp(-2.35, 2.35, i / 10) + PI; pts.push(V(Math.sin(a) * 0.3, 1.43 + 0.07 * Math.cos(a - PI), -Math.cos(a - PI) * 0.26 + 0.02)); } L.push([lock(pts, 0.1, 0.1, { seg: 40, rad: 12, flat: 1.1, up: V(0, 1, 0) }), shade(o.top, -0.01)]); merged(L, P.body, 0.9); ball(0.32, shade(o.top, -0.02), P.body, 0, 1.3, -0.25, 1.05, 0.72, 0.62, 0.9);
    P.strings = [-1, 1].map(s => { const q = group(P.body, s * 0.105, 1.31, 0.245); caps(0.0125, 0.42, '#efe6d3', q, 0, -0.22, 0.05, 0.8).rotation.x = -0.14; cyl2(q, s); return q; }); rbox(0.56, 0.3, 0.08, shade(o.top, -0.025), P.body, 0, 0.3, 0.37, 0.05, 0.9); }
  else if (o.sash) { add(new THREE.TorusGeometry(0.2, 0.026, 10, 30), shade(o.top, -0.06), P.body, 0, 1.5, 0.02).rotation.x = PI / 2 - 0.12; }
  P.arm = {}; for (const [k, s] of [['L', 1], ['R', -1]]) { const c = o.sash && s === 1 ? o.sash : o.top; P.arm[k] = { s, sleeve: limb(g, c, o.sash ? [0.19, 0.17, 0.165, 0.17, 0.17] : [0.18, 0.155, 0.14, 0.125, 0.1]), cuff: limb(g, o.sash ? o.skin : shade(o.top, -0.03), o.sash ? [0.085, 0.08, 0.07] : [0.095, 0.1, 0.085]), hand: hand(g, o.skin, -s) }; }   // L = their left hand (screen right)
  P.leg = {}; for (const [k, s] of [['L', 1], ['R', -1]]) { P.leg[k] = { s, m: limb(g, o.pants || o.top, o.sash ? [0.25, 0.25, 0.23, 0.22, 0.21] : [0.22, 0.21, 0.18, 0.15, 0.125]), foot: group(g) }; const f = P.leg[k].foot, c = o.feet || o.skin; ball(0.13, c, f, 0, 0.07, 0.1, 0.9, 0.62, 1.75, 0.85); ball(0.1, c, f, 0, 0.1, -0.06, 1, 1, 1, 0.85); if (o.sash) for (const z of [0.05, 0.19]) rbox(0.25, 0.035, 0.06, '#6b4128', f, 0, 0.14 - z * 0.22, z, 0.015); }
  return P;
}
function cyl2(q, s) { ball(0.022, '#efe6d3', q, 0, -0.45, 0.085, 1, 1.5, 1); }
const REST = { R: [[-0.34, 0.95, 0.62], [-0.75, 0.75, 0.3]], L: [[0.34, 0.95, 0.62], [0.75, 0.75, 0.3]] };
// pose: { at, turn, lean, nod, head: [x, y, z], armL / armR: [[hand xyz], [elbow hint xyz], [hand rot]], legL / legR: [[knee], [foot]], grip, face }
export function posePerson(P, o = {}) {
  P.g.visible = true; P.g.position.set(...(o.at || [0, 0, 0])); P.g.rotation.set(0, o.turn || 0, 0); const br = Math.sin((o.t || 0) * 1.7 + (P.o.phase || 0)) * 0.006;
  P.body.rotation.set((o.lean || 0) + br, 0, o.tip || 0, 'XYZ'); P.body.scale.set(1, 1 + br, 1); const h = o.head || [0, 0, 0]; P.neck.rotation.set(h[0] * 0.35, h[1] * 0.3, h[2] * 0.4); P.head.rotation.set(h[0] * 0.65, h[1] * 0.7, h[2] * 0.6, 'YXZ');
  P.g.updateMatrixWorld(true); const inv = P.g.matrixWorld.clone().invert();
  for (const k of ['L', 'R']) {
    const A = P.arm[k], d = o['arm' + k] || REST[k], sh = V(A.s * 0.43, 1.2, -0.01).applyMatrix4(P.body.matrixWorld).applyMatrix4(inv), h0 = V(...d[0]), hint = V(...d[1]), L1 = 0.72, L2 = 0.68, dir = h0.clone().sub(sh), D = Math.min(dir.length(), L1 + L2 - 0.02); dir.normalize(); const hnd = sh.clone().addScaledVector(dir, D);
    const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), q = Math.sqrt(Math.max(0, L1 * L1 - a * a)), m = sh.clone().addScaledVector(dir, a), pole = hint.sub(m); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const el = m.addScaledVector(pole, q), wr = el.clone().lerp(hnd, 0.8);
    A.sleeve.move(sh, el, wr); A.cuff.move(el.clone().lerp(hnd, 0.7), el.clone().lerp(hnd, 0.85), el.clone().lerp(hnd, 1.03)); A.hand.position.copy(hnd); const r = d[2]; if (r) A.hand.rotation.set(...r, 'YXZ'); else { const f = hnd.clone().sub(el).normalize(); A.hand.rotation.set(Math.asin(clamp(-f.y, -1, 1)), Math.atan2(f.x, f.z), 0, 'YXZ'); }
    const gr = (o['grip' + k] ?? o.grip ?? 0.35); A.hand.f.forEach((f, i) => { const q = Array.isArray(gr) ? gr[i] : gr; f.rotation.x = q * (1 + i * 0.06); f.t.rotation.x = q * 1.2; });
    const G = P.leg[k], l = o['leg' + k] || [[A.s * 0.3, 0.98, 0.98], [A.s * 0.3, 0.06, 1.42]]; G.m.move(V(A.s * 0.2, 0.26, 0.05), V(...l[0]), V(l[1][0], l[1][1] + 0.12, l[1][2] - 0.02)); G.foot.position.set(...l[1]); G.foot.rotation.y = A.s * 0.12;
  }
  paint(P, o.face || {});
}
export const blink = (t, ph = 0) => { const u = (t + ph) % 3.7; return u < 0.16 ? Math.abs(u - 0.08) / 0.08 : 1; };
