import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.argv[2] || 'http://localhost:4173/#/';
const out = process.argv[3] || 'shot.png';
const width = Number(process.argv[4] || 430);
const height = Number(process.argv[5] || 900);

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text());
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width, height, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
await new Promise((r) => setTimeout(r, 2200));

const metrics = await page.evaluate(() => {
  const offenders = [...document.querySelectorAll('body *')]
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 40), right: Math.round(r.right), width: Math.round(r.width) };
    })
    .filter((o) => o.right > innerWidth + 2)
    .slice(0, 8);
  return {
    innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyWidth: Math.round(document.body.getBoundingClientRect().width),
    appWidth: Math.round(document.getElementById('app')?.getBoundingClientRect().width || 0),
    offenders,
    canvases: document.querySelectorAll('canvas').length
  };
});
console.log(JSON.stringify(metrics, null, 2));
await page.screenshot({ path: out, fullPage: false });
await browser.close();
console.log('saved', out);
