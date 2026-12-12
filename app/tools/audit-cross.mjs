// Detects limbs that cross the body midline: lateral separation (in the pelvis/shoulder frame) of L vs R knee/foot/elbow/hand
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:4173';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto(`${base}/#/exercicio/pushup`);
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
const ids = process.argv.slice(3);
const all = await page.evaluate(() => window.__viewer.constructor.name && Object.keys(window.__clips || {}));
const list = ids.length ? ids : ['dips','pushup','chinup','bulgarian','decline-pushup','australian-row','leg-raise','pullup','pike-pushup','pistol','inverted-row','archer-pushup','glute-bridge','hollow-hold','scapular-pullup','arm-circles'];
for (const id of list) {
  await page.goto(`${base}/#/exercicio/${id}`);
  await new Promise((r) => setTimeout(r, 600));
  await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
  const r = await page.evaluate(() => {
    const v = window.__viewer; v.setPlaying(false);
    const bones = {}; v.athlete.group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    const V = v.camera.position.constructor;
    const P = (n) => bones[n].getWorldPosition(new V());
    const out = {};
    for (let i = 0; i < 25; i++) {
      v.time = (i / 25) * v.clip.duration; v._tick();
      const hipAxis = P('thigh_r').sub(P('thigh_l')); const hs = hipAxis.length(); hipAxis.normalize();
      const shAxis = P('upperarm_r').sub(P('upperarm_l')); const ss = shAxis.length(); shAxis.normalize();
      const chk = (name, a, b, axis, s) => { const sep = P(b).sub(P(a)).dot(axis) / s; if (!(name in out) || sep < out[name].sep) out[name] = { sep: +sep.toFixed(2), ph: +(i / 25).toFixed(2) }; };
      chk('knee', 'calf_l', 'calf_r', hipAxis, hs); chk('foot', 'foot_l', 'foot_r', hipAxis, hs);
      chk('elbow', 'lowerarm_l', 'lowerarm_r', shAxis, ss); chk('hand', 'hand_l', 'hand_r', shAxis, ss);
    }
    return out;
  });
  console.log(id.padEnd(16), JSON.stringify(r));
}
await browser.close();
