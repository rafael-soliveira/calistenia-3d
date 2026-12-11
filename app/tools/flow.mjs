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
await page.setViewport({ width: 430, height: 900 });

const log = (...a) => console.log(...a);
const click = (sel) => page.$eval(sel, (el) => el.click());
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto('http://localhost:5173/#/treino/A', { waitUntil: 'networkidle2' });
await wait(1200);

await click('.set-btn[data-set="1"]');
await wait(400);
log('rest:', await page.$eval('.rest-bar', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => 'none'));
log('resting class:', await page.evaluate(() => document.body.classList.contains('resting')));

await click('.set-btn[data-set="2"]');
await wait(300);
log('progress bar:', await page.$eval('#wk-bar', (e) => e.style.width));

await click('#next-btn');
await wait(900);
log('name:', await page.$eval('#ex-name', (e) => e.textContent));
log('canvases:', await page.$$eval('canvas', (els) => els.length));

let guard = 0;
while (guard++ < 10) {
  const label = await page.$eval('#next-btn', (e) => e.textContent.trim());
  if (label.includes('Finalizar')) break;
  await click('#next-btn');
  await wait(400);
}
log('last button:', await page.$eval('#next-btn', (e) => e.textContent.trim()));

await click('#finish-now');
await wait(400);
log('modal:', await page.$eval('.modal', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => 'none'));
await click('[data-ok]');
await wait(900);
log('hash:', await page.evaluate(() => location.hash));
log('logs:', await page.evaluate(() => JSON.parse(localStorage.getItem('calistenia3d.v1')).logs.length));
log('resting class after finish:', await page.evaluate(() => document.body.classList.contains('resting')));

await page.reload({ waitUntil: 'networkidle2' });
await wait(700);
log('streak:', await page.$eval('#streak', (e) => e.textContent.trim()));

await page.goto('http://localhost:5173/#/exercicio/pullup', { waitUntil: 'networkidle2' });
await wait(1000);
log('title:', await page.$eval('h2', (e) => e.textContent));
await click('[data-act="error"]');
await wait(700);
log('error button:', await page.$eval('[data-act="error"]', (e) => e.className));
await click('[data-act="highlight"]');
await wait(300);
log('highlight button:', await page.$eval('[data-act="highlight"]', (e) => e.className));

// mobile 390 + desktop widths
for (const w of [390, 360]) {
  await page.setViewport({ width: w, height: 844 });
  await page.goto('http://localhost:5173/#/biblioteca', { waitUntil: 'networkidle2' });
  await wait(600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  log(`width ${w} overflow:`, overflow);
}

await browser.close();
