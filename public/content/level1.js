// Level 1 — First steps.
(() => {
  const SC = window.Stagecraft; const D = window.D;
  const yes = (t = 'Yes') => `<span class="yes">${t}</span>`;
  const no = (t = 'No') => `<span class="no">${t}</span>`;
  const part = (t) => `<span class="part">${t}</span>`;

  /* ------------------------------------------------------------------ what-is-playwright */
  SC.lesson({
    id: 'what-is-playwright', level: 'start', order: 1, minutes: 8,
    title: 'What Playwright is',
    summary: 'Playwright drives real browsers from code. Learn the three pieces people mean by the name, how a script reaches a browser, and which language to start with.',
    goals: ['Tell the library, the test runner and pytest-playwright apart', 'Explain browser, context and page', 'Pick TypeScript or Python with open eyes'],
    blocks: [
      { type: 'p', html: 'Playwright is an open-source tool from Microsoft that controls Chromium, Firefox and WebKit from code. You describe what a user does (open a page, click a button, read some text) and Playwright does it in a real browser, then reports what happened. People use it to test web apps, but it is just as good for scraping, screenshots and automating chores.' },
      { type: 'h', text: 'Three things share one name' },
      { type: 'p', html: '"Playwright" can mean any of three layers. Mixing them up is the most common source of confusion in tutorials, so name them early.' },
      { type: 'cards', items: [
        { title: '1. The library', html: 'The automation API: <code>chromium.launch()</code>, <code>page.goto()</code>, locators, network control. Available for TypeScript/JavaScript, Python, Java and .NET. It has no opinion about tests.' },
        { title: '2. The test runner (TypeScript)', html: '<code>@playwright/test</code>. Adds <code>test()</code> and <code>expect()</code>, parallel workers, retries, projects, reports, traces and UI mode on top of the library.' },
        { title: '3. pytest-playwright (Python)', html: 'A pytest plugin that hands your tests a ready-made <code>page</code> fixture and adds flags such as <code>--headed</code> and <code>--browser</code>. Pytest provides the runner.' },
      ] },
      { type: 'h', text: 'How a script reaches a browser' },
      { type: 'diagram', caption: 'Every language binding is a thin client over the same driver, which is why a Python script and a TypeScript script behave identically against the same page.',
        html: D.layers([
          { label: 'Your code', items: [{ t: 'TypeScript', tone: 'pine' }, { t: 'Python', tone: 'pine' }, { t: 'Java and .NET', tone: 'pine' }] },
          { label: 'Client library', items: [{ t: 'The Playwright package you import', s: 'Same API shape in every language' }] },
          { label: 'Driver', items: [{ t: 'A Node.js process shipped inside the package', s: 'Messages travel to it over a pipe', tone: 'info' }] },
          { label: 'Browsers', items: [{ t: 'Chromium', s: 'DevTools protocol', tone: 'lime' }, { t: 'Firefox', s: 'Patched build', tone: 'lime' }, { t: 'WebKit', s: 'Patched build', tone: 'lime' }] },
        ]) },
      { type: 'h', text: 'Browser, context, page' },
      { type: 'p', html: 'Three objects appear in almost every script, and the middle one is the one beginners skip. A <b>browser</b> is one running browser process. A <b>browser context</b> is an isolated profile inside it, like a fresh incognito window: its own cookies, local storage and permissions. A <b>page</b> is a tab inside a context.' },
      { type: 'diagram', caption: 'Contexts are cheap (milliseconds) and fully isolated. The test runner gives every test its own context, which is how tests stay independent without restarting the browser.',
        html: D.tree({ t: 'Browser', s: 'one browser process', tone: 'lime', children: [
          { t: 'Context A', s: 'cookies, storage, cache, permissions', tone: 'pine', children: [
            { t: 'Page', s: 'a tab', children: [{ t: 'Frame', s: 'main frame, plus any iframes' }] },
            { t: 'Page', s: 'a popup or second tab' },
          ] },
          { t: 'Context B', s: 'a second user, invisible to A', tone: 'pine', children: [{ t: 'Page', s: 'a tab' }] },
        ] }) },
      { type: 'p', html: 'Prove the isolation to yourself. The script below signs in as the demo user in context A, then opens the account page in context B. Same browser, different people.' },
      { type: 'code', run: true, title: 'isolation', file: { ts: 'isolation.mts', py: 'isolation.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const alice = await browser.newContext();   // a fresh profile
const bob = await browser.newContext();     // another fresh profile
const pageA = await alice.newPage();
const pageB = await bob.newPage();

// Alice signs in.
await pageA.goto('http://localhost:4173/demo/login.html');
await pageA.getByLabel('Email').fill('demo@playhouse.test');
await pageA.getByLabel('Password').fill('stage123');
await pageA.getByRole('button', { name: 'Sign in' }).click();
await pageA.waitForURL('**/account.html');

// Bob opens the same page without signing in.
await pageB.goto('http://localhost:4173/demo/account.html');

const h1 = (p) => p.getByRole('heading', { level: 1 }).textContent();
console.log('Alice sees:', await h1(pageA));
console.log('Bob sees:  ', await h1(pageB));
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    alice = browser.new_context()   # a fresh profile
    bob = browser.new_context()     # another fresh profile
    page_a = alice.new_page()
    page_b = bob.new_page()

    # Alice signs in.
    page_a.goto("http://localhost:4173/demo/login.html")
    page_a.get_by_label("Email").fill("demo@playhouse.test")
    page_a.get_by_label("Password").fill("stage123")
    page_a.get_by_role("button", name="Sign in").click()
    page_a.wait_for_url("**/account.html")

    # Bob opens the same page without signing in.
    page_b.goto("http://localhost:4173/demo/account.html")

    def h1(page):
        return page.get_by_role("heading", level=1).text_content()

    print("Alice sees:", h1(page_a))
    print("Bob sees:  ", h1(page_b))
    browser.close()`,
        note: 'The session cookie lives in context A only. Bob\'s page gets a 401 from <code>/api/me</code> and shows the sign-in prompt.' },
      { type: 'h', text: 'What makes it feel different' },
      { type: 'table', head: ['Chore', 'Typical hand-rolled approach', 'Playwright'],
        rows: [
          ['Waiting for the page to be ready', 'Sleeps and explicit waits you write and tune', 'Actions wait for the element to be usable. Assertions retry.'],
          ['Keeping tests independent', 'Log out, clean up, hope', 'A new browser context per test: nothing carries over.'],
          ['Understanding a failure', 'A stack trace and a screenshot, if you remembered', 'A trace: DOM snapshots, network, console and a timeline you can scrub.'],
          ['Covering several browsers', 'Separate drivers and setup per browser', 'One API, three engines, one flag.'],
        ] },
      { type: 'p', html: 'None of this is magic. It is a set of defaults that remove the usual causes of flaky tests, and the next four lessons are about using them properly.' },
      { type: 'h', text: 'Browsers and channels' },
      { type: 'table', head: ['Name', 'What you get', 'Notes'],
        rows: [
          ['<code>chromium</code>', 'The Chromium build Playwright downloads', 'Headless runs use a separate, lighter "headless shell" build. Headed runs use the full browser.'],
          ['<code>firefox</code>', 'A Playwright-patched Firefox', 'Same API. Useful for catching engine differences.'],
          ['<code>webkit</code>', 'The engine behind Safari', 'Runs on Windows and Linux too, so you can test Safari-like behavior anywhere. It is not Safari itself.'],
          ['<code>chrome</code>, <code>msedge</code>', 'Your installed, branded browser via the <code>channel</code> option', 'Install with <code>playwright install chrome</code>. Handy for codecs or enterprise policies.'],
        ] },
      { type: 'h', text: 'TypeScript or Python?' },
      { type: 'p', html: 'Browser behavior is identical. The difference is the tooling around it. The TypeScript runner ships with more built in, while Python leans on the pytest ecosystem.' },
      { type: 'table', head: ['Capability', 'TypeScript (<code>@playwright/test</code>)', 'Python (pytest-playwright)'],
        rows: [
          ['Test runner', yes('Built in'), 'pytest, plus the plugin'],
          ['Parallel tests', yes('Workers, built in'), part('pytest-xdist plugin')],
          ['Browser matrix', yes('<code>projects</code> in config'), part('<code>--browser</code> flag, repeatable')],
          ['Retries', yes('<code>retries</code> in config'), part('A plugin such as pytest-rerunfailures')],
          ['Sharding across machines', yes('<code>--shard=1/4</code>'), no('No built-in flag')],
          ['UI mode (watch, time-travel)', yes(), no()],
          ['Screenshot comparison assertion', yes('<code>toHaveScreenshot</code>'), no('Compare images yourself')],
          ['Soft assertions (<code>expect.soft</code>)', yes(), yes('Yes, inside pytest tests')],
          ['<code>expect.poll</code>, <code>toPass</code>', yes(), no('No equivalent')],
          ['Trace viewer, codegen, inspector', yes(), yes()],
          ['API testing, mocking, emulation', yes(), yes()],
        ] },
      { type: 'callout', tone: 'tip', title: 'A simple rule', html: 'Join the language your team already writes. If the choice is open and you want the most built-in features, take TypeScript. If your test team lives in pytest, take Python. This guide shows both side by side, and you can switch with the TS/PY toggle at any time.' },
      { type: 'callout', tone: 'py', html: 'Everything in the library layer (locators, actions, network, contexts) exists in Python with <code>snake_case</code> names: <code>get_by_role</code>, <code>new_context</code>, <code>wait_for_url</code>. Only the runner features in the table differ.' },
      { type: 'quiz', q: 'You need two users signed in at the same time inside one test. What should you create?', options: ['Two browsers, one per user', 'Two browser contexts, one per user', 'Two pages in the same context', 'Two test files'], answer: 1, why: 'A context holds cookies and storage, so two users need two contexts. Two pages in one context would share the same session. Two browsers would work but cost far more than two contexts.' },
    ],
  });

  /* ------------------------------------------------------------------ setup */
  SC.lesson({
    id: 'setup', level: 'start', order: 2, minutes: 10,
    title: 'Setup and project layout',
    summary: 'Install Playwright for TypeScript or Python, see what the installer creates, run your first tests, and meet codegen, the recorder that writes starter code for you.',
    goals: ['Install and scaffold a project', 'Run tests headed and headless', 'Record a script with codegen'],
    blocks: [
      { type: 'callout', tone: 'note', title: 'You do not need to install anything to follow this guide', html: 'This app already bundles Playwright 1.66, Chromium and a practice site. Install in your own project when you are ready to apply what you learn.' },
      { type: 'h', text: 'Install' },
      { type: 'p', html: 'You need Node.js (a current 22, 24 or 26 release) for TypeScript, or a recent Python 3 for Python. Playwright supports Windows 11+, macOS 14+, and Debian 12/13 or Ubuntu 22.04/24.04/26.04.' },
      { type: 'cmd', ts: 'npm init playwright@latest', py: 'python -m venv .venv\n# macOS/Linux: source .venv/bin/activate    Windows: .venv\\Scripts\\activate\npip install pytest-playwright\nplaywright install' },
      { type: 'p', html: 'The TypeScript command asks four questions: TypeScript or JavaScript, the name of your tests folder, whether to add a GitHub Actions workflow, and whether to download browsers. The defaults are sensible. You can re-run it later and it will not overwrite your tests.' },
      { type: 'callout', tone: 'danger', title: 'Browsers are a separate download', html: 'Installing the Python package does not download any browsers. If your first test fails with "Executable doesn\'t exist", run <code>playwright install</code>. Playwright keeps its own browser copies, so they never interfere with your daily Chrome.' },
      { type: 'h', text: 'What you end up with' },
      { type: 'diagram', caption: 'The generated example tests visit playwright.dev. Delete them once you have written your own.',
        html: D.cols([
          { t: 'TypeScript', tone: 'pine', items: ['<code>playwright.config.ts</code>: browsers, timeouts, retries, reporters', '<code>package.json</code>', '<code>tests/example.spec.ts</code>: a starter test', '<code>.github/workflows/playwright.yml</code>: optional CI', '<code>playwright-report/</code> and <code>test-results/</code>: appear after a run'] },
          { t: 'Python', tone: 'info', items: ['<code>tests/test_example.py</code>: you create it, files must start with <code>test_</code>', '<code>conftest.py</code>: optional, shared fixtures', '<code>pytest.ini</code>: optional, default flags', '<code>.venv/</code>: your virtual environment', '<code>test-results/</code>: appears when you use <code>--tracing</code> or <code>--screenshot</code>'] },
        ]) },
      { type: 'h', text: 'Run your first tests' },
      { type: 'cmd', ts: 'npx playwright test                       # all tests, headless, all browsers in the config\nnpx playwright test --headed              # watch the browser\nnpx playwright test --project=chromium    # one browser\nnpx playwright test tests/example.spec.ts # one file\nnpx playwright test --ui                  # interactive UI mode\nnpx playwright show-report                # open the HTML report', py: 'pytest                                    # all tests, headless, Chromium\npytest --headed                           # watch the browser\npytest --browser firefox                  # another browser\npytest --browser chromium --browser webkit  # a matrix\npytest --slowmo 500                       # pause 500 ms between actions\npytest --tracing on                       # record traces into test-results/' },
      { type: 'p', html: 'Before you trust a new machine, run a ten-line check that launches the browser and asks it who it is. Run this one now:' },
      { type: 'code', run: true, title: 'doctor', file: { ts: 'doctor.mts', py: 'doctor.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
console.log('Browser :', 'Chromium', browser.version());
console.log('Binary  :', chromium.executablePath());

const page = await browser.newPage();
console.log('User agent:', await page.evaluate(() => navigator.userAgent));
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    print("Browser :", "Chromium", browser.version)
    print("Binary  :", p.chromium.executable_path)

    page = browser.new_page()
    print("User agent:", page.evaluate("navigator.userAgent"))
    browser.close()`,
        note: 'The binary lives in Playwright\'s own cache folder. Set <code>PLAYWRIGHT_BROWSERS_PATH</code> to move it.' },
      { type: 'h', text: 'Codegen: let Playwright write the first draft' },
      { type: 'p', html: 'Codegen opens a browser and an inspector window. Click around and it records each step as code. It chooses locators by role, label and text, the same strategy you will learn in the next level, which makes it a good teacher.' },
      { type: 'cmd', ts: 'npx playwright codegen http://localhost:4173/demo/\nnpx playwright codegen --target python-pytest http://localhost:4173/demo/', py: 'playwright codegen http://localhost:4173/demo/\nplaywright codegen --target python-pytest http://localhost:4173/demo/\n# other targets: python, python-async' },
      { type: 'list', items: [
        '<b>Record</b> toggles recording. Turn it off to explore without generating code.',
        '<b>Pick locator</b> highlights elements and shows the locator Playwright would use. This is the fastest way to find a good locator.',
        '<b>Assert visibility, text, value</b> adds an <code>expect</code> line for the element you click.',
        'Useful flags: <code>--device "iPhone 11"</code>, <code>--viewport-size</code>, <code>--lang</code>, and <code>--save-storage</code> / <code>--load-storage</code> to record while signed in.',
      ] },
      { type: 'callout', tone: 'warn', html: 'Treat generated code as a draft. It records what you did, not what you meant, so it has no assertions you did not add and no structure. Rename things, extract repeated steps, and prefer fewer, clearer locators.' },
      { type: 'h', text: 'Browsers, system packages and CI' },
      { type: 'cmd', ts: 'npx playwright install                    # all browsers\nnpx playwright install chromium           # just one\nnpx playwright install --with-deps        # also OS packages (Linux/CI)\nnpx playwright install --with-deps --only-shell   # CI that only runs headless Chromium', py: 'playwright install\nplaywright install chromium\nplaywright install --with-deps\nplaywright install --with-deps --only-shell' },
      { type: 'p', html: 'On a fresh Linux machine or Docker image, browsers need system libraries. <code>--with-deps</code> installs them in one step. <code>--only-shell</code> skips the full Chromium and downloads just the headless shell, which saves time on CI when you never run headed.' },
      { type: 'quiz', q: 'You ran <code>pip install pytest-playwright</code> and your first test fails with "Executable doesn\'t exist". What is missing?', options: ['A newer Python', 'The browser downloads: run <code>playwright install</code>', 'A config file named playwright.config.py', 'Administrator rights'], answer: 1, why: 'The pip package contains the Python API and the driver, not the browsers. <code>playwright install</code> downloads them.' },
    ],
  });

  /* ------------------------------------------------------------------ first-script */
  SC.lesson({
    id: 'first-script', level: 'start', order: 3, minutes: 10,
    title: 'Your first script',
    summary: 'Launch a browser, open a page, read something from it, and save a screenshot. Seven lines, and you will have used the core of the whole library.',
    goals: ['Launch and close a browser', 'Navigate and read page content', 'Take a screenshot'],
    blocks: [
      { type: 'p', html: 'Playwright can be used as a plain <b>library</b>: you write a script, it drives a browser, and the script ends. That is the simplest way to learn, because there is no test runner, config file or magic yet. Press <b>Run on stage</b> below. A headless Chromium starts, visits the practice site, and you get its title and a screenshot back.' },
      { type: 'code', run: true, title: 'first',
        file: { ts: 'first.mts', py: 'first.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();          // 1. start a browser
const page = await browser.newPage();             // 2. open a tab
await page.goto('http://localhost:4173/demo/');   // 3. navigate

console.log('Title:', await page.title());        // 4. read from the page
await page.screenshot({ path: 'home.png' });      // 5. capture it

await browser.close();                            // 6. always clean up`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()              # 1. start a browser
    page = browser.new_page()                  # 2. open a tab
    page.goto("http://localhost:4173/demo/")   # 3. navigate

    print("Title:", page.title())              # 4. read from the page
    page.screenshot(path="home.png")           # 5. capture it

    browser.close()                            # 6. always clean up`,
        note: { ts: 'Top-level <code>await</code> works because the runner saves this as an ES module (<code>.mts</code>).', py: 'This uses the <b>sync</b> API. Playwright also ships an async API (<code>playwright.async_api</code>) with the same method names.' } },
      { type: 'callout', tone: 'tip', title: 'Try it headed', html: 'Tick <b>Watch it live</b> under the code and set slow-mo to 600 ms. A real browser window opens on your desktop and you can watch each step happen.' },
      { type: 'h', text: 'What just happened?' },
      { type: 'diagram', caption: 'One script, one browser process, one page. Everything Playwright does flows through this chain.',
        html: D.flow({ nodes: [{ t: 'Your script', s: 'TypeScript or Python', tone: 'pine' }, { t: 'Playwright client', s: 'the API you import' }, { t: 'Browser', s: 'Chromium, Firefox or WebKit', tone: 'lime' }, { t: 'Page', s: 'the tab you control' }] }) },
      { type: 'p', html: 'Note what is <i>not</i> in the script: no waiting for the page to finish loading, and no check that the title exists. <code>goto</code> resolves when the page has loaded, and <code>title()</code> reads whatever is there. The next level covers how Playwright decides when it is safe to act.' },
      { type: 'h', text: 'Your turn' },
      { type: 'exercise', run: true, expectFail: false, title: 'heading',
        prompt: 'The script prints the page title. Extend it to also print the text of the page\'s main heading (the level 1 heading), then run it. You should see <code>Upcoming shows</code>.',
        hint: 'Use <code>page.getByRole(\'heading\', { level: 1 })</code> and read it with <code>textContent()</code>. In Python it is <code>get_by_role("heading", level=1).text_content()</code>.',
        file: { ts: 'heading.mts', py: 'heading.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');

console.log('Title:', await page.title());
// TODO: print the main heading too

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")

    print("Title:", page.title())
    # TODO: print the main heading too

    browser.close()` },
      { type: 'quiz', q: 'Why does the script end with <code>browser.close()</code>?', options: ['Without it, the screenshot is not saved', 'The browser process would stay running after your script ends', 'It resets the practice site', 'Playwright requires it before any navigation'], answer: 1, why: 'The browser is a separate operating-system process. Closing it releases memory and lets your script exit cleanly. The screenshot is written as soon as <code>screenshot()</code> resolves.' },
    ],
  });
})();
