import * as T from 'three';
import {createExplanationScene} from '@2d3d/unfold-kit/template/scene';
import {bindCameraControls,createViewTransition,frameCamera,panCamera,projectPoint,rayFromPointer,pickPart} from '@2d3d/unfold-kit';
import {buildModel} from './model.js';
import {sections,stages,sequence,sampleBuild,SOURCE,clamp,handConnections} from './lesson.js';
import {icon} from './icons.js';
import {createManualReader} from './manual.js';
import {manualRegions,validateManualRegions} from './manual-map.js';
import {createPagePlans} from './page-assembly.js';
import {INVENTORY} from './inventory.js';
import {createPieceTray} from './piece-tray.js';
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const model=buildModel(),all=sequence(model.parts);
const sectionBounds=new Map(sections.map(s=>[s.id,new T.Box3().setFromObject(model.groups.get(s.id))]));
const state={active:null,selected:null,isolated:false,explode:false,labels:true,door:false,scope:null,progress:all.length,playing:false,playUntil:null};
const playbackRates={whole:4,parts:2},speedOptions=[.5,1,2,4,8];
let fullBuildStarted=false;
try{fullBuildStarted=sessionStorage.getItem('brick-full-build-started')==='1';}catch{}
function rememberFullBuild(){if(fullBuildStarted)return;fullBuildStarted=true;try{sessionStorage.setItem('brick-full-build-started','1');}catch{}}
let ordered=all,camera,viewportRuntime,width=1,height=1,spread=0,doorAngle=0,lastStage=-1,releaseControls;
const home={az:.52,el:.39,zoom:1,target:[-1.25,6.1,0]};
const view={...home,target:home.target.slice()};
const cameraMotion=createViewTransition(view,{duration:650,reducedMotion:()=>reduced});
const raycaster=new T.Raycaster(),labelButtons=new Map();
let starting=true,reading=false,explorerView=null,pageState=null;
validateManualRegions(manualRegions,model.parts);
const sectionById=id=>sections.find(s=>s.id===id);
function say(message){$('live-status').textContent=message;}
function sectionButton(section,i){
 const button=document.createElement('button');button.className='section-button';button.dataset.section=section.id;button.setAttribute('aria-pressed','false');
 const count=model.parts.filter(p=>p.section===section.id).length;
 button.innerHTML=`<span class="section-icon">${icon(section.id)}</span><span><strong>${section.name}</strong><small>${count} modeled pieces</small></span><span class="section-index">${i+1}</span>`;
 button.onclick=()=>selectSection(section.id);$('sections').append(button);
 const label=document.createElement('button');label.className='hotspot';label.textContent=section.short;label.style.setProperty('--section-color',section.color);label.setAttribute('aria-label',`Explore ${section.name}`);label.onclick=()=>selectSection(section.id);$('part-labels').append(label);labelButtons.set(section.id,label);
}
sections.forEach(sectionButton);
function syncInspector(){
 const s=sectionById(state.active),part=model.parts.find(p=>p.id===state.selected);
 $('inspector-tag').textContent=s?'Inside the assembly':'Explore the model';
 $('section-art').innerHTML=icon(s?.id||'whole');
 $('detail-title').innerHTML=s?s.name:'Small pieces.<br>A complete scene.';
 $('detail-copy').textContent=s?s.description:'Turn the model to see how it fits together. Click any brick or choose a section to discover its construction.';
 $('section-actions').hidden=!s;$('overview-actions').hidden=!!s;$('clear-selection').hidden=!s;
 $('isolate').textContent=state.isolated?'Show surrounding parts':'Isolate section';$('isolate').setAttribute('aria-pressed',state.isolated);
 $('manual-pages').textContent=s?`Pages ${s.pages[0]}–${s.pages[1]} · ${s.short}`:'28 pages · Set 40122';
 $('selected-piece').hidden=!part;
 if(part){$('piece-name').textContent=part.name;$('piece-swatch').style.background=part.color;$('piece-position').textContent=`Element ${part.element} · Manual page 27`;}
 document.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.section===state.active));
 labelButtons.forEach((b,id)=>b.setAttribute('aria-pressed',id===state.active));
 $('view-caption').textContent=state.isolated?'One section, up close':state.explode?'How the sections connect':'The complete scene';
 $('view-title').textContent=state.isolated&&s?s.name:state.active?'See how it belongs.':'Look around. Pick a part.';
 $('door').disabled=state.isolated&&state.active!=='walls'&&state.active!=='figures';
}
function selectSection(id,partId=null){
 if(!sectionById(id))return;
 state.playing=false;state.playUntil=null;state.selected=partId;
 if(state.scope&&state.scope!==id){ordered=all;state.scope=null;state.progress=all.length;state.isolated=false;renderMilestones();}
 state.active=id;
 if(state.isolated)focusSection(id);
 syncInspector();syncPlayback();say(`${sectionById(id).name} selected. Build this section to see its assembly.`);
}
function moveCamera(to){cameraMotion.move(to);}
function resetCamera(){moveCamera(home);document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view==='iso'));}
function focusSection(id){
 const box=sectionBounds.get(id);
 const target=box.getCenter(new T.Vector3());const size=box.getSize(new T.Vector3());
 moveCamera({target:target.toArray(),zoom:clamp(13/Math.max(size.x,size.y,size.z),.8,1.9),az:.48,el:.36});
}
function setSpread(value){state.explode=value;state.playing=false;state.isolated=false;state.selected=null;if(value){state.scope=null;ordered=all;state.progress=all.length;renderMilestones();moveCamera({...home,zoom:.74,target:[-.4,6.5,.4]});}else resetCamera();$('assembled').setAttribute('aria-pressed',!value);$('exploded').setAttribute('aria-pressed',value);syncInspector();syncPlayback();}
function whole(){state.active=null;state.selected=null;state.isolated=false;state.scope=null;state.playing=false;state.playUntil=null;state.progress=all.length;ordered=all;setSpread(false);renderMilestones();syncInspector();syncPlayback();}
function beginBuild(section=null){
 if(!section)rememberFullBuild();
 state.scope=section;ordered=sequence(model.parts,section);state.progress=.001;state.playing=true;state.playUntil=null;state.explode=false;state.selected=null;state.active=section;state.isolated=!!section;lastStage=-1;
 $('assembled').setAttribute('aria-pressed','true');$('exploded').setAttribute('aria-pressed','false');renderMilestones();
 if(section)focusSection(section);else resetCamera();syncInspector();syncPlayback();say(section?`Building ${sectionById(section).name}`:'Building the whole scene');
}
function renderMilestones(){
 $('milestones').replaceChildren();
 for(let i=0;i<stages.length;i++){
  const first=ordered.findIndex(p=>p.stage===i);if(first<0)continue;
  const button=document.createElement('button');button.dataset.stage=i;button.dataset.label=stages[i].title;button.setAttribute('aria-label',`Stage ${i+1}: ${stages[i].title}`);button.title=stages[i].title;
  button.onclick=()=>{state.progress=ordered.findLastIndex(p=>p.stage===i)+1;state.playing=false;state.playUntil=null;state.selected=null;state.active=stages[i].section;syncInspector();syncPlayback();};$('milestones').append(button);
 }
}
function syncPlayback(){
 const sample=sampleBuild(ordered,state.progress),finished=state.progress>=ordered.length;
 const current=ordered[Math.min(Math.max(0,Math.ceil(state.progress)-1),ordered.length-1)];
 const stage=stages[current.stage];
 $('build-scope').textContent=state.scope?`${sectionById(state.scope).name} · Demonstration`:`Build demonstration · ${stages.length} learning stages`;
 $('step-title').textContent=finished?'Demonstration complete.':state.progress===0?'Start from the first piece.':stage.title;
 $('step-copy').textContent=finished?(state.scope?sectionById(state.scope).instruction:'Replay the build, or choose a section to see how its pieces go together.'):stage.copy;
 $('play-label').textContent=state.playing?'Pause':finished?'Replay build':'Play build';
 $('play').firstElementChild.textContent=state.playing?'Ⅱ':'▷';$('play').setAttribute('aria-label',state.playing?'Pause build':finished?'Replay build':'Play build');
 $('play').title=`${$('play').getAttribute('aria-label')} (Space)`;
 syncSpeed('build-speed',!state.scope);
 $('timeline').max=ordered.length;$('timeline').value=state.progress;$('timeline').setAttribute('aria-valuetext',`${sample.complete} of ${ordered.length} pieces shown in the demonstration`);
 $('piece-count').textContent=`${sample.complete} / ${ordered.length}`;$('progress-percent').textContent=`${Math.round(state.progress/ordered.length*100)}%`;
 $('previous').disabled=state.progress<=0;$('next').disabled=finished;$('show-whole').hidden=!state.scope;
 $('stage').dataset.scope=state.scope||'all';$('stage').dataset.progress=state.progress.toFixed(3);$('stage').dataset.visibleParts=model.parts.filter(p=>p.group.visible&&model.groups.get(p.section).visible).length;
 for(const b of $('milestones').children){const s=Number(b.dataset.stage),end=ordered.findLastIndex(p=>p.stage===s)+1;b.classList.toggle('done',state.progress>=end);b.classList.toggle('active',!finished&&s===current.stage);if(!finished&&s===current.stage)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
 if(state.playing&&current.stage!==lastStage){lastStage=current.stage;if(!state.scope){state.active=current.section;syncInspector();}say(stage.title);}
}
function step(delta){state.playing=false;state.playUntil=null;state.progress=clamp(delta<0?Math.ceil(state.progress)-1:Math.floor(state.progress)+1,0,ordered.length);syncPlayback();}
function playBuild(){if(state.progress>=ordered.length){beginBuild(state.scope);return;}state.playing=!state.playing;state.playUntil=null;syncPlayback();}
$('play').onclick=playBuild;
$('start-build').onclick=()=>beginBuild();$('build-section').onclick=()=>beginBuild(state.active);
$('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('timeline').oninput=e=>{state.progress=clamp(Number(e.target.value),0,ordered.length);state.playing=false;state.playUntil=null;syncPlayback();};
$('isolate').onclick=()=>{state.isolated=!state.isolated;state.playing=false;if(state.isolated)focusSection(state.active);else resetCamera();syncInspector();syncPlayback();};
$('show-whole').onclick=whole;$('clear-selection').onclick=whole;
$('assembled').onclick=()=>setSpread(false);$('exploded').onclick=()=>setSpread(true);
$('labels').onclick=()=>{state.labels=!state.labels;$('labels').setAttribute('aria-pressed',state.labels);};
$('door').onclick=()=>{state.door=!state.door;$('door').textContent=state.door?'Close door':'Open door';$('door').setAttribute('aria-pressed',state.door);};
$('reset').onclick=()=>reading?returnToBooklet():state.isolated?focusSection(state.active):resetCamera();
$('show-placement').onclick=()=>{
 const part=model.parts.find(p=>p.id===state.selected);if(!part)return;
 state.scope=part.section;state.active=part.section;state.isolated=true;state.explode=false;ordered=sequence(model.parts,part.section);state.progress=ordered.indexOf(part)+.001;state.playUntil=ordered.indexOf(part)+1;state.playing=true;
 $('assembled').setAttribute('aria-pressed',true);$('exploded').setAttribute('aria-pressed',false);renderMilestones();focusSection(part.section);syncInspector();syncPlayback();
};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{const preset={iso:{az:.52,el:.39},front:{az:0,el:.03},top:{az:0,el:Math.PI/2-.001},under:{az:.5,el:-.65}}[b.dataset.view];moveCamera(preset);document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));};
function manual(about=false){
 state.playing=false;syncPlayback();const section=sectionById(state.active),page=state.scope?stages[ordered[Math.min(Math.floor(state.progress),ordered.length-1)].stage].page:section?.pages[0]||1;
 $('pdf-link').href=`${SOURCE}#page=${page}`;$('manual-frame').hidden=about;
 if(!about)$('manual-frame').src=`${SOURCE}#page=${page}&toolbar=1&view=FitH`;
 $('source-dialog').showModal();
}
$('open-page').onclick=()=>manual();$('about').onclick=()=>manual(true);
$('source-dialog').addEventListener('close',()=>{$('manual-frame').removeAttribute('src');});
document.querySelector('.brand').onclick=e=>{e.preventDefault();startHelp();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){state.playing=false;if(pageState){pageState.playing=false;syncPage();}syncPlayback();}});

