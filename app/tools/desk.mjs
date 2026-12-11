import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: 1280, height: 900 });

await page.goto('http://localhost:5173/#/biblioteca', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 900));
await page.screenshot({ path: `${process.env.TEMP}\\desk-lib.png` });

await page.setViewport({ width: 430, height: 900 });
await page.goto('http://localhost:5173/#/exercicio/bulgarian', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 1300));
await page.$eval('[data-act="highlight"]', (el) => el.click());
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: `${process.env.TEMP}\\highlight.png` });
console.log('ok');
await browser.close();
