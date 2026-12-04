import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdir,readFile,writeFile,mkdtemp,rm,readdir,access} from 'node:fs/promises';
import {tmpdir,homedir} from 'node:os';
async function assertTargetPath(page){
 const x=page.getByLabel('X value',{exact:true});
 await x.fill('-1.20');await x.press('Tab');
 for(const action of ['start','resume']){
  const sample=await page.getByRole('button',{name:'Play target path'}).evaluate(async button=>{
   const inputs=[...document.querySelectorAll('#target-inputs input[type=number]')];
   const position=()=>inputs.map(input=>input.valueAsNumber);
   const before=position();
   button.click();
   await new Promise(requestAnimationFrame);
   return {before,after:position()};
  });
  assert.ok(sample.after.every((v,i)=>Math.abs(v-sample.before[i])<.1),
   `Path ${action} jumped from ${sample.before} to ${sample.after}`);
  await page.waitForFunction(first=>[...document.querySelectorAll('#target-inputs input[type=number]')].some((input,i)=>Math.abs(input.valueAsNumber-first[i])>.05),sample.after);
  await page.getByRole('button',{name:'Pause target path'}).click();
  assert.equal(await page.locator('#residual').innerText(),'0.0000 du');
 }
 await page.getByRole('button',{name:'Reset',exact:true}).click();
}
async function assertDestinationSetup(surface){
 await surface.getByRole('button',{name:'Start (a)',exact:true}).locator('.pose-action').filter({hasText:'Fixed pose'}).waitFor();
 await surface.getByRole('button',{name:'Solution A (b)',exact:true}).locator('.pose-action').filter({hasText:'Move arm'}).waitFor();
 assert.match(await surface.locator('#dimension-caption').innerText(),/red target.*destination/);
 assert.match(await surface.locator('#status').innerText(),/holds the arm still.*choose a destination.*Choose a solution/);
 const status=await surface.locator('#status').boundingBox(),inputs=await surface.locator('#target-inputs').boundingBox();
 assert.ok(status.y+status.height<=inputs.y,'Destination guidance appears before the coordinate controls');
 const x=surface.getByLabel('X value',{exact:true}),original=await x.inputValue();
 const pose=await surface.locator('.joint-values').textContent();
 await x.fill('1.18');await x.press('Tab');
 assert.equal(await x.inputValue(),'1.18');
 assert.equal(await surface.locator('.joint-values').textContent(),pose,'Choosing a destination preserves the fixed Start pose');
 assert.equal(await surface.getByRole('button',{name:'Start (a)',exact:true}).getAttribute('aria-pressed'),'true');
 await surface.getByRole('button',{name:'Solution A (b)',exact:true}).click();
 await surface.locator('#branch-note').filter({hasText:'follows the red target'}).waitFor();
 assert.equal(await surface.locator('#residual').innerText(),'0.0000 du','Choosing a solution moves the arm to the chosen destination');
 assert.notEqual(await surface.locator('.joint-values').textContent(),pose);
 assert.match(await surface.locator('#status').innerText(),/arm follows the red target/);
 await surface.getByRole('button',{name:'Start (a)',exact:true}).click();
 await surface.locator('#branch-note').filter({hasText:'Arm held at Start'}).waitFor();
 await x.fill(original);await x.press('Tab');
 assert.equal(await surface.locator('.joint-values').textContent(),pose);
 assert.match(await surface.locator('#status').innerText(),/holds the arm still/);
}
async function assertFigureAnnotations(surface,branch){
 const overlay=surface.locator('#overlay');
 await overlay.getByText('q₁'+branch,{exact:true}).waitFor({state:'attached'});
 const labels=await overlay.evaluate(svg=>{
  const viewport=svg.getBoundingClientRect();
  const nodes=[...svg.querySelectorAll('.figure-label')];
  return nodes.map(label=>{
   const r=label.getBoundingClientRect();
   const overlaps=nodes.some(other=>{const b=other.getBoundingClientRect();return other!==label&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;});
   return {text:label.textContent,inside:r.left>=viewport.left&&r.right<=viewport.right&&r.top>=viewport.top&&r.bottom<=viewport.bottom,overlaps};
  });
 });
 assert.deepEqual(labels.map(l=>l.text),['L₁','q₁'+branch,'L₂','q₂'+branch,'x(q)','xD']);
 assert.ok(labels.every(l=>l.inside),'Equation labels remain inside the viewport: '+JSON.stringify(labels));
 assert.ok(labels.every(l=>!l.overlaps),'Equation labels remain separate: '+JSON.stringify(labels));
 assert.equal(await surface.locator('.joint-angle polyline').count(),2,'Both joint angles are marked in 2D and 3D');
}
async function assertGripperDrawn(surface){
 const overlay=surface.locator('#overlay');
 const point=await overlay.evaluate(svg=>{
  const target=[...svg.querySelectorAll(':scope > g > circle')].at(-1),r=svg.getBoundingClientRect();
  svg.style.visibility='hidden';
  return {x:target.cx.baseVal.value,y:target.cy.baseVal.value,width:r.width};
 });
 try{
  const png=await surface.locator('canvas').screenshot();
  const ink=await overlay.evaluate(async(_,{png,point})=>{
   const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
   const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
   const scale=image.width/point.width,radius=Math.round(22*scale);
   const pixels=ctx.getImageData(Math.round(point.x*scale)-radius,Math.round(point.y*scale)-radius,2*radius,2*radius).data;
   let ink=0;for(let i=0;i<pixels.length;i+=4)if(Math.max(pixels[i],pixels[i+1],pixels[i+2])<200)ink++;
   return ink;
  },{png:png.toString('base64'),point});
  assert.ok(ink>20,'The mechanical gripper must remain drawn in 2D, independently of the target marker; pixels: '+ink);
 }finally{await overlay.evaluate(svg=>svg.style.removeProperty('visibility'));}
}
async function assertSmoothCurves(surface,label){
 await surface.locator('#overlay polyline').first().waitFor({state:'attached'});
 const curves=await surface.locator('#overlay').evaluate(svg=>{
  const r=svg.getBoundingClientRect();
  return [...svg.querySelectorAll('polyline')].map(line=>{
   const points=[...line.points];let jump=0;
   for(let i=1;i<points.length;i++)jump=Math.max(jump,Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
   return {jump,limit:Math.hypot(r.width,r.height)/10};
  });
 });
 assert.ok(curves.length>0&&curves.every(c=>c.jump<c.limit),label+': projected curves must stay continuous: '+JSON.stringify(curves));
}
async function assertNarrowLayout(surface){
 const layout=await surface.locator('#app').evaluate(()=>{
  const box=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,width:r.width,height:r.height,visible:!!el.getClientRects().length};};
  return {identity:box('.identity'),stage:box('#stage'),overlay:box('#overlay'),canvas:box('canvas'),legend:box('.legend'),switcher:box('.dimension-switch'),branches:box('.branch-selector'),overflow:document.documentElement.scrollWidth>innerWidth};
 });
 assert.equal(layout.overflow,false,'No horizontal overflow');
 if(layout.identity.visible)assert.ok(layout.identity.bottom<=layout.stage.top,'Heading stays above the viewport: '+JSON.stringify(layout));
 if(layout.legend.visible)assert.ok(layout.legend.bottom<=layout.switcher.top,'Legend stays above the view buttons');
 assert.ok(layout.branches.top>=layout.stage.bottom,'Branch buttons stay below the viewport');
 for(const key of ['top','left','width','height']){
  assert.ok(Math.abs(layout.stage[key]-layout.overlay[key])<1,'SVG stays aligned after resizing: '+key);
  assert.ok(Math.abs(layout.stage[key]-layout.canvas[key])<1,'Canvas stays aligned after resizing: '+key);
 }
}
async function assertCompactFraming(surface){
 const framing=await surface.locator('#overlay').evaluate(svg=>{
  const r=svg.getBoundingClientRect(),controls=document.querySelector('.dimension-switch').getBoundingClientRect();
  const joints=[...svg.querySelectorAll(':scope > g > circle')].map(c=>c.cy.baseVal.value);
  const labels=[...svg.querySelectorAll('.figure-label')].map(l=>l.getBoundingClientRect().top-r.top);
  return {top:Math.min(...joints),bottom:Math.max(...joints),labelTop:Math.min(...labels),controls:controls.bottom-r.top,height:r.height};
 });
 assert.ok(framing.top>framing.controls+24&&framing.bottom<framing.height-20,'The compact arm is framed below the view controls, within the viewport: '+JSON.stringify(framing));
 assert.ok(framing.labelTop>=framing.controls+4,'Figure labels stay below the view controls: '+JSON.stringify(framing));
}
await mkdir('test/artifacts',{recursive:true});
const errors=[],browser=await chromium.launch({channel:'chrome',headless:true});
const url=process.env.UNFOLD_DEMO_URL || pathToFileURL(resolve('dist/index.html')).href;
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'?mode=3r');await page.locator('canvas').waitFor();assert.equal(await page.locator('#solution-count').innerText(),'4');
 await assertTargetPath(page);
 await page.goto(url);await page.locator('canvas').waitFor();assert.equal(await page.locator('#solution-count').innerText(),'2');
 await assertTargetPath(page);
 assert.equal(await page.locator('#failure').isVisible(),false);
 const planeToggle=page.getByRole('button',{name:'Plane guides',exact:true});
 const planeGuide=page.locator('#overlay path[stroke="#4684a5"][stroke-dasharray="5 5"]').first();
 assert.equal(await planeToggle.getAttribute('aria-pressed'),'false');
 assert.equal(await planeGuide.count(),0);
 const canvas=page.locator('#stage canvas');
 const modelOnly={style:'#overlay, #app > :not(.scene-view) { visibility: hidden !important }'};
 const withoutGuides=await canvas.screenshot(modelOnly);
 await planeToggle.click();await planeGuide.waitFor({state:'attached'});
 assert.deepEqual(await canvas.screenshot(modelOnly),withoutGuides,'Plane guides must not add a surface or an edge to the 3D model');
 await page.getByRole('button',{name:'Reset',exact:true}).click();await planeGuide.waitFor({state:'detached'});
 assert.equal(await planeToggle.getAttribute('aria-pressed'),'false');
 await assertFigureAnnotations(page,'');
 assert.deepEqual(await page.locator('#branches button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),['Start (a)','Solution A (b)','Solution B (c)']);
 assert.equal(await page.getByRole('button',{name:'Start (a)',exact:true}).getAttribute('aria-pressed'),'true');
 await assertDestinationSetup(page);
 const startError=parseFloat(await page.locator('#residual').innerText());assert.ok(startError>1,'The initial gripper is visibly away from the target');
 const startJoints=await page.locator('.joint-values').innerText();
 await page.getByRole('button',{name:'2D schematic',exact:true}).click();await page.waitForTimeout(1250);
 assert.equal(await page.locator('.joint-values').innerText(),startJoints,'2D preserves the starting pose');
 await assertFigureAnnotations(page,'');await assertGripperDrawn(page);
 await page.screenshot({path:'test/artifacts/figure-start.png'});
 const targetBefore=await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value));
 await page.getByRole('button',{name:'Solution A (b)',exact:true}).click();await page.waitForTimeout(300);
 const movingError=parseFloat(await page.locator('#residual').innerText());assert.ok(movingError>0&&Math.abs(movingError-startError)>.01,'The arm animates from the rendered starting pose');
 await assertFigureAnnotations(page,'ᴬ');
 assert.equal(await page.locator('#residual').innerText(),'0.0000 du');
 assert.ok(parseFloat(await page.locator('#q2').innerText())<0,'Source solution A bends below the target');
 const jointsA=await page.locator('.joint-values').innerText();
 await page.getByRole('button',{name:'Solution B (c)',exact:true}).click();await assertFigureAnnotations(page,'ᴮ');
 assert.equal(await page.locator('#residual').innerText(),'0.0000 du');
 assert.ok(parseFloat(await page.locator('#q2').innerText())>0,'Source solution B bends above the target');
 assert.notEqual(await page.locator('.joint-values').innerText(),jointsA);
 await page.getByRole('button',{name:'Try the other idea',exact:true}).click();
 await assertSmoothCurves(page,'full-page idea');
 await page.getByRole('button',{name:'2D schematic',exact:true}).click();await page.waitForTimeout(1250);
 assert.equal(await page.locator('#dimensionality').inputValue(),'0');
 await assertSmoothCurves(page,'2D workspace rings and angles');
 await assertGripperDrawn(page);
 await assertFigureAnnotations(page,'ᴮ');
 await page.screenshot({path:'test/artifacts/figure-2d.png'});
 await page.getByRole('button',{name:'3D assembly',exact:true}).click();await page.waitForTimeout(1250);
 assert.equal(await page.locator('#dimensionality').inputValue(),'100');
 assert.deepEqual(await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value)),targetBefore);
 await assertFigureAnnotations(page,'ᴮ');
 await page.screenshot({path:'test/artifacts/figure-3d.png'});
 await page.getByRole('button',{name:'Labels',exact:true}).click();
 await page.locator('.figure-annotations').waitFor({state:'detached'});
 await page.getByRole('button',{name:'2D schematic',exact:true}).click();await page.waitForTimeout(1250);
 assert.equal(await page.locator('.figure-annotations').count(),0,'An explicit Labels-off choice survives view changes');
 await page.getByRole('button',{name:'Labels',exact:true}).click();
 await assertFigureAnnotations(page,'ᴮ');
 await page.getByRole('button',{name:'Boundary',exact:true}).click();assert.equal(await page.locator('#solution-count').innerText(),'1');
 assert.deepEqual(await page.locator('#branches button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),['Start (a)','Merged solution (b/c)']);
 await page.getByRole('button',{name:'Outside',exact:true}).click();assert.equal(await page.locator('#solution-count').innerText(),'0');
 await page.locator('.joint-angle').first().waitFor({state:'detached'});
 assert.equal(await page.getByRole('button',{name:'Solution A (b)',exact:true}).isDisabled(),true);
 assert.equal(await page.getByRole('button',{name:'Solution B (c)',exact:true}).isDisabled(),true);
 assert.deepEqual(await page.locator('.figure-label').allTextContents(),['L₁','L₂','x(q)','xD'],'An unreachable target keeps separate end-point and target labels without claiming a solution');
 await page.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await page.locator('#solution-count').innerText(),'2');
 assert.equal(await page.getByRole('button',{name:'Start (a)',exact:true}).getAttribute('aria-pressed'),'true');
 await page.setViewportSize({width:390,height:850});await page.goto(url+'?mode=2r&embed=1');await page.waitForTimeout(2100);
 assert.equal(await page.locator('#dimensionality').inputValue(),'100');
 await assertFigureAnnotations(page,'');
 await assertCompactFraming(page);
 await assertDestinationSetup(page);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'test/artifacts/compact.png',fullPage:true});
 await assertNarrowLayout(page);
 for(const width of [330,760]){
  await page.setViewportSize({width,height:850});await page.goto(url+'?mode=2r');await page.locator('canvas').waitFor();
  await assertNarrowLayout(page);
 }
 await page.setViewportSize({width:390,height:850});await page.goto(url+'?mode=2r&embed=1');
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.locator('canvas').waitFor();await page.waitForTimeout(100);
 assert.equal(await page.locator('#dimensionality').inputValue(),'100');
 const screenTarget=()=>page.locator('#overlay').evaluate(svg=>{const c=svg.querySelector(':scope > circle[stroke="#d00036"]'),r=svg.getBoundingClientRect();return {x:r.x+c.cx.baseVal.value,y:r.y+c.cy.baseVal.value};});
 const cameraStage=page.locator('#stage'),caption=await page.locator('#dimension-caption').boundingBox();
 await page.keyboard.press('Tab');
 assert.equal(await cameraStage.evaluate(el=>el===document.activeElement),true);
 assert.equal(await page.locator('.keyboard-hint').isVisible(),true,'Tab focus shows the camera keyboard controls');
 assert.equal(await cameraStage.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
 const startOrbit=await screenTarget(),dragX=Math.round(caption.x+caption.width/4),dragY=Math.round(caption.y+caption.height/2);
 await page.mouse.move(dragX,dragY);await page.mouse.down();await page.mouse.move(dragX+120,dragY,{steps:8});
 assert.equal(await cameraStage.evaluate(el=>getComputedStyle(el).outlineStyle),'none','Orbiting must not outline the viewport');
 await page.mouse.up();
 assert.equal(await page.locator('.camera-hint').isVisible(),true,'Pointer orbit restores the gesture hint');
 await page.waitForTimeout(80);const dragged=await screenTarget();
 assert.ok(Math.abs(dragged.x-startOrbit.x)>5,'Dragging across the caption rotates the 3D arm');
 await cameraStage.press('Home');
 for(let step=0;step<7;step++)await cameraStage.press('ArrowLeft');
 await page.waitForTimeout(80);const keyed=await screenTarget();
 assert.ok(Math.hypot(dragged.x-keyed.x,dragged.y-keyed.y)<1,'A 120px orbit matches seven left-arrow steps at Brick’s sensitivity');
 await page.mouse.move(dragX,dragY);await page.mouse.down({button:'right'});await page.mouse.move(dragX+48,dragY,{steps:4});await page.mouse.up({button:'right'});
 await page.waitForTimeout(80);const panned=await screenTarget();
 assert.ok(Math.hypot(panned.x-keyed.x-48,panned.y-keyed.y)<1,'The orbited 3D view follows a horizontal drag pixel for pixel');
 await cameraStage.press('Home');await page.waitForTimeout(80);
 const destination=await screenTarget(),xInput=page.getByLabel('X value',{exact:true}),originalX=await xInput.inputValue();
 await page.mouse.move(destination.x,destination.y);await page.mouse.down();await page.mouse.move(destination.x-20,destination.y,{steps:4});await page.mouse.up();
 assert.notEqual(await xInput.inputValue(),originalX,'The red target remains draggable with the solving plane hidden');
 assert.equal(await page.locator('[data-presentation=space]').getAttribute('aria-pressed'),'true','Dragging the target preserves the camera');
 await page.getByRole('button',{name:'Reachable',exact:true}).click();
 await page.getByRole('button',{name:'2D schematic',exact:true}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('[data-presentation=plane]').getAttribute('aria-pressed'),'true');
 await assertGripperDrawn(page);
 await page.screenshot({path:'test/artifacts/compact-2d.png',fullPage:true});
 await assertFigureAnnotations(page,'');
 await assertCompactFraming(page);
 await page.getByRole('button',{name:'Solution A (b)',exact:true}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('#residual').innerText(),'0.0000 du','Reduced motion reaches the solution immediately');
 await assertFigureAnnotations(page,'ᴬ');
 await page.locator('#stage').focus();await page.keyboard.press('ArrowRight');
 await assertFigureAnnotations(page,'ᴬ');
 await page.getByRole('button',{name:'2D schematic',exact:true}).click();await page.waitForTimeout(80);
 const home=await screenTarget(),target=await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value)),pose=await page.locator('.joint-values').textContent();
 for(const button of ['left','right']){
  const before=await screenTarget();
  if(button==='left')await page.keyboard.down('Shift');
  await page.mouse.move(before.x,before.y);await page.mouse.down({button});await page.mouse.move(before.x-35,before.y+30,{steps:5});await page.mouse.up({button});
  if(button==='left')await page.keyboard.up('Shift');
  await page.waitForTimeout(80);const after=await screenTarget();
  assert.ok(Math.abs(after.x-before.x+35)<1&&Math.abs(after.y-before.y-30)<1,'Panning over the red target moves the camera');
  assert.deepEqual(await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value)),target);
  assert.equal(await page.locator('.joint-values').textContent(),pose);
  await page.locator('#stage').press('Home');await page.waitForTimeout(80);
  const reset=await screenTarget();assert.ok(Math.abs(reset.x-home.x)<1&&Math.abs(reset.y-home.y)<1,'Home restores framing without changing the pose');
 }
 await page.locator('#stage').press('Shift+ArrowLeft');await page.locator('#stage').press('Shift+ArrowDown');await page.waitForTimeout(80);
 const keyboard=await screenTarget();assert.ok(Math.abs(keyboard.x-home.x+40)<1&&Math.abs(keyboard.y-home.y-40)<1);
 await page.getByRole('button',{name:'Recenter camera',exact:true}).click();await page.waitForTimeout(80);
 const touch=await page.context().newCDPSession(page),stage=await page.locator('#stage').boundingBox();
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
 const fingers=[{x:stage.x+40,y:stage.y+stage.height*.6,id:1},{x:stage.x+140,y:stage.y+stage.height*.6,id:2}];
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers.map(p=>({...p,x:p.x+30,y:p.y+25}))});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(80);
 const moved=await screenTarget();assert.ok(Math.abs(moved.x-home.x-30)<2&&Math.abs(moved.y-home.y-25)<2,'Two fingers pan the mechanism');
 assert.deepEqual(await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value)),target);
 const linkSpan=()=>page.locator('#overlay').evaluate(svg=>{const c=[...svg.querySelectorAll(':scope > g > circle')];return Math.hypot(c[1].cx.baseVal.value-c[0].cx.baseVal.value,c[1].cy.baseVal.value-c[0].cy.baseVal.value);});
 const span=await linkSpan();
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers.map((p,i)=>({...p,x:p.x+(i?20:-20)}))});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(80);
 assert.ok(Math.abs((await linkSpan())/span-1.4)<.02,'Pinching still zooms while two-finger panning is available');
 assert.deepEqual(await page.locator('#target-inputs input[type=number]').evaluateAll(nodes=>nodes.map(n=>n.value)),target);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});await touch.detach();
 await page.getByRole('button',{name:'Recenter camera',exact:true}).click();await page.waitForTimeout(80);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.getByRole('button',{name:'3D assembly',exact:true}).click();await page.waitForTimeout(300);
 await page.locator('#stage').press('Shift+ArrowDown');await page.waitForTimeout(80);const interrupted=await screenTarget();
 await page.waitForTimeout(300);assert.deepEqual(await screenTarget(),interrupted,'Panning interrupts a view animation without resuming or snapping');
 await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
 assert.equal(await page.locator('#failure').isVisible(),true);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
