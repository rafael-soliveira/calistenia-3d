// Sanity check: every exercise loads the athlete, poses are finite, no page errors.
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:4173';
const ids = ['dips','pushup','chinup','bulgarian','decline-pushup','australian-row','leg-raise','pullup','pike-pushup','pistol','inverted-row','archer-pushup','glute-bridge','hollow-hold','scapular-pullup','arm-circles'];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let bad = 0;
for (const id of ids) {
  await page.goto(`${base}/#/exercicio/${id}`, { waitUntil: 'domcontentloaded' });
  const ok = await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 20000 }).then(() => true).catch(() => false);
  const res = ok ? await page.evaluate(() => {
    const v = window.__viewer; v.setPlaying(false);
    let worst = 0, finite = true, minY = 9;
    const hand = (n) => v.mannequin.joints[n].getWorldPosition(new v.camera.position.constructor());
    for (let k = 0; k < 8; k++) {
      v.time = (k / 8) * v.clip.duration;
      v._tick();
      v.athlete.group.traverse((o) => {
        if (!o.isBone) return;
        const p = o.getWorldPosition(new v.camera.position.constructor());
        if (![p.x, p.y, p.z].every(Number.isFinite)) finite = false;
        if (o.name.includes('Foot') || o.name.includes('Toe')) minY = Math.min(minY, p.y);
      });
    }
    return { finite, minY: +minY.toFixed(3) };
  }) : null;
  const flag = !res || !res.finite || res.minY < -0.05;
  if (flag) bad++;
  console.log(id.padEnd(16), ok ? JSON.stringify(res) : 'ATHLETE NOT LOADED', flag ? '<-- CHECK' : 'ok');
}
console.log('page errors:', [...new Set(errors.filter((e) => !/GL Driver|GPU stall/.test(e)))]);
await browser.close();
process.exit(bad ? 1 : 0);
