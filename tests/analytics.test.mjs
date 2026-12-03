import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
// Analytics (src/Analytics.php, public/assets/analytics.js) with a fake Umami tracker that records every call,
// so the test never talks to a real analytics server.
const port=8091, origin=`http://127.0.0.1:${port}`, url=`${origin}/`, offPort=8092;
const websiteId='e6b79608-c898-4d31-aeaa-0ce1efa1b9ce';
const storage=await mkdtemp(join(tmpdir(),'analytics-'));
const db=join(storage,'bookings.sqlite');
const env={...process.env,BRAND_INTRO_ENABLED:'1',BRAND_VIDEO_BASE_URL:`${origin}/test-films`,BOOKING_DB:db,BOOKING_SESSION_PATH:storage,BOOKING_EMAIL_ENABLED:'0',FEEDBACK_EMAIL_ENABLED:'0'};
const server=spawn('php',['-S',`127.0.0.1:${port}`,'-t','public'],{env:{...env,UMAMI_WEBSITE_ID:websiteId},stdio:'ignore'});
const offServer=spawn('php',['-S',`127.0.0.1:${offPort}`,'-t','public'],{env:{...env,UMAMI_WEBSITE_ID:''},stdio:'ignore'});
const waitFor=async address=>{for(let i=0;i<40;i++){try{await fetch(address);return;}catch{}await new Promise(r=>setTimeout(r,100));}};
// Stands in for Umami's script.js: keeps the distinct ID it started with and every call made to it.
const fakeTracker=`window.__umami={config:JSON.parse(JSON.stringify(window.umamiConfig||{})),website:document.currentScript.dataset.websiteId,calls:[]};
const record=call=>{window.__umami.calls.push(call);const log=JSON.parse(sessionStorage.getItem('fake-umami-log')||'[]');log.push(call);sessionStorage.setItem('fake-umami-log',JSON.stringify(log));};
window.umami={track:(name,data)=>{record(['track',name,data]);return Promise.resolve();},identify:data=>{record(['identify',data]);return Promise.resolve();}};`;
// Every call in this tab so far, including from pages it has left.
const history=page=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('fake-umami-log')||'[]'));
const calls=page=>page.evaluate(()=>window.__umami?.calls||[]);
const events=async page=>(await calls(page)).filter(c=>c[0]==='track').map(c=>c[1]);
const event=async (page,name)=>(await calls(page)).find(c=>c[0]==='track'&&c[1]===name)?.[2];
const settle=()=>new Promise(r=>setTimeout(r,150));
let browser;
try {
 await waitFor(url);await waitFor(`http://127.0.0.1:${offPort}/`);
 browser=await chromium.launch({executablePath:process.env.UI_BROWSER_PATH});
 const context=await browser.newContext({viewport:{width:1280,height:900},locale:'en-US'});
 context.setDefaultTimeout(6000);
 await context.route('**/insights/script.js',route=>route.fulfill({contentType:'application/javascript',body:fakeTracker}));
 // Hold the film's download open so the test does not depend on video codecs.
 await context.route('**/test-films/**',()=>{});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.locator('#brand-intro').waitFor({state:'visible'});
 await page.waitForFunction(()=>window.__umami);
 assert.equal(await page.evaluate(()=>window.__umami.website),websiteId,'the tracker gets the website ID');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('visit-analytics-id')));
 assert.match(saved.id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,'the browser gets a random ID');
 const days=(saved.expires-Date.now())/86400000;
 assert.ok(days>89.9&&days<=90,'the ID is kept for 90 days');
 assert.equal(await page.evaluate(()=>window.__umami.config.distinctId),saved.id,'Umami starts with the ID as the distinct ID');
 await settle();
 assert.equal((await event(page,'film-shown'))?.suggested,'en','events from before the tracker loaded are delivered');
 console.log('PASS each browser gets a random 90-day ID that Umami uses from the first page view');

 await page.getByRole('button',{name:'Kiswahili'}).click();
 assert.deepEqual(await event(page,'film-language-chosen'),{language:'sw',seconds:0,suggested:false});
 await page.locator('.brand-intro-sound').click();
 await page.locator('.brand-intro-sound').click();
 assert.ok((await events(page)).includes('film-muted')&&(await events(page)).includes('film-unmuted'),'muting and unmuting are recorded');
 const video=page.locator('#brand-intro video');
 await video.evaluate(v=>{Object.defineProperty(v,'duration',{value:60});Object.defineProperty(v,'currentTime',{value:31,writable:true});v.dispatchEvent(new Event('timeupdate'));v.dispatchEvent(new Event('timeupdate'));});
 assert.deepEqual((await calls(page)).filter(c=>c[1]==='film-progress').map(c=>c[2].percent),[25,50],'each quarter watched is recorded once');
 await video.evaluate(v=>{v.currentTime=60;v.dispatchEvent(new Event('ended'));});
 await page.waitForURL(`${url}sw/`);
 console.log('PASS the film records the language chosen, sound changes and how far it was watched');

 await page.waitForFunction(()=>window.__umami);
 assert.equal(await page.evaluate(()=>window.__umami.config.distinctId),saved.id,'the same browser keeps its ID on the next page');
 await page.locator('.explorer-button').click();
 await settle();
 assert.deepEqual(await event(page,'explore-click'),{place:'hero'});
 await page.locator('[data-book="galana"]').click();
 assert.deepEqual(await event(page,'booking-open'),{destination:'galana',via:'button'});
 await page.locator('#full-name').fill('Alex Mwangi');
 await page.locator('#phone').fill('0712 345 678'); await page.locator('#email').fill('visitor@example.com');
 await page.locator('#visit-date').fill('2099-01-15');
 await page.locator('#time-slot').selectOption('11:00');
 await page.locator('#attendees').fill('4');
 await Promise.all([page.waitForURL(/confirmation=1/),page.locator('.submit-button').click()]);
 assert.deepEqual((await history(page)).find(c=>c[1]==='booking-submit')[2],{destination:'galana',attendees:4},'a submitted booking is recorded with its size only');
 await page.waitForFunction(()=>window.__umami?.calls.some(c=>c[1]==='booking-confirmed'));
 const reference=(await page.locator('.reference-label strong').innerText()).trim();
 assert.deepEqual(await event(page,'booking-confirmed'),{booking_reference:reference,destination:'galana'});
 assert.deepEqual((await calls(page)).find(c=>c[0]==='identify')[1],{booking_reference:reference},'the booking reference is attached to this browser');
 const sent=JSON.stringify(await calls(page));
 for(const typed of ['Alex','Mwangi','0712','345 678','visitor@example.com']) assert.ok(!sent.includes(typed),`nothing typed is sent (${typed})`);
 await page.reload();
 await page.waitForFunction(()=>window.__umami);await settle();
 assert.equal((await events(page)).filter(n=>n==='booking-confirmed').length,0,'reloading the confirmation does not count the booking again');
 console.log('PASS bookings record opening, submitting and the confirmed reference, never what was typed');

 await page.goto(`${origin}/fr/`);
 await page.waitForFunction(()=>window.__umami);
 await page.getByRole('button',{name:'Français'}).click();
 await page.locator('#brand-intro video').evaluate(v=>v.dispatchEvent(new Event('ended')));
 await page.locator('#brand-intro').waitFor({state:'detached'});
 await page.locator('.language-menu summary').click();
 await Promise.all([page.waitForURL(`${origin}/de/`),page.locator('.language-menu a[data-site-language="de"]').click()]);
 assert.deepEqual((await history(page)).find(c=>c[1]==='language-switched')[2],{from:'fr',to:'de'});
 console.log('PASS switching language from the header menu is recorded');

 await page.goto(`${origin}/privacy`);
 await page.waitForFunction(()=>window.__umami);
 assert.match(await page.locator('#analytics + p').innerText(),/random ID for 90 days.*booking reference/s,'the privacy notice describes the analytics');
 assert.doesNotMatch(await page.locator('main').innerText(),/do not use analytics/,'the notice no longer says there are no analytics');
 for(const path of ['/feedback?token=private-token','/decide?token=private-token','/admin/login']) {
  const html=await (await fetch(origin+path)).text();
  assert.ok(!html.includes('analytics.js')&&!html.includes('/insights/'),`${path} is never tracked`);
 }
 console.log('PASS the privacy notice is tracked and explains it; feedback, decision and admin pages are not');

 const user=spawnSync('php',['tests/helpers/seed-user.php',db,'Olive Operator','operator@example.test','admin','test-password'],{encoding:'utf8'});
 assert.equal(user.status,0,user.stderr);
 const staff=await browser.newContext({javaScriptEnabled:false});
 staff.setDefaultTimeout(6000);
 const staffPage=await staff.newPage();
 await staffPage.goto(`${origin}/admin/login`);
 await staffPage.getByLabel('Email').fill('operator@example.test');
 await staffPage.getByLabel('Password',{exact:true}).fill('test-password');
 await staffPage.getByRole('button',{name:'Sign in'}).click();
 await staffPage.getByRole('heading',{name:'Bookings',exact:true}).waitFor();
 const marker=(await staff.cookies()).find(c=>c.name==='visit_staff');
 assert.ok(marker&&marker.httpOnly&&marker.path==='/'&&marker.expires*1000>Date.now()+399*86400000,'signing in marks the browser as staff for 400 days');
 await staff.clearCookies({name:'nyumba_admin'});
 const staffHome=await (await staffPage.request.get(url)).text();
 assert.ok(!staffHome.includes('analytics.js'),'a staff browser is not tracked, even after signing out');
 await staff.close();
 console.log('PASS browsers that have signed in to the admin are not counted');

 const offHome=await (await fetch(`http://127.0.0.1:${offPort}/`)).text();
 assert.ok(!offHome.includes('analytics.js')&&!offHome.includes('/insights/'),'without a website ID nothing is tracked');
 const down=await browser.newContext();
 await down.route('**/insights/script.js',route=>route.abort());
 await down.route('**/test-films/**',()=>{});
 const downPage=await down.newPage();
 const downErrors=[];downPage.on('pageerror',e=>downErrors.push(e.message));
 await downPage.goto(url);
 await downPage.getByRole('button',{name:'English'}).click();
 assert.ok(await downPage.locator('#brand-intro video').evaluate(v=>!v.paused),'the film plays when analytics cannot be reached');
 assert.deepEqual(downErrors,[]);
 await down.close();
 console.log('PASS the site works the same when analytics is off or unreachable');
 assert.deepEqual(errors,[]);
} finally {
 await browser?.close();server.kill();offServer.kill();await rm(storage,{recursive:true,force:true});
}