let readingPage=3,restoredPage=false;
try{const page=Number(localStorage.getItem('brick-manual-page'));if(Number.isInteger(page)&&page>=1&&page<=28){readingPage=page;restoredPage=true;}}catch{}
const plans=createPagePlans(model.parts);
let guideReturn=null,stepGroups=[];
const tray=createPieceTray({parts:model.parts,select:selectPagePiece,visit:(group,id)=>{
 if(!guideReturn)guideReturn={...pageState,playing:false,camera:{...view,target:view.target.slice()}};
 reader.goTo(group.page);
 const index=pageState.plan.actions.findIndex(a=>a.ids.includes(id));
 pageState.progress=index<0?0:index+1;pageState.playing=false;pageState.selected=id;pageState.step=group.key;pageState.playUntil=null;
 renderPage();returnToBooklet(true);$('return-to-step').hidden=false;$('return-to-step').focus();
}});
$('return-to-step').onclick=()=>{
 const saved=guideReturn;if(!saved)return;guideReturn=null;
 reader.goTo(saved.plan.page);pageState=saved;renderPage();cameraMotion.cancel();Object.assign(view,saved.camera);
 $('return-to-step').hidden=true;(document.querySelector('.piece-select[aria-pressed=true]')||$('page-play')).focus();
};
for(const plan of [...plans.values()].sort((a,b)=>a.page-b.page)){
 const option=document.createElement('option');option.value=plan.page;option.textContent=`Page ${plan.page} · ${plan.title}`;$('help-page').append(option);
}
const reader=createManualReader({page:readingPage,onPage:manualPageChanged,onRegion:region=>{
 document.body.classList.remove('help-collapsed');$('toggle-help').setAttribute('aria-expanded','true');$('toggle-help').setAttribute('aria-pressed','true');
 if(region.parts.length)selectPagePiece(region.parts[0]);
 else{const index=pageState.plan.actions.findIndex(a=>a.step===region.step);if(index>=0){pageState.step=null;pageState.playUntil=null;pageState.progress=index;pageState.playing=!reduced;clearPageSelection();syncPage();}}
}});
function manualPageChanged(page,matched){
 readingPage=page;
 try{localStorage.setItem('brick-manual-page',String(page));$('save-status').textContent='Your reading page stays on this device.';}catch{$('save-status').textContent='Your reading page is kept in this tab only.';}
 $('help-source-link').href=`${SOURCE}#page=${matched?page:1}`;
 document.body.classList.toggle('reading-only',!matched);
 $('no-help').hidden=!reading||matched;$('help-page').disabled=!matched;
 $('manual-link-hint').textContent=matched?'The 3D view follows this page. Replay it or choose a printed step to look closer.':'This PDF is readable here. Assembly playback matches the original Set 40122 booklet.';
 if(!matched){pageState=null;stepGroups=[];$('step-tabs').replaceChildren();$('assembly-title').textContent='Overview';$('build-previous').disabled=page<=1;$('build-next').disabled=page>=Number($('pdf-page-number').max);return;}
 const plan=plans.get(page),autoplay=!restoredPage&&!reduced&&plan.actions.length>0&&(!plan.fullBuild||!fullBuildStarted);
 const continuing=plan.fullBuild&&pageState?.plan.fullBuild;
 pageState=continuing?{...pageState,plan}:{plan,progress:autoplay?0:plan.actions.length,playing:autoplay,selected:null,handTurn:1};
 if(plan.fullBuild&&autoplay)rememberFullBuild();
 restoredPage=false;renderPage();if(reading&&!continuing)returnToBooklet(true);
}
function startHelp(page){
 if(!reading)explorerView={...view,target:view.target.slice()};
 state.playing=false;reading=true;document.body.classList.add('help-mode');
 $('help-start').setAttribute('aria-pressed','true');$('help-exit').setAttribute('aria-pressed','false');
 for(const id of ['help-manual-panel','help-controls'])$(id).hidden=false;
 $('no-help').hidden=!reader.ready||reader.matched;
 if(page!==undefined&&reader.ready)reader.goTo(page);
 if(pageState){renderPage();returnToBooklet(true);}
 $('tooltip').hidden=true;
}
function exitHelp(){
 if(!reading){whole();return;}
 reading=false;if(pageState)pageState.playing=false;document.body.classList.remove('help-mode');
 $('help-start').setAttribute('aria-pressed','false');$('help-exit').setAttribute('aria-pressed','true');
 for(const id of ['help-manual-panel','help-controls','no-help'])$(id).hidden=true;
 syncInspector();syncPlayback();moveCamera(explorerView||home);$('help-start').focus({preventScroll:true});
}
function renderPage(){
 const {plan}=pageState;$('help-page').value=plan.page;
 $('page-title').textContent=plan.title;$('page-copy').textContent=plan.copy;
 $('page-step').replaceChildren();
 let actionGroup;
 for(const [i,action] of plan.actions.entries()){
  const labels=action.label.split(' · '),name=labels.pop(),context=labels.join(' · ')||plan.title;
  if(!actionGroup||actionGroup.label!==context){actionGroup=document.createElement('optgroup');actionGroup.label=context;$('page-step').append(actionGroup);}
  const option=document.createElement('option');option.value=i;option.textContent=name;option.title=action.label;actionGroup.append(option);
 }
 const end=document.createElement('option');end.value=plan.actions.length;end.textContent='Completed page';$('page-step').append(end);
 $('page-piece').replaceChildren();const none=document.createElement('option');none.value='';none.textContent='Choose a piece';$('page-piece').append(none);
 for(const id of plan.parts){
  const p=model.parts.find(p=>p.id===id),option=document.createElement('option');option.value=id;option.textContent=`${p.name} · ${p.element}`;$('page-piece').append(option);
 }
 stepGroups=tray.render(plan).map(group=>{
  const indices=plan.actions.flatMap((action,i)=>action.ids.some(id=>group.ids.includes(id))?[i]:[]);
  return {...group,start:indices[0]??0,end:indices.length?indices.at(-1)+1:0};
 });
 for(const [i,action] of plan.actions.entries()){
  if(Number.isInteger(action.step)&&!stepGroups.some(g=>g.ids.some(id=>action.ids.includes(id)))){
   const key=`${plan.page}:${action.step}`;
   if(!stepGroups.some(g=>g.key===key))stepGroups.push({key,page:plan.page,order:action.step,label:action.label.split(' ·')[0].replace(/ (\d+)$/,' step $1'),ids:[],start:i,end:i+1});
  }
 }
 stepGroups.sort((a,b)=>a.start-b.start);
 $('assembly-title').textContent=plan.page===3?'Characters':plan.page>=22&&plan.page<=25?'Tree':plan.page>=4&&plan.page<=21?'House':'Overview';
 $('step-tabs').replaceChildren();
 for(const group of stepGroups){
  const button=document.createElement('button');button.textContent=group.label.replace(/^(House|Tree) step /,'Step ');button.dataset.stepGroup=group.key;button.setAttribute('aria-label',group.label);button.onclick=()=>chooseStep(group);$('step-tabs').append(button);
 }
 $('return-to-step').hidden=!guideReturn;
 $('page-play').disabled=!plan.actions.length;$('page-restart').disabled=!plan.actions.length;$('page-progress').disabled=!plan.actions.length;$('page-step-row').hidden=!plan.actions.length;
 $('page-speed').disabled=!plan.actions.length;
 $('hand-choices').hidden=plan.page!==3;
 syncPage();
}
function syncPage(){
 if(!pageState)return;
 const {plan,progress,playing,selected}=pageState,finished=progress>=plan.actions.length,group=activeStep();
 const stepFinished=pageState.step===group?.key&&progress===group?.end;
 const index=Math.max(0,Math.min(Math.floor(progress)-(stepFinished?1:0),plan.actions.length-1));
 $('view-caption').textContent=`Page ${plan.page} · ${plan.fullBuild?'Full model replay':plan.actions.length?'Assembly playback':'Model reference'}`;
 $('view-title').textContent=selected?model.parts.find(p=>p.id===selected).name:plan.title;
 const playLabel=playing?'Pause':pageState.step?'Watch step':plan.fullBuild?'Watch build':'Watch page';
 $('page-play').setAttribute('aria-label',playLabel);$('page-play').dataset.playing=playing;$('page-play').title=`${playLabel} (Space)`;
 syncSpeed('page-speed',!!plan.fullBuild);
 const restartLabel=stepGroups.length?'Restart current step':plan.fullBuild?'Restart build':'Restart page';
 $('page-restart').setAttribute('aria-label',restartLabel);$('page-restart').title=restartLabel;
 reader.focusStep(group?.order);
 for(const button of $('step-tabs').children)button.setAttribute('aria-pressed',button.dataset.stepGroup===group?.key);
 $('build-previous').disabled=plan.page<=1&&(!group||stepGroups.indexOf(group)===0);$('build-next').disabled=plan.page>=28&&(!group||stepGroups.indexOf(group)===stepGroups.length-1);
 $('page-progress').max=plan.actions.length;$('page-progress').value=progress;
 $('page-progress').setAttribute('aria-valuetext',finished?'Completed page':plan.actions[index].label);
 $('page-progress-status').textContent=`${Math.round(progress/Math.max(1,plan.actions.length)*100)}%`;
 $('page-progress').style.setProperty('--progress',`${progress/Math.max(1,plan.actions.length)*100}%`);
 const current=plan.actions.length?(finished?plan.fullBuild?'The complete set is assembled.':'All pieces on this page are in place.':plan.actions[index].label):'';
 if($('page-current').textContent!==current)$('page-current').textContent=current;
 $('page-current').hidden=!plan.actions.length;
 $('page-step').value=finished?plan.actions.length:index;
 $('page-step').title=finished?'Completed page':plan.actions[index].label;
 $('page-back').disabled=progress<=0;$('page-forward').disabled=finished;
 $('page-piece').value=selected||'';tray.sync(selected,group);
 $('piece-details').hidden=!selected;
 $('page-piece-note').textContent=selected?`Element ${model.parts.find(p=>p.id===selected).element} · ${INVENTORY[model.parts.find(p=>p.id===selected).element]} in the set`:'';
 const hand=plan.page===3&&Object.hasOwn(handConnections,selected);
 $('piece-area').classList.toggle('hand-selected',!!hand);$('page-piece-note').hidden=!hand;
 $('hand-controls').hidden=!hand;
 for(const button of document.querySelectorAll('[data-hand]'))button.setAttribute('aria-pressed',button.dataset.hand===selected);
 if(hand){
  $('page-piece-note').textContent=handConnections[selected].copy;
  $('hand-turn').value=pageState.handTurn*100;$('hand-turn-status').textContent=pageState.handTurn===1?'Aligned':`${Math.round((1-pageState.handTurn)*90)}° to align`;
  $('hand-turn').setAttribute('aria-valuetext',$('hand-turn-status').textContent);
  $('hand-sideways').setAttribute('aria-pressed',pageState.handTurn===0);$('hand-aligned').setAttribute('aria-pressed',pageState.handTurn===1);
 }
 const part=model.parts.find(p=>p.id===selected);reader.select(part?{step:part.manual.step,part:part.id}:null);
 $('stage').dataset.manualPage=plan.page;$('stage').dataset.pageProgress=progress.toFixed(3);$('stage').dataset.pagePlaying=playing;$('stage').dataset.pageSelected=selected||'';
}
function returnToBooklet(immediate=false){
 if(!pageState)return;
 const pose=pageState.plan.camera;
 if(immediate===true){cameraMotion.cancel();Object.assign(view,pose,{target:pose.target.slice()});}else moveCamera(pose);
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===(pageState.plan.page<=5&&pageState.plan.page>=4?'under':'iso')));
}
function clearPageSelection(){pageState.selected=null;pageState.handTurn=1;}
function selectPagePiece(id){
 if(!pageState?.plan.parts.includes(id))return;
 pageState.selected=id;pageState.playing=false;pageState.handTurn=1;const group=stepGroups.find(g=>g.ids.includes(id));if(group)pageState.step=group.key;syncPage();
 if(pageState.plan.page===3&&Object.hasOwn(handConnections,id))moveCamera({az:id==='part-127'?-.2:.9,el:.4,zoom:2.1,target:model.handTargets.get(id).toArray()});
}
function seekPage(progress){pageState.step=null;pageState.playUntil=null;pageState.progress=clamp(progress,0,pageState.plan.actions.length);pageState.playing=false;clearPageSelection();syncPage();}
function activeStep(){return stepGroups.find(g=>g.key===pageState?.step)||stepGroups.find(g=>pageState.progress<g.end)||stepGroups.at(-1);}
function chooseStep(group){
 seekPage(group.end);pageState.step=group.key;syncPage();returnToBooklet();say(`${group.label}. ${group.ids.length} pieces.`);
}
function nextPrintedStep(direction){
 const index=stepGroups.indexOf(activeStep()),next=stepGroups[index+direction];
 if(next){chooseStep(next);return;}
 reader.goTo(reader.page+direction);
 if(stepGroups.length)chooseStep(direction>0?stepGroups[0]:stepGroups.at(-1));
}
$('build-previous').onclick=()=>nextPrintedStep(-1);$('build-next').onclick=()=>nextPrintedStep(1);
function playPage(restart=false){
 if(!pageState?.plan.actions.length)return;
 const group=restart?activeStep():stepGroups.find(g=>g.key===pageState.step),start=group?.start||0,end=group?.end??pageState.plan.actions.length;
 if(restart||!pageState.playing){
  if(restart||pageState.progress>=end||pageState.progress<start){pageState.progress=start;clearPageSelection();returnToBooklet();}
  pageState.step=group?.key;pageState.playUntil=end;
 }
 if(reduced){pageState.progress=end;pageState.playing=false;}else pageState.playing=restart||!pageState.playing;
 if(pageState.plan.fullBuild&&pageState.playing)rememberFullBuild();
 syncPage();
}
$('page-play').onclick=()=>playPage();
$('page-restart').onclick=()=>playPage(true);
function syncSpeed(id,wholeBuild){
 const select=$(id),options=wholeBuild?speedOptions:speedOptions.slice(1);
 if(select.options.length!==options.length){
  select.replaceChildren();
  for(const speed of options){const option=document.createElement('option');option.value=speed;option.textContent=`${wholeBuild?speed:speed/2}×`;select.append(option);}
 }
 select.value=playbackRates[wholeBuild?'whole':'parts'];
}
for(const id of ['page-speed','build-speed']){
 $(id).onchange=e=>{
  const wholeBuild=id==='page-speed'?pageState?.plan.fullBuild:!state.scope;
  const speed=Number(e.target.value);if(!speedOptions.includes(speed)||(!wholeBuild&&speed<1))return;
  playbackRates[wholeBuild?'whole':'parts']=speed;if(reading)syncPage();else syncPlayback();
 };
}
$('page-back').onclick=()=>seekPage(Math.ceil(pageState.progress)-1);
$('page-forward').onclick=()=>seekPage(Math.floor(pageState.progress)+1);
$('page-progress').oninput=e=>seekPage(Number(e.target.value));
$('page-step').onchange=e=>{seekPage(Number(e.target.value));returnToBooklet();};
$('piece-details').onclick=()=>{const part=model.parts.find(p=>p.id===pageState.selected);if(part)tray.open(part.element,pageState.plan,pageState.progress);};
$('page-piece').onchange=e=>{if(e.target.value)selectPagePiece(e.target.value);else{clearPageSelection();syncPage();returnToBooklet();}};
$('help-page').onchange=e=>reader.goTo(Number(e.target.value));
$('toggle-help').onclick=()=>{const collapsed=document.body.classList.toggle('help-collapsed');if(collapsed&&pageState){pageState.playing=false;syncPage();}$('toggle-help').setAttribute('aria-expanded',!collapsed);$('toggle-help').setAttribute('aria-pressed',!collapsed);};
$('help-start').onclick=()=>startHelp();$('spider-help').onclick=()=>startHelp(15);$('help-exit').onclick=exitHelp;
$('forget-place').onclick=()=>{reader.goTo(3);if(pageState)seekPage(pageState.plan.actions.length);returnToBooklet();};
for(const b of document.querySelectorAll('[data-hand]'))b.onclick=()=>selectPagePiece(b.dataset.hand);
function turnHand(value){pageState.handTurn=value;syncPage();}
$('hand-sideways').onclick=()=>turnHand(0);$('hand-aligned').onclick=()=>turnHand(1);$('hand-turn').oninput=e=>turnHand(Number(e.target.value)/100);
addEventListener('pagehide',event=>{if(!event.persisted){releaseControls?.();tray.dispose();reader.dispose();viewportRuntime?.dispose();model.dispose();}});

