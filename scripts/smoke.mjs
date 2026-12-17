import { executeRun } from '../lib/runner.mjs';

const cases = [
  ['ts', `import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
console.log('title:', await page.title());
await browser.close();`],
  ['ts', `import { test, expect } from '@playwright/test';
test('shows load', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'Upcoming shows' })).toBeVisible();
});`],
  ['py', `from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    print("title:", page.title())
    browser.close()`],
  ['py', `from playwright.sync_api import Page, expect

def test_shows_load(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="Upcoming shows")).to_be_visible()`],
];

for (const [lang, code] of cases) {
  const out = [];
  const end = await executeRun({ lang, code, port: 4173, emit: (e) => { if (e.t === 'out' || e.t === 'err') out.push(e.s); if (e.t === 'file') out.push(`[file ${e.kind}] ${e.name}`); } });
  console.log(`--- ${lang} exit=${end.code} ${end.ms}ms\n${out.join('').trim()}\n`);
}
