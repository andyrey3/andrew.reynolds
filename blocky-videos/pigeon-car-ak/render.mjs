// Render the clip frame by frame in headless Chromium and pipe the frames into ffmpeg.
//   node render.mjs                    -> build/frames.mp4 (silent, 720x1280, 30 fps)
//   node render.mjs --stills 0,90,180  -> build/still_<frame>.jpg for checking
//   node render.mjs --stills auto      -> the middle of each shot, plus the end of the head-fake pause
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e.message));
page.on('console', m => m.type() === 'error' && console.error('console:', m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const stage = await page.$('#stage');
fs.mkdirSync(path.join(root, 'build'), { recursive: true });

const si = process.argv.indexOf('--stills');
if (si > 0) {
  let list = process.argv[si + 1].split(',').map(Number);
  if (process.argv[si + 1] === 'auto') {
    const T = JSON.parse(fs.readFileSync(path.join(root, 'build/timings.json'), 'utf8')), L = T.lines;
    const cut = [0, ...L.slice(1).map(l => l.start - 0.1), T.total];
    list = cut.slice(0, -1).map((c, i) => Math.round((c + cut[i + 1]) / 2 * 30));
    const k = L.findIndex(l => l.beat === 'fake-snap');
    if (k > 0) list.splice(k, 0, Math.round((cut[k] - 0.12) * 30));
  }
  console.log('stills: ' + list.join(','));
  for (const f of list) {
    await page.evaluate(f => window.seek(f), f);
    await stage.screenshot({ path: path.join(root, `build/still_${f}.jpg`), type: 'jpeg', quality: 90 });
  }
} else {
  const frames = await page.evaluate(() => window.FRAMES);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', path.join(root, 'build/frames.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate(f => window.seek(f), f);
    const buf = await stage.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 30 === 0) console.log(`frame ${f}/${frames}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(`rendered ${frames} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
await browser.close(); server.close();
