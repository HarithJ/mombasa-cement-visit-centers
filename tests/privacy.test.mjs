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
  assert.equal(await page.locator('.feedback-header a').getAttribute('href'), '/');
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
  assert.equal(await page.locator('.feedback-header a').getAttribute('href'), '/fr/');
  console.log('PASS /fr/privacy shows the notice in French and links back to the French homepage');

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
