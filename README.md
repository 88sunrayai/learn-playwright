# Stagecraft: learn Playwright by running it

An interactive guide to Playwright (TypeScript and Python), from `page.goto()` to CI-ready suites.
Every example runs for real on your machine against a bundled practice site.

## Start

```bash
npm start              # then open http://localhost:4173
npm run open           # same, and opens your browser
```

Requires Node 20+. For the Python examples, a `.venv` with `playwright` and `pytest-playwright`
(already created by the setup in this folder):

```bash
python -m venv .venv
.venv\Scripts\pip install playwright pytest-playwright     # macOS/Linux: .venv/bin/pip
npm install && npx playwright install chromium
```

## What is in the box

| Path | What it is |
| --- | --- |
| `public/` | The guide (single-page app): lessons, diagrams, search, progress tracking |
| `public/content/` | Lesson content, one file per level (`level1.js` ... `level5.js`) and reference pages (`pages.js`) |
| `public/demo/` | "Playhouse Box Office", the practice site the examples drive |
| `lib/runner.mjs` | Runs a snippet in an isolated folder (TS script, TS test, Python script, pytest) and streams output + screenshots + traces |
| `lib/demo-api.mjs` | The practice site's mock API (shows, login, orders, a flaky endpoint, uploads) |
| `harness/` | Hooks that add headed/slow-mo and an automatic final screenshot to library scripts |
| `scripts/verify.mjs` | Lints all lessons and runs every runnable snippet in both languages |

## Verify the content

```bash
npm start                      # in one terminal
npm run verify                 # in another: runs every runnable snippet (a few minutes)
npm run verify -- locators     # just one lesson
npm run verify:lint            # structure only, no browser
```

## Safety

The runner executes the code shown on the page, including anything you edit. It only listens on
`localhost`, rejects requests from other origins, and requires a custom header, so other websites
cannot trigger runs. Do not expose port 4173 to a network.
