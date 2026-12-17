// Level 4 — Real-world pages. Snippets use String.raw so backslashes stay literal.
(() => {
  const SC = window.Stagecraft; const D = window.D;
  const R = String.raw;
  const yes = (t = 'Yes') => `<span class="yes">${t}</span>`;
  const no = (t = 'No') => `<span class="no">${t}</span>`;

  /* ------------------------------------------------------------------ frames-dialogs-popups */
  SC.lesson({
    id: 'frames-dialogs-popups', level: 'world', order: 1, minutes: 14,
    title: 'Frames, dialogs and popups',
    summary: 'Real pages nest documents, interrupt you with dialogs and open new windows. Learn the handful of patterns that handle all of it, and why the order of "wait" and "click" matters.',
    goals: ['Reach into iframes and shadow DOM', 'Handle alert, confirm and prompt dialogs', 'Catch popups and new tabs without races'],
    blocks: [
      { type: 'p', html: `Everything you have done so far assumed one page, one document, and nothing that interrupts. Real apps embed payment forms in iframes, build widgets with shadow DOM, ask <code>confirm()</code> questions, and open windows. Each of these has a small, specific pattern. Learn the patterns once and they stop being scary.` },
      { type: 'p', html: `Everything on this page runs against the <a href="/demo/widgets.html" target="_blank" rel="noopener">widget gallery</a> of the practice site. Open it in another tab to see what each script is poking at.` },

      { type: 'h', text: 'Iframes and shadow DOM' },
      { type: 'p', html: `An iframe is a separate document living inside your page. <code>page.locator()</code> cannot see inside it, because the elements belong to a different frame. Scope into the frame first with <code>frameLocator()</code>, then use the same locators you already know. Shadow DOM is different: <b>open</b> shadow roots are pierced automatically by CSS and role/text locators, so you usually do nothing special.` },
      { type: 'diagram', caption: 'The widget page contains two things a plain locator cannot reach on its own. The frame needs <code>frameLocator()</code>. The open shadow root needs nothing.',
        html: D.tree({ t: 'Page', s: 'widgets.html', tone: 'lime', children: [
          { t: 'Main frame', s: 'page.locator() works here', tone: 'pine', children: [
            { t: '&lt;ticket-badge&gt;', s: 'open shadow root: pierced automatically', tone: 'info', children: [{ t: 'Reveal promo code', s: 'getByRole just works' }] },
          ] },
          { t: 'iframe "Seat map"', s: 'a separate document: use frameLocator()', tone: 'pine', children: [{ t: 'A1 … A4 buttons', s: 'only visible through the frame' }] },
        ] }) },
      { type: 'code', run: true, title: 'frames-shadow', file: { ts: 'frames.mts', py: 'frames.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Iframe: scope into the frame, then use ordinary locators.
const seatMap = page.frameLocator('iframe[title="Seat map"]');
await seatMap.getByRole('button', { name: 'A2' }).click();
console.log(await seatMap.getByRole('status').textContent());

// Open shadow DOM: no special syntax needed.
await page.getByRole('button', { name: 'Reveal promo code' }).click();
console.log('Promo code:', await page.getByText('STAGE-2027').textContent());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # Iframe: scope into the frame, then use ordinary locators.
    seat_map = page.frame_locator('iframe[title="Seat map"]')
    seat_map.get_by_role("button", name="A2").click()
    print(seat_map.get_by_role("status").text_content())

    # Open shadow DOM: no special syntax needed.
    page.get_by_role("button", name="Reveal promo code").click()
    print("Promo code:", page.get_by_text("STAGE-2027").text_content())

    browser.close()`,
        note: 'A frame locator is lazy and auto-waiting like any locator, so it works even if the iframe is still loading when the line runs.' },
      { type: 'callout', tone: 'tip', title: 'Frame vs frameLocator', html: `<code>page.frame({ url: '**/frame.html' })</code> (Python: <code>page.frame(url="**/frame.html")</code>) returns a <code>Frame</code> object right now, or <code>null</code> if the frame has not loaded yet. <code>frameLocator()</code> never has that problem. Prefer it, and keep <code>page.frame()</code> for the rare case you need frame-level APIs.` },
      { type: 'callout', tone: 'warn', title: 'Closed shadow roots', html: `Locators pierce <b>open</b> shadow roots only, and XPath never pierces. A <code>mode: 'closed'</code> root is invisible to the page's own scripts too, so ask the developers for a test id on the host element instead of fighting it.` },

      { type: 'h', text: 'Dialogs: alert, confirm, prompt' },
      { type: 'p', html: `A JavaScript dialog freezes the page until someone answers it. If you register no listener, Playwright <b>dismisses</b> it for you so tests do not hang. For an <code>alert</code> that is harmless. For a <code>confirm</code> it means the page sees "Cancel", which may not be the path you meant to test. If you do register a listener, you own the dialog and <b>must</b> accept or dismiss it, otherwise the click that opened it never finishes.` },
      { type: 'code', run: true, title: 'dialogs', file: { ts: 'dialogs.mts', py: 'dialogs.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');
const result = page.locator('#dialog-result');

// 1. No listener: Playwright dismisses the confirm, so the page sees "Cancel".
await page.getByRole('button', { name: 'Show confirm' }).click();
console.log('no listener →', await result.textContent());

// 2. A listener takes over. once() handles exactly one dialog.
page.once('dialog', async (dialog) => {
  console.log('dialog says →', dialog.type(), '/', dialog.message());
  await dialog.accept();
});
await page.getByRole('button', { name: 'Show confirm' }).click();
console.log('accepted    →', await result.textContent());

// 3. A prompt takes its answer as an argument to accept().
page.once('dialog', (dialog) => dialog.accept('Ada'));
await page.getByRole('button', { name: 'Show prompt' }).click();
console.log('prompt      →', await result.textContent());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")
    result = page.locator("#dialog-result")

    # 1. No listener: Playwright dismisses the confirm, so the page sees "Cancel".
    page.get_by_role("button", name="Show confirm").click()
    print("no listener →", result.text_content())

    # 2. A listener takes over. once() handles exactly one dialog.
    def accept(dialog):
        print("dialog says →", dialog.type, "/", dialog.message)
        dialog.accept()

    page.once("dialog", accept)
    page.get_by_role("button", name="Show confirm").click()
    print("accepted    →", result.text_content())

    # 3. A prompt takes its answer as an argument to accept().
    page.once("dialog", lambda dialog: dialog.accept("Ada"))
    page.get_by_role("button", name="Show prompt").click()
    print("prompt      →", result.text_content())

    browser.close()`,
        note: { ts: 'We use <code>#dialog-result</code> because this page has several <code>status</code> regions, so <code>getByRole("status")</code> would match more than one element.', py: 'In Python, <code>dialog.type</code> and <code>dialog.message</code> are properties, not methods. In TypeScript they are <code>type()</code> and <code>message()</code>.' } },
      { type: 'callout', tone: 'danger', title: 'Listen before you click', html: `A dialog cannot be handled after the fact. Register the listener first, then perform the action that opens the dialog. The same rule drives the next section.` },

      { type: 'h', text: 'Popups and new tabs' },
      { type: 'p', html: `When a click opens a window (<code>window.open</code>, or a link with <code>target="_blank"</code>) the new page appears as an <b>event</b>. Events do not wait for you. If the popup opens before you start listening, you wait forever. So you always start waiting first and click second, then await the thing you were waiting for.` },
      { type: 'diagram', caption: 'The popup event fires while click() is still running. Creating the promise first means the event cannot slip past.',
        html: D.cols([
          { t: 'Racy', tone: 'lime', items: ['<code>click()</code> opens the popup', 'the <code>popup</code> event fires and nobody is listening', '<code>waitForEvent("popup")</code> starts too late', '<b>test hangs until timeout</b>'] },
          { t: 'Safe', tone: 'pine', items: ['<code>const popupPromise = page.waitForEvent("popup")</code>', '<code>click()</code> opens the popup', 'the promise resolves with the new page', '<code>await popupPromise</code> returns it'] },
        ]) },
      { type: 'code', run: true, title: 'popups', file: { ts: 'popups.mts', py: 'popups.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Start waiting BEFORE the click that opens the window.
const popupPromise = page.waitForEvent('popup');
await page.getByRole('button', { name: 'Open seat map popup' }).click();
const popup = await popupPromise;

await popup.waitForLoadState();
console.log('Popup title:', await popup.title());
await popup.getByRole('button', { name: 'A3' }).click();
console.log(await popup.getByRole('status').textContent());
await popup.close();

// A target="_blank" link works the same way. context.waitForEvent('page')
// catches every new page in the context, however it was opened.
const tabPromise = page.context().waitForEvent('page');
await page.getByRole('link', { name: 'Open seat map in a new tab' }).click();
const tab = await tabPromise;
await tab.waitForLoadState();
console.log('New tab URL:', tab.url());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # expect_popup() starts listening on entering the "with" block.
    with page.expect_popup() as popup_info:
        page.get_by_role("button", name="Open seat map popup").click()
    popup = popup_info.value

    popup.wait_for_load_state()
    print("Popup title:", popup.title())
    popup.get_by_role("button", name="A3").click()
    print(popup.get_by_role("status").text_content())
    popup.close()

    # A target="_blank" link works the same way. expect_page() on the context
    # catches every new page, however it was opened.
    with page.context.expect_page() as tab_info:
        page.get_by_role("link", name="Open seat map in a new tab").click()
    tab = tab_info.value
    tab.wait_for_load_state()
    print("New tab URL:", tab.url)

    browser.close()`,
        note: { ts: 'The popup is a normal <code>Page</code>: everything you know about locators and actions applies to it.', py: '<code>page.expect_popup()</code> and <code>context.expect_page()</code> are context managers. The <code>with</code> block opens the listener, and <code>.value</code> gives you the page afterwards.' } },
      { type: 'callout', tone: 'py', title: 'The same idea everywhere', html: `Python spells the pattern as <code>with page.expect_X() as info: ...</code> for popups, downloads, file choosers, responses and requests. You will see it again in the next lessons. In TypeScript it is always <i>promise first, action second, await third</i>.` },

      { type: 'h', text: 'Hover menus, drag and drop, keyboard' },
      { type: 'p', html: `A menu that opens on hover needs a real hover. <code>hover()</code> moves the mouse and holds it there, and the next click on a menu item keeps the pointer inside the menu. For drag and drop, <code>dragTo()</code> covers the common case. When a widget needs finer control, build the gesture from <code>mouse.down()</code>, <code>mouse.move()</code> and <code>mouse.up()</code>.` },
      { type: 'code', run: true, title: 'hover-drag-keys', file: { ts: 'interactions.mts', py: 'interactions.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Hover menu: the list only exists visually while the pointer is over it.
await page.getByRole('button', { name: 'Help' }).hover();
await page.getByRole('menuitem', { name: 'Refund policy' }).click();
console.log('URL after menu click:', page.url());

// Drag and drop: one call...
await page.locator('#chip').dragTo(page.locator('#zone'));
console.log('Drop zone says:', await page.locator('#zone').textContent());

// ...or build the gesture by hand when a widget needs it.
await page.reload();
await page.locator('#chip').hover();
await page.mouse.down();
await page.locator('#zone').hover();
await page.mouse.up();
console.log('By hand:', await page.locator('#drop-result').textContent());

// Keyboard: press() sends real key events. fill() does not.
const keys = page.getByLabel('Press keys here');
const last = page.locator('#last-key');
await keys.fill('abc');
console.log('after fill()           →', await last.textContent());
await keys.press('ArrowDown');
console.log('after press(ArrowDown) →', await last.textContent());
await keys.pressSequentially('hi');
console.log('after pressSequentially →', await last.textContent());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # Hover menu: the list only exists visually while the pointer is over it.
    page.get_by_role("button", name="Help").hover()
    page.get_by_role("menuitem", name="Refund policy").click()
    print("URL after menu click:", page.url)

    # Drag and drop: one call...
    page.locator("#chip").drag_to(page.locator("#zone"))
    print("Drop zone says:", page.locator("#zone").text_content())

    # ...or build the gesture by hand when a widget needs it.
    page.reload()
    page.locator("#chip").hover()
    page.mouse.down()
    page.locator("#zone").hover()
    page.mouse.up()
    print("By hand:", page.locator("#drop-result").text_content())

    # Keyboard: press() sends real key events. fill() does not.
    keys = page.get_by_label("Press keys here")
    last = page.locator("#last-key")
    keys.fill("abc")
    print("after fill()            →", last.text_content())
    keys.press("ArrowDown")
    print("after press(ArrowDown)  →", last.text_content())
    keys.press_sequentially("hi")
    print("after press_sequentially →", last.text_content())

    browser.close()`,
        note: 'Key names follow the DOM: <code>Enter</code>, <code>ArrowDown</code>, <code>Escape</code>, and combinations such as <code>Control+A</code> or <code>Shift+Tab</code>. Use <code>fill()</code> for speed and <code>press()</code> when the app listens to key events.' },
      { type: 'table', head: ['You want to…', 'Use', 'Watch out for'],
        rows: [
          ['Reach into an iframe', '<code>frameLocator(selector)</code>', 'The selector targets the <code>&lt;iframe&gt;</code> element, not its contents.'],
          ['Answer a dialog', '<code>page.once("dialog", …)</code>', 'Register before the click. Never leave it unanswered.'],
          ['Catch a window', '<code>waitForEvent("popup")</code> or <code>context.waitForEvent("page")</code>', 'Create the promise before the click.'],
          ['Open a hover menu', '<code>hover()</code> then click the item', 'Do not click a hidden item directly: it waits for visibility.'],
          ['Type like a user', '<code>press()</code>, <code>pressSequentially()</code>', '<code>fill()</code> fires no key events.'],
        ] },
      { type: 'exercise', title: 'new-tab',
        prompt: `Open the widget gallery, click <b>Open seat map in a new tab</b>, choose seat <b>A1</b> in the new tab, and print the text of its status line. Use <code>context.waitForEvent('page')</code> (Python: <code>page.context.expect_page()</code>).`,
        hint: `Create the promise first: <code>const tabPromise = page.context().waitForEvent('page')</code>, then click the link, then <code>await tabPromise</code>. The status line is the element with role <code>status</code> inside the new tab.`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// TODO: open the new-tab link, pick seat A1 in the new tab,
// then print the status text, which should read "Selected: A1".
console.log('TODO: not done yet');

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # TODO: open the new-tab link, pick seat A1 in the new tab,
    # then print the status text, which should read "Selected: A1".
    print("TODO: not done yet")

    browser.close()` },
      { type: 'quiz', q: 'A test clicks a button that opens a popup, then calls <code>page.waitForEvent("popup")</code> on the next line. Sometimes it passes and sometimes it times out. Why?', options: ['Popups are flaky in Chromium', 'The event can fire before the listener exists, so it is missed', 'waitForEvent only works for dialogs', 'The popup needs a longer timeout'], answer: 1, why: `Events are not replayed. If the page opens the popup before the listener is registered, the event is gone. Create the promise (or enter <code>expect_popup()</code>) before the click.` },
    ],
  });

  /* ------------------------------------------------------------------ files */
  SC.lesson({
    id: 'files', level: 'world', order: 2, minutes: 11,
    title: 'Uploads, downloads and artifacts',
    summary: 'Send files into a page, catch files it sends back, and produce your own evidence: screenshots, PDFs and video.',
    goals: ['Upload from disk or from memory', 'Capture and read a download', 'Record screenshots, PDF and video'],
    blocks: [
      { type: 'p', html: `Files cross the browser boundary in both directions. Uploads feel like typing into a field, downloads behave like popups (an <b>event</b> you must wait for), and artifacts are the files Playwright itself produces for you. This lesson uses the upload and download controls on the <a href="/demo/widgets.html" target="_blank" rel="noopener">widget gallery</a>.` },

      { type: 'h', text: 'Uploading files' },
      { type: 'p', html: `You never drive the operating system's file picker. <code>setInputFiles()</code> sets the files directly on an <code>&lt;input type="file"&gt;</code>, which fires the same <code>change</code> event. Pass a path, a list of paths, or an in-memory object with a name, a MIME type and a buffer. An empty list clears the field.` },
      { type: 'code', run: true, title: 'upload', file: { ts: 'upload.mts', py: 'upload.py' },
        ts: R`import { chromium } from 'playwright';
import fs from 'node:fs';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

const upload = page.getByLabel('Upload poster');
const result = page.locator('#upload-result');

// 1. From memory: no file needed on disk.
await upload.setInputFiles({ name: 'poster.txt', mimeType: 'text/plain', buffer: Buffer.from('hello stage') });
await result.filter({ hasText: 'poster.txt' }).waitFor();
console.log(await result.textContent());

// 2. From disk.
fs.writeFileSync('notes.txt', 'a longer file from disk\n');
await upload.setInputFiles('notes.txt');
await result.filter({ hasText: 'notes.txt' }).waitFor();
console.log(await result.textContent());

// 3. Clear the field.
await upload.setInputFiles([]);
console.log('files left:', await upload.evaluate((el) => el.files.length));

await browser.close();`,
        py: R`from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    upload = page.get_by_label("Upload poster")
    result = page.locator("#upload-result")

    # 1. From memory: no file needed on disk.
    upload.set_input_files({"name": "poster.txt", "mimeType": "text/plain", "buffer": b"hello stage"})
    result.filter(has_text="poster.txt").wait_for()
    print(result.text_content())

    # 2. From disk.
    Path("notes.txt").write_text("a longer file from disk\n")
    upload.set_input_files("notes.txt")
    result.filter(has_text="notes.txt").wait_for()
    print(result.text_content())

    # 3. Clear the field.
    upload.set_input_files([])
    print("files left:", upload.evaluate("el => el.files.length"))

    browser.close()`,
        note: 'The page uploads in the background, so we wait for the result text to change before reading it. Reading it straight away would race the network request.' },
      { type: 'p', html: `Some sites hide the input and open the picker from a styled button. When there is no input to target, listen for the <b>file chooser</b> event instead. It follows the same promise-first rule as popups.` },
      { type: 'code', run: true, title: 'file-chooser', file: { ts: 'chooser.mts', py: 'chooser.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

const chooserPromise = page.waitForEvent('filechooser');
await page.getByLabel('Upload poster').click();      // opens the native picker
const chooser = await chooserPromise;

console.log('multiple files allowed:', chooser.isMultiple());
await chooser.setFiles({ name: 'banner.txt', mimeType: 'text/plain', buffer: Buffer.from('banner!') });

await page.locator('#upload-result').filter({ hasText: 'banner.txt' }).waitFor();
console.log(await page.locator('#upload-result').textContent());
await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    with page.expect_file_chooser() as chooser_info:
        page.get_by_label("Upload poster").click()   # opens the native picker
    chooser = chooser_info.value

    print("multiple files allowed:", chooser.is_multiple())
    chooser.set_files({"name": "banner.txt", "mimeType": "text/plain", "buffer": b"banner!"})

    result = page.locator("#upload-result")
    result.filter(has_text="banner.txt").wait_for()
    print(result.text_content())
    browser.close()` },

      { type: 'h', text: 'Downloading files' },
      { type: 'p', html: `A download starts when something is clicked and finishes some time later. Playwright models it as a <code>download</code> event on the page. The browser saves the file to a temporary location and gives you a <code>Download</code> object. Copy it somewhere permanent with <code>saveAs()</code>, or read it straight from <code>path()</code>.` },
      { type: 'diagram', caption: 'The temporary file is deleted when the browser context closes, so copy anything you want to keep with <code>saveAs()</code>.',
        html: D.timeline([
          { t: 'Start listening', s: 'create the download promise (or enter expect_download) first' },
          { t: 'Click the link', s: 'the browser starts the transfer' },
          { t: 'The download event fires', s: 'you receive a Download object with suggestedFilename()', tone: 'lime' },
          { t: 'Temporary file', s: 'download.path() resolves once the transfer has finished' },
          { t: 'saveAs(destination)', s: 'a copy that survives after the context closes', tone: 'pass' },
        ]) },
      { type: 'code', run: true, title: 'download', file: { ts: 'download.mts', py: 'download.py' },
        ts: R`import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

// Listener first, click second.
const downloadPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Download programme' }).click();
const download = await downloadPromise;

console.log('Suggested name:', download.suggestedFilename());
await download.saveAs('program.txt');
const text = await fs.readFile('program.txt', 'utf8');
console.log('First line:', text.split('\n')[0]);

// A different link: the CSV export is served with Content-Disposition: attachment.
const csvPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Export shows (CSV)' }).click();
const csv = await csvPromise;
const rows = (await fs.readFile(await csv.path(), 'utf8')).trim().split('\n');
console.log(csv.suggestedFilename(), '→', rows.length - 1, 'data rows; header:', rows[0]);
console.log('Failure reason:', await csv.failure());   // null means it finished

await browser.close();`,
        py: R`from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    # Listener first, click second.
    with page.expect_download() as download_info:
        page.get_by_role("link", name="Download programme").click()
    download = download_info.value

    print("Suggested name:", download.suggested_filename)
    download.save_as("program.txt")
    text = Path("program.txt").read_text(encoding="utf-8")
    print("First line:", text.splitlines()[0])

    # A different link: the CSV export is served with Content-Disposition: attachment.
    with page.expect_download() as csv_info:
        page.get_by_role("link", name="Export shows (CSV)").click()
    csv = csv_info.value
    rows = Path(csv.path()).read_text(encoding="utf-8").strip().splitlines()
    print(csv.suggested_filename, "→", len(rows) - 1, "data rows; header:", rows[0])
    print("Failure reason:", csv.failure())   # None means it finished

    browser.close()`,
        note: { ts: '<code>path()</code> waits until the download has finished, so you can read the file right after awaiting it.', py: 'In Python, <code>suggested_filename</code> is a property while <code>path()</code>, <code>save_as()</code> and <code>failure()</code> are methods.' } },
      { type: 'callout', tone: 'warn', title: 'Link or navigation?', html: `Not every "download" is a download. If the server answers with <code>Content-Type: application/pdf</code> and no attachment header, the browser <i>shows</i> the PDF and no <code>download</code> event fires. Check the response headers, or assert on the new page, instead of waiting for an event that will not come.` },

      { type: 'h', text: 'Artifacts Playwright makes for you' },
      { type: 'p', html: `Your own scripts can also write files: screenshots of the page or a single element, a PDF, and a video of the whole session. Video is configured on the <b>context</b> and is only finalized when the context closes, which is why the script below closes it before reading the video path. The Stage panel picks up the <code>.webm</code> for you.` },
      { type: 'code', run: true, title: 'artifacts', file: { ts: 'artifacts.mts', py: 'artifacts.py' },
        ts: R`import { chromium } from 'playwright';
import fs from 'node:fs';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 900, height: 600 },
  recordVideo: { dir: 'videos/', size: { width: 900, height: 600 } },
});
const page = await context.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

await page.screenshot({ path: 'page.png', fullPage: true });                     // whole page
await page.getByRole('article').first().screenshot({ path: 'first-card.png' });  // one element

try {
  await page.pdf({ path: 'shows.pdf', format: 'A4' });       // Chromium, headless only
  console.log('PDF bytes:', fs.statSync('shows.pdf').size > 1000 ? 'written' : 'tiny');
} catch (e) {
  console.log('PDF skipped:', e.message.split('\n')[0]);
}

const video = page.video();
await context.close();                                        // flushes the video to disk
console.log('Video file:', (await video.path()).split(/[\\/]/).pop());
await browser.close();`,
        py: R`from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(
        viewport={"width": 900, "height": 600},
        record_video_dir="videos/",
        record_video_size={"width": 900, "height": 600},
    )
    page = context.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    page.screenshot(path="page.png", full_page=True)                     # whole page
    page.get_by_role("article").first.screenshot(path="first-card.png")  # one element

    try:
        page.pdf(path="shows.pdf", format="A4")        # Chromium, headless only
        print("PDF bytes:", "written" if Path("shows.pdf").stat().st_size > 1000 else "tiny")
    except Exception as e:
        print("PDF skipped:", str(e).splitlines()[0])

    video = page.video
    context.close()                                    # flushes the video to disk
    print("Video file:", Path(video.path()).name)
    browser.close()`,
        note: 'If you tick <b>Watch it live</b>, the PDF line prints "skipped": <code>page.pdf()</code> needs headless Chromium.' },
      { type: 'h', text: 'Where files end up' },
      { type: 'table', head: ['Artifact', 'Library script', 'TypeScript test runner', 'pytest-playwright'],
        rows: [
          ['Screenshot', '<code>page.screenshot({ path })</code>', '<code>use: { screenshot: "only-on-failure" }</code>', '<code>--screenshot only-on-failure</code>'],
          ['Video', '<code>recordVideo</code> on the context', '<code>use: { video: "retain-on-failure" }</code>', '<code>--video retain-on-failure</code>'],
          ['Trace', '<code>context.tracing.start()</code>', '<code>use: { trace: "on-first-retry" }</code>', '<code>--tracing retain-on-failure</code>'],
          ['Output folder', 'your own paths', '<code>outputDir</code> (default <code>test-results</code>)', '<code>--output</code> (default <code>test-results</code>)'],
          ['Custom evidence', 'write any file', '<code>testInfo.attach()</code> adds it to the report', 'write files and upload as CI artifacts'],
        ] },
      { type: 'exercise', title: 'download-csv',
        prompt: `Download the CSV export, then print the title of the <b>most expensive</b> show in it. The file has the header <code>id,title,genre,price,date</code>, so split each row carefully: titles are wrapped in double quotes.`,
        hint: `After <code>saveAs()</code> or <code>path()</code>, read the text, split into lines, skip the header, and pick the row with the highest <code>price</code>. The price is the 4th comma-separated field and the title is the second.`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/widgets.html');

const downloadPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Export shows (CSV)' }).click();
const download = await downloadPromise;
const text = await fs.readFile(await download.path(), 'utf8');

// TODO: print the title of the most expensive show.
console.log(text.split('\n').length - 1, 'lines downloaded');

await browser.close();`,
        py: R`from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/widgets.html")

    with page.expect_download() as info:
        page.get_by_role("link", name="Export shows (CSV)").click()
    text = Path(info.value.path()).read_text(encoding="utf-8")

    # TODO: print the title of the most expensive show.
    print(len(text.splitlines()) - 1, "lines downloaded")

    browser.close()` },
      { type: 'quiz', q: 'You record video with <code>recordVideo</code> and read <code>page.video().path()</code> while the context is still open. What do you get?', options: ['The finished file, ready to play', 'A path, but the file is not finalized until the context closes', 'An error, because video needs headed mode', 'Nothing: video only works in the test runner'], answer: 1, why: `The path is known immediately, but the recording is flushed when the context closes. Close the context first, then use or upload the file.` },
    ],
  });

  /* ------------------------------------------------------------------ auth-state */
  SC.lesson({
    id: 'auth-state', level: 'world', order: 3, minutes: 12,
    title: 'Logging in once with storage state',
    summary: 'Signing in through the UI in every test is slow and brittle. Sign in once, save the browser state to a file, and start every other test already logged in.',
    goals: ['Save and reuse cookies and local storage', 'Log in through the API instead of the UI', 'Use the setup-project pattern (TypeScript) or a session fixture (Python)'],
    blocks: [
      { type: 'p', html: `Most apps hide something behind a login. If every test fills in the login form, you pay for it hundreds of times: seconds of runtime, and one more flaky step in front of every scenario. The fix is simple. Log in <b>once</b>, save what the browser now knows (cookies and local storage) to a JSON file, and hand that file to every new context.` },
      { type: 'diagram', caption: 'This is the pattern the TypeScript runner calls a setup project. Only one test touches the login form. Everything after it starts authenticated.',
        html: D.timeline([
          { t: 'Setup project runs first', s: 'one test signs in through the real login form', tone: 'lime' },
          { t: 'storageState() writes auth.json', s: 'cookies and localStorage, saved to disk' },
          { t: 'The browser project depends on setup', s: 'the runner will not start it until setup has passed' },
          { t: 'Every test context loads auth.json', s: 'pages open already signed in, with no login steps', tone: 'pass' },
        ]) },

      { type: 'h', text: 'What storage state holds' },
      { type: 'p', html: `The practice site's <a href="/demo/login.html" target="_blank" rel="noopener">login page</a> posts to <code>/api/login</code>, which answers with an <b>HttpOnly</b> cookie named <code>session</code>, and the page also writes the user's name to local storage. Run the script to sign in, look inside the saved state, and prove a brand new context can reuse it.` },
      { type: 'code', run: true, title: 'storage-state', file: { ts: 'state.mts', py: 'state.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();

// 1. Sign in through the UI and save the state to a file.
const context = await browser.newContext();
const page = await context.newPage();
await page.goto('http://localhost:4173/demo/login.html');
await page.getByLabel('Email').fill('demo@playhouse.test');
await page.getByLabel('Password').fill('stage123');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.waitForURL('**/account.html');

const state = await context.storageState({ path: 'auth.json' });
for (const c of state.cookies) console.log('cookie', c.name, '| httpOnly:', c.httpOnly, '| domain:', c.domain);
for (const o of state.origins) console.log('localStorage on', o.origin, '→', o.localStorage.map((i) => i.name));

// 2. Two new contexts: one anonymous, one restored from the file.
async function greeting(ctx) {
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/demo/account.html');
  return p.getByRole('heading', { level: 1 }).textContent();
}
const guest = await browser.newContext();
const restored = await browser.newContext({ storageState: 'auth.json' });
console.log('guest    sees:', await greeting(guest));
console.log('restored sees:', await greeting(restored));

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. Sign in through the UI and save the state to a file.
    context = browser.new_context()
    page = context.new_page()
    page.goto("http://localhost:4173/demo/login.html")
    page.get_by_label("Email").fill("demo@playhouse.test")
    page.get_by_label("Password").fill("stage123")
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/account.html")

    state = context.storage_state(path="auth.json")
    for c in state["cookies"]:
        print("cookie", c["name"], "| httpOnly:", c["httpOnly"], "| domain:", c["domain"])
    for o in state["origins"]:
        print("localStorage on", o["origin"], "→", [i["name"] for i in o["localStorage"]])

    # 2. Two new contexts: one anonymous, one restored from the file.
    def greeting(ctx):
        pg = ctx.new_page()
        pg.goto("http://localhost:4173/demo/account.html")
        return pg.get_by_role("heading", level=1).text_content()

    guest = browser.new_context()
    restored = browser.new_context(storage_state="auth.json")
    print("guest    sees:", greeting(guest))
    print("restored sees:", greeting(restored))

    browser.close()`,
        note: 'The state file is plain JSON. <code>sessionStorage</code> is <b>not</b> included, and IndexedDB is only saved if you opt in with <code>indexedDB: true</code> (Python: <code>indexed_db=True</code>).' },
      { type: 'callout', tone: 'danger', title: 'Treat auth files like passwords', html: `A saved state contains live session cookies. Anyone holding the file can act as that user until the session expires. Keep it out of git (add <code>playwright/.auth/</code> to <code>.gitignore</code>), never print it in CI logs, and generate it fresh in each pipeline run.` },

      { type: 'h', text: 'Logging in without the UI' },
      { type: 'p', html: `If the app has a login endpoint, you can skip the form entirely. Every browser context owns an API client (<code>context.request</code>) that shares the context's cookie jar. A <code>Set-Cookie</code> on its response lands in the same place the browser reads from, so the next page you open is already signed in.` },
      { type: 'code', run: true, title: 'api-login', file: { ts: 'api-login.mts', py: 'api_login.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: 'http://localhost:4173' });

const login = await context.request.post('/api/login', {
  data: { email: 'demo@playhouse.test', password: 'stage123' },
});
console.log('login status:', login.status());

const page = await context.newPage();
await page.goto('/demo/account.html');
console.log(await page.getByRole('heading', { level: 1 }).textContent());

const bad = await context.request.post('/api/login', { data: { email: 'demo@playhouse.test', password: 'wrong' } });
console.log('wrong password →', bad.status(), await bad.json());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(base_url="http://localhost:4173")

    login = context.request.post(
        "/api/login", data={"email": "demo@playhouse.test", "password": "stage123"}
    )
    print("login status:", login.status)

    page = context.new_page()
    page.goto("/demo/account.html")
    print(page.get_by_role("heading", level=1).text_content())

    bad = context.request.post(
        "/api/login", data={"email": "demo@playhouse.test", "password": "wrong"}
    )
    print("wrong password →", bad.status, bad.json())

    browser.close()`,
        note: 'This is usually 10 to 100 times faster than filling the form. Keep <b>one</b> test that exercises the real login UI, and use the API route everywhere else.' },

      { type: 'h', text: 'The setup-project pattern' },
      { type: 'p', html: `In the TypeScript runner you do not wire this by hand. A <b>setup project</b> is a normal project whose only job is to log in and write the state file. Your real project lists it under <code>dependencies</code> and points <code>storageState</code> at the file. The runner guarantees the setup finishes first. Below is the complete, runnable version: the config and the setup test are extra files in this run.` },
      { type: 'code', run: true, title: 'setup-project', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        extra: {
          ts: {
            'playwright.config.ts': R`import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', screenshot: 'on', trace: 'on' },
  projects: [
    // 1. Runs first and writes the state file.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    // 2. Every test here starts with that state loaded.
    {
      name: 'chromium',
      testMatch: /.*\.spec\.ts/,
      use: { storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
});`,
            'auth.setup.ts': R`import { test as setup, expect } from '@playwright/test';

const authFile = 'playwright/.auth/user.json';

setup('sign in once', async ({ page }) => {
  await page.goto('/demo/login.html');
  await page.getByLabel('Email').fill('demo@playhouse.test');
  await page.getByLabel('Password').fill('stage123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible();

  await page.context().storageState({ path: authFile });
});`,
          },
          py: {
            'conftest.py': R`import pytest


@pytest.fixture(scope="session")
def auth_file(browser, base_url, tmp_path_factory):
    """Sign in once per test session and save the state."""
    path = tmp_path_factory.mktemp("auth") / "user.json"
    context = browser.new_context(base_url=base_url)
    page = context.new_page()
    page.goto("/demo/login.html")
    page.get_by_label("Email").fill("demo@playhouse.test")
    page.get_by_label("Password").fill("stage123")
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/account.html")
    context.storage_state(path=path)
    context.close()
    return path


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args, auth_file):
    """pytest-playwright builds every test context from these arguments."""
    return {**browser_context_args, "storage_state": str(auth_file)}`,
          },
        },
        ts: R`import { test, expect } from '@playwright/test';

test('account page greets the signed-in user', async ({ page }) => {
  await page.goto('/demo/account.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome back, Demo Patron');
  await expect(page.getByTestId('account-email')).toHaveText('demo@playhouse.test');
});

test('each test gets its own context but the same identity', async ({ page, context }) => {
  await page.goto('/demo/account.html');
  const cookies = await context.cookies();
  expect(cookies.map((c) => c.name)).toContain('session');
});`,
        py: R`from playwright.sync_api import Page, expect


def test_account_page_greets_the_signed_in_user(page: Page):
    page.goto("/demo/account.html")
    expect(page.get_by_role("heading", level=1)).to_have_text("Welcome back, Demo Patron")
    expect(page.get_by_test_id("account-email")).to_have_text("demo@playhouse.test")


def test_each_test_gets_its_own_context_but_the_same_identity(page: Page):
    page.goto("/demo/account.html")
    names = [c["name"] for c in page.context.cookies()]
    assert "session" in names`,
        note: { ts: 'Neither test touches the login form. The <b>setup</b> project ran first, wrote <code>playwright/.auth/user.json</code>, and the <b>chromium</b> project loaded it into each test\'s fresh context.', py: 'pytest has no "project" concept, so a session-scoped fixture plays the same role: it runs once, and overriding <code>browser_context_args</code> feeds the saved state into every test context. There is no built-in <code>--storage-state</code> flag.' } },

      { type: 'h', text: 'More than one role' },
      { type: 'p', html: `Admin and regular user, buyer and seller: give each role its own state file (<code>admin.json</code>, <code>user.json</code>) and pick one per test file with <code>test.use({ storageState })</code>. When a single scenario needs two people at once, such as a chat or an approval flow, open two contexts in the same test. They are fully isolated, which is exactly what two real browsers would be.` },
      { type: 'code', run: true, title: 'two-roles', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        ts: R`import { test, expect } from '@playwright/test';

test('a signed-in patron and a guest see different things at the same time', async ({ browser }) => {
  const options = { baseURL: 'http://localhost:4173' };
  const patron = await browser.newContext(options);
  const guest = await browser.newContext(options);

  await patron.request.post('/api/login', { data: { email: 'demo@playhouse.test', password: 'stage123' } });

  const patronPage = await patron.newPage();
  const guestPage = await guest.newPage();
  await patronPage.goto('/demo/account.html');
  await guestPage.goto('/demo/account.html');

  await expect(patronPage.getByRole('heading', { level: 1 })).toHaveText('Welcome back, Demo Patron');
  await expect(guestPage.getByRole('heading', { level: 1 })).toHaveText('Please sign in');

  await patron.close();
  await guest.close();
});`,
        py: R`from playwright.sync_api import Browser, expect


def test_a_signed_in_patron_and_a_guest_see_different_things(browser: Browser, base_url):
    patron = browser.new_context(base_url=base_url)
    guest = browser.new_context(base_url=base_url)

    patron.request.post("/api/login", data={"email": "demo@playhouse.test", "password": "stage123"})

    patron_page = patron.new_page()
    guest_page = guest.new_page()
    patron_page.goto("/demo/account.html")
    guest_page.goto("/demo/account.html")

    expect(patron_page.get_by_role("heading", level=1)).to_have_text("Welcome back, Demo Patron")
    expect(guest_page.get_by_role("heading", level=1)).to_have_text("Please sign in")

    patron.close()
    guest.close()`,
        note: 'Contexts you create yourself with <code>browser.newContext()</code> do not inherit the config\'s <code>baseURL</code>, so pass it explicitly.' },
      { type: 'exercise', title: 'logout',
        prompt: `Log in through the API in a new context, open the account page, click <b>Sign out</b>, and print the URL you land on. Then reload the account page and print its heading to confirm the session is gone.`,
        hint: `<code>context.request.post('/api/login', …)</code> signs in. The account page has a button named "Sign out" that posts to <code>/api/logout</code> and redirects to the login page. After that, <code>goto('/demo/account.html')</code> should show "Please sign in".`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: 'http://localhost:4173' });
await context.request.post('/api/login', { data: { email: 'demo@playhouse.test', password: 'stage123' } });

const page = await context.newPage();
await page.goto('/demo/account.html');
console.log(await page.getByRole('heading', { level: 1 }).textContent());

// TODO: sign out, print the URL you land on,
// then reload the account page and print its heading.

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(base_url="http://localhost:4173")
    context.request.post("/api/login", data={"email": "demo@playhouse.test", "password": "stage123"})

    page = context.new_page()
    page.goto("/demo/account.html")
    print(page.get_by_role("heading", level=1).text_content())

    # TODO: sign out, print the URL you land on,
    # then reload the account page and print its heading.

    browser.close()` },
      { type: 'quiz', q: 'A teammate commits <code>playwright/.auth/user.json</code> to the repository so that CI "just works". What is wrong with that?', options: ['Nothing, it is only test data', 'The file holds live session cookies that can impersonate the user', 'JSON files cannot be committed', 'It slows down the test run'], answer: 1, why: `A storage state file is a credential. Generate it in CI from secrets, keep the folder in <code>.gitignore</code>, and let the setup project recreate it on every run.` },
    ],
  });

  /* ------------------------------------------------------------------ network */
  SC.lesson({
    id: 'network', level: 'world', order: 4, minutes: 15,
    title: 'Network: watch, mock and break',
    summary: 'Playwright sits between your page and the network. Use that to wait for exactly the response you care about, replace the backend with fixtures, and inject failures on demand.',
    goals: ['Observe and wait for requests and responses', 'Mock, modify and abort requests with page.route', 'Record and replay traffic with a HAR file'],
    blocks: [
      { type: 'p', html: `A page's behavior depends on what its backend says, and your backend is the least controllable part of a test: slow, down, or full of someone else's data. Because Playwright sees every request before it leaves the browser, you can do three powerful things: <b>watch</b> traffic, <b>wait</b> for a specific response, and <b>take over</b> a request and answer it yourself. The examples use the shows page, which loads its list from <code>/api/shows</code>.` },
      { type: 'diagram', caption: 'A route handler is a checkpoint between the page and the network. It can answer, change, delay or refuse the request. Handlers registered last run first, and <code>fallback()</code> hands the request to the next one.',
        html: D.timeline([
          { t: 'The page calls fetch()', s: 'a request is created inside the browser' },
          { t: 'Route handlers see it first', s: 'page routes, then context routes; the newest handler runs first', tone: 'lime' },
          { t: 'Each handler chooses', s: 'fulfill (answer), continue (send on), abort (fail), or fallback (pass to the next handler)', tone: 'lime' },
          { t: 'The network is used only if someone continues or fetches', s: 'otherwise no packet ever leaves the machine' },
          { t: 'The page receives a response', s: 'real or fake, it cannot tell the difference', tone: 'pass' },
        ]) },

      { type: 'h', text: 'Watching and waiting' },
      { type: 'p', html: `<code>page.on('request')</code> and <code>page.on('response')</code> are a live feed of traffic, handy for learning what an app calls. When your test must wait for one particular response, use <code>waitForResponse</code> with a predicate, and apply the rule from the popup lesson: create the promise <b>before</b> the action that triggers the request.` },
      { type: 'code', run: true, title: 'observe', file: { ts: 'observe.mts', py: 'observe.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

const where = (url) => { const u = new URL(url); return u.pathname + u.search; };
page.on('request', (r) => { if (r.url().includes('/api/')) console.log('→', r.method(), where(r.url())); });
page.on('response', (r) => { if (r.url().includes('/api/')) console.log('←', r.status(), where(r.url())); });

await page.goto('http://localhost:4173/demo/');

// Wait for the response caused by THIS action. The predicate is specific on purpose:
// the initial page load is still fetching the unfiltered list.
const responsePromise = page.waitForResponse((r) => r.url().includes('genre=Opera') && r.ok());
await page.getByLabel('Genre').selectOption('Opera');
const response = await responsePromise;

const body = await response.json();
console.log('Opera shows:', body.total, body.shows.map((s) => s.title));
await browser.close();`,
        py: R`from urllib.parse import urlparse
from playwright.sync_api import sync_playwright


def where(url):
    u = urlparse(url)
    return u.path + ("?" + u.query if u.query else "")


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    page.on("request", lambda r: print("→", r.method, where(r.url)) if "/api/" in r.url else None)
    page.on("response", lambda r: print("←", r.status, where(r.url)) if "/api/" in r.url else None)

    page.goto("http://localhost:4173/demo/")

    # Wait for the response caused by THIS action. The predicate is specific on purpose:
    # the initial page load is still fetching the unfiltered list.
    with page.expect_response(lambda r: "genre=Opera" in r.url and r.ok) as info:
        page.get_by_label("Genre").select_option("Opera")

    body = info.value.json()
    print("Opera shows:", body["total"], [s["title"] for s in body["shows"]])
    browser.close()`,
        note: 'A vague predicate such as "URL contains /api/shows" would match the initial load, not your action, and you would assert against the wrong response. Make the predicate as specific as the thing you are waiting for.' },

      { type: 'h', text: 'Mocking with page.route' },
      { type: 'p', html: `<code>page.route(url, handler)</code> intercepts every matching request. The handler picks one of four moves: <code>fulfill</code> (answer yourself), <code>continue</code> (let it through, optionally edited), <code>abort</code> (fail it), or <code>fallback</code> (pass it to the next handler). Register routes <b>before</b> the navigation that triggers the requests.` },
      { type: 'callout', tone: 'warn', title: 'Globs match the whole URL', html: `<code>**/api/shows</code> does <b>not</b> match <code>/api/shows?genre=Opera</code>, because the query string is part of the URL. Use <code>**/api/shows*</code>, a regular expression, or a predicate function. This is the number one reason a mock "does nothing".` },
      { type: 'p', html: `Here are three tests that would be painful against a real backend: arbitrary data, a server error with recovery, and a slow response that exposes the loading state.` },
      { type: 'code', run: true, title: 'mocking', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        ts: R`import { test, expect } from '@playwright/test';

const fakeShow = { id: 99, title: 'Mocked Hamlet', genre: 'Drama', price: 10, date: '2027-01-01', venue: 'Test Hall', rating: 5, soldOut: false };

test('renders whatever the API returns', async ({ page }) => {
  await page.route('**/api/shows*', (route) => route.fulfill({ json: { total: 1, shows: [fakeShow] } }));
  await page.goto('/demo/');

  await expect(page.getByRole('heading', { name: 'Mocked Hamlet' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('shows an error, then recovers when Retry succeeds', async ({ page }) => {
  let failing = true;
  await page.route('**/api/shows*', (route) =>
    failing
      ? route.fulfill({ status: 500, json: { error: 'Box office is on fire' } })
      : route.continue(),                       // let the real server answer
  );
  await page.goto('/demo/');
  await expect(page.getByRole('alert')).toHaveText('Could not load shows: Box office is on fire');

  failing = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('article')).toHaveCount(8);
});

test('shows a loading skeleton while the request is slow', async ({ page }) => {
  await page.route('**/api/shows*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/demo/');

  await expect(page.locator('.skeleton').first()).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(8);
  await expect(page.locator('.skeleton')).toHaveCount(0);
});`,
        py: R`from playwright.sync_api import Page, expect

FAKE_SHOW = {"id": 99, "title": "Mocked Hamlet", "genre": "Drama", "price": 10, "date": "2027-01-01",
             "venue": "Test Hall", "rating": 5, "soldOut": False}


def test_renders_whatever_the_api_returns(page: Page):
    page.route("**/api/shows*", lambda route: route.fulfill(json={"total": 1, "shows": [FAKE_SHOW]}))
    page.goto("/demo/")

    expect(page.get_by_role("heading", name="Mocked Hamlet")).to_be_visible()
    expect(page.get_by_role("article")).to_have_count(1)


def test_shows_an_error_then_recovers_when_retry_succeeds(page: Page):
    failing = {"on": True}

    def handler(route):
        if failing["on"]:
            route.fulfill(status=500, json={"error": "Box office is on fire"})
        else:
            route.continue_()          # let the real server answer

    page.route("**/api/shows*", handler)
    page.goto("/demo/")
    expect(page.get_by_role("alert")).to_have_text("Could not load shows: Box office is on fire")

    failing["on"] = False
    page.get_by_role("button", name="Retry").click()
    expect(page.get_by_role("article")).to_have_count(8)


def test_shows_a_loading_skeleton_while_the_request_is_slow(page: Page):
    def slow(route):
        page.wait_for_timeout(1500)     # not time.sleep(): that would freeze the whole browser connection
        route.continue_()

    page.route("**/api/shows*", slow)
    page.goto("/demo/")

    expect(page.locator(".skeleton").first).to_be_visible()
    expect(page.get_by_role("article")).to_have_count(8)
    expect(page.locator(".skeleton")).to_have_count(0)`,
        note: { ts: 'Because <code>failing</code> is read each time the handler runs, flipping it changes what the <i>next</i> request gets. No need to re-register the route.', py: 'Note <code>route.continue_()</code> with a trailing underscore, since <code>continue</code> is a Python keyword. Inside a sync handler, wait with <code>page.wait_for_timeout()</code> rather than <code>time.sleep()</code>.' } },
      { type: 'p', html: `Mocking is not only for fake data. The same hook lets you test <b>real flakiness</b>. This test asks the practice site's <code>/api/flaky</code> endpoint (which answers 503 twice, then 200) whether the page should be allowed to load, and passes 503s through to the UI. The Retry button must be clicked twice before the list appears.` },
      { type: 'code', run: true, title: 'flaky-retry', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        ts: R`import { test, expect } from '@playwright/test';

test('Retry keeps working until the backend recovers', async ({ page, request }) => {
  await request.post('/api/flaky/reset');            // start the 503, 503, 200 pattern at zero

  await page.route('**/api/shows*', async (route) => {
    const probe = await page.request.get('/api/flaky');
    if (!probe.ok()) {
      return route.fulfill({ status: probe.status(), json: await probe.json() });
    }
    return route.continue();
  });

  await page.goto('/demo/');
  await expect(page.getByRole('alert')).toContainText('Try again');          // 1st call: 503

  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('alert')).toContainText('Try again');          // 2nd call: 503

  await page.getByRole('button', { name: 'Retry' }).click();                 // 3rd call: 200
  await expect(page.getByRole('article')).toHaveCount(8);
});`,
        py: R`from playwright.sync_api import Page, expect


def test_retry_keeps_working_until_the_backend_recovers(page: Page):
    page.request.post("/api/flaky/reset")           # start the 503, 503, 200 pattern at zero

    def handler(route):
        probe = page.request.get("/api/flaky")
        if not probe.ok:
            route.fulfill(status=probe.status, json=probe.json())
        else:
            route.continue_()

    page.route("**/api/shows*", handler)

    page.goto("/demo/")
    expect(page.get_by_role("alert")).to_contain_text("Try again")           # 1st call: 503

    page.get_by_role("button", name="Retry").click()
    expect(page.get_by_role("alert")).to_contain_text("Try again")           # 2nd call: 503

    page.get_by_role("button", name="Retry").click()                         # 3rd call: 200
    expect(page.get_by_role("article")).to_have_count(8)`,
        note: 'The flaky counter is shared server state, so this practice endpoint is for demos. In your own suite, prefer a deterministic mock over a real flaky dependency.' },

      { type: 'h', text: 'Changing, blocking and ordering' },
      { type: 'p', html: `Two more moves cover most of the rest. <code>route.fetch()</code> performs the real request and hands you the response, so you can edit just the part you care about and <code>fulfill</code> with the result. And <code>abort()</code> refuses a request, which is how you test offline-ish behavior or strip out heavy resources.` },
      { type: 'code', run: true, title: 'modify-block', file: { ts: 'modify.mts', py: 'modify.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();

// A. Edit a real response: everything costs $1.
const page = await browser.newPage();
await page.route('**/api/shows*', async (route) => {
  const response = await route.fetch();            // the real request happens here
  const data = await response.json();
  data.shows = data.shows.map((s) => ({ ...s, price: 1 }));
  await route.fulfill({ response, json: data });   // reuse status and headers, swap the body
});
await page.goto('http://localhost:4173/demo/');
await page.locator('.price').first().waitFor();
console.log('Prices:', await page.locator('.price').allTextContents());

// B. Refuse a whole class of requests: the page loses its stylesheet.
const bare = await browser.newPage();
let blocked = 0;
await bare.route('**/*', (route) => {
  if (route.request().resourceType() === 'stylesheet') { blocked++; return route.abort(); }
  return route.continue();
});
await bare.goto('http://localhost:4173/demo/');
await bare.screenshot({ path: 'unstyled.png' });
console.log('Blocked stylesheets:', blocked);

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # A. Edit a real response: everything costs $1.
    page = browser.new_page()

    def cheap(route):
        response = route.fetch()                  # the real request happens here
        data = response.json()
        data["shows"] = [{**s, "price": 1} for s in data["shows"]]
        route.fulfill(response=response, json=data)   # reuse status and headers, swap the body

    page.route("**/api/shows*", cheap)
    page.goto("http://localhost:4173/demo/")
    page.locator(".price").first.wait_for()
    print("Prices:", page.locator(".price").all_text_contents())

    # B. Refuse a whole class of requests: the page loses its stylesheet.
    bare = browser.new_page()
    blocked = {"count": 0}

    def block_css(route):
        if route.request.resource_type == "stylesheet":
            blocked["count"] += 1
            route.abort()
        else:
            route.continue_()

    bare.route("**/*", block_css)
    bare.goto("http://localhost:4173/demo/")
    bare.screenshot(path="unstyled.png")
    print("Blocked stylesheets:", blocked["count"])

    browser.close()`,
        note: 'The screenshot shows the practice site with no CSS. The same trick (<code>resourceType() === "image"</code> or <code>"font"</code>) makes test runs faster by skipping assets you never assert on.' },
      { type: 'p', html: `When several handlers match, the <b>most recently registered</b> one runs first. A handler that does not want the request calls <code>route.fallback()</code> to pass it down the chain. (Calling <code>continue()</code> would skip every handler after it and go straight to the network.) Page routes also take priority over context routes.` },
      { type: 'code', run: true, title: 'order', file: { ts: 'order.mts', py: 'order.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

await context.route('**/api/shows*', (route) => { console.log('3. context route (registered first, lowest priority)'); route.continue(); });
await page.route('**/api/shows*', (route) => { console.log('2. page route A'); route.fallback(); });
await page.route('**/api/shows*', (route) => { console.log('1. page route B (registered last, runs first)'); route.fallback(); });

await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();
console.log('Page loaded through all three handlers');
await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context()
    page = context.new_page()

    context.route("**/api/shows*", lambda route: (print("3. context route (registered first, lowest priority)"), route.continue_()))
    page.route("**/api/shows*", lambda route: (print("2. page route A"), route.fallback()))
    page.route("**/api/shows*", lambda route: (print("1. page route B (registered last, runs first)"), route.fallback()))

    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()
    print("Page loaded through all three handlers")
    browser.close()` },
      { type: 'table', head: ['Method', 'What it does', 'Typical use'],
        rows: [
          ['<code>route.fulfill()</code>', 'Answers with your own status, headers and body (or JSON)', 'Fixtures, error states'],
          ['<code>route.continue()</code>', 'Sends the request on, optionally with edited headers, method or body', 'Add an auth header, delay a request'],
          ['<code>route.fetch()</code>', 'Performs the request and returns the real response without sending it to the page', 'Edit part of a real response'],
          ['<code>route.abort()</code>', 'Fails the request (<code>"failed"</code>, <code>"timedout"</code> …)', 'Offline behavior, block assets'],
          ['<code>route.fallback()</code>', 'Hands the request to the next matching handler', 'Layered handlers, conditional mocks'],
          ['<code>page.unroute()</code>', 'Removes a handler', 'Switch from mock to real in one test'],
        ] },

      { type: 'h', text: 'Record once, replay forever' },
      { type: 'p', html: `A HAR file is a recording of network traffic. <code>routeFromHAR</code> in <b>update</b> mode talks to the real server and saves what it hears. Without <code>update</code> it serves matching requests from the file and never touches the network. Requests that are not in the file fall through to the network by default; with <code>notFound: 'abort'</code> they fail, which makes gaps in your recording obvious. The HAR is written when the context closes.` },
      { type: 'code', run: true, title: 'har', file: { ts: 'har.mts', py: 'har.py' },
        ts: R`import { chromium } from 'playwright';
import fs from 'node:fs';

const browser = await chromium.launch();

// 1. Record: real responses, saved to a HAR file.
const recorder = await browser.newContext();
await recorder.routeFromHAR('shows.har', { url: '**/api/**', update: true });
const first = await recorder.newPage();
await first.goto('http://localhost:4173/demo/');
await first.getByRole('article').first().waitFor();
await recorder.close();                                       // the HAR is written here

const har = JSON.parse(fs.readFileSync('shows.har', 'utf8'));
console.log('Recorded:', har.log.entries.map((e) => e.request.method + ' ' + e.request.url.replace(/^https?:\/\/[^/]+/, '')));

// 2. Replay: recorded requests never reach the server; anything unrecorded fails loudly.
const replayer = await browser.newContext();
await replayer.routeFromHAR('shows.har', { url: '**/api/**', notFound: 'abort' });
const second = await replayer.newPage();
await second.goto('http://localhost:4173/demo/');
await second.getByRole('article').first().waitFor();
console.log('From the HAR:', await second.getByRole('article').count(), 'shows');

await second.getByLabel('Genre').selectOption('Opera');       // this URL was never recorded
console.log(await second.getByRole('alert').textContent());

await browser.close();`,
        py: R`import json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. Record: real responses, saved to a HAR file.
    recorder = browser.new_context()
    recorder.route_from_har("shows.har", url="**/api/**", update=True)
    first = recorder.new_page()
    first.goto("http://localhost:4173/demo/")
    first.get_by_role("article").first.wait_for()
    recorder.close()                                          # the HAR is written here

    with open("shows.har", encoding="utf-8") as f:
        har = json.load(f)
    print("Recorded:", [e["request"]["method"] + " " + e["request"]["url"].split("4173")[-1] for e in har["log"]["entries"]])

    # 2. Replay: recorded requests never reach the server; anything unrecorded fails loudly.
    replayer = browser.new_context()
    replayer.route_from_har("shows.har", url="**/api/**", not_found="abort")
    second = replayer.new_page()
    second.goto("http://localhost:4173/demo/")
    second.get_by_role("article").first.wait_for()
    print("From the HAR:", second.get_by_role("article").count(), "shows")

    second.get_by_label("Genre").select_option("Opera")       # this URL was never recorded
    print(second.get_by_role("alert").text_content())

    browser.close()`,
        note: 'HAR replay is great for stable demos and for freezing a third-party API, but a recording goes stale. Re-record on a schedule, and keep a few tests against the real backend.' },
      { type: 'exercise', title: 'inject-failure',
        prompt: `Make <code>/api/shows</code> fail by calling <code>route.abort()</code> (so the page sees a network error, not an HTTP 500), then print the text of the alert that the page shows.`,
        hint: `Register <code>page.route('**/api/shows*', (route) =&gt; route.abort())</code> before <code>goto</code>, then wait for <code>getByRole('alert')</code>. A network failure surfaces as the browser's own message ("Failed to fetch"), unlike a 500 whose body the page can read.`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

// TODO: make the shows request fail at the network level before loading the page.

await page.goto('http://localhost:4173/demo/');
await page.waitForTimeout(1000);
console.log('Alert text:', await page.getByRole('alert').count() ? await page.getByRole('alert').textContent() : '(no alert yet)');
await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    # TODO: make the shows request fail at the network level before loading the page.

    page.goto("http://localhost:4173/demo/")
    page.wait_for_timeout(1000)
    alert = page.get_by_role("alert")
    print("Alert text:", alert.text_content() if alert.count() else "(no alert yet)")
    browser.close()` },
      { type: 'quiz', q: 'You registered <code>page.route("**/api/shows", …)</code> but the mock never fires when the page requests <code>/api/shows?genre=Opera</code>. Why?', options: ['Routes only work for GET requests', 'The glob has to match the whole URL, including the query string', 'You must call route.continue() first', 'Mocks only work in headed mode'], answer: 1, why: `Globs are matched against the full URL. <code>**/api/shows</code> ends at "shows", so a URL that continues with <code>?genre=Opera</code> does not match. Use <code>**/api/shows*</code> or a regex.` },
    ],
  });

  /* ------------------------------------------------------------------ api-testing */
  SC.lesson({
    id: 'api-testing', level: 'world', order: 5, minutes: 11,
    title: 'API testing and hybrid tests',
    summary: 'Playwright can call your backend directly, without a browser. Use that for fast checks, for test data, and as a source of truth that a UI test compares against.',
    goals: ['Send GET and POST requests and assert on the result', 'Share cookies between API calls and the browser', 'Combine API and UI in one test'],
    blocks: [
      { type: 'p', html: `Not every check needs a browser. Validation rules, status codes and response shapes are properties of the API, and an API test that takes 30 ms beats a UI test that takes 3 s for the same coverage. Playwright ships an HTTP client with the same ergonomics as the browser objects: it has a base URL, a cookie jar, and assertions. The practice site's API (orders, login, shows) is the target here.` },
      { type: 'diagram', caption: 'Push each check down to the cheapest layer that can prove it. Keep a few UI tests for the journeys only a browser can verify.',
        html: D.layers([
          { label: 'Few · slow', items: [{ t: 'UI journeys', s: 'sign in, book tickets, see the confirmation', tone: 'lime' }] },
          { label: 'Some · fast', items: [{ t: 'API tests', s: 'status codes, validation, auth rules, response shape', tone: 'pine' }] },
          { label: 'Many · instant', items: [{ t: 'Unit tests', s: 'pure functions and components, in the app repository', tone: 'info' }] },
        ]) },

      { type: 'h', text: 'Your first API call' },
      { type: 'p', html: `A request context is to HTTP what a browser context is to pages. Create one with a base URL, make calls, and read <code>status</code>, <code>ok</code>, <code>headers</code> and <code>json()</code> from the response. The same object offers <code>get</code>, <code>post</code>, <code>put</code>, <code>patch</code>, <code>delete</code> and <code>head</code>. Pass <code>data</code> for JSON bodies, <code>form</code> for URL-encoded forms and <code>multipart</code> for uploads.` },
      { type: 'code', run: true, title: 'first-api-call', file: { ts: 'api.mts', py: 'api.py' },
        ts: R`import { request } from 'playwright';

const api = await request.newContext({ baseURL: 'http://localhost:4173' });

const list = await api.get('/api/shows', { params: { genre: 'Comedy' } });
console.log('GET  /api/shows?genre=Comedy →', list.status(), list.ok());
const { total, shows } = await list.json();
console.log(total, 'comedies:', shows.map((s) => s.title));

const order = await api.post('/api/orders', {
  data: { name: 'Ada Lovelace', email: 'ada@example.com', showId: 2, tickets: 3 },
});
console.log('POST /api/orders →', order.status(), await order.json());

const bad = await api.post('/api/orders', { data: { name: '', email: 'nope', showId: 4, tickets: 0 } });
console.log('POST (invalid)   →', bad.status(), await bad.json());

await api.dispose();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    api = p.request.new_context(base_url="http://localhost:4173")

    listing = api.get("/api/shows", params={"genre": "Comedy"})
    print("GET  /api/shows?genre=Comedy →", listing.status, listing.ok)
    data = listing.json()
    print(data["total"], "comedies:", [s["title"] for s in data["shows"]])

    order = api.post("/api/orders", data={"name": "Ada Lovelace", "email": "ada@example.com", "showId": 2, "tickets": 3})
    print("POST /api/orders →", order.status, order.json())

    bad = api.post("/api/orders", data={"name": "", "email": "nope", "showId": 4, "tickets": 0})
    print("POST (invalid)   →", bad.status, bad.json())

    api.dispose()`,
        note: { ts: 'There is no <code>await browser.close()</code> here because no browser was started. Call <code>dispose()</code> to release the connection pool.', py: 'In Python, <code>status</code> and <code>ok</code> are properties on the response, and <code>json()</code> is a method. Everything is snake_case, so <code>baseURL</code> becomes <code>base_url</code>.' } },

      { type: 'h', text: 'API tests with assertions' },
      { type: 'p', html: `In the TypeScript runner, a ready-made <code>request</code> fixture is already configured with your <code>baseURL</code>. In Python, create the context in a fixture of your own (shown below). <code>expect(response).toBeOK()</code> (Python: <code>to_be_ok()</code>) checks for a 2xx and prints the response body when it fails, which saves a lot of debugging.` },
      { type: 'code', run: true, title: 'api-tests', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        ts: R`import { test, expect } from '@playwright/test';

test('books tickets and returns a total', async ({ request }) => {
  const response = await request.post('/api/orders', {
    data: { name: 'Ada Lovelace', email: 'ada@example.com', showId: 1, tickets: 2, seat: 'premium' },
  });
  expect(response.status()).toBe(201);

  const order = await response.json();
  expect(order).toMatchObject({ show: 'The Quiet Harbor', tickets: 2, seat: 'premium', total: 124 });
  expect(order.id).toMatch(/^ORD-\d+$/);
});

test('rejects bad input with one error per field', async ({ request }) => {
  const response = await request.post('/api/orders', {
    data: { name: 'A', email: 'nope', showId: 4, tickets: 12 },
  });
  expect(response.status()).toBe(422);

  const { errors } = await response.json();
  expect(Object.keys(errors).sort()).toEqual(['email', 'name', 'showId', 'tickets']);
  expect(errors.showId).toBe('Sold out');
});

test('the request context keeps cookies, like a browser does', async ({ request }) => {
  expect((await request.get('/api/me')).status()).toBe(401);

  const login = await request.post('/api/login', { data: { email: 'demo@playhouse.test', password: 'stage123' } });
  await expect(login).toBeOK();

  const me = await request.get('/api/me');
  expect(await me.json()).toEqual({ email: 'demo@playhouse.test', name: 'Demo Patron' });

  const state = await request.storageState();
  expect(state.cookies.map((c) => c.name)).toContain('session');
});`,
        py: R`import re
import pytest
from playwright.sync_api import APIRequestContext, Playwright, expect


@pytest.fixture
def api(playwright: Playwright, base_url) -> APIRequestContext:
    context = playwright.request.new_context(base_url=base_url)
    yield context
    context.dispose()


def test_books_tickets_and_returns_a_total(api: APIRequestContext):
    response = api.post("/api/orders", data={
        "name": "Ada Lovelace", "email": "ada@example.com", "showId": 1, "tickets": 2, "seat": "premium",
    })
    assert response.status == 201

    order = response.json()
    assert order["show"] == "The Quiet Harbor"
    assert order["tickets"] == 2 and order["seat"] == "premium" and order["total"] == 124
    assert re.fullmatch(r"ORD-\d+", order["id"])


def test_rejects_bad_input_with_one_error_per_field(api: APIRequestContext):
    response = api.post("/api/orders", data={"name": "A", "email": "nope", "showId": 4, "tickets": 12})
    assert response.status == 422

    errors = response.json()["errors"]
    assert sorted(errors) == ["email", "name", "showId", "tickets"]
    assert errors["showId"] == "Sold out"


def test_the_request_context_keeps_cookies_like_a_browser_does(api: APIRequestContext):
    assert api.get("/api/me").status == 401

    login = api.post("/api/login", data={"email": "demo@playhouse.test", "password": "stage123"})
    expect(login).to_be_ok()

    me = api.get("/api/me")
    assert me.json() == {"email": "demo@playhouse.test", "name": "Demo Patron"}

    names = [c["name"] for c in api.storage_state()["cookies"]]
    assert "session" in names`,
        note: 'The order total is <code>tickets × (price + 20 if premium)</code>, so two premium seats at $42 is 2 × 62 = 124. Asserting on a computed total is the kind of rule an API test is perfect for.' },
      { type: 'callout', tone: 'tip', title: 'Configure once, in the config', html: `Set the host and shared headers in <code>playwright.config.ts</code> and every <code>request</code> and <code>page</code> inherits them: <code>use: { baseURL: 'https://staging.example.com', extraHTTPHeaders: { Authorization: 'Bearer ' + process.env.API_TOKEN } }</code>. In Python pass <code>base_url</code> and <code>extra_http_headers</code> when creating the context, or override <code>browser_context_args</code>.` },

      { type: 'h', text: 'Hybrid: API and UI together' },
      { type: 'p', html: `The strongest tests mix both. Use the API as the <b>source of truth</b> and make the UI prove it shows the same thing, or use the API to set up state quickly and spend the browser's time on the one thing you actually want to test. The reverse also works: perform a user action in the browser and assert on the request it sent.` },
      { type: 'code', run: true, title: 'hybrid', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        ts: R`import { test, expect } from '@playwright/test';

test('the UI lists exactly what the API returns', async ({ page, request }) => {
  const { shows } = await (await request.get('/api/shows?genre=Comedy')).json();

  await page.goto('/demo/');
  await page.getByLabel('Genre').selectOption('Comedy');

  await expect(page.getByRole('article')).toHaveCount(shows.length);
  for (const show of shows) {
    await expect(page.getByRole('heading', { name: show.title })).toBeVisible();
  }
});

test('checkout sends the order the user typed and shows the total', async ({ page }) => {
  await page.goto('/demo/checkout.html');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email address').fill('ada@example.com');
  await page.getByRole('combobox').selectOption('1');
  await page.getByLabel('Premium').check();
  await page.getByLabel('I accept the terms').check();

  const responsePromise = page.waitForResponse('**/api/orders');
  await page.getByRole('button', { name: 'Place order' }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON()).toMatchObject({ name: 'Ada Lovelace', seat: 'premium', showId: '1' });
  await expect(page.getByTestId('order-id')).toHaveText(/ORD-\d+/);
  await expect(page.getByText('Total $124')).toBeVisible();
});`,
        py: R`import re

import pytest
from playwright.sync_api import APIRequestContext, Page, Playwright, expect


@pytest.fixture
def api(playwright: Playwright, base_url) -> APIRequestContext:
    context = playwright.request.new_context(base_url=base_url)
    yield context
    context.dispose()


def test_the_ui_lists_exactly_what_the_api_returns(page: Page, api: APIRequestContext):
    shows = api.get("/api/shows?genre=Comedy").json()["shows"]

    page.goto("/demo/")
    page.get_by_label("Genre").select_option("Comedy")

    expect(page.get_by_role("article")).to_have_count(len(shows))
    for show in shows:
        expect(page.get_by_role("heading", name=show["title"])).to_be_visible()


def test_checkout_sends_the_order_the_user_typed_and_shows_the_total(page: Page):
    page.goto("/demo/checkout.html")
    page.get_by_label("Full name").fill("Ada Lovelace")
    page.get_by_label("Email address").fill("ada@example.com")
    page.get_by_role("combobox").select_option("1")
    page.get_by_label("Premium").check()
    page.get_by_label("I accept the terms").check()

    with page.expect_response("**/api/orders") as info:
        page.get_by_role("button", name="Place order").click()
    response = info.value

    assert response.status == 201
    sent = response.request.post_data_json
    assert sent["name"] == "Ada Lovelace" and sent["seat"] == "premium" and sent["showId"] == "1"
    expect(page.get_by_test_id("order-id")).to_have_text(re.compile(r"ORD-\d+"))
    expect(page.get_by_text("Total $124")).to_be_visible()`,
        note: 'Form fields arrive as strings (<code>showId: "1"</code>), because the page builds the body from a <code>FormData</code>. API and UI tests meet at the contract, which is why a mismatch is worth catching here.' },
      { type: 'table', head: ['Prefer an API test when…', 'Prefer a UI test when…'],
        rows: [
          ['You are checking status codes, validation rules or permissions', 'You are checking what a user sees and can do'],
          ['You need to set up data (users, orders) before a UI scenario', 'The behavior lives in front-end code: layout, focus, keyboard flow'],
          ['The scenario has dozens of input combinations', 'You are covering the happy-path journeys end to end'],
          ['A failure should point at the backend', 'A failure should point at the whole integrated product'],
        ] },
      { type: 'exercise', title: 'filter-contract',
        prompt: `Call <code>/api/shows</code> with <code>q=harbor</code> and print how many shows match and their titles. Then call it with <code>genre=Opera&amp;fail=1</code> and print the status and error message, to see how the failure mode reads from the client side.`,
        hint: `Pass <code>params: { q: 'harbor' }</code> (Python: <code>params={"q": "harbor"}</code>). The second call returns status 500 with a JSON body that has an <code>error</code> field. Note that <code>ok</code> is false but no exception is thrown: Playwright only throws on non-2xx if you set <code>failOnStatusCode</code>.`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { request } from 'playwright';

const api = await request.newContext({ baseURL: 'http://localhost:4173' });

// TODO: search for "harbor", print the count and titles.
// TODO: request ?genre=Opera&fail=1 and print its status and error message.
console.log('Status of a plain list:', (await api.get('/api/shows')).status());

await api.dispose();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    api = p.request.new_context(base_url="http://localhost:4173")

    # TODO: search for "harbor", print the count and titles.
    # TODO: request ?genre=Opera&fail=1 and print its status and error message.
    print("Status of a plain list:", api.get("/api/shows").status)

    api.dispose()` },
      { type: 'quiz', q: 'A test calls <code>request.get("/api/orders/999")</code> and the server answers 404. What does Playwright do by default?', options: ['Throws an error immediately', 'Returns a response whose <code>ok()</code> is false, and lets you assert on it', 'Retries three times, then throws', 'Redirects to the login page'], answer: 1, why: `A non-2xx status is a normal result, not an exception, so you can assert on 404s and 422s directly. Opt in to exceptions with <code>failOnStatusCode: true</code> when a bad status should abort the test.` },
    ],
  });

  /* ------------------------------------------------------------------ emulation */
  SC.lesson({
    id: 'emulation', level: 'world', order: 6, minutes: 11,
    title: 'Devices, locales, time and place',
    summary: 'Test the environment, not just the page: phones, languages, time zones, dark mode, location, no connection, and even the clock.',
    goals: ['Emulate devices and viewports, including touch', 'Control locale, time zone, color scheme and geolocation', 'Fake time with page.clock and cut the network'],
    blocks: [
      { type: 'p', html: `A page behaves differently on a phone, in German, in Tokyo, in dark mode, or when the clock says midnight. Real devices and real clocks are the slowest, least repeatable way to test any of that. Playwright lets you describe the environment as <b>context options</b> and change it per test. No VM or physical device needed.` },
      { type: 'diagram', caption: 'Almost everything is a context option, so it is set when a context is created and applies to every page in it. A few can also change mid-test.',
        html: D.layers([
          { label: 'Device', items: [{ t: 'viewport · deviceScaleFactor', tone: 'pine' }, { t: 'userAgent · isMobile', tone: 'pine' }, { t: 'hasTouch', s: 'enables tap()', tone: 'pine' }] },
          { label: 'Region', items: [{ t: 'locale', s: 'navigator.language, number and date formats', tone: 'info' }, { t: 'timezoneId', s: 'Intl and Date', tone: 'info' }] },
          { label: 'Preferences', items: [{ t: 'colorScheme', tone: 'lime' }, { t: 'reducedMotion · forcedColors', tone: 'lime' }] },
          { label: 'Sensors & network', items: [{ t: 'geolocation + permissions', tone: '' }, { t: 'setOffline()', s: 'changeable mid-test', tone: '' }] },
          { label: 'Time', items: [{ t: 'page.clock', s: 'install, fastForward, setFixedTime', tone: 'pass' }] },
        ]) },

      { type: 'h', text: 'Devices and viewports' },
      { type: 'p', html: `Playwright ships a registry of device descriptors: viewport, pixel ratio, user agent, touch and mobile flags bundled together. Spread one into the context options and you get that device's profile. A viewport on its own is enough for responsive layout tests. Choosing a descriptor adds the mobile behaviors (touch events, meta viewport handling) that a narrow desktop window does not have.` },
      { type: 'code', run: true, title: 'devices', file: { ts: 'devices.mts', py: 'devices.py' },
        ts: R`import { chromium, devices } from 'playwright';

const browser = await chromium.launch();

const iPhone = devices['iPhone 15'];
const context = await browser.newContext({ ...iPhone });
const page = await context.newPage();
await page.goto('http://localhost:4173/demo/');
await page.getByRole('article').first().waitFor();

const info = await page.evaluate(() => ({
  width: innerWidth,
  height: innerHeight,
  pixelRatio: devicePixelRatio,
  touch: navigator.maxTouchPoints > 0,
  agent: navigator.userAgent.slice(0, 48),
}));
console.log('Descriptor prefers:', iPhone.defaultBrowserType, '| running in Chromium with:', info);
await page.screenshot({ path: 'phone.png' });

// Just a narrow desktop window: same width, but no touch and a desktop user agent.
const narrow = await browser.newPage({ viewport: { width: 393, height: 852 } });
await narrow.goto('http://localhost:4173/demo/');
console.log('Narrow window touch:', await narrow.evaluate(() => navigator.maxTouchPoints > 0));

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    iphone = p.devices["iPhone 15"]
    context = browser.new_context(**iphone)
    page = context.new_page()
    page.goto("http://localhost:4173/demo/")
    page.get_by_role("article").first.wait_for()

    info = page.evaluate("""() => ({
      width: innerWidth,
      height: innerHeight,
      pixelRatio: devicePixelRatio,
      touch: navigator.maxTouchPoints > 0,
      agent: navigator.userAgent.slice(0, 48),
    })""")
    print("Descriptor prefers:", iphone["default_browser_type"], "| running in Chromium with:", info)
    page.screenshot(path="phone.png")

    # Just a narrow desktop window: same width, but no touch and a desktop user agent.
    narrow = browser.new_page(viewport={"width": 393, "height": 852})
    narrow.goto("http://localhost:4173/demo/")
    print("Narrow window touch:", narrow.evaluate("() => navigator.maxTouchPoints > 0"))

    browser.close()`,
        note: 'The iPhone descriptor says WebKit is its natural engine. Run it in WebKit to test how Safari-like rendering lays the page out. In Chromium you get the screen size, touch and user agent but not WebKit\'s engine.' },
      { type: 'p', html: `In test files, you rarely write this by hand. In the TypeScript runner use <code>test.use({ ...devices['Pixel 7'] })</code>, or define a project per device in the config so one command runs the suite on phone and desktop. Python gets the same effect by overriding <code>browser_context_args</code> or passing <code>--device "Pixel 7"</code> on the command line. The test below also uses <code>tap()</code> and goes offline mid-test.` },
      { type: 'code', run: true, title: 'mobile-offline', file: { ts: 'main.spec.ts', py: 'test_main.py' },
        extra: {
          py: {
            'conftest.py': R`import pytest


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args, playwright):
    """Every test context becomes a Pixel 7."""
    return {**browser_context_args, **playwright.devices["Pixel 7"]}`,
          },
        },
        ts: R`import { test, expect, devices } from '@playwright/test';

test.use({ ...devices['Pixel 7'] });          // every test in this file runs as a Pixel 7

test('add to cart with a tap', async ({ page }) => {
  await page.goto('/demo/');
  await page.getByRole('button', { name: 'Add to cart' }).first().tap();   // needs hasTouch, which the descriptor sets
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  expect(page.viewportSize().width).toBeLessThan(500);
});

test('losing the connection shows an error, and Retry recovers', async ({ page, context }) => {
  await page.goto('/demo/');
  await expect(page.getByRole('article')).toHaveCount(8);

  await context.setOffline(true);
  await page.getByLabel('Genre').selectOption('Drama');
  await expect(page.getByRole('alert')).toContainText('Failed to fetch');

  await context.setOffline(false);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('article')).toHaveCount(2);
});`,
        py: R`from playwright.sync_api import BrowserContext, Page, expect


def test_add_to_cart_with_a_tap(page: Page):
    page.goto("/demo/")
    page.get_by_role("button", name="Add to cart").first.tap()    # needs has_touch, which the descriptor sets
    expect(page.get_by_test_id("cart-count")).to_have_text("1")
    assert page.viewport_size["width"] < 500


def test_losing_the_connection_shows_an_error_and_retry_recovers(page: Page, context: BrowserContext):
    page.goto("/demo/")
    expect(page.get_by_role("article")).to_have_count(8)

    context.set_offline(True)
    page.get_by_label("Genre").select_option("Drama")
    expect(page.get_by_role("alert")).to_contain_text("Failed to fetch")

    context.set_offline(False)
    page.get_by_role("button", name="Retry").click()
    expect(page.get_by_role("article")).to_have_count(2)`,
        note: { ts: '<code>test.use({ ...devices[name] })</code> cannot be used with a device whose default browser differs from the project\'s (for example an iPhone on a Chromium project). Use a project per browser for that.', py: 'The <code>conftest.py</code> beside the test makes every context in the session a Pixel 7. For a one-off run, <code>pytest --device "Pixel 7"</code> does the same.' } },

      { type: 'h', text: 'Locale, time zone, color scheme, location' },
      { type: 'p', html: `These options change what the page's own JavaScript sees. <code>locale</code> drives <code>navigator.language</code> and number and date formatting. <code>timezoneId</code> changes <code>Intl</code> and <code>Date</code>. <code>colorScheme</code> and <code>reducedMotion</code> drive the matching CSS media queries, and <code>page.emulateMedia()</code> flips them while the test runs. Geolocation needs the <b>permission</b> as well as the coordinates: without it the page gets "User denied Geolocation".` },
      { type: 'code', run: true, title: 'environment', file: { ts: 'environment.mts', py: 'environment.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();

// Language, time zone and preferences.
const tokyo = await browser.newContext({
  locale: 'de-DE',
  timezoneId: 'Asia/Tokyo',
  colorScheme: 'dark',
  reducedMotion: 'reduce',
});
const page = await tokyo.newPage();
await page.goto('http://localhost:4173/demo/');

console.log(await page.evaluate(() => ({
  language: navigator.language,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  noonUtc: new Date(Date.UTC(2027, 1, 12, 12, 0)).toLocaleString(),
  dark: matchMedia('(prefers-color-scheme: dark)').matches,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
})));

await page.emulateMedia({ colorScheme: 'light' });             // change it mid-test
console.log('dark after emulateMedia:', await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches));

// Location: permission and coordinates both needed.
const geo = await browser.newContext({
  geolocation: { latitude: 51.5136, longitude: -0.0987 },
  permissions: ['geolocation'],
});
const gp = await geo.newPage();
await gp.goto('http://localhost:4173/demo/');
const where = () => gp.evaluate(() => new Promise((resolve, reject) =>
  navigator.geolocation.getCurrentPosition(
    (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
    (err) => reject(err.message))));
console.log('London:', await where());
await geo.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
console.log('Paris: ', await where());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # Language, time zone and preferences.
    tokyo = browser.new_context(
        locale="de-DE",
        timezone_id="Asia/Tokyo",
        color_scheme="dark",
        reduced_motion="reduce",
    )
    page = tokyo.new_page()
    page.goto("http://localhost:4173/demo/")

    print(page.evaluate("""() => ({
      language: navigator.language,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      noonUtc: new Date(Date.UTC(2027, 1, 12, 12, 0)).toLocaleString(),
      dark: matchMedia('(prefers-color-scheme: dark)').matches,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    })"""))

    page.emulate_media(color_scheme="light")                     # change it mid-test
    print("dark after emulate_media:", page.evaluate("() => matchMedia('(prefers-color-scheme: dark)').matches"))

    # Location: permission and coordinates both needed.
    geo = browser.new_context(
        geolocation={"latitude": 51.5136, "longitude": -0.0987},
        permissions=["geolocation"],
    )
    gp = geo.new_page()
    gp.goto("http://localhost:4173/demo/")
    WHERE = """() => new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        (err) => reject(err.message)))"""
    print("London:", gp.evaluate(WHERE))
    geo.set_geolocation({"latitude": 48.8566, "longitude": 2.3522})
    print("Paris: ", gp.evaluate(WHERE))

    browser.close()`,
        note: 'Geolocation, like service workers and clipboard, requires a secure context. <code>http://localhost</code> counts as one, so the practice site works without HTTPS.' },

      { type: 'h', text: 'Controlling time with page.clock' },
      { type: 'p', html: `Countdowns, session timeouts, "sale ends in 10 minutes" banners: tests for these either take real minutes or fake the clock. <code>page.clock</code> replaces <code>Date</code>, <code>setTimeout</code>, <code>setInterval</code> and friends in the page. Call <code>install()</code> <b>before</b> the code under test runs. Then <code>fastForward()</code> jumps ahead and fires the timers that are due, <code>runFor()</code> plays time out step by step, and <code>setFixedTime()</code> freezes <code>Date</code> without touching timers.` },
      { type: 'code', run: true, title: 'clock', file: { ts: 'clock.mts', py: 'clock.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

// Install the fake clock first, starting at a known moment.
await page.clock.install({ time: new Date('2027-02-12T09:00:00Z') });
await page.setContent(
  '<p id="offer">Offer is live</p>' +
  '<script>setTimeout(() => { document.getElementById("offer").textContent = "Offer expired"; }, 10 * 60 * 1000)</script>'
);

const minute = () => page.evaluate(() => new Date().toISOString().slice(0, 16));
console.log(await minute(), '→', await page.locator('#offer').textContent());

await page.clock.fastForward(10 * 60 * 1000);        // ten minutes, instantly (strings like '10:00' also work)
console.log(await minute(), '→', await page.locator('#offer').textContent());

// Freeze Date entirely: every call to Date.now() returns the same value.
await page.clock.setFixedTime(new Date('2030-01-01T00:00:00Z'));
const [a, b] = await page.evaluate(() => [Date.now(), Date.now()]);
console.log('frozen:', new Date(a).toISOString(), a === b);

await browser.close();`,
        py: R`from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()

    # Install the fake clock first, starting at a known moment.
    page.clock.install(time=datetime(2027, 2, 12, 9, 0, 0, tzinfo=timezone.utc))
    page.set_content(
        '<p id="offer">Offer is live</p>'
        '<script>setTimeout(() => { document.getElementById("offer").textContent = "Offer expired"; }, 10 * 60 * 1000)</script>'
    )

    def minute():
        return page.evaluate("() => new Date().toISOString().slice(0, 16)")

    print(minute(), "→", page.locator("#offer").text_content())

    page.clock.fast_forward(10 * 60 * 1000)          # ten minutes, instantly (strings like "10:00" also work)
    print(minute(), "→", page.locator("#offer").text_content())

    # Freeze Date entirely: every call to Date.now() returns the same value.
    page.clock.set_fixed_time(datetime(2030, 1, 1, 0, 0, 0, tzinfo=timezone.utc))
    a, b = page.evaluate("() => [Date.now(), Date.now()]")
    print("frozen:", datetime.fromtimestamp(a / 1000, tz=timezone.utc).isoformat(), a == b)

    browser.close()`,
        note: 'The clock only controls the <i>page</i>. A real server still uses real time, so cookies and tokens it issues keep expiring on the real clock.' },
      { type: 'callout', tone: 'warn', title: 'A mock clock is not a sleep', html: `Time only moves when you move it (or, after <code>install()</code>, when real time passes naturally). That makes tests deterministic, but code that waits on a <i>real</i> server response will not be sped up by <code>fastForward()</code>. Fake the clock for timers and dates in the page, and mock the network for the rest.` },
      { type: 'exercise', title: 'responsive-nav',
        prompt: `Open the shows page in a <b>320 px wide</b> viewport and in a <b>1280 px wide</b> viewport. Print the height of the site header (<code>#site-header</code>) in each case, and say whether the narrow header is taller. A header that wraps onto several lines is a layout choice worth locking in with a test.`,
        hint: `Use <code>locator.boundingBox()</code> (Python: <code>bounding_box()</code>), which returns <code>{ x, y, width, height }</code>. Create one page per viewport with <code>browser.newPage({ viewport: { width, height } })</code>.`,
        file: { ts: 'exercise.mts', py: 'exercise.py' },
        ts: R`import { chromium } from 'playwright';

const browser = await chromium.launch();

// TODO: for each width (320 and 1280), open the shows page at that width
// and print the header height from boundingBox().
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto('http://localhost:4173/demo/');
console.log('1280 px viewport loaded:', page.viewportSize());

await browser.close();`,
        py: R`from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()

    # TODO: for each width (320 and 1280), open the shows page at that width
    # and print the header height from bounding_box().
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.goto("http://localhost:4173/demo/")
    print("1280 px viewport loaded:", page.viewport_size)

    browser.close()` },
      { type: 'quiz', q: 'A test sets <code>geolocation: { latitude, longitude }</code> on the context, but the page still reports "User denied Geolocation". What is missing?', options: ['A newer browser version', 'The <code>permissions: ["geolocation"]</code> option', 'A real GPS device', 'Calling page.reload() twice'], answer: 1, why: `Coordinates say <i>where</i> the browser is. The permission says the page may <i>ask</i>. You need both, and you can grant the permission after creation with <code>context.grantPermissions(["geolocation"])</code>.` },
    ],
  });
})();
