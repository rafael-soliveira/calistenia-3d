// usage: node tools/sheet.mjs <exerciseId> <out.png> [camera=side] [phases=0,0.25,0.5,0.75] [error=0] [base=http://localhost:4173]
// Renders several phases of one exercise side by side for posture review.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const [id, out, cam = 'side', ph = '0,0.25,0.5,0.75', err = '0', base = 'http://localhost:4173'] = process.argv.slice(2);
const phases = ph.split(',').map(Number);
const SIZE = 420;

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
await page.setViewport({ width: SIZE + 32, height: 900, deviceScaleFactor: 1 });
if (process.env.FOCUS) await page.evaluateOnNewDocument((f) => { window.__focus = f.split(',').map(Number); }, process.env.FOCUS);
await page.goto(`${base}/#/exercicio/${id}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
await page.addStyleTag({ content: '.hud,.viewer-hint,.viewer-badge{display:none!important}' });
await page.evaluate((cam, err) => {
  const v = window.__viewer;
  v.setPlaying(false);
  v.setCamera(cam);
  if (err === '1') v.setError(true);
  const f = window.__focus;
  if (f) {
    const [x, y, z, d, az = 0, el = 12] = f;
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
    v.controls.target.set(x, y, z);
    v.camera.position.set(x + Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d);
    v.controls.update();
  }
}, cam, err);
const el = await page.$('.viewer-canvas');
const shots = [];
for (const p of phases) {
  await page.evaluate((p) => { const v = window.__viewer; v.time = p * v.clip.duration; }, p);
  await new Promise((r) => setTimeout(r, 450));
  shots.push((await el.screenshot({ encoding: 'base64' })));
}
await browser.close();
writeFileSync(out + '.json', JSON.stringify({ phases, shots }));
console.log('ok', id, cam, phases.join(','));
