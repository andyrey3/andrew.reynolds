// The show around every episode: line timing, camera cuts, captions, title and end cards.
// An episode's scene.js calls run({ shots, act }) and only has to describe its own pictures.
import { THREE, camera, draw, clamp, ease, back, lerp, FPS, V } from './engine.js';
const get = f => fetch(`./episodes/${window.EP}/${f}`).then(r => r.json());
export const S = await get('story.json'), T = await get('build/timings.json'), L = T.lines;
export const LINE = Object.fromEntries(L.map(l => [l.id, l]));
const norm = w => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export const at = (id, word, nth = 0) => { const l = LINE[id]; if (!word || word === 'start') return l.start; if (word === 'end') return l.end; const h = l.words.filter(w => norm(w.w).startsWith(word)); if (!h[nth]) throw new Error(`no word ${word} in line ${id}`); return h[nth].t; };

// camera cuts: every line starts one, "cuts" adds more on a word, the end card is the last
export const CUTS = []; for (const l of L) { CUTS.push({ t: l === L[0] ? 0 : l.start - (l.lead ?? 0.12), id: l.id, shot: l.shot }); for (const [w, shot, nth] of l.cuts || []) CUTS.push({ t: at(l.id, w, nth) - 0.06, id: l.id, shot }); }
export const END = T.voiceEnd + 0.35; CUTS.push({ t: END, id: 'end', shot: 'end' });
CUTS.forEach((c, i) => { c.end = CUTS[i + 1]?.t ?? T.total; });
export const mouth = (who, t) => { const l = L.find(l => t >= l.start - 0.03 && t <= l.end + 0.05); return l && l.who === who ? T.mouth[Math.min(T.mouth.length - 1, Math.round(t * FPS))] : 0; };
export const speaking = t => L.find(l => t >= l.start - 0.2 && t <= l.end + 0.15);

// shot = [target x, y, z, distance, yaw, pitch, push (fraction closer by the end), blur, fov]
const tgt = V();
export function aim([x, y, z, d, yaw = 0, pitch = 0, push = 0.05, , fov = 36], k, t) {
  const q = d * (1 - push * k), a = yaw + Math.sin(t * 0.5) * 0.008, b = pitch + Math.sin(t * 0.37 + 1) * 0.006; camera.fov = fov; camera.updateProjectionMatrix();
  tgt.set(x, y, z); camera.position.set(x + Math.sin(a) * Math.cos(b) * q, y + Math.sin(b) * q, z + Math.cos(a) * Math.cos(b) * q); camera.lookAt(tgt);
}

