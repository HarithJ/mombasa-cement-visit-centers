process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
// Site languages: the address decides the language (/fr/ is French, / is English).
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-languages-'));
const base = 'http://127.0.0.1:8141';
const server = spawn('php', ['-S', '127.0.0.1:8141', '-t', 'public'], { env: { ...process.env, BOOKING_DB: join(storage, 'bookings.sqlite'), BOOKING_SESSION_PATH: storage, BOOKING_SITE_URL: 'https://example.com' }, stdio: 'ignore' });
const get = path => fetch(base + path, { redirect: 'manual' });
const head = html => html.slice(0, html.indexOf('</head>'));
let browser;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }

  const french = await get('/fr/');
  assert.equal(french.status, 200);
  const frenchHtml = await french.text();
  assert.match(frenchHtml, /<html lang="fr" dir="ltr">/);
  assert.match(head(frenchHtml), /<title>Visit Galana — Une visite qui a du sens<\/title>/);
  assert.match(head(frenchHtml), /<meta name="description" content="Découvrez[^"]+Galana Farm/);
  console.log('PASS /fr/ declares French and translates the title and description');

  assert.match(await (await get('/')).text(), /<html lang="en" dir="ltr">/);
  for (const [from, to] of [['/en/', '/'], ['/en', '/'], ['/en/?book=galana', '/?book=galana'], ['/en/privacy?from=email', '/privacy?from=email'], ['/en//example.org', '/example.org'], ['/fr', '/fr/'], ['/fr?book=galana', '/fr/?book=galana']]) {
    const response = await get(from);
    assert.equal(response.status, 301, from);
    assert.equal(response.headers.get('location'), to, from);
  }
  console.log('PASS /en/ addresses and /fr redirect permanently, keeping the query string');

  for (const path of ['/ja/', '/ja', '/ja/privacy', '/xx/?book=galana', '/fr/admin', '/fr/admin/login', '/fr/decide?token=abc', '/fr/nowhere']) { const response = await get(path); assert.equal(response.status, 404, path); assert.equal(await response.text(), 'Page not found.', path); }
  assert.equal((await get('/admin/login')).status, 200);
  assert.match((await get('/admin')).headers.get('location') ?? '', /^\/admin\/login/);
  assert.match(await (await get('/decide?token=abc')).text(), /<html/); // the decision page (this link is unknown to it)
  assert.equal((await get('/fr/privacy')).status, 200);
  console.log('PASS unknown prefixes and prefixed staff pages are not found; staff pages work unprefixed');

  // Only languages with a catalogue are offered, so today that is English, Kiswahili, French, Spanish, German, Italian, Arabic, Hindi and Chinese, in the film's order.
  const links = html => [...head(html).matchAll(/<link rel="(alternate|canonical)"(?: hreflang="([^"]+)")? href="([^"]+)">/g)].map(([, rel, lang, href]) => `${rel} ${lang ?? '-'} ${href}`);
  const alternates = ['alternate en https://example.com/', 'alternate sw https://example.com/sw/', 'alternate fr https://example.com/fr/', 'alternate es https://example.com/es/', 'alternate de https://example.com/de/', 'alternate it https://example.com/it/', 'alternate ar https://example.com/ar/', 'alternate hi https://example.com/hi/', 'alternate zh https://example.com/zh/', 'alternate x-default https://example.com/'];
  assert.deepEqual(links(frenchHtml), ['canonical - https://example.com/fr/', ...alternates]);
  assert.deepEqual(links(await (await get('/?book=galana')).text()), ['canonical - https://example.com/', ...alternates]);
  assert.match(head(frenchHtml), /<meta property="og:url" content="https:\/\/example.com\/fr\/">/);
  console.log('PASS each language page lists every language version, x-default English, and its own canonical address');

  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  const page = await browser.newPage();
  const failed = [];
  page.on('response', response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });
  await page.goto(base + '/fr/');
  await page.waitForLoadState('networkidle');
  assert.deepEqual(failed, [], 'every stylesheet, script and photograph loads under /fr/');
  assert.equal(await page.locator('#hero-title').evaluate(el => getComputedStyle(el).fontFamily.startsWith('Manrope')), true, 'the site stylesheet applies');
  assert.equal(await page.locator('.khero img[fetchpriority]').evaluate(img => img.complete && img.naturalWidth > 0), true);
  assert.equal(await page.locator('[data-book="galana"]').getAttribute('href'), '#book');
  assert.equal(await page.locator('.footer-links a[href$="privacy"]').getAttribute('href'), '/fr/privacy');
  assert.equal(await page.locator('#booking-form').getAttribute('action'), '/fr/#book');
  assert.equal(await page.locator('.confirmation-close').getAttribute('href'), '/fr/#book');
  assert.equal(await page.locator('.privacy-note a').getAttribute('href'), '/fr/privacy');
  await page.locator('[data-book="galana"]').click();
  assert.equal(await page.locator('#booking-title').innerText(), 'Réservez votre journée à Galana.');
  await page.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  assert.equal(await page.locator('#full-name-error').innerText(), 'Veuillez saisir votre nom complet.');
  await page.locator('#full-name').fill('Camille Martin');
  await page.locator('#phone').fill('0712 345 678');
  await page.locator('#visit-date').fill('2099-05-01');
  assert.equal(await page.locator('#time-slot option[value="09:00"]').innerText(), '09:00');
  await page.locator('#time-slot').selectOption('09:00');
  await page.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  await page.locator('#confirmation-view').waitFor({ state: 'visible' });
  assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, '/fr/?confirmation=1');
  assert.equal(await page.locator('#confirmation-title').innerText(), 'Demande reçue.');
  assert.match(await page.locator('#confirmation-details').innerText(), /1 mai 2099/);
  assert.deepEqual(failed, []);
  console.log('PASS /fr/ shows the homepage and booking form in French and books a visit end to end');

  await page.goto(base + '/fr/?book=galana');
  await page.waitForFunction(() => document.activeElement?.id === 'full-name');
  await page.goto(base + '/');
  await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('#booking-form').getAttribute('action'), '/#book');
  assert.equal(await page.locator('#hero-title').evaluate(el => getComputedStyle(el).fontFamily.startsWith('Manrope')), true);
  assert.deepEqual(failed, []);
  console.log('PASS English keeps its unprefixed links');

  // On a 320px phone the longer languages (German has the longest words) wrap the hero tags instead of running
  // off the screen, and the booking section has no sideways scroll (the
  // paper ticket's tilt and punched notches hang over its edge on purpose; the words on it are checked).
  const phone = await browser.newPage({ viewport: { width: 320, height: 700 } });
  for (const language of ['sw', 'es', 'de', 'it']) {
    await phone.goto(`${base}/${language}/`);
    const pillars = await phone.locator('.khero-tags li').evaluateAll(items => items.map(li => Math.round(li.getBoundingClientRect().right)));
    assert.ok(Math.max(...pillars) <= 320 - 16, `${language} hero tags stay inside the page (${pillars})`);
    await phone.goto(`${base}/${language}/?book=galana`);
    assert.ok(await phone.locator('.book-inner').evaluate(book => [...book.querySelectorAll('*:not(svg *, .book-intro, .pass, .pass-stub)')].every(el => el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).overflowX !== 'visible' || !el.clientWidth) && document.documentElement.scrollWidth <= innerWidth), `${language} booking section fits a 320px phone`);
  }
  await phone.close();
  console.log('PASS Kiswahili, Spanish, German and Italian fit a 320px phone');
} finally {
  await browser?.close();
  server.kill();
  await rm(storage, { recursive: true, force: true });
}
