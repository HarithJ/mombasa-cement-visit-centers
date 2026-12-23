process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
import assert from 'node:assert/strict';
import {mkdtemp, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const storage=await mkdtemp(join(tmpdir(),'nyumba-contacts-'));
const origin='http://127.0.0.1:8094';
const server=spawn('php',['-S','127.0.0.1:8094','-t','public'],{env:{...process.env,BOOKING_DB:join(storage,'bookings.sqlite'),BOOKING_SESSION_PATH:storage},stdio:'ignore'});
let browser;
try {
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok)break;}catch{} await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({executablePath:process.env.UI_BROWSER_PATH});
 const combined=await access('src/views/v1.php').then(()=>true,()=>false);
 const expected={galana:['pravin.kerai@nyumbagri.com','jangabriel@nyumbagri.com','giles@nyumba.com']};
 for(const route of combined?['/v1','/v2','/v3']:['/']) for(const javaScriptEnabled of [true,false]) {
 const context=await browser.newContext({javaScriptEnabled,viewport:{width:390,height:844}});
 const page=await context.newPage();
 for(const [destination,emails] of Object.entries(expected)) {
  await page.goto(`${origin}${route}?book=${destination}`);
  // Getting there: the drawn map with its credit and both ways in, no third-party embed, and Google Maps as a link.
  const there=page.locator('#getting-there');
  assert.equal(await there.locator('svg.map-svg').count(),1);
  assert.equal(await page.locator('iframe').count(),0);
  assert.match(await there.locator('.map-card figcaption').innerText(),/OpenStreetMap contributors/);
  assert.match(await there.getByRole('link',{name:/Google Maps/}).getAttribute('href'),/^https:\/\/maps\.app\.goo\.gl\//);
  assert.match(await there.locator('#kroute-fly').innerText(),/Malindi Airport/);
  if(javaScriptEnabled) await there.getByRole('tab',{name:'Drive from Mombasa'}).click();
  if(javaScriptEnabled) assert.match(await there.locator('#kroute-drive').innerText(),/Mombasa → Malindi/);
  // FAQ: the whole team by email, and only the public phone number.
  await page.locator('.kfaq-head').click();
  const listed=page.locator('#questions .team');
  assert.deepEqual(await listed.locator('strong').allInnerTexts(),['Pravin Kerai','Jaco Coertze','Giles Littlewood']);
  assert.deepEqual(await listed.locator('a[href^="mailto:"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),emails.map(e=>'mailto:'+e));
  assert.deepEqual(await listed.locator('a[href^="tel:"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['tel:+254790225592']);
  for(const hidden of ['706093132','706 093132','728999990','728 999990']) assert.ok(!(await page.content()).includes(hidden),'the other numbers are nowhere on the page');
  await page.locator('#full-name').fill('Contact Test');
  await page.locator('#phone').fill('0712345678'); await page.locator('#email').fill('visitor@example.com');
  assert.equal(await page.locator('#email').getAttribute('required'),null);
  await page.locator('#visit-date').fill('2099-05-01');
  await page.locator('#time-slot').selectOption('11:00');
  await page.locator('#attendees').fill('1');
  await page.locator('[type=submit]').click();
  await page.waitForURL(/confirmation=1/);
  assert.match(await page.locator('#confirmation-details').innerText(), /visitor@example.com/);
  const team=page.locator('[data-contact-destination]:visible');
  assert.equal(await team.count(),1);
  assert.equal(await team.getAttribute('data-contact-destination'),destination);
  assert.deepEqual(await team.locator('a[href^="mailto:"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),emails.map(e=>'mailto:'+e));
  assert.deepEqual(await team.locator('a[href^="tel:"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['tel:+254790225592'],'only the public phone number is shown');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 console.log(`PASS ${route}: Galana Farm map, FAQ and booking contacts, JS=${javaScriptEnabled}`);
 await context.close();
 }
} finally {await browser?.close();server.kill();await rm(storage,{recursive:true,force:true});}
