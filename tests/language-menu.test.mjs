process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
// The header language menu: every offered site language, each a plain link to this page in that language.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-language-menu-'));
const base = 'http://127.0.0.1:8147';
const server = spawn('php', ['-S', '127.0.0.1:8147', '-t', 'public'], { env: { ...process.env, BOOKING_DB: join(storage, 'bookings.sqlite'), BOOKING_SESSION_PATH: storage }, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  // This server has no BOOKING_SITE_URL, so the language versions in each page's head fall back to root-relative
  // addresses (languages, privacy and feedback-language tests check them absolute when it is set).
  for (const [path, own, bare] of [['/fr/?book=galana', '/fr/', '/'], ['/fr/privacy', '/fr/privacy', '/privacy'], ['/fr/feedback?token=unknown', '/fr/feedback', '/feedback']]) {
    const head = (await (await fetch(base + path)).text()).split('</head>')[0];
    const links = [...head.matchAll(/<link rel="(alternate|canonical)"(?: hreflang="([^"]+)")? href="([^"]+)">/g)].map(([, rel, lang, href]) => `${rel} ${lang ?? '-'} ${href}`);
    assert.equal(links[0], `canonical - ${own}`, path);
    assert.equal(links[1], `alternate en ${bare}`, path);
    assert.equal(links.at(-1), `alternate x-default ${bare}`, path);
    assert.equal(links.length, 11, path);
  }
  console.log('PASS without a configured site URL, canonical and hreflang addresses are root-relative');

  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  const menuLinks = page => page.locator('.language-menu a').evaluateAll(links => links.map(link => [link.lang, link.textContent.trim(), link.getAttribute('href'), link.getAttribute('aria-current')]));

  // Only languages with a catalogue are offered (today all nine), in the film's order, each in its own words.
  const page = await browser.newPage();
  await page.goto(base + '/?from=whatsapp');
  assert.deepEqual(await menuLinks(page), [['en', 'English', '/?from=whatsapp', 'page'], ['sw', 'Kiswahili', '/sw/?from=whatsapp', null], ['fr', 'Français', '/fr/?from=whatsapp', null], ['es', 'Español', '/es/?from=whatsapp', null], ['de', 'Deutsch', '/de/?from=whatsapp', null], ['it', 'Italiano', '/it/?from=whatsapp', null], ['ar', 'العربية', '/ar/?from=whatsapp', null], ['hi', 'हिन्दी', '/hi/?from=whatsapp', null], ['zh', '中文', '/zh/?from=whatsapp', null]]);
  await page.goto(base + '/fr/?book=galana');
  assert.deepEqual(await menuLinks(page), [['en', 'English', '/?book=galana', null], ['sw', 'Kiswahili', '/sw/?book=galana', null], ['fr', 'Français', '/fr/?book=galana', 'page'], ['es', 'Español', '/es/?book=galana', null], ['de', 'Deutsch', '/de/?book=galana', null], ['it', 'Italiano', '/it/?book=galana', null], ['ar', 'العربية', '/ar/?book=galana', null], ['hi', 'हिन्दी', '/hi/?book=galana', null], ['zh', '中文', '/zh/?book=galana', null]]);
  console.log('PASS the menu links every offered language to this page and query string, marking the current one');

  // Assistive technology hears a labelled navigation, a control named after the current language and which link is current.
  await page.goto(base + '/fr/');
  const menu = page.getByRole('navigation', { name: 'Langue' });
  const toggle = menu.locator('summary');
  assert.equal((await toggle.innerText()).trim(), 'Français', 'the control is named after the current language');
  await toggle.click();
  assert.equal(await menu.getByRole('link', { name: 'Français' }).getAttribute('aria-current'), 'page');
  const weight = name => menu.getByRole('link', { name }).evaluate(link => Number(getComputedStyle(link).fontWeight));
  assert.ok(await weight('Français') > await weight('English'), 'the current language looks different');
  await page.keyboard.press('Escape');
  assert.equal(await menu.getByRole('link', { name: 'English' }).isVisible(), false, 'Escape closes the menu');
  console.log('PASS the menu is labelled, named after the current language, and marks it visually and for assistive technology');

  // Choosing a language from the menu also makes it the film language remembered for the next visit.
  await page.evaluate(() => localStorage.removeItem('brand-film-language'));
  await toggle.click();
  await menu.getByRole('link', { name: 'English' }).click();
  await page.waitForURL(base + '/');
  assert.equal(await page.evaluate(() => localStorage.getItem('brand-film-language')), 'en');
  console.log('PASS choosing a language updates the remembered film language');

  // Without JavaScript the menu still opens and its links still go to the other language.
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const plain = await noScript.newPage();
  await plain.goto(base + '/?book=galana');
  await plain.locator('.language-menu summary').click();
  await plain.getByRole('link', { name: 'Français' }).click();
  await plain.waitForURL(base + '/fr/?book=galana');
  assert.equal(await plain.locator('html').getAttribute('lang'), 'fr');
  await noScript.close();
  console.log('PASS the menu works with JavaScript disabled');

  // At phone width it fits without horizontal scrolling, open or closed, and every control is a comfortable tap target.
  for (const width of [320, 375]) {
    const phone = await browser.newPage({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true });
    await phone.goto(base + '/fr/');
    const summary = phone.locator('.language-menu summary');
    await summary.tap();
    const boxes = [await summary.boundingBox(), ...await Promise.all((await phone.locator('.language-menu a').all()).map(link => link.boundingBox()))];
    for (const box of boxes) {
      assert.ok(box.height >= 44, `${width}px: tap targets are at least 44px tall`);
      assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}px: the menu stays on screen`);
    }
    const logo = await phone.locator('.group-logo').boundingBox();
    assert.ok(boxes[0].x >= logo.x + logo.width, `${width}px: the menu does not cover the logo`);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}px: no horizontal scrolling`);
    await phone.close();
  }
  console.log('PASS the menu fits and is tappable at phone width');
} finally {
  await browser?.close();
  server.kill();
  await rm(storage, { recursive: true, force: true });
}
