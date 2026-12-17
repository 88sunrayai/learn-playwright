// Level 5 — Expert practice.
(() => {
  const SC = window.Stagecraft; const D = window.D;
  const yes = (t = 'Yes') => `<span class="yes">${t}</span>`;
  const no = (t = 'No') => `<span class="no">${t}</span>`;
  const part = (t) => `<span class="part">${t}</span>`;

  /* ------------------------------------------------------------------ visual-aria-a11y */
  SC.lesson({
    id: 'visual-aria-a11y', level: 'expert', order: 1, minutes: 14,
    title: 'Visual, ARIA and accessibility checks',
    summary: 'Three ways to assert how a page looks and how it is built: pixel comparisons, ARIA snapshots and an automated axe scan. Learn what each one catches, what it misses, and how to keep it from flaking.',
    goals: ['Pick the right check: pixels, structure or rules', 'Create, mask and update a screenshot baseline safely', 'Scan a page with axe and read the results'],
    blocks: [
      { type: 'p', html: 'Functional tests ask whether something <em>happened</em>: the order was placed, the error appeared. Three other questions need different tools. Does the page <b>look</b> right? Is it <b>built</b> right, in the way a screen reader sees it? Does it break any <b>rules</b> that a machine can check? Each question taps a different layer of the same page.' },
      { type: 'diagram', caption: 'The same page seen three ways. Pick the layer that matches the bug you are afraid of.',
        html: D.layers([
          { label: 'Rendered pixels', items: [{ t: 'Visual comparison', s: 'toHaveScreenshot: what the user literally sees', tone: 'lime' }] },
          { label: 'Accessibility tree', items: [{ t: 'ARIA snapshot', s: 'toMatchAriaSnapshot: roles, names and states', tone: 'pine' }, { t: 'axe scan', s: 'a rule engine: labels, contrast, alt text', tone: 'info' }] },
          { label: 'DOM and CSS', items: [{ t: 'Locators and assertions', s: 'what your functional tests already use' }] },
        ]) },
      { type: 'table', head: ['', 'Visual comparison', 'ARIA snapshot', 'axe scan'],
        rows: [
          ['<b>Compares</b>', 'Pixels against a stored image', 'The accessibility tree against a YAML template', 'The page against a rule set'],
          ['<b>Catches</b>', 'Broken layout, missing CSS, overlapping text, wrong icon', 'Wrong role or name, missing label, changed structure', 'Low contrast, missing alt text, unlabeled fields, bad ARIA'],
          ['<b>Misses</b>', 'Anything invisible: a button with no accessible name', 'Visual problems; the page can look broken and still pass', 'Whether labels and alt text are <em>meaningful</em>; keyboard flows'],
          ['<b>Flake risk</b>', 'High: fonts, OS, GPU and animations all change pixels', 'Low', 'Low'],
          ['<b>TypeScript</b>', yes('Built in'), yes('Built in'), yes('@axe-core/playwright')],
          ['<b>Python</b>', no('Not built in'), yes('Built in'), part('Inject axe-core yourself, or use a wrapper')],
        ] },

      { type: 'h', text: 'Visual comparisons' },
      { type: 'p', html: '<code>await expect(page).toHaveScreenshot()</code> takes a screenshot and compares it with a baseline image stored next to your test. The first run has no baseline, so the matcher writes one. Every later run compares against it. Before comparing, Playwright keeps taking screenshots until two in a row are identical, and it freezes CSS animations, which removes the two biggest sources of noise.' },
      { type: 'diagram', caption: 'In the default update mode the first run fails on purpose, so nobody ships a baseline that no human looked at. Set updateSnapshots to "missing" to write new baselines and pass in the same run.',
        html: D.timeline([
          { t: 'Wait for a stable image', s: 'Screenshots repeat until two consecutive ones match, with CSS animations disabled.' },
          { t: 'Look for the baseline', s: 'A file named like shows-chromium-linux.png next to the test, keyed by project and platform.' },
          { t: 'Missing?', s: 'The actual image is written as the new baseline. Default mode then fails the test; "missing" mode passes it.', tone: 'lime' },
          { t: 'Compare', s: 'Per-pixel color tolerance (threshold, default 0.2), then optional limits: maxDiffPixels and maxDiffPixelRatio.' },
          { t: 'Different?', s: 'The test fails and saves expected, actual and diff images. They appear in the HTML report and the trace.', tone: 'fail', mark: '!' },
        ]) },
      { type: 'p', html: 'The example below plays the whole story in one run. It uses a custom config with <code>updateSnapshots: \'missing\'</code> and four tests that run in order. Test 1 writes the baseline, test 2 matches it, test 3 changes only a <b>masked</b> region, and test 4 changes the heading and fails. The Stage shows the baseline, the actual image and the diff.' },
      { type: 'code', run: true, expectFail: true, title: 'visual', file: { ts: 'shows.spec.ts' },
        missing: { py: 'Playwright for Python has no toHaveScreenshot. See the next example for a hand-rolled comparison.' },
        ts: `import { test, expect, type Page } from '@playwright/test';

// Run in order: test 1 creates the baseline that tests 2 to 4 compare against.
test.describe.configure({ mode: 'serial' });

async function openShows(page: Page) {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'The Quiet Harbor' })).toBeVisible();
}

// The cart badge changes whenever someone adds a show, so cover it in every shot.
const look = (page: Page) =>
  expect(page).toHaveScreenshot('shows.png', { mask: [page.getByTestId('cart-count')] });

test('1. writes the baseline', async ({ page }) => {
  await openShows(page);
  await look(page);
});

test('2. matches while nothing changes', async ({ page }) => {
  await openShows(page);
  await look(page);
});

test('3. ignores the masked cart badge', async ({ page }) => {
  await openShows(page);
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await look(page);
});

test('4. catches a real change', async ({ page }) => {
  await openShows(page);
  await page.getByRole('heading', { name: 'Upcoming shows' }).evaluate((h) => (h.textContent = 'Now playing'));
  await look(page);
});`,
        extra: { ts: { 'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  reporter: [['list']],
  // Write baselines that do not exist yet (and pass); compare against the ones that do.
  updateSnapshots: 'missing',
  use: { baseURL: 'http://localhost:4173' },
});` } },
        note: { ts: 'Test 4 is <b>supposed</b> to fail: that is a visual regression being caught. Baselines are committed to git, and a changed baseline shows up in code review as an image diff.' } },
      { type: 'h', text: 'Making screenshots stable', level: 3 },
      { type: 'table', head: ['Option', 'What it does'],
        rows: [
          ['<code>mask: [locator, ...]</code>', 'Paints a solid box over volatile regions (clocks, avatars, counters) before comparing. Use it in the baseline <em>and</em> in every comparison.'],
          ['<code>maxDiffPixels</code>, <code>maxDiffPixelRatio</code>', 'How many pixels, or what fraction, may differ before the test fails. Prefer a small number to turning the check off.'],
          ['<code>threshold</code>', 'How different a single pixel must look to count (0 strict, 1 lax; default 0.2).'],
          ['<code>animations: \'disabled\'</code>', 'The default for <code>toHaveScreenshot</code>: finishes or freezes CSS animations and transitions.'],
          ['<code>fullPage: true</code>', 'Capture the whole scrollable page. Long pages multiply the chance of a stray pixel.'],
          ['<code>stylePath</code>', 'A stylesheet applied only while capturing, for hiding things such as embedded iframes.'],
        ] },
      { type: 'cmd', ts: 'npx playwright test --update-snapshots', py: '# No built-in baselines in Python: delete the stored image, or use the flag your visual plugin provides.' },
      { type: 'callout', tone: 'warn', title: 'Baselines belong to an environment', html: ['Fonts, anti-aliasing and GPU settings differ between macOS, Windows and Linux, so a baseline made on your laptop will not match CI. Generate and update baselines in the same environment that runs them, typically the Docker image from the <a href="#/lesson/ci-reporting">CI lesson</a>. The file name already carries the platform, so one repository can hold a set per OS.'] },
      { type: 'callout', tone: 'tip', title: 'Update modes', html: ['<code>--update-snapshots</code> accepts <code>all</code> (rewrite everything), <code>changed</code> (rewrite only baselines that differ), <code>missing</code> (write only new ones; a run that creates snapshots passes) and <code>none</code>. Since 1.64 the unnamed default writes missing baselines and fails the test.'] },

      { type: 'h', text: 'Visual testing in Python' },
      { type: 'callout', tone: 'py', title: 'No built-in matcher', html: ['<code>expect(page).to_have_screenshot()</code> does not exist in Playwright for Python, and there is no snapshot guide in the Python docs. <code>page.screenshot()</code> does support the options that make shots stable (<code>mask</code>, <code>animations="disabled"</code>, <code>full_page</code>, <code>clip</code>), so the building blocks are there. Your choices: compare bytes yourself, compare images with a library such as Pillow, or use a community pytest plugin (search PyPI for <code>pytest-playwright-visual</code>).'] },
      { type: 'p', html: 'The simplest honest version compares file bytes, which is only exact when nothing changes. That is enough for a smoke check and it shows the same three outcomes as the TypeScript run: same page, masked change, real change.' },
      { type: 'code', run: true, title: 'visual', file: { py: 'visual.py' },
        missing: { ts: 'In TypeScript use toHaveScreenshot, shown above.' },
        py: `import hashlib
from playwright.sync_api import sync_playwright

def shot(page, mask):
    # animations="disabled" and mask work the same way as in toHaveScreenshot.
    return page.screenshot(animations="disabled", mask=mask)

def short(png):
    return hashlib.sha256(png).hexdigest()[:12]

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("heading", name="The Quiet Harbor").wait_for()
    mask = [page.get_by_test_id("cart-count")]

    baseline = shot(page, mask)
    print("baseline             ", short(baseline))

    page.get_by_role("button", name="Add to cart").first.click()
    again = shot(page, mask)
    print("masked change        ", short(again), "same:", again == baseline)

    page.get_by_role("heading", name="Upcoming shows").evaluate("h => h.textContent = 'Now playing'")
    changed = shot(page, mask)
    print("real change          ", short(changed), "same:", changed == baseline)
    browser.close()` },

      { type: 'h', text: 'ARIA snapshots' },
      { type: 'p', html: 'Pixels tell you what a page looks like. The <b>accessibility tree</b> tells you what it <em>means</em>: which parts are headings, buttons and text boxes, and what each one is called. That is what screen readers use and also what <code>getByRole</code> locators query. An ARIA snapshot is a YAML rendering of that tree. First, look at one.' },
      { type: 'code', run: true, title: 'tree', file: { ts: 'tree.mts', py: 'tree.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/login.html');

// A YAML view of the accessibility tree under <main>.
console.log(await page.getByRole('main').ariaSnapshot());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/login.html")

    # A YAML view of the accessibility tree under <main>.
    print(page.get_by_role("main").aria_snapshot())

    browser.close()` },
      { type: 'p', html: 'Now turn that YAML into an assertion. A template matches <b>partially</b>: you list only the nodes you care about, in order, and everything else is ignored. Names can be regular expressions. That makes the check resilient to restyling and to copy changes you do not care about.' },
      { type: 'code', run: true, title: 'aria', file: { ts: 'shows.spec.ts', py: 'test_shows.py' },
        ts: `import { test, expect } from '@playwright/test';

test('the shows page has the expected structure', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'The Quiet Harbor' })).toBeVisible();

  await expect(page.getByRole('main')).toMatchAriaSnapshot(\`
    - heading "Upcoming shows" [level=1]
    - search:
      - searchbox "Search shows"
      - combobox "Genre"
      - checkbox "Hide sold out"
    - article:
      - heading "The Quiet Harbor" [level=3]
      - button "Add to cart"
  \`);
});

test('regular expressions and states', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'The Quiet Harbor' })).toBeVisible();

  await expect(page.getByTestId('show-4')).toMatchAriaSnapshot(\`
    - heading /Nocturne/ [level=3]
    - button "Sold out" [disabled]
  \`);
});`,
        py: `from playwright.sync_api import Page, expect

def test_shows_page_has_the_expected_structure(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="The Quiet Harbor")).to_be_visible()

    expect(page.get_by_role("main")).to_match_aria_snapshot("""
      - heading "Upcoming shows" [level=1]
      - search:
        - searchbox "Search shows"
        - combobox "Genre"
        - checkbox "Hide sold out"
      - article:
        - heading "The Quiet Harbor" [level=3]
        - button "Add to cart"
    """)

def test_regular_expressions_and_states(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="The Quiet Harbor")).to_be_visible()

    expect(page.get_by_test_id("show-4")).to_match_aria_snapshot("""
      - heading /Nocturne/ [level=3]
      - button "Sold out" [disabled]
    """)` },
      { type: 'table', head: ['Template syntax', 'Meaning'],
        rows: [
          ['<code>- button "Save"</code>', 'A button whose accessible name is exactly "Save"'],
          ['<code>- heading /Nocturne/ [level=3]</code>', 'Name matched by regular expression, with an attribute'],
          ['<code>- button "Sold out" [disabled]</code>', 'State attributes such as <code>[disabled]</code>, <code>[checked]</code>, <code>[expanded]</code>'],
          ['<code>- list:</code> then indented items', 'Children, matched as an ordered subsequence (extra siblings are allowed)'],
          ['<code>- /children: equal</code>', 'Inside a node: require the children to match exactly (1.52)'],
          ['<code>- link "Docs":</code> then <code>- /url: /docs</code>', 'Assert where a link points (1.52)'],
        ] },
      { type: 'callout', tone: 'tip', title: 'Let the tool write the template', html: ['In TypeScript, leave the template empty and run <code>npx playwright test --update-snapshots</code>: Playwright fills in the current tree. The code generator can also record an ARIA snapshot from the page. Review the result like any other golden file: a snapshot you did not read is just a screenshot in text form.'] },

      { type: 'h', text: 'Automated accessibility scans' },
      { type: 'p', html: '<b>axe</b> is an open-source rule engine. It walks the page and reports violations of rules about alt text, form labels, color contrast, ARIA validity, heading order and more, each with an impact level and the offending elements. The practice site has a deliberately broken page, <code>/demo/a11y.html</code>. The TypeScript example uses <code>@axe-core/playwright</code>, which gives you an <code>AxeBuilder</code>.' },
      { type: 'code', run: true, title: 'axe', file: { ts: 'axe.spec.ts' },
        missing: { py: 'Python has no AxeBuilder; the next example injects axe-core directly.' },
        ts: `import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the lab page has the violations we planted', async ({ page }) => {
  await page.goto('/demo/a11y.html');

  const results = await new AxeBuilder({ page }).analyze();

  for (const v of results.violations) {
    console.log(v.impact?.padEnd(9), v.id.padEnd(16), v.nodes.length + ' node(s)', ' ', v.help);
  }
  const ids = results.violations.map((v) => v.id).sort();
  expect(ids).toEqual(['button-name', 'color-contrast', 'heading-order', 'image-alt', 'label']);
});

test('the shows page passes the WCAG A and AA rules', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'The Quiet Harbor' })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();

  expect(results.violations).toEqual([]);   // the real assertion you would keep in CI
});` },
      { type: 'callout', tone: 'warn', title: 'Wait before you scan', html: ['<code>analyze()</code> scans the page <em>as it is right now</em>. Wait for the content you care about first (the example waits for a heading), and open menus or dialogs before scanning them. In plain scripts, create the page with <code>browser.newContext()</code> then <code>context.newPage()</code>: AxeBuilder rejects pages made by <code>browser.newPage()</code>.'] },
      { type: 'p', html: 'Python does not need a special package to use axe. The engine is a single JavaScript file: add it to the page, then call <code>axe.run()</code> in the browser. The path below points into this project\'s <code>node_modules</code> (from <code>npm i axe-core</code>); in your own repo, point at wherever you keep <code>axe.min.js</code>.' },
      { type: 'code', run: true, title: 'axe', file: { py: 'axe_scan.py' },
        missing: { ts: 'In TypeScript use AxeBuilder, shown above.' },
        py: `from pathlib import Path
from playwright.sync_api import sync_playwright

AXE = Path("../../node_modules/axe-core/axe.min.js")   # npm i axe-core, or download the file

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/a11y.html")

    page.add_script_tag(path=str(AXE))
    results = page.evaluate("axe.run()")

    for v in results["violations"]:
        print(f'{v["impact"]:<9}{v["id"]:<16}{len(v["nodes"])} node(s)  {v["help"]}')

    assert len(results["violations"]) == 5
    browser.close()`,
        note: { py: 'Wrapper packages such as <code>axe-playwright-python</code> exist and add helpers for reports; check their README for the current API. They run the same engine.' } },
      { type: 'h', text: 'Shaping a scan', level: 3 },
      { type: 'table', head: ['AxeBuilder method', 'Use it to'],
        rows: [
          ['<code>.include(selector)</code>', 'Scan one component, such as a dialog you just opened'],
          ['<code>.withTags([\'wcag2a\', \'wcag2aa\'])</code>', 'Limit the scan to rules tied to WCAG A and AA success criteria'],
          ['<code>.disableRules([\'duplicate-id\'])</code>', 'Silence one rule you are not ready to fix yet, with the rule id from a violation'],
          ['<code>.exclude(selector)</code>', 'Skip a known-bad element and everything inside it (this disables all rules there)'],
        ] },
      { type: 'h', text: 'What automation cannot see' },
      { type: 'p', html: 'A clean axe report does not mean a page is accessible. The tool checks things a program can verify: whether an image <em>has</em> alt text, not whether the text <em>describes</em> it. Whether a form field <em>has</em> a label, not whether the label makes sense. It cannot walk the page with only a keyboard, listen to a screen reader announce an update, or judge whether a flow is confusing.' },
      { type: 'cards', items: [
        { title: 'Automate these', html: 'Missing labels, alt attributes, invalid ARIA, contrast on solid backgrounds, heading order, duplicate ids. They are cheap to check on every pull request.' },
        { title: 'Script these', html: 'Keyboard paths: <code>press(\'Tab\')</code> through a form and assert <code>toBeFocused()</code>. Dialog focus trapping. The ARIA snapshot of a widget in each state.' },
        { title: 'Check by hand', html: 'Screen reader output, zoom and reflow, reduced-motion behavior, plain-language content. Schedule it; no tool replaces it.' },
      ] },
      { type: 'exercise', title: 'login',
        prompt: 'Extend the ARIA snapshot so it describes the whole login form: the Email and Password text boxes and the Sign in button, after the heading. Run it to confirm it passes, then change one name (for example <code>"Email"</code> to <code>"E-mail"</code>) and read the failure message.',
        hint: 'Use the tree printed earlier on this page for exact names. Each node is one line starting with <code>- </code>, for example a <code>textbox</code> named Email.',
        file: { ts: 'login.spec.ts', py: 'test_login.py' },
        ts: `import { test, expect } from '@playwright/test';

test('login form structure', async ({ page }) => {
  await page.goto('/demo/login.html');

  // TODO: also describe the Email and Password fields and the Sign in button.
  await expect(page.getByRole('main')).toMatchAriaSnapshot(\`
    - heading "Sign in" [level=1]
  \`);
});`,
        py: `from playwright.sync_api import Page, expect

def test_login_form_structure(page: Page):
    page.goto("/demo/login.html")

    # TODO: also describe the Email and Password fields and the Sign in button.
    expect(page.get_by_role("main")).to_match_aria_snapshot("""
      - heading "Sign in" [level=1]
    """)` },
      { type: 'quiz', q: 'Your screenshot test passes on your Windows laptop but fails in Linux CI with a 3% pixel difference and no code change. What is the most likely cause, and the right fix?',
        options: ['Playwright is flaky on Linux; add retries', 'The baseline was rendered on a different OS with different fonts; regenerate baselines in the CI environment', 'maxDiffPixelRatio is too strict; set it to 1', 'Headless mode cannot take screenshots reliably'],
        answer: 1, why: 'Text rendering differs per operating system, which shifts many pixels at once. Retries will not help and loosening the tolerance hides real regressions. Generate baselines in the same container image that runs the tests.' },
      { type: 'quiz', q: 'A developer replaces a button label with an icon and forgets the accessible name. The button looks identical. Which check notices?',
        options: ['toHaveScreenshot, because the DOM changed', 'toMatchAriaSnapshot or an axe scan, because the accessible name disappeared', 'None; only manual testing can notice this', 'getByText locators, because they match visible text'],
        answer: 1, why: 'Nothing visible changed, so a pixel comparison passes. The accessibility tree lost the name, so an ARIA snapshot fails and axe reports <code>button-name</code>.' },
    ],
  });

  /* ------------------------------------------------------------------ parallel-isolation */
  const parConfig = (extra = '') => `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  reporter: [['list']],
  fullyParallel: true,   // every test may run in its own worker
  workers: 3,${extra}
  use: { baseURL: 'http://localhost:4173' },
});`;

  SC.lesson({
    id: 'parallel-isolation', level: 'expert', order: 2, minutes: 12,
    title: 'Parallel runs and test isolation',
    summary: 'Parallelism makes a suite fast, and shared state makes it flaky. See how workers, files and shards divide the work, why one test depending on another breaks, and the patterns that keep data apart.',
    goals: ['Explain what a worker is and what runs in parallel by default', 'Fix a test that secretly depends on another test', 'Use locks, sharding and retry strategies deliberately'],
    blocks: [
      { type: 'p', html: 'A suite of 400 tests that takes 40 minutes in one process takes a few minutes across eight. Playwright does the splitting for you. What it cannot do is make two tests that fight over the same record politely take turns. Speed and isolation are one topic: every technique below either adds parallelism or removes a reason it would break.' },
      { type: 'h', text: 'How work is divided' },
      { type: 'diagram', caption: 'A worker is an operating-system process with its own browser. Files go to workers; inside a file tests run in order unless you say otherwise. Every test still gets a fresh browser context, so cookies and storage never leak between tests, even on the same worker.',
        html: D.tree({ t: 'npx playwright test', s: 'the runner schedules, workers execute', tone: 'lime', children: [
          { t: 'Worker 0', s: 'process with its own browser', tone: 'pine', children: [
            { t: 'checkout.spec.ts', s: 'tests run in order', children: [{ t: 'test 1, test 2, test 3', s: 'one fresh context each' }] },
          ] },
          { t: 'Worker 1', s: 'process with its own browser', tone: 'pine', children: [
            { t: 'login.spec.ts', s: 'tests run in order', children: [{ t: 'test 1, test 2', s: 'one fresh context each' }] },
          ] },
        ] }) },
      { type: 'table', head: ['Mode', 'What runs in parallel', 'How to choose it'],
        rows: [
          ['<b>Default</b>', 'Test <em>files</em>. Tests inside one file run in order, in one worker.', 'Nothing to configure. Workers default to half the logical CPU cores.'],
          ['<b>Fully parallel</b>', 'Every test, even inside one file.', '<code>fullyParallel: true</code> in the config, or <code>test.describe.configure({ mode: \'parallel\' })</code> for one file.'],
          ['<b>Serial</b>', 'Nothing in the group. If one test fails, the rest are skipped and the group is retried together.', '<code>test.describe.configure({ mode: \'serial\' })</code>. A last resort for genuinely dependent steps.'],
          ['<b>One worker</b>', 'Nothing at all.', '<code>workers: 1</code> or <code>--workers=1</code>. Useful when debugging, slow as a default.'],
        ] },
      { type: 'cmd', ts: 'npx playwright test --workers=4', py: 'pip install pytest-xdist\npytest --numprocesses auto' },
      { type: 'callout', tone: 'py', html: ['pytest runs tests one at a time until you add the <code>pytest-xdist</code> plugin. <code>--numprocesses auto</code> (or <code>-n auto</code>) starts one worker process per CPU and distributes <em>tests</em>, not files. Each worker is a normal Python process, so everything in this lesson about module-level state applies unchanged. The live Python examples here run serially because xdist is not installed in this guide\'s environment.'] },

      { type: 'h', text: 'Why shared state breaks parallel runs' },
      { type: 'p', html: 'The classic mistake: test 2 uses something test 1 created, held in a variable at the top of the file. In order, in one process, that works. Run them in separate workers and test 2 sees an empty variable, because each worker is a separate process with its own memory. The run below uses two workers and no browser, so it is fast and fails the same way every time.' },
      { type: 'code', run: true, expectFail: true, title: 'shared', file: { ts: 'orders.spec.ts' },
        missing: { py: 'Needs pytest-xdist to reproduce live. The same bug, in Python, is shown in the next block.' },
        ts: `import { test, expect } from '@playwright/test';

// Lives in this process only. Another worker never sees it.
let orderId: string | undefined;

test('places an order', async ({ request }, testInfo) => {
  const res = await request.post('/api/orders', {
    data: { name: 'Ada', email: 'ada@example.com', tickets: 2, showId: 1, seat: 'standard' },
  });
  orderId = (await res.json()).id;
  console.log('worker', testInfo.workerIndex, 'placed', orderId);
  expect(orderId).toMatch(/^ORD-/);
});

test('uses the order from the previous test', async ({}, testInfo) => {
  console.log('worker', testInfo.workerIndex, 'sees', orderId);
  expect(orderId).toBeDefined();   // true only if test 1 ran in THIS process
});`,
        extra: { ts: { 'playwright.config.ts': parConfig() } },
        note: { ts: 'The second test fails because it ran in worker 1 while the first ran in worker 0. Set <code>workers: 1</code> and it passes, which is exactly how this kind of bug hides for months.' } },
      { type: 'code', title: 'shared', file: { py: 'test_orders.py' },
        missing: { ts: 'The TypeScript version of this bug is runnable above.' },
        py: `# Passes with plain "pytest". Can fail with "pytest -n 2": the tests may land on
# different worker processes, and module-level state is per process.
order_id = None

def test_places_an_order(page):
    global order_id
    res = page.request.post("/api/orders", data={"name": "Ada", "email": "ada@example.com",
                                                  "tickets": 2, "showId": 1, "seat": "standard"})
    order_id = res.json()["id"]

def test_uses_the_order_from_the_previous_test():
    assert order_id is not None   # None if test 1 ran in another worker` },
      { type: 'p', html: 'The fix is not to schedule harder. Each test creates what it needs, usually through the API because that is fast, and picks values that cannot collide with another test\'s. Now the same two tests, made independent, running on separate workers:' },
      { type: 'code', run: true, title: 'independent', file: { ts: 'orders.spec.ts', py: 'test_orders.py' },
        ts: `import { test, expect, type APIRequestContext } from '@playwright/test';

async function placeOrder(request: APIRequestContext, name: string) {
  const res = await request.post('/api/orders', {
    data: { name, email: 'ada@example.com', tickets: 2, showId: 1, seat: 'standard' },
  });
  expect(res.status()).toBe(201);
  return (await res.json()).id as string;
}

test('places an order', async ({ request }, testInfo) => {
  const id = await placeOrder(request, 'Ada ' + testInfo.testId);   // unique per test
  console.log('worker', testInfo.workerIndex, 'slot', testInfo.parallelIndex, 'placed', id);
  expect(id).toMatch(/^ORD-/);
});

test('places its own order too', async ({ request }, testInfo) => {
  const id = await placeOrder(request, 'Grace ' + testInfo.testId);
  console.log('worker', testInfo.workerIndex, 'slot', testInfo.parallelIndex, 'placed', id);
  expect(id).toMatch(/^ORD-/);
});`,
        extra: { ts: { 'playwright.config.ts': parConfig() } },
        py: `import uuid
from playwright.sync_api import Page

def place_order(page: Page, name: str) -> str:
    res = page.request.post("/api/orders", data={"name": name, "email": "ada@example.com",
                                                  "tickets": 2, "showId": 1, "seat": "standard"})
    assert res.status == 201
    return res.json()["id"]

def test_places_an_order(page: Page):
    order_id = place_order(page, "Ada " + uuid.uuid4().hex[:6])   # unique per test
    assert order_id.startswith("ORD-")

def test_places_its_own_order_too(page: Page):
    order_id = place_order(page, "Grace " + uuid.uuid4().hex[:6])
    assert order_id.startswith("ORD-")`,
        note: { ts: 'Each test prints its own <code>workerIndex</code>. The index grows when a worker restarts; <code>parallelIndex</code> stays between 0 and <code>workers - 1</code> and is the one to use for per-slot resources such as ports.' } },

      { type: 'h', text: 'Patterns for separate data' },
      { type: 'table', head: ['Scope', 'Technique', 'Use it for'],
        rows: [
          ['<b>Per test</b>', 'A unique value in every record you create: <code>testInfo.testId</code> or a random suffix', 'Orders, comments, anything a test creates and asserts on'],
          ['<b>Per worker</b>', 'A worker-scoped fixture keyed by <code>workerIndex</code> (Python: the <code>worker_id</code> fixture from xdist)', 'One logged-in user or tenant that all tests in a worker can share safely'],
          ['<b>Per file on disk</b>', '<code>testInfo.outputPath(\'x.csv\')</code> (Python: the built-in <code>tmp_path</code> fixture)', 'Downloads, exports, any file a test writes'],
          ['<b>Cleanup</b>', 'A fixture that deletes what it created, after <code>use()</code> or <code>yield</code>', 'Anything that would otherwise pile up in a shared environment'],
        ] },
      { type: 'code', title: 'worker account', file: { ts: 'fixtures.ts', py: 'conftest.py' },
        ts: `import { test as base, expect } from '@playwright/test';

// One account per worker process, created once and reused by every test in that worker.
export const test = base.extend<{}, { account: { email: string } }>({
  account: [async ({}, use, workerInfo) => {
    const email = 'worker' + workerInfo.workerIndex + '@example.com';
    await createAccount(email);        // your own API helper
    await use({ email });
    await deleteAccount(email);
  }, { scope: 'worker' }],
});

export { expect };`,
        py: `import pytest

@pytest.fixture(scope="session")
def account(worker_id):               # "master" without xdist, "gw0", "gw1", ... with it
    email = f"{worker_id}@example.com"
    create_account(email)             # your own API helper
    yield {"email": email}
    delete_account(email)` },

      { type: 'h', text: 'Locks: when one resource really is shared' },
      { type: 'p', html: 'Sometimes the shared thing cannot be duplicated: a third-party sandbox, one global feature flag. Since 1.63 a test can declare a named <b>lock</b>. Tests holding the same lock never run at the same time, across files, workers and projects. Everything else keeps running in parallel. Three tests below share a lock and a fourth does not; compare the timestamps.' },
      { type: 'code', run: true, title: 'locks', file: { ts: 'locks.spec.ts' },
        missing: { py: 'pytest has no named locks. The closest tool is pytest-xdist grouping, described below.' },
        ts: `import { test } from '@playwright/test';

const clock = () => new Date().toISOString().slice(14, 23);   // mm:ss.mmm, comparable across workers

for (const name of ['A', 'B', 'C']) {
  test(name + ' edits the shared settings', { lock: 'user-settings' }, async ({ request }) => {
    console.log(clock(), name, 'start');
    await request.get('/api/slow?ms=400');     // stands in for real work
    console.log(clock(), name, 'end');
  });
}

test('D has no lock, so it runs alongside them', async ({ request }) => {
  console.log(clock(), 'D start');
  await request.get('/api/slow?ms=400');
  console.log(clock(), 'D end');
});`,
        extra: { ts: { 'playwright.config.ts': parConfig() } },
        note: { ts: 'A, B and C run one after another (each start is after the previous end); D overlaps with whichever is running. The built-in lock name <code>-exclusive-</code> (1.65) runs a test with <em>nothing</em> else running. <code>test.describe.configure({ lock: \'x\' })</code> locks a whole group (1.64).' } },
      { type: 'callout', tone: 'py', html: ['With xdist, <code>@pytest.mark.xdist_group(name="settings")</code> together with <code>pytest -n auto --dist loadgroup</code> sends every test in a group to the same worker, where they run one after another. That serializes them against each other, though other workers keep going, so it is a coarser tool than a lock.'] },

      { type: 'h', text: 'Sharding across machines' },
      { type: 'p', html: 'When one machine is not enough, split the suite across several. <code>--shard=2/4</code> runs the second quarter. Each job runs its own workers, then the per-job reports are merged into one. Shards are balanced by test when <code>fullyParallel</code> is on and by file when it is not, so large uneven files make lopsided shards.' },
      { type: 'diagram', caption: 'Each shard writes a blob report (a zip of full results and attachments). merge-reports turns the set into any normal report. The full workflow file is in the CI lesson.',
        html: D.layers([
          { label: 'One suite', items: [{ t: '120 tests', s: 'fullyParallel: true gives test-level balancing' }] },
          { label: 'Four jobs', items: [{ t: '--shard=1/4', s: '30 tests' }, { t: '--shard=2/4', s: '30 tests' }, { t: '--shard=3/4', s: '30 tests' }, { t: '--shard=4/4', s: '30 tests' }] },
          { label: 'Each job emits', items: [{ t: 'blob-report/*.zip', s: 'reporter: blob', tone: 'lime' }] },
          { label: 'A final job', items: [{ t: 'npx playwright merge-reports', s: 'one HTML report for the whole run', tone: 'pine' }] },
        ]) },
      { type: 'cmd', ts: 'npx playwright test --shard=2/4\nnpx playwright merge-reports --reporter html ./all-blob-reports', py: 'pytest -n auto                      # all CPUs on one machine\npip install pytest-split            # one plugin that splits by timing across jobs\npytest --splits 4 --group 2         # run the second quarter' },
      { type: 'callout', tone: 'py', html: ['Playwright for Python has no sharding flag; sharding is a feature of the TypeScript runner. Plugins such as <code>pytest-split</code> divide a suite between CI jobs, and you can merge JUnit XML reports afterwards.'] },

      { type: 'h', text: 'Retries without chaos' },
      { type: 'p', html: 'Retries run a failed test again in a fresh worker. Two newer options control <em>when</em> and <em>how many</em>. <code>retryStrategy</code> (1.62, extended in 1.66) decides when retries run. The <code>retries</code> option (1.66) can now be a list of rules that choose the count by error message, so a browser crash gets more attempts than an assertion failure.' },
      { type: 'table', head: ['retryStrategy', 'When a retry runs', 'Pick it when'],
        rows: [
          ['<code>\'immediate\'</code> (default)', 'As soon as a worker is free, before tests that have not run', 'You want the verdict on a flaky test early'],
          ['<code>\'deferred\'</code>', 'After the tests that have not run yet; retries run in parallel with each other', 'Every test must get a first attempt quickly, for example under a CI time limit'],
          ['<code>\'isolated\'</code>', 'After everything else, one at a time with nothing else running', 'Tests fail because other tests load the machine at the same time'],
        ] },
      { type: 'code', run: true, title: 'retries', file: { ts: 'retries.spec.ts' },
        missing: { py: 'Conditional retries are a TypeScript runner feature. See the pytest-rerunfailures note below.' },
        ts: `import { test, expect } from '@playwright/test';

test('passes on its second attempt', async ({}, testInfo) => {
  console.log('attempt', testInfo.retry + 1);
  expect(testInfo.retry, 'a pretend race that loses once').toBeGreaterThan(0);
});

test('a steady test', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'Upcoming shows' })).toBeVisible();
});`,
        extra: { ts: { 'playwright.config.ts': parConfig(`
  retries: [
    { count: 1 },                                                              // any failure: retry once
    { count: 3, condition: /Target crashed|worker process exited unexpectedly/ }, // crashes: up to three times
  ],
  retryStrategy: 'deferred',`) } },
        note: { ts: 'The list reporter marks the test <em>flaky</em>: failed first, passed on retry. A flaky result is a signal, not a success; the <a href="#/lesson/flakiness">flakiness lesson</a> covers acting on it.' } },
      { type: 'callout', tone: 'py', html: ['<code>pytest-rerunfailures</code> adds <code>--reruns 2</code>, and <code>--only-rerun "TimeoutError"</code> restricts reruns to failures whose message matches a pattern. That is the pytest equivalent of a conditional retry.'] },

      { type: 'exercise', title: 'premium',
        prompt: 'The first test checks a standard order: 2 tickets to show 1 ($42 each) total $84. Add a second test for <b>3 premium tickets</b> to the same show and assert the total. Premium seats cost $20 more per ticket. Do not use any variable shared between the tests.',
        hint: 'Premium is 42 + 20 = 62 per ticket, so three tickets total 186. Change <code>seat</code> to <code>premium</code> and <code>tickets</code> to 3.',
        file: { ts: 'totals.spec.ts', py: 'test_totals.py' },
        ts: `import { test, expect } from '@playwright/test';

test('a standard order totals tickets x price', async ({ request }) => {
  const res = await request.post('/api/orders', {
    data: { name: 'Ada', email: 'ada@example.com', tickets: 2, showId: 1, seat: 'standard' },
  });
  expect((await res.json()).total).toBe(84);   // 2 x $42
});

// TODO: a second, independent test for 3 premium tickets.`,
        extra: { ts: { 'playwright.config.ts': parConfig() } },
        py: `from playwright.sync_api import Page

def test_a_standard_order_totals_tickets_times_price(page: Page):
    res = page.request.post("/api/orders", data={"name": "Ada", "email": "ada@example.com",
                                                  "tickets": 2, "showId": 1, "seat": "standard"})
    assert res.json()["total"] == 84   # 2 x $42

# TODO: a second, independent test for 3 premium tickets.` },
      { type: 'quiz', q: 'Two spec files both sign in as the same shared account and rename it. They pass alone but fail intermittently in CI. What is the best fix?',
        options: ['Set workers to 1 for the whole suite', 'Give each test or worker its own account, or put a lock on the tests that edit it', 'Raise the retry count to 5', 'Mark both files serial'],
        answer: 1, why: 'The root cause is two tests competing for one resource. Separate data removes the conflict, and a lock keeps the conflict but makes it orderly. Disabling parallelism, retrying or serial mode only hide it, and cost speed.' },
      { type: 'quiz', q: 'You set <code>fullyParallel: true</code>. What changes?',
        options: ['Tests in the same file may now run in different workers at the same time', 'Retries run before other tests', 'Each file gets its own browser context', 'Locks stop working'],
        answer: 0, why: 'By default a file runs as a unit in one worker, in order. Fully parallel lifts that, which is why it also balances shards better, and why order-dependent tests inside a file start failing.' },
    ],
  });

  /* ------------------------------------------------------------------ ci-reporting */
  SC.lesson({
    id: 'ci-reporting', level: 'expert', order: 3, minutes: 12,
    title: 'CI, Docker and reports',
    summary: 'Run the suite on every push, keep the evidence when it fails, and shard when it gets slow. Covers a CI-safe config, GitHub Actions, Docker, reporters and merged sharded reports.',
    goals: ['Configure Playwright so CI fails loudly and leaves evidence', 'Write a GitHub Actions workflow and run in the official Docker image', 'Choose reporters, read a JSON or JUnit report, and merge sharded results'],
    blocks: [
      { type: 'p', html: 'Tests that only run on your laptop are a hobby. In CI they become a safety net, and CI is also where the rarest failures show up: a slower machine, a clean browser profile, no one watching. A good setup does three things. It fails <b>loudly</b> when something is wrong with the suite itself. It keeps <b>evidence</b> from every failure (a trace, a screenshot, a report). And it stays <b>fast</b> as the suite grows.' },
      { type: 'diagram', caption: 'The shape of almost every Playwright pipeline. Only the install step differs between languages.',
        html: D.flow({ nodes: [
          { t: 'Push or pull request', s: 'the trigger', tone: 'pine' },
          { t: 'Install', s: 'dependencies, then browsers and their OS libraries' },
          { t: 'Run the suite', s: 'optionally split into shards', tone: 'lime' },
          { t: 'Keep evidence', s: 'reports and traces uploaded even when tests fail', tone: 'info' },
          { t: 'Merge and publish', s: 'one report, one verdict', tone: 'pass' },
        ] }) },

      { type: 'h', text: 'A config that is safe for CI' },
      { type: 'p', html: 'Most CI problems are decided by a handful of settings. They check the <code>CI</code> environment variable, which GitHub Actions, GitLab, CircleCI and most others set to <code>true</code>.' },
      { type: 'code', title: 'CI-aware config', file: { ts: 'playwright.config.ts', py: 'pytest.ini' },
        ts: `import { defineConfig, devices } from '@playwright/test';

const onCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: onCI,                         // a committed test.only fails the build
  retries: onCI ? 2 : 0,                    // retries are a safety net, not a fix
  workers: onCI ? 1 : undefined,            // stable first; shard when you need speed
  globalTimeout: onCI ? 60 * 60 * 1000 : undefined,   // Playwright stops itself, reports still get written
  reporter: onCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',   // the target comes from the environment
    trace: 'on-first-retry',                // a trace for every test that needed a retry
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});`,
        py: `[pytest]
# Typos in marker names fail the run instead of being silently ignored.
addopts =
    --strict-markers
    --tracing retain-on-failure
    --screenshot only-on-failure
    --video retain-on-failure
    --junitxml=reports/junit.xml
markers =
    smoke: fast checks that run on every push
    regression: the full suite

# Run in CI with:  pytest -n auto --base-url "$BASE_URL" --maxfail=10` },
      { type: 'table', head: ['Setting', 'Why it matters on CI', 'Python equivalent'],
        rows: [
          ['<code>forbidOnly</code>', 'A forgotten <code>test.only</code> otherwise makes CI "pass" by running one test', '<code>--strict-markers</code>, and review for stray <code>-k</code> filters'],
          ['<code>retries</code>', 'Absorbs rare infrastructure noise and tags the test as flaky', '<code>pytest-rerunfailures</code>: <code>--reruns 2</code>'],
          ['<code>workers</code>', 'Playwright\'s CI guide recommends 1 for stability; shard for speed instead', '<code>pytest-xdist</code>: <code>-n</code>'],
          ['<code>globalTimeout</code>', 'The run stops itself, so reporters still write a report. A CI-level kill leaves nothing', '<code>pytest-timeout</code> for per-test limits'],
          ['<code>trace</code> / <code>video</code>', 'Evidence for failures you cannot reproduce locally', '<code>--tracing</code>, <code>--video</code>, <code>--screenshot</code>'],
          ['<code>baseURL</code> from env', 'The same suite targets local, staging or a preview deploy', '<code>--base-url</code> or <code>PLAYWRIGHT_BASE_URL</code>'],
        ] },
      { type: 'p', html: 'The first two lines of that config are worth seeing fail once. The example below plants a leftover focused test (TypeScript) or a mistyped marker (Python). Both runs stop with an error instead of quietly doing less than you think.' },
      { type: 'code', run: true, expectFail: true, title: 'gate', file: { ts: 'shows.spec.ts', py: 'test_shows.py' },
        ts: `import { test, expect } from '@playwright/test';

test('checks the heading', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'Upcoming shows' })).toBeVisible();
});

// Left over from debugging. Locally this silently skips every other test.
test.only('the one someone was debugging', async ({ page }) => {
  await page.goto('/demo/widgets.html');
  await expect(page.getByRole('heading', { name: 'Widget gallery' })).toBeVisible();
});`,
        py: `import pytest
from playwright.sync_api import Page, expect

@pytest.mark.smoke
def test_checks_the_heading(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="Upcoming shows")).to_be_visible()

@pytest.mark.smoek   # typo: under --strict-markers this is an error, not a silent no-op
def test_checks_the_widgets(page: Page):
    page.goto("/demo/widgets.html")
    expect(page.get_by_role("heading", name="Widget gallery")).to_be_visible()`,
        extra: {
          ts: { 'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  forbidOnly: true,          // what CI would set
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173' },
});` },
          py: { 'pytest.ini': `[pytest]
addopts = --strict-markers
markers =
    smoke: fast checks that run on every push
` },
        },
        note: { ts: 'Both runs are <b>meant</b> to fail. A red build that says what is wrong beats a green one that tested nothing.', py: 'Both runs are <b>meant</b> to fail. A red build that says what is wrong beats a green one that tested nothing.' } },

      { type: 'h', text: 'GitHub Actions' },
      { type: 'p', html: 'This is the workflow Playwright itself generates, with comments added. Note <code>--with-deps</code>: on a clean Linux runner it also installs the operating-system libraries browsers need. Note too the upload condition, which makes the report available <em>especially</em> when tests fail.' },
      { type: 'code', title: 'workflow', file: { ts: '.github/workflows/playwright.yml', py: '.github/workflows/playwright.yml' },
        ts: `name: Playwright Tests
on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v6
    - uses: actions/setup-node@v6
      with:
        node-version: lts/*
    - name: Install dependencies
      run: npm ci
    - name: Install Playwright Browsers
      run: npx playwright install --with-deps
    - name: Run Playwright tests
      run: npx playwright test
    - uses: actions/upload-artifact@v5
      if: \${{ !cancelled() }}     # upload even when the tests failed
      with:
        name: playwright-report
        path: playwright-report/
        retention-days: 30`,
        py: `name: Playwright Tests
on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v6
    - name: Set up Python
      uses: actions/setup-python@v6
      with:
        python-version: '3.13'
    - name: Install dependencies
      run: |
        python -m pip install --upgrade pip
        pip install -r requirements.txt
    - name: Ensure browsers are installed
      run: python -m playwright install --with-deps
    - name: Run your tests
      run: pytest --tracing=retain-on-failure
    - uses: actions/upload-artifact@v5
      if: \${{ !cancelled() }}     # upload even when the tests failed
      with:
        name: playwright-traces
        path: test-results/` },
      { type: 'callout', tone: 'tip', title: 'Do not cache the browsers', html: ['The Playwright CI guide advises against caching browser binaries: restoring the cache takes about as long as downloading them, and the Linux system packages cannot be cached at all. If you cache anyway, key it on the Playwright version.'] },

      { type: 'h', text: 'Docker: one environment everywhere' },
      { type: 'p', html: 'The official images ship Playwright with matching browsers and every system library, so "works on my machine" and "works in CI" run the same bits. This is also where to generate screenshot baselines. <b>Pin the image tag to your Playwright version.</b> If they differ, Playwright cannot find the browsers the image installed.' },
      { type: 'code', title: 'Dockerfile', file: { ts: 'Dockerfile', py: 'Dockerfile' },
        ts: `FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /work
COPY package*.json ./
RUN npm ci                       # @playwright/test must be 1.66.0 to match the image
COPY . .
CMD ["npx", "playwright", "test"]`,
        py: `FROM mcr.microsoft.com/playwright/python:v1.66.0-noble
WORKDIR /work
COPY requirements.txt .
RUN pip install -r requirements.txt   # pin playwright==1.66.0 to match the image
COPY . .
CMD ["pytest"]` },
      { type: 'cmd', ts: 'docker run --rm --init --ipc=host -v "$PWD:/work" -w /work mcr.microsoft.com/playwright:v1.66.0-noble npx playwright test', py: 'docker run --rm --init --ipc=host -v "$PWD:/work" -w /work mcr.microsoft.com/playwright/python:v1.66.0-noble pytest' },
      { type: 'p', html: '<code>--init</code> avoids zombie processes and <code>--ipc=host</code> stops Chromium running out of shared memory. In GitHub Actions you can skip the Dockerfile and run the job inside the image with <code>container: mcr.microsoft.com/playwright:v1.66.0-noble</code>.' },

      { type: 'h', text: 'Reporters' },
      { type: 'p', html: 'A <b>reporter</b> turns a test run into output. You can use several at once. Locally the default is <code>list</code>; on CI it is <code>dot</code>, which prints one character per test so logs stay readable.' },
      { type: 'table', head: ['Reporter', 'Produces', 'Reach for it when'],
        rows: [
          ['<code>list</code>, <code>line</code>, <code>dot</code>', 'Terminal output: one line per test, one updating line, or one character per test', 'Local runs and CI logs'],
          ['<code>failures</code> (1.65)', 'Only failures and successful retries, then a summary', 'Large suites where passing tests are noise'],
          ['<code>html</code>', 'A self-contained folder: filter, search, attachments, traces', 'The report people open. View with <code>npx playwright show-report</code>'],
          ['<code>json</code>, <code>junit</code>', 'Machine-readable results (JSON object, JUnit XML)', 'Dashboards, Slack summaries, test-management tools'],
          ['<code>blob</code>', 'A zip with every detail, built to be merged', 'Sharded runs, merged by <code>merge-reports</code>'],
          ['<code>github</code>', 'Inline annotations on the pull request', 'GitHub Actions'],
          ['<code>perfetto</code> (1.63)', 'A timeline file with one lane per worker', 'Finding why a run is slow'],
        ] },
      { type: 'p', html: 'The <code>onlyFailures</code> option (1.65) on the HTML, JSON and JUnit reporters trims a report to failed and flaky tests. Python gets the same artifacts from pytest itself: <code>--junitxml</code> for XML, plugins such as <code>pytest-html</code> for a page.' },
      { type: 'p', html: 'A common CI job is to run the suite, then read the machine-readable report and act on it: post a summary, fail on a threshold, open a ticket. This script does exactly that. It runs a tiny three-test suite, one passing, one failing for a real reason and one flaky, then prints a summary from the JSON (TypeScript) or JUnit XML (Python) report.' },
      { type: 'code', run: true, title: 'summary', file: { ts: 'summarize.mts', py: 'summarize.py' },
        ts: `import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

// Run the suite exactly as CI would, but ask for machine-readable output.
const pkg = createRequire(import.meta.url).resolve('playwright/package.json');
const cli = path.join(path.dirname(pkg), 'cli.js');                  // the program behind \`npx playwright\`
const run = spawnSync(process.execPath, [cli, 'test', '--reporter=json'], { encoding: 'utf8' });

const report = JSON.parse(run.stdout);
const { expected, unexpected, flaky, skipped } = report.stats;
console.log('exit code ' + run.status + ' | passed ' + expected + '  failed ' + unexpected + '  flaky ' + flaky + '  skipped ' + skipped);

for (const suite of report.suites) {
  for (const spec of suite.specs) {
    const attempts = spec.tests[0].results.length;
    console.log((spec.ok ? 'ok     ' : 'FAILED ') + spec.title + ' (' + attempts + ' attempt' + (attempts > 1 ? 's' : '') + ')');
  }
}`,
        extra: { ts: {
          'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './inner',
  outputDir: 'test-results',
  retries: 1,
  use: { baseURL: process.env.DEMO_URL },
});`,
          'inner/shows.spec.ts': `import { test, expect } from '@playwright/test';

test('lists the shows', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'The Quiet Harbor' })).toBeVisible();
});

test('looks for a show that does not exist', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('heading', { name: 'Hamlet' })).toBeVisible({ timeout: 500 });
});

test('loses a race once', async ({}, testInfo) => {
  expect(testInfo.retry).toBeGreaterThan(0);
});` },
          py: { 'inner/test_shows.py': `import pytest
from playwright.sync_api import Page, expect

def test_lists_the_shows(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="The Quiet Harbor")).to_be_visible()

def test_looks_for_a_show_that_does_not_exist(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("heading", name="Hamlet")).to_be_visible(timeout=500)

def test_is_not_ready_yet():
    pytest.skip("not ready yet")
` },
        },
        py: `import os
import subprocess
import sys
import xml.etree.ElementTree as ET

# Run the suite exactly as CI would, but ask for machine-readable output.
run = subprocess.run(
    [sys.executable, "-m", "pytest", "inner", "-q", "-p", "no:cacheprovider", "--browser", "chromium",
     "--base-url", os.environ["DEMO_URL"], "--junitxml=report.xml"],
    capture_output=True, text=True,
)

suite = ET.parse("report.xml").getroot().find("testsuite")
print(f"exit code {run.returncode} | tests {suite.get('tests')}  failures {suite.get('failures')}  "
      f"errors {suite.get('errors')}  skipped {suite.get('skipped')}")

for case in suite.iter("testcase"):
    if case.find("failure") is not None or case.find("error") is not None:
        status = "FAILED "
    elif case.find("skipped") is not None:
        status = "skipped"
    else:
        status = "ok     "
    print(f"{status} {case.get('name')} ({float(case.get('time')):.1f}s)")`,
        note: { ts: 'This script starts a second Playwright run inside the first, which is why it can pick its own reporter. The <code>DEMO_URL</code> variable is set by this guide\'s runner; in your repo use <code>BASE_URL</code> or similar.', py: 'The inner suite lives in <code>inner/</code>. It has one passing test, one failing for a real reason and one skipped, all read back from the JUnit XML.' } },
      { type: 'h', text: 'Writing your own reporter', level: 3 },
      { type: 'p', html: 'When the built-ins are not enough, a reporter is a small class (TypeScript) or a hook in <code>conftest.py</code> (Python). The Stage runner in this guide fixes the reporter, so the next example is for copying into your project rather than running here.' },
      { type: 'code', title: 'custom reporter', file: { ts: 'summary-reporter.ts', py: 'conftest.py' },
        ts: `import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

class SummaryReporter implements Reporter {
  private rows: string[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const retry = result.retry ? ' (retry #' + result.retry + ')' : '';
    this.rows.push(result.status.padEnd(8) + String(result.duration).padStart(6) + ' ms  ' + test.title + retry);
  }

  onEnd(result: FullResult) {
    console.log('\\n=== SummaryReporter ===');
    for (const row of this.rows) console.log(row);
    console.log('run status: ' + result.status);
  }
}

export default SummaryReporter;
// playwright.config.ts:  reporter: [['list'], ['./summary-reporter.ts']]`,
        py: `# conftest.py: pytest calls this hook once, after the run, with every result collected.
def pytest_terminal_summary(terminalreporter):
    terminalreporter.write_sep("=", "SummaryReporter")
    for outcome, reports in terminalreporter.stats.items():
        for report in reports:
            if getattr(report, "when", None) == "call":
                ms = round(report.duration * 1000)
                terminalreporter.write_line(f"{outcome:<8}{ms:>6} ms  {report.nodeid}")` },

      { type: 'h', text: 'Sharding and merged reports' },
      { type: 'p', html: 'A matrix job runs one copy of the job per shard. Each shard uploads its <b>blob</b> report. A final job downloads them all and merges them into one HTML report, and runs even if a shard failed so you always get the picture.' },
      { type: 'diagram', caption: 'Four shard jobs run side by side, then one merge job builds the report you actually read.',
        html: D.flow({ dir: 'col', nodes: [
          { t: 'Job matrix: shardIndex 1 to 4', s: 'npx playwright test --shard=N/4 with reporter: blob, one machine each', tone: 'lime' },
          { t: 'Upload blob-report-N artifacts', s: 'one zip per shard, short retention' },
          { t: 'merge-reports job (needs: the matrix)', s: 'if: !cancelled(), so it runs even when a shard failed', tone: 'info' },
          { t: 'npx playwright merge-reports --reporter html', s: 'one combined HTML report, uploaded as an artifact', tone: 'pass' },
        ] }) },
      { type: 'code', title: 'sharded workflow', file: { ts: '.github/workflows/playwright.yml' },
        missing: { py: 'Sharding is a TypeScript test-runner feature. For pytest, run xdist inside each job, split files across jobs with a plugin such as pytest-split, and merge the JUnit XML files afterwards.' },
        ts: `# playwright.config.ts needs:  reporter: process.env.CI ? 'blob' : 'html'
jobs:
  playwright-tests:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shardIndex: [1, 2, 3, 4]
        shardTotal: [4]
    steps:
    - uses: actions/checkout@v6
    - uses: actions/setup-node@v6
      with:
        node-version: lts/*
    - run: npm ci
    - run: npx playwright install --with-deps
    - name: Run Playwright tests
      run: npx playwright test --shard=\${{ matrix.shardIndex }}/\${{ matrix.shardTotal }}
    - name: Upload blob report
      if: \${{ !cancelled() }}
      uses: actions/upload-artifact@v5
      with:
        name: blob-report-\${{ matrix.shardIndex }}
        path: blob-report
        retention-days: 1

  merge-reports:
    if: \${{ !cancelled() }}
    needs: [playwright-tests]
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v6
    - uses: actions/setup-node@v6
      with:
        node-version: lts/*
    - run: npm ci
    - name: Download blob reports
      uses: actions/download-artifact@v5
      with:
        path: all-blob-reports
        pattern: blob-report-*
        merge-multiple: true
    - name: Merge into HTML report
      run: npx playwright merge-reports --reporter html ./all-blob-reports
    - uses: actions/upload-artifact@v5
      with:
        name: html-report--attempt-\${{ github.run_attempt }}
        path: playwright-report
        retention-days: 14` },

      { type: 'h', text: 'Evidence: traces, reports and secrets' },
      { type: 'p', html: 'A failing CI test you cannot reproduce is only fixable if it left something behind. The <a href="#/lesson/debugging">trace</a> is the best artifact: every action, a DOM snapshot before and after, network and console, in one zip.' },
      { type: 'table', head: ['Trace setting', 'Records', 'Use it for'],
        rows: [
          ['<code>\'on-first-retry\'</code>', 'Only when a test is retried', 'The usual CI choice: no cost for passing tests'],
          ['<code>\'retain-on-failure\'</code>', 'Every run, keeps failed ones', 'Suites without retries (Python: <code>--tracing retain-on-failure</code>)'],
          ['<code>\'retain-on-failure-and-retries\'</code> (1.59)', 'Every run, keeps traces for failures and retries', 'Comparing a passing trace with a failing one of the same flaky test'],
          ['<code>\'on\'</code>', 'Everything, always', 'Local debugging; large and slow on CI'],
        ] },
      { type: 'cmd', ts: 'npx playwright show-trace path/to/trace.zip\nnpx playwright show-report playwright-report', py: 'playwright show-trace path/to/trace.zip      # or drag the zip onto trace.playwright.dev' },
      { type: 'callout', tone: 'danger', title: 'Artifacts hold secrets', html: ['Traces, reports, videos and logs record requests, headers, cookies and typed text. They can contain test-user passwords, API tokens and even your app\'s source. Upload them only to a store your team trusts, set a short retention, and pass credentials through your CI provider\'s secrets, never through files in the repository. Add saved login state (for example <code>playwright/.auth/</code>) to <code>.gitignore</code>.'] },
      { type: 'quiz', q: 'Why does the upload step use <code>if: ${{ !cancelled() }}</code> in the workflow?',
        options: ['It makes the step run faster', 'The default only uploads on success, which is exactly when you do not need the report', 'It uploads the report even when the tests failed, but not when someone cancels the run', 'It retries the upload if it fails'],
        answer: 2, why: 'GitHub skips later steps after a failure by default. <code>!cancelled()</code> keeps the step running after test failures, which is when the report and traces matter most, while still respecting a manual cancel.' },
      { type: 'quiz', q: 'Your suite is green in CI, but a teammate says most tests never run. What setting would have caught it?',
        options: ['retries: 2', 'workers: 1', 'forbidOnly: true, so a committed test.only fails the build', 'trace: \'on\''],
        answer: 2, why: 'A leftover <code>test.only</code> makes the runner execute just that test and report success. <code>forbidOnly</code> turns it into an error on CI.' },
    ],
  });

  /* ------------------------------------------------------------------ flakiness */
  SC.lesson({
    id: 'flakiness', level: 'expert', order: 4, minutes: 12,
    title: 'The flakiness playbook',
    summary: 'A flaky test passes and fails with no code change. Learn the five root causes, the anti-patterns that create them, and a repeatable way to reproduce, diagnose and fix one instead of retrying it away.',
    goals: ['Name the five families of flaky tests', 'Replace sleeps and one-shot reads with waiting that Playwright understands', 'Reproduce and stress a flake, then quarantine it responsibly'],
    blocks: [
      { type: 'p', html: 'Nothing erodes trust in a test suite faster than "just re-run it". Once people expect red builds to be noise, they stop reading them, and the day a red build is real, nobody notices. Retries make the dashboard green, but they do not make the test <em>correct</em>. A flaky test is a bug report: either your test or your app has a race, and one of them needs fixing.' },
      { type: 'diagram', caption: 'Almost every flake falls into one of five families. Naming the family tells you where to look first.',
        html: D.cols([
          { t: 'Timing', tone: 'lime', items: ['Reading the page before it is ready', 'Fixed sleeps that are too short', 'Animations and transitions', '<b>Fix:</b> auto-waiting actions, retrying assertions'] },
          { t: 'Shared state', tone: 'pine', items: ['Two tests edit one record', 'Leftovers from a previous run', 'A shared test account', '<b>Fix:</b> data per test, cleanup, locks'] },
          { t: 'Selectors', tone: 'info', items: ['CSS chains tied to layout', 'A match count that changes', 'Text that gets reworded', '<b>Fix:</b> roles, labels, test ids, scoping'] },
          { t: 'Environment', items: ['Slow or loaded CI machines', 'Real third-party services', 'Clock, timezone, locale', '<b>Fix:</b> mock the edges, one Docker image'] },
          { t: 'Test order', items: ['Test B needs what test A left behind', 'Passes in sequence, fails in parallel', 'Fails when shuffled', '<b>Fix:</b> independent setup in every test'] },
        ]) },

      { type: 'h', text: 'Timing: stop guessing' },
      { type: 'p', html: 'Playwright waits for you in two places. <b>Actions</b> such as <code>click()</code> wait until the element is visible, stable, enabled and unobscured. <b>Web-first assertions</b> such as <code>toBeVisible()</code> retry until they pass or time out. A fixed sleep or a one-shot read skips both, and bets on how fast the machine happens to be. On the practice site, the Continue button enables two seconds after the page loads. Compare a guess with letting the click wait.' },
      { type: 'code', run: true, title: 'sleep', file: { ts: 'sleep.mts', py: 'sleep.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();

async function openWidgets() {
  const page = await browser.newPage();
  await page.goto('http://localhost:4173/demo/widgets.html');
  return page;
}

// 1. The sleep: always pays the full price, and still breaks on a slower machine.
let page = await openWidgets();
let t = Date.now();
await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Continue' }).click();
console.log('sleep 3000 ms, then click:  ' + (Date.now() - t) + ' ms');
await page.close();

// 2. Let the click wait for exactly as long as the page needs.
page = await openWidgets();
t = Date.now();
await page.getByRole('button', { name: 'Continue' }).click();   // waits until the button is enabled
console.log('click waits by itself:      ' + (Date.now() - t) + ' ms');
await page.close();

await browser.close();`,
        py: `import time
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    def open_widgets():
        page = browser.new_page()
        page.goto("http://localhost:4173/demo/widgets.html")
        return page

    # 1. The sleep: always pays the full price, and still breaks on a slower machine.
    page = open_widgets()
    t = time.time()
    page.wait_for_timeout(3000)
    page.get_by_role("button", name="Continue").click()
    print(f"sleep 3000 ms, then click:  {(time.time() - t) * 1000:.0f} ms")
    page.close()

    # 2. Let the click wait for exactly as long as the page needs.
    page = open_widgets()
    t = time.time()
    page.get_by_role("button", name="Continue").click()   # waits until the button is enabled
    print(f"click waits by itself:      {(time.time() - t) * 1000:.0f} ms")
    page.close()

    browser.close()`,
        note: { ts: 'Your numbers will differ. The point: the sleep costs its full length every time and fails the day the page takes 3.5 seconds. The auto-waiting click costs only what the page needs, with a 30-second ceiling.', py: 'Your numbers will differ. The point: the sleep costs its full length every time and fails the day the page takes 3.5 seconds. The auto-waiting click costs only what the page needs, with a 30-second ceiling.' } },
      { type: 'p', html: 'The second trap is subtler. Methods like <code>isVisible()</code>, <code>textContent()</code> and <code>count()</code> answer <em>right now</em> and return. Wrapped in a plain assertion, they turn a race into a coin flip. This test reads the page once, too early:' },
      { type: 'code', run: true, expectFail: true, title: 'one-shot read', file: { ts: 'snapshot.spec.ts', py: 'test_snapshot.py' },
        ts: `import { test, expect } from '@playwright/test';

test('reads the page once, too early', async ({ page }) => {
  await page.goto('/demo/widgets.html');

  const ready = await page.getByText('Continue is ready.').isVisible();   // a snapshot: no waiting
  expect(ready).toBe(true);                                               // fails: not ready yet
});`,
        py: `from playwright.sync_api import Page

def test_reads_the_page_once_too_early(page: Page):
    page.goto("/demo/widgets.html")

    ready = page.get_by_text("Continue is ready.").is_visible()   # a snapshot: no waiting
    assert ready is True                                          # fails: not ready yet` },
      { type: 'p', html: 'A <b>web-first assertion</b> hands the waiting to Playwright. It re-evaluates until it passes, for up to five seconds by default. Same page, same intent, no race:' },
      { type: 'code', run: true, title: 'retrying assertion', file: { ts: 'retrying.spec.ts', py: 'test_retrying.py' },
        ts: `import { test, expect } from '@playwright/test';

test('asserts with a retrying matcher', async ({ page }) => {
  await page.goto('/demo/widgets.html');

  await expect(page.getByText('Continue is ready.')).toBeVisible();    // retries for up to 5 s
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
});`,
        py: `from playwright.sync_api import Page, expect

def test_asserts_with_a_retrying_matcher(page: Page):
    page.goto("/demo/widgets.html")

    expect(page.get_by_text("Continue is ready.")).to_be_visible()    # retries for up to 5 s
    expect(page.get_by_role("button", name="Continue")).to_be_enabled()` },
      { type: 'callout', tone: 'warn', title: 'Avoid networkidle', html: ['<code>waitForLoadState(\'networkidle\')</code> (Python: <code>wait_for_load_state("networkidle")</code>) waits for 500 ms without network activity. The docs say plainly not to use it for testing: pages with polling, analytics or websockets never go idle, and pages that do can still be unfinished. Wait for the specific thing you need to see.'] },

      { type: 'h', text: 'Selectors that survive change' },
      { type: 'p', html: 'A locator that matches a different number of elements tomorrow is a flake waiting to happen. Playwright is <b>strict</b> by default: if a locator for an action matches more than one element, it throws instead of guessing. That error is a gift. Read it, then make the locator say what you mean.' },
      { type: 'code', run: true, title: 'strictness', file: { ts: 'strict.mts', py: 'strict.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('heading', { name: 'The Quiet Harbor' }).waitFor();

// Ambiguous: every show card has this button.
try {
  await page.getByRole('button', { name: 'Add to cart' }).click();
} catch (e) {
  console.log('strict mode says:', (e as Error).message.split('\\n')[0]);
}

// Scoped to one card: one match, one meaning.
await page.getByTestId('show-3').getByRole('button', { name: 'Add to cart' }).click();
console.log('cart count:', await page.getByTestId('cart-count').textContent());

await browser.close();`,
        py: `from playwright.sync_api import Error, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("heading", name="The Quiet Harbor").wait_for()

    # Ambiguous: every show card has this button.
    try:
        page.get_by_role("button", name="Add to cart").click()
    except Error as e:
        print("strict mode says:", str(e).splitlines()[0])

    # Scoped to one card: one match, one meaning.
    page.get_by_test_id("show-3").get_by_role("button", name="Add to cart").click()
    print("cart count:", page.get_by_test_id("cart-count").text_content())

    browser.close()` },
      { type: 'table', head: ['Anti-pattern', 'Why it flakes', 'Do this instead'],
        rows: [
          ['<code>waitForTimeout(n)</code> / <code>time.sleep(n)</code>', 'Too short on a slow machine, wasted time on a fast one', 'Let actions auto-wait; assert with <code>expect</code>; wait for a specific response or state'],
          ['<code>networkidle</code>', 'Pages that poll never go idle, and idle does not mean ready', 'Assert on the element or text that proves the page is ready'],
          ['<code>if (await x.isVisible())</code> or <code>expect(await x.isVisible())</code>', 'Reads once, races with rendering', '<code>await expect(x).toBeVisible()</code>, or <code>x.waitFor()</code>'],
          ['<code>div > div:nth-child(3) > button</code>', 'Breaks when markup moves; may match a different element', '<code>getByRole</code>, <code>getByLabel</code>, <code>getByTestId</code>, narrowed with chaining'],
          ['ElementHandles (<code>page.$()</code>)', 'A handle goes stale when the DOM re-renders, and does not retry', 'Locators, which re-query on every use'],
          ['A shared login or record', 'Parallel tests overwrite each other', 'Data per test or per worker; <a href="#/lesson/parallel-isolation">see isolation</a>'],
          ['Real third-party calls', 'Their outage is your red build', 'Mock the edge with <code>page.route</code> or a HAR file (<a href="#/lesson/network">network lesson</a>)'],
          ['Retries as the fix', 'Hides the race and lets the real defect ship', 'Treat every flaky result as a bug to triage'],
        ] },

      { type: 'h', text: 'Retries are a smoke alarm' },
      { type: 'p', html: 'When a test fails and then passes on retry, Playwright reports it as <b>flaky</b>, a third state beside passed and failed. That label is useful only if someone acts on it. Two settings make it impossible to ignore: record a trace on the first retry so the evidence exists, and set <code>failOnFlakyTests</code> so a flaky result still fails the run. Together they say: we tolerate noise for one build, not forever.' },
      { type: 'code', run: true, expectFail: true, title: 'flaky', file: { ts: 'flaky.spec.ts' },
        missing: { py: 'pytest has no built-in retries. With pytest-rerunfailures installed, pytest --reruns 1 reports the same failure-then-pass pattern as RERUN. See the command below.' },
        ts: `import { test, expect } from '@playwright/test';

test('fails on the first attempt only', async ({ page }, testInfo) => {
  await page.goto('/demo/');
  console.log('attempt', testInfo.retry + 1);
  await expect(page.getByRole('heading', { name: 'Upcoming shows' })).toBeVisible();

  // Simulates a race that only sometimes loses.
  expect(testInfo.retry, 'passes only when retried').toBeGreaterThan(0);
});`,
        extra: { ts: { 'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  reporter: [['list']],
  retries: 1,
  failOnFlakyTests: true,        // a pass-on-retry still turns the run red
  use: { baseURL: 'http://localhost:4173', trace: 'on-first-retry' },
});` } },
        note: { ts: 'The summary says <em>1 flaky</em> and the exit code is 1, even though the retry passed. This guide\'s runner always records traces, so open the trace button below; in your project <code>on-first-retry</code> records one only for the retried attempt.' } },
      { type: 'diagram', caption: 'A triage loop that ends in proof, not hope.',
        html: D.timeline([
          { t: 'Reproduce', s: 'Run the one test many times in parallel until it fails: --repeat-each=20 --workers=4.' },
          { t: 'Read the trace', s: 'Open the failing attempt. Find the action that timed out and look at the page snapshot before it.', tone: 'lime' },
          { t: 'Name the family', s: 'Timing, shared state, selector, environment or order? Each has a different fix.' },
          { t: 'Fix the cause', s: 'Replace the guess with a wait Playwright understands, or isolate the data.' },
          { t: 'Prove it', s: 'Stress it again with the same flags. Twenty green runs in a row is evidence; one green run is not.', tone: 'pass', mark: '✓' },
        ]) },
      { type: 'h', text: 'Hunting a flake', level: 3 },
      { type: 'cmd', ts: 'npx playwright test checkout.spec.ts --repeat-each=20 --workers=4   # stress one file\nnpx playwright test --last-failed                                   # only what failed last time\nnpx playwright test --shuffle                                       # random order, prints a seed (1.64)\nnpx playwright test --fail-on-flaky-tests                           # flaky counts as failed', py: 'pip install pytest-repeat pytest-randomly pytest-rerunfailures\npytest tests/test_checkout.py --count=20 -n 4   # stress one file (needs pytest-xdist for -n)\npytest --lf                                    # only what failed last time\npytest -p randomly                             # random order, prints a seed (add -p no:randomly to turn off)\npytest --reruns 1                              # retries; reruns show as RERUN' },
      { type: 'p', html: 'Stressing needs no special tooling. The config below repeats every test six times across three workers. A correct test passes all six; a racy one tends to fail at least once. The Python version does the same with a parametrized test, run one after another here.' },
      { type: 'code', run: true, title: 'stress', file: { ts: 'stress.spec.ts', py: 'test_stress.py' },
        ts: `import { test, expect } from '@playwright/test';

test('the retrying assertion is stable under load', async ({ page }) => {
  await page.goto('/demo/widgets.html');
  await expect(page.getByText('Continue is ready.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
});`,
        extra: { ts: { 'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  reporter: [['list']],
  repeatEach: 6,            // the config form of --repeat-each=6
  workers: 3,
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173' },
});` } },
        py: `import pytest
from playwright.sync_api import Page, expect

@pytest.mark.parametrize("attempt", range(3))   # pytest-repeat does this for you: --count=3
def test_the_retrying_assertion_is_stable(page: Page, attempt):
    page.goto("/demo/widgets.html")
    expect(page.get_by_text("Continue is ready.")).to_be_visible()
    expect(page.get_by_role("button", name="Continue")).to_be_enabled()` },

      { type: 'h', text: 'Quarantine without hiding' },
      { type: 'p', html: 'Sometimes a flake cannot be fixed today. Quarantining it, taking it out of the gating run, is better than letting it wear down trust. Done badly it is just deletion with extra steps. Three rules keep it honest: the test is <b>tagged</b> so it is easy to list, it has an <b>owner and a ticket</b>, and it still <b>runs</b> in a separate non-blocking job so you notice when it heals.' },
      { type: 'code', title: 'quarantine', file: { ts: 'checkout.spec.ts', py: 'test_checkout.py' },
        ts: `import { test, expect } from '@playwright/test';

// Still runs in a nightly job; excluded from the gate with:  npx playwright test -G @quarantine
test('applies a coupon', { tag: '@quarantine' }, async ({ page }) => {
  // ... flaky: TICKET-482, owner: payments team
});

// Known broken: skipped, but visible in every report.
test.fixme('totals update after removing a ticket', async ({ page }) => {
  // ...
});`,
        py: `import pytest

# pytest.ini:  markers = quarantine: flaky, tracked in a ticket
# Gate:   pytest -m "not quarantine"      Nightly:   pytest -m quarantine

@pytest.mark.quarantine
def test_applies_a_coupon(page):
    ...   # flaky: TICKET-482, owner: payments team

@pytest.mark.xfail(reason="totals do not update after removing a ticket (TICKET-501)", strict=True)
def test_totals_update_after_removing_a_ticket(page):
    ...   # strict=True: if it starts passing, the run fails so you remove the mark` },
      { type: 'exercise', title: 'sleepless',
        prompt: 'This test works, but it sleeps for three seconds because someone guessed. Delete the sleep and instead assert that the Continue button is enabled before clicking it. The test should still pass and finish about a second faster.',
        hint: 'Use <code>await expect(button).toBeEnabled()</code> (Python: <code>expect(button).to_be_enabled()</code>) where the sleep was. Keep the click afterwards.',
        file: { ts: 'continue.spec.ts', py: 'test_continue.py' },
        ts: `import { test, expect } from '@playwright/test';

test('continue becomes available', async ({ page }) => {
  await page.goto('/demo/widgets.html');
  await page.waitForTimeout(3000);   // TODO: remove this guess and assert instead
  await page.getByRole('button', { name: 'Continue' }).click();
});`,
        py: `from playwright.sync_api import Page, expect

def test_continue_becomes_available(page: Page):
    page.goto("/demo/widgets.html")
    page.wait_for_timeout(3000)   # TODO: remove this guess and assert instead
    page.get_by_role("button", name="Continue").click()` },
      { type: 'quiz', q: 'A test failed once and passed on the automatic retry. What should you do?',
        options: ['Nothing: it passed, so the build is fine', 'Treat it as a bug report: open the trace of the failed attempt, name the cause, fix it', 'Increase retries to 3 so it is less likely to be seen', 'Add a 2-second sleep before the failing step'],
        answer: 1, why: 'A retry that passes proves a race exists, not that it is gone. The trace from the failed attempt shows what the page looked like when the action timed out. Raising retries or adding sleeps only makes the race rarer, which makes it harder to find.' },
      { type: 'quiz', q: 'Which line is the most likely source of a flake?',
        options: ['<code>await expect(page.getByText(\'Saved\')).toBeVisible()</code>', '<code>expect(await page.getByText(\'Saved\').isVisible()).toBe(true)</code>', '<code>await page.getByRole(\'button\', { name: \'Save\' }).click()</code>', '<code>await expect(page).toHaveURL(/orders/)</code>'],
        answer: 1, why: '<code>isVisible()</code> returns the answer at that instant and never waits, so the assertion races with rendering. The other three retry or auto-wait.' },
    ],
  });

  /* ------------------------------------------------------------------ whats-new */
  SC.lesson({
    id: 'whats-new', level: 'expert', order: 5, minutes: 12,
    title: 'What is new since 1.49',
    summary: 'If you learned Playwright a while ago, the core model has not changed but the toolbox has. A tour of the newer features grouped by what they help with, the AI tooling in plain terms, and the breaking changes to check before you upgrade.',
    goals: ['Spot the newer APIs that replace older workarounds', 'Understand what Test Agents, the MCP server and the CLI actually are', 'Read the breaking-change list before upgrading'],
    blocks: [
      { type: 'p', html: 'Locators, auto-waiting and browser contexts, the ideas in this guide\'s first levels, are the same as they were. What has grown around them is a lot of convenience, better evidence when a test fails, finer control over how a suite runs, and a new family of AI tools. Versions appear as <code>1.xx</code> tags so you can tell what your installed version supports. This guide targets <b>1.66</b> (Chromium 160, Firefox 162, WebKit 27.2).' },
      { type: 'diagram', caption: 'The numbers are minor versions: 49 means 1.49. Not everything is here; this is the path of the ideas that changed how people write tests.',
        html: D.timeline([
          { t: 'ARIA snapshots', s: 'Assert page structure as YAML. Snapshots can live in separate files from 1.50, which also added step timeouts.', mark: '49' },
          { t: 'Locator.describe', s: 'Readable locator names that show up in traces and reports.', mark: '53' },
          { t: 'Test Agents', s: 'Planner, generator and healer definitions for AI coding tools. Console, page-error and request history on the page.', mark: '56', tone: 'lime' },
          { t: 'Screencast, trace CLI, debugger for agents', s: 'Record and annotate videos from code; explore traces and debug tests from the command line.', mark: '59' },
          { t: 'Isolated retries, bundled MCP and CLI', s: 'Choose when retries run. The MCP server and CLI ship inside Playwright.', mark: '62' },
          { t: 'Locator.within and --shuffle', s: 'Compose locators; randomize test order to expose hidden dependencies. Test locks (1.63) gain group-level configuration.', mark: '64' },
          { t: 'Conditional retries, project web servers', s: 'Retry counts that depend on the error; a web server per project; locateOnlyVisible.', mark: '66', tone: 'pass' },
        ]) },

      { type: 'h', text: 'Locators and assertions' },
      { type: 'table', head: ['Feature', 'Since', 'What it gives you', 'Language'],
        rows: [
          ['<code>toMatchAriaSnapshot</code>', '1.49', 'Assert page structure as a YAML template (<a href="#/lesson/visual-aria-a11y">see the visual lesson</a>)', 'TS and Python'],
          ['<code>toHaveAccessibleErrorMessage</code>', '1.50', 'Assert the element\'s <code>aria-errormessage</code> text', 'TS and Python'],
          ['<code>filter({ visible: true })</code>', '1.51', 'Keep only visible matches from a larger set', 'TS and Python'],
          ['<code>toContainClass</code>', '1.52', 'Check one class among many without a regex', 'TS and Python'],
          ['<code>Locator.describe()</code>', '1.53', 'Name a locator; the name shows in traces and reports', 'TS and Python'],
          ['<code>getByRole(..., { description })</code>', '1.60', 'Match the accessible description as well as the name', 'TS and Python'],
          ['<code>Locator.visible</code>', '1.63', 'A locator that matches only visible elements; the recommended replacement for the <code>:visible</code> pseudo-class. In Python it is a <b>property</b>, with no parentheses', 'TS and Python'],
          ['<code>Locator.within()</code>', '1.64', 'Compose two locators: "this button, within that dialog". <code>nth</code> and <code>first</code> resolve inside each parent separately', 'TS and Python'],
          ['<code>locateOnlyVisible</code>', '1.66', 'Make every locator in a test (or context) ignore hidden elements, including <code>first()</code> and <code>nth()</code>', 'TypeScript test option; no Python context option yet'],
        ] },
      { type: 'p', html: 'Here are three of them working together on the practice site: <code>within</code> to click one card\'s button, the web-storage API to read the cart, and <code>visible</code> to count only what a user could see. Note the difference in Python for the last one.' },
      { type: 'code', run: true, title: 'new APIs', file: { ts: 'new_apis.mts', py: 'new_apis.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('heading', { name: 'Seven Minutes Late' }).waitFor();

// Locator.within() (1.64): "this button, within that card".
const addToCart = page.getByRole('button', { name: 'Add to cart' });
const card = page.getByTestId('show-3');
await addToCart.within(card).click();

// Page.localStorage (1.61): read the page's storage without page.evaluate().
console.log('cart in storage:', await page.localStorage.getItem('cart'));

// Locator.visible() (1.63): the cart panel is hidden, so its Clear button drops out.
console.log('all buttons:    ', await page.locator('button').count());
console.log('visible buttons:', await page.locator('button').visible().count());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("heading", name="Seven Minutes Late").wait_for()

    # Locator.within() (1.64): "this button, within that card".
    add_to_cart = page.get_by_role("button", name="Add to cart")
    card = page.get_by_test_id("show-3")
    add_to_cart.within(card).click()

    # Page.local_storage (1.61): read the page's storage without page.evaluate().
    print("cart in storage:", page.local_storage.get_item("cart"))

    # Locator.visible (1.63): a property in Python. The cart panel is hidden, so its Clear button drops out.
    print("all buttons:    ", page.locator("button").count())
    print("visible buttons:", page.locator("button").visible.count())

    browser.close()` },

      { type: 'h', text: 'Seeing what happened' },
      { type: 'p', html: 'A lot of recent work went into evidence: richer traces, reports that point at slow tests, and ways to inspect a page from code. Some of it exists mainly so AI tools can read test results, but humans get the benefit too.' },
      { type: 'table', head: ['Feature', 'Since', 'What it gives you'],
        rows: [
          ['"Copy prompt" on errors', '1.51', 'A button in the HTML report, trace viewer and UI mode that copies the error with context as an LLM prompt'],
          ['Speedboard and Timeline', '1.57, 1.58', 'An HTML report tab listing tests by slowness; a timeline for merged reports'],
          ['<code>Page.consoleMessages()</code>, <code>pageErrors()</code>, <code>requests()</code>', '1.56', 'Recent console output, uncaught errors and network requests, without registering listeners first'],
          ['Aria and screen snapshots in traces', '1.63', '<code>trace: { mode: \'on\', snapshots: { dom: true, aria: true, screen: true } }</code> adds a "Display Aria" view to the trace viewer'],
          ['Trace mode <code>retain-on-failure-and-retries</code>', '1.59', 'Keep traces for failures and retries so a passing and a failing run of one flaky test can be compared'],
          ['<code>test.step</code> timeout, skip, subtitle, params', '1.50, 1.63', 'Per-step time limits and structured step data that reporters and the trace viewer display'],
          ['<code>npx playwright trace</code> and <code>--debug=cli</code>', '1.59', 'Explore a trace and step through a paused test from the command line, designed for coding agents'],
          ['Screencast API', '1.59', '<code>page.screencast</code>: start and stop recordings, show action annotations and chapter titles; <code>fps</code> option and MP4 (Chromium) later'],
          ['<code>tracing.startHar()</code>', '1.60', 'HAR recording as a first-class tracing API, scoped with <code>await using</code> in TypeScript'],
          ['<code>perfetto</code> and <code>failures</code> reporters', '1.63, 1.65', 'A worker timeline file; a reporter that prints only failures and successful retries'],
        ] },
      { type: 'code', run: true, title: 'inspect', file: { ts: 'inspect.mts', py: 'inspect_page.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('heading', { name: 'The Quiet Harbor' }).waitFor();

await page.evaluate(() => console.log('hello from the page'));

// Page.consoleMessages() and Page.requests() (1.56): recent history, no listeners needed.
for (const m of await page.consoleMessages()) console.log('console:', m.text());
for (const r of await page.requests()) console.log(r.method(), new URL(r.url()).pathname);

await browser.close();`,
        py: `from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("heading", name="The Quiet Harbor").wait_for()

    page.evaluate("console.log('hello from the page')")

    # Page.console_messages() and Page.requests() (1.56): recent history, no listeners needed.
    for m in page.console_messages():
        print("console:", m.text)
    for r in page.requests():
        print(r.method, urlparse(r.url).path)

    browser.close()` },
      { type: 'p', html: 'And the screencast, which records a video from code with on-screen action labels and chapter titles. Run it, then use the <b>Watch recording</b> link under the Stage. This replaces the older all-or-nothing <code>recordVideo</code> option when you want control over what is recorded.' },
      { type: 'code', run: true, title: 'screencast', file: { ts: 'tour.mts', py: 'tour.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 650 } });
await page.goto('http://localhost:4173/demo/');

await page.screencast.start({ path: 'tour.webm' });
await page.screencast.showActions({ position: 'top-right' });     // label every action on screen
await page.screencast.showChapter('Pick a genre', { description: 'Filter the list to comedies', duration: 1200 });
await page.getByLabel('Genre').selectOption('Comedy');
await page.getByRole('button', { name: 'Add to cart' }).first().click();
await page.screencast.showChapter('Cart updated', { duration: 1000 });
await page.screencast.stop();

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1000, "height": 650})
    page.goto("http://localhost:4173/demo/")

    page.screencast.start(path="tour.webm")
    page.screencast.show_actions(position="top-right")     # label every action on screen
    page.screencast.show_chapter("Pick a genre", description="Filter the list to comedies", duration=1200)
    page.get_by_label("Genre").select_option("Comedy")
    page.get_by_role("button", name="Add to cart").first.click()
    page.screencast.show_chapter("Cart updated", duration=1000)
    page.screencast.stop()

    browser.close()` },

      { type: 'h', text: 'Running the suite your way' },
      { type: 'p', html: 'These are test-runner (TypeScript) features. Several have pytest counterparts through plugins, noted in the <a href="#/lesson/parallel-isolation">parallelism</a> and <a href="#/lesson/ci-reporting">CI</a> lessons.' },
      { type: 'table', head: ['Feature', 'Since', 'What it does'],
        rows: [
          ['<code>failOnFlakyTests</code> / <code>--fail-on-flaky-tests</code>', '1.52', 'A test that passes only on retry still fails the run'],
          ['<code>TestProject.workers</code>', '1.52', 'A worker limit per project'],
          ['<code>webServer.wait</code>', '1.57', 'Wait for a regex in the server\'s output; named capture groups become environment variables (handy for random ports)'],
          ['<code>test.abort()</code>', '1.60', 'Abort the current test from a fixture, hook or route handler with a message'],
          ['<code>retryStrategy</code>', '1.62', '<code>immediate</code>, <code>deferred</code> or <code>isolated</code>: when retries run'],
          ['Test locks, <code>-exclusive-</code>', '1.63, 1.65', 'Named locks so tests sharing a resource never overlap; one built-in lock runs a test alone'],
          ['<code>default: false</code> on a project, <code>--shuffle</code>', '1.64', 'Keep rarely used browsers configured but off by default; randomize order and print a seed to reproduce it'],
          ['<code>retries</code> as a list of rules', '1.66', 'Different counts depending on the error message, such as extra retries for a browser crash'],
          ['Project-level <code>webServer</code>', '1.66', 'Start a server only when its project (or a dependent) is selected'],
          ['Run under Bun', '1.65', '<code>bunx --bun playwright test</code>. Differences: no watch mode, no async stack frames, console output missing from traces'],
          ['<code>AbortSignal</code> on actions and assertions', '1.62', 'Cancel a long wait from outside with a <code>signal</code> option'],
          ['Component tests: stories and galleries', '1.62', 'The component-testing model moved to stories mounted by id; the older experimental packages are no longer updated'],
        ] },

      { type: 'h', text: 'Browser and state APIs' },
      { type: 'table', head: ['Feature', 'Since', 'Why you might want it'],
        rows: [
          ['<code>storageState</code> with <code>indexedDB</code> / <code>opfs</code>', '1.51, 1.63', 'Save and restore apps (Firebase auth, for one) that keep their login in IndexedDB or the origin private file system'],
          ['<code>context.setStorageState()</code>', '1.59', 'Replace cookies, storage and IndexedDB on an existing context instead of creating a new one'],
          ['<code>Page.localStorage</code>, <code>sessionStorage</code>', '1.61', 'A typed API for reading and writing storage in the current origin'],
          ['WebAuthn passkeys: <code>context.credentials</code>', '1.61', 'A virtual authenticator that answers passkey ceremonies, in every browser, with no hardware key'],
          ['<code>Locator.drop()</code>', '1.60', 'Simulate files or clipboard-like data dropped from outside the page onto an element'],
          ['<code>APIRequestContext</code> cookie methods', '1.64', '<code>addCookies</code>, <code>cookies</code> and <code>clearCookies</code> on the request context'],
          ['<code>await using</code> disposables', '1.59', 'TypeScript only: routes, init scripts, pages and HAR recordings clean themselves up at the end of a block'],
          ['<code>page.webmcp</code>', '1.64', 'Experimental: list and call tools that a page registers through the WebMCP browser API'],
        ] },

      { type: 'h', text: 'AI and Playwright, in plain terms' },
      { type: 'p', html: 'There are three separate things, and they are often blurred together. None is required to write or run Playwright tests; all are optional helpers.' },
      { type: 'cards', items: [
        { title: '1. The MCP server', html: 'A Model Context Protocol server that lets an AI client (an editor, a chat tool, a coding agent) control a browser through Playwright. It works from <b>accessibility snapshots</b>, text with element references, rather than screenshots, so it needs no vision model. Language-neutral: it does not care how your tests are written.' },
        { title: '2. The CLI for agents', html: '<code>playwright-cli</code>, bundled since 1.62 as <code>npx playwright cli</code>. Short commands instead of large tool schemas. The MCP project suggests coding agents may prefer it because it is more token-efficient. <code>npx playwright trace</code> and <code>--debug=cli</code> (1.59) are in the same family.' },
        { title: '3. Test Agents', html: 'Three agent definitions for the TypeScript test runner: a <b>planner</b>, a <b>generator</b> and a <b>healer</b>. They are instructions plus MCP tools that you hand to an AI coding tool, not a separate product.' },
      ] },
      { type: 'diagram', caption: 'Test Agents work as a loop you drive from your AI tool. Each step leaves a file you can read and edit.',
        html: D.flow({ loop: 'the healer replays failures, inspects the page and patches, until the test passes or its guardrails stop it', nodes: [
          { t: 'Planner', s: 'Explores the app from a seed test and writes a Markdown plan in specs/', tone: 'info' },
          { t: 'Generator', s: 'Turns the plan into Playwright Test files in tests/, verifying locators live', tone: 'lime' },
          { t: 'Healer', s: 'Runs the suite, and for each failure proposes a locator, wait or data fix', tone: 'pass' },
        ] }) },
      { type: 'cmd', ts: 'npx playwright init-agents --loop=claude       # also: vscode, codex, opencode\nnpx playwright mcp                               # the bundled MCP server (1.62)\nclaude mcp add playwright npx @playwright/mcp@latest', py: '# Test Agents are documented for the TypeScript test runner:\n#   npx playwright init-agents --loop=claude\n# The MCP server and CLI work with any language:\nnpx @playwright/mcp@latest\nclaude mcp add playwright npx @playwright/mcp@latest' },
      { type: 'code', title: 'MCP client config', file: { ts: 'MCP settings (JSON)', py: 'MCP settings (JSON)' },
        ts: `{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}`,
        py: `{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}`,
        note: { ts: 'This is the standard configuration that works in most MCP clients. Add flags to <code>args</code> such as <code>--headless</code>, <code>--browser</code> or <code>--isolated</code> (profile kept in memory). The server needs Node.js.', py: 'This is the standard configuration that works in most MCP clients. Add flags to <code>args</code> such as <code>--headless</code>, <code>--browser</code> or <code>--isolated</code> (profile kept in memory). The server needs Node.js.' } },
      { type: 'callout', tone: 'warn', title: 'Generated tests are drafts', html: ['An agent that "verifies selectors live" still writes tests you did not read. Review every locator and assertion the way you would a colleague\'s pull request, and run the result through the same gates as any test: stress it, run it in parallel, keep it off the blocking path until it has been stable for a while.'] },

      { type: 'h', text: 'Before you upgrade' },
      { type: 'p', html: 'Every release lists breaking changes. These are the ones, from 1.49 to 1.66, most likely to affect a working suite. Skim the table, then search your repo for the keywords in the right-hand column.' },
      { type: 'table', head: ['Since', 'What changed', 'What to do', 'Affects'],
        rows: [
          ['1.66', 'Aria snapshots include <code>[required]</code>; <code>&lt;option&gt;</code> names use their <code>label</code> attribute', 'Regenerate stored ARIA snapshots and review the diff', 'All'],
          ['1.66', 'Cookies added with a <code>url</code> use the RFC 6265 default path: <code>/api/login</code> gives path <code>/api</code>', 'Set <code>path</code> and <code>domain</code> explicitly when scope matters', 'All'],
          ['1.66', '<code>Locator.waitForFunction</code> now awaits a promise returned by the predicate', 'Check async predicates: one that resolves to <code>false</code> now keeps waiting', 'All'],
          ['1.65', '<b>Node.js 20 is no longer tested</b>', 'Use Node.js 22, 24 or 26', 'TypeScript'],
          ['1.65', 'TypeScript class fields follow <code>useDefineForClassFields</code>; page-object fields that read a constructor parameter property now throw', 'Initialize locators in the constructor (see the example below)', 'TypeScript'],
          ['1.65', 'Actions wait for the element to be not inert', 'An action on an element with the <code>inert</code> attribute now times out', 'All'],
          ['1.65', 'A sharded run fails with "No tests found" when no tests match in <em>any</em> shard', 'Pass <code>--pass-with-no-tests</code> if that is expected', 'TypeScript'],
          ['1.65', 'Text the browser does not render (unslotted text, closed <code>&lt;details&gt;</code>) is excluded from accessible names and snapshots', 'Re-check <code>getByRole</code> names and ARIA snapshots', 'All'],
          ['1.65', 'Cookie matching follows RFC 6265; request <code>params</code> are appended to the URL\'s query; JSON string bodies are serialized differently; proxy credentials are no longer sent to websites', 'Re-run API tests that use cookies, raw JSON strings or proxies', 'All'],
          ['1.64', '<code>screen</code> is forwarded from device descriptors; elements in hidden iframes count as hidden', 'Opt out of <code>screen</code> with <code>screen: undefined</code>; re-check visibility assertions inside frames', 'All'],
          ['1.64', '<code>--update-snapshots=missing</code> passes the run; the unnamed default is now called <code>default</code> and still fails when it writes', 'No action unless CI relied on the old behavior', 'TypeScript'],
          ['1.59', 'The JUnit reporter reports some failures as <code>&lt;error&gt;</code> instead of <code>&lt;failure&gt;</code>', 'Update any dashboard that parses the XML', 'TypeScript'],
          ['1.57', '<code>page.accessibility</code> was removed after three years deprecated', 'Use axe (<a href="#/lesson/visual-aria-a11y">see the previous lesson</a>) or ARIA snapshots', 'All'],
          ['1.52', 'URL globs in <code>page.route</code> no longer support <code>?</code> and <code>[]</code>; <code>route.continue</code> ignores a <code>Cookie</code> header override', 'Use a regular expression; set cookies with <code>addCookies</code>', 'All'],
          ['1.50', '<code>updateSnapshots: \'all\'</code> now rewrites everything; <code>toBeEditable</code> throws on non-editable elements', 'Use <code>\'changed\'</code> for the old behavior', 'TypeScript'],
        ] },
      { type: 'code', title: 'page object gotcha', file: { ts: 'login-page.ts' },
        missing: { py: 'Python classes assign attributes in __init__, so there is no equivalent trap.' },
        ts: `import type { Locator, Page } from '@playwright/test';

// Breaks on 1.65+ (ES2022 targets, or no target set): the field initializer runs
// BEFORE the constructor assigns this.page, so this.page is undefined.
class BrokenLoginPage {
  readonly submit = this.page.getByRole('button', { name: 'Sign in' });
  constructor(private readonly page: Page) {}
}

// Works on every version: build locators in the constructor.
class LoginPage {
  readonly submit: Locator;
  constructor(private readonly page: Page) {
    this.submit = page.getByRole('button', { name: 'Sign in' });
  }
}` },
      { type: 'p', html: 'Removed or dropped, less likely to bite but worth knowing:' },
      { type: 'table', head: ['Since', 'Removed or no longer supported'],
        rows: [
          ['1.49', 'The <code>chrome</code> and <code>msedge</code> channels switched to the new headless mode (re-check snapshots and PDF/extension tests)'],
          ['1.54', 'Node.js 16; the <code>-gv</code> flag (use <code>--grep-invert</code> or <code>-G</code>); <code>npx playwright open</code> no longer starts the recorder (use <code>codegen</code>)'],
          ['1.55, 1.56', 'Chromium extension manifest v2; <code>BrowserContext.backgroundPage</code> deprecated'],
          ['1.57', 'Playwright runs on Chrome for Testing builds instead of plain Chromium (no functional change expected)'],
          ['1.58', '<code>_react</code> and <code>_vue</code> selectors, the <code>:light</code> suffix, and the <code>devtools</code> launch option (use <code>args: [\'--auto-open-devtools-for-tabs\']</code>)'],
          ['1.60', 'Long-deprecated APIs: <code>Locator.ariaRef()</code>, the <code>handle</code> option of <code>exposeBinding</code>, the <code>logger</code> option, the <code>videosPath</code> and <code>videoSize</code> context options'],
          ['1.58 to 1.63', 'Platform support dropped: WebKit on macOS 13 and 14, Debian 11, Ubuntu 20.04'],
          ['1.59, 1.63', '<code>@playwright/experimental-ct-svelte</code> removed; the React and Vue experimental component packages are no longer updated'],
        ] },
      { type: 'quiz', q: 'Which Test Agent repairs a failing test, and what does it work from?',
        options: ['The planner, from a Markdown spec', 'The generator, from a seed test', 'The healer: it replays the failing steps, inspects the page, and patches the test', 'None; agents only create new tests'],
        answer: 2, why: 'The healer takes a failing test, re-runs the steps, looks at the current UI to find equivalent elements, suggests a patch such as a new locator or wait, and repeats until it passes or its guardrails stop it. If it concludes the feature is broken it skips the test instead of "fixing" it.' },
      { type: 'quiz', q: 'After upgrading to 1.65, a page object throws <em>Cannot read properties of undefined (reading \'getByRole\')</em> from a field initializer. What is the fix?',
        options: ['Downgrade Playwright', 'Create the locator inside the constructor, after this.page is assigned', 'Add await before the locator', 'Use CSS selectors instead of getByRole'],
        answer: 1, why: 'Field initializers now run before constructor parameter properties are assigned, matching how <code>tsc</code> behaves for ES2022 targets. Assigning in the constructor works on every version; the alternative is <code>"useDefineForClassFields": false</code> in <code>tsconfig.json</code>.' },
    ],
  });

  /* ------------------------------------------------------------------ capstone */
  SC.lesson({
    id: 'capstone', level: 'expert', order: 6, minutes: 15,
    title: 'Architect a test framework',
    summary: 'Tie everything together. A blueprint of layers, folders and conventions that keeps a suite readable at 500 tests, then a hands-on challenge: sign in through the API, book tickets through the UI, and verify both layers agree.',
    goals: ['Arrange tests, page objects, fixtures and config into clear layers', 'Choose conventions for environments, tags and review', 'Build a complete API-plus-UI test with a reference solution to compare'],
    blocks: [
      { type: 'p', html: 'You now know every part: locators, assertions, fixtures, page objects, auth, network control, parallelism, CI. A framework is not more code. It is <b>agreements about where things live and what may know about what</b>. Without them, a suite of 500 tests turns into 500 small decisions about selectors, waits and setup, and each person decides differently.' },
      { type: 'h', text: 'Layers, and who may depend on whom' },
      { type: 'diagram', caption: 'Dependencies point downward only. Tests know page objects and fixtures; page objects know locators, not tests; nothing below ever imports a test.',
        html: D.layers([
          { label: 'Tests', items: [{ t: 'Specs', s: 'Read like user stories. No selectors, no sleeps, no setup details.', tone: 'lime' }] },
          { label: 'Screens', items: [{ t: 'Page and component objects', s: 'Locators and user-level actions for one screen: addToCart(), placeOrder().', tone: 'pine' }] },
          { label: 'Wiring', items: [{ t: 'Fixtures', s: 'Set-up and tear-down handed to tests: a signed-in page, test data, the page objects.', tone: 'pine' }] },
          { label: 'Settings', items: [{ t: 'Config and environment', s: 'baseURL, projects, timeouts, reporters, and where secrets come from.', tone: 'info' }] },
          { label: 'Plumbing', items: [{ t: 'API clients and data factories', s: 'Fast setup and verification without a browser.' }, { t: 'Utilities', s: 'Small helpers: dates, ids, file paths.' }] },
        ]) },
      { type: 'callout', tone: 'tip', title: 'Where assertions live', html: ['Keep <code>expect</code> in the tests. A page object that asserts on its own makes every test that uses it pass or fail for reasons the test does not show. Let page objects expose <em>locators</em> and <em>actions</em>; let the test say what must be true.'] },
      { type: 'h', text: 'A folder layout to start from' },
      { type: 'diagram', caption: 'File names are shown for TypeScript first, then Python. The shape is the same in both.',
        html: D.tree({ t: 'repo/', s: 'one repository, one test project', tone: 'lime', children: [
          { t: 'tests/', s: 'specs by feature: checkout.spec.ts, test_checkout.py', tone: 'pine' },
          { t: 'pages/', s: 'page and component objects: shows-page.ts, shows_page.py', tone: 'pine' },
          { t: 'fixtures', s: 'fixtures.ts, or conftest.py: signed-in page, objects, data', tone: 'pine' },
          { t: 'api/', s: 'typed clients for setup and checks: orders-api.ts, orders_api.py' },
          { t: 'data/', s: 'factories and static fixtures. Never real customer data' },
          { t: 'playwright.config.ts, pytest.ini', s: 'projects, baseURL, timeouts, reporters', tone: 'info' },
          { t: '.env.example', s: 'documents every variable; the real .env is git-ignored', tone: 'info' },
          { t: '.github/workflows/', s: 'CI, as in the previous lesson' },
        ] }) },
      { type: 'h', text: 'Conventions worth writing down' },
      { type: 'list', ordered: true, items: [
        '<b>Tests describe behavior.</b> Name them like requirements: "a signed-in patron can book premium seats", not "test checkout 3".',
        '<b>One test, one reason to fail.</b> Independent, runnable alone, in any order, in parallel (<a href="#/lesson/parallel-isolation">isolation</a>).',
        '<b>Locators by meaning.</b> Role, label and test id first; CSS chains and positions last; no sleeps (<a href="#/lesson/flakiness">flakiness</a>).',
        '<b>Set up through the API, verify through the UI.</b> Use the browser for the behavior under test and the fast path for everything before it (<a href="#/lesson/auth-state">auth</a>, <a href="#/lesson/api-testing">API testing</a>).',
        '<b>Fixtures own teardown.</b> Whatever a test creates, the fixture that created it removes.',
        '<b>Secrets stay out of the repo.</b> They come from the environment; artifacts are treated as sensitive.',
        '<b>Automate the rules.</b> Type-check (<code>tsc --noEmit</code>, or a Python type checker), lint with a Playwright rule set such as <code>eslint-plugin-playwright</code>, and run <code>forbidOnly</code> in CI.',
      ] },
      { type: 'h', text: 'Environments and secrets' },
      { type: 'p', html: 'The same suite should point at local, staging or a preview deployment by changing <em>one value</em>. Read the target and credentials from the environment, and load a git-ignored file for local development.' },
      { type: 'code', title: 'environments', file: { ts: 'playwright.config.ts', py: 'conftest.py' },
        ts: `import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';                                 // npm i -D dotenv

dotenv.config({ path: process.env.ENV_FILE ?? '.env' });     // .env.local, .env.staging, ...

export default defineConfig({
  testDir: './tests',
  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },
  projects: [
    { name: 'smoke', grep: /@smoke/, use: { ...devices['Desktop Chrome'] } },
    { name: 'regression', grepInvert: /@smoke/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', grep: /@mobile/, use: { ...devices['Pixel 7'] } },
  ],
});`,
        py: `import os

import pytest
from dotenv import load_dotenv                     # pip install python-dotenv

load_dotenv(os.environ.get("ENV_FILE", ".env"))    # .env.local, .env.staging, ...

@pytest.fixture(scope="session")
def base_url():
    # pytest-playwright uses this fixture, so page.goto("/path") just works.
    return os.environ["BASE_URL"]

@pytest.fixture(scope="session")
def credentials():
    return {"email": os.environ["TEST_USER"], "password": os.environ["TEST_PASSWORD"]}` },
      { type: 'h', text: 'Tags and test selection' },
      { type: 'p', html: 'Not every test belongs in every run. Tags give you tiers, and the tiers map to when each one runs.' },
      { type: 'table', head: ['Tier', 'Runs', 'Budget', 'Contains'],
        rows: [
          ['<b>Smoke</b> (<code>@smoke</code>)', 'Every push and pull request', 'A few minutes', 'The handful of journeys that must never break: sign in, search, buy'],
          ['<b>Regression</b>', 'Nightly, and before a release', 'As long as it takes, sharded', 'Everything else, including edge cases and multi-browser runs'],
          ['<b>Quarantine</b> (<code>@quarantine</code>)', 'Nightly, non-blocking', 'n/a', 'Flaky tests with an owner and a ticket (<a href="#/lesson/flakiness">flakiness</a>)'],
          ['<b>Visual and accessibility</b>', 'On pull requests that touch UI', 'Short, in the Docker image', 'Screenshot baselines, ARIA snapshots, axe scans (<a href="#/lesson/visual-aria-a11y">previous lesson</a>)'],
        ] },
      { type: 'cmd', ts: 'npx playwright test --grep @smoke\nnpx playwright test --project=regression --shard=1/4\nnpx playwright test -G @quarantine', py: 'pytest -m smoke\npytest -m "not smoke and not quarantine" -n auto\npytest -m "not quarantine"' },
      { type: 'h', text: 'A review checklist' },
      { type: 'table', head: ['Ask', 'Look for'],
        rows: [
          ['Does it fail for the right reason?', 'Break the feature on purpose and watch the test fail with a useful message. A test you have never seen fail proves little.'],
          ['Can it run alone, shuffled and in parallel?', 'No shared variables, no dependence on another test\'s data. Try <code>--repeat-each</code> and <code>--shuffle</code>.'],
          ['Is the setup the fast path?', 'Login, data and state through fixtures or the API, not through forms the test is not about.'],
          ['Are the locators meaningful?', 'Roles, labels and test ids. No <code>nth-child</code> chains, no text that marketing will reword.'],
          ['Any waiting by guesswork?', 'No <code>waitForTimeout</code>, no one-shot <code>isVisible()</code> inside an assertion.'],
          ['Does it clean up after itself?', 'Records created are removed by the fixture that created them.'],
          ['Can someone diagnose a failure at 2 a.m.?', 'A behavior-style name, traces on retry, and steps or comments that explain intent.'],
        ] },

      { type: 'h', text: 'Capstone challenge' },
      { type: 'p', html: 'Build one test that crosses both layers. A patron <b>signs in through the API</b>, <b>adds a show to the cart through the UI</b>, <b>checks out</b> with premium seats, and the test proves that what the page shows is what the server decided. The practice site has no order-lookup endpoint, so "verify through the API" means two things: the order id on the page must equal the id in the real <code>POST /api/orders</code> response, and the total must match a price read from <code>GET /api/shows</code>.' },
      { type: 'diagram', caption: 'API for speed and ground truth, UI for the behavior under test.',
        html: D.flow({ nodes: [
          { t: 'API: sign in', s: 'POST /api/login through page.request, so the browser is signed in', tone: 'info' },
          { t: 'UI: add to cart', s: 'Find the show card, press Add to cart', tone: 'lime' },
          { t: 'UI: check out', s: 'Fill the form, 3 premium tickets, accept terms, Place order', tone: 'lime' },
          { t: 'Compare', s: 'Page shows the order id and total the API returned', tone: 'pass' },
        ] }) },
      { type: 'exercise', title: 'capstone',
        prompt: 'Finish the test. Step 1 is done. Add steps 2 to 5 from the TODO comments. For the response, start listening <em>before</em> the click that triggers it. Stuck? The reference solution is right below; try each step on your own first.',
        hint: 'Show cards are articles: <code>getByRole(\'article\').filter({ has: heading })</code>. The order confirmation has <code>data-testid="order-id"</code>. Premium costs $20 more per ticket, so 3 tickets to a $65 show total 3 x 85 = $255. In Python use <code>with page.expect_response("**/api/orders") as info:</code>.',
        file: { ts: 'order.spec.ts', py: 'test_order.py' },
        ts: `import { test, expect } from '@playwright/test';

test('book premium tickets after signing in through the API', async ({ page }) => {
  // 1. Sign in through the API. page.request shares cookies with the page.
  const login = await page.request.post('/api/login', {
    data: { email: 'demo@playhouse.test', password: 'stage123' },
  });
  expect(login.ok()).toBeTruthy();

  // TODO 2. Open /demo/ and add "Lanterns over Delft" to the cart through the UI.
  // TODO 3. Open /demo/checkout.html and place an order for 3 premium tickets.
  // TODO 4. Assert the confirmation shows the order id returned by POST /api/orders.
  // TODO 5. Assert the total equals tickets x (price + 20), with the price read from GET /api/shows.
});`,
        py: `from playwright.sync_api import Page, expect

def test_book_premium_tickets_after_signing_in_through_the_api(page: Page):
    # 1. Sign in through the API. page.request shares cookies with the page.
    login = page.request.post("/api/login", data={"email": "demo@playhouse.test", "password": "stage123"})
    assert login.ok

    # TODO 2. Open /demo/ and add "Lanterns over Delft" to the cart through the UI.
    # TODO 3. Open /demo/checkout.html and place an order for 3 premium tickets.
    # TODO 4. Assert the confirmation shows the order id returned by POST /api/orders.
    # TODO 5. Assert the total equals tickets x (price + 20), with the price read from GET /api/shows.` },
      { type: 'p', html: 'Here is one complete answer, arranged the way the blueprint suggests. The page objects hold the locators, the fixtures do the API sign-in and hand everything to the test, and the test reads like the story above.' },
      { type: 'code', run: true, title: 'Reference solution',
        ts: `import { test, expect } from './fixtures';

test('book premium tickets after signing in through the API', async ({ signedIn, shows, checkout }) => {
  // Ground truth from the API: who we are, and what the show costs.
  const me = await (await signedIn.request.get('/api/me')).json();
  expect(me.email).toBe('demo@playhouse.test');
  const catalog = (await (await signedIn.request.get('/api/shows?delay=0')).json()).shows;
  const show = catalog.find((s: { title: string }) => s.title === 'Lanterns over Delft');

  // The behavior under test, through the UI.
  await shows.open();
  await shows.addToCart(show.title);
  await checkout.open();

  const orderResponse = signedIn.waitForResponse('**/api/orders');   // listen BEFORE the click
  await checkout.placeOrder({ name: 'Ada Lovelace', email: me.email, tickets: 3, premium: true });
  const order = await (await orderResponse).json();

  // The page and the server must agree.
  await expect(checkout.orderId).toHaveText(order.id);
  expect(order.total).toBe(3 * (show.price + 20));
  await expect(signedIn.locator('#confirmation')).toContainText('Total $' + order.total);
});`,
        extra: { ts: {
          'fixtures.ts': `import { test as base, expect, type Page } from '@playwright/test';
import { ShowsPage } from './pages/shows-page';
import { CheckoutPage } from './pages/checkout-page';

type Fixtures = { signedIn: Page; shows: ShowsPage; checkout: CheckoutPage };

export const test = base.extend<Fixtures>({
  // Sign in through the API so tests that are not about login never touch the login form.
  signedIn: async ({ page }, use) => {
    const res = await page.request.post('/api/login', {
      data: { email: 'demo@playhouse.test', password: 'stage123' },
    });
    expect(res.ok()).toBeTruthy();
    await use(page);
  },
  shows: async ({ signedIn }, use) => { await use(new ShowsPage(signedIn)); },
  checkout: async ({ signedIn }, use) => { await use(new CheckoutPage(signedIn)); },
});

export { expect };`,
          'pages/shows-page.ts': `import type { Page } from '@playwright/test';

export class ShowsPage {
  constructor(private readonly page: Page) {}

  async open() {
    await this.page.goto('/demo/');
  }

  async addToCart(title: string) {
    const card = this.page.getByRole('article').filter({ has: this.page.getByRole('heading', { name: title }) });
    await card.getByRole('button', { name: 'Add to cart' }).click();
  }
}`,
          'pages/checkout-page.ts': `import type { Locator, Page } from '@playwright/test';

export class CheckoutPage {
  readonly orderId: Locator;

  constructor(private readonly page: Page) {
    this.orderId = page.getByTestId('order-id');          // built in the constructor: safe on every version
  }

  async open() {
    await this.page.goto('/demo/checkout.html');
  }

  async placeOrder(o: { name: string; email: string; tickets: number; premium: boolean }) {
    await this.page.getByLabel('Full name').fill(o.name);
    await this.page.getByLabel('Email address').fill(o.email);
    await this.page.getByLabel('Tickets').fill(String(o.tickets));
    if (o.premium) await this.page.getByLabel('Premium').check();
    await this.page.getByLabel('I accept the terms and conditions').check();
    await this.page.getByRole('button', { name: 'Place order' }).click();
  }
}` },
          py: {
            'conftest.py': `import pytest
from playwright.sync_api import Page

from pages.checkout_page import CheckoutPage
from pages.shows_page import ShowsPage


@pytest.fixture
def signed_in(page: Page) -> Page:
    # Sign in through the API so tests that are not about login never touch the login form.
    res = page.request.post("/api/login", data={"email": "demo@playhouse.test", "password": "stage123"})
    assert res.ok
    return page


@pytest.fixture
def shows(signed_in: Page) -> ShowsPage:
    return ShowsPage(signed_in)


@pytest.fixture
def checkout(signed_in: Page) -> CheckoutPage:
    return CheckoutPage(signed_in)
`,
            'pages/__init__.py': '',
            'pages/shows_page.py': `from playwright.sync_api import Page


class ShowsPage:
    def __init__(self, page: Page):
        self.page = page

    def open(self):
        self.page.goto("/demo/")

    def add_to_cart(self, title: str):
        card = self.page.get_by_role("article").filter(has=self.page.get_by_role("heading", name=title))
        card.get_by_role("button", name="Add to cart").click()
`,
            'pages/checkout_page.py': `from playwright.sync_api import Page


class CheckoutPage:
    def __init__(self, page: Page):
        self.page = page
        self.order_id = page.get_by_test_id("order-id")

    def open(self):
        self.page.goto("/demo/checkout.html")

    def place_order(self, name: str, email: str, tickets: int, premium: bool):
        self.page.get_by_label("Full name").fill(name)
        self.page.get_by_label("Email address").fill(email)
        self.page.get_by_label("Tickets").fill(str(tickets))
        if premium:
            self.page.get_by_label("Premium").check()
        self.page.get_by_label("I accept the terms and conditions").check()
        self.page.get_by_role("button", name="Place order").click()
`,
          },
        },
        py: `from playwright.sync_api import expect


def test_book_premium_tickets_after_signing_in_through_the_api(signed_in, shows, checkout):
    # Ground truth from the API: who we are, and what the show costs.
    me = signed_in.request.get("/api/me").json()
    assert me["email"] == "demo@playhouse.test"
    catalog = signed_in.request.get("/api/shows?delay=0").json()["shows"]
    show = next(s for s in catalog if s["title"] == "Lanterns over Delft")

    # The behavior under test, through the UI.
    shows.open()
    shows.add_to_cart(show["title"])
    checkout.open()

    with signed_in.expect_response("**/api/orders") as response_info:   # listen BEFORE the click
        checkout.place_order(name="Ada Lovelace", email=me["email"], tickets=3, premium=True)
    order = response_info.value.json()

    # The page and the server must agree.
    expect(checkout.order_id).to_have_text(order["id"])
    assert order["total"] == 3 * (show["price"] + 20)
    expect(signed_in.locator("#confirmation")).to_contain_text("Total $" + str(order["total"]))`,
        note: { ts: 'Open the extra files below the code to see the fixtures and page objects this run uses. Note that the page object builds its locator in the constructor, which avoids the field-initializer trap from the previous lesson.', py: 'The fixtures live in <code>conftest.py</code>, which pytest loads automatically; the page objects are in <code>pages/</code>. Open the extra files below the code to read them.' } },
      { type: 'quiz', q: 'In the layered blueprint, which of these is a mistake?',
        options: ['A fixture that creates a page object and hands it to a test', 'A page object that calls expect() to assert what the page should show', 'A test that reads a price from the API before checking the UI', 'A config file that reads BASE_URL from the environment'],
        answer: 1, why: 'Assertions belong in tests so each test states what must be true. A page object that asserts hides the expectation inside shared code and couples every test that uses it.' },
      { type: 'quiz', q: 'Why does the reference solution call <code>waitForResponse</code> before clicking Place order, and not after?',
        options: ['Playwright requires it to be the first line of a test', 'The response may arrive before the wait starts, so the listener must exist before the click', 'It makes the click faster', 'The click would be skipped otherwise'],
        answer: 1, why: 'If you start waiting after the click, a fast response can already be gone. Create the promise (or open the <code>with</code> block in Python) first, trigger the action, then read the result.' },

      { type: 'h', text: 'Where to go next' },
      { type: 'p', html: 'You have the whole path now. Keep these within reach as you build your own suite:' },
      { type: 'cards', items: [
        { title: 'Official docs', html: '<a href="https://playwright.dev/docs/intro" target="_blank" rel="noopener">playwright.dev/docs</a> for TypeScript and <a href="https://playwright.dev/python/docs/intro" target="_blank" rel="noopener">playwright.dev/python</a> for Python. The <a href="https://playwright.dev/docs/best-practices" target="_blank" rel="noopener">best practices</a> page is short and worth rereading each quarter.' },
        { title: 'Release notes', html: 'Read <a href="https://playwright.dev/docs/release-notes" target="_blank" rel="noopener">every release\'s notes</a> before upgrading, especially the breaking-changes sections. Pin versions in CI and upgrade deliberately.' },
        { title: 'Source and issues', html: '<a href="https://github.com/microsoft/playwright" target="_blank" rel="noopener">microsoft/playwright</a> for the core, <a href="https://github.com/microsoft/playwright-python" target="_blank" rel="noopener">playwright-python</a> and <a href="https://github.com/microsoft/playwright-pytest" target="_blank" rel="noopener">playwright-pytest</a> for the Python pieces. Search issues before filing one; maintainers answer well-reproduced bugs.' },
        { title: 'Trace viewer online', html: '<a href="https://trace.playwright.dev" target="_blank" rel="noopener">trace.playwright.dev</a> opens a trace zip in the browser, with nothing to install. Handy for CI artifacts.' },
        { title: 'AI tooling', html: '<a href="https://github.com/microsoft/playwright-mcp" target="_blank" rel="noopener">microsoft/playwright-mcp</a> documents the MCP server and its options, and the CLI with skills.' },
        { title: 'Community', html: 'The Playwright Discord and Stack Overflow are linked from the footer of playwright.dev. Bring a trace and a minimal reproduction and you will get better answers faster.' },
      ] },
    ],
  });
})();
