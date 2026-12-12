// usage: node tools/audit.mjs [base]  -> per exercise: lowest skinned-vertex height and worst phase (floor penetration check)
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:4173';
const ALL = ['dips','pushup','chinup','bulgarian','decline-pushup','australian-row','leg-raise','pullup','pike-pushup','pistol','inverted-row','archer-pushup','glute-bridge','hollow-hold','scapular-pullup','arm-circles'];
const IDS = process.argv.length > 3 ? process.argv.slice(3) : ALL;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto(`${base}/#/exercicio/pushup`);
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
for (const id of IDS) {
  await page.evaluate((id) => { location.hash = `#/exercicio/${id}`; }, id);
  await page.waitForFunction((id) => window.__viewer && window.__viewer.clip && window.__viewer.athlete && window.__viewer.clip.id !== undefined && location.hash.endsWith(id), { timeout: 30000 }, id);
  await new Promise((r) => setTimeout(r, 700));
  const r = await page.evaluate(() => {
    const v = window.__viewer; v.setPlaying(false);
    const meshes = []; v.athlete.group.traverse((o) => { if (o.isSkinnedMesh && o.visible) meshes.push(o); });
    const out = { clip: v.clip.id, worst: 9, at: 0, region: '' };
    const T = v.camera.position.clone();
    for (let k = 0; k < 25; k++) {
      const ph = k / 25; v.time = ph * v.clip.duration; v._tick();
      for (const m of meshes) {
        const n = m.geometry.attributes.position.count;
        for (let i = 0; i < n; i += 3) {
          m.getVertexPosition(i, T); T.applyMatrix4(m.matrixWorld);
          if (T.y < out.worst) {
            const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
            let bi = 0, bw = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > bw) { bw = sw.getComponent(i, j); bi = si.getComponent(i, j); }
            out.worst = T.y; out.at = ph; out.pos = [T.x, T.y, T.z].map((a) => +a.toFixed(2)); out.region = m.skeleton.bones[bi].name;
          }
        }
      }
    }
    out.worst = +out.worst.toFixed(3);
    return out;
  });
  console.log(id.padEnd(16), JSON.stringify(r));
}
await browser.close();
