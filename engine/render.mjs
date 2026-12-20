#!/usr/bin/env node
// Render a story JSON into a vertical MP4.
//   node engine/render.mjs story.json [--out out/] [--preview] [--only 3,4] [--force] [--no-audio]
// Scenes are rendered to out/segments/NNN.mp4 one by one, so a long video can be
// stopped and resumed: finished segments are skipped unless --force is given.
import { createRequire } from 'module';
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const storyPath = args.find((a, i) => !a.startsWith('--') && !(i > 0 && ['--out', '--only'].includes(args[i - 1])));
if (!storyPath) { console.error('usage: node engine/render.mjs story.json [--out dir] [--preview] [--only 1,2] [--force] [--no-audio]'); process.exit(1); }

const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
const outDir = path.resolve(opt('out', path.join(path.dirname(storyPath), 'out')));
const segDir = path.join(outDir, flag('preview') ? 'segments-preview' : 'segments');
fs.mkdirSync(segDir, { recursive: true });

const preview = flag('preview');
const fps = preview ? 15 : (story.fps || 30);
const W = preview ? 360 : (story.width || 720), H = preview ? 640 : (story.height || 1280);
const finalW = story.output?.width || 1080, finalH = story.output?.height || 1920;
const only = opt('only') ? opt('only').split(',').map(Number) : null;

function which(bin) { return spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin]).status === 0; }
if (!which('ffmpeg')) { console.error('ffmpeg not found. Install it first (see README).'); process.exit(1); }

let chromium;
try { ({ chromium } = require('playwright')); }
catch { console.error('playwright not found. Run: npm i playwright && npx playwright install chromium'); process.exit(1); }

// ---- optional voice-over (off by default: the reference style has no narrator)
const voDir = path.join(outDir, 'vo'); fs.mkdirSync(voDir, { recursive: true });
function probeDur(f) { const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]); return parseFloat(String(r.stdout)) || 0; }
if (story.voice?.enabled) {
  const voice = story.voice.name || 'id-ID-ArdiNeural';
  story.scenes.forEach((s, i) => {
    if (!s.narration) return;
    const f = path.join(voDir, String(i).padStart(3, '0') + '.mp3');
    if (!fs.existsSync(f)) {
      const r = spawnSync('edge-tts', ['--voice', voice, '--rate', story.voice.rate || '-5%', '--text', s.narration, '--write-media', f], { stdio: 'inherit' });
      if (r.status !== 0) { console.error('edge-tts failed (pip install edge-tts). Voice-over skipped for scene', i); return; }
    }
    const d = probeDur(f); s._vo = f; if (d + 0.6 > s.duration) s.duration = +(d + 0.6).toFixed(2);
  });
}

const total = story.scenes.reduce((a, s) => a + s.duration, 0);
console.log(`story: ${story.scenes.length} scenes, ${total.toFixed(1)} s, ${W}x${H} @ ${fps} fps${preview ? ' (preview)' : ''}`);

// ---- serve engine files to the page from memory (no web server needed)
const THREE_DIR = path.join(path.dirname(require.resolve('three', { paths: [ROOT] })), '..', 'build');
const files = {
  '/index.html': path.join(HERE, 'index.html'), '/overlay.css': path.join(HERE, 'overlay.css'), '/scene.js': path.join(HERE, 'scene.js'),
  '/three.module.js': path.join(THREE_DIR, 'three.module.js'),
  '/three.core.js': path.join(THREE_DIR, 'three.core.js'),
};
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e.message));
await page.route('http://anim.local/**', (route) => {
  const p = new URL(route.request().url()).pathname; const f = files[p];
  if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
  route.fulfill({ status: 200, contentType: mime[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
});
await page.goto('http://anim.local/index.html');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
await page.evaluate((s) => window.setup(s), { ...story, width: W, height: H });

const segs = [];
const t0 = Date.now();
for (let i = 0; i < story.scenes.length; i++) {
  const seg = path.join(segDir, String(i).padStart(3, '0') + '.mp4'); segs.push(seg);
  if (only && !only.includes(i)) continue;
  if (fs.existsSync(seg) && !flag('force')) { console.log(`scene ${i}: exists, skipped`); continue; }
  const s = story.scenes[i]; const n = Math.max(1, Math.round(s.duration * fps));
  const tmp = seg + '.part.mp4';
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', preview ? 'ultrafast' : 'medium',
    '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < n; f++) {
    await page.evaluate(([i, t]) => window.renderFrame(i, t), [i, f / fps]);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % fps === 0) process.stdout.write(`\rscene ${i + 1}/${story.scenes.length}  frame ${f}/${n}   `);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  fs.renameSync(tmp, seg);
  console.log(`\rscene ${i + 1}/${story.scenes.length} done (${n} frames)            `);
}
await browser.close();
if (only) { console.log('partial render done (--only)'); process.exit(0); }

// ---- concat video
const list = path.join(outDir, 'concat.txt');
fs.writeFileSync(list, segs.map(s => `file '${s.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
const silent = path.join(outDir, preview ? 'video-preview-silent.mp4' : 'video-silent.mp4');
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent], { stdio: 'inherit' });

// ---- audio: music bed + ambience + sfx (+ optional voice-over)
const finalName = story.output?.name || path.basename(storyPath, '.json');
const final = path.join(outDir, finalName + (preview ? '-preview' : '') + '.mp4');
if (flag('no-audio')) { fs.copyFileSync(silent, final); }
else {
  const mix = path.join(outDir, 'mix.wav');
  const timeline = path.join(outDir, 'timeline.json');
  fs.writeFileSync(timeline, JSON.stringify({ ...story, scenes: story.scenes.map(s => ({ ...s })) }));
  const py = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(HERE, 'audio.py'), timeline, mix], { stdio: 'inherit' });
  if (py.status !== 0) { console.error('audio step failed, writing silent video'); fs.copyFileSync(silent, final); }
  else {
    const vf = preview ? [] : ['-vf', `scale=${finalW}:${finalH}:flags=lanczos`];
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', mix, ...vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], { stdio: 'inherit' });
  }
}
console.log(`\nDONE ${final}  (${probeDur(final).toFixed(2)} s, render time ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
