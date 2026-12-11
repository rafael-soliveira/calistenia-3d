import puppeteer from 'puppeteer-core';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.setViewport({ width: 430, height: 900 });

const ids = process.argv.slice(2);
for (const id of ids) {
  await page.goto(`http://localhost:5173/#/exercicio/${id}`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1200));
  const has = await page.$('[data-act="error"]:not([disabled])');
  if (has) {
    await page.$eval('[data-act="error"]', (el) => el.click());
    await new Promise((r) => setTimeout(r, 900));
  }
  await page.screenshot({ path: `${process.env.TEMP}\\err-${id}.png` });
  console.log(id, has ? 'ghost on' : 'no error clip');
}
await browser.close();
