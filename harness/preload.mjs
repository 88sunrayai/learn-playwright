// Preloaded into every TypeScript "script" run. Lets the UI toggle headed / slow-mo
// without the lesson code having to know about it, and grabs a final screenshot.
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const pw = require('playwright');

const headed = process.env.PW_HEADED === '1';
const slowMo = Number(process.env.PW_SLOWMO || 0);
let shot = 0;

async function autoShot(browser) {
  try {
    if (fs.readdirSync(process.cwd()).some((f) => f.endsWith('.png'))) return;
    for (const ctx of browser.contexts()) {
      for (const page of ctx.pages()) {
        if (page.url() === 'about:blank') continue;
        await page.screenshot({ path: `stage-${++shot}.png` });
      }
    }
  } catch {}
}

for (const type of [pw.chromium, pw.firefox, pw.webkit]) {
  const launch = type.launch.bind(type);
  type.launch = async (options = {}) => {
    const opts = { ...options };
    if (headed) opts.headless = false;
    if (slowMo) opts.slowMo = slowMo;
    const browser = await launch(opts);
    const close = browser.close.bind(browser);
    browser.close = async (...args) => {
      await autoShot(browser);
      return close(...args);
    };
    return browser;
  };
}
