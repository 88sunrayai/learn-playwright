// Usage: node scripts/overflow.mjs "#/lesson/locators" ...  — reports pages that scroll sideways at phone width.
import { chromium } from 'playwright';
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const hashes = process.argv.slice(2);
let bad = 0;
for (const h of hashes) {
  await page.goto('http://localhost:4173/' + h);
  await page.waitForSelector('main h1');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) bad++;
  console.log(over > 0 ? `OVERFLOW +${over}px` : 'ok', h);
}
await b.close();
process.exit(bad ? 1 : 0);
