import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const [route, width, height, name] = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: Number(width), height: Number(height) });
await page.goto('http://localhost:5173/#/' + route, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 1600));
await page.screenshot({ path: `${process.env.TEMP}\\${name}.png`, fullPage: true });
console.log('saved', name);
await browser.close();
