process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
// The privacy notice in every site language: /privacy is English, /fr/privacy French (draft, awaiting review).
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-privacy-'));
const base = 'http://127.0.0.1:8142';
const server = spawn('php', ['-S', '127.0.0.1:8142', '-t', 'public'], { env: { ...process.env, BOOKING_DB: join(storage, 'bookings.sqlite'), BOOKING_SESSION_PATH: storage, BOOKING_SITE_URL: 'https://example.com' }, stdio: 'ignore' });
const head = html => html.slice(0, html.indexOf('</head>'));
const links = html => [...head(html).matchAll(/<link rel="(alternate|canonical)"(?: hreflang="([^"]+)")? href="([^"]+)">/g)].map(([, rel, lang, href]) => `${rel} ${lang ?? '-'} ${href}`);
const alternates = ['alternate en https://example.com/privacy', 'alternate sw https://example.com/sw/privacy', 'alternate fr https://example.com/fr/privacy', 'alternate es https://example.com/es/privacy', 'alternate de https://example.com/de/privacy', 'alternate it https://example.com/it/privacy', 'alternate ar https://example.com/ar/privacy', 'alternate hi https://example.com/hi/privacy', 'alternate zh https://example.com/zh/privacy', 'alternate x-default https://example.com/privacy'];
let browser;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }

  const english = await (await fetch(base + '/privacy')).text();
  const french = await (await fetch(base + '/fr/privacy')).text();
  assert.match(english, /<html lang="en" dir="ltr">/);
  assert.match(french, /<html lang="fr" dir="ltr">/);
  assert.deepEqual(links(english), ['canonical - https://example.com/privacy', ...alternates]);
  assert.deepEqual(links(french), ['canonical - https://example.com/fr/privacy', ...alternates]);
  console.log('PASS the privacy notice declares its language and lists every language version with its own canonical address');

  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  const page = await browser.newPage();
  const failed = [];
  page.on('response', response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });

  await page.goto(base + '/privacy');
  assert.equal(await page.title(), 'Privacy notice — Visit Galana');
  assert.equal(await page.locator('h1').innerText(), 'How we use your information.');
  assert.equal(await page.locator('.visit-context').innerText(), 'Last updated 4 November 2026');
  assert.match(await page.locator('main').innerText(), /Booking details: your full name, phone number/);
  assert.equal(await page.locator('main a[href="https://www.odpc.go.ke/"]').innerText(), 'Office of the Data Protection Commissioner');
  assert.equal(await page.locator('.privacy-back a').getAttribute('href'), '/');
  assert.equal(await page.locator('.feedback-header > a').getAttribute('href'), '/');
  console.log('PASS /privacy is unchanged in English');

  await page.goto(base + '/fr/privacy');
  await page.waitForLoadState('networkidle');
  assert.deepEqual(failed, [], 'the stylesheet and logo load under /fr/');
  assert.equal(await page.title(), 'Politique de confidentialité — Visit Galana');
  assert.equal(await page.locator('h1').innerText(), 'Comment nous utilisons vos informations.');
  assert.equal(await page.locator('.visit-context').innerText(), 'Dernière mise à jour : 4 novembre 2026');
  assert.match(await page.locator('main').innerText(), /Galana Farm/);
  assert.doesNotMatch(await page.locator('body').innerText(), /How we|Who we are|Your rights|Back to Visit Galana/);
  assert.equal(await page.locator('main a[href="https://www.odpc.go.ke/"]').count(), 1);
  assert.equal(await page.locator('.privacy-back a').getAttribute('href'), '/fr/');
  assert.equal(await page.locator('.feedback-header > a').getAttribute('href'), '/fr/');
  console.log('PASS /fr/privacy shows the notice in French and links back to the French homepage');

  // The header language menu links to the notice in every offered language, marking the current one.
  const menuLinks = page.locator('.feedback-header .language-menu a[data-site-language]');
  assert.deepEqual(await menuLinks.evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/privacy', '/sw/privacy', '/fr/privacy', '/es/privacy', '/de/privacy', '/it/privacy', '/ar/privacy', '/hi/privacy', '/zh/privacy']);
  assert.equal(await page.locator('.language-menu a[aria-current="page"]').getAttribute('href'), '/fr/privacy');
  await page.locator('.language-menu summary').click();
  await page.locator('.language-menu a[data-site-language="de"]').click();
  await page.waitForURL(base + '/de/privacy');
  assert.equal(await page.locator('html').getAttribute('lang'), 'de');
  // It fits the header beside the logo on small phones, in the longest header wording too, open or closed.
  for (const [width, path] of [[320, '/fr/privacy'], [320, '/de/privacy'], [320, '/ar/privacy'], [375, '/sw/privacy']]) {
    const phone = await browser.newPage({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true });
    await phone.goto(base + path);
    const summary = phone.locator('.language-menu summary');
    await summary.tap();
    const boxes = [await summary.boundingBox(), ...await Promise.all((await phone.locator('.language-menu a').all()).map(link => link.boundingBox()))];
    for (const box of boxes) {
      assert.ok(box.height >= 44, `${path} at ${width}px: tap targets are at least 44px tall`);
      assert.ok(box.x >= 0 && box.x + box.width <= width, `${path} at ${width}px: the menu stays on screen`);
    }
    const logo = await phone.locator('.feedback-header > a img').boundingBox();
    const rtl = path.startsWith('/ar/');
    assert.ok(rtl ? boxes[0].x + boxes[0].width <= logo.x : boxes[0].x >= logo.x + logo.width, `${path} at ${width}px: the menu does not cover the logo`);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${path} at ${width}px: no horizontal scrolling`);
    await phone.close();
  }
  console.log('PASS the privacy notice has the header language menu, and it fits a phone');

  // Visitor pages link to the notice in their own language.
  for (const [home, privacy] of [['/fr/', '/fr/privacy'], ['/', '/privacy']]) {
    await page.goto(base + home + '?book=galana');
    assert.equal(await page.locator('.footer-links a[href$="privacy"]').getAttribute('href'), privacy);
    assert.equal(await page.locator('.privacy-note a').getAttribute('href'), privacy);
  }
  await page.goto(base + '/fr/');
  await page.locator('.footer-links a[href$="privacy"]').click();
  await page.waitForURL(base + '/fr/privacy');
  assert.match(await page.locator('html').getAttribute('lang'), /^fr$/);
  console.log('PASS the homepage footer and booking dialog link to the notice in the page language');
} finally {
  await browser?.close();
  server.kill();
  await rm(storage, { recursive: true, force: true });
}
