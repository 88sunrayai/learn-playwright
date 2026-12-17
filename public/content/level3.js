// Level 3 — The test runner. Lessons: first-test, config, hooks-fixtures, page-objects, debugging.
(() => {
  const SC = window.Stagecraft; const D = window.D;

  /* ------------------------------------------------------------------ first-test */
  SC.lesson({
    id: 'first-test', level: 'runner', order: 1, minutes: 12,
    title: 'Your first test',
    summary: 'A test is a script with a runner around it: a clean browser context for every test, assertions that retry, a verdict, and evidence when something fails.',
    goals: ['Write and run a test in TypeScript and Python', 'Understand why every test gets a fresh context', 'Read runner output and find the artifacts'],
    blocks: [
      { type: 'p', html: 'In <a href="#/lesson/first-script">your first script</a> you launched a browser, drove it, and closed it. That is fine for one script, but a suite of two hundred of those would be slow, tangled and impossible to read when one fails. The <b>test runner</b> takes over everything that is not the test itself: starting browsers, isolating state, retrying assertions, collecting traces and screenshots, and running files in parallel.' },
      { type: 'h', text: 'Anatomy of a test' },
      { type: 'code', run: true, file: { ts: 'shows.spec.ts', py: 'test_shows.py' },
        ts: `import { test, expect } from '@playwright/test';

test('shows page lists every upcoming show', async ({ page }) => {
  await page.goto('/demo/');

  await expect(page.getByRole('heading', { name: 'Upcoming shows' })).toBeVisible();
  await expect(page.getByTestId('show-list').getByRole('article')).toHaveCount(8);
});`,
        py: `from playwright.sync_api import Page, expect


def test_shows_page_lists_every_upcoming_show(page: Page):
    page.goto("/demo/")

    expect(page.get_by_role("heading", name="Upcoming shows")).to_be_visible()
    expect(page.get_by_test_id("show-list").get_by_role("article")).to_have_count(8)` },
      { type: 'list', items: [
        '<b>No launch, no close.</b> The runner owns the browser. You ask for what you need and it hands it over.',
        '<b><code>{ page }</code> / <code>page: Page</code></b> is a <em>fixture</em>: you request it by name and the runner builds it before your test and tears it down after. Tests that do not ask for <code>page</code> never open a tab.',
        '<b>Relative URLs.</b> <code>page.goto(\'/demo/\')</code> resolves against a <code>baseURL</code> set once in configuration, so the same test runs against local, staging or production.',
        '<b>Web-first <code>expect</code></b> retries until the condition is true or its timeout passes (5 seconds by default). The list loads asynchronously, and the count assertion simply waits for it.',
      ] },
      { type: 'callout', tone: 'py', html: ['Playwright for Python plugs into <b>pytest</b>. Pytest discovers files named <code>test_*.py</code> and functions named <code>test_*</code>. The <code>page: Page</code> annotation is only for your editor; pytest matches the fixture by the parameter name <code>page</code>.', 'Import <code>expect</code> from <code>playwright.sync_api</code>. Plain <code>assert</code> works too, but it will not retry.'] },
      { type: 'h', text: 'What the runner does for each test' },
      { type: 'diagram',
        html: D.timeline([
          { t: 'Worker process starts', s: 'once. It will run many tests, one after another.' },
          { t: 'Browser launches', s: 'once per worker, and is shared by all of its tests.' },
          { t: 'Fresh context is created', s: 'for every test: new cookies, storage and cache.', tone: 'lime' },
          { t: 'The page fixture opens a tab', s: 'inside that context, only if the test asks for it.' },
          { t: 'Your test runs', s: 'actions and assertions, with auto-waiting and retries.' },
          { t: 'Teardown', s: 'the context closes; the trace, screenshot and verdict are saved.', tone: 'pass', mark: '✓' },
        ]),
        caption: 'The browser is expensive to start, so it is shared. The context is cheap, so every test gets a brand-new one.' },
      { type: 'h', text: 'Every test starts clean' },
      { type: 'p', html: 'A browser <em>context</em> is like a brand-new incognito profile. Because each test gets its own, nothing one test does (cookies, <code>localStorage</code>, a half-filled cart) can leak into the next. Run these two tests and watch the second one pass even though the first one filled the cart.' },
      { type: 'code', run: true, file: { ts: 'isolation.spec.ts', py: 'test_isolation.py' },
        ts: `import { test, expect } from '@playwright/test';

test('adds a show to the cart', async ({ page }) => {
  await page.goto('/demo/');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('starts with an empty cart', async ({ page }) => {
  // The previous test left one item in localStorage, but in a different context.
  await page.goto('/demo/');
  await expect(page.getByTestId('cart-count')).toHaveText('0');
});`,
        py: `from playwright.sync_api import Page, expect


def test_adds_a_show_to_the_cart(page: Page):
    page.goto("/demo/")
    page.get_by_role("button", name="Add to cart").first.click()
    expect(page.get_by_test_id("cart-count")).to_have_text("1")


def test_starts_with_an_empty_cart(page: Page):
    # The previous test left one item in localStorage, but in a different context.
    page.goto("/demo/")
    expect(page.get_by_test_id("cart-count")).to_have_text("0")` },
      { type: 'callout', tone: 'warn', title: 'Never depend on test order', html: 'If test B only passes after test A, you have hidden coupling. It will break the day tests run in parallel, get retried alone, or you run just one with <code>-g</code>. Create the state a test needs inside that test, in a fixture, or through an API call (<a href="#/lesson/hooks-fixtures">next lessons</a> cover how).' },
      { type: 'h', text: 'Running tests' },
      { type: 'table', head: ['I want to…', 'TypeScript', 'Python'], rows: [
        ['Run everything', '<code>npx playwright test</code>', '<code>pytest</code>'],
        ['Run one file', '<code>npx playwright test tests/cart.spec.ts</code>', '<code>pytest tests/test_cart.py</code>'],
        ['Run tests by title', '<code>npx playwright test -g "cart"</code>', '<code>pytest -k cart</code>'],
        ['Watch the browser', '<code>--headed</code>', '<code>--headed</code>'],
        ['Choose a browser', '<code>--project=firefox</code> (projects come from the config)', '<code>--browser firefox</code> (repeat the flag for several)'],
        ['Slow it down', 'set <code>launchOptions.slowMo</code> in config', '<code>--slowmo 500</code>'],
        ['Re-run only failures', '<code>--last-failed</code>', '<code>--lf</code>'],
        ['List without running', '<code>--list</code>', '<code>--collect-only -q</code>'],
        ['Explore interactively', '<code>--ui</code> (UI mode)', '<em>not available</em>, use the trace viewer'],
      ] },
      { type: 'cmd', ts: 'npx playwright test --headed -g "cart"', py: 'pytest --headed -k cart --browser chromium' },
      { type: 'h', text: 'Reading the result' },
      { type: 'p', html: 'Press <b>Run on stage</b> on any test above. The Stage panel shows the same output a terminal would: one line per test with its duration, then a summary. Two artifacts come back too. This guide turns on <code>screenshot: \'on\'</code> and <code>trace: \'on\'</code> for every run so you always have something to look at; the <b>Open trace viewer</b> button launches the real trace viewer on your desktop.' },
      { type: 'list', items: [
        '<b>TypeScript:</b> the default config created by <code>npm init playwright</code> uses the <code>html</code> reporter. After a run, <code>npx playwright show-report</code> opens it. It opens by itself when something fails.',
        '<b>Python:</b> pytest-playwright has no HTML report of its own. Pytest prints dots and failures, and the plugin writes screenshots, videos and traces into <code>--output</code> (default <code>test-results</code>) when you ask for them with <code>--screenshot</code>, <code>--video</code> and <code>--tracing</code>. Pytest report plugins such as <code>pytest-html</code> are third-party.',
      ] },
      { type: 'h', text: 'Group a flow into steps' },
      { type: 'p', html: 'Here is a complete booking test against the checkout page. In TypeScript, <code>test.step()</code> wraps related actions; each step becomes a collapsible row in the HTML report and the trace viewer, which makes a failing run much easier to read.' },
      { type: 'code', run: true, file: { ts: 'booking.spec.ts', py: 'test_booking.py' },
        ts: `import { test, expect } from '@playwright/test';

test('books two premium tickets', async ({ page }) => {
  await page.goto('/demo/checkout.html');

  await test.step('fill in the form', async () => {
    await page.getByLabel('Full name').fill('Ada Lovelace');
    await page.getByLabel('Email address').fill('ada@example.com');
    await page.getByRole('combobox', { name: 'Show' }).selectOption({ label: 'Lanterns over Delft — $65' });
    await page.getByLabel('Tickets').fill('2');
    await page.getByLabel('Premium').check();
    await page.getByLabel('I accept the terms and conditions').check();
  });

  await test.step('place the order', async () => {
    await page.getByRole('button', { name: 'Place order' }).click();
  });

  const confirmation = page.getByRole('status');
  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
  await expect(page.getByTestId('order-id')).toHaveText(/ORD-\\d+/);
  await expect(confirmation).toContainText('2 × Lanterns over Delft (premium)');
  await expect(confirmation).toContainText('Total $170');
});`,
        py: `import re
from playwright.sync_api import Page, expect


def test_books_two_premium_tickets(page: Page):
    page.goto("/demo/checkout.html")

    # fill in the form
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email address").fill("ada@example.com")
    page.get_by_role("combobox", name="Show").select_option(label="Lanterns over Delft — $65")
    page.get_by_label("Tickets").fill("2")
    page.get_by_label("Premium").check()
    page.get_by_label("I accept the terms and conditions").check()

    # place the order
    page.get_by_role("button", name="Place order").click()

    confirmation = page.get_by_role("status")
    expect(page.get_by_role("heading", name="Order confirmed")).to_be_visible()
    expect(page.get_by_test_id("order-id")).to_have_text(re.compile(r"ORD-\\d+"))
    expect(confirmation).to_contain_text("2 × Lanterns over Delft (premium)")
    expect(confirmation).to_contain_text("Total $170")` },
      { type: 'callout', tone: 'tip', title: 'Why a combobox, not a label?', html: 'A <code>&lt;select&gt;</code> inside its <code>&lt;label&gt;</code> makes the label text include every option, so <code>getByLabel(\'Show\', { exact: true })</code> finds nothing, and plain <code>getByLabel(\'Show\')</code> also matches the "Email me about new <b>shows</b>" checkbox. The role-based locator <code>getByRole(\'combobox\', { name: \'Show\' })</code> is unambiguous. When a locator surprises you, <a href="#/lesson/debugging">codegen\'s Pick locator</a> shows what Playwright would choose.' },
      { type: 'callout', tone: 'py', html: 'Python has no <code>test.step()</code> equivalent. Use comments (as above), small helper functions, or fixtures to give a long test structure. The trace viewer still lists every action in order.' },
      { type: 'diagram', html: D.cols([
        { t: 'Script', tone: 'info', items: ['You launch and close the browser', 'One shared state', 'Runs once, exits', 'You decide how to report'] },
        { t: 'Test', tone: 'pine', items: ['Runner owns the browser', 'Fresh context per test', 'Retries, parallelism, timeouts', 'Pass/fail, traces, reports built in'] },
      ]), caption: 'Same Playwright API underneath. The runner adds structure, isolation and evidence.' },
      { type: 'exercise', prompt: 'A second rule on the checkout form is that the email must be valid. Add a test that accepts the terms, leaves the email empty, places the order, and asserts the message <b>Enter a valid email</b> appears.',
        hint: 'Tick the box with <code>getByLabel(\'I accept the terms and conditions\').check()</code>, click <b>Place order</b>, then <code>expect(page.getByText(\'Enter a valid email\')).toBeVisible()</code>. The server validates, so the message appears after the request returns, and the assertion waits for it.',
        file: { ts: 'checkout-rules.spec.ts', py: 'test_checkout_rules.py' },
        ts: `import { test, expect } from '@playwright/test';

test('rejects an order when the terms are not accepted', async ({ page }) => {
  await page.goto('/demo/checkout.html');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByText('You must accept the terms')).toBeVisible();
});

// TODO: add a second test for the empty email.`,
        py: `from playwright.sync_api import Page, expect


def test_rejects_an_order_when_the_terms_are_not_accepted(page: Page):
    page.goto("/demo/checkout.html")
    page.get_by_role("button", name="Place order").click()
    expect(page.get_by_text("You must accept the terms")).to_be_visible()


# TODO: add a second test for the empty email.` },
      { type: 'quiz', q: 'Test A adds a show to the cart. Test B, in the same file, runs next and expects an empty cart. Why does B pass?', options: ['Playwright clears <code>localStorage</code> between files', 'Each test runs in a new browser context, so it never sees A\'s storage', 'The cart is reset by <code>page.goto()</code>', 'Tests in one file always run in parallel'], answer: 1, why: 'The runner closes the context after every test and builds a new one for the next. Cookies and storage live in the context, so they do not carry over.' },
    ],
  });

  /* ------------------------------------------------------------------ config */
  const CONFIG_TS = `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',                    // where *.spec.ts files live
  fullyParallel: true,                   // run tests inside one file in parallel too
  forbidOnly: !!process.env.CI,          // fail the build if test.only slipped in
  retries: process.env.CI ? 2 : 0,       // retry on CI only; locally you want the failure
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  timeout: 30_000,                       // one test, including its hooks and fixtures
  expect: { timeout: 5_000 },            // one web-first assertion

  use: {                                 // options applied to every test's context
    baseURL: process.env.BASE_URL ?? 'http://localhost:4173',
    trace: 'on-first-retry',             // record a trace when a test is retried
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,               // a single click, fill, ...
    navigationTimeout: 20_000,           // a single goto
  },

  projects: [
    { name: 'setup', testMatch: /.*\\.setup\\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] },  dependencies: ['setup'] },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] }, dependencies: ['setup'] },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] },  dependencies: ['setup'] },
    { name: 'mobile',   use: { ...devices['Pixel 7'] },         dependencies: ['setup'] },
  ],

  webServer: {                           // start the app before the tests, stop it after
    command: 'npm run start',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});`;

  const CONFIG_PY = `[pytest]
# Everything under addopts is the same as typing it on the command line.
addopts =
    --browser chromium
    --browser firefox
    --browser webkit
    --tracing retain-on-failure
    --screenshot only-on-failure
    --video retain-on-failure
    --output test-results

# The equivalent of use.baseURL
base_url = http://localhost:4173

testpaths = tests
markers =
    smoke: quick checks that guard the critical path`;

  SC.lesson({
    id: 'config', level: 'runner', order: 2, minutes: 12,
    title: 'Configuration and projects',
    summary: 'Keep decisions out of your tests. One config file sets the base URL, timeouts, retries, browsers and artifacts for the whole suite.',
    goals: ['Read a full playwright.config.ts and its pytest equivalent', 'Know which timeout fires when', 'Prove a config option really changes the browser'],
    blocks: [
      { type: 'p', html: 'A test should say <em>what</em> the product must do, not <em>where</em> or <em>on which browser</em>. Configuration answers those questions once. In TypeScript that is <code>playwright.config.ts</code>. In Python it is <code>pytest.ini</code> (or <code>pyproject.toml</code>) plus fixtures in <code>conftest.py</code>.' },
      { type: 'h', text: 'A configuration, line by line' },
      { type: 'code', file: { ts: 'playwright.config.ts', py: 'pytest.ini' }, ts: CONFIG_TS, py: CONFIG_PY,
        note: { ts: 'Not runnable here: it needs a <code>tests/</code> folder and a <code>setup</code> project. The next section runs a smaller config.', py: 'Python has no <em>projects</em>. Repeating <code>--browser</code> makes pytest-playwright run each test once per browser, which is the closest equivalent.' } },
      { type: 'diagram', html: D.flow({ dir: 'row', nodes: [
        { t: 'Config file', s: 'defaults for the whole run', tone: 'pine' },
        { t: 'Project', s: 'overrides: browser, device, setup', tone: 'lime' },
        { t: 'Test file', s: '<code>test.use()</code> overrides' },
        { t: 'Effective options', s: 'what this test\'s browser gets' },
      ] }), caption: 'Options cascade from the config, to the project, to the file or describe block that calls <code>test.use()</code>. The most specific one wins.' },
      { type: 'h', text: 'Which timeout fires?' },
      { type: 'p', html: 'Most "mysterious" timeouts come from not knowing there are several clocks. They nest, and the shortest one that is running when something stalls is the one that reports.' },
      { type: 'diagram', html: D.layers([
        { label: 'Whole run', items: [{ t: 'globalTimeout', s: 'default: unlimited' }] },
        { label: 'One test', items: [{ t: 'timeout', s: '30 s default, shared by hooks, fixtures and the test body', tone: 'pine' }] },
        { label: 'Inside a test', items: [{ t: 'expect.timeout', s: '5 s default. Each web-first assertion retries this long', tone: 'lime' }, { t: 'actionTimeout', s: 'one click or fill. Default: none, so the test timeout applies' }, { t: 'navigationTimeout', s: 'one goto. Default: none' }] },
        { label: 'Python', items: [{ t: 'to_be_visible(timeout=…)', s: 'per assertion, or <code>expect.set_options(timeout=…)</code>', tone: 'info' }, { t: 'page.set_default_timeout()', s: 'actions default to 30 s in Python', tone: 'info' }] },
      ]), caption: 'A rule of thumb: if an assertion should pass within 5 seconds, do not raise <code>expect.timeout</code> globally. Raise it for the one slow assertion.' },
      { type: 'callout', tone: 'danger', title: 'Retries hide flaky tests', html: ['<code>retries: 2</code> turns a flaky test into a green test that is slow and still flaky. Playwright reports it as <b>flaky</b>, so look for that word. Keep retries off locally and use <code>trace: \'on-first-retry\'</code> so every retry leaves evidence.', 'Playwright 1.66 lets <code>retries</code> be a list of rules chosen by error message, and adds <code>retryStrategy: \'deferred\'</code> to queue retries behind tests that have not run yet. Both are covered in <a href="#/lesson/whats-new">what\'s new</a>.'] },
      { type: 'h', text: 'Browser and context options' },
      { type: 'p', html: 'Two kinds of options matter. <b>Launch options</b> shape the browser process (headless, slow-mo, channel such as <code>chrome</code>). <b>Context options</b> shape each test\'s profile (viewport, locale, time zone, color scheme, permissions, storage). In TypeScript both live under <code>use</code>. In Python you override two session fixtures in <code>conftest.py</code>.' },
      { type: 'code', file: { ts: 'playwright.config.ts (excerpt)', py: 'conftest.py' },
        ts: `use: {
  // launch options (the browser process)
  launchOptions: { slowMo: 250 },
  channel: 'chrome',                    // use installed Google Chrome

  // context options (each test's profile)
  viewport: { width: 1280, height: 720 },
  locale: 'en-GB',
  timezoneId: 'Europe/London',
  colorScheme: 'dark',
  permissions: ['geolocation'],
},`,
        py: `import pytest


@pytest.fixture(scope="session")
def browser_type_launch_args(browser_type_launch_args):
    # launch options (the browser process)
    return {**browser_type_launch_args, "slow_mo": 250, "channel": "chrome"}


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args):
    # context options (each test's profile)
    return {
        **browser_context_args,
        "viewport": {"width": 1280, "height": 720},
        "locale": "en-GB",
        "timezone_id": "Europe/London",
        "color_scheme": "dark",
        "permissions": ["geolocation"],
    }`,
        note: { py: 'Always spread the incoming fixture value (<code>**browser_context_args</code>) so you keep what pytest-playwright already set, such as <code>base_url</code>.' } },
      { type: 'h', text: 'Prove it works' },
      { type: 'p', html: 'Config is easy to get subtly wrong, so check it with a test. This run supplies its own config (TypeScript) or <code>conftest.py</code> (Python) that shrinks the viewport to a phone width, switches locale and time zone, and forces dark mode. The test then asks the browser what it actually received.' },
      { type: 'code', run: true, file: { ts: 'config-check.spec.ts', py: 'test_config_check.py' },
        ts: `import { test, expect } from '@playwright/test';

test('the config shaped this browser', async ({ page }) => {
  await page.goto('/demo/');

  expect(page.viewportSize()).toEqual({ width: 480, height: 800 });
  expect(await page.evaluate(() => navigator.language)).toBe('de-DE');
  expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe('Europe/Berlin');
  expect(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)).toBe(true);
});`,
        py: `from playwright.sync_api import Page


def test_the_config_shaped_this_browser(page: Page):
    page.goto("/demo/")

    assert page.viewport_size == {"width": 480, "height": 800}
    assert page.evaluate("navigator.language") == "de-DE"
    assert page.evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone") == "Europe/Berlin"
    assert page.evaluate("matchMedia('(prefers-color-scheme: dark)').matches") is True`,
        extra: {
          ts: { 'playwright.config.ts': `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 480, height: 800 },
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    colorScheme: 'dark',
    screenshot: 'on',
    trace: 'on',
  },
});` },
          py: { 'conftest.py': `import pytest


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args):
    return {
        **browser_context_args,
        "viewport": {"width": 480, "height": 800},
        "locale": "de-DE",
        "timezone_id": "Europe/Berlin",
        "color_scheme": "dark",
    }` },
        },
        note: 'Look at the screenshot on the Stage: the practice site is rendered at 480 px wide.' },
      { type: 'h', text: 'Command-line equivalents' },
      { type: 'table', head: ['Setting', 'TypeScript', 'Python'], rows: [
        ['Base URL', '<code>use.baseURL</code>', '<code>--base-url</code> or <code>base_url</code> in <code>pytest.ini</code>'],
        ['Browsers', '<code>projects</code>, then <code>--project</code>', '<code>--browser</code> (repeatable)'],
        ['Trace', '<code>use.trace</code> or <code>--trace on</code>', '<code>--tracing on|off|retain-on-failure</code>'],
        ['Screenshot', '<code>use.screenshot</code>', '<code>--screenshot on|off|only-on-failure</code>'],
        ['Video', '<code>use.video</code>', '<code>--video on|off|retain-on-failure</code>'],
        ['Device', '<code>devices[\'Pixel 7\']</code> in a project', '<code>--device "Pixel 7"</code>'],
        ['Parallel workers', '<code>workers</code> or <code>--workers 4</code>', 'install <code>pytest-xdist</code>, then <code>-n 4</code>'],
        ['Retries', '<code>retries</code> or <code>--retries 2</code>', 'install <code>pytest-rerunfailures</code>, then <code>--reruns 2</code>'],
        ['Start the app first', '<code>webServer</code>', 'a session fixture, or start it in CI'],
        ['Output folder', '<code>outputDir</code> or <code>--output</code>', '<code>--output</code>'],
      ] },
      { type: 'callout', tone: 'tip', title: 'Make the target a variable', html: 'Read the base URL from the environment (<code>process.env.BASE_URL ?? \'http://localhost:4173\'</code> in TypeScript, <code>--base-url $BASE_URL</code> in Python). The same suite then runs against local, staging and production without edits.' },
      { type: 'quiz', q: 'An assertion fails after 5 seconds, but you set <code>actionTimeout: 10_000</code>. Which setting controls how long <code>expect(locator).toBeVisible()</code> retries?', options: ['<code>actionTimeout</code>', '<code>navigationTimeout</code>', '<code>expect.timeout</code>', '<code>globalTimeout</code>'], answer: 2, why: '<code>actionTimeout</code> bounds one action such as <code>click()</code>. Web-first assertions use <code>expect.timeout</code>, which defaults to 5 seconds. You can also pass <code>{ timeout }</code> to a single assertion.' },
    ],
  });

  /* ------------------------------------------------------------------ hooks-fixtures */
  SC.lesson({
    id: 'hooks-fixtures', level: 'runner', order: 3, minutes: 14,
    title: 'Hooks, fixtures and parameters',
    summary: 'Share setup without copy-paste. Hooks run around tests; fixtures deliver exactly what each test asks for, set up before and cleaned up after.',
    goals: ['Use hooks, annotations and tags', 'Generate tests from data', 'Write a custom fixture with setup and teardown'],
    blocks: [
      { type: 'p', html: 'Two tools remove repeated setup. <b>Hooks</b> (<code>beforeEach</code> and friends) run code around tests in a file. <b>Fixtures</b> go further: a test <em>asks</em> for what it needs by name, and the runner builds it, in the right order, and cleans it up. Hooks are quick; fixtures scale. In pytest, hooks are not a separate concept, because fixtures do both jobs.' },
      { type: 'h', text: 'Hooks' },
      { type: 'code', run: true, file: { ts: 'hooks.spec.ts', py: 'test_hooks.py' },
        ts: `import { test, expect } from '@playwright/test';

let showCount = 0;

test.describe('shows page', () => {
  test.beforeAll(async () => {
    // Once per worker, before the first test in this describe block.
    const res = await fetch('http://localhost:4173/api/shows?delay=0');
    showCount = (await res.json()).total;
  });

  test.beforeEach(async ({ page }) => {
    // Before every test. Fixtures such as page are available here.
    await page.goto('/demo/');
  });

  test.afterEach(async ({}, testInfo) => {
    console.log(testInfo.title + ' -> ' + testInfo.status);
  });

  test('lists every show', async ({ page }) => {
    await expect(page.getByTestId('show-list').getByRole('article')).toHaveCount(showCount);
  });

  test('filters by genre', async ({ page }) => {
    await page.getByLabel('Genre').selectOption('Opera');
    await expect(page.getByRole('article')).toHaveCount(2);
  });
});`,
        py: `import json
import urllib.request

import pytest
from playwright.sync_api import Page, expect


@pytest.fixture(scope="module")
def show_count():
    # Once per module: the pytest version of beforeAll.
    with urllib.request.urlopen("http://localhost:4173/api/shows?delay=0") as res:
        return json.load(res)["total"]


@pytest.fixture(autouse=True)
def open_shows(page: Page):
    # autouse: runs for every test, like beforeEach.
    page.goto("/demo/")
    yield
    # Code after yield runs after the test, like afterEach.


def test_lists_every_show(page: Page, show_count):
    expect(page.get_by_test_id("show-list").get_by_role("article")).to_have_count(show_count)


def test_filters_by_genre(page: Page):
    page.get_by_label("Genre").select_option("Opera")
    expect(page.get_by_role("article")).to_have_count(2)` },
      { type: 'table', head: ['Playwright Test', 'pytest', 'Runs'], rows: [
        ['<code>test.beforeAll</code>', 'fixture with <code>scope="module"</code> or <code>"session"</code>', 'once per worker or module'],
        ['<code>test.beforeEach</code>', '<code>@pytest.fixture(autouse=True)</code>', 'before every test'],
        ['<code>test.afterEach</code>', 'code after <code>yield</code> in a fixture', 'after every test'],
        ['<code>test.afterAll</code>', 'code after <code>yield</code> in a wider-scope fixture', 'once, at the end'],
        ['<code>test.describe</code>', 'a <code>class Test…</code> or just a module', 'groups tests'],
      ] },
      { type: 'callout', tone: 'warn', title: 'Share state carefully in beforeAll', html: 'The <code>page</code> fixture is created per test, so it is not available in <code>beforeAll</code>. Use <code>beforeAll</code> for work that does not need a tab, such as calling an API, and keep the browser work in <code>beforeEach</code>. Anything stored in a module variable is shared only within one worker process.' },
      { type: 'h', text: 'Annotations and tags' },
      { type: 'p', html: 'Annotations change how a test is treated without deleting it. Tags let you pick groups of tests from the command line, for example only the <code>@smoke</code> tests before a deploy.' },
      { type: 'code', run: true, file: { ts: 'annotations.spec.ts', py: 'test_annotations.py' },
        ts: `import { test, expect } from '@playwright/test';

test('cart badge counts items', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/demo/');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('wishlist page', async ({ page }) => {
  test.fixme(true, 'Wishlist is not built yet');   // skipped, and flagged as "to fix"
});

test('webkit-only rendering bug', async ({ page, browserName }) => {
  test.skip(browserName === 'chromium', 'Only reproduces on WebKit');
});

test('known bug: sold-out shows still say "Add to cart"', async ({ page }) => {
  test.fail();                                      // passes only while the assertion below fails
  await page.goto('/demo/');
  await expect(page.getByRole('button', { name: 'Add to cart' })).toHaveCount(8);
});

test('slow report export', async ({ page }) => {
  test.slow();                                      // triples the test timeout
  await page.goto('/demo/widgets.html');
  await expect(page.getByRole('link', { name: 'Export shows (CSV)' })).toBeVisible();
});`,
        py: `import pytest
from playwright.sync_api import Page, expect


@pytest.mark.smoke
def test_cart_badge_counts_items(page: Page):
    page.goto("/demo/")
    page.get_by_role("button", name="Add to cart").first.click()
    expect(page.get_by_test_id("cart-count")).to_have_text("1")


@pytest.mark.skip(reason="Wishlist is not built yet")
def test_wishlist_page(page: Page):
    ...


def test_webkit_only_rendering_bug(page: Page, browser_name):
    if browser_name == "chromium":
        pytest.skip("Only reproduces on WebKit")


@pytest.mark.xfail(reason="sold-out shows still say 'Add to cart'", strict=True)
def test_sold_out_shows_still_say_add_to_cart(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("button", name="Add to cart")).to_have_count(8, timeout=1000)`,
        extra: { py: { 'pytest.ini': '[pytest]\nmarkers =\n    smoke: quick checks that guard the critical path\n' } },
        note: { ts: 'Run only the tagged tests with <code>npx playwright test --grep @smoke</code>. Skipped tests show as <code>-</code> in the list.', py: 'Run only marked tests with <code>pytest -m smoke</code>. Register markers in <code>pytest.ini</code> (see the extra file) so pytest does not warn about unknown marks.' } },
      { type: 'callout', tone: 'tip', title: 'test.fail versus test.fixme', html: 'Use <code>fail</code> (pytest: <code>xfail</code>) when a known bug has a reproducible test: it keeps running, and turns red the day someone fixes the bug and forgets to remove the annotation. Use <code>fixme</code> or <code>skip</code> when the test cannot run at all.' },
      { type: 'h', text: 'Parameterized tests' },
      { type: 'p', html: 'When only the data changes, generate the tests. Each row becomes its own test with its own result, trace and retry, so one bad row never hides the others.' },
      { type: 'code', run: true, file: { ts: 'genres.spec.ts', py: 'test_genres.py' },
        ts: `import { test, expect } from '@playwright/test';

const cases = [
  { genre: 'Drama', first: 'The Quiet Harbor' },
  { genre: 'Comedy', first: 'Seven Minutes Late' },
  { genre: 'Musical', first: 'Lanterns over Delft' },
  { genre: 'Opera', first: 'Nocturne for Two' },
];

for (const { genre, first } of cases) {
  test('filtering by ' + genre + ' puts ' + first + ' first', async ({ page }) => {
    await page.goto('/demo/');
    await page.getByLabel('Genre').selectOption(genre);
    await expect(page.getByRole('article').first().getByRole('heading')).toHaveText(first);
  });
}`,
        py: `import pytest
from playwright.sync_api import Page, expect


@pytest.mark.parametrize(
    "genre, first",
    [
        ("Drama", "The Quiet Harbor"),
        ("Comedy", "Seven Minutes Late"),
        ("Musical", "Lanterns over Delft"),
        ("Opera", "Nocturne for Two"),
    ],
)
def test_filtering_by_genre(page: Page, genre, first):
    page.goto("/demo/")
    page.get_by_label("Genre").select_option(genre)
    expect(page.get_by_role("article").first.get_by_role("heading")).to_have_text(first)` },
      { type: 'h', text: 'Custom fixtures' },
      { type: 'p', html: 'A fixture is a function with three parts: <b>setup</b>, a hand-off (<code>use(value)</code> in TypeScript, <code>yield value</code> in Python), and <b>teardown</b>. The test body runs at the hand-off, and teardown runs afterwards even if the test failed. This one signs in before the test and signs out after it.' },
      { type: 'code', run: true, file: { ts: 'signed-in.spec.ts', py: 'test_signed_in.py' },
        ts: `import { test as base, expect, type Page } from '@playwright/test';

const test = base.extend<{ signedInPage: Page }>({
  signedInPage: async ({ page }, use) => {
    // setup
    await page.goto('/demo/login.html');
    await page.getByLabel('Email').fill('demo@playhouse.test');
    await page.getByLabel('Password').fill('stage123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/account\\.html/);

    await use(page);                        // the test runs here

    // teardown
    await page.request.post('/api/logout');
  },
});

test('account page greets the patron', async ({ signedInPage }) => {
  await expect(signedInPage.getByRole('heading', { name: 'Welcome back, Demo Patron' })).toBeVisible();
  await expect(signedInPage.getByTestId('account-email')).toHaveText('demo@playhouse.test');
});`,
        py: `import re

import pytest
from playwright.sync_api import Page, expect


@pytest.fixture
def signed_in_page(page: Page):
    # setup
    page.goto("/demo/login.html")
    page.get_by_label("Email").fill("demo@playhouse.test")
    page.get_by_label("Password").fill("stage123")
    page.get_by_role("button", name="Sign in").click()
    expect(page).to_have_url(re.compile(r"account\\.html"))

    yield page                              # the test runs here

    # teardown
    page.request.post("/api/logout")


def test_account_page_greets_the_patron(signed_in_page: Page):
    expect(signed_in_page.get_by_role("heading", name="Welcome back, Demo Patron")).to_be_visible()
    expect(signed_in_page.get_by_test_id("account-email")).to_have_text("demo@playhouse.test")` },
      { type: 'callout', html: 'Fixtures are <b>lazy</b>: <code>signedInPage</code> only runs for tests that list it. That is the big advantage over a <code>beforeEach</code> that signs in whether the test needs it or not. For repeated sign-in across a whole suite, store the login once and reuse it (see <a href="#/lesson/auth-state">authentication and state</a>).' },
      { type: 'h', text: 'Scopes, auto fixtures and worker fixtures' },
      { type: 'diagram', html: D.layers([
        { label: 'Worker scope', items: [{ t: 'browser', s: 'launched once per worker', tone: 'pine' }, { t: 'catalog', s: 'your fixture: read the shows once', tone: 'pine' }] },
        { label: 'Test scope', items: [{ t: 'context', s: 'new for every test', tone: 'lime' }, { t: 'page', s: 'a tab in that context', tone: 'lime' }, { t: 'consoleErrors', s: 'your auto fixture', tone: 'lime' }] },
        { label: 'Your test', items: [{ t: 'async ({ page, catalog }) => …', s: 'receives only what it asks for' }] },
      ]), caption: 'Fixtures are built wider-scope first. A fixture can depend on any fixture of the same or a wider scope, never on a narrower one.' },
      { type: 'code', run: true, file: { ts: 'scopes.spec.ts', py: 'test_scopes.py' },
        ts: `import { test as base, expect } from '@playwright/test';

type Show = { id: number; title: string; price: number; soldOut: boolean };

const test = base.extend<{ consoleErrors: string[] }, { catalog: Show[] }>({
  // Worker scope: built once, shared by every test this worker runs.
  catalog: [async ({}, use) => {
    const res = await fetch('http://localhost:4173/api/shows?delay=0');
    await use((await res.json()).shows);
  }, { scope: 'worker' }],

  // Auto fixture: runs for every test even if the test never mentions it.
  consoleErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await use(errors);
    expect(errors, 'the page logged console errors').toEqual([]);
  }, { auto: true }],
});

test('first card shows the catalog price', async ({ page, catalog }) => {
  await page.goto('/demo/');
  const first = catalog[0];
  await expect(page.getByTestId('show-' + first.id)).toContainText('$' + first.price);
});`,
        py: `import pytest
import json
import urllib.request

from playwright.sync_api import Page, expect


@pytest.fixture(scope="session")
def catalog():
    # Session scope: built once and shared (the closest match to a worker fixture).
    with urllib.request.urlopen("http://localhost:4173/api/shows?delay=0") as res:
        return json.load(res)["shows"]


@pytest.fixture(autouse=True)
def console_errors(page: Page):
    # autouse: runs for every test even if the test never mentions it.
    errors = []
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    yield errors
    assert errors == [], "the page logged console errors"


def test_first_card_shows_the_catalog_price(page: Page, catalog):
    page.goto("/demo/")
    first = catalog[0]
    expect(page.get_by_test_id(f"show-{first['id']}")).to_contain_text(f"\${first['price']}")`,
        note: { py: 'With <code>pytest-xdist</code>, a <code>session</code> fixture runs once <em>per worker process</em>, which matches Playwright Test\'s <code>scope: \'worker\'</code>.' } },
      { type: 'h', text: 'Sharing fixtures across files' },
      { type: 'code', file: { ts: 'fixtures.ts', py: 'conftest.py' },
        ts: `// fixtures.ts: export one extended test and import it everywhere
import { test as base, mergeTests } from '@playwright/test';
import { test as authTest } from './auth-fixtures';
import { test as dataTest } from './data-fixtures';

export const test = mergeTests(base, authTest, dataTest);
export { expect } from '@playwright/test';

// In a spec file:
// import { test, expect } from '../fixtures';`,
        py: `# conftest.py: pytest finds fixtures in the nearest conftest.py automatically.
# Put it next to your tests (or in a parent folder) and every test below it
# can request those fixtures by name. There is nothing to import.

import pytest


@pytest.fixture
def signed_in_page(page):
    ...`,
        note: { ts: '<code>mergeTests</code> combines several extended <code>test</code> objects into one. Keep each file focused (auth, data, API) and merge them here.' } },
      { type: 'quiz', q: 'You need an expensive object (say, a catalog fetched from an API) that is identical for every test. Which is the best fit?', options: ['A <code>beforeEach</code> hook that fetches it every time', 'A worker-scoped fixture (<code>scope: \'worker\'</code>) or a <code>session</code> fixture in pytest', 'A <code>page</code> fixture override', 'A global variable assigned inside the first test'], answer: 1, why: 'Wider scopes build once and share. Doing it in a hook repeats the work per test, and a global assigned by one test makes every other test depend on it running first.' },
    ],
  });

  /* ------------------------------------------------------------------ page-objects */
  const TS_PAGES = {
    'pages/shows-page.ts': `import { type Locator, type Page } from '@playwright/test';

export class ShowsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly cards: Locator;
  readonly genre: Locator;
  readonly cartCount: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Upcoming shows' });
    this.cards = page.getByTestId('show-list').getByRole('article');
    this.genre = page.getByLabel('Genre');
    this.cartCount = page.getByTestId('cart-count');
  }

  async goto() {
    await this.page.goto('/demo/');
  }

  async filterByGenre(genre: string) {
    await this.genre.selectOption(genre);
  }

  card(title: string): Locator {
    return this.cards.filter({ has: this.page.getByRole('heading', { name: title }) });
  }

  async addToCart(title: string) {
    await this.card(title).getByRole('button', { name: 'Add to cart' }).click();
  }
}
`,
    'pages/checkout-page.ts': `import { type Locator, type Page } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;
  readonly name: Locator;
  readonly email: Locator;
  readonly show: Locator;
  readonly tickets: Locator;
  readonly premium: Locator;
  readonly terms: Locator;
  readonly submit: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.name = page.getByLabel('Full name');
    this.email = page.getByLabel('Email address');
    this.show = page.getByRole('combobox', { name: 'Show' });
    this.tickets = page.getByLabel('Tickets');
    this.premium = page.getByLabel('Premium');
    this.terms = page.getByLabel('I accept the terms and conditions');
    this.submit = page.getByRole('button', { name: 'Place order' });
    this.confirmation = page.getByRole('status');
  }

  async goto() {
    await this.page.goto('/demo/checkout.html');
  }

  async placeOrder(order: { name: string; email: string; show: string; tickets?: number; premium?: boolean }) {
    await this.name.fill(order.name);
    await this.email.fill(order.email);
    // The options load asynchronously; this locator waits until the option exists.
    const label = await this.show.locator('option', { hasText: order.show }).textContent();
    await this.show.selectOption({ label: label! });
    await this.tickets.fill(String(order.tickets ?? 1));
    if (order.premium) await this.premium.check();
    await this.terms.check();
    await this.submit.click();
  }
}
`,
  };

  const PY_PAGES = {
    'pages/shows_page.py': `from playwright.sync_api import Locator, Page


class ShowsPage:
    def __init__(self, page: Page):
        self.page = page
        self.heading = page.get_by_role("heading", name="Upcoming shows")
        self.cards = page.get_by_test_id("show-list").get_by_role("article")
        self.genre = page.get_by_label("Genre")
        self.cart_count = page.get_by_test_id("cart-count")

    def goto(self):
        self.page.goto("/demo/")

    def filter_by_genre(self, genre: str):
        self.genre.select_option(genre)

    def card(self, title: str) -> Locator:
        return self.cards.filter(has=self.page.get_by_role("heading", name=title))

    def add_to_cart(self, title: str):
        self.card(title).get_by_role("button", name="Add to cart").click()
`,
    'pages/checkout_page.py': `from playwright.sync_api import Page


class CheckoutPage:
    def __init__(self, page: Page):
        self.page = page
        self.name = page.get_by_label("Full name")
        self.email = page.get_by_label("Email address")
        self.show = page.get_by_role("combobox", name="Show")
        self.tickets = page.get_by_label("Tickets")
        self.premium = page.get_by_label("Premium")
        self.terms = page.get_by_label("I accept the terms and conditions")
        self.submit = page.get_by_role("button", name="Place order")
        self.confirmation = page.get_by_role("status")

    def goto(self):
        self.page.goto("/demo/checkout.html")

    def place_order(self, *, name, email, show, tickets=1, premium=False):
        self.name.fill(name)
        self.email.fill(email)
        # The options load asynchronously; this locator waits until the option exists.
        label = self.show.locator("option", has_text=show).text_content()
        self.show.select_option(label=label)
        self.tickets.fill(str(tickets))
        if premium:
            self.premium.check()
        self.terms.check()
        self.submit.click()
`,
  };

  SC.lesson({
    id: 'page-objects', level: 'runner', order: 4, minutes: 12,
    title: 'Page objects',
    summary: 'When ten tests click the same button, a redesign breaks ten files. A page object gives each part of the app one home for its locators and its verbs.',
    goals: ['Build a page object with locators and intent-revealing methods', 'Inject page objects through fixtures', 'Recognize the common ways page objects go wrong'],
    blocks: [
      { type: 'p', html: 'Tests that talk in selectors read like wiring diagrams: fill this label, click that button, wait for this text. A <b>page object</b> wraps one area of the app in a class so tests talk in <em>intent</em> instead: <code>checkout.placeOrder(...)</code>. When the form changes, you change one class.' },
      { type: 'diagram', html: D.layers([
        { label: 'Tests', items: [{ t: 'cart.spec.ts', s: 'what must be true', tone: 'pine' }, { t: 'checkout.spec.ts', tone: 'pine' }] },
        { label: 'Page objects', items: [{ t: 'ShowsPage', s: 'locators + verbs', tone: 'lime' }, { t: 'CheckoutPage', s: 'locators + verbs', tone: 'lime' }] },
        { label: 'Playwright', items: [{ t: 'page, locators, actions', s: 'getByRole, click, fill, …' }] },
      ]), caption: 'Tests depend on page objects; page objects depend on Playwright. Selectors live in exactly one layer.' },
      { type: 'h', text: 'A first page object' },
      { type: 'p', html: 'Two classes for the practice site. Locators are <b>properties</b>: Playwright locators are lazy descriptions, so creating them in the constructor costs nothing and they always find the current element. Methods are <b>verbs</b> that describe what a person does.' },
      { type: 'code', run: true, file: { ts: 'cart-flow.spec.ts', py: 'test_cart_flow.py' },
        extra: { ts: TS_PAGES, py: PY_PAGES },
        ts: `import { test, expect } from '@playwright/test';
import { ShowsPage } from './pages/shows-page';
import { CheckoutPage } from './pages/checkout-page';

test('add a show to the cart, then book it', async ({ page }) => {
  const shows = new ShowsPage(page);
  await shows.goto();
  await shows.addToCart('Salt and Iron');
  await expect(shows.cartCount).toHaveText('1');

  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await checkout.placeOrder({ name: 'Ada Lovelace', email: 'ada@example.com', show: 'Salt and Iron', tickets: 2 });

  await expect(checkout.confirmation).toContainText('2 × Salt and Iron');
});`,
        py: `from playwright.sync_api import Page, expect

from pages.shows_page import ShowsPage
from pages.checkout_page import CheckoutPage


def test_add_a_show_to_the_cart_then_book_it(page: Page):
    shows = ShowsPage(page)
    shows.goto()
    shows.add_to_cart("Salt and Iron")
    expect(shows.cart_count).to_have_text("1")

    checkout = CheckoutPage(page)
    checkout.goto()
    checkout.place_order(name="Ada Lovelace", email="ada@example.com", show="Salt and Iron", tickets=2)

    expect(checkout.confirmation).to_contain_text("2 × Salt and Iron")`,
        note: 'The page objects are shown under the code as extra files. Expand them to read the full classes.' },
      { type: 'callout', title: 'Assertions stay in the test', html: ['Page-object methods <em>do</em> things; tests <em>check</em> things. Notice <code>expect(shows.cartCount)</code> is in the test, and the page object only exposes the locator. This keeps the page object reusable: one test wants the badge to say 1, another wants 0.', 'A small helper such as <code>expectLoaded()</code> inside a page object is a fair exception when every test needs the same readiness check.'] },
      { type: 'h', text: 'Hand them out as fixtures' },
      { type: 'p', html: 'Creating <code>new ShowsPage(page)</code> in every test is noise. Make page objects fixtures, and a test just lists the ones it needs. Setup such as navigating can live in the fixture.' },
      { type: 'code', run: true, file: { ts: 'with-fixtures.spec.ts', py: 'test_with_fixtures.py' },
        extra: {
          ts: { ...TS_PAGES, 'fixtures.ts': `import { test as base } from '@playwright/test';
import { ShowsPage } from './pages/shows-page';
import { CheckoutPage } from './pages/checkout-page';

export const test = base.extend<{ showsPage: ShowsPage; checkoutPage: CheckoutPage }>({
  showsPage: async ({ page }, use) => {
    const showsPage = new ShowsPage(page);
    await showsPage.goto();
    await use(showsPage);
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
});

export { expect } from '@playwright/test';
` },
          py: { ...PY_PAGES, 'conftest.py': `import pytest
from playwright.sync_api import Page

from pages.shows_page import ShowsPage
from pages.checkout_page import CheckoutPage


@pytest.fixture
def shows_page(page: Page) -> ShowsPage:
    shows_page = ShowsPage(page)
    shows_page.goto()
    return shows_page


@pytest.fixture
def checkout_page(page: Page) -> CheckoutPage:
    return CheckoutPage(page)
` },
        },
        ts: `// "test" here is @playwright/test's test, extended with our page-object fixtures.
import { test, expect } from './fixtures';

test('filter by Opera leaves the two operas', async ({ showsPage }) => {
  await showsPage.filterByGenre('Opera');
  await expect(showsPage.cards).toHaveCount(2);
});

test('book premium seats', async ({ checkoutPage }) => {
  await checkoutPage.goto();
  await checkoutPage.placeOrder({ name: 'Grace Hopper', email: 'grace@example.com', show: 'Midnight at the Orchard', tickets: 1, premium: true });
  await expect(checkoutPage.confirmation).toContainText('Total $114');
});`,
        py: `from playwright.sync_api import expect


def test_filter_by_opera_leaves_the_two_operas(shows_page):
    shows_page.filter_by_genre("Opera")
    expect(shows_page.cards).to_have_count(2)


def test_book_premium_seats(checkout_page):
    checkout_page.goto()
    checkout_page.place_order(name="Grace Hopper", email="grace@example.com", show="Midnight at the Orchard", tickets=1, premium=True)
    expect(checkout_page.confirmation).to_contain_text("Total $114")`,
        note: 'No <code>new</code>, no import of the page classes in the tests. The fixture file (<code>fixtures.ts</code> or <code>conftest.py</code>) is shown under the code.' },
      { type: 'h', text: 'Component objects' },
      { type: 'p', html: 'Not everything is a page. A show card, a cart panel or a date picker appears on many pages. Model it as a <b>component object</b> that is built from a root locator. Everything inside it is found <em>relative to that root</em>, so the same class works for any card.' },
      { type: 'code', file: { ts: 'pages/show-card.ts', py: 'pages/show_card.py' },
        ts: `import { type Locator } from '@playwright/test';

export class ShowCard {
  readonly title: Locator;
  readonly price: Locator;
  readonly addToCart: Locator;

  constructor(readonly root: Locator) {
    this.title = root.getByRole('heading');
    this.price = root.locator('.price');
    this.addToCart = root.getByRole('button', { name: /Add to cart|Sold out/ });
  }
}

// In ShowsPage:
//   card(title: string) { return new ShowCard(this.cards.filter({ hasText: title })); }`,
        py: `from playwright.sync_api import Locator


class ShowCard:
    def __init__(self, root: Locator):
        self.root = root
        self.title = root.get_by_role("heading")
        self.price = root.locator(".price")
        self.add_to_cart = root.get_by_role("button", name=re.compile("Add to cart|Sold out"))


# In ShowsPage:
#   def card(self, title): return ShowCard(self.cards.filter(has_text=title))`,
        note: { py: 'Add <code>import re</code> at the top of the file.' } },
      { type: 'h', text: 'Ways page objects go wrong' },
      { type: 'table', head: ['Smell', 'Why it hurts', 'Do this instead'], rows: [
        ['One giant <code>AppPage</code> with 80 methods', 'Every change touches it; nobody can find anything', 'One class per page or component, named after what a person sees'],
        ['Hidden waits (<code>waitForTimeout(2000)</code>) inside methods', 'Slow, flaky, and the test cannot see why', 'Rely on auto-waiting; wait on a visible condition with <code>expect</code>'],
        ['Methods that assert and act together', 'The page object cannot serve a test that expects a different outcome', 'Return nothing; assert in the test'],
        ['Constructors that navigate', 'You cannot build the object without side effects', 'Navigate in an explicit <code>goto()</code> or in a fixture'],
        ['Copying locators into tests "just this once"', 'The redesign breaks both places', 'Add a property to the page object'],
        ['A page object for a page that has three tests', 'Indirection with no payoff', 'Start with plain tests; extract when the second duplicate appears'],
      ] },
      { type: 'exercise', prompt: 'Here is a <code>LoginPage</code> and a test for a successful sign-in. Add a second test that signs in with a wrong password and asserts that the alert says <b>Wrong email or password</b>.',
        hint: 'Call <code>login.signIn(\'demo@playhouse.test\', \'wrong\')</code>, then <code>expect(login.error).toHaveText(\'Wrong email or password\')</code>. The page object already exposes <code>error</code> as a locator.',
        file: { ts: 'login.spec.ts', py: 'test_login.py' },
        extra: {
          ts: { 'pages/login-page.ts': `import { type Locator, type Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/demo/login.html');
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}
` },
          py: { 'pages/login_page.py': `from playwright.sync_api import Page


class LoginPage:
    def __init__(self, page: Page):
        self.page = page
        self.email = page.get_by_label("Email")
        self.password = page.get_by_label("Password")
        self.submit = page.get_by_role("button", name="Sign in")
        self.error = page.get_by_role("alert")

    def goto(self):
        self.page.goto("/demo/login.html")

    def sign_in(self, email: str, password: str):
        self.email.fill(email)
        self.password.fill(password)
        self.submit.click()
` },
        },
        ts: `import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/login-page';

test('signs in with the demo account', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn('demo@playhouse.test', 'stage123');
  await expect(page.getByRole('heading', { name: 'Welcome back, Demo Patron' })).toBeVisible();
});

// TODO: add a test for a wrong password.`,
        py: `from playwright.sync_api import Page, expect

from pages.login_page import LoginPage


def test_signs_in_with_the_demo_account(page: Page):
    login = LoginPage(page)
    login.goto()
    login.sign_in("demo@playhouse.test", "stage123")
    expect(page.get_by_role("heading", name="Welcome back, Demo Patron")).to_be_visible()


# TODO: add a test for a wrong password.` },
      { type: 'quiz', q: 'Where should <code>expect(checkout.confirmation).toContainText(...)</code> normally live?', options: ['Inside <code>CheckoutPage.placeOrder()</code>', 'In the test, with the page object only exposing the locator', 'In a global <code>afterEach</code> hook', 'In the fixture that creates <code>CheckoutPage</code>'], answer: 1, why: 'Different tests expect different outcomes from the same action. Keeping the assertion in the test lets the page object stay a neutral description of the page.' },
    ],
  });

  /* ------------------------------------------------------------------ debugging */
  SC.lesson({
    id: 'debugging', level: 'runner', order: 5, minutes: 12,
    title: 'Debugging toolkit',
    summary: 'Failures are cheap to fix when you can see what happened. Learn to read the error, replay the run in the trace viewer, and step through a live browser.',
    goals: ['Read a timeout error and its call log', 'Open and use the trace viewer', 'Choose between UI mode, the Inspector and codegen'],
    blocks: [
      { type: 'p', html: 'The goal of debugging is to see the page as the test saw it. Playwright gives you tools for each level of difficulty. Use them in order, cheapest first: most failures are solved by the first or second.' },
      { type: 'diagram', html: D.ladder([
        { t: 'Read the error and call log', s: 'Which locator? What did it expect? What did it find?', tag: 'seconds' },
        { t: 'Open the trace', s: 'Replay every action with before/after DOM, network and console', tag: '1 minute' },
        { t: 'UI mode (TypeScript)', s: 'Watch mode with a timeline, locator picker, and time travel', tag: 'minutes', tone: 'warn' },
        { t: 'Inspector: --debug or page.pause()', s: 'Run step by step in a real browser and try locators live', tag: 'minutes', tone: 'warn' },
        { t: 'Codegen', s: 'Record the flow, copy a better locator, compare with yours', tag: 'when stuck on a locator', tone: 'warn' },
      ]), caption: 'Start at the top. Most failures never need more than the first two rungs.' },
      { type: 'h', text: 'Read the error first' },
      { type: 'p', html: 'This test fails on purpose. The practice site has no <b>Buy now</b> button (it is called <b>Add to cart</b>). Run it, then read the output on the Stage panel from top to bottom.' },
      { type: 'code', run: true, expectFail: true, file: { ts: 'broken.spec.ts', py: 'test_broken.py' },
        ts: `import { test, expect } from '@playwright/test';

test('there is a buy button on the shows page', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('button', { name: 'Buy now' })).toBeVisible({ timeout: 3000 });
});`,
        py: `from playwright.sync_api import Page, expect


def test_there_is_a_buy_button_on_the_shows_page(page: Page):
    page.goto("/demo/")
    expect(page.get_by_role("button", name="Buy now")).to_be_visible(timeout=3000)`,
        note: 'This block is expected to fail. After the run, press <b>Open trace viewer</b> on the Stage panel.' },
      { type: 'list', items: [
        '<b>The headline</b> names the assertion that failed, so you know the intent.',
        '<b>Locator</b> is exactly what you asked for. Compare it with what is on the page: here the accessible name differs.',
        '<b>Expected / Timeout</b> tell you the target condition and how long Playwright kept retrying.',
        '<b>Error: element(s) not found</b> is the observation: the locator matched nothing. A different message such as "strict mode violation" would mean it matched <em>several</em>, and "not visible" means it matched but is hidden.',
        '<b>Call log</b> lists each retry step. It is the quickest way to see whether the element never appeared or appeared but was not actionable.',
        '<b>Page snapshot.</b> Python prints an ARIA snapshot (an outline of the roles and names on the page) under the error. TypeScript saves the same outline to the <code>error-context.md</code> file listed as "Error Context". Scan it for the real name of the control you were looking for.',
      ] },
      { type: 'h', text: 'The trace viewer' },
      { type: 'p', html: 'A trace is a recording of a test run: every action, the page before and after it, the network traffic and the console. You do not need to re-run anything. Press <b>Open trace viewer</b> on the Stage above (or run <code>npx playwright show-trace path/to/trace.zip</code>) and a window opens on your desktop.' },
      { type: 'cards', items: [
        { title: 'Actions', html: 'Every Playwright call with duration. Failed steps are red. Click one to travel to that moment.' },
        { title: 'Before / After / Action', html: 'The live DOM snapshot at the time. You can inspect elements, copy locators, and see exactly where the click landed.' },
        { title: 'Network', html: 'Requests with status, timing and bodies. Look here when the UI shows an error.' },
        { title: 'Console', html: 'Page logs and errors. Often the real reason a feature failed.' },
        { title: 'Source', html: 'The line of your test that ran the selected action.' },
        { title: 'Errors', html: 'The same message you saw in the terminal, next to the timeline.' },
      ] },
      { type: 'h', text: 'Deciding when to record' },
      { type: 'table', head: ['Mode', 'Records', 'Typical use'], rows: [
        ['<code>off</code>', 'never', 'quick local runs'],
        ['<code>on</code>', 'every test', 'learning, or debugging a suite (slower, big files)'],
        ['<code>retain-on-failure</code>', 'every test, keeps only failed', 'local and CI, cheap on disk'],
        ['<code>on-first-retry</code>', 'only the first retry of a failed test', 'CI default: no cost for passing tests'],
        ['<code>on-all-retries</code>', 'every retry', 'chasing a stubborn flaky test'],
        ['<code>retain-on-first-failure</code>', 'only the first run, not retries', 'when retries add noise'],
      ] },
      { type: 'code', file: { ts: 'playwright.config.ts (excerpt)', py: 'pytest flags' },
        ts: `use: {
  trace: 'retain-on-failure',      // or 'on-first-retry' when you also use retries
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
},`,
        py: `# pytest.ini
[pytest]
addopts = --tracing retain-on-failure --screenshot only-on-failure --video retain-on-failure

# open a trace afterwards:
#   playwright show-trace test-results/<test-folder>/trace.zip`,
        note: { py: 'Python values are <code>on</code>, <code>off</code> and <code>retain-on-failure</code>; screenshots add <code>only-on-failure</code>. Artifacts land in the <code>--output</code> folder.' } },
      { type: 'h', text: 'Step through it live' },
      { type: 'table', head: ['Tool', 'TypeScript', 'Python'], rows: [
        ['UI mode: timeline, watch, time travel', '<code>npx playwright test --ui</code>', '<em>not available</em>'],
        ['Inspector: step, pick locators', '<code>npx playwright test --debug</code>', '<code>PWDEBUG=1 pytest -s</code>'],
        ['Pause at one line', '<code>await page.pause()</code>', '<code>page.pause()</code>'],
        ['Trace viewer', '<code>npx playwright show-trace trace.zip</code>', '<code>playwright show-trace trace.zip</code>'],
        ['API call log in the terminal', '<code>DEBUG=pw:api npx playwright test</code>', '<code>DEBUG=pw:api pytest -s</code>'],
      ] },
      { type: 'cmd', ts: 'npx playwright test --debug -g "buy button"', py: 'PWDEBUG=1 pytest -s -k buy_button   # PowerShell: $env:PWDEBUG=1; pytest -s -k buy_button' },
      { type: 'callout', title: 'What --debug does', html: '<code>--debug</code> is a shortcut for <code>PWDEBUG=1</code> with the timeout turned off, one worker, and the browser <b>headed</b>. The Inspector opens, the test pauses before its first action, and you press the step button to go one call at a time. <code>page.pause()</code> does the same at a spot you choose, and it only pauses when the browser is headed.' },
      { type: 'callout', tone: 'tip', title: 'Debugging in VS Code', html: 'The Playwright extension runs a single test from the gutter, shows the browser live, and lets you set breakpoints and pick locators from the page. It works for TypeScript; for Python, use VS Code\'s pytest support with <code>PWDEBUG=1</code>.' },
      { type: 'h', text: 'Codegen: let Playwright write the locator' },
      { type: 'p', html: 'Codegen opens a browser and an Inspector window. You click through your app and it writes the code. Even if you never keep generated code, it is the quickest way to learn which locator Playwright would choose for an element. Use <b>Pick locator</b> to hover over any element and copy its suggested locator, and the assertion buttons to add <code>toBeVisible</code>, <code>toHaveText</code> or <code>toHaveValue</code> checks.' },
      { type: 'cmd', ts: 'npx playwright codegen http://localhost:4173/demo/', py: 'playwright codegen --target python-pytest -o test_recorded.py http://localhost:4173/demo/' },
      { type: 'list', items: [
        '<code>--target</code> picks the language: <code>javascript</code>, <code>playwright-test</code>, <code>python</code>, <code>python-async</code>, <code>python-pytest</code>, and more.',
        '<code>--device "iPhone 11"</code> records in an emulated device. <code>-o file</code> saves the result.',
        '<code>--save-storage auth.json</code> and <code>--load-storage auth.json</code> record signed-in flows (see <a href="#/lesson/auth-state">authentication and state</a>).',
      ] },
      { type: 'callout', tone: 'warn', title: 'Treat generated code as a draft', html: 'Codegen records what you did, not what you meant. Rename the test, replace brittle locators with role-based ones, delete incidental clicks, and move repeated steps into page objects.' },
      { type: 'h', text: 'Listen to the page itself' },
      { type: 'p', html: 'When the UI misbehaves, ask the page what it logged and what its requests returned. This script forces the shows API to return an error with <code>page.route</code> (see <a href="#/lesson/network">network control</a>) and prints everything the page and browser report.' },
      { type: 'code', run: true, file: { ts: 'listen.mts', py: 'listen.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

page.on('console', (msg) => console.log('[console.' + msg.type() + ']', msg.text()));
page.on('pageerror', (err) => console.log('[pageerror]', err.message));
page.on('response', (res) => {
  if (res.status() >= 400) console.log('[http ' + res.status() + ']', res.url());
});

// Make the API fail so the page has something to complain about.
await page.route('**/api/shows*', (route) =>
  route.fulfill({ status: 500, json: { error: 'Box office is on fire' } }));

await page.goto('http://localhost:4173/demo/');
await page.getByRole('alert').waitFor();
console.log('Alert says:', await page.getByRole('alert').textContent());

await page.screenshot({ path: 'broken.png' });
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    page.on("console", lambda msg: print(f"[console.{msg.type}]", msg.text))
    page.on("pageerror", lambda err: print("[pageerror]", err))
    page.on("response", lambda res: print(f"[http {res.status}]", res.url) if res.status >= 400 else None)

    # Make the API fail so the page has something to complain about.
    page.route(
        "**/api/shows*",
        lambda route: route.fulfill(status=500, json={"error": "Box office is on fire"}),
    )

    page.goto("http://localhost:4173/demo/")
    page.get_by_role("alert").wait_for()
    print("Alert says:", page.get_by_role("alert").text_content())

    page.screenshot(path="broken.png")
    browser.close()` },
      { type: 'quiz', q: 'You run CI with <code>retries: 2</code> and want traces only for tests that needed a retry, with no cost for tests that pass first time. Which trace setting fits?', options: ['<code>trace: \'on\'</code>', '<code>trace: \'on-first-retry\'</code>', '<code>trace: \'off\'</code> and add <code>page.pause()</code>', '<code>trace: \'retain-on-failure\'</code> only'], answer: 1, why: '<code>on-first-retry</code> starts recording only when a failed test is retried, so passing tests pay nothing and every flaky test leaves a trace behind. <code>retain-on-failure</code> also works, but it records every test and discards the passing ones.' },
    ],
  });
})();