function init(){
 camera=new T.OrthographicCamera(-15,15,10,-10,.1,150);
 viewportRuntime=createExplanationScene({element:$('stage'),camera,exposure:1.2,onResize:size=>{width=size.width;height=size.height;},onError:error=>{state.playing=false;$('piece-marker').hidden=true;$('failure').textContent=error.message;$('failure').hidden=false;syncPlayback();}});
 const {scene}=viewportRuntime;scene.add(model.root);
 scene.add(new T.HemisphereLight('#ffffff','#a3a3c2',2.2));
 const sun=new T.DirectionalLight('#fff5e6',3.4);sun.position.set(-12,24,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-23,right:23,top:26,bottom:-15,near:.5,far:90});sun.shadow.normalBias=.03;sun.shadow.bias=-.0003;sun.shadow.radius=4;scene.add(sun);
 const fill=new T.DirectionalLight('#d0d7ff',1.5);fill.position.set(10,8,-12);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(140,140),new T.ShadowMaterial({opacity:.16,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
 releaseControls=bindNavigation();
 $('stage').dataset.ready='true';viewportRuntime.start(updateScene,updateAnnotations);
}
function project(v){const [x,y,z]=projectPoint(v.toArray(),camera,width,height);return {x,y,z};}
const markerBounds=new T.Box3(),markerRay=new T.Raycaster();
function drawSelection(){
 const marker=$('piece-marker'),id=reading?pageState?.selected:state.selected,target=model.selectionTarget;
 marker.hidden=true;
 if(!id||!target||!$('failure').hidden)return;
 markerBounds.setFromObject(target);if(markerBounds.isEmpty())return;
 let point=project(markerBounds.getCenter(new T.Vector3()));
 if(point.z<-1||point.z>1||point.x<0||point.x>width||point.y<0||point.y>height)return;
 const corners=[];
 for(const x of [markerBounds.min.x,markerBounds.max.x])for(const y of [markerBounds.min.y,markerBounds.max.y])for(const z of [markerBounds.min.z,markerBounds.max.z])corners.push(project(new T.Vector3(x,y,z)));
 const left=Math.min(...corners.map(p=>p.x)),right=Math.max(...corners.map(p=>p.x)),top=Math.min(...corners.map(p=>p.y)),bottom=Math.max(...corners.map(p=>p.y));
 const preview=target.name==='placement-preview',meshes=model.parts.flatMap(p=>p.meshes);
 let anchor=null,occluded=false;
 anchorSearch:
 for(const dy of [0,-.2,.2,-.4,.4])for(const dx of [0,-.2,.2,-.4,.4]){
  const sample={x:point.x+dx*(right-left),y:point.y+dy*(bottom-top)};
  markerRay.setFromCamera(new T.Vector2(sample.x/width*2-1,1-sample.y/height*2),camera);
  const hit=markerRay.intersectObject(target,true).find(h=>h.object.isMesh&&(preview||h.object.userData.part?.id===id));
  if(!hit)continue;
  if(!anchor){anchor=sample;occluded=!preview;}
  if(preview||pickPart(markerRay,meshes)?.id===id){anchor=sample;occluded=false;break anchorSearch;}
 }
 point=anchor||point;
 if(point.x<0||point.x>width||point.y<0||point.y>height)return;
 const note=$('piece-marker-note');note.textContent=preview?'Placement preview':occluded?'Behind other pieces':'';note.hidden=!note.textContent;
 marker.hidden=false;marker.dataset.part=id;marker.dataset.occluded=occluded;
 const label=$('piece-marker-label'),x=clamp(point.x+(point.x<width/2?48:-label.offsetWidth-48),12,Math.max(12,width-label.offsetWidth-12));
 const y=clamp(Math.min(point.y-64,top-16-label.offsetHeight),reading?12:90,Math.max(12,height-label.offsetHeight-(reading?12:100)));
 label.style.left=`${x}px`;label.style.top=`${y}px`;
 const line=`M ${clamp(point.x,x+12,x+label.offsetWidth-12)} ${y+label.offsetHeight} L ${point.x} ${point.y}`;
 for(const path of marker.querySelectorAll('path'))path.setAttribute('d',line);
 $('piece-marker-dot').setAttribute('cx',point.x);$('piece-marker-dot').setAttribute('cy',point.y);
}
const labelOffsets={ground:[38,58],walls:[68,10],roof:[58,-24],garden:[-65,23],tree:[-37,-25],figures:[-20,31]};
function drawLabels(){
 const taken=[];
 for(const s of sections){
  const label=labelButtons.get(s.id),group=model.groups.get(s.id),hasParts=model.parts.some(p=>p.section===s.id&&p.group.visible),p=project(new T.Vector3(...s.anchor).add(group.position));
  const hidden=reading||!state.labels||!group.visible||!hasParts||p.z>1||p.y<95||p.y>height-95;
  label.hidden=hidden;if(hidden)continue;
  const offset=labelOffsets[s.id],half=label.offsetWidth/2,x=clamp(p.x+offset[0]*(width<500?.65:1),half+10,width-half-10);let y=clamp(p.y+offset[1],110,height-116);
  for(const other of taken)if(Math.abs(x-other.x)<half+other.half+7&&Math.abs(y-other.y)<28)y=other.y-30;
  label.style.left=`${x}px`;label.style.top=`${y}px`;taken.push({x,y,half});
 }
}
function updateScene(now,dt){
 dt=starting?0:Math.min(dt,.06);
 if(reading&&pageState?.playing){pageState.progress=Math.min(pageState.playUntil??pageState.plan.actions.length,pageState.progress+dt*(pageState.plan.speed||1/1.1)*playbackRates[pageState.plan.fullBuild?'whole':'parts']);if(pageState.progress===(pageState.playUntil??pageState.plan.actions.length))pageState.playing=false;syncPage();}
 if(state.playing){state.progress=Math.min(state.progress+dt*5.5*playbackRates[state.scope?'parts':'whole'],state.playUntil??ordered.length);if(state.progress>=(state.playUntil??ordered.length)){state.playing=false;state.playUntil=null;say('Demonstration complete.');}syncPlayback();}
 const ease=reduced?1:1-Math.exp(-dt*7);spread+=(Number(state.explode)-spread)*ease;doorAngle+=(Number(state.door)-doorAngle)*ease;
 cameraMotion.update(now);
 model.update({active:state.active,selected:state.selected,isolated:state.isolated,explode:spread,progress:reduced?Math.ceil(state.progress):state.progress,ordered,doorOpen:doorAngle,pageState:reading?pageState:null,help:reading&&pageState?.plan.page===3&&Object.hasOwn(handConnections,pageState.selected)?{step:0,phase:'checking',selected:pageState.selected,handTurn:pageState.handTurn}:null});
 const aspect=width/height,extent=pageState?.plan.camera.span||20.4,span=reading?Math.max(extent,extent/aspect):Math.max(20.4,20/aspect);
 frameCamera(camera,view,{width,height,span,distance:40});
}
function updateAnnotations(){
 drawLabels();drawSelection();
 $('stage').dataset.visibleParts=model.parts.filter(p=>p.group.visible&&model.groups.get(p.section).visible).length;
 $('stage').dataset.exploded=spread.toFixed(3);$('stage').dataset.isolated=String(state.isolated);
}
function hitAt(event){
 if(!camera)return null;
 return pickPart(rayFromPointer(event,$('stage'),camera,raycaster),model.parts.flatMap(p=>p.meshes));
}
function bindNavigation(){
 const stage=$('stage'),tooltip=$('tooltip');
 stage.onpointerleave=()=>{tooltip.hidden=true;};
 return bindCameraControls(stage,{
  interrupt(){cameraMotion.cancel();tooltip.hidden=true;},
  orbit(az,el){view.az+=az;view.el=clamp(view.el+el,-Math.PI/2+.001,Math.PI/2-.001);},
  pan(dx,dy){view.target=panCamera(camera,view.target,dx,dy,{width,height});},
  getZoom:()=>view.zoom, setZoom:value=>{view.zoom=clamp(value,.45,3);}, keyElevation:.1,
  home(){if(reading)returnToBooklet();else resetCamera();},
  clear(){cameraMotion.cancel();if(!reading)whole();else if(pageState){clearPageSelection();syncPage();returnToBooklet();}},
  tap(event){const part=hitAt(event);if(part){if(reading)selectPagePiece(part.id);else selectSection(part.section,part.id);}},
  hover(event){
   const part=hitAt(event);stage.style.cursor=part?'pointer':'grab';tooltip.hidden=!part;
   if(part){
    const rect=stage.getBoundingClientRect();tooltip.textContent=part.name;
    tooltip.style.left=`${clamp(event.clientX-rect.left+14,12,width-210)}px`;
    tooltip.style.top=`${clamp(event.clientY-rect.top-32,85,height-75)}px`;
   }
  },
 });
}
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard-navigation'));
document.addEventListener('keydown',e=>{
 if(e.key==='Tab')document.body.classList.add('keyboard-navigation');
 if(e.code!=='Space'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.isContentEditable||e.target.closest('input:not([type=range]),textarea')||document.querySelector('dialog[open]'))return;
 e.preventDefault();if(e.repeat)return;
 if(reading)playPage();else playBuild();
});
renderMilestones();syncInspector();syncPlayback();
try{init();}catch(error){viewportRuntime?.dispose();$('failure').textContent='This browser could not start the 3D view. Try a browser with WebGL 2 enabled, or open the original manual.';$('failure').hidden=false;console.error(error);}
startHelp();
try{await reader.openEmbedded();}
finally{requestAnimationFrame(()=>{starting=false;document.body.setAttribute('aria-busy','false');$('loading').hidden=true;});}
