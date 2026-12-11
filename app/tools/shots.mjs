import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ids = process.argv.slice(2);
const outDir = process.env.TEMP || '.';
const base = 'http://localhost:5173/#/exercicio/';

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE', m.type(), m.text());
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });

for (const id of ids) {
  await page.goto(base + id, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 2300));
  const info = await page.evaluate(() => ({
    canvases: document.querySelectorAll('canvas').length,
    hud: [...document.querySelectorAll('.hud-pill')].map((e) => e.textContent.trim()),
    width: document.documentElement.scrollWidth
  }));
  const file = `${outDir}\\shot-${id}.png`;
  await page.screenshot({ path: file });
  console.log(id, JSON.stringify(info));
}
await browser.close();
