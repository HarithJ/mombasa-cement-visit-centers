process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs (one server below turns it on).
// Booking language: a booking takes the language of the address it was made on, never a posted field.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage = await mkdtemp(join(tmpdir(), 'nyumba-booking-language-'));
const database = join(storage, 'bookings.sqlite');
const base = 'http://127.0.0.1:8151';
const filmBase = 'http://127.0.0.1:8152';
const env = { ...process.env, BOOKING_DB: database, BOOKING_SESSION_PATH: storage, BOOKING_EMAIL_ENABLED: '0', FEEDBACK_EMAIL_ENABLED: '0', BOOKING_SMS_ENABLED: '0' };
const servers = [
  spawn('php', ['-S', '127.0.0.1:8151', '-t', 'public'], { env, stdio: 'ignore' }),
  spawn('php', ['-S', '127.0.0.1:8152', '-t', 'public'], { env: { ...env, BRAND_INTRO_ENABLED: '1' }, stdio: 'ignore' }),
];
const php = (code, ...args) => { const result = spawnSync('php', ['-r', code, ...args], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr); return result.stdout; };
const records = () => JSON.parse(php('$db=new PDO("sqlite:".$argv[1]); echo json_encode($db->query("SELECT * FROM bookings ORDER BY id")->fetchAll(PDO::FETCH_ASSOC));', database));
let browser;
try {
  for (const origin of [base, filmBase]) for (let i = 0; i < 50; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  // A booking made before booking languages existed reads as English.
  php(`require 'src/BookingStore.php'; $db = BookingStore::connect($argv[1]); $db->exec("DELETE FROM schema_migrations WHERE version='023-booking-language.sql'"); $db->exec('ALTER TABLE bookings DROP COLUMN language'); $db->exec("INSERT INTO bookings(reference, submission_token, full_name, phone, destination, visit_date, booked_time, attendees, status, created_at) VALUES ('NY-LEGACY', 'legacy', 'Old Visitor', '+254712345678', 'galana', '2099-04-01', '09:00', 2, 'confirmed', '2026-01-01T00:00:00Z')"); new BookingStore($argv[1]);`, database);
  assert.equal(records()[0].language, 'en');
  console.log('PASS the migration adds the booking language and existing bookings read as English');

  browser = await chromium.launch({ executablePath: process.env.UI_BROWSER_PATH });
  // Without JavaScript the server's own errors and confirmation show, so this checks the PHP side.
  const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await plain.goto(base + '/fr/?book=galana');
  await plain.locator('#full-name').fill('Camille Martin');
  await plain.locator('#phone').fill('12');
  await plain.locator('#visit-date').fill('2099-05-01');
  await plain.locator('#time-slot').selectOption('09:00');
  // A tampered language field is ignored: only the address decides.
  await plain.locator('#booking-form').evaluate(form => { for (const name of ['language', 'siteLanguage']) form.insertAdjacentHTML('beforeend', `<input type="hidden" name="${name}" value="de">`); form.noValidate = true; });
  await plain.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  assert.equal(new URL(plain.url()).pathname, '/fr/');
  assert.equal(await plain.locator('#phone-error').innerText(), 'Saisissez un numéro de téléphone de 7 à 15 chiffres, avec éventuellement +, des espaces, des parenthèses ou des tirets.');
  assert.equal(await plain.locator('#full-name').inputValue(), 'Camille Martin');
  assert.equal(await plain.locator('#visit-date').inputValue(), '2099-05-01');
  assert.equal(await plain.locator('#time-slot').inputValue(), '09:00');
  assert.equal(await plain.locator('#time-slot option[value="09:00"]').innerText(), '09:00');
  console.log('PASS errors on /fr/ are French and keep the entered values');
  await plain.locator('#phone').fill('0712 345 678');
  await plain.locator('#booking-form').evaluate(form => { form.noValidate = true; });
  await plain.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  assert.equal(new URL(plain.url()).pathname + new URL(plain.url()).search, '/fr/?confirmation=1');
  assert.equal(await plain.locator('#confirmation-title').innerText(), 'Demande reçue.');
  const details = await plain.locator('#confirmation-details').innerText();
  assert.match(details, /Date de la visite\s+1 mai 2099/);
  assert.match(details, /09:00 \(Africa\/Nairobi\)/);
  assert.doesNotMatch(details, /2099-05-01/);
  assert.equal(records()[1].language, 'fr');
  console.log('PASS a booking made on /fr/ shows a French confirmation and is stored as French, whatever was posted');

  // With JavaScript, the browser's checks and the confirmation it draws are French too.
  const page = await browser.newPage();
  await page.goto(base + '/fr/?book=galana');
  await page.locator('#full-name').fill('Lucien Petit');
  await page.locator('#phone').fill('0712 345 679');
  await page.locator('#visit-date').fill('2099-12-14');
  await page.locator('#time-slot').selectOption('11:00');
  await page.locator('#attendees').fill('0');
  await page.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  assert.notEqual(await page.locator('#attendees-error').innerText(), '');
  assert.doesNotMatch(await page.locator('#booking-form').innerText(), /Please|Enter a/);
  await page.locator('#attendees').fill('3');
  await page.getByRole('button', { name: 'Réserver ma visite', exact: true }).click();
  await page.locator('#confirmation-view').waitFor({ state: 'visible' });
  assert.match(await page.locator('#confirmation-details').innerText(), /14 décembre 2099/);
  assert.equal(records()[2].language, 'fr');

  // An English booking stays English.
  await page.goto(base + '/?book=galana');
  await page.locator('#full-name').fill('Alex Mwangi');
  await page.locator('#phone').fill('0712 345 670');
  await page.locator('#visit-date').fill('2099-05-02');
  await page.locator('#time-slot').selectOption('09:00');
  await page.getByRole('button', { name: 'Book my visit', exact: true }).click();
  await page.locator('#confirmation-view').waitFor({ state: 'visible' });
  assert.match(await page.locator('#confirmation-details').innerText(), /2 May 2099/);
  assert.equal(records()[3].language, 'en');
  console.log('PASS the JavaScript booking flow on /fr/ is French, and English bookings are stored as English');

  // The brand film still stays out of the way of the booking link and confirmation in every language.
  for (const path of ['/fr/', '/']) assert.match(await (await fetch(filmBase + path)).text(), /brand-intro\.js/, path);
  for (const path of ['/fr/?book=galana', '/fr/?confirmation=1', '/?book=galana', '/?confirmation=1']) assert.doesNotMatch(await (await fetch(filmBase + path)).text(), /brand-intro\.js/, path);
  console.log('PASS the brand film skips booking-link and confirmation pages in French and English');

  // Staff see each booking's language in the list, the detail page and the CSV.
  const user = spawnSync('php', ['tests/helpers/seed-user.php', database, 'Olive Operator', 'operator@example.test', 'admin', 'test-password'], { encoding: 'utf8' });
  assert.equal(user.status, 0, user.stderr);
  const admin = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await admin.goto(base + '/admin/login');
  await admin.getByLabel('Email').fill('operator@example.test');
  await admin.getByLabel('Password', { exact: true }).fill('test-password');
  await admin.getByRole('button', { name: 'Sign in' }).click();
  const rowText = async name => admin.locator('tbody tr', { hasText: name }).innerText();
  assert.match(await admin.locator('thead').innerText(), /Language/i);
  assert.match(await rowText('Camille Martin'), /French/);
  assert.match(await rowText('Alex Mwangi'), /English/);
  assert.match(await rowText('Old Visitor'), /English/);
  await admin.locator('tbody tr', { hasText: 'Camille Martin' }).locator('a').first().click();
  assert.match(await admin.locator('main').innerText(), /Language\s+French/i);
  const csv = (await (await admin.request.get(base + '/admin/bookings.csv')).text()).trim().split('\n');
  const header = csv[0].replace(/^﻿/, '').split(',').map(cell => cell.replace(/"/g, ''));
  const column = header.indexOf('Language');
  assert.ok(column >= 0, csv[0]);
  const languageOf = name => csv.find(line => line.includes(name)).split(',')[column].replace(/"/g, '');
  assert.equal(languageOf('Camille Martin'), 'French');
  assert.equal(languageOf('Old Visitor'), 'English');
  console.log('PASS admin list, detail and CSV show the booking language');
} finally {
  await browser?.close();
  for (const server of servers) server.kill();
  await rm(storage, { recursive: true, force: true });
}
