import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto('http://localhost:4173/#/exercicio/pushup');
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
for (const k of [-0.9]) {
  const r = await page.evaluate((k, process_ph) => {
    window.__toeK = k; const v = window.__viewer; v.setPlaying(false); v.time = Number(process_ph) * v.clip.duration; v._tick();
    const T = v.camera.position.clone(); let worst = 9; let wi;
    const bones = {}; v.athlete.group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    v.athlete.group.traverse((m) => { if (m.isSkinnedMesh && m.visible) { const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { m.getVertexPosition(i, T); T.applyMatrix4(m.matrixWorld); if (T.y < worst) { worst = T.y; wi = [T.x, T.y, T.z].map((a) => +a.toFixed(3)); } } } });
    const p = (n) => bones[n].getWorldPosition(T.clone()); const f = (n) => { const q = p(n); return [q.x, q.y, q.z].map((a) => +a.toFixed(3)); };
    return { k, worst: +worst.toFixed(3), wi, footL: f('foot_l'), ballL: f('ball_l'), leafL: f('ball_leaf_l'), footR: f('foot_r'), ballR: f('ball_r'), leafR: f('ball_leaf_r') };
  }, k, process.argv[2] || '0.68');
  console.log(JSON.stringify(r));
}
await browser.close();
