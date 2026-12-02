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

    // The hero reads from the right: title and pillars on the right, the first pillar rightmost, the pillars' leading
    // bar clipped off on the right, and the pillars lined up under the title's right edge.
    const title = await box(page.locator('#hero-title'));
    const wrap = await box(page.locator('.explorer-intro'));
    // Where the words themselves sit, not the heading's box (which is the full width on a phone).
    const words = await page.locator('#hero-title').evaluate(h1 => [...h1.childNodes].filter(node => node.nodeType === 3).map(node => { const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
    assert.equal(words.length, 2);
    assert.ok(wrap.right - words[0].right < title.width * .08, `"Visit" ends at the right (${wrap.right - words[0].right}px short)`);
    assert.ok(words[0].left > wrap.left + (wrap.right - wrap.left) / 3, '"Visit" sits on the right side');
    const pillars = page.locator('.explorer-pillars li');
    const first = await box(pillars.first()), last = await box(pillars.last());
    if (first.top === last.top) assert.ok(first.left > last.left, 'the first pillar is rightmost');
    else assert.ok(first.top < last.top, 'pillars wrap downwards');
    const list = await page.locator('.explorer-pillars').evaluate(ul => { const r = ul.getBoundingClientRect(), bar = parseFloat(getComputedStyle(ul).getPropertyValue('--bar')) * parseFloat(getComputedStyle(ul).fontSize); return { clip: getComputedStyle(ul).clipPath, visibleRight: r.right - bar }; });
    assert.match(list.clip, /^inset\(0px (\S+) 0px 0px\)$/, 'the leading bar is clipped on the right');
    assert.ok(Math.abs(list.visibleRight - title.right) < title.width * .06, `the pillars line up under the title's right edge (${list.visibleRight} vs ${title.right})`);
    // The brand title keeps its Latin order: "Visit" over "Galana", with the spark after Galana.
    const spark = await box(page.locator('.hero-spark'));
    assert.ok(spark.left > title.left + title.width / 2, 'the spark follows Galana');

    // Cards: the text reads from the right, and the edge pattern starts at the right.
    const info = page.locator('.destination-featured .destination-info');
    assert.equal(await info.evaluate(el => getComputedStyle(el).direction), 'rtl');
    const heading = await box(info.locator('h2')), infoBox = await box(info);
    assert.ok(infoBox.right - heading.right < 60, 'the card heading sits at the right');
    assert.match(await info.evaluate(el => getComputedStyle(el, '::after').backgroundPositionX), /^(right|100%)/, 'the edge pattern starts at the right');
    if (!phone) { const photo = await box(page.locator('.destination-featured .photo-stack')); assert.ok(photo.left > infoBox.left, 'the photograph sits at the start (right) of the card'); }
    // Logos and photographs are never mirrored.
    assert.equal(await mirrored(page.locator('img, .brand-lockup, .destination-photo, .photo-stack, .explorer-hero')), 0, 'no logo or photograph is mirrored');

    // The booking dialog reads from the right; its close button is on the left.
    await page.locator('[data-book="galana"]').click();
    const dialog = await box(page.locator('#booking-dialog'));
    const close = await box(page.locator('.close-button'));
    assert.ok(close.left - dialog.left < 80, 'the close button is at the left');
    const label = await box(page.locator('label[for="full-name"]')), field = await box(page.locator('#full-name'));
    assert.ok(field.right - label.right < 2, 'labels start at the right of their field');
    const select = await page.locator('#time-slot').evaluate(el => { const s = getComputedStyle(el); return { position: s.backgroundPositionX, start: s.paddingInlineStart, end: s.paddingInlineEnd }; });
    assert.match(select.position, /^12px$|^left 12px|^0%/, 'the time select arrow sits on the left');
    if (!phone) { const aside = await box(page.locator('.booking-aside')), main = await box(page.locator('.booking-main')); assert.ok(aside.left > main.left, 'the destination aside is at the start (right)'); }
    await page.getByRole('button', { name: 'احجز زيارتي', exact: true }).click();
    assert.equal(await page.locator('#full-name-error').innerText(), 'يرجى إدخال اسمك الكامل.');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'the open dialog does not scroll sideways');

    // Arabic, Hindi and Chinese letters each come from a font that has them (never the Last Resort boxes), with no
    // web font downloaded for them: only Manrope.
    await page.evaluate(() => { for (const [lang, text] of [['hi', 'हिन्दी में बुकिंग'], ['zh', '预订您的参观']]) { const h2 = document.createElement('h2'); h2.lang = lang; h2.id = 'sample-' + lang; h2.textContent = text; document.querySelector('.discovery-heading').append(h2); } });
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    for (const selector of ['#booking-title', '.discovery-heading h2:first-of-type', '.explorer-pillars li', '#sample-hi', '#sample-zh']) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { fonts: used } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      assert.ok(used.length && used.every(font => !/last ?resort/i.test(font.familyName)), `${selector} renders in ${used.map(font => font.familyName)}`);
      assert.ok(used.some(font => font.familyName !== 'Manrope'), `${selector} letters come from a font with that script`);
    }
    assert.deepEqual([...new Set(fonts)], ['/assets/manrope.ttf'], 'no extra font is downloaded');
    // Joined (Arabic) and dense (Hindi, Chinese) letters are never squeezed by the Latin headings' tight tracking;
    // the Latin brand title keeps it.
    for (const selector of ['.discovery-heading h2:first-of-type', '#booking-title', '#sample-hi', '#sample-zh']) assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).letterSpacing), 'normal', selector);
    assert.notEqual(await page.locator('#hero-title').evaluate(el => getComputedStyle(el).letterSpacing), 'normal');
    if (phone) await page.screenshot({ path: join(storage, 'phone.png') });
    await context.close();
    console.log(`PASS /ar/ reads right to left at ${width}px, without sideways scrolling or mirrored photos, in fonts that have its letters`);
  }

  // The header language menu opens from the left corner, and the privacy notice reads right to left too.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route('**/test-films/**', () => {});
  await page.goto(base + '/ar/?book=galana');
  await page.keyboard.press('Escape');
  const menu = await box(page.locator('.language-menu summary'));
  assert.ok(menu.left < 100, `the language menu sits at the left (${menu.left})`);
  await page.goto(base + '/ar/privacy');
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'the privacy notice does not scroll sideways');
  const list = await page.locator('.privacy ul').first().evaluate(ul => getComputedStyle(ul).paddingRight);
  assert.equal(list, '20px', 'list bullets hang on the right');
  console.log('PASS the language menu and the privacy notice read right to left');

  // Hindi and Chinese pages read left to right, in their own words, and fit a 320px phone: the hero pillars, the
  // open booking dialog and the privacy notice never scroll sideways.
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [language, pillar] of [['hi', 'मिट्टी की सेहत'], ['zh', '土壤健康']]) {
    await page.goto(`${base}/${language}/`);
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('.explorer-pillars li').first().textContent(), pillar);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/ does not scroll sideways`);
    await page.goto(`${base}/${language}/?book=galana`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/ dialog does not scroll sideways`);
    await page.goto(`${base}/${language}/privacy`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, `/${language}/privacy does not scroll sideways`);
  }
  console.log('PASS /hi/ and /zh/ read left to right and fit a 320px phone');
} finally {
  await browser?.close();
  server.kill();
  await rm(storage, { recursive: true, force: true });
}
