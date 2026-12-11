import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE', m.text());
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: 390, height: 844 });

await page.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 1500));

const sw = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return { supported: 'serviceWorker' in navigator, scope: reg?.scope || null, active: Boolean(reg?.active) };
});
console.log('service worker:', JSON.stringify(sw));

// let the SW cache the app shell
await new Promise((r) => setTimeout(r, 2500));
const cached = await page.evaluate(async () => {
  const keys = await caches.keys();
  const cache = await caches.open(keys[0]);
  const reqs = await cache.keys();
  return { keys, count: reqs.length, urls: reqs.map((r) => new URL(r.url).pathname).slice(0, 12) };
});
console.log('cache:', JSON.stringify(cached));

await page.setOfflineMode(true);
await page.reload({ waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1800));
const offline = await page.evaluate(() => ({
  title: document.querySelector('h1')?.textContent,
  hero: document.querySelector('.hero h2')?.textContent,
  canvases: document.querySelectorAll('canvas').length
}));
console.log('offline boot:', JSON.stringify(offline));

await page.screenshot({ path: `${process.env.TEMP}\\prod-offline.png` });
await page.setOfflineMode(false);

// exercise page from cache, offline
await page.goto('http://localhost:4173/#/exercicio/pistol', { waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1500));
console.log('offline exercise canvases:', await page.$$eval('canvas', (e) => e.length));
await page.screenshot({ path: `${process.env.TEMP}\\prod-offline-ex.png`, fullPage: false });

await browser.close();
