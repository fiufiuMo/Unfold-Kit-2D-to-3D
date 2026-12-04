import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.goto(process.env.UNFOLD_DEMO_URL || pathToFileURL(resolve('dist/index.html')).href);
 await page.locator('#stage[data-ready=true][data-manual-page="3"]').waitFor();
 await page.locator('#pdf-page[data-ready=true][aria-busy=false]').waitFor();
 await page.locator('#page-speed').selectOption('8');
 await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false',{},{timeout:5000});
 assert.equal(await page.locator('#page-progress').inputValue(),await page.locator('#page-progress').getAttribute('max'),'Page 3 autoplay must finish the page rather than stop midway');
 await page.locator('#pdf-zoom-in').click();await page.locator('#pdf-page[aria-busy=false]').waitFor();
 assert.equal(await page.locator('#pdf-zoom-in').evaluate(el=>getComputedStyle(el).outlineStyle),'none','Mouse clicks do not add a focus box');
 await page.keyboard.press('Space');
 assert.equal(await page.locator('#pdf-zoom-in').evaluate(el=>getComputedStyle(el).outlineStyle),'none','The playback shortcut does not add a focus box to the last-clicked button');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'pdf-zoom-in','The button retains focus for further keyboard use');
 assert.equal(await page.locator('#pdf-zoom').inputValue(),'1.25','Space does not repeat the zoom action');
 await page.locator('.reader-heading').screenshot({path:'test/artifacts/mouse-playback-focus.png'});
 await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'pdf-zoom-out');
 assert.equal(await page.locator('#pdf-zoom-out').evaluate(el=>getComputedStyle(el).outlineStyle),'solid','Keyboard navigation still shows a visible focus indicator');
 await page.keyboard.press('Space');
 assert.equal(await page.locator('#pdf-zoom-out').evaluate(el=>getComputedStyle(el).outlineStyle),'solid','Space preserves the indicator when navigating by keyboard');
 await page.locator('.reader-heading').screenshot({path:'test/artifacts/keyboard-navigation-focus.png'});
 await page.keyboard.press('Enter');await page.locator('#pdf-page[aria-busy=false]').waitFor();
 assert.equal(await page.locator('#pdf-zoom').inputValue(),'1','Enter still activates the focused button');
 for(const n of [3,13,23]){
  await page.locator('#page-speed').selectOption({label:'1×'});
  await page.locator('#pdf-previous').click();await page.locator('#pdf-page[aria-busy=false]').waitFor();
  await page.locator('#pdf-page-number').fill(String(n));await page.locator('#pdf-page-number').press('Enter');
  await page.locator(`#pdf-page[data-page="${n}"][aria-busy=false]`).waitFor();
  await page.locator('#stage').press('Space');
  assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
  await page.locator('#page-speed').selectOption('8');await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false',{},{timeout:5000});
  const end=await page.locator('#page-progress').getAttribute('max');
  assert.equal(await page.locator('#page-progress').inputValue(),end,`Pausing and resuming page ${n} must retain playback through the whole page`);
  const step=page.locator('#step-tabs button').first();await step.click();
  const stepEnd=await page.locator('#page-progress').inputValue(),stepKey=await step.getAttribute('data-step-group');
  if(n===3)assert.match(await page.locator('#page-step').getAttribute('title'),/Witch · attach the broom/,'A completed witch step must not display the next skeleton action');
  await page.locator('#page-restart').click();await page.keyboard.press('Space');await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false',{},{timeout:5000});
  assert.equal(await page.locator('#page-progress').inputValue(),stepEnd,'Pausing and resuming an explicit step replay preserves its stopping point');
  assert.equal(await page.locator('#step-tabs [aria-pressed=true]').getAttribute('data-step-group'),stepKey);
  const slider=await page.locator('#page-progress').boundingBox();
  await page.mouse.click(slider.x+slider.width*.35,slider.y+slider.height/2);await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false',{},{timeout:5000});
  assert.equal(await page.locator('#page-progress').inputValue(),end,`Seeking and resuming page ${n} plays through the remaining steps`);
 }
 console.log('PASS: page autoplay, pause/resume, seeking, explicit step replay and mouse/keyboard focus behavior.');
}finally{await browser.close();}
