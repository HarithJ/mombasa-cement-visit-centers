process.env.BRAND_INTRO_ENABLED='0'; // The brand film is covered by tests/brand-intro.test.mjs.
import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const manifest=JSON.parse(await readFile('config/photo-manifest.json','utf8'));
assert.deepEqual([...new Set(manifest.map(r=>r.destination))],['galana'],'Galana Farm is the only photographed destination');
assert.deepEqual((await readdir('public/assets/photos')).filter(n=>!n.startsWith('.')),['galana']);
for(const destination of ['galana']) {
 const expected=manifest.filter(r=>r.destination===destination).map(r=>r.asset).sort();
 assert.deepEqual((await readdir(`public/assets/photos/${destination}`)).filter(n=>n.endsWith('.webp')).sort(),expected);
 for(const row of manifest.filter(r=>r.destination===destination)) await access(row.source);
}
const server=spawn('php',['-S','127.0.0.1:8099','-t','public'],{stdio:'ignore'});
let browser;
try {
 for(let i=0;i<40;i++){try{await fetch('http://127.0.0.1:8099');break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({executablePath:process.env.UI_BROWSER_PATH});
 const combined=await access('src/views/v1.php').then(()=>true,()=>false);
 for(const route of combined?['/v1','/v2','/v3']:['/']) {
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});page.setDefaultTimeout(6000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/assets/photos/')&&r.status()>=400)errors.push(r.url());});
  await page.goto('http://127.0.0.1:8099'+route);
  // The ring shows every photograph the farm has, each once, and each opens full size in the viewer.
  const photos=manifest.map(r=>r.asset.replace(/\.webp$/,'')).sort();
  const cards=page.locator('[data-ring-card]');
  const name=src=>src.split('/').pop().replace(/(-\d+)?\.webp$/,m=>/^-(360|720|1024)\.webp$/.test(m)?'':m.replace('.webp',''));
  const full=await cards.evaluateAll(cs=>cs.map(c=>c.dataset.full));
  assert.deepEqual(full.map(name).sort(),photos);
  for(const image of await page.locator('img[src*="/assets/"]').all()) assert.ok(await image.evaluate(async i=>{i.loading='eager';await i.decode();return i.naturalWidth>0;}));
  await cards.first().focus();await page.keyboard.press('Enter');
  const viewer=page.locator('[data-ring-viewer]'),large=page.locator('[data-ring-viewer-img]');
  assert.equal(await viewer.evaluate(d=>d.open),true);
  for(let index=0;index<=full.length;index++) {
   assert.equal(await large.getAttribute('src'),full[index%full.length]);
   await large.evaluate(i=>i.decode());
   assert.ok((await large.getAttribute('alt')).endsWith('Galana Farm')&&(await page.locator('[data-ring-viewer-cap]').innerText()).length>0);
   assert.equal(await page.locator('[data-ring-viewer-count]').innerText(),`${index%full.length+1} / ${full.length}`);
   if(index<full.length) await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('ArrowLeft');assert.equal(await large.getAttribute('src'),full.at(-1),'the viewer wraps both ways');
  await page.keyboard.press('Escape');await viewer.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log(`PASS ${route}: every Galana Farm photo is on the ring and in the viewer, which wraps around; mobile layout`);await page.close();
 }
} finally {await browser?.close();server.kill();}
