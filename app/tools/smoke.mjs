// Loads every app route and reports page errors + visible exercise names
import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:4173';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
for (const r of ['', 'programa', 'treino/A', 'treino/B', 'biblioteca', 'exercicio/pushup', 'exercicio/dips', 'progresso', 'ajustes']) {
  await page.goto(`${base}/#/${r}`);
  await new Promise((x) => setTimeout(x, 900));
  const txt = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400));
  console.log(r.padEnd(14), txt.slice(0, 220));
  const bad = await page.evaluate(() => /barra fixa|paralela|dips|pull-up|remada|Puxar/i.test(document.body.innerText));
  if (bad) console.log('   !! menciona barra/paralela/dips/remada/Puxar');
}
console.log('errors:', JSON.stringify(errs));
await browser.close();
