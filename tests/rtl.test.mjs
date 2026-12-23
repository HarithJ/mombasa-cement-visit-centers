// Arabic reads right to left, and Arabic, Hindi and Chinese text always has a font with its letters.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-rtl-'));
const port = 8159, base = `http://127.0.0.1:${port}`;
// The film is on, so its sound button can be checked; its download is held so no video codec is needed.
const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', 'public'], { env: { ...process.env, BRAND_INTRO_ENABLED: '1', BRAND_VIDEO_BASE_URL: `${base}/test-films`, BOOKING_DB: join(storage, 'bookings.sqlite'), BOOKING_SESSION_PATH: storage }, stdio: 'ignore' });
const box = locator => locator.evaluate(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width }; });
const mirrored = locator => locator.evaluateAll(els => els.filter(el => { const t = getComputedStyle(el).transform; return t !== 'none' && new DOMMatrix(t).a < 0; }).length);
let browser;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  const arabic = await (await fetch(base + '/ar/')).text();
  assert.match(arabic, /<html lang="ar" dir="rtl">/);
  assert.match(await (await fetch(base + '/fr/')).text(), /<html lang="fr" dir="ltr">/);
  assert.match(await (await fetch(base + '/')).text(), /<html lang="en" dir="ltr">/);
  console.log('PASS /ar/ declares right to left; other languages left to right');

  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const phone = viewport.width < 700;
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const fonts = [];
    page.on('request', request => { if (request.resourceType() === 'font') fonts.push(new URL(request.url()).pathname); });
    await page.route('**/test-films/**', () => {});
    await page.goto(base + '/ar/');
    await page.locator('#brand-intro').waitFor({ state: 'visible' });

    // The film's sound button sits in the bottom corner on the reading side's end: bottom left in Arabic.
    const screen = await box(page.locator('.brand-intro-screen'));
    await page.locator('.brand-intro-sound').evaluate(button => { button.hidden = false; });
    const sound = await box(page.locator('.brand-intro-sound'));
    assert.ok(sound.left - screen.left < 30, `the sound button is in the left corner (${sound.left - screen.left}px in)`);
    await page.getByRole('button', { name: 'العربية' }).click();
    await page.evaluate(() => document.querySelector('.brand-intro-video').dispatchEvent(new Event('ended')));
    await page.locator('#brand-intro').waitFor({ state: 'detached' }).catch(() => page.locator('#brand-intro').waitFor({ state: 'hidden' }));
    await page.waitForLoadState('networkidle');

    const width = await page.evaluate(() => innerWidth);
    const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('dialog:not([open]), [hidden]') && getComputedStyle(el).position !== 'fixed'; }).map(el => el.className || el.tagName));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `no horizontal scrolling at ${width}px (${overflow.slice(0, 5)})`);

    // The hero reads from the right: its tags start under the title's right edge. The brand title keeps its Latin order.
    const copy = await box(page.locator('.khero-copy'));
    const visit = await box(page.locator('.khero-visit')), big = await box(page.locator('.khero-big'));
    assert.ok(copy.right - visit.right < 12 && copy.right - big.right < 12, '"Visit Galana" ends at the right');
    if (!phone) assert.ok(copy.left > width / 3, 'the hero text sits on the right side');
    assert.ok((await box(page.locator('.khero .k-red'))).left < (await box(page.locator('.khero .k-green'))).left, '"Galana" is not reversed');
    const tags = page.locator('.khero-tags li');
    const first = await box(tags.first()), last = await box(tags.last());
    assert.ok(copy.right - first.right < 4, 'the first tag is rightmost');
    assert.ok(first.top === last.top ? first.left > last.left : first.top < last.top, 'the tags run right to left and wrap downwards');

    // Your day runs from the right; its trail is mirrored to follow.
    const step = page.locator('[data-day-step]');
    assert.ok((await box(step.first())).left > (await box(step.nth(1))).left, 'the first step of the day is rightmost');
    assert.equal(await mirrored(page.locator('.day-trail')), 1);
    // Logos, photographs and drawings are never mirrored.
    assert.equal(await mirrored(page.locator('img, figure:not([data-ring-card]), .day-print svg, .map-svg, .pass')), 0, 'no logo, photograph or drawing is mirrored');

    // The booking section reads from the right: the introduction first, then the form.
    if (!phone) assert.ok((await box(page.locator('.book-intro'))).left > (await box(page.locator('.book-card'))).left, 'the introduction is at the start (right)');
    const label = await box(page.locator('label[for="full-name"]')), field = await box(page.locator('#full-name'));
    assert.ok(field.right - label.right < 2, 'labels start at the right of their field');
    const select = await page.locator('#time-slot').evaluate(el => getComputedStyle(el).backgroundPositionX);
    assert.match(select, /^16px$|^left 16px/, 'the time select arrow sits on the left');
    await page.getByRole('button', { name: 'احجز زيارتي', exact: true }).click();
    assert.equal(await page.locator('#full-name-error').innerText(), 'يرجى إدخال اسمك الكامل.');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'the form does not scroll sideways');

    // Arabic, Hindi and Chinese letters each come from a font that has them (never the Last Resort boxes), with no
    // web font downloaded for them: only Manrope and the handwriting of "Karibu!".
    await page.evaluate(() => { for (const [lang, text] of [['hi', 'हिन्दी में बुकिंग'], ['zh', '预订您的参观']]) { const h2 = document.createElement('h2'); h2.lang = lang; h2.id = 'sample-' + lang; h2.textContent = text; document.querySelector('.getting-there-copy').append(h2); } });
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    for (const selector of ['#booking-title', '#day-title', '.khero-tags li', '#sample-hi', '#sample-zh']) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { fonts: used } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      assert.ok(used.length && used.every(font => !/last ?resort/i.test(font.familyName)), `${selector} renders in ${used.map(font => font.familyName)}`);
      assert.ok(used.some(font => font.familyName !== 'Manrope'), `${selector} letters come from a font with that script`);
    }
    assert.deepEqual([...new Set(fonts)].sort(), ['/assets/manrope.ttf', '/assets/shadows-into-light.woff2'], 'only the two Latin fonts are downloaded');
    // Joined (Arabic) and dense (Hindi, Chinese) letters are never squeezed by the Latin headings' tight tracking;
    // the Latin brand title keeps it.
    for (const selector of ['#day-title', '#booking-title', '#sample-hi', '#sample-zh']) assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).letterSpacing), 'normal', selector);
    assert.notEqual(await page.locator('#hero-title').evaluate(el => getComputedStyle(el).letterSpacing), 'normal');
    if (phone) await page.screenshot({ path: join(storage, 'phone.png') });
    await context.close();
    console.log(`PASS /ar/ reads right to left at ${width}px, without sideways scrolling or mirrored photos, in fonts that have its letters`);
  }

  // The header language menu opens from the left corner, and the privacy notice reads right to left too.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route('**/test-films/**', () => {});
  await page.goto(base + '/ar/?book=galana');
  const menu = await box(page.locator('.language-menu summary'));
  assert.ok(menu.left < 100, `the language menu sits at the left (${menu.left})`);
  await page.goto(base + '/ar/privacy');
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'the privacy notice does not scroll sideways');
  const list = await page.locator('.privacy ul').first().evaluate(ul => getComputedStyle(ul).paddingRight);
  assert.equal(list, '20px', 'list bullets hang on the right');
  console.log('PASS the language menu and the privacy notice read right to left');

  // Hindi and Chinese pages read left to right, in their own words, and fit a 320px phone: the hero tags, the
  // booking form and the privacy notice never scroll sideways.
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [language, pillar] of [['hi', 'मिट्टी की सेहत'], ['zh', '土壤健康']]) {
    await page.goto(`${base}/${language}/`);
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('.khero-tags li').first().innerText(), pillar);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/ does not scroll sideways`);
    await page.goto(`${base}/${language}/?book=galana`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/ form does not scroll sideways`);
    await page.goto(`${base}/${language}/privacy`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/privacy does not scroll sideways`);
  }
  console.log('PASS /hi/ and /zh/ read left to right and fit a 320px phone');
} finally {
  await browser?.close();
  server.kill();
  await rm(storage, { recursive: true, force: true });
}
