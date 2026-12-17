// Usage: node scripts/shot.mjs <outDir> [hash ...]   — screenshots the app (light+dark) and exercises a live run.
import { chromium } from 'playwright';
import fs from 'node:fs';

const out = process.argv[2] || '.shots';
const hashes = process.argv.slice(3);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  for (const h of hashes.length ? hashes : ['#/', '#/lesson/first-script']) {
    await page.goto(`http://localhost:4173/${h}`);
    await page.waitForSelector('main h1');
    await page.waitForTimeout(400);
    const name = `${scheme}-${h.replace(/[#/]+/g, '_') || 'home'}`;
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: !!process.env.FULL });
    if (scheme === 'light' && h.includes('first-script')) {
      await page.getByRole('button', { name: /Run on stage/ }).first().click();
      await page.getByText(/Passed|Failed/).first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(500);
      await page.locator('.code').first().screenshot({ path: `${out}/light-run.png` });
    }
  }
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no console errors');
