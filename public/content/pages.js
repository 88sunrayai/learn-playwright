// Reference pages: capability map, cheatsheet, practice-site guide.
// Facts here were checked against the installed Playwright 1.66 packages (TS typings + Python generated API + both CLIs).
(() => {
  const SC = window.Stagecraft; const D = window.D;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const c = (s) => `<code>${esc(s)}</code>`;
  const Y = '<span class="yes">✓</span>';
  const N = '<span class="no">—</span>';
  const P = (t = 'partial') => `<span class="part">${t}</span>`;
  const L = (id, t) => `<a href="#/lesson/${id}">${t}</a>`;

  /* =========================================================================================
     CAPABILITY MAP
     ========================================================================================= */
  const MAP_HEAD = ['Capability', 'TS library', 'TS runner', 'Python library', 'pytest-playwright', 'Learn it in'];

  SC.page('map', {
    title: 'Capability map',
    eyebrow: 'Reference',
    lede: 'Everything Playwright can do, sorted by framework. "Playwright" is a family of packages, and the same feature is sometimes built in for one of them and an add-on for another. This page says which, checked against version 1.66.',
    blocks: [
      { type: 'h', text: 'The product family' },
      { type: 'p', html: 'Read the diagram bottom-up: browsers at the bottom, one automation library per language on top of them, a test framework on top of that, then tooling and AI features. Java and .NET have their own libraries and test integrations too; this guide covers the two most popular, TypeScript and Python.' },
      { type: 'diagram', caption: 'Which layer a feature lives in decides which languages get it. Test-runner features (sharding, UI mode, the HTML report, Test Agents) belong to <code>@playwright/test</code> and are not part of the Python library.',
        html: D.layers([
          { label: 'AI features', items: [
            { t: 'Playwright MCP', s: 'an MCP server that lets an AI agent drive a browser: npx playwright mcp', tone: 'info' },
            { t: 'playwright-cli', s: 'browser commands for coding agents', tone: 'info' },
            { t: 'Test Agents', s: 'planner, generator, healer. Created with init-agents (TS runner only)', tone: 'info' },
            { t: 'WebMCP', s: 'page.webmcp: call tools a page registers (experimental)', tone: 'info' } ] },
          { label: 'Tooling', items: [
            { t: 'Codegen', s: 'records actions as code', tone: 'lime' },
            { t: 'Inspector', s: 'step through, pick locators', tone: 'lime' },
            { t: 'Trace Viewer', s: 'time-travel through a run', tone: 'lime' },
            { t: 'UI mode + HTML report', s: 'TS runner only', tone: 'lime' },
            { t: 'VS Code extension', s: 'for the TS/JS runner', tone: 'lime' } ] },
          { label: 'Test framework', items: [
            { t: '@playwright/test', s: 'TypeScript/JavaScript runner: test, expect, fixtures, projects, workers, sharding, reporters', tone: 'pine' },
            { t: 'pytest-playwright', s: 'Python plugin: page/context fixtures and CLI flags. pytest is the runner', tone: 'pine' } ] },
          { label: 'Automation library', items: [
            { t: 'playwright (npm)', s: 'launch browsers, pages, locators, network, tracing', tone: 'pine' },
            { t: 'playwright (PyPI)', s: 'the same API in snake_case, sync and async flavors', tone: 'pine' },
            { t: 'Java and .NET', s: 'also exist, not covered here', tone: 'ghost' } ] },
          { label: 'Browsers', items: [
            { t: 'Chromium', s: 'plus Chrome and Edge channels' },
            { t: 'Firefox', s: 'Playwright-patched build' },
            { t: 'WebKit', s: 'the Safari engine, on any OS' } ] },
        ]) },

      { type: 'h', text: 'Capability matrix' },
      { type: 'callout', tone: 'note', title: 'How to read the tables', html: [
        `${Y} built in. ${P()} possible but different, limited, or needs an add-on. ${N} not available.`,
        '<b>TS library</b> is the <code>playwright</code> npm package used in plain scripts. <b>TS runner</b> is <code>@playwright/test</code>, which includes the library. <b>Python library</b> is the <code>playwright</code> pip package in plain scripts. <b>pytest-playwright</b> adds fixtures and flags on top of it.' ] },

      { type: 'h', text: 'Driving the browser', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['Chromium, Firefox and WebKit', Y, Y, Y, Y, L('what-is-playwright', 'What Playwright is')],
        ['Auto-waiting and actionability checks', Y, Y, Y, Y, L('auto-waiting', 'Auto-waiting')],
        ['Role, label, text and test-id locators', Y, Y, Y, Y, L('locators', 'Locators')],
        ['Filter, <code>and</code>/<code>or</code>, <code>describe</code>, <code>within</code>', Y, Y, Y, Y, L('locators', 'Locators')],
        ['Iframes and open shadow DOM', Y, Y, Y, Y, L('frames-dialogs-popups', 'Frames, dialogs, popups')],
        ['Dialogs, popups and multiple tabs', Y, Y, Y, Y, L('frames-dialogs-popups', 'Frames, dialogs, popups')],
        ['File upload, download and file chooser', Y, Y, Y, Y, L('files', 'Files')],
        ['Drop files onto a page (<code>locator.drop</code>)', Y, Y, Y, Y, L('files', 'Files')],
        ['Isolated browser contexts (multi-user tests)', Y, Y, Y, Y, L('what-is-playwright', 'What Playwright is')],
        ['Auto-dismiss popups (<code>addLocatorHandler</code>)', Y, Y, Y, Y, L('flakiness', 'Flakiness')],
        ['Device, locale, timezone and color-scheme emulation', Y, Y, Y, `${Y} <small>(<code>--device</code>)</small>`, L('emulation', 'Emulation')],
        ['Geolocation and permissions', Y, Y, Y, Y, L('emulation', 'Emulation')],
        ['Clock control (<code>page.clock</code>)', Y, Y, Y, Y, L('emulation', 'Emulation')],
        ['Web Storage helpers (<code>page.localStorage</code>)', Y, Y, Y, Y, L('auth-state', 'Auth state')],
        ['WebAuthn passkeys (<code>context.credentials</code>)', Y, Y, Y, Y, L('whats-new', 'What is new')],
      ] },

      { type: 'h', text: 'Network and state', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['Intercept, mock, modify and abort requests (<code>route</code>)', Y, Y, Y, Y, L('network', 'Network')],
        ['HAR recording and replay', Y, Y, Y, Y, L('network', 'Network')],
        ['WebSocket mocking (<code>routeWebSocket</code>)', Y, Y, Y, Y, L('network', 'Network')],
        ['API testing (<code>APIRequestContext</code>)', Y, `${Y} <small>(<code>request</code> fixture)</small>`, Y, `${Y} <small>(<code>playwright.request</code>)</small>`, L('api-testing', 'API testing')],
        ['Reuse login with <code>storageState</code>', Y, Y, Y, Y, L('auth-state', 'Auth state')],
        ['Setup projects that run before other projects', N, Y, N, P('use a session fixture'), L('auth-state', 'Auth state')],
      ] },

      { type: 'h', text: 'Verification', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['Web-first assertions that retry (<code>expect</code>)', P('import from @playwright/test'), Y, Y, Y, L('assertions', 'Assertions')],
        ['Soft assertions (<code>expect.soft</code>)', N, Y, P('raises outside pytest'), Y, L('assertions', 'Assertions')],
        ['Polling blocks (<code>expect.poll</code>, <code>toPass</code>)', N, Y, N, N, L('assertions', 'Assertions')],
        ['Screenshots of pages and elements', Y, Y, Y, Y, L('first-script', 'Your first script')],
        ['Visual comparison (<code>toHaveScreenshot</code>)', N, Y, N, N, L('visual-aria-a11y', 'Visual, ARIA, a11y')],
        ['Read an ARIA snapshot (<code>ariaSnapshot()</code>)', Y, Y, Y, Y, L('visual-aria-a11y', 'Visual, ARIA, a11y')],
        ['Assert an ARIA snapshot (<code>toMatchAriaSnapshot</code>)', N, `${Y} <small>(inline or file)</small>`, `${Y} <small>(YAML string)</small>`, `${Y} <small>(YAML string)</small>`, L('visual-aria-a11y', 'Visual, ARIA, a11y')],
        ['Accessibility audits with axe', P('add-on'), P('add-on'), P('add-on'), P('add-on'), L('visual-aria-a11y', 'Visual, ARIA, a11y')],
      ] },

      { type: 'h', text: 'Running tests at scale', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['<code>test()</code>, hooks, <code>describe</code> blocks', N, Y, N, `${Y} <small>(pytest)</small>`, L('first-test', 'Your first test')],
        ['Fixtures with setup and teardown', N, Y, N, `${Y} <small>(pytest fixtures)</small>`, L('hooks-fixtures', 'Hooks and fixtures')],
        ['Parameterized tests', N, Y, N, Y, L('hooks-fixtures', 'Hooks and fixtures')],
        ['Tags, skip, fixme, slow, annotations', N, Y, N, `${Y} <small>(markers)</small>`, L('hooks-fixtures', 'Hooks and fixtures')],
        ['Projects: browser matrix and dependencies', N, Y, N, P('repeat <code>--browser</code>'), L('config', 'Config')],
        ['Parallel workers', N, Y, N, P('pytest-xdist'), L('parallel-isolation', 'Parallelism')],
        ['Sharding across CI machines (<code>--shard</code>)', N, Y, N, N, L('parallel-isolation', 'Parallelism')],
        ['Retries, including rules by error message (1.66)', N, Y, N, P('pytest-rerunfailures'), L('flakiness', 'Flakiness')],
        ['Start your app first (<code>webServer</code>)', N, Y, N, P('write a fixture'), L('config', 'Config')],
        ['Reporters: list, HTML, JSON, JUnit, blob, GitHub, failures', N, Y, N, P('JUnit XML built in'), L('ci-reporting', 'CI and reporting')],
        ['Merge sharded reports (<code>merge-reports</code>)', N, Y, N, N, L('ci-reporting', 'CI and reporting')],
        ['Component testing (<code>mount</code>)', N, `${P('experimental')}`, N, N, L('whats-new', 'What is new')],
        ['Run under Bun (<code>bunx --bun playwright test</code>)', N, Y, N, N, L('whats-new', 'What is new')],
        ['Official Docker images', Y, Y, Y, Y, L('ci-reporting', 'CI and reporting')],
      ] },

      { type: 'h', text: 'Debugging and tooling', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['Codegen (<code>playwright codegen</code>)', Y, Y, Y, `${Y} <small>(<code>--target python-pytest</code>)</small>`, L('debugging', 'Debugging')],
        ['Inspector, <code>page.pause()</code>, <code>PWDEBUG=1</code>', Y, Y, Y, Y, L('debugging', 'Debugging')],
        ['Trace Viewer', Y, `${Y} <small>(<code>trace</code> option)</small>`, Y, `${Y} <small>(<code>--tracing</code>)</small>`, L('debugging', 'Debugging')],
        ['UI mode (<code>--ui</code>)', N, Y, N, N, L('debugging', 'Debugging')],
        ['HTML report with embedded traces', N, Y, N, N, L('ci-reporting', 'CI and reporting')],
        ['Video recording', Y, Y, Y, `${Y} <small>(<code>--video</code>)</small>`, L('debugging', 'Debugging')],
        ['Screencast API (<code>page.screencast</code>)', Y, Y, Y, Y, L('whats-new', 'What is new')],
        ['Run a trace from the command line (<code>trace</code>)', Y, Y, Y, Y, L('debugging', 'Debugging')],
      ] },

      { type: 'h', text: 'AI and agents', level: 3 },
      { type: 'table', head: MAP_HEAD, rows: [
        ['Playwright MCP server (<code>playwright mcp</code>)', Y, Y, Y, Y, L('whats-new', 'What is new')],
        ['<code>playwright cli</code> for coding agents', Y, Y, Y, Y, L('whats-new', 'What is new')],
        ['Test Agents: planner, generator, healer (<code>init-agents</code>)', N, Y, N, N, L('whats-new', 'What is new')],
        ['WebMCP tools (<code>page.webmcp</code>, experimental)', Y, Y, Y, Y, L('whats-new', 'What is new')],
      ] },

      { type: 'h', text: 'Where Python and TypeScript really differ' },
      { type: 'p', html: 'The locator and action APIs are the same in both languages. The gaps are almost all in the <em>test runner</em> layer, because Python uses pytest instead of Playwright\'s own runner. I checked each row below against the installed 1.66 packages.' },
      { type: 'table', head: ['Gap', 'TypeScript', 'Python (1.66)'], rows: [
        ['Visual comparison', `${c('await expect(page).toHaveScreenshot()')} with stored baselines and <code>-u</code> to update`, 'No <code>to_have_screenshot</code> on page or locator assertions. Take <code>page.screenshot()</code> and compare it with an image library or a community pytest plugin.'],
        ['Polling assertions', `${c('expect.poll()')} and ${c('expect(...).toPass()')}`, 'Not available. Prefer built-in <code>expect</code> retries, or write a small retry loop.'],
        ['Soft assertions', 'Anywhere inside the runner', `${c('expect.soft(...)')} exists but needs pytest-playwright; in a plain script it raises <code>RuntimeError</code>.`],
        ['Sharding and merged reports', `${c('--shard 1/3')}, ${c('merge-reports')}`, 'Not built in. The <code>playwright</code> command has no <code>test</code>, <code>show-report</code> or <code>merge-reports</code>.'],
        ['UI mode and HTML report', 'Built in', 'Not available. Use traces (<code>--tracing</code>) and <code>playwright show-trace</code>.'],
        ['Test Agents and component testing', `${c('init-agents')}, ${c('mount')} fixture`, 'Not available.'],
        ['Remote browser server', c('browserType.launchServer()'), `No <code>launch_server</code>. <code>connect</code> and <code>connect_over_cdp</code> exist.`],
        ['<code>locateOnlyVisible</code> option', 'Context and <code>test.use</code> option (1.66)', 'Not exposed on <code>new_context</code> in 1.66.'],
        ['Config and projects', `One ${c('playwright.config.ts')}`, 'pytest.ini, <code>conftest.py</code> and fixtures such as <code>browser_context_args</code>.'],
        ['Steps in reports', c('test.step()'), 'No equivalent step reporting.'],
      ] },
      { type: 'callout', tone: 'py', html: 'Python also ships an <b>async</b> API (<code>playwright.async_api</code>) with identical names. Use it when your code already lives in <code>asyncio</code>. Everything on this page applies to both flavors.' },

      { type: 'h', text: 'Which should I choose?' },
      { type: 'cards', items: [
        { title: 'TypeScript + @playwright/test', html: '<b>Pick it when</b> you start a new project, your team writes JavaScript, or you want the full toolbox out of the box: visual comparisons, UI mode, sharding, rich reports, agents. <b>Trade-off:</b> a Node.js toolchain.' },
        { title: 'Python + pytest-playwright', html: '<b>Pick it when</b> your team and tooling are already Python: data, backend or QA engineers, shared helper code, the pytest plugin ecosystem. <b>Trade-off:</b> you assemble some pieces yourself (parallelism, sharding, visual diffs).' },
        { title: 'Library only', html: '<b>Pick it for</b> scraping, screenshots, PDFs, one-off automation and custom orchestration, in either language. <b>Trade-off:</b> you own assertions, parallelism and reporting.' },
      ] },
      { type: 'table', head: ['If you need…', 'Lean towards'], rows: [
        ['Pixel-diff visual regression with baselines', 'TypeScript runner'],
        ['CI split across many machines with one merged report', 'TypeScript runner'],
        ['AI agents that plan, write and repair tests', 'TypeScript runner (Test Agents). MCP works with either language.'],
        ['Test helpers shared with a Python backend or data code', 'Python + pytest'],
        ['The pytest ecosystem: parametrize, markers, plugins', 'Python + pytest'],
        ['A script that scrapes, screenshots or fills a form', 'Library, in the language you know'],
      ] },
      { type: 'p', html: 'Skills transfer almost completely. If you learn locators, auto-waiting and the debugging tools in one language, you can read and write the other the same afternoon. Use the ' + `<a href="#/cheatsheet">cheatsheet</a>` + ' to translate.' },

      { type: 'h', text: 'Learning route by topic' },
      { type: 'table', head: ['Topic', 'Core idea', 'Start here', 'Then'], rows: [
        ['Getting started', 'Launch, navigate, read, close', L('what-is-playwright', 'What Playwright is'), `${L('setup', 'Setup')}, ${L('first-script', 'Your first script')}`],
        ['Finding elements', 'Prefer role and label over CSS', L('locators', 'Locators'), L('actions', 'Actions')],
        ['Timing', 'Actions wait, assertions retry', L('auto-waiting', 'Auto-waiting'), L('assertions', 'Assertions')],
        ['Test structure', 'Isolated tests, shared setup', L('first-test', 'Your first test'), `${L('config', 'Config')}, ${L('hooks-fixtures', 'Hooks and fixtures')}, ${L('page-objects', 'Page objects')}`],
        ['Finding out why it failed', 'Trace first, guess second', L('debugging', 'Debugging'), L('flakiness', 'Flakiness')],
        ['Complex pages', 'Frames, popups, files', L('frames-dialogs-popups', 'Frames, dialogs, popups'), L('files', 'Files')],
        ['Login and sessions', 'Log in once, reuse the state', L('auth-state', 'Auth state'), L('api-testing', 'API testing')],
        ['Network', 'Control what the page sees', L('network', 'Network'), L('api-testing', 'API testing')],
        ['Devices and environments', 'Emulate, then assert', L('emulation', 'Emulation'), L('visual-aria-a11y', 'Visual, ARIA, a11y')],
        ['Scale and CI', 'Parallel, sharded, reported', L('parallel-isolation', 'Parallelism'), L('ci-reporting', 'CI and reporting')],
        ['Newest features and AI', 'MCP, agents, 1.5x to 1.66 changes', L('whats-new', 'What is new'), L('capstone', 'Capstone')],
      ] },
      { type: 'quiz', q: 'You need <code>toHaveScreenshot()</code> baselines and sharded CI runs. Which stack has both built in?',
        options: ['pytest-playwright', 'The Python library with a loop', '@playwright/test', 'Playwright MCP'], answer: 2,
        why: 'Visual comparison and sharding are features of the TypeScript test runner. Python can take screenshots and run in parallel with pytest-xdist, but it has no built-in baseline comparison or <code>--shard</code> flag.' },
    ],
  });

  /* =========================================================================================
     CHEATSHEET
     ========================================================================================= */
  const T3 = ['Task', 'TypeScript', 'Python'];
  const row = (task, ts, py) => [task, Array.isArray(ts) ? ts.map(c).join('<br>') : c(ts), Array.isArray(py) ? py.map(c).join('<br>') : c(py)];

  SC.page('cheatsheet', {
    title: 'Cheatsheet',
    eyebrow: 'Reference',
    lede: 'The same operation in TypeScript and Python, side by side. Names were checked against the Playwright 1.66 typings and the generated Python API.',
    blocks: [
      { type: 'callout', tone: 'py', title: 'Four rules that translate everything', html: [
        'Method names go from <code>camelCase</code> to <code>snake_case</code>: <code>getByRole</code> becomes <code>get_by_role</code>. Options become keyword arguments: <code>{ name: "Sign in" }</code> becomes <code>name="Sign in"</code>.',
        'Several TypeScript <em>methods</em> are Python <em>properties</em>: <code>locator.first()</code> is <code>locator.first</code>, <code>last()</code> is <code>last</code>, <code>response.ok()</code> is <code>response.ok</code>, <code>page.url()</code> is <code>page.url</code>.',
        'Python names that clash with keywords get an underscore: <code>route.continue_()</code>, <code>locator.and_()</code>, <code>locator.or_()</code>.',
        'Waiting for an event: TypeScript starts a promise, then acts. Python uses a <code>with page.expect_...() as info:</code> block. See the event patterns below.' ] },

      { type: 'h', text: 'Navigation and page state' },
      { type: 'table', head: T3, rows: [
        row('Open a URL', "await page.goto('/demo/')", 'page.goto("/demo/")'),
        row('Back, forward, reload', ['await page.goBack()', 'await page.goForward()', 'await page.reload()'], ['page.go_back()', 'page.go_forward()', 'page.reload()']),
        row('Wait for a URL', "await page.waitForURL('**/account.html')", 'page.wait_for_url("**/account.html")'),
        row('Wait for a load state', "await page.waitForLoadState('domcontentloaded')", 'page.wait_for_load_state("domcontentloaded")'),
        row('Title and URL', ['await page.title()', 'page.url()'], ['page.title()', 'page.url']),
        row('Set page HTML', "await page.setContent('<h1>Hi</h1>')", 'page.set_content("<h1>Hi</h1>")'),
        row('Resize the viewport', 'await page.setViewportSize({ width: 390, height: 844 })', 'page.set_viewport_size({"width": 390, "height": 844})'),
        row('Open another tab', 'const tab = await context.newPage()', 'tab = context.new_page()'),
      ] },

      { type: 'h', text: 'Locators' },
      { type: 'table', head: T3, rows: [
        row('By role (preferred)', "page.getByRole('button', { name: 'Sign in' })", 'page.get_by_role("button", name="Sign in")'),
        row('By label', "page.getByLabel('Email')", 'page.get_by_label("Email")'),
        row('By placeholder', "page.getByPlaceholder('Search by title')", 'page.get_by_placeholder("Search by title")'),
        row('By text', "page.getByText('Sold out', { exact: true })", 'page.get_by_text("Sold out", exact=True)'),
        row('By alt text', "page.getByAltText('Poster')", 'page.get_by_alt_text("Poster")'),
        row('By title attribute', "page.getByTitle('Close')", 'page.get_by_title("Close")'),
        row('By test id', "page.getByTestId('cart-count')", 'page.get_by_test_id("cart-count")'),
        row('CSS or XPath', ["page.locator('.card h3')", "page.locator('xpath=//h1')"], ['page.locator(".card h3")', 'page.locator("xpath=//h1")']),
        row('Chain into a region', "page.getByTestId('show-1').getByRole('button')", 'page.get_by_test_id("show-1").get_by_role("button")'),
        row('Filter by text or content', ["cards.filter({ hasText: 'Opera' })", "cards.filter({ has: page.getByRole('button', { name: 'Sold out' }) })", "cards.filter({ hasNotText: 'Opera' })"], ['cards.filter(has_text="Opera")', 'cards.filter(has=page.get_by_role("button", name="Sold out"))', 'cards.filter(has_not_text="Opera")']),
        row('First, last, nth', ['cards.first()', 'cards.last()', 'cards.nth(2)'], ['cards.first', 'cards.last', 'cards.nth(2)']),
        row('Combine two locators', ["a.and(b)", "a.or(b)"], ['a.and_(b)', 'a.or_(b)']),
        row('Inside an iframe', "page.frameLocator('iframe[title=\"Seat map\"]').getByRole('button', { name: 'A1' })", 'page.frame_locator(\'iframe[title="Seat map"]\').get_by_role("button", name="A1")'),
        row('Count and list', ['await cards.count()', 'await cards.all()'], ['cards.count()', 'cards.all()']),
        row('Name it for readable reports', "locator.describe('cart badge')", 'locator.describe("cart badge")'),
      ] },

      { type: 'h', text: 'Actions' },
      { type: 'table', head: T3, rows: [
        row('Click, double-click, right-click', ['await loc.click()', 'await loc.dblclick()', "await loc.click({ button: 'right' })"], ['loc.click()', 'loc.dblclick()', 'loc.click(button="right")']),
        row('Click with a modifier', "await loc.click({ modifiers: ['Shift'] })", 'loc.click(modifiers=["Shift"])'),
        row('Fill, clear', ["await loc.fill('hello')", 'await loc.clear()'], ['loc.fill("hello")', 'loc.clear()']),
        row('Type key by key', "await loc.pressSequentially('abc', { delay: 50 })", 'loc.press_sequentially("abc", delay=50)'),
        row('Press a key or shortcut', ["await loc.press('Enter')", "await page.keyboard.press('Control+A')"], ['loc.press("Enter")', 'page.keyboard.press("Control+A")']),
        row('Check, uncheck, set', ['await loc.check()', 'await loc.uncheck()', 'await loc.setChecked(true)'], ['loc.check()', 'loc.uncheck()', 'loc.set_checked(True)']),
        row('Choose from a select', ["await loc.selectOption('Comedy')", "await loc.selectOption({ label: 'Comedy' })"], ['loc.select_option("Comedy")', 'loc.select_option(label="Comedy")']),
        row('Hover, focus, blur', ['await loc.hover()', 'await loc.focus()', 'await loc.blur()'], ['loc.hover()', 'loc.focus()', 'loc.blur()']),
        row('Drag to a target', 'await chip.dragTo(zone)', 'chip.drag_to(zone)'),
        row('Upload files', ["await loc.setInputFiles('poster.txt')", 'await loc.setInputFiles([])'], ['loc.set_input_files("poster.txt")', 'loc.set_input_files([])']),
        row('Drop files on a zone (1.60)', "await zone.drop({ files: { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') } })", 'zone.drop(files={"name": "a.txt", "mimeType": "text/plain", "buffer": b"hi"})'),
        row('Scroll into view', 'await loc.scrollIntoViewIfNeeded()', 'loc.scroll_into_view_if_needed()'),
        row('Fire a DOM event', "await loc.dispatchEvent('click')", 'loc.dispatch_event("click")'),
        row('Mouse by coordinates', 'await page.mouse.click(100, 200)', 'page.mouse.click(100, 200)'),
      ] },

      { type: 'h', text: 'Reading values' },
      { type: 'table', head: T3, rows: [
        row('Text', ['await loc.textContent()', 'await loc.innerText()', 'await loc.allTextContents()'], ['loc.text_content()', 'loc.inner_text()', 'loc.all_text_contents()']),
        row('Input value, attribute', ['await loc.inputValue()', "await loc.getAttribute('href')"], ['loc.input_value()', 'loc.get_attribute("href")']),
        row('State checks (no waiting)', ['await loc.isVisible()', 'await loc.isEnabled()', 'await loc.isChecked()'], ['loc.is_visible()', 'loc.is_enabled()', 'loc.is_checked()']),
        row('Box and HTML', ['await loc.boundingBox()', 'await loc.innerHTML()'], ['loc.bounding_box()', 'loc.inner_html()']),
        row('Run JavaScript', ["await loc.evaluate((el) => el.scrollTop)", "await page.evaluate(() => navigator.language)"], ['loc.evaluate("el => el.scrollTop")', 'page.evaluate("() => navigator.language")']),
        row('ARIA snapshot (read)', 'await loc.ariaSnapshot()', 'loc.aria_snapshot()'),
      ] },
      { type: 'callout', tone: 'warn', html: 'The <code>is_*()</code> methods answer right now and do not wait. For checks in tests, use an assertion, which retries.' },

      { type: 'h', text: 'Assertions' },
      { type: 'table', head: T3, rows: [
        row('Visible, hidden, attached', ['await expect(loc).toBeVisible()', 'await expect(loc).toBeHidden()', 'await expect(loc).toBeAttached()'], ['expect(loc).to_be_visible()', 'expect(loc).to_be_hidden()', 'expect(loc).to_be_attached()']),
        row('Enabled, disabled, editable', ['await expect(loc).toBeEnabled()', 'await expect(loc).toBeDisabled()', 'await expect(loc).toBeEditable()'], ['expect(loc).to_be_enabled()', 'expect(loc).to_be_disabled()', 'expect(loc).to_be_editable()']),
        row('Checked, focused, empty, in viewport', ['toBeChecked()', 'toBeFocused()', 'toBeEmpty()', 'toBeInViewport()'], ['to_be_checked()', 'to_be_focused()', 'to_be_empty()', 'to_be_in_viewport()']),
        row('Text: exact or partial', ["await expect(loc).toHaveText('Upcoming shows')", "await expect(loc).toContainText('shows')"], ['expect(loc).to_have_text("Upcoming shows")', 'expect(loc).to_contain_text("shows")']),
        row('Text with a regex', 'await expect(loc).toHaveText(/shows$/)', 'expect(loc).to_have_text(re.compile(r"shows$"))'),
        row('Value, multiple values', ["await expect(loc).toHaveValue('2')", "await expect(sel).toHaveValues(['a', 'b'])"], ['expect(loc).to_have_value("2")', 'expect(sel).to_have_values(["a", "b"])']),
        row('Attribute, class, id', ["toHaveAttribute('href', '/x')", "toHaveClass(/card/)", "toContainClass('badge')", "toHaveId('q')"], ['to_have_attribute("href", "/x")', 'to_have_class(re.compile(r"card"))', 'to_contain_class("badge")', 'to_have_id("q")']),
        row('CSS and JS property', ["toHaveCSS('display', 'none')", "toHaveJSProperty('checked', true)"], ['to_have_css("display", "none")', 'to_have_js_property("checked", True)']),
        row('How many matches', 'await expect(cards).toHaveCount(8)', 'expect(cards).to_have_count(8)'),
        row('Accessible role and name', ["toHaveRole('button')", "toHaveAccessibleName('Sign in')", 'toHaveAccessibleDescription(...)', 'toHaveAccessibleErrorMessage(...)'], ['to_have_role("button")', 'to_have_accessible_name("Sign in")', 'to_have_accessible_description(...)', 'to_have_accessible_error_message(...)']),
        row('Page title and URL', ["await expect(page).toHaveTitle('Playhouse Box Office')", "await expect(page).toHaveURL(/account/)"], ['expect(page).to_have_title("Playhouse Box Office")', 'expect(page).to_have_url(re.compile(r"account"))']),
        row('ARIA snapshot (assert)', "await expect(loc).toMatchAriaSnapshot(`- heading \"Upcoming shows\"`)", 'expect(loc).to_match_aria_snapshot("- heading \\"Upcoming shows\\"")'),
        row('API response OK', 'await expect(response).toBeOK()', 'expect(response).to_be_ok()'),
        row('Negate', 'await expect(loc).not.toBeVisible()', 'expect(loc).not_to_be_visible()'),
        row('Custom timeout', 'await expect(loc).toBeVisible({ timeout: 10_000 })', 'expect(loc).to_be_visible(timeout=10_000)'),
        row('Custom failure message', "await expect(loc, 'cart badge').toHaveText('2')", 'expect(loc, "cart badge").to_have_text("2")'),
        row('Soft assertion', 'await expect.soft(loc).toHaveText(...)', 'expect.soft(loc).to_have_text(...)  # pytest only'),
        row('Set the default timeout', "expect: { timeout: 5_000 } in config", 'expect.set_options(timeout=5_000)'),
        row('Screenshot baseline', "await expect(page).toHaveScreenshot('home.png')", '# not available in Python'),
        row('Poll any async value', ["await expect.poll(() => getCount()).toBe(3)", 'await expect(async () => { ... }).toPass()'], '# not available in Python'),
      ] },
      { type: 'callout', tone: 'py', html: 'Python needs <code>import re</code> for regexes and <code>from playwright.sync_api import expect</code>. A string passed to <code>to_have_text</code> matches the whole text after whitespace normalization; use <code>to_contain_text</code> for a substring.' },

      { type: 'h', text: 'Waiting' },
      { type: 'table', head: T3, rows: [
        row('Wait for an element state', "await loc.waitFor({ state: 'visible' })", 'loc.wait_for(state="visible")'),
        row('States you can wait for', "'attached' | 'detached' | 'visible' | 'hidden'", '"attached" | "detached" | "visible" | "hidden"'),
        row('Wait for a JS condition', 'await page.waitForFunction(() => window.ready)', 'page.wait_for_function("() => window.ready")'),
        row('Wait for a network response', "const res = page.waitForResponse('**/api/orders')", 'with page.expect_response("**/api/orders") as info:'),
        row('Fixed sleep (avoid)', 'await page.waitForTimeout(500)', 'page.wait_for_timeout(500)'),
        row('Default action timeout', 'page.setDefaultTimeout(10_000)', 'page.set_default_timeout(10_000)'),
        row('Default navigation timeout', 'page.setDefaultNavigationTimeout(30_000)', 'page.set_default_navigation_timeout(30_000)'),
      ] },

      { type: 'h', text: 'Events: dialogs, popups, downloads' },
      { type: 'p', html: 'Playwright events follow one rule: <b>start listening before you trigger the action</b>. TypeScript keeps a promise and awaits it after the click. Python wraps the click in a <code>with</code> block. Dialogs are different: you register a handler, because the page is frozen until it is answered.' },
      { type: 'code', run: true, title: 'events', file: { ts: 'events.mts', py: 'events.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Dialogs: register the handler first. Without one, Playwright dismisses it.
page.once('dialog', (dialog) => dialog.accept());
await page.getByRole('button', { name: 'Show confirm' }).click();
console.log('Dialog result:', await page.locator('#dialog-result').textContent());

// Popups: start waiting, click, then await the promise.
const popupPromise = page.waitForEvent('popup');
await page.getByRole('button', { name: 'Open seat map popup' }).click();
const popup = await popupPromise;
await popup.waitForLoadState();
console.log('Popup title:', await popup.title());

// Downloads follow the same pattern.
const downloadPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Download programme' }).click();
const download = await downloadPromise;
console.log('Downloaded:', download.suggestedFilename());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # Dialogs: register the handler first. Without one, Playwright dismisses it.
    page.once("dialog", lambda dialog: dialog.accept())
    page.get_by_role("button", name="Show confirm").click()
    print("Dialog result:", page.locator("#dialog-result").text_content())

    # Popups: wrap the click in expect_popup.
    with page.expect_popup() as popup_info:
        page.get_by_role("button", name="Open seat map popup").click()
    popup = popup_info.value
    popup.wait_for_load_state()
    print("Popup title:", popup.title())

    # Downloads follow the same pattern.
    with page.expect_download() as download_info:
        page.get_by_role("link", name="Download programme").click()
    print("Downloaded:", download_info.value.suggested_filename)

    browser.close()`,
        note: { ts: 'Other events use the same shape: <code>filechooser</code>, <code>request</code>, <code>response</code>, <code>console</code>, <code>pageerror</code>, <code>websocket</code>.', py: 'Matching Python helpers: <code>expect_file_chooser</code>, <code>expect_request</code>, <code>expect_response</code>, <code>expect_console_message</code>, <code>expect_websocket</code>.' } },
      { type: 'table', head: T3, rows: [
        row('Answer or dismiss a dialog', ["dialog.accept('text')", 'dialog.dismiss()', 'dialog.message()'], ['dialog.accept("text")', 'dialog.dismiss()', 'dialog.message']),
        row('Save a download', "await download.saveAs('out/program.txt')", 'download.save_as("out/program.txt")'),
        row('Handle a file chooser', ["const fc = page.waitForEvent('filechooser')", 'await (await fc).setFiles(\'a.txt\')'], ['with page.expect_file_chooser() as fc:', '    ...click...', 'fc.value.set_files("a.txt")']),
        row('Log console and page errors', ["page.on('console', (m) => console.log(m.text()))", "page.on('pageerror', (e) => console.log(e.message))"], ['page.on("console", lambda m: print(m.text))', 'page.on("pageerror", lambda e: print(e.message))']),
      ] },

      { type: 'h', text: 'Network' },
      { type: 'table', head: T3, rows: [
        row('Mock a JSON response', "await page.route('**/api/shows*', (r) => r.fulfill({ json: { total: 0, shows: [] } }))", 'page.route("**/api/shows*", lambda r: r.fulfill(json={"total": 0, "shows": []}))'),
        row('Mock an error status', "route.fulfill({ status: 500, json: { error: 'boom' } })", 'route.fulfill(status=500, json={"error": "boom"})'),
        row('Block a request', 'route.abort()', 'route.abort()'),
        row('Continue with changes', "route.continue({ headers: { ...route.request().headers(), 'x-test': '1' } })", 'route.continue_(headers={**route.request.headers, "x-test": "1"})'),
        row('Call the real server, then edit', ['const res = await route.fetch()', 'await route.fulfill({ response: res, json: edited })'], ['res = route.fetch()', 'route.fulfill(response=res, json=edited)']),
        row('Pass to the next handler', 'route.fallback()', 'route.fallback()'),
        row('Stop mocking', "await page.unroute('**/api/shows*')", 'page.unroute("**/api/shows*")'),
        row('Replay a HAR file', "await page.routeFromHAR('shows.har', { url: '**/api/**' })", 'page.route_from_har("shows.har", url="**/api/**")'),
        row('Record a HAR file', "browser.newContext({ recordHar: { path: 'a.har' } })", 'browser.new_context(record_har_path="a.har")'),
        row('Mock a WebSocket', 'await page.routeWebSocket(url, (ws) => { ... })', 'page.route_web_socket(url, lambda ws: ...)'),
        row('Call an API directly', "const res = await page.request.post('/api/login', { data })", 'res = page.request.post("/api/login", data=data)'),
        row('Read an API response', ['res.ok()', 'res.status()', 'await res.json()'], ['res.ok', 'res.status', 'res.json()']),
      ] },
      { type: 'code', run: true, title: 'mock', file: { ts: 'mock.mts', py: 'mock.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

// Replace the shows API with one made-up show.
await page.route('**/api/shows*', (route) =>
  route.fulfill({ json: { total: 1, shows: [{ id: 99, title: 'Mocked Matinee', genre: 'Drama', price: 10, date: '2027-01-01', venue: 'Test Stage', rating: 5, soldOut: false }] } }),
);
await page.goto('http://localhost:4173/demo/');

const heading = page.getByRole('heading', { name: 'Mocked Matinee' });
await heading.waitFor();
console.log('Shows on the page:', await page.getByTestId('show-list').getByRole('heading', { level: 3 }).allTextContents());
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    # Replace the shows API with one made-up show.
    page.route(
        "**/api/shows*",
        lambda route: route.fulfill(json={"total": 1, "shows": [
            {"id": 99, "title": "Mocked Matinee", "genre": "Drama", "price": 10,
             "date": "2027-01-01", "venue": "Test Stage", "rating": 5, "soldOut": False}
        ]}),
    )
    page.goto("http://localhost:4173/demo/")

    page.get_by_role("heading", name="Mocked Matinee").wait_for()
    shows = page.get_by_test_id("show-list").get_by_role("heading", level=3)
    print("Shows on the page:", shows.all_text_contents())
    browser.close()` },

      { type: 'h', text: 'Contexts, state and emulation' },
      { type: 'table', head: T3, rows: [
        row('Isolated context', 'const ctx = await browser.newContext()', 'ctx = browser.new_context()'),
        row('Save login state', "await ctx.storageState({ path: 'auth.json' })", 'ctx.storage_state(path="auth.json")'),
        row('Reuse login state', "browser.newContext({ storageState: 'auth.json' })", 'browser.new_context(storage_state="auth.json")'),
        row('Cookies', ["await ctx.addCookies([{ name, value, url }])", 'await ctx.cookies()'], ['ctx.add_cookies([{"name": n, "value": v, "url": u}])', 'ctx.cookies()']),
        row('Web Storage (1.61)', ["await page.localStorage.setItem('token', 'abc')", "await page.localStorage.getItem('token')"], ['page.local_storage.set_item("token", "abc")', 'page.local_storage.get_item("token")']),
        row('Extra headers', "await ctx.setExtraHTTPHeaders({ 'x-test': '1' })", 'ctx.set_extra_http_headers({"x-test": "1"})'),
        row('Run script before page code', "await ctx.addInitScript(() => { window.flag = true })", 'ctx.add_init_script("window.flag = true")'),
        row('Device preset', "browser.newContext({ ...devices['iPhone 13'] })", 'browser.new_context(**p.devices["iPhone 13"])'),
        row('Locale and timezone', "{ locale: 'de-DE', timezoneId: 'Europe/Berlin' }", 'locale="de-DE", timezone_id="Europe/Berlin"'),
        row('Dark mode, reduced motion', ["{ colorScheme: 'dark' }", "await page.emulateMedia({ reducedMotion: 'reduce' })"], ['color_scheme="dark"', 'page.emulate_media(reduced_motion="reduce")']),
        row('Geolocation and permission', "{ geolocation: { latitude: 51.5, longitude: -0.12 }, permissions: ['geolocation'] }", 'geolocation={"latitude": 51.5, "longitude": -0.12}, permissions=["geolocation"]'),
        row('Go offline', 'await ctx.setOffline(true)', 'ctx.set_offline(True)'),
        row('Freeze or fast-forward time', ["await page.clock.install({ time: new Date('2027-02-12T10:00:00') })", "await page.clock.fastForward('01:00:00')"], ['page.clock.install(time=datetime(2027, 2, 12, 10, 0))', 'page.clock.fast_forward("01:00:00")']),
        row('Passkeys (1.61)', ['await ctx.credentials.create(rpId, { id, userHandle, privateKey, publicKey })', 'await ctx.credentials.install()'], ['ctx.credentials.create(rp_id, ...)', 'ctx.credentials.install()']),
      ] },
      { type: 'code', run: true, title: 'emulate-and-reuse', file: { ts: 'emulate.mts', py: 'emulate.py' },
        ts: `import { chromium, devices } from 'playwright';

const browser = await chromium.launch();

// 1. A phone-shaped context that signs in and saves its state.
const phone = await browser.newContext({ ...devices['iPhone 13'], locale: 'de-DE', colorScheme: 'dark' });
const page = await phone.newPage();
await page.goto('http://localhost:4173/demo/login.html');
await page.getByLabel('Email').fill('demo@playhouse.test');
await page.getByLabel('Password').fill('stage123');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.waitForURL('**/account.html');
console.log('Language:', await page.evaluate(() => navigator.language), '| viewport:', page.viewportSize());
await phone.storageState({ path: 'auth.json' });

// 2. A brand-new context that starts already signed in.
const again = await browser.newContext({ storageState: 'auth.json' });
const second = await again.newPage();
await second.goto('http://localhost:4173/demo/account.html');
console.log('Second context sees:', await second.getByRole('heading', { level: 1 }).textContent());
await second.screenshot({ path: 'account.png' });
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. A phone-shaped context that signs in and saves its state.
    phone = browser.new_context(**p.devices["iPhone 13"], locale="de-DE", color_scheme="dark")
    page = phone.new_page()
    page.goto("http://localhost:4173/demo/login.html")
    page.get_by_label("Email").fill("demo@playhouse.test")
    page.get_by_label("Password").fill("stage123")
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/account.html")
    print("Language:", page.evaluate("navigator.language"), "| viewport:", page.viewport_size)
    phone.storage_state(path="auth.json")

    # 2. A brand-new context that starts already signed in.
    again = browser.new_context(storage_state="auth.json")
    second = again.new_page()
    second.goto("http://localhost:4173/demo/account.html")
    print("Second context sees:", second.get_by_role("heading", level=1).text_content())
    second.screenshot(path="account.png")
    browser.close()` },

      { type: 'h', text: 'Screenshots, traces, video' },
      { type: 'table', head: T3, rows: [
        row('Full-page screenshot', "await page.screenshot({ path: 'a.png', fullPage: true })", 'page.screenshot(path="a.png", full_page=True)'),
        row('One element', "await loc.screenshot({ path: 'card.png' })", 'loc.screenshot(path="card.png")'),
        row('PDF (Chromium)', "await page.pdf({ path: 'a.pdf' })", 'page.pdf(path="a.pdf")'),
        row('Record a trace', ['await ctx.tracing.start({ screenshots: true, snapshots: true })', "await ctx.tracing.stop({ path: 'trace.zip' })"], ['ctx.tracing.start(screenshots=True, snapshots=True)', 'ctx.tracing.stop(path="trace.zip")']),
        row('Record video', "browser.newContext({ recordVideo: { dir: 'videos/' } })", 'browser.new_context(record_video_dir="videos/")'),
        row('Open a trace', 'npx playwright show-trace trace.zip', 'playwright show-trace trace.zip'),
        row('Pause and inspect', 'await page.pause()', 'page.pause()'),
      ] },

      { type: 'h', text: 'Configuration' },
      { type: 'table', head: ['Setting', 'TypeScript (playwright.config.ts)', 'Python (pytest)'], rows: [
        row('Base URL', "use: { baseURL: 'http://localhost:4173' }", '--base-url http://localhost:4173  (or addopts in pytest.ini)'),
        row('Browsers', "projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }, { name: 'firefox', ... }]", '--browser chromium --browser firefox'),
        row('Headed and slow-mo', 'use: { headless: false, launchOptions: { slowMo: 300 } }', '--headed --slowmo 300'),
        row('Artifacts', "use: { trace: 'on-first-retry', video: 'retain-on-failure', screenshot: 'only-on-failure' }", '--tracing retain-on-failure --video retain-on-failure --screenshot only-on-failure'),
        row('Context options', "use: { viewport: { width: 1280, height: 720 }, locale: 'en-GB' }", 'a browser_context_args fixture in conftest.py'),
        row('Test timeout', 'timeout: 30_000', 'pytest-timeout plugin: --timeout 30'),
        row('Retries', 'retries: process.env.CI ? 2 : 0', 'pytest-rerunfailures plugin: --reruns 2'),
        row('Parallel workers', 'workers: process.env.CI ? 2 : undefined', 'pytest-xdist plugin: -n 2'),
        row('Test-id attribute', "use: { testIdAttribute: 'data-qa' }", 'playwright.selectors.set_test_id_attribute("data-qa")'),
        row('Start the app first', "webServer: { command: 'npm start', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI }", 'a session-scoped fixture that starts and stops a subprocess'),
        row('Reporters', "reporter: [['list'], ['html', { open: 'never' }]]", '--junitxml=report.xml (built into pytest)'),
      ] },

      { type: 'h', text: 'Command line' },
      { type: 'p', html: '<b>TypeScript test runner.</b> Run these with <code>npx playwright test</code>.' },
      { type: 'table', head: ['Flag', 'What it does'], rows: [
        ['<code>tests/login.spec.ts</code>', 'Run only files whose path matches. Several filters are allowed.'],
        ['<code>-g "checkout"</code> / <code>-G "slow"</code>', 'Run only tests whose title matches / does not match a regex.'],
        ['<code>--project=firefox</code>', 'Run one project. Supports wildcards. Repeatable.'],
        ['<code>--headed</code>', 'Show the browser window.'],
        ['<code>--ui</code>', 'Open UI mode: watch mode, timeline, locator picker.'],
        ['<code>--debug</code>', 'Open the Inspector. Implies headed, one worker, no timeout.'],
        ['<code>-j 4</code> / <code>--workers=50%</code>', 'Number of parallel workers.'],
        ['<code>--fully-parallel</code>', 'Run tests inside one file in parallel too.'],
        ['<code>--retries=2</code>', 'Retry failed tests up to N times.'],
        ['<code>--repeat-each=20</code>', 'Run every test N times. Good for hunting flakiness.'],
        ['<code>--last-failed</code>', 'Re-run only what failed last time.'],
        ['<code>--only-changed [ref]</code>', 'Run test files changed since HEAD or a git ref.'],
        ['<code>-u</code> / <code>--update-snapshots</code>', 'Rewrite screenshot and ARIA baselines.'],
        ['<code>--shard=1/3</code>', 'Run one third of the suite. Combine with the blob reporter.'],
        ['<code>--reporter=html</code>', 'Pick a reporter. Also <code>--add-reporter</code>.'],
        ['<code>--trace on</code>', 'Force tracing on, off, or one of the retain/retry modes.'],
        ['<code>--list</code>', 'List tests without running them.'],
        ['<code>-x</code> / <code>--max-failures 3</code>', 'Stop after the first / N failures.'],
        ['<code>--timeout 60000</code>', 'Override the per-test timeout in milliseconds.'],
        ['<code>--forbid-only</code>, <code>--fail-on-flaky-tests</code>', 'CI guards: fail on <code>test.only</code>, fail if any test needed a retry.'],
        ['<code>--shuffle [seed]</code>', 'Random order. Pass a seed to reproduce.'],
      ] },
      { type: 'p', html: '<b>Python with pytest-playwright.</b> These are added to a normal <code>pytest</code> command.' },
      { type: 'table', head: ['Flag', 'What it does'], rows: [
        ['<code>--headed</code>', 'Show the browser window.'],
        ['<code>--browser chromium|firefox|webkit</code>', 'Pick a browser. Repeat the flag to run on several.'],
        ['<code>--browser-channel chrome</code>', 'Use an installed Chrome or Edge.'],
        ['<code>--slowmo 300</code>', 'Slow every action by N milliseconds.'],
        ['<code>--device "iPhone 13"</code>', 'Emulate a device preset.'],
        ['<code>--tracing on|off|retain-on-failure</code>', 'Record traces.'],
        ['<code>--video on|off|retain-on-failure</code>', 'Record video.'],
        ['<code>--screenshot on|off|only-on-failure</code>', 'Take screenshots at the end of tests.'],
        ['<code>--full-page-screenshot</code>', 'Make those screenshots full-page.'],
        ['<code>--output test-results</code>', 'Folder for artifacts.'],
        ['<code>--base-url http://localhost:4173</code>', 'Lets <code>page.goto("/demo/")</code> use a relative path.'],
        ['<code>-k "checkout and not slow"</code>, <code>-m smoke</code>', 'Select tests by name expression or marker (pytest itself).'],
        ['<code>-x</code>, <code>--lf</code>', 'Stop at first failure; re-run last failures (pytest itself).'],
        ['<code>-n auto</code>', 'Parallel workers. Needs pytest-xdist.'],
        ['<code>--reruns 2</code>', 'Retry failures. Needs pytest-rerunfailures.'],
      ] },
      { type: 'p', html: '<b>Tools available in both.</b>' },
      { type: 'table', head: T3, rows: [
        row('Install browsers and system libraries', 'npx playwright install --with-deps chromium', 'playwright install --with-deps chromium'),
        row('Record a script', 'npx playwright codegen http://localhost:4173/demo/', 'playwright codegen --target python-pytest http://localhost:4173/demo/'),
        row('Open a trace', 'npx playwright show-trace trace.zip', 'playwright show-trace trace.zip'),
        row('Inspect a trace in the terminal', 'npx playwright trace trace.zip', 'playwright trace trace.zip'),
        row('Screenshot or PDF a URL', ['npx playwright screenshot URL out.png', 'npx playwright pdf URL out.pdf'], ['playwright screenshot URL out.png', 'playwright pdf URL out.pdf']),
        row('Start the MCP server', 'npx playwright mcp', 'playwright mcp'),
        row('Open the HTML report (TS only)', 'npx playwright show-report', '# not available in Python'),
        row('Merge sharded reports (TS only)', 'npx playwright merge-reports ./blob-report', '# not available in Python'),
        row('Set up Test Agents (TS only)', 'npx playwright init-agents --loop=claude', '# not available in Python'),
      ] },
    ],
  });

  /* =========================================================================================
     PRACTICE SITE GUIDE
     ========================================================================================= */
  SC.page('practice', {
    title: 'Practice site',
    eyebrow: 'Practice',
    lede: 'Playhouse Box Office is a fake theatre site that runs next to this guide at <code>http://localhost:4173/demo/</code>. It is built to contain what real pages do, including slow responses, a flaky endpoint, dialogs, frames and uploads. Break it freely: nothing leaves your machine.',
    blocks: [
      { type: 'callout', tone: 'tip', title: 'Reset between attempts', html: 'State lives in memory on the practice server. Send <code>POST /api/reset</code> to clear sessions, the flaky-endpoint counter and the order numbers (the next order is <code>ORD-1001</code>). Restarting <code>npm start</code> does the same.' },

      { type: 'h', text: 'Pages and what to practice on them' },
      { type: 'table', head: ['Page', 'What is on it', 'Skills it exercises', 'Lesson'], rows: [
        ['<a href="/demo/index.html" target="_blank" rel="noopener">index.html</a> (Shows)', 'Eight shows loaded from the API after about 450 ms behind a skeleton. A debounced search, genre select, "hide sold out" checkbox, Add to cart buttons, a cart panel, one sold-out show, and an error state with a Retry button.', 'Locators, <code>selectOption</code>, auto-waiting, <code>toHaveCount</code>, mocking <code>/api/shows</code>', `${L('locators', 'Locators')}, ${L('auto-waiting', 'Auto-waiting')}, ${L('network', 'Network')}`],
        ['<a href="/demo/checkout.html" target="_blank" rel="noopener">checkout.html</a>', 'A booking form: text, email, select, number, radio, checkbox and textarea. The server validates (HTTP 422) so errors appear after submit. Success shows an order id.', 'Forms, <code>check()</code>, <code>fill()</code>, validation assertions, API checks', `${L('actions', 'Actions')}, ${L('assertions', 'Assertions')}, ${L('api-testing', 'API testing')}`],
        ['<a href="/demo/login.html" target="_blank" rel="noopener">login.html</a>', 'Email and password form. A wrong password shows an alert. Success sets a <code>session</code> cookie.', 'Cookies, <code>storageState</code>, role-based alerts', L('auth-state', 'Auth state')],
        ['<a href="/demo/account.html" target="_blank" rel="noopener">account.html</a>', 'Shows "Please sign in" without a session, and "Welcome back, Demo Patron" with one. Has a Sign out button.', 'Proving a saved login works; isolated contexts', L('auth-state', 'Auth state')],
        ['<a href="/demo/widgets.html" target="_blank" rel="noopener">widgets.html</a>', 'Alert, confirm and prompt buttons; a new-tab link and a popup button; an iframe seat map; a shadow-DOM badge; drag and drop; a hover menu; a spinner and a button that enables after 2 s; a toast; upload and download; a sortable table; a key logger.', 'Dialogs, popups, frames, shadow DOM, drag, hover, files, dynamic waits', `${L('frames-dialogs-popups', 'Frames, dialogs, popups')}, ${L('files', 'Files')}, ${L('flakiness', 'Flakiness')}`],
        ['<a href="/demo/frame.html" target="_blank" rel="noopener">frame.html</a>', 'The seat map on its own: four pressable seat buttons (A1 to A4) and a status line. It is the page inside the iframe and the popup.', 'Frame locators, working in a popup <code>Page</code>', L('frames-dialogs-popups', 'Frames, dialogs, popups')],
        ['<a href="/demo/a11y.html" target="_blank" rel="noopener">a11y.html</a>', 'Broken on purpose: an image without alt text, low-contrast text, a button with no name, a skipped heading level.', 'axe audits and ARIA snapshots', L('visual-aria-a11y', 'Visual, ARIA, a11y')],
      ] },
      { type: 'p', html: '<b>Sign-in for the demo user:</b> <code>demo@playhouse.test</code> with password <code>stage123</code>.' },

      { type: 'h', text: 'The API behind it' },
      { type: 'table', head: ['Endpoint', 'Behavior', 'Good for'], rows: [
        ['<code>GET /api/shows</code>', 'Returns <code>{ total, shows }</code>. Filters: <code>?genre=Comedy</code>, <code>?q=harbor</code>. Waits 450 ms by default; <code>?delay=0</code> removes it. <code>?fail=1</code> returns HTTP 500 with an error message.', 'Auto-waiting, mocking, error states'],
        ['<code>POST /api/login</code>', 'JSON <code>{ email, password }</code>. 200 and a <code>session</code> cookie, or 401.', 'Auth, API-driven login'],
        ['<code>GET /api/me</code>', '200 with the user, or 401 without a session.', 'Verifying state'],
        ['<code>POST /api/logout</code>', 'Clears the session.', 'Cleanup'],
        ['<code>POST /api/orders</code>', 'JSON <code>{ name, email, tickets (1-8), showId, seat }</code>. 201 with <code>{ id, show, tickets, seat, total }</code>, or 422 with <code>{ errors }</code>. Premium seats add $20 each. Show 4 is sold out.', 'API testing, validation'],
        ['<code>GET /api/flaky</code>', 'Fails with 503 twice, then returns 200 on every third call. <code>GET /api/flaky/reset</code> zeroes the counter.', 'Retries, polling'],
        ['<code>GET /api/slow?ms=1500</code>', 'Responds after the given delay (capped at 10 s).', 'Timeouts, loading states'],
        ['<code>POST /api/upload</code>', 'Multipart upload. Returns <code>{ name, size }</code>.', 'Uploads via API'],
        ['<code>GET /api/export.csv</code>', 'A CSV attachment of all shows.', 'Downloads'],
        ['<code>POST /api/reset</code>', 'Clears sessions, the flaky counter and the order counter.', 'Test isolation'],
      ] },
      { type: 'p', html: 'The eight shows (ids 1 to 8) cover four genres: Drama, Comedy, Musical and Opera. Show 4, <em>Nocturne for Two</em>, is the sold-out one.' },

      { type: 'h', text: 'Ten graded challenges' },
      { type: 'p', html: 'Open the <a href="#/playground">Playground</a>, pick a starting script, and try each one before reading the solutions. Every "done when" line is something you can check with a print or an assertion.' },
      { type: 'table', head: ['#', 'Level', 'Challenge', 'Done when', 'Lessons'], rows: [
        ['1', 'Beginner', 'Open the shows page and print every show title.', 'You print 8 titles, including <em>Nocturne for Two</em>.', `${L('first-script', 'Your first script')}, ${L('locators', 'Locators')}`],
        ['2', 'Beginner', 'Filter to Comedy and list the titles that remain.', 'You print exactly <em>Seven Minutes Late</em> and <em>The Understudy</em>.', `${L('actions', 'Actions')}, ${L('auto-waiting', 'Auto-waiting')}`],
        ['3', 'Beginner', 'Add two different shows to the cart.', 'The cart badge (<code>cart-count</code>) reads 2.', L('assertions', 'Assertions')],
        ['4', 'Intermediate', 'Prove the sold-out show cannot be bought.', 'The button on <em>Nocturne for Two</em> is disabled and says "Sold out".', L('assertions', 'Assertions')],
        ['5', 'Intermediate', 'Book 3 premium tickets for <em>Lanterns over Delft</em> through the checkout form.', 'The confirmation shows total $255 and an order id.', `${L('actions', 'Actions')}, ${L('api-testing', 'API testing')}`],
        ['6', 'Intermediate', 'On the widgets page, accept the confirm dialog, then answer the prompt with your name.', 'The result line says "You confirmed", then "Hello, &lt;your name&gt;".', L('frames-dialogs-popups', 'Frames, dialogs, popups')],
        ['7', 'Advanced', 'Sign in once, save the state, and open the account page from a brand-new context.', 'The second context shows "Welcome back, Demo Patron" without visiting the login page.', L('auth-state', 'Auth state')],
        ['8', 'Advanced', 'Mock <code>/api/shows</code> twice: first as an HTTP 500, then as an empty list.', 'You see the error alert, click Retry, and then see "No shows match your search."', L('network', 'Network')],
        ['9', 'Advanced', 'Call <code>/api/flaky</code> until it succeeds, using a retry or polling helper.', 'You get <code>ok: true</code> within 3 attempts and never sleep a fixed time.', `${L('flakiness', 'Flakiness')}, ${L('api-testing', 'API testing')}`],
        ['10', 'Expert', 'On the widgets page, drag the ticket chip into the zone, upload a text file, and download the programme.', 'The page says "Dropped!" and "Uploaded &lt;file&gt;", and the download is named <code>program.txt</code>.', `${L('files', 'Files')}, ${L('frames-dialogs-popups', 'Frames, dialogs, popups')}`],
      ] },
      { type: 'callout', tone: 'note', title: 'Bonus for the TypeScript track', html: 'Run <code>@axe-core/playwright</code> against <code>a11y.html</code> (it is already installed in this project). Create the page from <code>browser.newContext()</code>, because axe refuses pages created with <code>browser.newPage()</code>. You should find four violations: <code>button-name</code>, <code>color-contrast</code>, <code>heading-order</code> and <code>image-alt</code>.' },

      { type: 'h', text: 'Reference solutions' },
      { type: 'p', html: 'Three of the ten, written as runnable scripts. Run them, then change them: break a locator on purpose and read the error.' },
      { type: 'code', run: true, title: 'challenge 2: comedy only', file: { ts: 'challenge2.mts', py: 'challenge2.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');

await page.getByLabel('Genre').selectOption('Comedy');

// The list reloads after the select changes. Waiting for the first heading
// waits for the refreshed list, because the old cards disappear immediately.
const titles = page.getByTestId('show-list').getByRole('heading', { level: 3 });
await titles.first().waitFor();
console.log(await titles.allTextContents());
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")

    page.get_by_label("Genre").select_option("Comedy")

    # The list reloads after the select changes. Waiting for the first heading
    # waits for the refreshed list, because the old cards disappear immediately.
    titles = page.get_by_test_id("show-list").get_by_role("heading", level=3)
    titles.first.wait_for()
    print(titles.all_text_contents())
    browser.close()` },
      { type: 'code', run: true, title: 'challenge 5: checkout', file: { ts: 'challenge5.mts', py: 'challenge5.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.request.post('http://localhost:4173/api/reset');   // start order numbers from ORD-1001
await page.goto('http://localhost:4173/demo/checkout.html');

await page.getByLabel('Full name').fill('Ada Lovelace');
await page.getByLabel('Email address').fill('ada@example.com');
await page.getByRole('combobox').selectOption('3');              // the only select: Lanterns over Delft
await page.getByLabel('Tickets').fill('3');
await page.getByLabel('Premium').check();
await page.getByLabel('I accept the terms').check();
await page.getByRole('button', { name: 'Place order' }).click();

const confirmation = page.locator('#confirmation');
await confirmation.waitFor();
console.log(await confirmation.innerText());
await page.screenshot({ path: 'confirmation.png' });
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.request.post("http://localhost:4173/api/reset")   # start order numbers from ORD-1001
    page.goto("http://localhost:4173/demo/checkout.html")

    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email address").fill("ada@example.com")
    page.get_by_role("combobox").select_option("3")         # the only select: Lanterns over Delft
    page.get_by_label("Tickets").fill("3")
    page.get_by_label("Premium").check()
    page.get_by_label("I accept the terms").check()
    page.get_by_role("button", name="Place order").click()

    confirmation = page.locator("#confirmation")
    confirmation.wait_for()
    print(confirmation.inner_text())
    page.screenshot(path="confirmation.png")
    browser.close()`,
        note: 'Three tickets at $65 plus $20 for premium seating is $85 each, so the total is $255.' },
      { type: 'code', run: true, title: 'challenge 8: mock the failure, then the empty list', file: { ts: 'challenge8.mts', py: 'challenge8.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

// First: the API is on fire.
await page.route('**/api/shows*', (route) =>
  route.fulfill({ status: 500, json: { error: 'Box office is on fire' } }),
);
await page.goto('http://localhost:4173/demo/');
console.log('Error state:', await page.getByRole('alert').textContent());

// Then: swap in an empty list. The most recently added route wins.
await page.route('**/api/shows*', (route) =>
  route.fulfill({ json: { total: 0, shows: [] } }),
);
await page.getByRole('button', { name: 'Retry' }).click();
const empty = page.getByText('No shows match your search.');
await empty.waitFor();
console.log('Empty state:', await empty.textContent());
await page.screenshot({ path: 'empty.png' });
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    # First: the API is on fire.
    page.route(
        "**/api/shows*",
        lambda route: route.fulfill(status=500, json={"error": "Box office is on fire"}),
    )
    page.goto("http://localhost:4173/demo/")
    print("Error state:", page.get_by_role("alert").text_content())

    # Then: swap in an empty list. The most recently added route wins.
    page.route(
        "**/api/shows*",
        lambda route: route.fulfill(json={"total": 0, "shows": []}),
    )
    page.get_by_role("button", name="Retry").click()
    empty = page.get_by_text("No shows match your search.")
    empty.wait_for()
    print("Empty state:", empty.text_content())
    page.screenshot(path="empty.png")
    browser.close()` },

      { type: 'h', text: 'Other public practice sites' },
      { type: 'p', html: 'Once the local site feels easy, try real, public ones. All of these responded when this guide was written, but public sites change, so treat them as extras and not as dependencies for your tests.' },
      { type: 'table', head: ['Site', 'Good for'], rows: [
        ['<a href="https://playwright.dev/" target="_blank" rel="noopener">playwright.dev</a>', 'The official docs site: navigation, search, a theme toggle, code tabs. Reading the docs while automating them is a good loop.'],
        ['<a href="https://demo.playwright.dev/todomvc/" target="_blank" rel="noopener">demo.playwright.dev/todomvc</a>', 'The Playwright team\'s own sample app. Small, stable and used throughout their docs.'],
        ['<a href="https://www.saucedemo.com/" target="_blank" rel="noopener">saucedemo.com</a>', 'A classic shop flow: login, product list, cart, checkout. It lists test usernames on the login page.'],
        ['<a href="https://the-internet.herokuapp.com/" target="_blank" rel="noopener">the-internet.herokuapp.com</a>', 'A catalog of small widgets: dynamic loading, drag and drop, file upload, frames, JavaScript alerts.'],
        ['<a href="https://practicesoftwaretesting.com/" target="_blank" rel="noopener">practicesoftwaretesting.com</a>', 'A larger tool shop with filters, a cart, accounts and an API. Closest to a real storefront.'],
      ] },
    ],
  });
})();
