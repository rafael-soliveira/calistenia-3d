import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const svg = readFileSync(fileURLToPath(new URL('../public/icons/icon.svg', import.meta.url)), 'utf8');

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb']
});
const page = await browser.newPage();

for (const size of [192, 512]) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(
    `<style>html,body{margin:0;padding:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    { waitUntil: 'load' }
  );
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/icons/icon-${size}.png`, import.meta.url)),
    omitBackground: true,
    clip: { x: 0, y: 0, width: size, height: size }
  });
  console.log('wrote', `public/icons/icon-${size}.png`);
}

await browser.close();
