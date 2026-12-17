// Level 2 — Core craft: locators, actions, auto-waiting, assertions.
(() => {
  const SC = window.Stagecraft; const D = window.D;
  const yes = (t = 'Yes') => `<span class="yes">${t}</span>`;
  const no = (t = 'No') => `<span class="no">${t}</span>`;
  const SITE = 'http://localhost:4173/demo';

  /* ------------------------------------------------------------------ locators */
  SC.lesson({
    id: 'locators', level: 'craft', order: 1, minutes: 14,
    title: 'Locators',
    summary: 'A locator is a recipe for finding elements. Learn to write ones that describe what a user sees, scope them to a card or a row, and understand why Playwright refuses to guess.',
    goals: ['Choose the most resilient locator for an element', 'Narrow with chaining and filters', 'Read a strict mode violation and fix it'],
    blocks: [
      { type: 'p', html: 'Every interaction starts with a <b>locator</b>: <code>page.getByRole(\'button\', { name: \'Place order\' })</code>. A locator is not the element. It is a description that Playwright re-evaluates every time you use it, so it keeps working after the page re-renders. That one property removes a whole class of "stale element" bugs.' },
      { type: 'h', text: 'Choose the most user-facing locator' },
      { type: 'p', html: 'Tests should break when a user would notice something is wrong, not when a developer renames a CSS class. So pick locators that describe what people see and what assistive technology exposes, and fall back down this ladder only when you must.' },
      { type: 'diagram', caption: 'Work from the top. Each step down couples your test more tightly to implementation details.',
        html: D.ladder([
          { t: "getByRole('button', { name: 'Place order' })", s: 'What a screen reader announces: role plus accessible name. Survives markup and style refactors.', tag: 'Default choice' },
          { t: "getByLabel('Email address')", s: 'Form fields by their visible label. Same idea as a user finding the field.', tag: 'Forms' },
          { t: "getByPlaceholder('Search by title')", s: 'Inputs that have a placeholder but no label.', tag: 'Fallback for inputs' },
          { t: "getByText('Sold out')", s: 'Non-interactive content such as messages and headings you cannot target by role.', tag: 'Content' },
          { t: "getByAltText('Poster') / getByTitle('Close')", s: 'Images and elements with a title attribute.', tag: 'Specific cases' },
          { t: "getByTestId('cart-count')", s: 'An attribute added for tests (data-testid). Stable, but invisible to users.', tag: 'A contract with devs', tone: 'warn' },
          { t: "locator('article.card > h3')  or  locator('//div[2]')", s: 'CSS or XPath. Breaks when markup or styling changes.', tag: 'Last resort', tone: 'bad' },
        ]) },
      { type: 'h', text: 'A guided tour' },
      { type: 'p', html: 'The practice site\'s home page has a search box, a genre filter and a grid of show cards. This script counts how many elements each locator finds. Run it and compare the numbers with what you expect.' },
      { type: 'code', run: true, title: 'tour', file: { ts: 'tour.mts', py: 'tour.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();   // wait for the shows to load

async function show(label: string, locator: { count(): Promise<number> }) {
  console.log(label.padEnd(40), await locator.count());
}

await show("getByRole('article')", page.getByRole('article'));
await show("getByRole('heading', { level: 1 })", page.getByRole('heading', { level: 1 }));
await show("getByLabel('Genre')", page.getByLabel('Genre'));
await show("getByRole('searchbox')", page.getByRole('searchbox', { name: 'Search shows' }));
await show("getByPlaceholder('Search by title')", page.getByPlaceholder('Search by title'));
await show("getByText('Sold out')", page.getByText('Sold out'));
await show("getByText('Sold out', { exact: true })", page.getByText('Sold out', { exact: true }));
await show("getByTestId('show-3')", page.getByTestId('show-3'));
await show("locator('article.card h3')", page.locator('article.card h3'));

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()   # wait for the shows to load

    def show(label, locator):
        print(label.ljust(40), locator.count())

    show("get_by_role('article')", page.get_by_role("article"))
    show("get_by_role('heading', level=1)", page.get_by_role("heading", level=1))
    show("get_by_label('Genre')", page.get_by_label("Genre"))
    show("get_by_role('searchbox')", page.get_by_role("searchbox", name="Search shows"))
    show("get_by_placeholder('Search by title')", page.get_by_placeholder("Search by title"))
    show("get_by_text('Sold out')", page.get_by_text("Sold out"))
    show("get_by_text('Sold out', exact=True)", page.get_by_text("Sold out", exact=True))
    show("get_by_test_id('show-3')", page.get_by_test_id("show-3"))
    show("locator('article.card h3')", page.locator("article.card h3"))

    browser.close()`,
        note: 'Look at the two <code>Sold out</code> lines. <code>getByText</code> matches a substring, case-insensitively, so it also finds the "Hide sold out" checkbox label. <code>exact: true</code> matches the whole string and finds only the button.' },
      { type: 'callout', tone: 'py', html: 'Python uses <code>snake_case</code>: <code>get_by_role</code>, <code>get_by_label</code>, <code>get_by_test_id</code>. Options become keyword arguments: <code>get_by_role("heading", level=1)</code>. Properties that are methods in TypeScript, like <code>first</code> and <code>last</code>, are plain properties in Python.' },
      { type: 'h', text: 'Roles and accessible names' },
      { type: 'p', html: '<code>getByRole</code> is the workhorse, so it pays to know where roles and names come from. Most HTML elements have an implicit role, and a name computed from a label, the element\'s text, or an ARIA attribute. You can inspect both in your browser\'s DevTools under the Accessibility tab, or click <b>Pick locator</b> in codegen.' },
      { type: 'table', head: ['HTML', 'Role', 'Accessible name'],
        rows: [
          ['<code>&lt;button&gt;Add to cart&lt;/button&gt;</code>', 'button', 'Add to cart (the text)'],
          ['<code>&lt;label&gt;Genre &lt;select&gt;…&lt;/select&gt;&lt;/label&gt;</code>', 'combobox', 'Genre (the label)'],
          ['<code>&lt;h1&gt;Upcoming shows&lt;/h1&gt;</code>', 'heading, level 1', 'Upcoming shows'],
          ['<code>&lt;input type="search" aria-label="Find"&gt;</code>', 'searchbox', 'Find (the ARIA label)'],
          ['<code>&lt;a href="/demo/widgets.html"&gt;Widgets&lt;/a&gt;</code>', 'link', 'Widgets'],
          ['<code>&lt;input type="checkbox"&gt;</code> inside a label', 'checkbox', 'The label text'],
        ] },
      { type: 'table', head: ['<code>getByRole</code> option', 'What it filters', 'Python'],
        rows: [
          ['<code>name</code>', 'Accessible name. A string matches as a case-insensitive substring. Regular expressions work too.', '<code>name=</code>'],
          ['<code>exact</code>', 'With <code>true</code>, the name must match the whole string, case-sensitively.', '<code>exact=True</code>'],
          ['<code>level</code>', 'Heading level, 1 to 6.', '<code>level=</code>'],
          ['<code>checked</code>, <code>pressed</code>, <code>selected</code>, <code>expanded</code>, <code>disabled</code>', 'State. The seat buttons in the practice site\'s iframe use <code>aria-pressed</code>.', 'same names'],
          ['<code>includeHidden</code>', 'Role queries skip elements hidden from assistive tech unless you set this.', '<code>include_hidden=True</code>'],
        ] },
      { type: 'h', text: 'Chaining, filtering and scoping' },
      { type: 'p', html: 'Real pages repeat things: eight cards, each with an "Add to cart" button. A locator on its own matches all eight. Narrow it by <b>scoping</b> (search inside another locator), <b>filtering</b> (keep matches that contain something), or <b>position</b>.' },
      { type: 'code', run: true, title: 'filtering', file: { ts: 'filtering.mts', py: 'filtering.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

const cards = page.getByRole('article');
const soldOutButton = page.getByRole('button', { name: 'Sold out' });

const opera = cards.filter({ hasText: 'Opera' });
const soldOut = cards.filter({ has: soldOutButton });
const open = cards.filter({ hasNot: soldOutButton });
console.log('opera cards    :', await opera.count());
console.log('sold-out cards :', await soldOut.count());
console.log('open cards     :', await open.count());

console.log('third card     :', await cards.nth(2).getByRole('heading').textContent());
console.log('last card      :', await cards.last().getByRole('heading').textContent());

// or() matches either; and() requires both.
const anyButton = page.getByRole('button', { name: 'Add to cart' }).or(soldOutButton);
console.log('either button  :', await anyButton.count());

// Scope to one card, then act inside it. describe() names it in errors and traces.
const lanterns = cards.filter({ hasText: 'Lanterns over Delft' }).describe('the Lanterns card');
await lanterns.getByRole('button', { name: 'Add to cart' }).click();
console.log('cart count     :', await page.getByTestId('cart-count').textContent());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    cards = page.get_by_role("article")
    sold_out_button = page.get_by_role("button", name="Sold out")

    opera = cards.filter(has_text="Opera")
    sold_out = cards.filter(has=sold_out_button)
    open_cards = cards.filter(has_not=sold_out_button)
    print("opera cards    :", opera.count())
    print("sold-out cards :", sold_out.count())
    print("open cards     :", open_cards.count())

    print("third card     :", cards.nth(2).get_by_role("heading").text_content())
    print("last card      :", cards.last.get_by_role("heading").text_content())

    # or_() matches either; and_() requires both.
    any_button = page.get_by_role("button", name="Add to cart").or_(sold_out_button)
    print("either button  :", any_button.count())

    # Scope to one card, then act inside it. describe() names it in errors and traces.
    lanterns = cards.filter(has_text="Lanterns over Delft").describe("the Lanterns card")
    lanterns.get_by_role("button", name="Add to cart").click()
    print("cart count     :", page.get_by_test_id("cart-count").text_content())

    browser.close()`,
        note: 'Filters take <code>hasText</code>, <code>hasNotText</code>, <code>has</code>, <code>hasNot</code> and <code>visible</code>. The inner locator in <code>has</code> is evaluated relative to each candidate, not the page.' },
      { type: 'callout', tone: 'tip', title: 'nth() is a smell', html: 'Position-based locators break when someone reorders the list. Prefer a filter that says what you mean ("the card that contains Lanterns over Delft"). Reach for <code>first</code>, <code>last</code> and <code>nth</code> when position is genuinely the point.' },
      { type: 'h', text: 'Strictness: why Playwright will not guess' },
      { type: 'p', html: 'If a locator matches several elements and you call an action that needs one, Playwright throws instead of picking the first. Clicking "Add to cart" when seven buttons match would add a random show, and a test that does that passes today and fails mysteriously tomorrow. The error is called a <b>strict mode violation</b>.' },
      { type: 'code', run: true, expectFail: true, title: 'strict mode', file: { ts: 'strict.mts', py: 'strict.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

// Seven cards have this button. Which one did you mean?
await page.getByRole('button', { name: 'Add to cart' }).click();

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    # Seven cards have this button. Which one did you mean?
    page.get_by_role("button", name="Add to cart").click()

    browser.close()`,
        note: 'This run is supposed to fail. Read the message: it states how many elements matched and lists them, which is usually enough to see how to narrow the locator.' },
      { type: 'list', items: [
        '<b>Narrow it</b> with scoping or a filter. This is almost always the right fix.',
        '<b>Use it on purpose</b>: <code>.first()</code>, <code>.nth(i)</code> or <code>.last()</code> when position is the intent.',
        '<b>Do not</b> silence the error by adding <code>.first()</code> everywhere. That is the same bug with the alarm removed.',
      ] },
      { type: 'h', text: 'Locators are lazy' },
      { type: 'p', html: 'Creating a locator does nothing. The page is only queried when you act or assert, and it is queried afresh each time. Watch what happens when the list under a stored locator gets replaced:' },
      { type: 'code', run: true, title: 'lazy', file: { ts: 'lazy.mts', py: 'lazy.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');

// A recipe, not an element.
const firstTitle = page.getByRole('article').first().getByRole('heading');
console.log('before:', await firstTitle.textContent());

// Filtering throws the whole list away and renders a new one.
await page.getByLabel('Genre').selectOption('Opera');
console.log('after :', await firstTitle.textContent());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")

    # A recipe, not an element.
    first_title = page.get_by_role("article").first.get_by_role("heading")
    print("before:", first_title.text_content())

    # Filtering throws the whole list away and renders a new one.
    page.get_by_label("Genre").select_option("Opera")
    print("after :", first_title.text_content())

    browser.close()`,
        note: 'The same <code>firstTitle</code> locator reaches the new element, and <code>textContent()</code> waits while the list reloads. An old-style element handle would point at a node that no longer exists.' },
      { type: 'h', text: 'Test ids, CSS and the escape hatches' },
      { type: 'p', html: '<code>getByTestId</code> reads <code>data-testid</code> by default. If your team uses another attribute, tell Playwright once:' },
      { type: 'code', title: 'custom test id attribute', file: { ts: 'playwright.config.ts', py: 'conftest.py' },
        ts: `import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: { testIdAttribute: 'data-qa' },
});`,
        py: `import pytest

@pytest.fixture(scope="session", autouse=True)
def set_test_id_attribute(playwright):
    playwright.selectors.set_test_id_attribute("data-qa")` },
      { type: 'p', html: 'CSS and XPath are available through <code>page.locator()</code> for the cases nothing else covers. CSS selectors and text locators see through <i>open</i> shadow DOM automatically, which is why <code>getByRole(\'button\', { name: \'Reveal promo code\' })</code> works on the widgets page even though the button lives inside a custom element. XPath does not pierce shadow roots.' },
      { type: 'callout', tone: 'tip', title: 'Name your locators', html: '<code>locator.describe(\'...\')</code> attaches a readable name that shows up in error messages and in the trace viewer. It pays for itself on long locator chains.' },
      { type: 'h', text: 'Your turn' },
      { type: 'exercise', run: true, title: 'scoped click', file: { ts: 'scoped.mts', py: 'scoped.py' },
        prompt: 'Add <b>Salt and Iron</b> to the cart by clicking the button inside its own card, without using <code>nth</code>. The script should then print <code>Cart count: 1</code>.',
        hint: 'Filter the cards with <code>hasText</code> (Python: <code>has_text</code>), then call <code>getByRole(\'button\', { name: \'Add to cart\' })</code> on the result.',
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

// TODO: add "Salt and Iron" to the cart using a locator scoped to its card

console.log('Cart count:', await page.getByTestId('cart-count').textContent());
await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    # TODO: add "Salt and Iron" to the cart using a locator scoped to its card

    print("Cart count:", page.get_by_test_id("cart-count").text_content())
    browser.close()` },
      { type: 'quiz', q: 'Which locator is most likely to survive a redesign that renames CSS classes and moves the button into a new wrapper <code>&lt;div&gt;</code>?', options: ['<code>locator(\'.card .btn-primary\')</code>', '<code>locator(\'div:nth-child(3) > button\')</code>', '<code>getByRole(\'button\', { name: \'Add to cart\' })</code>', '<code>locator(\'//div[@class="card"]//button\')</code>'], answer: 2, why: 'Role and accessible name describe what the user perceives. The other three depend on classes, structure or position, all of which a redesign is allowed to change.' },
      { type: 'quiz', q: 'What happens when you call <code>click()</code> on a locator that matches seven elements?', options: ['It clicks the first match', 'It clicks all seven in order', 'It throws a strict mode violation', 'It waits until only one is left'], answer: 2, why: 'Actions require exactly one element. Playwright refuses to guess, and the error lists the matches so you can narrow the locator.' },
    ],
  });

  /* ------------------------------------------------------------------ actions */
  SC.lesson({
    id: 'actions', level: 'craft', order: 2, minutes: 12,
    title: 'Actions',
    summary: 'Fill forms, click, hover, type, drag and upload. Learn what each action really does, which options change it, and how to read values back out.',
    goals: ['Drive a whole form with fill, check and selectOption', 'Choose between fill and pressSequentially', 'Know what force and trial do, and why force is risky'],
    blocks: [
      { type: 'p', html: 'Actions are the verbs of Playwright: they take a locator and do something a user would do. Each one waits for the element to be ready first (the next lesson explains exactly how), so you will not see <code>sleep</code> calls in this one.' },
      { type: 'h', text: 'Fill in a whole form' },
      { type: 'p', html: 'The checkout page has a text input, an email input, a select, a number input, radio buttons, checkboxes and a textarea. This script completes it and places an order.' },
      { type: 'code', run: true, title: 'checkout', file: { ts: 'checkout.mts', py: 'checkout.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/checkout.html');

await page.getByLabel('Full name').fill('Ada Lovelace');
await page.getByLabel('Email address').fill('ada@example.com');
await page.getByRole('combobox', { name: 'Show', exact: true })
  .selectOption({ label: 'Lanterns over Delft — $65' });
await page.getByLabel('Tickets').fill('3');
await page.getByLabel('Premium').check();                       // a radio button
await page.getByLabel('Email me about new shows').check();      // a checkbox
await page.getByLabel('Notes for the box office').fill('Aisle seats, please');
await page.getByLabel('I accept the terms and conditions').check();

await page.getByRole('button', { name: 'Place order' }).click();
console.log(await page.getByRole('status').innerText());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/checkout.html")

    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email address").fill("ada@example.com")
    page.get_by_role("combobox", name="Show", exact=True).select_option(
        label="Lanterns over Delft — $65"
    )
    page.get_by_label("Tickets").fill("3")
    page.get_by_label("Premium").check()                      # a radio button
    page.get_by_label("Email me about new shows").check()     # a checkbox
    page.get_by_label("Notes for the box office").fill("Aisle seats, please")
    page.get_by_label("I accept the terms and conditions").check()

    page.get_by_role("button", name="Place order").click()
    print(page.get_by_role("status").inner_text())

    browser.close()`,
        note: 'The show select is found with <code>getByRole(\'combobox\')</code> because <code>getByLabel(\'Show\')</code> also matches the "Email me about new shows" checkbox. When a label is a substring of another, role plus <code>exact</code> is the cleaner fix.' },
      { type: 'h', text: 'The actions you will use every day' },
      { type: 'table', head: ['Action', 'Python', 'What it does'],
        rows: [
          ['<code>click()</code>, <code>dblclick()</code>', '<code>click()</code>, <code>dblclick()</code>', 'Scrolls into view, moves the mouse to the center, presses and releases.'],
          ['<code>hover()</code>', '<code>hover()</code>', 'Moves the mouse over the element. Opens menus and tooltips.'],
          ['<code>fill(text)</code>', '<code>fill()</code>', 'Focuses, clears and sets the value in one step. Fires <code>input</code>, not key events.'],
          ['<code>pressSequentially(text)</code>', '<code>press_sequentially()</code>', 'Types key by key, with real key events. For autocomplete and key handlers.'],
          ['<code>press(key)</code>', '<code>press()</code>', 'One key or chord: <code>Enter</code>, <code>ArrowDown</code>, <code>Shift+Q</code>.'],
          ['<code>check()</code>, <code>uncheck()</code>, <code>setChecked(bool)</code>', '<code>check()</code>, <code>uncheck()</code>, <code>set_checked()</code>', 'Checkboxes and radios. Idempotent: checking a checked box does nothing, and it verifies the final state.'],
          ['<code>selectOption(value | label | index)</code>', '<code>select_option()</code>', 'Choose from a <code>&lt;select&gt;</code>. Accepts several values for multi-selects.'],
          ['<code>dragTo(target)</code>', '<code>drag_to()</code>', 'Press on the source, move, release on the target.'],
          ['<code>setInputFiles(files)</code>', '<code>set_input_files()</code>', 'Attach files to <code>&lt;input type="file"&gt;</code> without the OS dialog.'],
          ['<code>focus()</code>, <code>blur()</code>, <code>clear()</code>', 'same names', 'Move focus or empty a field.'],
          ['<code>scrollIntoViewIfNeeded()</code>', '<code>scroll_into_view_if_needed()</code>', 'Rarely needed: other actions already scroll for you.'],
        ] },
      { type: 'h', text: 'Mouse, keyboard, drag and upload' },
      { type: 'p', html: 'The widgets page has one of each. Notice that <code>fill</code> and <code>pressSequentially</code> leave the page in different states, because the page listens for key events.' },
      { type: 'code', run: true, title: 'widgets', file: { ts: 'widgets.mts', py: 'widgets.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Hover reveals a menu.
await page.getByRole('button', { name: 'Help' }).hover();
const refunds = page.getByRole('menuitem', { name: 'Refund policy' });
console.log('menu visible after hover:', await refunds.isVisible());

// fill() sets the value; pressSequentially() types key by key.
const keys = page.getByLabel('Press keys here');
const lastKey = page.getByText('Last key:');
await keys.fill('abc');
console.log('after fill              :', await lastKey.textContent());
await keys.pressSequentially('xyz');
console.log('after pressSequentially :', await lastKey.textContent());
await keys.press('Shift+Q');
console.log('after press Shift+Q     :', await lastKey.textContent());

// Drag and drop.
await page.getByText('Standing ticket').dragTo(page.getByLabel('Drop zone'));
console.log('drop zone               :', await page.getByLabel('Drop zone').textContent());

// Upload a file without the operating system dialog.
await page.getByLabel('Upload poster').setInputFiles({
  name: 'poster.txt', mimeType: 'text/plain', buffer: Buffer.from('hello'),
});
console.log('upload                  :', await page.getByText('Uploaded').textContent());

// A toast that disappears after three seconds.
await page.getByRole('button', { name: 'Save preferences' }).click();
console.log('toast                   :', await page.getByText('Preferences saved').textContent());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # Hover reveals a menu.
    page.get_by_role("button", name="Help").hover()
    refunds = page.get_by_role("menuitem", name="Refund policy")
    print("menu visible after hover:", refunds.is_visible())

    # fill() sets the value; press_sequentially() types key by key.
    keys = page.get_by_label("Press keys here")
    last_key = page.get_by_text("Last key:")
    keys.fill("abc")
    print("after fill              :", last_key.text_content())
    keys.press_sequentially("xyz")
    print("after press_sequentially:", last_key.text_content())
    keys.press("Shift+Q")
    print("after press Shift+Q     :", last_key.text_content())

    # Drag and drop.
    page.get_by_text("Standing ticket").drag_to(page.get_by_label("Drop zone"))
    print("drop zone               :", page.get_by_label("Drop zone").text_content())

    # Upload a file without the operating system dialog.
    page.get_by_label("Upload poster").set_input_files(
        files=[{"name": "poster.txt", "mimeType": "text/plain", "buffer": b"hello"}]
    )
    print("upload                  :", page.get_by_text("Uploaded").text_content())

    # A toast that disappears after three seconds.
    page.get_by_role("button", name="Save preferences").click()
    print("toast                   :", page.get_by_text("Preferences saved").text_content())

    browser.close()`,
        note: { ts: 'In Node, <code>setInputFiles</code> also accepts a file path or an array of paths. The in-memory form used here needs no file on disk.', py: 'In Python, the in-memory form is a list of dicts with <code>name</code>, <code>mimeType</code> and <code>buffer</code> (bytes). A path string works as well.' } },
      { type: 'h', text: 'Options that change an action' },
      { type: 'p', html: 'Every action takes options. These are the ones worth knowing:' },
      { type: 'code', title: 'action options',
        ts: `await button.click({ button: 'right' });              // right-click
await button.click({ modifiers: ['Shift'] });         // Shift+click
await button.click({ position: { x: 5, y: 5 } });     // click near the corner
await button.click({ timeout: 2000 });                // fail faster than the default
await button.click({ trial: true });                  // run the checks, do not click
await button.click({ force: true });                  // skip the checks (risky)
await input.pressSequentially('hello', { delay: 100 }); // 100 ms between keys`,
        py: `button.click(button="right")                      # right-click
button.click(modifiers=["Shift"])                    # Shift+click
button.click(position={"x": 5, "y": 5})              # click near the corner
button.click(timeout=2000)                           # fail faster than the default
button.click(trial=True)                             # run the checks, do not click
button.click(force=True)                             # skip the checks (risky)
input.press_sequentially("hello", delay=100)         # 100 ms between keys` },
      { type: 'callout', tone: 'danger', title: 'force: true hides real bugs', html: 'The checks Playwright runs before a click are the same things a user needs: the button is visible, enabled and not covered. If the click only works with <code>force</code>, a user probably cannot do it either. Fix the page or the wait, not the check. <code>trial: true</code> is the safe cousin: it runs the checks and stops before the click, which is handy for debugging.' },
      { type: 'h', text: 'Reading values back' },
      { type: 'p', html: 'You will sometimes need to read a value rather than assert it, for example to store an order id for a later step. Know which reader to use:' },
      { type: 'code', run: true, title: 'reading', file: { ts: 'reading.mts', py: 'reading.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('heading', { level: 3 }).first().waitFor();

// A list of texts, in one call.
console.log(await page.getByRole('heading', { level: 3 }).allTextContents());

// textContent returns the raw DOM text, innerText returns what is rendered.
const badge = page.getByTestId('show-1').locator('.badge');
console.log('textContent:', await badge.textContent());
console.log('innerText  :', await badge.innerText());   // the CSS uppercases it

// Form state.
console.log('search value:', JSON.stringify(await page.getByLabel('Search shows').inputValue()));
console.log('genre enabled:', await page.getByLabel('Genre').isEnabled());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("heading", level=3).first.wait_for()

    # A list of texts, in one call.
    print(page.get_by_role("heading", level=3).all_text_contents())

    # text_content returns the raw DOM text, inner_text returns what is rendered.
    badge = page.get_by_test_id("show-1").locator(".badge")
    print("text_content:", badge.text_content())
    print("inner_text  :", badge.inner_text())   # the CSS uppercases it

    # Form state.
    print("search value:", repr(page.get_by_label("Search shows").input_value()))
    print("genre enabled:", page.get_by_label("Genre").is_enabled())

    browser.close()`,
        note: 'Notice the <code>waitFor()</code> before <code>allTextContents()</code>. Single-element readers like <code>textContent()</code> wait for the element. Bulk and state readers (<code>allTextContents</code>, <code>count</code>, <code>isVisible</code>, <code>isEnabled</code>) return immediately with whatever is there.' },
      { type: 'callout', tone: 'warn', title: 'Reading is for gathering data, not for checking it', html: 'The pattern <code>const text = await loc.textContent(); expect(text).toBe(\'x\')</code> reads once and compares once. If the page is a moment late, it fails. <code>await expect(loc).toHaveText(\'x\')</code> retries until it matches. Assertions get their own lesson, and you will want them for almost every check.' },
      { type: 'h', text: 'Your turn' },
      { type: 'exercise', run: true, expectFail: true, title: 'missing step', file: { ts: 'order.mts', py: 'order.py' },
        prompt: 'This script is meant to place an order and print the order id, but it times out after three seconds. Run it, read the page for a clue, and add the missing step.',
        hint: 'Look at the form: one control is required before the order can be placed, and the page reports it in an error. Add the matching <code>check()</code> before clicking <b>Place order</b>.',
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
page.setDefaultTimeout(3000);                      // fail fast while you practice
await page.goto('http://localhost:4173/demo/checkout.html');

await page.getByLabel('Full name').fill('Grace Hopper');
await page.getByLabel('Email address').fill('grace@example.com');
await page.getByRole('combobox', { name: 'Show', exact: true }).selectOption({ label: 'The Quiet Harbor — $42' });
await page.getByLabel('Tickets').fill('2');

await page.getByRole('button', { name: 'Place order' }).click();
console.log('Order id:', await page.getByTestId('order-id').textContent());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(3000)                 # fail fast while you practice
    page.goto("http://localhost:4173/demo/checkout.html")

    page.get_by_label("Full name").fill("Grace Hopper")
    page.get_by_label("Email address").fill("grace@example.com")
    page.get_by_role("combobox", name="Show", exact=True).select_option(label="The Quiet Harbor — $42")
    page.get_by_label("Tickets").fill("2")

    page.get_by_role("button", name="Place order").click()
    print("Order id:", page.get_by_test_id("order-id").text_content())

    browser.close()` },
      { type: 'quiz', q: 'A page shows suggestions only after real key presses. Which call makes them appear?', options: ['<code>fill(\'har\')</code>', '<code>pressSequentially(\'har\')</code>', '<code>click({ force: true })</code>', '<code>check()</code>'], answer: 1, why: '<code>fill</code> sets the value and fires an <code>input</code> event, but no <code>keydown</code> or <code>keyup</code>. Code that listens for keys only runs with <code>pressSequentially</code> or <code>press</code>.' },
    ],
  });

  /* ------------------------------------------------------------------ auto-waiting */
  SC.lesson({
    id: 'auto-waiting', level: 'craft', order: 3, minutes: 12,
    title: 'Auto-waiting',
    summary: 'Playwright waits for elements to be ready before it acts. Understand the checks it runs, the timeouts that bound them, and the few cases where you wait explicitly.',
    goals: ['Name the five actionability checks', 'Read a timeout error and its call log', 'Replace sleeps with the right explicit wait'],
    blocks: [
      { type: 'p', html: 'Most flaky browser tests come from one mistake: acting before the page is ready. The usual cure is a sprinkling of sleeps, which makes tests slow and still flaky. Playwright\'s cure is built in. Before every action it waits until the element is ready for that specific action, polling until it is or until a timeout passes.' },
      { type: 'h', text: 'What "ready" means' },
      { type: 'diagram', caption: 'The five actionability checks. Each action needs the ones that matter for it (table below). A failed check means "wait a moment and look again", not "fail".',
        html: D.cols([
          { t: 'Visible', tone: 'pine', items: ['Has a non-empty size', 'Not <code>visibility: hidden</code>', 'Not <code>display: none</code>'] },
          { t: 'Stable', tone: 'pine', items: ['Same position for two animation frames', 'So it is not mid-animation'] },
          { t: 'Receives events', tone: 'lime', items: ['The element is the one hit at the click point', 'Nothing, like an overlay, covers it'] },
          { t: 'Enabled', tone: 'pine', items: ['No <code>disabled</code> attribute, and not inside a disabled fieldset', 'Not under <code>aria-disabled="true"</code>'] },
          { t: 'Editable', tone: 'pine', items: ['Enabled and not <code>readonly</code>', 'Needed to type into it'] },
        ]) },
      { type: 'p', html: 'Different actions need different checks. Typing into a field must be editable, but hovering over a disabled button is fine. Before any of these run, the locator must resolve to exactly one attached element.' },
      { type: 'table', head: ['Action', 'Visible', 'Stable', 'Receives events', 'Enabled', 'Editable'],
        rows: [
          ['<code>click</code>, <code>dblclick</code>, <code>check</code>, <code>uncheck</code>, <code>tap</code>', yes('✓'), yes('✓'), yes('✓'), yes('✓'), '–'],
          ['<code>hover</code>, <code>dragTo</code>', yes('✓'), yes('✓'), yes('✓'), '–', '–'],
          ['<code>fill</code>, <code>clear</code>', yes('✓'), '–', '–', yes('✓'), yes('✓')],
          ['<code>selectOption</code>', yes('✓'), '–', '–', yes('✓'), '–'],
          ['<code>press</code>, <code>focus</code>, <code>setInputFiles</code>', '–', '–', '–', '–', '–'],
        ] },
      { type: 'h', text: 'Watch it wait' },
      { type: 'diagram', caption: 'What click() does while the Continue button on the widgets page is disabled for its first two seconds.',
        html: D.timeline([
          { t: 'click() is called', s: 'The timeout clock starts.' },
          { t: 'Resolve the locator', s: 'One button matches. It exists but carries the disabled attribute.', tone: 'lime' },
          { t: 'Checks fail: not enabled', s: 'Playwright polls again after a short pause, a little longer each time.', tone: 'lime', mark: '↻' },
          { t: 'About 2 seconds in: the page enables the button', s: 'Visible, stable, enabled, not covered.', tone: 'pass', mark: '✓' },
          { t: 'Scroll into view, press and release the mouse', s: 'click() resolves. If the clock ran out first, it throws a TimeoutError with the log of what it saw.' },
        ]) },
      { type: 'code', run: true, title: 'patience', file: { ts: 'patience.mts', py: 'patience.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

const started = Date.now();
await page.getByRole('button', { name: 'Continue' }).click();   // disabled for ~2 s
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log('click returned after', seconds, 's, with no sleep in the script');

await page.getByRole('button', { name: 'Load recommendations' }).click();
// textContent waits for the list that appears 1.2 s later.
console.log('first recommendation:', await page.getByRole('listitem').first().textContent());

await browser.close();`,
        py: `import time
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    started = time.time()
    page.get_by_role("button", name="Continue").click()   # disabled for ~2 s
    print("click returned after", round(time.time() - started, 1), "s, with no sleep in the script")

    page.get_by_role("button", name="Load recommendations").click()
    # text_content waits for the list that appears 1.2 s later.
    print("first recommendation:", page.get_by_role("listitem").first.text_content())

    browser.close()` },
      { type: 'h', text: 'When waiting fails' },
      { type: 'p', html: 'Waiting is bounded. When the clock runs out you get a <code>TimeoutError</code> whose <b>call log</b> narrates every retry. This run clicks the same button but gives up after half a second.' },
      { type: 'code', run: true, expectFail: true, title: 'timeout', file: { ts: 'timeout.mts', py: 'timeout.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// The button enables after 2 seconds. Give up after 0.5.
await page.getByRole('button', { name: 'Continue' }).click({ timeout: 500 });

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # The button enables after 2 seconds. Give up after 0.5.
    page.get_by_role("button", name="Continue").click(timeout=500)

    browser.close()`,
        note: 'Read the log from the top: what it was waiting for, what it found (<code>disabled</code>), and which check kept failing. The message tells you why, not just that it timed out.' },
      { type: 'h', text: 'The timeouts, in one table' },
      { type: 'table', head: ['What', 'Default', 'Change it'],
        rows: [
          ['An action (click, fill, ...)', '30 s in the library and pytest. In <code>@playwright/test</code> there is no limit of its own: the test timeout applies.', '<code>actionTimeout</code> in <code>use</code>, or <code>page.setDefaultTimeout()</code> (Python: <code>set_default_timeout</code>), or a per-call <code>timeout</code>'],
          ['A navigation (goto, waitForURL, ...)', 'Same as actions: 30 s, or no separate limit in the runner.', '<code>navigationTimeout</code>, or <code>page.setDefaultNavigationTimeout()</code>'],
          ['An assertion (<code>expect</code>)', '5 s everywhere.', '<code>expect.timeout</code> in config; Python: <code>expect.set_options(timeout=...)</code>; or per assertion'],
          ['A whole test', '30 s in <code>@playwright/test</code>.', '<code>timeout</code> in config, <code>test.setTimeout()</code>, <code>test.slow()</code>'],
        ] },
      { type: 'callout', tone: 'py', html: 'Python has no built-in per-test timeout. If you want one, add the <code>pytest-timeout</code> plugin. Action and expect timeouts work exactly as above.' },
      { type: 'h', text: 'Waiting explicitly, when you must' },
      { type: 'p', html: 'Auto-waiting covers the element you are about to touch. Sometimes you need to wait for something else: a network response, a spinner leaving, a URL change. Wait for the specific <i>thing</i> that signals readiness.' },
      { type: 'table', head: ['Wait for...', 'TypeScript', 'Python'],
        rows: [
          ['An element to appear or go away', '<code>loc.waitFor({ state: \'hidden\' })</code>', '<code>loc.wait_for(state="hidden")</code>'],
          ['The URL to change', '<code>page.waitForURL(url)</code>', '<code>page.wait_for_url(url)</code>'],
          ['A network response', '<code>page.waitForResponse(match)</code>', '<code>page.expect_response(match)</code>'],
          ['A popup, download or dialog', '<code>page.waitForEvent(\'popup\')</code>', '<code>page.expect_popup()</code>'],
          ['A JavaScript condition', '<code>page.waitForFunction(fn)</code>', '<code>page.wait_for_function(js)</code>'],
          ['A load state', '<code>page.waitForLoadState(\'load\')</code>', '<code>page.wait_for_load_state("load")</code>'],
        ] },
      { type: 'p', html: '<code>waitFor</code> accepts the states <code>visible</code>, <code>hidden</code>, <code>attached</code> and <code>detached</code>. In Python the <code>expect_*</code> helpers are context managers: <code>with page.expect_response(match) as info:</code>, then read <code>info.value</code> afterwards, as the example below does.' },
      { type: 'code', run: true, title: 'explicit waits', file: { ts: 'explicit.mts', py: 'explicit.py' },
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

// Start listening BEFORE the action that triggers the request.
const responsePromise = page.waitForResponse((r) => r.url().includes('/api/shows') && r.ok());
await page.getByLabel('Genre').selectOption('Opera');
const response = await responsePromise;
console.log(response.status(), new URL(response.url()).search);
console.log('shows returned:', (await response.json()).total);

// Wait for a spinner to go away, then read the result.
await page.goto('http://localhost:4173/demo/widgets.html');
await page.getByRole('button', { name: 'Load recommendations' }).click();
await page.getByRole('progressbar', { name: 'Loading' }).waitFor({ state: 'hidden' });
console.log(await page.getByRole('listitem').allTextContents());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    # Start listening BEFORE the action that triggers the request.
    with page.expect_response(lambda r: "/api/shows" in r.url and r.ok) as info:
        page.get_by_label("Genre").select_option("Opera")
    response = info.value
    print(response.status, response.url.split("?")[1])
    print("shows returned:", response.json()["total"])

    # Wait for a spinner to go away, then read the result.
    page.goto("http://localhost:4173/demo/widgets.html")
    page.get_by_role("button", name="Load recommendations").click()
    page.get_by_role("progressbar", name="Loading").wait_for(state="hidden")
    print(page.get_by_role("listitem").all_text_contents())

    browser.close()`,
        note: 'The order matters. If you started waiting after the click, a fast response could arrive before you were listening, and the wait would hang until it times out.' },
      { type: 'h', text: 'Two habits to drop' },
      { type: 'code', title: 'before and after',
        ts: `// Bad: a fixed sleep. Too short on a slow day, wasted time on every other day.
await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Continue' }).click();

// Bad: "network idle" never fires reliably on pages with polling, sockets or analytics.
await page.goto('/demo/', { waitUntil: 'networkidle' });

// Good: act on the element and let auto-waiting do the work.
await page.getByRole('button', { name: 'Continue' }).click();

// Good: when you need a signal, wait for the specific signal.
await page.getByRole('article').first().waitFor();`,
        py: `# Bad: a fixed sleep. Too short on a slow day, wasted time on every other day.
page.wait_for_timeout(3000)
page.get_by_role("button", name="Continue").click()

# Bad: "network idle" never fires reliably on pages with polling, sockets or analytics.
page.goto("/demo/", wait_until="networkidle")

# Good: act on the element and let auto-waiting do the work.
page.get_by_role("button", name="Continue").click()

# Good: when you need a signal, wait for the specific signal.
page.get_by_role("article").first.wait_for()` },
      { type: 'callout', tone: 'warn', html: 'The Playwright docs flag <code>waitForTimeout</code> and <code>networkidle</code> as discouraged. A sleep guesses how long readiness takes. A network-idle wait guesses that quiet network means a finished page. Neither describes what your test actually needs.' },
      { type: 'h', text: 'Your turn' },
      { type: 'exercise', run: true, title: 'remove the sleep', file: { ts: 'nosleep.mts', py: 'nosleep.py' },
        prompt: 'This script reads the toast message after saving, but only because of a fixed one second sleep. Remove the sleep and make it robust: wait for the toast itself.',
        hint: 'Reading with <code>getByText(\'Preferences saved\').textContent()</code> already waits for the element to exist. You do not need any explicit wait at all.',
        ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

await page.getByRole('button', { name: 'Save preferences' }).click();
await page.waitForTimeout(1000);   // TODO: remove this sleep
console.log('Toast:', await page.locator('.toast').textContent());

await browser.close();`,
        py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    page.get_by_role("button", name="Save preferences").click()
    page.wait_for_timeout(1000)   # TODO: remove this sleep
    print("Toast:", page.locator(".toast").text_content())

    browser.close()` },
      { type: 'quiz', q: 'A button becomes enabled 3 seconds after load. Your test calls <code>click()</code> immediately, with default settings in the library. What happens?', options: ['It throws because the button is disabled', 'It clicks the disabled button, which does nothing', 'It waits for the button to become enabled, then clicks', 'It needs <code>waitForTimeout(3000)</code> first'], answer: 2, why: 'Enabled is one of the actionability checks, so click retries until it holds or the 30 second action timeout passes. A sleep adds nothing.' },
    ],
  });

  /* ------------------------------------------------------------------ assertions */
  SC.lesson({
    id: 'assertions', level: 'craft', order: 4, minutes: 12,
    title: 'Assertions',
    summary: 'Web-first assertions retry until the page matches or time runs out. Learn the catalog, the classic mistake that defeats them, and the tools for soft checks and polling.',
    goals: ['Write retrying assertions instead of one-shot checks', 'Pick the right matcher for text, state, count and URL', 'Use custom messages, timeouts, soft assertions and polling'],
    blocks: [
      { type: 'p', html: 'An assertion says what must be true. In Playwright the assertions that take a locator or a page are called <b>web-first</b>, because they understand that a web page changes over time. They do not check once. They keep re-checking, with a fresh look at the DOM each time, until the condition holds or the timeout (5 seconds by default) passes.' },
      { type: 'diagram', caption: 'Each retry re-resolves the locator and re-reads the page, so an assertion made before data arrives still passes once it does. On timeout the failure shows the last value it saw.',
        html: D.flow({ nodes: [
          { t: 'Your assertion', s: 'You describe the end state you expect', tone: 'pine' },
          { t: 'Look at the page', s: 'Resolve the locator, read its current text' },
          { t: 'Does it match?', s: 'Yes: pass immediately', tone: 'pass' },
        ], loop: 'No: wait a little, then look again (until the expect timeout, then fail with expected vs received)' }) },
      { type: 'h', text: 'Your first assertions' },
      { type: 'p', html: 'These run as real tests. TypeScript uses <code>expect</code> from <code>@playwright/test</code>. Python uses <code>expect</code> from <code>playwright.sync_api</code>, which pytest-playwright tests use as well.' },
      { type: 'code', run: true, title: 'shows page', file: { ts: 'shows.spec.ts', py: 'test_shows.py' },
        ts: `import { test, expect } from '@playwright/test';

test('the shows page, asserted', async ({ page }) => {
  await page.goto('/demo/');

  // Page level
  await expect(page).toHaveTitle('Playhouse Box Office');
  await expect(page).toHaveURL(/\\/demo\\/$/);

  // Text and count. The list loads after the page does: these retry until it is there.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Upcoming shows');
  await expect(page.getByRole('article')).toHaveCount(8);

  // State
  const soldOut = page.getByTestId('show-4').getByRole('button');
  await expect(soldOut).toBeDisabled();
  await expect(soldOut).toHaveText('Sold out');

  // A select, then a whole list in order
  await expect(page.getByLabel('Genre')).toHaveValue('');
  await page.getByLabel('Genre').selectOption('Opera');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Nocturne for Two',
    'Midnight at the Orchard',
  ]);

  // A checkbox, with a negation first
  const hide = page.getByLabel('Hide sold out');
  await expect(hide).not.toBeChecked();
  await hide.check();
  await expect(hide).toBeChecked();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Midnight at the Orchard']);

  // Attributes and computed styles
  const cart = page.getByRole('button', { name: /^Cart/ });
  await expect(cart).toHaveAttribute('aria-expanded', 'false');
  await expect(cart).toHaveCSS('background-color', 'rgb(242, 182, 61)');
});`,
        py: `import re
from playwright.sync_api import Page, expect


def test_the_shows_page_asserted(page: Page):
    page.goto("/demo/")

    # Page level
    expect(page).to_have_title("Playhouse Box Office")
    expect(page).to_have_url(re.compile(r"/demo/$"))

    # Text and count. The list loads after the page does: these retry until it is there.
    expect(page.get_by_role("heading", level=1)).to_have_text("Upcoming shows")
    expect(page.get_by_role("article")).to_have_count(8)

    # State
    sold_out = page.get_by_test_id("show-4").get_by_role("button")
    expect(sold_out).to_be_disabled()
    expect(sold_out).to_have_text("Sold out")

    # A select, then a whole list in order
    expect(page.get_by_label("Genre")).to_have_value("")
    page.get_by_label("Genre").select_option("Opera")
    expect(page.get_by_role("heading", level=3)).to_have_text([
        "Nocturne for Two",
        "Midnight at the Orchard",
    ])

    # A checkbox, with a negation first
    hide = page.get_by_label("Hide sold out")
    expect(hide).not_to_be_checked()
    hide.check()
    expect(hide).to_be_checked()
    expect(page.get_by_role("heading", level=3)).to_have_text(["Midnight at the Orchard"])

    # Attributes and computed styles
    cart = page.get_by_role("button", name=re.compile(r"^Cart"))
    expect(cart).to_have_attribute("aria-expanded", "false")
    expect(cart).to_have_css("background-color", "rgb(242, 182, 61)")`,
        note: { ts: 'Negation is <code>.not</code>. Always <code>await</code> web-first assertions: a forgotten <code>await</code> means the check never finishes before the test ends.', py: 'Negation is a separate method: <code>not_to_be_checked()</code>, <code>not_to_have_text()</code>. There is no <code>.not</code> property.' } },
      { type: 'h', text: 'The assertion catalog' },
      { type: 'table', head: ['Checks that...', 'TypeScript', 'Python'],
        rows: [
          ['The element is visible, or hidden', '<code>toBeVisible()</code>, <code>toBeHidden()</code>', '<code>to_be_visible()</code>, <code>to_be_hidden()</code>'],
          ['It exists in the DOM, or is in the viewport', '<code>toBeAttached()</code>, <code>toBeInViewport()</code>', '<code>to_be_attached()</code>, <code>to_be_in_viewport()</code>'],
          ['A control is enabled, disabled or editable', '<code>toBeEnabled()</code>, <code>toBeDisabled()</code>, <code>toBeEditable()</code>', '<code>to_be_enabled()</code>, <code>to_be_disabled()</code>, <code>to_be_editable()</code>'],
          ['A checkbox is checked, or focus is here', '<code>toBeChecked()</code>, <code>toBeFocused()</code>', '<code>to_be_checked()</code>, <code>to_be_focused()</code>'],
          ['The text equals (whitespace normalized), or contains', '<code>toHaveText()</code>, <code>toContainText()</code>', '<code>to_have_text()</code>, <code>to_contain_text()</code>'],
          ['A list of texts, in order', '<code>toHaveText([...])</code>', '<code>to_have_text([...])</code>'],
          ['An input\'s value', '<code>toHaveValue()</code>, <code>toHaveValues()</code>', '<code>to_have_value()</code>, <code>to_have_values()</code>'],
          ['How many elements match', '<code>toHaveCount(n)</code>', '<code>to_have_count(n)</code>'],
          ['An attribute, id, class or CSS property', '<code>toHaveAttribute()</code>, <code>toHaveId()</code>, <code>toHaveClass()</code>, <code>toHaveCSS()</code>', '<code>to_have_attribute()</code>, <code>to_have_id()</code>, <code>to_have_class()</code>, <code>to_have_css()</code>'],
          ['Accessibility: role and accessible name', '<code>toHaveRole()</code>, <code>toHaveAccessibleName()</code>', '<code>to_have_role()</code>, <code>to_have_accessible_name()</code>'],
          ['The page title or URL', '<code>toHaveTitle()</code>, <code>toHaveURL()</code>', '<code>to_have_title()</code>, <code>to_have_url()</code>'],
          ['A subtree matches an ARIA snapshot', '<code>toMatchAriaSnapshot()</code>', '<code>to_match_aria_snapshot()</code>'],
        ] },
      { type: 'callout', tone: 'tip', title: 'toHaveText or toContainText?', html: '<code>toHaveText(\'Upcoming shows\')</code> requires the whole text to match (after collapsing whitespace). <code>toContainText(\'shows\')</code> accepts a substring. Use the strict one by default and the loose one for text that includes dynamic parts such as dates. Both accept a regular expression.' },
      { type: 'h', text: 'The mistake that defeats retries' },
      { type: 'p', html: 'The most common assertion bug is to read a value yourself and then use a generic matcher on it. That reads the page once, at whatever instant the line runs.' },
      { type: 'code', run: true, expectFail: true, title: 'classic mistake', file: { ts: 'classic.spec.ts', py: 'test_classic.py' },
        ts: `import { test, expect } from '@playwright/test';

test('one-shot check on a page that is still loading', async ({ page }) => {
  await page.goto('/demo/');

  const count = await page.getByRole('article').count();   // reads once, right now
  expect(count).toBe(8);                                    // generic matcher: no retry
});`,
        py: `from playwright.sync_api import Page


def test_one_shot_check_on_a_page_that_is_still_loading(page: Page):
    page.goto("/demo/")

    count = page.get_by_role("article").count()    # reads once, right now
    assert count == 8                               # plain assert: no retry`,
        note: 'This test is supposed to fail: the cards arrive about half a second after the page loads, so the one-shot count is 0. Compare with <code>await expect(locator).toHaveCount(8)</code>, which waits.' },
      { type: 'table', head: ['Pattern', 'Retries?', 'Verdict'],
        rows: [
          ['<code>await expect(loc).toHaveText(\'x\')</code>', yes(), 'Use this'],
          ['<code>expect(await loc.textContent()).toBe(\'x\')</code>', no(), 'Reads once. Flaky.'],
          ['<code>expect(await loc.isVisible()).toBe(true)</code>', no(), 'Reads once. Use <code>toBeVisible()</code>.'],
          ['<code>assert loc.is_visible()</code> (Python)', no(), 'Use <code>expect(loc).to_be_visible()</code>.'],
        ] },
      { type: 'h', text: 'Messages, timeouts and soft assertions' },
      { type: 'code', title: 'messages and timeouts',
        ts: `// A custom message appears in the failure output.
await expect(page.getByTestId('cart-count'), 'cart badge should show one item').toHaveText('1');

// A longer timeout for one slow assertion.
await expect(page.getByRole('status')).toHaveText('Done', { timeout: 15_000 });

// Everywhere: playwright.config.ts
//   export default defineConfig({ expect: { timeout: 10_000 } });`,
        py: `# A custom message appears in the failure output.
expect(page.get_by_test_id("cart-count"), "cart badge should show one item").to_have_text("1")

# A longer timeout for one slow assertion.
expect(page.get_by_role("status")).to_have_text("Done", timeout=15_000)

# Everywhere (for example in conftest.py):
#   expect.set_options(timeout=10_000)` },
      { type: 'p', html: 'A normal assertion stops the test at the first failure. A <b>soft</b> assertion records the failure, lets the test continue, and fails the test at the end. It suits checks that are independent of one another, like verifying several fields of a summary panel.' },
      { type: 'code', run: true, expectFail: true, title: 'soft assertions', file: { ts: 'soft.spec.ts', py: 'test_soft.py' },
        ts: `import { test, expect } from '@playwright/test';

test('soft assertions report every failure', async ({ page }) => {
  await page.goto('/demo/');

  await expect.soft(page.getByRole('heading', { level: 1 }), 'heading').toHaveText('Coming soon', { timeout: 1000 });
  await expect.soft(page, 'title').toHaveTitle('Box Office', { timeout: 1000 });

  // The test keeps going, so this still runs and passes.
  await expect(page.getByRole('article')).toHaveCount(8);
});`,
        py: `from playwright.sync_api import Page, expect


def test_soft_assertions_report_every_failure(page: Page):
    page.goto("/demo/")

    expect.soft(page.get_by_role("heading", level=1), "heading").to_have_text("Coming soon", timeout=1000)
    expect.soft(page, "title").to_have_title("Box Office", timeout=1000)

    # The test keeps going, so this still runs and passes.
    expect(page.get_by_role("article")).to_have_count(8)`,
        note: { ts: 'This test is supposed to fail, and it reports <i>both</i> wrong assertions in one run instead of stopping at the first.', py: 'This test is supposed to fail, and it reports <i>both</i> wrong assertions. In Python, <code>expect.soft</code> only works inside pytest tests with a recent pytest-playwright (0.7.3 or newer), because the plugin collects the failures at the end of each test.' } },
      { type: 'h', text: 'Polling and retrying blocks' },
      { type: 'p', html: 'Sometimes the thing you are waiting for is not on the page, for example a background job or an API that recovers. <code>expect.poll</code> turns any async value into a retrying assertion. <code>toPass</code> retries a whole block of code. The practice site\'s <code>/api/flaky</code> endpoint answers 503 twice, then 200.' },
      { type: 'code', run: true, title: 'poll and toPass', file: { ts: 'poll.spec.ts', py: 'poll.py' },
        ts: `import { test, expect } from '@playwright/test';

test('expect.poll retries a value', async ({ request }) => {
  await request.get('/api/flaky/reset');

  await expect.poll(async () => {
    const response = await request.get('/api/flaky');
    return response.status();
  }, { message: 'flaky API never recovered', timeout: 10_000 }).toBe(200);
});

test('toPass retries a whole block', async ({ request }) => {
  await request.get('/api/flaky/reset');

  await expect(async () => {
    const response = await request.get('/api/flaky');
    expect(response.status()).toBe(200);
  }).toPass({ timeout: 10_000 });
});`,
        py: `import time
from playwright.sync_api import sync_playwright

# Python has no expect.poll or toPass. The equivalent is a small loop.
with sync_playwright() as p:
    api = p.request.new_context(base_url="http://localhost:4173")
    api.get("/api/flaky/reset")

    deadline = time.time() + 10
    while True:
        status = api.get("/api/flaky").status
        print("status", status)
        if status == 200 or time.time() > deadline:
            break
        time.sleep(0.25)

    assert status == 200, "flaky API never recovered"`,
        note: { ts: 'These two tests use the <code>request</code> fixture, an HTTP client that shares your config\'s <code>baseURL</code>. The API testing lesson covers it properly.', py: 'This is a plain script using Playwright\'s API client. Libraries such as <code>tenacity</code> wrap the same loop more neatly in real suites.' } },
      { type: 'h', text: 'Assertions outside a test runner' },
      { type: 'p', html: 'Python\'s <code>expect</code> works in plain scripts too, because it is part of the library. This one passes its first check and then fails on purpose, so you can read what a failure looks like, including the custom message.' },
      { type: 'code', run: true, expectFail: true, title: 'expect in a script', file: { py: 'expect_script.py' },
        py: `from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")

    expect(page.get_by_role("article")).to_have_count(8)
    print("8 shows, no sleep needed")

    expect(page.get_by_role("heading", level=1), "wrong heading").to_have_text("Coming soon", timeout=1000)
    browser.close()`,
        missing: { ts: 'In TypeScript, assertions live in @playwright/test and are used inside tests. A plain library script has no expect.' } },
      { type: 'h', text: 'Your turn' },
      { type: 'exercise', run: true, title: 'write the assertions', file: { ts: 'genre.spec.ts', py: 'test_genre.py' },
        prompt: 'Complete the test. After choosing <b>Opera</b>, assert that exactly two cards are shown and that each one carries the <code>Opera</code> badge. Then break an assertion on purpose and read the failure message.',
        hint: 'Count the articles with <code>toHaveCount(2)</code> (Python <code>to_have_count(2)</code>). For the badges, locate <code>.badge</code> inside the articles and assert <code>toHaveText([\'Opera\', \'Opera\'])</code>.',
        ts: `import { test, expect } from '@playwright/test';

test('opera filter', async ({ page }) => {
  await page.goto('/demo/');
  await page.getByLabel('Genre').selectOption('Opera');

  // TODO: assert there are exactly two cards
  // TODO: assert both cards carry the "Opera" badge
});`,
        py: `from playwright.sync_api import Page, expect


def test_opera_filter(page: Page):
    page.goto("/demo/")
    page.get_by_label("Genre").select_option("Opera")

    # TODO: assert there are exactly two cards
    # TODO: assert both cards carry the "Opera" badge`,
      },
      { type: 'quiz', q: 'Which assertion will not retry, and so can fail on a page that is merely slow?', options: ['<code>await expect(loc).toBeVisible()</code>', '<code>await expect(loc).toHaveCount(3)</code>', '<code>expect(await loc.isVisible()).toBe(true)</code>', '<code>await expect(page).toHaveURL(/done/)</code>'], answer: 2, why: '<code>isVisible()</code> returns right now, and <code>toBe(true)</code> is a generic matcher that checks that single value. The other three are web-first assertions, which poll until they pass or time out.' },
    ],
  });
})();
