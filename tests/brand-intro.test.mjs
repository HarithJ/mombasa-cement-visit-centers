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
const open=async(options={},init=soundPolicy,address=url)=>{
 const context=await browser.newContext(options);const page=await context.newPage();page.setDefaultTimeout(6000);
 if(init)await page.addInitScript(init);await holdFilm(page);await page.goto(address);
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
 // Kiswahili has a site version, so the film ends on the Kiswahili page (the switch itself is covered below).
 await Promise.all([page.waitForURL(`${url}sw/`),video.evaluate(v=>v.dispatchEvent(new Event('ended')))]);
 assert.equal(await page.evaluate(()=>document.documentElement.lang),'sw','the visitor lands on the Kiswahili page');
 console.log('PASS the chosen dub plays with sound in a browser that refuses sound before a click, and cannot be skipped');

 // Back on the English page, which is no longer the tab's first page.
 await page.goto(url);
 await intro.waitFor({state:'visible'});
 assert.equal(await suggested(page),'English','after the first page, the prompt suggests the page language, not the last choice');
 assert.ok(await video.evaluate((v,films)=>v.src===`${films}/brand-video-en-v1.mp4`,films));
 await page.keyboard.press('Escape');
 await page.waitForTimeout(300);
 assert.ok(await intro.isVisible()&&await page.locator('main').evaluate(m=>m.inert),'having watched it, the visitor still cannot skip it after a reload');
 // A new tab is a new first page: the remembered choice picks the suggestion there.
 const tab=await context.newPage();await tab.addInitScript(soundPolicy);await holdFilm(tab);await tab.goto(url);
 await tab.locator('#brand-intro').waitFor({state:'visible'});
 assert.equal(await suggested(tab),'Kiswahili','on the first English page of a tab, the language chosen last time is suggested');
 await tab.close();
 assert.deepEqual(errors,[]);
 console.log('PASS the film asks again on reload; the last choice is only suggested on the first page of a tab');
 await context.close();

 // The address decides the language: on /fr/ the prompt suggests French whatever the browser or the last choice.
 const french=await open({locale:'en-US'},soundPolicy,`${url}fr/`);
 await french.page.evaluate(()=>localStorage.setItem('brand-film-language','sw'));
 await french.page.reload();await french.page.locator('#brand-intro').waitFor({state:'visible'});
 assert.equal(await suggested(french.page),'Français','the French page suggests the French film');
 await french.context.close();
 const frenchFirst=await open({locale:'de-DE'},soundPolicy,`${url}fr/`);
 assert.equal(await suggested(frenchFirst.page),'Français','a French page opened first suggests French, not the browser language');
 await frenchFirst.context.close();
 console.log('PASS the prompt suggests the language of the page being viewed');
 // Choosing another language plays its dub here, with sound, then moves to the same page in that language,
 // which skips the film. filmShown records whether the film ever covered a page, even for a moment before it painted.
 const watchFilm=()=>{window.filmShown=false;const add=DOMTokenList.prototype.add;DOMTokenList.prototype.add=function(...names){if(names.includes('brand-intro-active'))window.filmShown=true;return add.apply(this,names);};};
 const filmShown=page=>page.evaluate(()=>window.filmShown);
 const end=page=>page.locator('#brand-intro video').evaluate(v=>v.dispatchEvent(new Event('ended')));
 const switcher=await open({locale:'en-US'},soundPolicy,`${url}?ref=film`);
 const sp=switcher.page;await sp.addInitScript(watchFilm);
 await sp.getByRole('button',{name:'Français'}).click();
 assert.ok(await sp.locator('#brand-intro video').evaluate((v,films)=>v.src===`${films}/brand-video-fr-v1.mp4`&&!v.muted&&!v.paused,films),'the French dub plays with sound on the English page');
 assert.equal(sp.url(),`${url}?ref=film`,'the page stays put while the film plays');
 await Promise.all([sp.waitForURL(`${url}fr/?ref=film`),end(sp)]);
 await sp.waitForLoadState('domcontentloaded');
 assert.equal(await filmShown(sp),false,'the French page skips the film, before it ever covers the page');
 assert.equal(await sp.locator('#brand-intro').isVisible(),false);
 assert.equal(await sp.locator('main').evaluate(m=>m.inert),false,'the French page is usable straight away');
 assert.equal(await sp.evaluate(()=>document.documentElement.lang),'fr');
 await sp.reload();await sp.locator('#brand-intro').waitFor({state:'visible'});
 assert.ok(await filmShown(sp),'reloading the French page plays the film again');
 assert.equal(await suggested(sp),'Français');
 // Back to English from the French page's prompt.
 await sp.getByRole('button',{name:'English'}).click();
 await Promise.all([sp.waitForURL(`${url}?ref=film`),end(sp)]);
 await sp.waitForLoadState('domcontentloaded');
 assert.equal(await filmShown(sp),false,'the English page skips the film after switching from French');
 await switcher.context.close();
 const shared=await open({},soundPolicy,`${url}fr/?ref=film`);
 assert.ok(await shared.page.locator('#brand-intro').isVisible(),'the switched-to address, shared, still plays the film');
 // The page's own language plays the film and stays on the page.
 await shared.page.getByRole('button',{name:'Français'}).click();
 await end(shared.page);
 assert.equal(await shared.page.locator('main').evaluate(m=>m.inert),false,'the page is usable as soon as the film ends');
 assert.ok(await shared.page.locator('#brand-intro').evaluate(i=>i.classList.contains('is-leaving')),'the film fades into the page');
 await shared.page.locator('#brand-intro').waitFor({state:'detached'});
 assert.equal(await shared.page.evaluate(()=>document.documentElement.classList.contains('brand-intro-active')),false);
 assert.equal(shared.page.url(),`${url}fr/?ref=film`,'choosing the page language stays on the page');
 await shared.context.close();
 // Any offered language works the same way, not just English and French.
 for (const [name,code] of [['Deutsch','de'],['العربية','ar']]) {
  const third=await open({},soundPolicy,`${url}fr/`);await third.page.addInitScript(watchFilm);
  await third.page.getByRole('button',{name}).click();
  assert.ok(await third.page.locator('#brand-intro video').evaluate((v,[films,code])=>v.src===`${films}/brand-video-${code}-v1.mp4`&&!v.muted,[films,code]),`the ${name} dub plays with sound on the French page`);
  await Promise.all([third.page.waitForURL(`${url}${code}/`),end(third.page)]);
  await third.page.waitForLoadState('domcontentloaded');
  assert.equal(await filmShown(third.page),false,`the ${name} page skips the film`);
  assert.equal(await third.page.evaluate(()=>document.documentElement.lang),code);
  await third.context.close();
 }
 console.log('PASS choosing another language plays its film with sound, then lands on that language without a second film');

 // If storage is unavailable, the switch still happens and the film simply plays once more.
 const noStorage=()=>{for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{get(){throw new DOMException('denied','SecurityError');}});};
 const locked=await open({},noStorage,url);
 const lockedErrors=[];locked.page.on('pageerror',e=>lockedErrors.push(e.message));
 await locked.page.getByRole('button',{name:'Français'}).click();
 await Promise.all([locked.page.waitForURL(`${url}fr/`),end(locked.page)]);
 await locked.page.locator('#brand-intro').waitFor({state:'visible'});
 assert.deepEqual(lockedErrors,[],'no storage does not break the page');
 await locked.context.close();
 console.log('PASS without storage the site still switches language, and the film plays once more');

 // The header menu sets the same flag: switching from it never plays the film on the destination.
 const menu=await open({},soundPolicy,url);
 await end(menu.page);await menu.page.locator('#brand-intro').waitFor({state:'detached'});
 await menu.page.addInitScript(watchFilm);
 await menu.page.locator('.language-menu summary').click();
 await Promise.all([menu.page.waitForURL(`${url}fr/`),menu.page.locator('.language-menu a[data-site-language=fr]').click()]);
 await menu.page.waitForLoadState('domcontentloaded');
 assert.equal(await filmShown(menu.page),false,'switching from the header menu skips the film');
 await menu.page.reload();await menu.page.locator('#brand-intro').waitFor({state:'visible'});
 assert.ok(await filmShown(menu.page),'reloading after a menu switch plays the film');
 await menu.context.close();
 console.log('PASS switching from the header menu does not play the film on the destination page');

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
 // A film that closes early because it cannot play still moves to the chosen language.
 const brokenSwitch=await browser.newContext();const bsPage=await brokenSwitch.newPage();bsPage.setDefaultTimeout(6000);
 await bsPage.addInitScript(soundPolicy);await bsPage.route('**/test-films/**',route=>route.abort());
 await bsPage.goto(url);await bsPage.locator('#brand-intro').waitFor({state:'visible'});
 await bsPage.getByRole('button',{name:'Français'}).click();
 await bsPage.waitForURL(`${url}fr/`);await bsPage.waitForLoadState('domcontentloaded');
 assert.equal(await bsPage.locator('#brand-intro').isVisible(),false,'the chosen language opens without the film after it failed to play');
 await brokenSwitch.close();
 console.log('PASS a film that cannot play still switches to the chosen language');

 // The film is for arriving visitors. A page that opens at the booking form (the confirmation after a booking,
 // a form returned with errors, or a /?book= link) must not start it.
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
 assert.ok(bookPage.url().endsWith('/?confirmation=1#book'));
 assert.equal(await bookPage.locator('#brand-intro').count(),0,'the film does not play behind the booking confirmation');
 assert.equal(await bookPage.locator('main').evaluate(m=>m.inert),false,'the page behind the confirmation is usable');
 await bookPage.locator('.confirmation-close').click();
 await bookPage.locator('#form-view').waitFor({state:'visible'});assert.equal(await bookPage.locator('#confirmation-view').isVisible(),false);
 console.log('PASS the booking confirmation opens without the film, and "Book another visit" brings the form back');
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
