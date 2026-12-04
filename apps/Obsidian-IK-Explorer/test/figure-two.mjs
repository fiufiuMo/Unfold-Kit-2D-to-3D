import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const url=process.env.UNFOLD_DEMO_URL || pathToFileURL(resolve('dist/index.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:448,height:820}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(url+'?mode=2r-construction&embed=1');
 await page.locator('#overlay .figure-label').first().waitFor();
 assert.equal(await page.locator('#q2').innerText(),'0.0°');
 assert.match(await page.locator('.branch-selector p').innerText(),/Figure 2/i);
 const boxes=await page.locator('.figure-label').evaluateAll(nodes=>nodes.filter(el=>['L₁','L₂'].includes(el.textContent)).map(el=>el.getBoundingClientRect().toJSON()));
 assert.equal(boxes.length,2);
 const [a,b]=boxes;
 assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Both link labels are legible in the sidebar');
 const shoulderTurn=page.locator('#shoulder-turn');
 for(const name of ['Solution A (b)','Solution B (c)']){
  await page.getByRole('button',{name,exact:true}).click();
  assert.equal(await page.locator('#residual').innerText(),'0.0000 du');
  const elbow=await page.locator('#q3').innerText();
  assert.equal(parseFloat(elbow)>0,name==='Solution A (b)');
  await shoulderTurn.fill('45');
  const shoulder=await page.locator('#q2').innerText();
  await page.getByRole('button',{name:'2D schematic',exact:true}).click();
  assert.equal(await page.locator('#q3').innerText(),elbow);
  assert.notEqual(await page.locator('#residual').innerText(),'0.0000 du');
  await page.getByRole('button',{name:'3D assembly',exact:true}).click();
  assert.equal(await page.locator('#q2').innerText(),shoulder);
  assert.equal(await shoulderTurn.inputValue(),'45');
 }
 await page.getByRole('button',{name:'Start (a)',exact:true}).click();
 assert.equal(await page.locator('#q2').innerText(),'0.0°');
 // Replay the left-of-shoulder target with motion enabled as in the reported view.
 await page.getByRole('button',{name:'2D schematic',exact:true}).click();
 for(const [label,value] of [['X value','-1.53'],['Y value','1.23']]){
  const input=page.getByLabel(label,{exact:true});
  await input.fill(value);await input.press('Tab');
 }
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.getByRole('button',{name:'Solution A (b)',exact:true}).click();
 const mid=await (await page.waitForFunction(()=>{
  const percent=document.querySelector('#shoulder-turn').valueAsNumber;
  if(percent<25||percent>75)return false;
  const overlay=document.querySelector('#overlay');
  const curves=overlay.querySelectorAll('.shoulder-sweep polyline');
  const tip=overlay.querySelector('g[opacity] > circle:last-child');
  const target=overlay.querySelector(':scope > circle[stroke="#d00036"]');
  const points=curves[0]?.points;
  const misses=(point,marker)=>point?Math.hypot(point.x-marker.cx.baseVal.value,point.y-marker.cy.baseVal.value):Infinity;
  return {percent,shoulder:parseFloat(document.querySelector('#q2').textContent),elbow:document.querySelector('#q3').textContent,
   arcs:curves.length,tipMiss:misses(points?.getItem(0),tip),targetMiss:misses(points?.getItem(points.numberOfItems-1),target)};
 },null,{timeout:3500})).jsonValue();
 assert.equal(mid.arcs,1,'Draw only the active shoulder sweep');
 assert.ok(mid.tipMiss<.02&&mid.targetMiss<.02,'The sweep runs from the moving tip to the target');
 await page.waitForFunction(()=>document.querySelector('#shoulder-turn').value==='100'&&!document.querySelector('.shoulder-sweep')&&document.querySelector('#residual').textContent==='0.0000 du');
 const finalShoulder=parseFloat(await page.locator('#q2').innerText());
 assert.ok(Math.abs(mid.shoulder-finalShoulder*mid.percent/100)<Math.abs(finalShoulder)*.005+.11,'The slider tracks the rendered shoulder to its displayed precision');
 assert.equal(mid.elbow,await page.locator('#q3').innerText(),'Elbow bend stays fixed through the shoulder turn');
 assert.equal(await page.locator('.shoulder-sweep').count(),0);
 await page.getByRole('button',{name:'Solution B (c)',exact:true}).click();
 assert.ok(parseFloat(await page.locator('#q3').innerText())<0);
 assert.equal(await page.locator('#residual').innerText(),'0.0000 du','Comparing solved branches keeps the tip on the target');
 assert.deepEqual(errors,[]);
 console.log('PASS: Figure 2 framing, elbow construction and 2D/3D pose controls.');
}finally{await browser.close()}
