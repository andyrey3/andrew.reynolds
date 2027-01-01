// Add --frames 800-910 to redo only those frames (writes patch_N.mp4; patch.sh puts them into frames.mp4).
// Render an episode frame by frame in headless Chromium. Pick the episode with EP=<folder in episodes/>.
//   node render.mjs --stills auto             -> build/stills/*.jpg, one per camera cut (or --stills 0,90,180)
//   node render.mjs --part 0/4                -> build/part_0.mp4, a quarter of the frames (npm run render does all four at once)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), EP = process.env.EP || '01-kitchen-floor', OUT = path.join(root, 'episodes', EP, 'build');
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
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?ep=${EP}`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const stage = await page.$('#stage');
fs.mkdirSync(path.join(OUT, 'stills'), { recursive: true });

const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const [part, parts] = (arg('--part') || '0/1').split('/').map(Number);           // --part 0/4: this process does one of four shares
const t0 = Date.now();
if (arg('--stills')) {
  const list = (arg('--stills') === 'auto' ? await page.evaluate(() => window.STILLS) : arg('--stills').split(',').map(Number)).map((f, n) => [f, n]).filter(([, n]) => n % parts === part);
  for (const [f, n] of list) {
    const id = await page.evaluate(f => window.seek(f), f);
    await stage.screenshot({ path: path.join(OUT, `stills/${String(n).padStart(3, '0')}_${id}_${f}.jpg`), type: 'jpeg', quality: 88 });
  }
  console.log(`${list.length} stills in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} else {
  const frames = await page.evaluate(() => window.FRAMES), span = arg('--frames')?.split('-').map(Number), from = span ? span[0] : 0, len = span ? span[1] - span[0] : frames, a = from + Math.floor(len * part / parts), b = from + Math.floor(len * (part + 1) / parts), name = span ? 'patch' : 'part';
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-threads', '1',
    '-pix_fmt', 'yuv420p', '-r', '30', path.join(OUT, `${name}_${part}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    await page.evaluate(f => window.seek(f), f);
    const buf = await stage.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 150 === 0) console.log(`part ${part}: ${f - a}/${b - a}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(`part ${part}: ${b - a} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close(); server.close();
