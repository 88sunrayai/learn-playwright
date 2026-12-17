import { chromium } from 'playwright';
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
for (const h of process.argv.slice(2)) {
  await page.goto('http://localhost:4173/' + h);
  await page.waitForSelector('main h1');
  const found = await page.evaluate(() => {
    const scrolls = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };
    return [...document.querySelectorAll('main *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !scrolls(el)).slice(0, 6).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.textContent || '').trim().slice(0, 40)}" w=${Math.round(el.getBoundingClientRect().width)}`);
  });
  console.log(h, found);
}
await b.close();
