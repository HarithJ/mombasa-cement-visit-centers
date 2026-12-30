process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
// Feedback in the booking's language: a French booking's invitation links to /fr/feedback, which shows the form,
// its errors and its thank-you in French; the same private link without the prefix (as sent before) opens in English.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, execFileSync, spawnSync } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-feedback-language-'));
const database = join(storage, 'bookings.sqlite');
const origin = 'http://127.0.0.1:8157';
const env = { ...process.env, BOOKING_DB: database, BOOKING_SESSION_PATH: storage, BOOKING_EMAIL_ENABLED: '0', FEEDBACK_EMAIL_ENABLED: '1', BOOKING_SITE_URL: 'https://visits.example.com' };
const server = spawn('php', ['-S', '127.0.0.1:8157', '-t', 'public'], { env, stdio: 'ignore' });
const confirmLatest = () => execFileSync('php', ['tests/helpers/confirm-booking.php', database], { env, encoding: 'utf8' });
const worker = when => JSON.parse(execFileSync('php', ['tests/helpers/feedback-worker.php', database, String(Date.parse(when) / 1000), ''], { env, encoding: 'utf8' }));
const local = text => text.match(/https:\/\/visits\.example\.com\/\S+/)[0].replace('https://visits.example.com', origin);
let browser;
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  const page = await browser.newPage();
  async function book(prefix, email, overnight = false) {
    await page.goto(origin + prefix + '/?book=galana');
    await page.locator('#full-name').fill('Camille Martin'); await page.locator('#email').fill(email);
    await page.locator('#phone').fill('0712345678'); await page.locator('#visit-date').fill('2099-05-01');
    await page.locator('#time-slot').selectOption('11:00'); await page.locator('#attendees').fill('2');
    if (overnight) await page.locator('#overnight').check();
    await page.locator('[type=submit]').click(); await page.waitForURL(/confirmation=1/); confirmLatest();
  }
  await book('/fr', 'camille@example.com', true);
  const [invitation] = worker('2099-05-03T06:00:00Z').messages;
  assert.equal(invitation.payload.subject, 'Comment s’est passée votre visite à Galana Farm ?');
  const url = local(invitation.payload.text);
  assert.match(new URL(url).pathname, /^\/fr\/feedback$/);
  console.log('PASS a French booking gets a French invitation linking to /fr/feedback');

  await page.goto(url);
  assert.equal(await page.locator('html').getAttribute('lang'), 'fr');
  assert.equal(await page.title(), 'Votre avis sur la visite — Nyumba Group');
  await page.getByRole('heading', { name: 'Comment s’est passée votre visite ?' }).waitFor();
  assert.equal(await page.locator('.visit-context').innerText(), 'Galana Farm\n1 mai 2099 · Séjour d’une nuit');
  assert.equal(await page.locator('.privacy-note a').getAttribute('href'), '/fr/privacy');
  // The header language menu keeps the private token, so switching language stays on this form.
  const token = new URL(url).searchParams.get('token');
  assert.equal(await page.locator('.language-menu a[data-site-language=en]').getAttribute('href'), '/feedback?token=' + token);
  assert.equal(await page.locator('.language-menu a[aria-current=page]').getAttribute('href'), '/fr/feedback?token=' + token);
  // Like the homepage and privacy notice, the form names its language versions (absolute, as BOOKING_SITE_URL is
  // set), at the bare /feedback address: the private token never goes into a canonical or hreflang URL.
  const head = (await (await fetch(url)).text()).split('</head>')[0];
  const links = [...head.matchAll(/<link rel="(alternate|canonical)"(?: hreflang="([^"]+)")? href="([^"]+)">/g)].map(([, rel, lang, href]) => `${rel} ${lang ?? '-'} ${href}`);
  const site = 'https://visits.example.com';
  assert.deepEqual(links, [`canonical - ${site}/fr/feedback`, ...['en', 'sw', 'fr', 'es', 'de', 'it', 'ar', 'hi', 'zh'].map(code => `alternate ${code} ${site}${code === 'en' ? '' : '/' + code}/feedback`), `alternate x-default ${site}/feedback`]);
  assert.ok(!head.includes(token), 'the token is not in the head');
  console.log('PASS the feedback form lists its language versions without the private token');
  const expired = await page.request.post(url, { form: { csrf: 'wrong', attendance: 'attended', rating: '5' } });
  assert.equal(expired.status(), 403);
  assert.match(await expired.text(), /Votre formulaire a expiré\./);
  await page.getByLabel('Je suis venu', { exact: true }).check();
  await page.getByRole('button', { name: 'Envoyer mon avis', exact: true }).click();
  assert.equal(await page.locator('.error-summary').innerText(), 'Merci de vérifier vos réponses.\nChoisissez une note de 1 à 5.');
  assert.equal(new URL(page.url()).pathname, '/fr/feedback');
  await page.getByLabel('4 étoiles', { exact: true }).check();
  await page.getByLabel('Qu’avez-vous apprécié ?').fill('La visite des champs.');
  await page.getByRole('button', { name: 'Envoyer mon avis', exact: true }).click();
  await page.getByRole('heading', { name: 'Merci pour votre avis.' }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/fr/feedback');
  console.log('PASS the French form, its errors and its thank-you are French');

  // The address decides: the unprefixed link (as sent before languages) opens in English, even for a French booking.
  await page.goto(url.replace('/fr/feedback', '/feedback'));
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.getByRole('heading', { name: 'Thank you for your feedback.' }).waitFor();
  // Arabic reads right to left.
  await page.goto(url.replace('/fr/feedback', '/ar/feedback'));
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  await page.getByRole('heading', { name: 'شكرًا لك على تقييمك.' }).waitFor();
  const missing = await page.goto(origin + '/fr/feedback?token=' + '0'.repeat(64));
  assert.equal(missing.status(), 404);
  await page.getByRole('heading', { name: 'Formulaire indisponible.' }).waitFor();
  await book('', 'english@example.com');
  const english = local(worker('2099-05-02T06:00:00Z').messages[0].payload.text);
  assert.match(new URL(english).pathname, /^\/feedback$/);
  await page.goto(english);
  assert.equal(await page.locator('.visit-context').innerText(), 'Galana Farm\n1 May 2099');
  await page.getByRole('button', { name: 'Send feedback', exact: true }).click();
  assert.match(await page.locator('.error-summary').innerText(), /Please tell us whether you attended\./);
  console.log('PASS unprefixed feedback links open in English');

  // The language menu fits the feedback header on a small phone.
  const phone = await browser.newPage({ viewport: { width: 320, height: 700 } });
  await phone.goto(url);
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at 320px');
  const summary = await phone.locator('.language-menu summary').boundingBox();
  const logo = await phone.locator('.feedback-header img').boundingBox();
  assert.ok(summary.height >= 44 && summary.x >= logo.x + logo.width, 'menu target is 44px and beside the logo');
  await phone.close();
  console.log('PASS the feedback header language menu');

  // The design preview's browser-only checks use the page's language too.
  const render = spawnSync('php', ['-r', `$siteLanguage = 'fr'; $sitePath = '/feedback'; $_SERVER['QUERY_STRING'] = ''; require_once 'src/Translator.php'; require_once 'src/SiteLanguage.php'; $siteText = new Translator($siteLanguage); $uiVersion = 'v3'; $preview = true; $unavailable = false; $errors = []; $input = []; $csrf = ''; $invitation = ['destination' => 'galana', 'visit_date' => '2099-05-01', 'overnight' => 0, 'submitted_at' => null]; require 'src/views/feedback.php';`], { encoding: 'utf8' });
  assert.equal(render.status, 0, render.stderr);
  await page.route(origin + '/preview/feedback/', route => route.fulfill({ contentType: 'text/html', body: render.stdout }));
  await page.goto(origin + '/preview/feedback/');
  await page.getByRole('button', { name: 'Essayer l’envoi' }).click();
  assert.equal(await page.locator('#attendance-error').innerText(), 'Dites-nous si vous êtes venu ou non.');
  await page.getByLabel('Je suis venu', { exact: true }).check();
  await page.getByRole('button', { name: 'Essayer l’envoi' }).click();
  assert.equal(await page.locator('#rating-error').innerText(), 'Choisissez une note de 1 à 5.');
  await page.getByLabel('5 étoiles', { exact: true }).check();
  await page.getByRole('button', { name: 'Essayer l’envoi' }).click();
  await page.getByRole('heading', { name: 'Merci de l’avoir essayé.' }).waitFor();
  console.log('PASS the French design preview checks answers in French');
} finally { await browser?.close(); server.kill(); await rm(storage, { recursive: true, force: true }); }
