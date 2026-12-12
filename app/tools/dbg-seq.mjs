import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto('http://localhost:4173/#/exercicio/pushup');
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
const r = await page.evaluate(() => {
  const v = window.__viewer; v.setPlaying(false);
  const T = v.camera.position.clone(); const res = [];
  for (const ph of [0, 0.2, 0.4, 0.64, 0.64, 0.2, 0.64]) {
    v.time = ph * v.clip.duration; v._tick();
    let worst = 9, wp;
    v.athlete.group.traverse((m) => { if (m.isSkinnedMesh && m.visible) { const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { m.getVertexPosition(i, T); T.applyMatrix4(m.matrixWorld); if (T.y < worst) { worst = T.y; wp = [T.x, T.z].map((a) => +a.toFixed(2)); } } } });
    res.push([ph, +worst.toFixed(3), wp]);
  }
  return res;
});
console.log(JSON.stringify(r));
await browser.close();
