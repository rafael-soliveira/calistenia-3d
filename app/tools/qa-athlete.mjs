// usage: node tools/qa-athlete.mjs <exerciseId> <out.png> [camera=diag|front|side] [phase=0..1] [w=900] [h=900] [errorOn=0] [highlight=0] [base=http://localhost:4173]
import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const [id, out, cam = 'diag', phase = '0', w = '900', h = '900', err = '0', hl = '0', base = 'http://localhost:4173'] = process.argv.slice(2);

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('console', (m) => ['error', 'warn', 'warning'].includes(m.type()) && console.log('CONSOLE', m.type(), m.text()));
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: Number(w), height: Number(h), deviceScaleFactor: 1 });
if (process.env.FOCUS) await page.evaluateOnNewDocument((f) => { window.__focus = f.split(',').map(Number); }, process.env.FOCUS);
await page.goto(`${base}/${process.env.QS || ''}#/exercicio/${id}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 20000 }).catch(() => console.log('athlete not loaded'));
await page.evaluate(
  (cam, phase, err, hl) => {
    const v = window.__viewer;
    v.setCamera(cam);
    v.setPlaying(false);
    v.time = Number(phase) * v.clip.duration;
    if (err === '1') v.setError(true);
    if (hl !== '0') v.setHighlight(hl === '1' ? ['chest', 'arms', 'shoulders', 'core', 'legs'] : hl.split(','));
    const focus = window.__focus;
    if (focus) {
      const [x, y, z, d] = focus;
      v.controls.target.set(x, y, z);
      v.camera.position.set(x + d * 0.6, y + d * 0.3, z + d * 0.75);
      v.controls.update();
    }
  },
  cam, phase, err, hl
);
await new Promise((r) => setTimeout(r, 600));
const el = await page.$('.viewer-canvas');
await el.screenshot({ path: out });
await browser.close();
console.log('saved', out);