for (const l of L) if (l.show) { const q = l.show.split(' '); if (q.length !== l.words.length) throw new Error('"show" needs the same number of words: ' + l.id); q.forEach((w, i) => { l.words[i].show = w; }); }   // caption spelling
const $ = id => document.getElementById(id), gold = s => s.replace(/\*(.+?)\*/g, '<span class="b">$1</span>');
const MAX = 44, chunks = L.map(l => { const out = [[]]; for (const w of l.words) { const c = out.at(-1), n = c.reduce((a, x) => a + x.w.length + 1, 0), stop = c.length && /[.!?]$/.test(c.at(-1).w); if (c.length && (n + w.w.length > MAX || (stop && n > 12))) out.push([w]); else c.push(w); } return out; });
const fade = (el, k, y = 0) => { el.style.opacity = k; el.style.transform = y ? `translateY(${y}px)` : ''; el.style.display = k > 0.002 ? '' : 'none'; };
function overlays(t) {
  const first = L[0].end + 0.75, out = clamp((first - t) / 0.2); $('title').innerHTML = `${S.title[0]}<br><span class="b">${S.title[1]}</span>`; fade($('title'), out); $('clock').textContent = S.clock || ''; fade($('clock'), S.clock ? out : 0);
  let who = '', cap = ''; const i = L.findIndex(l => t >= l.start - 0.02 && t < l.end + 0.32);
  if (i >= 0) { const l = L[i]; let c = chunks[i].filter(c => t >= c[0].t - 0.02).at(-1); if (c) { who = l.who; cap = c.map(w => { const q = w.show || w.w, n = t >= w.t - 0.02 ? Math.ceil((t - w.t + 0.05) * 42) : 0; return n >= q.length ? q : `${q.slice(0, n)}<i>${q.slice(n)}</i>`; }).join(' '); } }
  $('who').textContent = who; $('cap').innerHTML = cap;
  const e = t - END, V1 = 0.35, S1 = V1 + 5.0, H1 = S1 + 2.6, win = (a, b) => clamp((e - a) / 0.3) * clamp((b - e) / 0.2);
  if (e > 0) {
    const type = (lines, from) => { let n = Math.floor((e - from) * 46); return lines.map(l => { const plain = l.replace(/\*/g, ''), k = clamp(n, 0, plain.length); n -= plain.length; let c = 0, o = '', b = false; for (const ch of l) { if (ch === '*') { o += b ? '</span>' : '<span class="b">'; b = !b; continue; } o += c++ < k ? ch : `<span style="visibility:hidden">${ch}</span>`; } return o + (b ? '</span>' : ''); }).join('<br>'); };
    $('verse').innerHTML = type(S.verse.text, V1) + `<div class="ref" style="opacity:${clamp((e - V1 - 1.9) / 0.3)}">${S.verse.ref}</div>`; fade($('verse'), win(V1, S1));
    const p = back((e - S1 - 0.25) / 0.45), fly = Math.sin(e * 3) * 5;
    $('send').innerHTML = S.send.map(gold).join('<br>') + `<br><svg viewBox="0 0 24 24" style="transform:translate(${fly}px,${-fly}px) scale(${p})"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" fill="none" stroke="#0c0a14" stroke-width="4.6" stroke-linejoin="round"/><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`; fade($('send'), win(S1, H1));
    const h = S.help; $('help').innerHTML = `<div style="top:330px;font-size:50px;line-height:1.3">${gold(h[0])}<br>${gold(h[1])}</div><div style="top:560px;font-size:34px">${h[2]}</div><div class="big" style="top:600px">${h[3]}</div><div style="top:800px;font-size:34px">${h[4]}</div><div style="top:900px;font-size:27px">${h[5]}</div>`; fade($('help'), clamp((e - H1) / 0.35));
  } else for (const q of ['verse', 'send', 'help']) fade($(q), 0);
}
// floating text pinned to a 3D point (zzz)
const pv = V(); export function pin(list) { $('zzz').innerHTML = list.map(([txt, x, y, z, k, size = 1]) => { pv.set(x, y, z).project(camera); return `<span style="left:${((pv.x + 1) * 360).toFixed(1)}px;top:${((1 - pv.y) * 640).toFixed(1)}px;opacity:${k.toFixed(3)};font-size:${(54 * size).toFixed(1)}px">${txt}</span>`; }).join(''); }

export function run({ shots, act }) {
  window.FRAMES = Math.round(T.total * FPS);
  window.STILLS = CUTS.flatMap(c => c.shot === 'end' ? [0.1, 3.6, 6.9, 11.5].map(x => Math.round((c.t + x) * FPS)) : [Math.round(lerp(c.t, c.end, 0.55) * FPS)]);
  window.seek = f => {
    const t = f / FPS, i = Math.max(0, CUTS.findLastIndex(c => t >= c.t - 1e-6)), c = CUTS[i], k = clamp((t - c.t) / (c.end - c.t)), s = shots[c.id + ':' + c.shot] || shots[c.shot]; if (!s) throw new Error('no shot ' + c.shot);
    aim(s, ease(k), t); $('zzz').innerHTML = ''; act(t, c, k); aim(s, ease(k), t); draw(s[7] || 0); overlays(t); return `${c.id}-${c.shot}`;
  };
  window.seek(0); window.ready = true;
}
