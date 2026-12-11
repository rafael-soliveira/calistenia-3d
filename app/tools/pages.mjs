import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const routes = process.argv.slice(2);
const outDir = process.env.TEMP || '.';
const base = 'http://localhost:5173/#/';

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

for (const route of routes) {
  await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1600));
  const info = await page.evaluate(() => ({
    canvases: document.querySelectorAll('canvas').length,
    scrollWidth: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
    offenders: [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 2)
      .slice(0, 4)
      .map((el) => el.className || el.tagName)
  }));
  const name = route.replace(/[^a-z0-9-]/gi, '_') || 'home';
  await page.screenshot({ path: `${outDir}\\page-${name}.png`, fullPage: true });
  console.log(route, JSON.stringify(info));
}
await browser.close();