console.log('PASS: standalone 3R, faithful 2R, branches, state-preserving transition, reach boundaries, reset, compact, keyboard, reduced motion and failure fallback.');

// Chrome for Testing supports unpacked extensions; regular Chrome no longer accepts --load-extension.
let executable=process.env.IK_EXTENSION_CHROME;
if(!executable&&process.platform==='darwin'){
 const cache=join(homedir(),'Library/Caches/ms-playwright');
 for(const dir of (await readdir(cache).catch(()=>[])).filter(n=>/^chromium-/.test(n)).sort().reverse()){
  const candidate=join(cache,dir,'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
  try{await access(candidate);executable=candidate;break;}catch{}
 }
}
if(!executable)throw Error('Set IK_EXTENSION_CHROME to a Chrome for Testing executable to verify the actual extension.');
for(const name of ['session.js','kinematics.js','explorer.html','explorer.css','explorer.js'])assert.deepEqual(await readFile('extension/'+name),await readFile('dist/extension/'+name),name+' is staged in both loadable folders');
const extension=resolve('extension'),profile=await mkdtemp(join(tmpdir(),'ik-extension-'));
const context=await chromium.launchPersistentContext(profile,{executablePath:executable,headless:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`],viewport:{width:1440,height:1000}});
try{
 const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
 const id=new URL(worker.url()).hostname;
 await worker.evaluate(()=>{const open=chrome.sidePanel.open.bind(chrome.sidePanel);chrome.sidePanel.open=options=>open(options).then(result=>{globalThis.panelOpened=true;return result;},error=>{globalThis.panelOpenError=error.message;throw error;});});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const sourceUrl='https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#Analytical_IK_in_3D';
 const imageUrl='https://motion.cs.illinois.edu/RoboticSystems/figures/modeling/ik_2R.png';
 // The fixture uses the real source URLs and a synthetic image; no network or copyrighted asset is needed.
 const png=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300"><rect width="800" height="300" fill="white"/><path d="M50 220L200 150L300 50 M400 180L530 240L630 80" stroke="black" stroke-width="12" fill="none"/></svg>');
 await context.route('https://motion.cs.illinois.edu/**',route=>route.request().url().includes('.png')?route.fulfill({contentType:'image/svg+xml',body:png}):route.fulfill({contentType:'text/html',body:'<title>Robotic Systems fixture</title><h2>General discussion</h2><figure><img width="800" height="300" src="'+imageUrl+'" alt="fig:2RIK"><figcaption>Figure 1. Two configurations reach one target.</figcaption></figure><p>Keep the two rotating joints in the same plane.</p>'}));
 await page.goto(sourceUrl);
 await page.locator('img').click();
 await worker.waitForTimeout?.(100);
 let captured;
 for(let i=0;i<30;i++){
  captured=await worker.evaluate(async()=>Object.values(await chrome.storage.session.get(null)).find(v=>v.source)?.source);
  if(captured)break;await page.waitForTimeout(100);
 }
 assert.equal(captured?.imageUrl,imageUrl);
 assert.equal(await worker.evaluate(()=>globalThis.panelOpened),true,await worker.evaluate(()=>globalThis.panelOpenError));
 assert.equal(captured.pageUrl,sourceUrl);assert.match(captured.caption,/Figure 1/);
 const cdp=await context.newCDPSession(page);
 const target=(await cdp.send('Target.getTargets')).targetInfos.find(t=>t.url==='chrome-extension://'+id+'/panel.html');
 assert.ok(target,'Chrome created a real side-panel target');
 const {sessionId}=await cdp.send('Target.attachToTarget',{targetId:target.targetId,flatten:false});
 let callId=0;const pending=new Map();
 cdp.on('Target.receivedMessageFromTarget',event=>{
  if(event.sessionId!==sessionId)return;
  const reply=JSON.parse(event.message),callback=pending.get(reply.id);
  if(callback){pending.delete(reply.id);reply.error?callback.reject(Error(reply.error.message)):callback.resolve(reply.result);}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++callId;pending.set(id,{resolve,reject});
  cdp.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method,params})}).catch(reject);
 });
 const observed=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
   for(let i=0;i<60;i++){if(document.getElementById('source-card')&&!document.getElementById('source-card').hidden)break;await new Promise(r=>setTimeout(r,50));}
   return {hidden:document.getElementById('source-card')?.hidden,notice:document.getElementById('notice')?.textContent,tabs:await chrome.tabs.query({active:true,currentWindow:true})};
 })()`});
 assert.equal(observed.result?.value?.hidden,false,JSON.stringify(observed));
 await cdp.send('Target.detachFromTarget',{sessionId});
 const sourceTab=await worker.evaluate(async()=>Number(Object.keys(await chrome.storage.session.get(null)).find(k=>k.startsWith('capture:')).split(':')[1]));
 const panel=await context.newPage();panel.on('pageerror',e=>errors.push(e.message));
 await panel.goto('chrome-extension://'+id+'/panel.html');
 await panel.evaluate(async tabId=>{await chrome.tabs.update(tabId,{active:true});},sourceTab);
 await panel.waitForTimeout(300);
 const viewer=panel.frameLocator('#viewer');
 await viewer.locator('canvas').waitFor();await panel.waitForTimeout(2000);
 assert.equal(await viewer.locator('#solution-count').innerText(),'2');
 await assertFigureAnnotations(viewer,'');
 await assertDestinationSetup(viewer);
 const initialShoulder=await viewer.locator('#q2').innerText();
 await panel.getByRole('button',{name:'Expand',exact:true}).click();
 assert.equal(await viewer.getByRole('button',{name:'Start (a)',exact:true}).getAttribute('aria-pressed'),'true');
 await panel.getByRole('button',{name:'Collapse',exact:true}).click();
 await viewer.getByLabel('X value',{exact:true}).fill('2.25');await viewer.getByLabel('X value',{exact:true}).press('Tab');
 await viewer.getByRole('button',{name:'Solution A (b)',exact:true}).click();await assertFigureAnnotations(viewer,'ᴬ');
 await panel.setViewportSize({width:420,height:1000});
 await panel.screenshot({path:'test/artifacts/sidebar.png',fullPage:true});
 await panel.getByRole('button',{name:'Expand',exact:true}).click();assert.equal(await panel.locator('body').getAttribute('class'),'expanded');await panel.waitForTimeout(100);assert.equal(await viewer.locator('.identity').isVisible(),true);
 await panel.keyboard.press('Escape');assert.equal(await panel.locator('#expand').getAttribute('aria-pressed'),'false');
 for(const width of [330,420,760]){
  await panel.setViewportSize({width,height:1000});
  for(let cycle=0;cycle<2;cycle++){
   await panel.getByRole('button',{name:'Expand',exact:true}).click();
   await viewer.locator('body:not(.embedded)').waitFor();await panel.waitForTimeout(100);
   await assertNarrowLayout(viewer);await assertCompactFraming(viewer);
   assert.equal(await viewer.getByLabel('X value',{exact:true}).inputValue(),'2.25');
   assert.equal(await viewer.getByRole('button',{name:'Solution A (b)',exact:true}).getAttribute('aria-pressed'),'true');
   await panel.screenshot({path:'test/artifacts/expanded-'+width+'.png'});
   await panel.getByRole('button',{name:'Collapse',exact:true}).click();
   await viewer.locator('body.embedded').waitFor();await panel.waitForTimeout(100);
   await assertNarrowLayout(viewer);
  }
 }
 await viewer.getByRole('button',{name:'2D schematic',exact:true}).click();await panel.waitForTimeout(1250);
 await assertSmoothCurves(viewer,'collapsed sidebar');
 await assertGripperDrawn(viewer);
 await assertFigureAnnotations(viewer,'ᴬ');
 await panel.screenshot({path:'test/artifacts/sidebar-2d.png',fullPage:true});

 await viewer.getByRole('button',{name:'Outside',exact:true}).click();
 await viewer.locator('#stage').press('Shift+ArrowLeft');
 await panel.getByRole('button',{name:'Expand',exact:true}).click();
 await panel.getByRole('button',{name:'Collapse',exact:true}).click();
 const opened=context.waitForEvent('page');await panel.getByRole('button',{name:'New window ↗',exact:true}).click();const full=await opened;
 await full.waitForLoadState();await full.locator('canvas').waitFor();
 assert.equal(await full.getByLabel('X value',{exact:true}).inputValue(),'4.90');
 assert.equal(await full.locator('#solution-count').innerText(),'0');
 const saved=JSON.parse(decodeURIComponent(new URL(full.url()).hash.slice(7)));assert.equal(saved.key,'front-1');assert.equal(saved.pose.length,3);assert.equal(saved.labels,true);assert.equal(saved.starting,false);
 assert.ok(saved.cameraPan.some(v=>Math.abs(v)>.01),'Panning survives expansion, collapse and pop-out');
 await full.getByRole('button',{name:'Reachable',exact:true}).click();assert.equal(await full.getByRole('button',{name:'Solution A (b)',exact:true}).getAttribute('aria-pressed'),'true');
 assert.equal(await full.locator('#failure').isVisible(),false);
 await viewer.getByRole('button',{name:'Recenter camera',exact:true}).click();await panel.waitForTimeout(1250);
 await viewer.getByRole('button',{name:'Start (a)',exact:true}).click();await assertFigureAnnotations(viewer,'');await panel.waitForTimeout(200);
 const startOpened=context.waitForEvent('page');await panel.getByRole('button',{name:'New window ↗',exact:true}).click();const startFull=await startOpened;
 await startFull.waitForLoadState();await startFull.locator('canvas').waitFor();
 assert.equal(await startFull.getByRole('button',{name:'Start (a)',exact:true}).getAttribute('aria-pressed'),'true');
 const sharedStart=JSON.parse(decodeURIComponent(new URL(startFull.url()).hash.slice(7)));
 assert.ok(Math.abs(-sharedStart.pose[1]*180/Math.PI-parseFloat(initialShoulder))>1,'Pop-out captures the in-flight pose');
 await startFull.waitForFunction(()=>!document.getElementById('branch-note').textContent.startsWith('Moving to'));
 assert.equal(await startFull.locator('#q2').innerText(),initialShoulder,'The shared transition finishes at the same starting pose');
 assert.ok(parseFloat(await startFull.locator('#residual').innerText())>1);
 // The tallest figure pose, Start (a) in 2D, must clear the view controls in the expanded sidebar.
 await panel.setViewportSize({width:420,height:1000});
 await panel.getByRole('button',{name:'Expand',exact:true}).click();
 await viewer.locator('body:not(.embedded)').waitFor();await panel.waitForTimeout(1000);
 assert.equal(await viewer.locator('[data-presentation=plane]').getAttribute('aria-pressed'),'true');
 await assertFigureAnnotations(viewer,'');await assertCompactFraming(viewer);
 await panel.screenshot({path:'test/artifacts/expanded-start-2d.png'});
 await panel.getByRole('button',{name:'Collapse',exact:true}).click();
 assert.deepEqual(errors,[]);
 // The internal Figure 2 experiment is outside the reader demo.
 await page.bringToFront();
 await page.locator('img').evaluate(img => {img.src = new URL('ik_2Rb.png', img.src).href;});
 await page.locator('img').click();
 await panel.locator('#notice').filter({hasText:'No prepared study'}).waitFor();
 assert.equal(await panel.locator('#experience').isVisible(),false);
 assert.equal(await panel.locator('#viewer').getAttribute('src'),null);
 assert.equal(await panel.locator('textarea, #generate, #agent').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: reader-only extension, linked and unsupported figures, expand/collapse and pop-out state.');
}finally{await context.close();await rm(profile,{recursive:true,force:true});}
