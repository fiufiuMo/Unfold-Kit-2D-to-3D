import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
const url=process.env.UNFOLD_DEMO_URL || pathToFileURL(resolve('dist/index.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 await mkdir('test/artifacts',{recursive:true});
 const html=await readFile('dist/index.html','utf8');
 const startup=await browser.newPage({viewport:{width:1440,height:900}});
 await startup.route('http://127.0.0.1/startup.html',route=>route.fulfill({contentType:'text/html',body:html.replace('<script type="module">','<script type="module">await new Promise(resolve=>{window.resumeStartup=resolve;});')}));
 await startup.addInitScript(()=>{
  localStorage.setItem('brick-manual-page','13');
  const digest=crypto.subtle.digest.bind(crypto.subtle);
  crypto.subtle.digest=(...args)=>new Promise(resolve=>{window.resumeBooklet=()=>resolve(digest(...args));});
 });
 for(const refresh of [false,true]){
  if(refresh)await startup.reload();else await startup.goto('http://127.0.0.1/startup.html');
  await startup.waitForFunction(()=>typeof window.resumeStartup==='function');
  for(const width of [1440,390]){
   await startup.setViewportSize({width,height:900});
   assert.equal(await startup.locator('#loading').isVisible(),true,'Startup has a readable loading status before JavaScript initializes');
   for(const selector of ['.sidebar','.timeline','.workbench','.workspace-modes'])assert.equal(await startup.locator(selector).isVisible(),false,`${selector} does not flash on initial load or refresh`);
   if(!refresh)await startup.screenshot({path:`test/artifacts/startup-${width}.png`});
  }
  await startup.setViewportSize({width:1440,height:900});
  await startup.evaluate(()=>window.resumeStartup());
  await startup.waitForFunction(()=>typeof window.resumeBooklet==='function');
  assert.equal(await startup.locator('#loading').isVisible(),true,'Loading remains visible while the booklet opens');
  assert.equal(await startup.locator('.workbench').isVisible(),false,'Uninitialized playback controls stay hidden');
  await startup.evaluate(()=>window.resumeBooklet());
  await startup.locator('body[aria-busy=false]').waitFor();
  await startup.locator('#pdf-page[data-page="13"][data-ready=true][aria-busy=false]').waitFor();
  await startup.locator('#stage[data-ready=true][data-visible-parts]').waitFor();
  assert.equal(await startup.locator('#loading').isVisible(),false);
  assert.equal(await startup.locator('.sidebar').isVisible(),false);
  assert.equal(await startup.locator('#help-controls').isVisible(),true);
  assert.equal(await startup.locator('#stage').getAttribute('data-page-playing'),'false','Startup preserves the restored page without autoplay');
 }
 await startup.close();
 console.log('PASS: initial load and refresh hide the unfinished explorer until the reading workspace is ready.');
 const page=await browser.newPage({viewport:{width:1560,height:1000},deviceScaleFactor:1});
 const pdfReady=()=>page.locator('#pdf-page[data-ready=true][aria-busy=false]').waitFor();
 async function clickPrintedPiece(x,y,id){
  const paper=await page.locator('#pdf-page').boundingBox();
  await page.mouse.click(paper.x+x/1000*paper.width,paper.y+y/631*paper.height);
  assert.equal(await page.locator('#page-piece').inputValue(),`part-${id}`,`Printed piece at ${x}, ${y}`);
  assert.ok(await page.locator(`.step-piece-group:visible [data-piece-ids~="part-${id}"][aria-pressed=true]`).isVisible());
 }
 async function jumpPage(n){await page.locator('#pdf-page-number').fill(String(n));await page.locator('#pdf-page-number').press('Enter');await page.locator(`#pdf-page[data-page="${n}"][aria-busy=false]`).waitFor();}
 async function finishPage(){if(await page.locator('#page-step').isVisible())await page.locator('#page-step').selectOption(await page.locator('#page-step option').last().getAttribute('value'));await page.waitForTimeout(80);}
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.locator('#stage[data-ready=true]').waitFor();await pdfReady();
 assert.equal(await page.locator('#failure').isVisible(),false);
 assert.equal(await page.locator('#source, input[type=file]').count(),0,'The bundled booklet needs no duplicate manual button or file picker');
 assert.equal(await page.locator('#help-inspector').count(),0,'The lower question/feedback panel is removed');
 assert.equal(await page.locator('.sidebar').isVisible(),false);
 assert.equal(await page.locator('#page-speed').inputValue(),'2','Individual assembly steps default to the former 2× rate');
 assert.equal(await page.locator('#page-speed option:checked').innerText(),'1×','The faster default is labeled 1×');
 assert.deepEqual(await page.locator('#page-speed option').evaluateAll(options=>options.map(o=>[o.value,o.textContent])),[['1','0.5×'],['2','1×'],['4','2×'],['8','4×']],'Part speeds are relabeled and the former 0.5× rate is removed');
 await jumpPage(10);await page.locator('#page-progress').fill('3.7');
 const flower=page.locator('[data-element="4624184"] .piece-select'),marker=page.locator('#piece-marker');
 await flower.click();await page.locator('#piece-marker[data-part="part-42"]').waitFor();
 assert.equal(await page.locator('#page-progress').inputValue(),'3.7','Showing the pointer preserves the selected piece’s position');
 assert.equal(await page.locator('#piece-marker-label strong').innerText(),'Selected piece');
 assert.equal(await flower.evaluate(el=>getComputedStyle(el,'::after').content),'"Selected"','The card carries a matching selection badge');
 const dotBefore=await page.locator('#piece-marker-dot').getAttribute('cx');
 await page.locator('#stage').press('ArrowLeft');await page.waitForTimeout(80);
 assert.notEqual(await page.locator('#piece-marker-dot').getAttribute('cx'),dotBefore,'The pointer follows camera movement');
 for(const size of [{width:1560,height:1000},{width:1024,height:768},{width:390,height:844}]){
  await page.setViewportSize(size);await page.waitForTimeout(200);
  const bounds=await page.locator('#stage').boundingBox(),label=await page.locator('#piece-marker-label').boundingBox();
  assert.ok(label.x>=bounds.x&&label.y>=bounds.y&&label.x+label.width<=bounds.x+bounds.width&&label.y+label.height<=bounds.y+bounds.height,'The selection label stays inside the resized viewport');
  assert.equal(await marker.evaluate(el=>getComputedStyle(el).pointerEvents),'none','The pointer does not block model gestures');
  await page.locator('#build-assistant').screenshot({path:`test/artifacts/selection-${size.width}.png`});
 }
 await page.setViewportSize({width:1560,height:1000});await page.waitForTimeout(200);
 for(let i=0;i<14;i++)await page.locator('#stage').press('ArrowDown');
 await page.waitForTimeout(80);
 assert.equal(await marker.getAttribute('data-occluded'),'false','The pointer uses the visible rim of a partially obscured flower');
 await page.locator('#help-preview').screenshot({path:'test/artifacts/selection-partly-covered.png'});
 await jumpPage(13);await finishPage();await page.locator('#page-piece').selectOption('part-7');
 for(let i=0;i<12;i++)await page.locator('#stage').press('ArrowUp');
 await page.locator('#piece-marker[data-part="part-7"][data-occluded=true]').waitFor();
 assert.equal(await page.locator('#piece-marker-note').innerText(),'Behind other pieces');
 await page.locator('#help-preview').screenshot({path:'test/artifacts/selection-occluded.png'});
 for(let i=0;i<40;i++)await page.locator('#stage').press('Shift+ArrowLeft');
 await marker.waitFor({state:'hidden'});
 assert.equal(await page.locator('#page-piece').inputValue(),'part-7','Panning offscreen hides the pointer without clearing selection');
 await page.locator('#stage').press('Home');await marker.waitFor();
 await page.locator('#stage').press('Escape');await marker.waitFor({state:'hidden'});
 await jumpPage(10);await page.locator('#page-progress').fill('0');await page.locator('#page-piece').selectOption('part-42');await marker.waitFor();
 assert.equal(await page.locator('#piece-marker-note').innerText(),'Placement preview','Unplaced pieces point to their destination preview');
 await jumpPage(13);await marker.waitFor({state:'hidden'});
 console.log('PASS: selection pointer, matching card badge, camera tracking, desktop/mobile bounds, occlusion and destination previews.');
 await jumpPage(13);await page.locator('#page-progress').fill('0.5');await page.locator('#page-piece').selectOption('part-60');
 await page.getByRole('combobox',{name:'Animation speed',exact:true}).selectOption('2');
 assert.equal(await page.locator('#page-progress').inputValue(),'0.5','Changing speed preserves the paused playback position');
 assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'part-60','Changing speed preserves the selected piece');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 await jumpPage(1);assert.equal(await page.locator('#page-speed').inputValue(),'4','Whole-model demonstrations have a separate fast default');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','The first non-instruction page plays the full build once');
 await page.locator('#page-speed').selectOption('1');
 for(const [n,button] of [[2,'build-next'],[1,'build-previous'],[27,null],[28,'pdf-next'],[27,'pdf-previous']]){
  const before=Number(await page.locator('#page-progress').inputValue());
  if(button){await page.locator(`#${button}`).click();await page.locator(`#pdf-page[data-page="${n}"][aria-busy=false]`).waitFor();}else await jumpPage(n);
  assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true',`The full build keeps playing when moving to page ${n}`);
  const after=Number(await page.locator('#page-progress').inputValue());
  assert.ok(after>=before&&after<133,'Page navigation preserves animation progress without restarting or completing it');
  assert.equal(await page.locator('#page-speed').inputValue(),'1','Page navigation preserves the chosen playback speed');
 }
 await page.locator('#page-progress').fill('42.5');await page.locator('#page-piece').selectOption('part-76');
 await page.locator('#stage').press('ArrowRight');await page.locator('#stage').press('+');
 const pausedView=await page.locator('#stage canvas').screenshot();
 await page.locator('#build-next').click();await pdfReady();
 assert.equal(await page.locator('#page-progress').inputValue(),'42.5','Navigation preserves the exact paused position');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','A paused full build stays paused on the next page');
 assert.equal(await page.locator('#page-piece').inputValue(),'part-76','Navigation preserves the selected piece');
 assert.ok(pausedView.equals(await page.locator('#stage canvas').screenshot()),'Navigation preserves the current camera and model view');
 await page.locator('#page-speed').selectOption('4');await page.locator('#page-play').click();
 await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false',{},{timeout:15000});
 assert.equal(await page.locator('#page-progress').inputValue(),'133','The automatic full build stops when complete');
 await page.locator('#page-progress').fill('0');await page.locator('#page-play').click();await page.waitForTimeout(400);
 const fastProgress=Number(await page.locator('#page-progress').inputValue());
 assert.ok(fastProgress>5&&fastProgress<16,'The whole model advances at the fast default pace');
 await page.locator('#page-speed').selectOption('0.5');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Changing speed while playing keeps playback running');
 const slowerStart=Number(await page.locator('#page-progress').inputValue());
 assert.ok(slowerStart>=fastProgress,'Changing speed does not rewind the build');
 await page.waitForTimeout(600);
 const slowerAdvance=Number(await page.locator('#page-progress').inputValue())-slowerStart;
 assert.ok(slowerAdvance>.5&&slowerAdvance<3,'The selected slower rate takes effect immediately');
 await page.locator('#page-play').click();await page.locator('#page-speed').selectOption('4');
 await jumpPage(13);assert.equal(await page.locator('#page-speed').inputValue(),'2','Whole-model speed changes leave the individual-step preference intact');
 await page.locator('#page-speed').selectOption({label:'1×'});await page.locator('#page-restart').click();await page.waitForTimeout(600);await page.locator('#page-play').click();
 const normalProgress=Number(await page.locator('#page-progress').inputValue());
 assert.ok(normalProgress>.8&&normalProgress<1.5,'The new 1× runs at the former 2× pace: 0.55 seconds per action');
 await page.locator('#page-speed').selectOption({label:'0.5×'});await page.locator('#page-restart').click();await page.waitForTimeout(600);await page.locator('#page-play').click();
 const slowProgress=Number(await page.locator('#page-progress').inputValue());
 assert.ok(slowProgress>.4&&slowProgress<.8,'The new 0.5× retains the former 1× pace: 1.1 seconds per action');
 for(const n of [2,26,27,28,1]){
  await jumpPage(n);
  assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false',`Page ${n} does not repeat the full-build introduction`);
  assert.equal(await page.locator('#page-progress').inputValue(),'133','Later non-instruction pages show the completed set');
 }
 await page.reload();await pdfReady();await jumpPage(2);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Refreshing the tab does not re-enable the introduction');
 await jumpPage(3);assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Instruction pages keep their assembly animation');
 await jumpPage(27);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 await page.waitForFunction(()=>document.getElementById('stage').dataset.visibleParts==='133');
 assert.equal(await page.locator('#toggle-inventory').count(),0,'The separate element-types view is removed');
 assert.equal(await page.locator('#page-progress').inputValue(),'133');
 for(const n of [13,1]){
  await jumpPage(n);
  const slider=await page.locator('#page-progress').boundingBox();
  await page.mouse.click(slider.x+slider.width*.35,slider.y+slider.height/2);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'page-progress','Mouse seeking keeps focus on the timeline');
  const sought=Number(await page.locator('#page-progress').inputValue()),scroll=await page.evaluate(()=>scrollY);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Space resumes directly after a mouse seek');
  await page.waitForTimeout(100);
  assert.ok(Number(await page.locator('#page-progress').inputValue())>sought,'Playback continues from the mouse-selected position');
  await page.keyboard.down('Space');await page.keyboard.down('Space');await page.keyboard.up('Space');
  assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Space pauses on the focused timeline without repeating');
  const paused=await page.locator('#page-progress').inputValue();await page.waitForTimeout(100);
  assert.equal(await page.locator('#page-progress').inputValue(),paused);
  assert.equal(await page.evaluate(()=>scrollY),scroll,'Space on the timeline does not scroll the page');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'page-progress');
  await page.keyboard.press('ArrowRight');
  assert.ok(Number(await page.locator('#page-progress').inputValue())>Number(paused),'Timeline arrow-key seeking still works');
 }
 for(const id of ['pdf-next','build-next','page-restart']){
  await jumpPage(13);await page.locator(`#${id}`).click();await pdfReady();await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>document.activeElement.id),id);
  const currentPage=await page.locator('#pdf-page-number').inputValue(),currentStep=await page.locator('#step-tabs [aria-pressed=true]').getAttribute('data-step-group');
  const playing=await page.locator('#stage').getAttribute('data-page-playing'),before=Number(await page.locator('#page-progress').inputValue());
  for(const expected of [String(playing!=='true'),playing]){
   await page.keyboard.press('Space');
   assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),expected,`Space only toggles playback after clicking ${id}`);
   assert.equal(await page.locator('#pdf-page-number').inputValue(),currentPage,'Space does not activate the focused page navigation button');
   assert.equal(await page.locator('#step-tabs [aria-pressed=true]').getAttribute('data-step-group'),currentStep,'Space keeps the current printed step');
   if(id==='page-restart')assert.ok(Number(await page.locator('#page-progress').inputValue())>=before,'Space does not restart the animation again');
  }
 }
 await page.locator('#page-progress').fill('0.5');await page.locator('#page-speed').selectOption({label:'1×'});
 await page.locator('#page-speed').press('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Space controls playback when the speed picker has focus');
 await page.keyboard.press('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 assert.equal(await page.locator('#page-speed').inputValue(),'2','Space leaves the chosen speed unchanged');
 for(const size of [{width:1280,height:720},{width:1366,height:768},{width:1440,height:900},{width:1024,height:768},{width:1920,height:1080}]){
  await page.setViewportSize(size);await page.waitForTimeout(350);
  for(const n of [3,13,15,18,23]){
   await jumpPage(n);await page.locator('#step-tabs button').first().click();await pdfReady();
   const fit=await page.evaluate(()=>{
    const visible=selector=>[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length).map(el=>{const r=el.getBoundingClientRect();return {id:el.id||el.className,top:r.top,bottom:r.bottom,left:r.left,right:r.right};});
    const pdf=document.getElementById('pdf-scroll'),stage=document.getElementById('stage');
    return {pageHeight:document.documentElement.scrollHeight,pageWidth:document.documentElement.scrollWidth,viewportHeight:innerHeight,viewportWidth:innerWidth,pdfFits:pdf.scrollHeight<=pdf.clientHeight+1&&pdf.scrollWidth<=pdf.clientWidth+1,stageHeight:stage.getBoundingClientRect().height,controls:visible('#page-play,#page-speed,#page-restart,#build-previous,#build-next,#page-progress,.piece-select')};
   });
   assert.ok(fit.pageHeight<=fit.viewportHeight&&fit.pageWidth<=fit.viewportWidth,`Desktop page ${n} fits ${size.width} × ${size.height}`);
   assert.ok(fit.pdfFits,'Fit page shows the entire booklet page without inner scrolling');
   assert.ok(fit.stageHeight>=140,'The 3D view retains usable height');
   for(const control of fit.controls)assert.ok(control.top>=0&&control.bottom<=size.height&&control.left>=0&&control.right<=size.width,`${control.id} stays on screen`);
   const pieces=await page.locator('.step-piece-group:not([hidden]) .piece-select').evaluateAll(cards=>cards.map(card=>{
    const name=card.querySelector('strong'),color=card.querySelector('small'),nameBox=name.getBoundingClientRect(),colorBox=color.getBoundingClientRect(),cardBox=card.getBoundingClientRect();
    return {name:name.textContent,nameHeight:nameBox.height,lineHeight:parseFloat(getComputedStyle(name).lineHeight),nameBottom:nameBox.bottom,colorTop:colorBox.top,colorBottom:colorBox.bottom,cardBottom:cardBox.bottom};
   }));
   for(const piece of pieces){
    assert.ok(piece.nameHeight>=piece.lineHeight-.5,`${piece.name} has an unclipped line of text at ${size.width} × ${size.height}`);
    assert.ok(piece.nameBottom<=piece.colorTop&&piece.colorBottom<piece.cardBottom,'Piece labels fit without overlapping');
   }
   if(n===15||n===18||n===23){
    const picker=await page.locator('#page-piece').boundingBox();
    assert.ok(picker.y-Math.max(...pieces.map(p=>p.cardBottom))<=16,'Single-row trays keep the picker close to the pieces');
   }
   if(n===15&&size.width===1440)await page.screenshot({path:'test/artifacts/desktop-compact-pieces.png'});
   if(n===3||n===15){
    const stage=await page.locator('#stage').boundingBox();
    if(n===3)await page.getByRole('button',{name:'Broom hand',exact:true}).click();
    else await page.locator('.step-piece-group:not([hidden]) .piece-select').nth(1).click();
    const picker=await page.locator('#page-piece').boundingBox(),details=await page.locator('#piece-details').boundingBox();
    assert.ok(details.x>=picker.x+picker.width&&Math.abs(details.y-picker.y)<=2,'Piece actions sit beside the picker');
    assert.ok(picker.width>=60&&details.x+details.width<=size.width,'The picker and its actions fit the narrow desktop');
    assert.deepEqual(await page.locator('#stage').boundingBox(),stage,'Selecting a piece keeps the model viewport fixed');
    if(n===3){const hand=await page.locator('#hand-controls').boundingBox();assert.ok(hand.y+hand.height<=picker.y,'Wrist controls stay above the picker');}
    if(n===15&&size.width===1440)await page.screenshot({path:'test/artifacts/desktop-compact-piece-selected.png'});
    await page.locator('#page-piece').selectOption('');
   }
  }
  await page.screenshot({path:`test/artifacts/desktop-fit-${size.width}.png`});
  const bar=await page.locator('#help-controls').boundingBox(),range=await page.locator('#page-progress').boundingBox(),stageBefore=await page.locator('#stage').boundingBox();
  assert.ok(bar.width>=size.width-2&&bar.y+bar.height<=size.height,'Playback spans the bottom of the window');
  assert.ok(range.width>=size.width*.55,`The ${range.width}px scrubber keeps most of the ${size.width}px desktop width`);
  assert.ok(stageBefore.y+stageBefore.height<=bar.y,'Playback does not cover the 3D view');
  await page.mouse.click(range.x+range.width*.35,range.y+range.height/2);
  const scrubbed=Number(await page.locator('#page-progress').inputValue());
  assert.ok(scrubbed>0&&scrubbed<Number(await page.locator('#page-progress').getAttribute('max')),'The long scrubber seeks the animation');
  assert.deepEqual(await page.locator('#stage').boundingBox(),stageBefore,'Scrubbing leaves the model viewport fixed');
  await page.mouse.move(range.x+range.width*.35,range.y+range.height/2);await page.mouse.down();await page.mouse.move(range.x+range.width*.65,range.y+range.height/2,{steps:5});await page.mouse.up();
  assert.ok(Number(await page.locator('#page-progress').inputValue())>scrubbed,'Dragging the thumb seeks forward');
  await page.locator('#page-progress').press('ArrowRight');
  assert.ok(Number(await page.locator('#page-progress').inputValue())>scrubbed,'The scrubber supports keyboard adjustment');
  await page.locator('#step-tabs button').first().click();
  if(size.width===1280)await page.screenshot({path:'test/artifacts/desktop-bottom-playback.png'});
  await jumpPage(1);
  const hat=await page.locator('#page-step option').evaluateAll(options=>options.find(option=>/witch hat/i.test(option.textContent)).value);
  await page.locator('#page-step').selectOption(hat);
  assert.ok(await page.locator('#page-step optgroup').count()>1,'The full replay groups actions by assembly');
  assert.match(await page.locator('#page-step').getAttribute('title'),/Assemble the characters · /,'The full action remains available as a tooltip');
  const transport=await page.evaluate(()=>{
   const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
   const select=document.getElementById('page-step'),context=document.createElement('canvas').getContext('2d');context.font=getComputedStyle(select).font;
   return {back:box('page-back'),play:box('page-play'),next:box('page-forward'),range:box('page-progress'),select:box('page-step'),speed:box('page-speed'),reset:box('page-restart'),textWidth:context.measureText(select.selectedOptions[0].textContent).width};
  });
  assert.ok(transport.back.x<transport.play.x&&transport.play.x<transport.next.x&&transport.next.x<transport.range.x,'Previous, play and next form one group before the scrubber');
  assert.ok(transport.textWidth+40<=transport.select.width,'The selected piece name fits instead of clipping behind repeated assembly text');
  for(const button of [transport.back,transport.next,transport.select,transport.speed,transport.reset])assert.equal(button.height,transport.play.height,'Playback controls have matching heights');
  assert.ok(transport.speed.x>=transport.select.x+transport.select.width&&transport.reset.x>=transport.speed.x+transport.speed.width,'Speed fits between the action picker and restart');
  await page.locator('#page-play').focus();
  assert.equal(await page.locator('#page-play').evaluate(el=>getComputedStyle(el).outlineStyle),'solid','Keyboard focus remains visible');
  if(size.width===1440)await page.screenshot({path:'test/artifacts/desktop-playback-refined.png'});
  await page.locator('#page-progress').fill('0');
  assert.deepEqual(await page.locator('#page-progress').boundingBox(),transport.range,'Progress percentage changes do not shift the scrubber');
 }
 assert.equal(await page.locator('#playback-details').count(),0,'There is no expanding playback panel');
 await page.setViewportSize({width:1280,height:720});await page.waitForTimeout(350);await jumpPage(3);
 await page.locator('#step-tabs button').first().click();
 await page.screenshot({path:'test/artifacts/desktop-fit-characters.png'});
 const beforeHand=await page.locator('#stage').boundingBox();
 await page.getByRole('button',{name:'Broom hand',exact:true}).click();
 const handPanel=await page.locator('#hand-controls').boundingBox(),handStage=await page.locator('#stage').boundingBox();
 assert.ok(handPanel.y+handPanel.height<=handStage.y,'Wrist controls use the piece area without overlapping the model');
 assert.deepEqual(handStage,beforeHand,'Selecting a hand leaves the viewport fixed');
 await page.waitForTimeout(750);await pdfReady();
 await page.screenshot({path:'test/artifacts/desktop-contextual-hand.png'});
 await page.locator('#page-piece').selectOption('');
 assert.deepEqual(await page.locator('#stage').boundingBox(),beforeHand,'Leaving the hand tools keeps the same layout');
 await page.setViewportSize({width:1560,height:1000});await page.waitForTimeout(350);
 await jumpPage(23);await page.getByRole('button',{name:'Tree step 3',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Tree step 3',exact:true}).getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('.step-piece-group:not([hidden]) .piece-card').count(),3);
 assert.match(await page.locator('#tray-count').innerText(),/^3 pieces$/);
 await page.waitForFunction(()=>document.getElementById('stage').dataset.visibleParts==='6');
 await page.locator('#page-play').click();await page.waitForTimeout(4800);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Watch step stops before the next printed step');
 assert.equal(await page.locator('#page-progress').inputValue(),'4');
 await page.getByRole('button',{name:'Restart current step',exact:true}).click();
 assert.ok(Number(await page.locator('#page-progress').inputValue())<1,'Restart rewinds the completed selected step');
 assert.equal(await page.getByRole('button',{name:'Tree step 3',exact:true}).getAttribute('aria-pressed'),'true');
 await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false');
 assert.equal(await page.locator('#page-progress').inputValue(),'4','Restart stops before the next printed step');
 await page.getByRole('button',{name:'Tree step 4',exact:true}).click();
 await page.locator('.step-piece-group:not([hidden]) .piece-select').click();
 await page.locator('#page-restart').focus();await page.keyboard.press('Enter');
 let restarted=Number(await page.locator('#page-progress').inputValue());
 assert.ok(restarted>=4&&restarted<5,'Keyboard restart begins the second step without replaying the first');
 assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'','Restart clears the piece close-up');
 assert.equal(await page.getByRole('button',{name:'Tree step 4',exact:true}).getAttribute('aria-pressed'),'true');
 await page.waitForTimeout(250);await page.locator('#page-restart').click();
 restarted=Number(await page.locator('#page-progress').inputValue());
 assert.ok(restarted>=4&&restarted<4.25,'Restart also rewinds a step that is already playing');
 await page.waitForFunction(()=>document.getElementById('stage').dataset.pagePlaying==='false');
 assert.equal(await page.locator('#page-progress').inputValue(),'6');
 await page.getByRole('button',{name:'Tree step 3',exact:true}).click();
 await page.locator('.step-piece-group:not([hidden]) .piece-select').first().click();
 await page.screenshot({path:'test/artifacts/read-build-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'test/artifacts/read-build-mobile.png',fullPage:true});
 assert.equal(await page.locator('#pdf-scroll').evaluate(el=>el.classList.contains('step-focused')),true,'Mobile focuses the authored tree column');
 await page.locator('#build-next').click();await pdfReady();assert.equal(await page.locator('#pdf-page').evaluate(el=>el.style.getPropertyValue('--step-column')),'1');assert.equal(await page.getByRole('button',{name:'Tree step 4',exact:true}).getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('.step-piece-group:not([hidden]) .piece-card').count(),1);
 await page.locator('#pdf-scroll').scrollIntoViewIfNeeded();
 await clickPrintedPiece(809,379,110);
 await page.locator('#build-next').click();await pdfReady();assert.equal(await page.locator('#pdf-page-number').inputValue(),'24');
 assert.equal(await page.getByRole('button',{name:'Tree step 5',exact:true}).getAttribute('aria-pressed'),'true');
 await page.locator('#build-previous').click();await pdfReady();assert.equal(await page.locator('#pdf-page-number').inputValue(),'23');
 assert.equal(await page.getByRole('button',{name:'Tree step 4',exact:true}).getAttribute('aria-pressed'),'true');
 await page.setViewportSize({width:1560,height:1000});await page.waitForTimeout(300);
 await page.locator('#pdf-zoom-in').click();await pdfReady();assert.equal(await page.locator('#pdf-zoom').inputValue(),'1.25');
 await page.locator('#pdf-zoom-out').click();await pdfReady();assert.equal(await page.locator('#pdf-zoom').inputValue(),'1');
 assert.equal(await page.locator('#pdf-zoom-out').isDisabled(),true);
 await jumpPage(11);await page.getByRole('button',{name:'House step 12',exact:true}).click();
 assert.equal(await page.locator('#tray-empty').isVisible(),true,'Assembly placement steps remain reachable without new loose pieces');
 await page.locator('#build-next').click();assert.equal(await page.getByRole('button',{name:'House step 13',exact:true}).getAttribute('aria-pressed'),'true');
 await jumpPage(17);await page.getByRole('button',{name:'House step 19',exact:true}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('#tray-empty').isVisible(),true);
 const counts=[133,133,13,2,6,13,22,31,41,8,51,55,62,70,75,3,78,84,89,94,102,3,8,14,18,133,133,133];
 // Source landmarks in the 1000 × 631 booklet render, independent of the hotspot bounds.
 const printedClicks={
  4:[[166,77,1],[560,480,2]],5:[[183,70,3],[696,420,5]],6:[[214,66,9],[679,488,13]],
  7:[[253,65,18],[749,457,22]],8:[[271,51,25],[859,422,47]],9:[[189,62,28],[796,461,37]],
  10:[[205,56,44],[717,402,43]],11:[[680,62,50],[875,395,51]],12:[[211,63,53],[583,400,54]],
  16:[[253,48,76],[647,487,78]],18:[[154,68,80],[628,345,84]],19:[[190,72,85],[873,312,87]],
  20:[[711,63,91],[809,275,94]],21:[[932,50,100],[849,279,101]],22:[[207,231,103],[759,458,105]],
  23:[[198,65,106],[814,377,110]],24:[[675,65,114],[252,409,111]],25:[[620,59,120],[296,379,118]],
 };
 for(let n=1;n<=28;n++){
  await jumpPage(n);assert.equal(await page.locator('#stage').isVisible(),true,`Page ${n} keeps its model visible`);
  assert.ok(Number(await page.locator('#stage').getAttribute('data-visible-parts'))>0);
  await finishPage();assert.equal(Number(await page.locator('#stage').getAttribute('data-visible-parts')),counts[n-1],`Page ${n} matches its finished assembly`);
  if([3,5,10,11,16,17,18,21,22,23,25,27].includes(n)){await page.waitForTimeout(700);await page.screenshot({path:`test/artifacts/page-${n}.png`,fullPage:true});}
  for(const [x,y,id] of printedClicks[n]||[])await clickPrintedPiece(x,y,id);
  if(n===10){
   await page.locator('#piece-details').click();
   assert.match(await page.locator('#piece-use-summary').innerText(),/after Tombstone step 4/);
   await page.keyboard.press('Escape');
  }
 }

 await jumpPage(13);await page.locator('#page-progress').fill('0.5');
 const trayPiece=page.locator('[data-guide-group="13:15"] [data-element="300401"]');
 await trayPiece.locator('.piece-select').click();
 assert.equal(await page.locator('#page-progress').inputValue(),'0.5','Tray selection preserves playback position');
 assert.equal(await trayPiece.locator('.piece-select').getAttribute('aria-pressed'),'true');
 assert.ok(await trayPiece.locator('img').evaluate(img=>img.complete&&img.naturalWidth>1),'CAD thumbnail loads');
 await page.locator('#piece-details').click();
 assert.equal(await page.locator('#piece-dialog').isVisible(),true);
 assert.match(await page.locator('#piece-use-summary').innerText(),/2 needed after House step 15/);
 assert.match(await page.locator('#piece-difference').innerText(),/1 × 1/);
 await page.waitForTimeout(150);await page.screenshot({path:'test/artifacts/piece-comparison.png',fullPage:true});
 await page.getByRole('button',{name:'Page 13 · House step 16 · 2×',exact:true}).click();
 assert.equal(await page.locator('#return-to-step').isVisible(),true);
 await page.locator('#return-to-step').click();
 assert.equal(await page.locator('#page-progress').inputValue(),'0.5','Returning restores the exact playback position');
 assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'part-60');
 await jumpPage(14);await page.locator('#page-progress').fill('0');
 const green=page.locator('[data-element="4217436"]');assert.match(await green.locator('strong').innerText(),/^4×/);
 await green.locator('.piece-select').click();await page.locator('#piece-details').click();await page.keyboard.press('Escape');assert.equal(await page.locator('#piece-dialog').isVisible(),false);
 await jumpPage(27);await page.locator('#page-progress').fill('40.5');
 await page.locator('#page-piece').selectOption('part-76');await page.waitForTimeout(750);
 assert.match(await page.locator('#page-piece option:checked').innerText(),/4535833/);
 await page.screenshot({path:'test/artifacts/page-full-model-selected.png',fullPage:true});
 await page.locator('#piece-details').click();await page.getByRole('button',{name:'Page 16 · Door step 1 · 1×',exact:true}).click();
 assert.equal(await page.locator('#pdf-page-number').inputValue(),'16');
 await page.locator('#return-to-step').click();await pdfReady();
 assert.equal(await page.locator('#pdf-page-number').inputValue(),'27');
 assert.equal(await page.locator('#page-progress').inputValue(),'40.5','Returning to page 27 restores full-build progress');
 assert.equal(await page.locator('#page-piece').inputValue(),'part-76');

 await page.getByRole('button',{name:'Restart build',exact:true}).click();await page.waitForTimeout(250);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true');
 assert.ok(Number(await page.locator('#page-progress').inputValue())>0&&Number(await page.locator('#page-progress').inputValue())<15,'Full-build restart rewinds the whole replay');
 await page.locator('#page-play').click();await page.screenshot({path:'test/artifacts/page-full-replay.png',fullPage:true});
 await jumpPage(13);await finishPage();
 await page.getByRole('button',{name:'Explain House step 16',exact:true}).click();
 assert.match(await page.locator('#page-current').innerText(),/House 16/,'Two printed steps on one page remain distinct');
 await page.getByRole('button',{name:'Explain Brick with a side stud',exact:true}).click();
 assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'part-56');
 await jumpPage(15);await finishPage();
 await page.locator('#page-piece').selectOption('part-73');
 assert.equal(await page.getByRole('button',{name:'Explain Pumpkin on the base',exact:true}).getAttribute('aria-pressed'),'true');
 await page.locator('#pdf-zoom').selectOption('2');await pdfReady();
 const hotspot=await page.getByRole('button',{name:'Explain Pumpkin on the base',exact:true}).boundingBox(),paper=await page.locator('#pdf-page').boundingBox();
 assert.ok(Math.abs((hotspot.x-paper.x)/paper.width-.494)<.002);
 await page.locator('#pdf-zoom').selectOption('1');await pdfReady();
 await page.locator('#toggle-help').click();assert.equal(await page.locator('#stage').isVisible(),false);
 await page.locator('#toggle-help').click();assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'part-73');
 await page.locator('#page-play').click();await page.waitForTimeout(500);await page.locator('#stage').focus();
 const scrollBeforeSpace=await page.evaluate(()=>scrollY);
 await page.keyboard.down('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Space pauses page assembly');
 await page.keyboard.down('Space');await page.keyboard.up('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Holding Space does not toggle repeatedly');
 assert.equal(await page.evaluate(()=>scrollY),scrollBeforeSpace,'The playback shortcut prevents page scrolling');
 const progress=Number(await page.locator('#page-progress').inputValue());assert.ok(progress>0&&progress<2,'Page playback advances at the new default pace before pausing');
 await page.waitForTimeout(150);assert.equal(Number(await page.locator('#page-progress').inputValue()),progress,'Pause stops animation');
 await page.keyboard.press('Space');await page.waitForTimeout(100);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Space resumes page assembly');
 assert.ok(Number(await page.locator('#page-progress').inputValue())>progress,'Resume continues from the paused position');
 await page.keyboard.press('Space');
 await page.locator('#pdf-page-number').press('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Typing in a page-number input does not change playback');
 await page.locator('#page-play').press('Space');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'true','Space toggles playback exactly once when the play button has focus');
 await page.locator('#page-play').press('Space');
 await page.locator('#page-progress').fill('2.5');await page.locator('#help-exit').click();await page.locator('#help-start').click();
 assert.equal(await page.locator('#page-progress').inputValue(),'2.5','Switching workspaces preserves playback position');
 await page.locator('#page-back').click();assert.equal(await page.locator('#page-progress').inputValue(),'2');
 await page.locator('#page-forward').click();assert.equal(await page.locator('#page-progress').inputValue(),'3');
 await page.locator('#page-play').click();await jumpPage(22);assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'');
 await finishPage();assert.equal(await page.locator('#stage').getAttribute('data-visible-parts'),'3','Page navigation discards the previous page animation');
 await jumpPage(3);await finishPage();
 await page.getByRole('button',{name:'Broom hand',exact:true}).focus();await page.keyboard.press('Enter');
 await page.getByRole('button',{name:'Compare sideways',exact:true}).click();assert.equal(await page.locator('#hand-turn').inputValue(),'0');
 await page.getByRole('button',{name:'Show correct grip',exact:true}).click();assert.equal(await page.locator('#hand-turn').inputValue(),'100');
 await page.getByRole('button',{name:'Bucket hand',exact:true}).click();await page.waitForTimeout(700);
 await page.screenshot({path:'test/artifacts/page-hand.png',fullPage:true});
 await page.locator('#stage').press('Escape');assert.equal(await page.locator('#stage').getAttribute('data-page-selected'),'');
 await jumpPage(20);await page.reload();await pdfReady();
 assert.equal(await page.locator('#help-start').getAttribute('aria-pressed'),'true','Reload returns to Read & Build');
 assert.equal(await page.locator('#pdf-page-number').inputValue(),'20');assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false','Reload keeps the page without unexpected autoplay');
 await jumpPage(18);await finishPage();
 const sourceBox=await page.locator('#pdf-canvas').boundingBox(),sceneBox=await page.locator('#stage').boundingBox();
 assert.ok(sourceBox.x+sourceBox.width<=sceneBox.x&&sourceBox.width>sceneBox.width,'The manual remains the larger primary pane');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const manualBox=await page.locator('#help-manual-panel').boundingBox(),viewportBox=await page.locator('.viewport').boundingBox(),controlsBox=await page.locator('#help-controls').boundingBox();
 const trayBox=await page.locator('#piece-tray').boundingBox();
 assert.ok(trayBox.y>=manualBox.y+manualBox.height&&viewportBox.y>=trayBox.y+trayBox.height&&controlsBox.y>=viewportBox.y+viewportBox.height,'Mobile orders instructions, pieces, 3D help and playback');
 await page.screenshot({path:'test/artifacts/page-mobile.png',fullPage:true});
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await pdfReady();await jumpPage(24);
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 assert.equal(await page.locator('#page-progress').inputValue(),await page.locator('#page-progress').getAttribute('max'));
 await page.locator('#page-play').click();assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 await page.locator('#page-back').click();assert.ok(Number(await page.locator('#page-progress').inputValue())<Number(await page.locator('#page-progress').getAttribute('max')),'Manual stepping remains available with reduced motion');
 await page.getByRole('button',{name:'Tree step 5',exact:true}).click();
 const reducedStepEnd=await page.locator('#page-progress').inputValue();
 await page.locator('#page-back').click();await page.locator('#page-restart').click();
 assert.equal(await page.locator('#page-progress').inputValue(),reducedStepEnd,'Reduced-motion restart shows the selected step result immediately');
 assert.equal(await page.locator('#stage').getAttribute('data-page-playing'),'false');
 assert.equal(await page.getByRole('button',{name:'Tree step 5',exact:true}).getAttribute('aria-pressed'),'true');
 await page.setViewportSize({width:1560,height:1000});await page.emulateMedia({reducedMotion:'no-preference'});
 console.log('PASS: all 28 page models, exact final piece counts, page autoplay/pause/scrub/stepping, hand controls, linked PDF regions, embedded booklet, reload, desktop/mobile and reduced motion.');
 await mkdir('test/artifacts',{recursive:true});await page.locator('#help-exit').click();await page.waitForTimeout(750);await page.screenshot({path:'test/artifacts/desktop.png',fullPage:true});
 const total=Number(await page.locator('#timeline').getAttribute('max'));assert.equal(total,133);
 const tree=()=>page.getByRole('button',{name:'Explore Tree & bat',exact:true}).boundingBox();
 const home=await tree(),stage=await page.locator('#stage').boundingBox();
 await page.locator('[data-section=ground]').click();
 for(const button of ['left','right']){
  const before=await tree();
  if(button==='left')await page.keyboard.down('Shift');
  await page.mouse.move(stage.x+30,stage.y+stage.height*.6);await page.mouse.down({button});
  await page.mouse.move(stage.x+100,stage.y+stage.height*.6+40,{steps:5});await page.mouse.up({button});
  if(button==='left')await page.keyboard.up('Shift');
  await page.waitForTimeout(80);const after=await tree();
  assert.ok(Math.abs(after.x-before.x-70)<1&&Math.abs(after.y-before.y-40)<1,'Mouse pan translates the model without orbiting');
  assert.equal(await page.locator('#detail-title').innerText(),'Base & porch');
  assert.equal(await page.locator('#timeline').inputValue(),'133');
  await page.locator('#stage').press('Home');await page.waitForTimeout(750);
  const reset=await tree();assert.ok(Math.abs(reset.x-home.x)<1&&Math.abs(reset.y-home.y)<1,'Home restores centered framing');
 }
 await page.locator('#stage').press('Shift+ArrowLeft');await page.locator('#stage').press('Shift+ArrowDown');await page.waitForTimeout(80);
 const keyboard=await tree();assert.ok(Math.abs(keyboard.x-home.x+40)<1&&Math.abs(keyboard.y-home.y-40)<1);
 await page.locator('#reset').click();await page.waitForTimeout(750);
 const touch=await page.context().newCDPSession(page);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
 const fingers=[{x:stage.x+30,y:stage.y+stage.height*.6,id:1},{x:stage.x+130,y:stage.y+stage.height*.6,id:2}];
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers.map(p=>({...p,x:p.x+45,y:p.y+30}))});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(80);
 const moved=await tree();assert.ok(Math.abs(moved.x-home.x-45)<2&&Math.abs(moved.y-home.y-30)<2,'Two fingers pan the scene');
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});await touch.detach();
 await page.locator('#reset').click();await page.waitForTimeout(750);
 await page.locator('#exploded').click();await page.waitForTimeout(1000);assert.ok(Number(await page.locator('#stage').getAttribute('data-exploded'))>.99);await page.screenshot({path:'test/artifacts/exploded.png',fullPage:true});
 await page.locator('[data-section=ground]').click();await page.locator('#isolate').click();await page.waitForTimeout(700);
 await page.locator('[data-view=under]').click();await page.waitForTimeout(750);
 for(const key of ['ArrowLeft','ArrowLeft','ArrowLeft','ArrowUp','ArrowUp','ArrowUp','ArrowUp'])await page.locator('#stage').press(key);
 assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'true');assert.equal(await page.locator('#exploded').getAttribute('aria-pressed'),'true');
 await page.screenshot({path:'test/artifacts/base-under-exploded.png',fullPage:true});
 await page.locator('#assembled').click();await page.waitForTimeout(1000);
 await page.locator('[data-section=roof]').click();assert.equal(await page.locator('#detail-title').innerText(),'Roof & chimneys');
 await page.locator('#isolate').click();await page.waitForTimeout(700);assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'true');await page.screenshot({path:'test/artifacts/roof.png',fullPage:true});
 await page.locator('#build-section').click();await page.waitForTimeout(450);await page.locator('#play').click();assert.equal(await page.locator('#stage').getAttribute('data-scope'),'roof');
 const sectionProgress=Number(await page.locator('#timeline').inputValue());
 assert.ok(sectionProgress>3&&sectionProgress<8,'Explorer sections run at the former 2× pace by default');
 assert.equal(await page.locator('#build-speed').inputValue(),'2','Explorer sections share the faster part rate');
 assert.deepEqual(await page.locator('#build-speed option').allTextContents(),['0.5×','1×','2×','4×'],'Explorer sections use the same relabeled part speeds');
 await page.locator('#timeline').fill('0');await page.waitForTimeout(50);assert.equal(await page.locator('#stage').getAttribute('data-visible-parts'),'0');
 await page.locator('#next').click();await page.waitForTimeout(50);assert.equal(await page.locator('#stage').getAttribute('data-visible-parts'),'1');
 await page.locator('#show-whole').click();await page.waitForTimeout(700);assert.equal(await page.locator('#stage').getAttribute('data-scope'),'all');assert.equal(await page.locator('#stage').getAttribute('data-visible-parts'),String(total));
 const previousSize=page.viewportSize();
 for(const width of [1024,1440]){
  await page.setViewportSize({width,height:720});
  assert.ok(await page.locator('.inspector').evaluate(panel=>{
   const button=document.getElementById('start-build').getBoundingClientRect();
   return panel.scrollHeight<=panel.clientHeight+1 && panel.scrollTop===0 && button.height>0 && button.bottom<=Math.min(innerHeight,panel.getBoundingClientRect().bottom);
  }), 'The entire Explore overview and whole-build action fit without scrolling');
 }
 await page.setViewportSize(previousSize);
 assert.equal(await page.locator('#overview-actions button').count(),1);
 assert.equal(await page.getByRole('button',{name:/Watch House step 18/i}).count(),0);
 await page.locator('#door').click();assert.equal(await page.locator('#door').getAttribute('aria-pressed'),'true');
 await page.locator('#start-build').click();await page.waitForTimeout(450);await page.keyboard.press('Space');
 assert.equal(await page.locator('#build-speed').inputValue(),'4');
 assert.ok(Number(await page.locator('#timeline').inputValue())>5&&Number(await page.locator('#timeline').inputValue())<20,'Explorer whole-model replay also uses the fast default');
 assert.equal(await page.locator('#play').getAttribute('aria-label'),'Play build','Space pauses after clicking Start build instead of restarting the explorer build');
 const pausedBuild=await page.locator('#timeline').inputValue();await page.waitForTimeout(100);
 assert.equal(await page.locator('#timeline').inputValue(),pausedBuild);
 await page.locator('#stage').press('Space');assert.equal(await page.locator('#play').getAttribute('aria-label'),'Pause build');
 await page.locator('#stage').press('Space');
 const explorerSlider=await page.locator('#timeline').boundingBox();
 await page.mouse.click(explorerSlider.x+explorerSlider.width*.35,explorerSlider.y+explorerSlider.height/2);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'timeline');
 const explorerSought=Number(await page.locator('#timeline').inputValue());
 await page.keyboard.press('Space');assert.equal(await page.locator('#play').getAttribute('aria-label'),'Pause build','Explorer Space resumes after a mouse seek');
 await page.waitForTimeout(100);await page.keyboard.press('Space');
 assert.equal(await page.locator('#play').getAttribute('aria-label'),'Play build','Explorer Space pauses while the timeline retains focus');
 assert.ok(Number(await page.locator('#timeline').inputValue())>explorerSought);
 await page.locator('[data-stage="8"]').click();assert.match(await page.locator('#step-title').innerText(),/roof/i);
 for(const button of ['open-page','about']){
  await page.locator('#'+button).click();
  assert.equal(await page.locator('#source-dialog').isVisible(),true);
  assert.equal(await page.locator('#source-dialog iframe, #source-dialog embed, #source-dialog object').count(),0);
  assert.match(await page.locator('#pdf-link').getAttribute('href'),/6123835.pdf#page=/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#help-exit').getAttribute('aria-pressed'),'true');
 }
 await page.locator('#help-exit').click();await page.locator('#labels').click();await page.waitForTimeout(750);
 const box=await page.locator('#stage').boundingBox();let picked=false;
 for(const [fx,fy] of [[.53,.52],[.58,.52],[.5,.6],[.5,.45],[.6,.6]]){await page.mouse.click(box.x+box.width*fx,box.y+box.height*fy);if(await page.locator('#selected-piece').isVisible()){picked=true;break;}}
 assert.ok(picked,'clicking the rendered model selects an individual piece');
 await page.locator('#show-placement').click();await page.waitForTimeout(600);assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'true');await page.screenshot({path:'test/artifacts/placement.png',fullPage:true});
 await page.locator('#help-exit').click();await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(700);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test/artifacts/desktop-1280.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test/artifacts/mobile.png',fullPage:true});
 await page.locator('[data-section=tree]').click();assert.equal(await page.locator('#detail-title').innerText(),'Tree & bat');
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.locator('body[aria-busy=false]').waitFor();
 assert.equal(await page.locator('#help-exit').getAttribute('aria-pressed'),'true','Reload returns to Explore');
 assert.equal(await page.locator('#help-manual-panel').isVisible(),false);
 assert.equal(await page.locator('#view-caption').innerText(),'The complete scene');
 await page.locator('[data-section=ground]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#detail-title').innerText(),'Base & porch');
 assert.deepEqual(errors,[]);console.log('PASS: retained explorer camera, gestures, picking, section/whole replay, isolation and door behavior.');
 const unavailable=await browser.newPage();
 await unavailable.addInitScript(()=>{for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{get(){throw new DOMException('Storage unavailable','SecurityError');}});});
 await unavailable.goto(url);await unavailable.locator('#stage[data-ready=true]').waitFor();await unavailable.locator('#pdf-page[data-ready=true]').waitFor();
 await unavailable.locator('#reading-tools summary').click();
 assert.match(await unavailable.locator('#save-status').innerText(),/tab only/);
 await unavailable.locator('#help-page').selectOption('1');
 assert.equal(await unavailable.locator('#stage').getAttribute('data-page-playing'),'true');
 await unavailable.locator('#help-page').selectOption('2');
 assert.equal(await unavailable.locator('#stage').getAttribute('data-page-playing'),'true','The introduction continues across overview pages without browser storage');
 await unavailable.locator('#help-page').selectOption('3');await unavailable.locator('#help-page').selectOption('28');
 assert.equal(await unavailable.locator('#stage').getAttribute('data-page-playing'),'false','Returning from an instruction page does not restart the introduction');
 assert.equal(await unavailable.locator('#page-progress').inputValue(),'133');await unavailable.close();
 const fallback=await browser.newPage();
 await fallback.addInitScript(()=>{const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:getContext.call(this,type,...args);};});
 await fallback.goto(url);await fallback.locator('#failure').waitFor();await fallback.locator('#pdf-page[data-ready=true]').waitFor();
 await fallback.getByRole('button',{name:'Broom hand',exact:true}).click();assert.match(await fallback.locator('#page-piece-note').innerText(),/wrist peg/);
 await fallback.locator('#piece-details').click();assert.match(await fallback.locator('#piece-preview').innerText(),/unavailable/);assert.ok(await fallback.locator('#piece-uses button').count()>0);
 assert.equal(await fallback.locator('#help-source-link').isVisible(),true);await fallback.close();
 for(const embedded of ['',Buffer.from('not a PDF').toString('base64'),Buffer.from('%PDF-1.7\nbroken').toString('base64')]){
  const missing=await browser.newPage();
  await missing.route('http://127.0.0.1/manual-fallback.html',route=>route.fulfill({contentType:'text/html',body:html.replace(/(<script id="manual-pdf"[^>]*>)[\s\S]*?(<\/script>)/,`$1${embedded}$2`)}));
  await missing.goto('http://127.0.0.1/manual-fallback.html');await missing.locator('#stage[data-ready=true]').waitFor({state:'attached'});
  if(embedded)await missing.locator('#help-source-status').filter({hasText:'could not be opened'}).waitFor();
  assert.equal(await missing.locator('#manual-empty').isVisible(),true);
  assert.match(await missing.locator('#help-source-link').getAttribute('href'),/6123835.pdf$/);
  assert.equal(await missing.locator('#pdf-page-number').isDisabled(),true);
  await missing.locator('#help-exit').click();assert.equal(await missing.locator('#stage').isVisible(),true);
  await missing.close();
 }
 console.log('PASS: missing/invalid embedded booklet, unavailable storage and WebGL retain useful fallbacks.');
}finally{await browser.close();}
