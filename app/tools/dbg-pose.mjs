// usage: node tools/dbg-pose.mjs <exerciseId> <phase>  -> prints driver vs athlete key joint positions
import puppeteer from 'puppeteer-core';
const [id, ph = '0'] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.goto(`http://localhost:4173/#/exercicio/${id}`);
await page.waitForFunction(() => window.__viewer && window.__viewer.athlete, { timeout: 30000 });
const r = await page.evaluate((ph) => {
  const v = window.__viewer; v.setPlaying(false); v.time = Number(ph) * v.clip.duration; v._tick();
  const V = v.camera.position.constructor;
  const r3 = (p) => [p.x, p.y, p.z].map((n) => +n.toFixed(3));
  const dj = (n) => r3(v.mannequin.joints[n].getWorldPosition(new V()));
  const bones = {}; v.athlete.group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const ab = (n) => r3(bones[n].getWorldPosition(new V()));
  return {
    ik: v.mannequin.ik,
    driver: { hips: dj('hips'), chest: dj('chest'), armL: dj('armL'), wristL: dj('wristL'), legL: dj('legL'), ankleL: dj('ankleL'), legR: dj('legR'), kneeR: dj('kneeR'), ankleR: dj('ankleR'), head: dj('head') },
    athlete: { hips: ab('pelvis'), spine3: ab('spine_03'), armL: ab('upperarm_l'), elbowL: ab('lowerarm_l'), armR: ab('upperarm_r'), elbowR: ab('lowerarm_r'), handR: ab('hand_r'), handL: ab('hand_l'), thighL: ab('thigh_l'), kneeL: ab('calf_l'), footL: ab('foot_l'), thighR: ab('thigh_r'), kneeR: ab('calf_r'), footR: ab('foot_r'), head: ab('Head') }
  };
}, ph);
console.log(JSON.stringify(r));
await browser.close();
