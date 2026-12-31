import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1250,height:840},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.clock.install({time:new Date(2026,11,31,11,59,0)});
  await page.clock.pauseAt(new Date(2026,11,31,12));
  await page.goto(pathToFileURL(resolve(root,'preview.html')).href+'?autoplay=0');
  await page.waitForFunction(()=>document.getElementById('fx').width>600);
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
  const stage=page.locator('section');
  await click('replay');
  // Advance a single manual replay through all eight cues, then two volleys.
  await page.clock.fastForward(3000);
  for(let i=0;i<8;i++){
    await page.clock.fastForward(i?1380:1350);
    await page.clock.runFor(70);
    assert.equal(await page.locator('#fx').evaluate(e=>e.style.opacity),'1');
  }
  await page.clock.fastForward(1930);
  await page.clock.runFor(120);
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('#fx').evaluate(e=>e.style.opacity),'1');
  const box=await stage.boundingBox();
  const clip={...box,y:Math.round(box.y),height:box.width/2};
  await page.screenshot({clip,path:resolve(root,'preview.jpg'),quality:94});
  await page.clock.fastForward(2050);
  assert.equal(await page.locator('#fx').evaluate(e=>e.style.opacity),'1');
  if(process.argv.includes('--test'))await stage.screenshot({path:resolve(root,'dist/finale.jpg')});
  await click('halt');
  assert.deepEqual(errors,[]);
  console.log('preview.jpg, single-click sequence, finale and stop OK');
}finally{await browser.close();}
