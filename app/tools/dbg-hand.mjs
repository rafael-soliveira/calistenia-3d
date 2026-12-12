// usage: node tools/dbg-hand.mjs <id> <phase>  -> world position of left hand bones
import puppeteer from 'puppeteer-core';
const [id, ph = '0'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto(`http://localhost:4173/#/exercicio/${id}`);
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
const r = await page.evaluate((ph) => {
  const v = window.__viewer; v.setPlaying(false); v.time = Number(ph) * v.clip.duration; v._tick();
  const bones = {}; v.athlete.group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const V = v.camera.position.constructor; const out = {};
  for (const n of Object.keys(bones)) if (/_l$/.test(n) && /(hand|lowerarm|index_0|middle_0|thumb_0|pinky_0|ball)/.test(n)) { const p = bones[n].getWorldPosition(new V()); out[n] = [p.x, p.y, p.z].map((a) => +a.toFixed(3)); }
  return out;
}, ph);
console.log(JSON.stringify(r));
await browser.close();
