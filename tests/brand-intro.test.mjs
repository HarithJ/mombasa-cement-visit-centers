import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const port=8089, url=`http://127.0.0.1:${port}/`;
// Serve the films from a fake address so the test never depends on Google Cloud Storage.
const films=`http://127.0.0.1:${port}/test-films`;
// Bookings made by this test go to a throwaway database.
const storage=await mkdtemp(join(tmpdir(),'brand-intro-'));
const server=spawn('php',['-S',`127.0.0.1:${port}`,'-t','public'],{env:{...process.env,BRAND_INTRO_ENABLED:'1',BRAND_VIDEO_BASE_URL:films,BOOKING_DB:join(storage,'bookings.sqlite'),BOOKING_SESSION_PATH:storage},stdio:'ignore'});
const defaultPort=8088;
const defaultServer=spawn('php',['-S',`127.0.0.1:${defaultPort}`,'-t','public'],{env:{...process.env,BRAND_INTRO_ENABLED:'1',BRAND_VIDEO_BASE_URL:''},stdio:'ignore'});
let browser;
// Hold the film's download open so the test does not depend on the browser's video codecs.
const holdFilm=page=>page.route('**/test-films/**',()=>{});
const waitFor=async address=>{for(let i=0;i<40;i++){try{await fetch(address);return;}catch{}await new Promise(r=>setTimeout(r,100));}};
// Like a real browser: refuse sound until the visitor has interacted with the page.
const soundPolicy=()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.muted&&!navigator.userActivation.isActive)return Promise.reject(new DOMException('blocked','NotAllowedError'));play.call(this).catch(()=>{});return Promise.resolve();};};
const open=async(options={},init=soundPolicy)=>{
 const context=await browser.newContext(options);const page=await context.newPage();page.setDefaultTimeout(6000);
 if(init)await page.addInitScript(init);await holdFilm(page);await page.goto(url);
 await page.locator('#brand-intro').waitFor({state:'visible'});
 return {context,page};
};
const suggested=page=>page.locator('.brand-intro-languages .is-suggested').innerText();
try {
 await waitFor(url);await waitFor(`http://127.0.0.1:${defaultPort}/`);
 browser=await chromium.launch({executablePath:process.env.UI_BROWSER_PATH});

 const {context,page}=await open({viewport:{width:390,height:844},locale:'en-US'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const intro=page.locator('#brand-intro'), video=page.locator('#brand-intro video');
 const languages=page.locator('.brand-intro-languages button');
 assert.deepEqual(await languages.allInnerTexts(),['English','Kiswahili','Français','Español','Deutsch','Italiano','العربية','हिन्दी','中文'],'each language is named in its own words');
 assert.equal(await suggested(page),'English','an English browser is offered the English film');
 assert.ok(await languages.first().evaluate(b=>b===document.activeElement),'the suggested language has focus');
 assert.ok(await video.evaluate(v=>v.paused),'the film waits for the visitor to choose');
 assert.ok(await video.evaluate((v,films)=>v.src===`${films}/brand-video-en-v1.mp4`,films),'the suggested film starts downloading from the film storage');
 assert.equal(await page.locator('.brand-intro-sound').isVisible(),false,'there is no speaker button before the film plays');
 assert.equal(await video.getAttribute('controls'),null,'the film has no controls to skip with');
 assert.equal(await page.locator('#brand-intro button:not([data-language]):not(.brand-intro-sound)').count(),0,'there is no close or skip button');
 assert.ok(await page.locator('.brand-intro-choose').evaluate(c=>{const r=c.getBoundingClientRect(),s=c.parentElement.getBoundingClientRect();return [...c.querySelectorAll('button')].every(b=>{const x=b.getBoundingClientRect();return x.top>=s.top&&x.bottom<=s.bottom;})&&r.height<=s.height;}),'the language choices fit inside the film window on a phone');
 assert.ok(await page.locator('main').evaluate(m=>m.inert),'the page behind the film cannot be used');
 await page.keyboard.press('Escape');
 await page.mouse.click(10,10);
 assert.ok(await intro.isVisible(),'Escape and clicks outside do not skip the film');
 console.log('PASS a new visit asks which language to play the film in, suggesting the browser language');

 await page.getByRole('button',{name:'Kiswahili'}).click();
 assert.ok(await video.evaluate((v,films)=>v.src===`${films}/brand-video-sw-v1.mp4`&&!v.muted&&!v.paused,films),'the chosen dub plays with sound');
 assert.equal(await page.locator('.brand-intro-choose').isVisible(),false,'the choices make way for the film');
 const sound=page.locator('.brand-intro-sound');
 assert.equal(await sound.getAttribute('aria-label'),'Mute the film');
 assert.equal((await sound.innerText()).trim(),'','the sound button is an icon only');
 await sound.click();
 assert.ok(await video.evaluate(v=>v.muted),'the visitor can mute the film');
 assert.equal(await sound.getAttribute('aria-label'),'Unmute the film');
 await sound.click();
 assert.equal(await video.evaluate(v=>v.muted),false,'the visitor can unmute the film');
 assert.ok(await page.locator('.brand-intro-player').evaluate(p=>p.getBoundingClientRect().width<innerWidth),'the film plays in a window, not full screen');
 await page.keyboard.press('Escape');
 assert.ok(await intro.isVisible(),'Escape does not skip a playing film');
 await video.evaluate(v=>v.dispatchEvent(new Event('ended')));
 assert.equal(await page.locator('main').evaluate(m=>m.inert),false,'the page is usable as soon as the film ends');
 assert.ok(await intro.evaluate(i=>i.classList.contains('is-leaving')),'the film fades into the page');
 await intro.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('brand-intro-active')),false);
 console.log('PASS the chosen dub plays with sound in a browser that refuses sound before a click, cannot be skipped, and fades into the page');

 await page.reload();
 await intro.waitFor({state:'visible'});
 assert.equal(await suggested(page),'Kiswahili','the language chosen last time is suggested');
 assert.ok(await video.evaluate((v,films)=>v.src===`${films}/brand-video-sw-v1.mp4`,films));
 await page.keyboard.press('Escape');
 await page.waitForTimeout(300);
 assert.ok(await intro.isVisible()&&await page.locator('main').evaluate(m=>m.inert),'having watched it, the visitor still cannot skip it after a reload');
 assert.deepEqual(errors,[]);
 console.log('PASS the film asks again on reload, suggesting the language chosen last time');
 await context.close();

 const hindi=await open({locale:'hi-IN'});
 assert.equal(await suggested(hindi.page),'हिन्दी','a Hindi browser is offered the Hindi film');
 await hindi.context.close();
 const arabic=await open({locale:'ar-EG'});
 assert.equal(await suggested(arabic.page),'العربية','an Arabic browser is offered the Arabic film');
 assert.equal(await arabic.page.locator('.brand-intro-languages [lang=ar]').evaluate(b=>getComputedStyle(b).direction),'rtl','the Arabic name is laid out right to left');
 await arabic.context.close();
 const other=await open({locale:'ja-JP'});
 assert.equal(await suggested(other.page),'English','a browser in a language without a dub is offered English');
 await other.context.close();
 console.log('PASS the suggestion follows the browser language, falling back to English');

 // If a browser refuses to play even after the click, the choices come back for another try.
 const refused=await open({},()=>{HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('blocked','NotAllowedError'));};});
 await refused.page.getByRole('button',{name:'中文'}).click();
 await refused.page.locator('.brand-intro-choose').waitFor({state:'visible'});
 assert.equal(await suggested(refused.page),'中文','the language just chosen stays selected');
 assert.equal(await refused.page.locator('.brand-intro-sound').isVisible(),false);
 console.log('PASS when the browser refuses to play, the visitor can choose again');
 await refused.context.close();

 // A download that fails before the visitor chooses (for example a broken cached copy) keeps the choices up;
 // the click starts a fresh download.
 const early=await browser.newContext();const earlyPage=await early.newPage();earlyPage.setDefaultTimeout(6000);
 await earlyPage.addInitScript(soundPolicy);
 await earlyPage.route('**/test-films/**',route=>route.abort());
 await earlyPage.goto(url);
 await earlyPage.waitForFunction(()=>document.querySelector('#brand-intro video')?.error);
 await earlyPage.waitForTimeout(300);
 assert.ok(await earlyPage.locator('.brand-intro-choose').isVisible(),'a failed early download does not close the choices');
 await earlyPage.unroute('**/test-films/**');await holdFilm(earlyPage);
 await earlyPage.getByRole('button',{name:'English'}).click();
 assert.ok(await earlyPage.locator('#brand-intro video').evaluate((v,films)=>v.src===`${films}/brand-video-en-v1.mp4?retry=0`&&!v.muted,films),'the click downloads the film afresh and plays it with sound');
 assert.ok(await earlyPage.locator('#brand-intro').isVisible());
 console.log('PASS a download that fails before the visitor chooses is retried when they choose');
 await early.close();

 // A retry starts a new download, which cancels the play request still waiting on the old one (an AbortError).
 // That is not the browser refusing to play, so the choices must not come back. Uses the browser's real play().
 const stuck=await browser.newContext();const stuckPage=await stuck.newPage();stuckPage.setDefaultTimeout(6000);
 await holdFilm(stuckPage);await stuckPage.goto(url);
 await stuckPage.locator('#brand-intro').waitFor({state:'visible'});
 await stuckPage.getByRole('button',{name:'English'}).click();
 await stuckPage.waitForFunction(()=>document.querySelector('#brand-intro video').getAttribute('src').endsWith('?retry=1'),null,{timeout:15000});
 await stuckPage.waitForTimeout(500);
 assert.equal(await stuckPage.locator('.brand-intro-choose').isVisible(),false,'a retry does not bring the choices back');
 assert.ok(await stuckPage.locator('#brand-intro').isVisible());
 console.log('PASS a stalled film is retried without asking for the language again');
 await stuck.close();

 const broken=await browser.newContext();const brokenPage=await broken.newPage();brokenPage.setDefaultTimeout(6000);
 const warnings=[];brokenPage.on('console',m=>{if(m.type()==='warning')warnings.push(m.text());});
 await brokenPage.addInitScript(soundPolicy);
 const tried=[];
 await brokenPage.route('**/test-films/**',route=>{tried.push(new URL(route.request().url()).search);return route.abort();});
 await brokenPage.goto(url);
 await brokenPage.locator('#brand-intro').waitFor({state:'visible'});
 await brokenPage.getByRole('button',{name:'Kiswahili'}).click();
 await brokenPage.locator('#brand-intro').waitFor({state:'detached'});
 assert.equal(await brokenPage.locator('main').evaluate(m=>m.inert),false);
 for(const attempt of ['?retry=0','?retry=1','?retry=2'])assert.ok(tried.includes(attempt),`the film was tried again (${attempt})`);
 assert.ok(warnings.some(w=>w.startsWith('[brand film] could not load')),'each failure is logged with its reason');
 console.log('PASS a film that still fails after two retries does not trap the visitor');
 await broken.close();

 // The film is for arriving visitors. A page that opens the booking dialog (the confirmation after a booking,
 // a form returned with errors, or a /?book= link) must not start it behind the dialog.
 const booker=await open({},null);const bookPage=booker.page;
 await bookPage.locator('#brand-intro video').evaluate(v=>v.dispatchEvent(new Event('ended')));
 await bookPage.locator('#brand-intro').waitFor({state:'detached'});
 await bookPage.locator('[data-book="galana"]').click();
 await bookPage.locator('#full-name').fill('Film Test');
 await bookPage.locator('#phone').fill('0712 345 678');await bookPage.locator('#email').fill('visitor@example.com');
 await bookPage.locator('#visit-date').fill('2099-01-15');await bookPage.locator('#time-slot').selectOption('11:00');
 await bookPage.locator('#attendees').fill('4');
 await bookPage.getByRole('button',{name:'Book my visit',exact:true}).click();
 await bookPage.locator('#confirmation-view').waitFor({state:'visible'});
 assert.ok(bookPage.url().endsWith('/?confirmation=1'));
 assert.equal(await bookPage.locator('#brand-intro').count(),0,'the film does not play behind the booking confirmation');
 assert.equal(await bookPage.locator('main').evaluate(m=>m.inert),false,'the page behind the confirmation is usable');
 await bookPage.locator('.confirmation-close').click();
 await bookPage.locator('#booking-dialog').waitFor({state:'hidden'});
 console.log('PASS the booking confirmation opens without the film, and its close button works');
 for(const path of ['?book=galana']){await bookPage.goto(url+path);assert.equal(await bookPage.locator('#brand-intro').count(),0,`no film behind /${path}`);}
 const invalid=await bookPage.request.post(url,{form:{location:'galana'}});
 assert.ok(!(await invalid.text()).includes('id="brand-intro"'),'no film behind a form returned with errors');
 await bookPage.goto(url);
 assert.equal(await bookPage.locator('#brand-intro').count(),1,'a plain visit still opens with the film');
 console.log('PASS pages that open the booking form skip the film; a plain visit still shows it');
 await booker.context.close();

 const html=await (await fetch(`http://127.0.0.1:${defaultPort}/`)).text();
 assert.ok(html.includes('data-src="https://storage.googleapis.com/visit-galana-media/brand-video/brand-video-zh-v1.mp4"'),'by default the films come from Google Cloud Storage');
 console.log('PASS by default the films are served from Google Cloud Storage');
} finally {await browser?.close();server.kill();defaultServer.kill();await rm(storage,{recursive:true,force:true});}
