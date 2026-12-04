import * as T from 'three';
import {createExplanationScene} from '@2d3d/unfold-kit/template/scene';
import {bindCameraControls,frameCamera,panCamera,projectPoint,rayFromPointer} from '@2d3d/unfold-kit';
import {FIGURE_START_POSE,solveFigure,stateFromHash,validateState} from './session.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildModel} from './model.js';
import {transition,dimensionalView,smooth} from './transition.js';
import {solveSpatial,forward,clamp,degrees,wrap} from './kinematics.js';
const $=id=>document.getElementById(id), stage=$('stage');
const params=new URLSearchParams(location.search), mode=params.get('mode')||document.body.dataset.mode;
const construction=mode==='2r-construction', planar=construction||mode==='2r';
const embedded=params.has('embed');
document.body.classList.toggle('construction',construction);
document.body.classList.toggle('embedded',embedded);document.body.classList.toggle('planar-study',planar);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const RED='#d00036', BLUE='#4684a5', INK='#25333b';
// Figure 2 uses its first link as the unit. Scale the hardware and framing together.
const rigScale=construction?1.8:1;
const initialLengths=construction?{h:1.2/rigScale,a:1,b:1.33}:{h:1.2,a:2.4,b:1.8};
const initialTarget=construction?[1.78,0,initialLengths.h+.23]:planar?[2.9,0,2.2]:[2.8,1.2,2.2];
const homeZoom=construction?(embedded?1.95:1.55):embedded?1.3:1;
const state={target:initialTarget.slice(),lengths:{...initialLengths},key:'front-0',step:0,view:'space',solid:1,labels:true,plane:false,ghosts:false,playing:false,freeYaw:0,freeShoulder:0,theta:-.95,phi:.38,zoom:1,cameraPan:[0,0,0],pose:[0,-1,1.5],pathTime:0};
state.starting=planar;
if(construction)state.shoulderTurn=0;
if(planar)Object.assign(state,{key:'front-1',ghosts:true,zoom:homeZoom,pose:FIGURE_START_POSE.slice()});
const figureSolutions=[{key:'front-1',label:'Solution A',panel:'(b)',superscript:'ᴬ'},{key:'front-0',label:'Solution B',panel:'(c)',superscript:'ᴮ'}];
let restored=false;
try{const saved=stateFromHash(location.hash,planar);if(saved){Object.assign(state,saved);restored=true;}}catch{ $('failure').hidden=false;$('failure').textContent='The shared view was invalid. Showing the default study.'; }
function shoulderPose(solution){
  if(!construction)return solution.q;
  return [0,solution.q[1]*state.shoulderTurn/100,solution.q[2]];
}
function setShoulderTurn(percent){
  state.shoulderTurn=percent;
  $('shoulder-turn').value=percent;
  $('shoulder-control').querySelector('output').textContent=Math.round(percent)+'%';
}
let viewport,world,environment;
let renderedPose,renderedSolid;
let result,selected,lastQ=state.pose.slice(),model,scene,camera,floor,animation=null,poseAnimation=null,width=1,height=1,lastTime=0;
// In compact layouts the 2D/3D switch overlays the top of the viewport. controlsBottom is its lower edge in stage pixels, or 0 on the full-page layout.
const compactLayout=matchMedia('(max-width:1000px)');let controlsBottom=0;
function measureControls(){
  const compact=document.body.classList.contains('embedded')||compactLayout.matches;
  controlsBottom=compact?Math.max(0,Math.round(document.querySelector('.dimension-switch').getBoundingClientRect().bottom-stage.getBoundingClientRect().top)):0;
}
const steps=[
  {title:'Place the target',label:'Choose a point',copy:'Move the red target. The shoulder-to-target distance decides whether the two links can meet it.',equation:'|L₂ − L₃| ≤ d ≤ L₂ + L₃'},
  {title:'Solve the triangle',label:'Solve the triangle',copy:'The elbow fixes the reach. Each sign gives a bend; the shoulder then aims that triangle at the target.',equation:'q₃ = ± acos <span class="fraction"><span>d² − L₂² − L₃²</span><span>2 L₂ L₃</span></span>'},
  {title:'Rotate into space',label:'Rotate into space',copy:'Aim the base at the target. In that vertical plane, solve at (r, L₁ − z). Positive pitch turns downward.',equation:'q₁ = atan2(y, x)<br>r = √(x² + y²)'},
  {title:'One point, four poses',label:'Compare solutions',copy:'Turn the base by π and solve at −r. Choose A–D below: each configuration reaches the same target.',equation:'2 base headings × 2 elbow bends'}
];
if(planar){
  steps.splice(0,steps.length,
    {title:'One target, two solutions',label:'Follow the figure',copy:'Start (a) holds the arm still. Move the red target to choose a destination, then choose Solution A (b) or Solution B (c) to move the arm there.',equation:'x(qᴬ) = x(qᴮ) = xᴅ'},
    {title:'Where do solutions meet?',label:'Explore the boundary',copy:'Move the target to full reach. The two bends merge into one straight arm. Move beyond the boundary and neither can reach.',equation:'|L₁ − L₂| ≤ d ≤ L₁ + L₂'});
  if(construction){
    steps[0]={title:'Bend the elbow, then turn the shoulder',label:'Construct both solutions',copy:'At q₁ = 0, either elbow bend puts the tip at the target’s distance from the shoulder. Turn the shoulder to bring the tip onto the red target.',equation:'cos q₂ = (d² − L₁² − L₂²) / (2 L₁ L₂)'};
    setShoulderTurn(state.shoulderTurn);
    $('shoulder-control').hidden=false;
    $('shoulder-turn').oninput=e=>{stop();setShoulderTurn(e.target.valueAsNumber);state.starting=e.target.valueAsNumber===0;solve();};
  }
  state.step=Math.min(state.step,1);
  document.title='2R · One target, two solutions';
  document.querySelector('.target-panel .panel-head span').textContent='Shoulder / du';
  $('target-inputs').before($('status'));
  stage.setAttribute('aria-describedby','status');
  document.querySelector('h1').textContent='2R · Inverse Kinematics';
  document.querySelector('.identity p').textContent='One target. Two ways to reach.';
  document.querySelector('.branch-selector p').textContent=construction?'Figure 2 · choose a pose':'Figure 1 · choose a pose';
  document.querySelector('.joints-panel h2').textContent='Displayed pose';
  document.querySelector('.diagram-panel h2').textContent='The same arm in 2D';
  $('plan').closest('section').hidden=true;
  document.querySelector('.joint-values > div:first-child').hidden=true;
  document.querySelector('label[for="dimensionality"]').firstChild.textContent='2D drawing ';
  document.querySelectorAll('.joint-values label')[1].textContent='q₁ · Shoulder';
  document.querySelectorAll('.joint-values label')[2].textContent='q₂ · Elbow';
  document.querySelector('.playback .small').textContent='L₁, L₂: link lengths · illustrative dimensions';
  document.querySelector('[data-case="axis"]').textContent='Above base';
  document.querySelector('footer a').href='https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK'+(construction?'b':'');
  $('help-text').textContent='This arm has two rotating joints and stays in one plane. X and Y are measured from its shoulder. Orbiting changes your view, not its degrees of freedom. Drag the target or use its coordinates. Shift-drag, right-drag or use two fingers to pan; pinch to zoom. Shift + arrow keys pan. Home recenters the camera.';
}
const fmt=(v,n=2)=>Math.abs(v)<10**(-n)/2?(0).toFixed(n):v.toFixed(n);
const deg=v=>`${fmt(degrees(v),1)}°`;
function svgLine(a,b,color=INK,dash='',width=1){return `<path d="M${a[0]},${a[1]} L${b[0]},${b[1]}" fill="none" stroke="${color}" stroke-width="${width}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;}
function svgText(p,text,color=INK,extra=''){return `<text x="${p[0]}" y="${p[1]}" fill="${color}" font-family="Arial,sans-serif" font-size="11" ${extra}>${text}</text>`;}
function circle(p,r,color=INK,fill='#f5f7f7'){return `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" stroke="${color}" fill="${fill}"/>`;}
function cross(p,r=9){return circle(p,r,RED,'#d0003609')+svgLine([p[0]-r-4,p[1]],[p[0]+r+4,p[1]],RED)+svgLine([p[0],p[1]-r-4],[p[0],p[1]+r+4],RED);}
function points(q){const [yaw,s,e]=q,{h,a,b}=state.lengths;return [[0,0,h],[a*Math.cos(s)*Math.cos(yaw),a*Math.cos(s)*Math.sin(yaw),h-a*Math.sin(s)],forward(q,state.lengths)];}
function makeInput(parent,label,min,max,value,step,onchange){
  const row=document.createElement('div');row.className='target-row';
  const id=`input-${label.replace(/[^a-z0-9]/gi,'')}`, lab=document.createElement('label');lab.htmlFor=id;lab.textContent=label;
  const range=document.createElement('input');range.type='range';range.min=min;range.max=max;range.step=step;range.value=value;range.id=id;range.setAttribute('aria-label',label);
  const number=document.createElement('input');number.type='number';number.min=min;number.max=max;number.step=step;number.value=fmt(value);number.setAttribute('aria-label',`${label} value`);
  function set(v){range.value=v;number.value=fmt(v);}
  function change(el){if(el.value===''||!Number.isFinite(el.valueAsNumber)){set(+range.value);return;}const v=clamp(el.valueAsNumber,min,max);set(v);stop();onchange(v);}
  range.addEventListener('input',()=>change(range));number.addEventListener('change',()=>change(number));row.append(lab,range,number);parent.append(row);return set;
}
const setTargets=(planar?['X','Depth','Y']:['X','Y','Z']).map((label,i)=>makeInput($('target-inputs'),label,planar&&i===2?-8-state.lengths.h:-8,planar&&i===2?8-state.lengths.h:8,(planar&&i===2?state.target[i]-state.lengths.h:state.target[i]),.01,v=>{state.target[i]=v+(planar&&i===2?state.lengths.h:0);state.target[i]=clamp(state.target[i],-8,8);solve();}));
if(planar){
  $('target-inputs').children[1].hidden=true;
  $('target-inputs').querySelectorAll('input').forEach(input=>input.setAttribute('aria-describedby','status'));
}
const setLengths=['h','a','b'].map((key,i)=>makeInput($('length-inputs'),(planar?['Height','L1','L2']:['L1','L2','L3'])[i],key==='h'?.5:.8,key==='h'?2:3.2,state.lengths[key],.1,v=>{state.lengths[key]=v;rebuild();solve();}));
if(planar)$('length-inputs').children[0].hidden=true;
const stepButtons=steps.map((s,i)=>{const b=document.createElement('button');b.textContent=s.label;b.onclick=()=>chooseStep(i);$('steps').append(b);return b;});
function chooseStep(i){state.step=i;state.ghosts=planar||i===3;if(construction)state.plane=i===1;syncOverlays();chooseView(planar?state.view==='plane'?'plane':'space':i<2?'plane':'space');updateLesson();solve();}
function updateLesson(){const s=steps[state.step];$('shoulder-equation').hidden=planar||state.step!==1;$('step-title').textContent=s.title;$('step-copy').textContent=s.copy;$('equation').innerHTML=s.equation;$('step-number').textContent=`0${state.step+1} / 0${steps.length}`;stepButtons.forEach((b,i)=>{if(i===state.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});$('next').textContent=planar?'Try the other idea':state.step===3?'Return to the plane':'Continue';}
$('next').onclick=()=>chooseStep((state.step+1)%steps.length);
function solve(animate=false,turn=state.shoulderTurn){
  result=planar?solveFigure(state.target,state.lengths,state.freeShoulder):solveSpatial(state.target,state.lengths,state.freeYaw,state.freeShoulder);selected=result.solutions.find(s=>s.key===state.key)||result.solutions[0];
  if(selected&&!state.starting)state.key=selected.key;
  poseAnimation=null;
  if(construction&&turn!==state.shoulderTurn){
    if(animate&&model&&selected&&!reduced()&&Math.abs(selected.q[1])>1e-6){
      poseAnimation={start:performance.now(),fromTurn:state.shoulderTurn,toTurn:turn};
    }else setShoulderTurn(turn);
  }
  const pose=construction?(selected&&shoulderPose(selected)):state.starting?FIGURE_START_POSE:selected?.q;
  if(pose){
    if(!construction&&animate&&!reduced()&&pose.some((angle,i)=>Math.abs(wrap(angle-lastQ[i]))>1e-6))poseAnimation={start:performance.now(),from:lastQ.slice(),to:pose.slice()};
    else{lastQ=pose.slice();state.pose=lastQ.slice();}
  }
  const {h,a,b}=state.lengths;
  $('solution-count').textContent=result.kind==='infinite'?'∞':result.solutions.length;
  $('solution-unit').textContent=result.kind==='infinite'?(planar?'solutions · free shoulder':'solutions · free base'):result.solutions.length===1?'solution':'solutions';
  $('reach-meter').style.width=`${clamp(result.d/(a+b)*100,0,100)}%`;
  $('reach-distance').textContent=`${fmt(result.d)} du`;
  $('reach-label').textContent=result.kind==='unreachable'?'Target outside workspace':result.kind==='infinite'?'Singularity · continuous family':result.kind==='boundary'?'Singularity · branches merge':'Target within reach';
  const msg=result.kind==='unreachable'?(result.d>a+b?'Beyond maximum reach. Move closer to the shoulder.':'Inside the inner gap. Move farther from the shoulder.') : result.kind==='infinite'?(result.freeShoulder?(planar?'Fully folded: the shoulder is free.':'Fully folded: base and shoulder are both free.'):'Any base angle works here. Adjust the free angle below.'):result.kind==='boundary'?'The elbow branches coincide at this reach boundary.':'Drag either target marker, or set its coordinates here.';
  $('status').textContent=msg;
  if(planar){
    document.querySelector('.target-panel h2').textContent=state.starting?'Choose a destination':'Target destination';
    $('status').textContent=state.starting
      ? 'Start (a) holds the arm still. Drag the red target or edit X/Y to choose a destination. '+(result.kind==='unreachable'?msg:'Choose a solution to move the arm there.')
      : result.kind==='regular'?'The arm follows the red target in this solution. Drag it or edit X/Y to try another destination.':msg;
  }
  if(construction){
    $('shoulder-turn').disabled=!selected;
    $('status').textContent=!selected?msg:state.starting?'Drag the target. Either elbow bend puts the tip on the same radius. Choose A or B to turn the shoulder.':'Move the target or use Rotate shoulder to compare the two bends.';
  }
  $('free-controls').hidden=planar||result.kind!=='infinite';$('free-shoulder-controls').hidden=!result.freeShoulder;
  $('free-yaw-out').textContent=deg(state.freeYaw);
  const q=state.starting?lastQ:selected?.q;
  $('yaw-readout').textContent=q?deg(q[0]):'—';
  $('plane-distance').textContent=`d = ${fmt(result.d)}`;
  $('plane-caption').textContent=`${planar?'L₁':'L₂'} ${fmt(a,1)} / ${planar?'L₂':'L₃'} ${fmt(b,1)} du`;
  $('substitution').textContent=state.step===0?`${fmt(Math.abs(a-b))} ≤ ${fmt(result.d)} ≤ ${fmt(a+b)} du`:state.step===1?`cos q₃ = ${fmt(result.c,4)}${q?`  ·  q₂ = ${deg(q[1])}`:'  ·  outside [−1, 1]'}`:state.step===2?`r = ${fmt(result.rho)}  ·  L₁ − z = ${fmt(h-state.target[2])}`:result.kind==='infinite'?'A continuous family; representative poses below.':`${result.solutions.length} distinct configurations for this target`;
  $('branch-note').textContent=result.kind==='infinite'?'Infinite family · choose a bend, then vary the base':result.kind==='boundary'?'Elbow branches coincide at the boundary':result.kind==='unreachable'?'No configuration reaches this target':'Two base headings × two elbow bends';
  if(planar){
    $('substitution').textContent=state.step===0?`${result.kind==='infinite'?'Infinitely many':result.solutions.length} solutions for this target`:`${fmt(Math.abs(a-b))} ≤ ${fmt(result.d)} ≤ ${fmt(a+b)}`;
  }
  const signature=result.kind+':'+result.solutions.map(s=>s.key).join(',');
  if($('branches').dataset.signature!==signature){
    $('branches').dataset.signature=signature;$('branches').replaceChildren();
    const choices=planar?[{key:'start',label:'Start',panel:'(a)'},...(result.solutions.length===1?[{key:selected.key,label:result.kind==='boundary'?'Merged solution':'Solution family',panel:'(b/c)'}]:figureSolutions)]:result.solutions;
    choices.forEach((s,i)=>{
      const b=document.createElement('button');b.textContent=planar?`${s.label} ${s.panel}`:String.fromCharCode(65+i);b.dataset.key=s.key;
      b.setAttribute('aria-label',planar?b.textContent:`Solution ${b.textContent}: ${s.side===1?'forward':'backward'} base, ${s.elbow===0?'positive':'negative'} elbow`);
      b.disabled=planar&&s.key!=='start'&&!result.solutions.some(solution=>solution.key===s.key);
      if(planar){
        const action=document.createElement('span');action.className='pose-action';action.id=`pose-${s.key}-action`;
        action.textContent=s.key==='start'?(construction?'Match distance':'Fixed pose'):b.disabled?'Out of reach':'Move arm';
        b.append(action);b.setAttribute('aria-describedby',`${action.id} status`);
      }
      b.onclick=()=>{stop();state.starting=s.key==='start';if(!state.starting)state.key=s.key;solve(planar,state.starting?0:100);if(state.view==='plane')chooseView('plane');};
      $('branches').append(b);
    });
  }
  [...$('branches').children].forEach(b=>b.setAttribute('aria-pressed',!b.disabled&&b.dataset.key===(state.starting?'start':state.key)));
  updatePoseReadout();drawDiagrams();publishState();
}
function updatePoseReadout(){
  const q=state.starting||selected?lastQ:null,error=Math.hypot(...forward(lastQ,state.lengths).map((v,i)=>v-state.target[i]));
  ['q1','q2','q3'].forEach((id,i)=>$(id).textContent=q?deg(planar?-q[i]:q[i]):'—');
  $('residual').textContent=q?`${fmt(error,4)} du`:'No solution';
  const name=planar?$('branches').querySelector('[aria-pressed="true"]')?.getAttribute('aria-label'): selected?`${selected.side===1?'Forward':'Backward'} / ${selected.elbow===0?'+':'−'} elbow`:null;
  $('branch-name').textContent=name||'Last valid pose shown';
  if(planar){
    $('branch-note').textContent=poseAnimation?`Moving to ${name} · distance ${fmt(error)} du`:state.starting?`Arm held at Start · ${selected?'choose a destination':'destination out of reach'}`:selected?`${name} · follows the red target`:'No solution · last pose shown';
    if(construction&&selected&&!poseAnimation)$('branch-note').textContent=state.starting?'Shoulder at 0° · both tips match the target distance':state.shoulderTurn===100?name+' · tip on target':name+' · turning the shoulder';
  }
}
function drawDiagrams(){
  const {h,a,b}=state.lengths, q=lastQ, signedR=state.target[0]*Math.cos(q[0])+state.target[1]*Math.sin(q[0]);
  const scale=92/Math.max(a+b,4.2/rigScale), p=(u,z)=>[140+u*scale,108-z*scale], o=p(0,0), t=p(signedR,state.target[2]-h), e=p(a*Math.cos(q[1]),-a*Math.sin(q[1]));
  let s=`<circle cx="140" cy="108" r="${(a+b)*scale}" fill="#4684a506" stroke="#c7d2d8" stroke-dasharray="3 3"/><circle cx="140" cy="108" r="${Math.abs(a-b)*scale}" fill="#d0003606" stroke="#d7bdc3" stroke-dasharray="2 3"/>`;
  s+=svgLine([15,108],[270,108],'#bac5cb')+svgLine([140,201],[140,12],'#bac5cb')+svgText([258,124],planar?'x':'r')+svgText([150,17],planar?'y':'z − L₁');
  if(selected||state.starting){
    const alt=selected&&(construction?state.ghosts:!state.starting&&!poseAnimation)&&result.solutions.find(s=>s.side===selected.side&&s.key!==selected.key);
    if(alt){const pose=shoulderPose(alt),ae=p(a*Math.cos(pose[1]),-a*Math.sin(pose[1])),tip=forward(pose,state.lengths),at=construction?p(tip[0],tip[2]-h):t;s+=svgLine(o,ae,'#96a7af','4 4')+svgLine(ae,at,'#96a7af','4 4');}
    const end=p(a*Math.cos(q[1])+b*Math.cos(q[1]+q[2]),-a*Math.sin(q[1])-b*Math.sin(q[1]+q[2]));
    s+=svgLine(o,t,RED,'4 3')+svgLine(o,e,INK,'',2)+svgLine(e,end,INK,'',2)+circle(e,4)+circle(o,4)+circle(end,3);
    s+=svgText([(o[0]+e[0])/2-14,(o[1]+e[1])/2],planar?'L₁':'L₂')+svgText([(e[0]+end[0])/2+6,(e[1]+end[1])/2],planar?'L₂':'L₃');
  }else s+=svgLine(o,t,RED,'4 3')+circle(o,4);
  s+=cross(t,6);$('planar').innerHTML=s;
  const scaleTop=18, op=[140,81], tp=[140+state.target[0]*scaleTop,81-state.target[1]*scaleTop];
  let top=`<circle cx="140" cy="81" r="59" fill="none" stroke="#cad3d7"/><circle cx="140" cy="81" r="38" fill="none" stroke="#dbe1e4"/>`;
  top+=svgLine([32,81],[254,81],'#bbc7ce')+svgLine([140,146],[140,12],'#bbc7ce')+svgText([252,96],'x')+svgText([149,15],'y');
  top+=svgLine(op,tp,BLUE,'',2)+circle(op,4)+cross(tp,5);
  const arc=Array.from({length:41},(_,i)=>{const th=q[0]*i/40;return [140+27*Math.cos(th),81-27*Math.sin(th)];});
  top+=`<polyline points="${arc.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${RED}" stroke-width="2"/>`+svgText([174,71],'q₁',RED);
  $('plan').innerHTML=top;
}
function setTarget(p){state.target=p;setTargets.forEach((set,i)=>set(planar&&i===2?p[i]-state.lengths.h:p[i]));solve();}
function stop(){state.playing=false;$('trace').textContent='Play target path';$('trace').setAttribute('aria-pressed','false');}
$('trace').onclick=()=>{state.playing=!state.playing;if(state.playing){state.starting=false;if(construction)setShoulderTurn(100);solve();}$('trace').textContent=state.playing?'Pause target path':'Play target path';$('trace').setAttribute('aria-pressed',state.playing);};
$('reset').onclick=()=>{
  stop();state.starting=planar;state.pathTime=0;state.lengths={...initialLengths};if(construction)setShoulderTurn(0);
  state.key=planar?'front-1':'front-0';state.freeYaw=0;state.freeShoulder=0;state.zoom=construction?homeZoom:1;state.cameraPan=[0,0,0];
  state.solid=1;state.step=0;state.labels=true;state.plane=false;state.ghosts=planar;syncOverlays();
  $('dimensionality').value=100;$('free-yaw').value=0;$('free-shoulder').value=0;
  setLengths.forEach((fn,i)=>fn(Object.values(state.lengths)[i]));rebuild();setTarget(initialTarget.slice());updateLesson();chooseView('space');
};
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{stop();const {h,a,b:len}=state.lengths;const cases={home:initialTarget.slice(),outside:[a+len+.7,0,h],edge:[a+len,0,h],axis:[0,0,h+Math.max(Math.abs(a-len)+.25,Math.min(1.8,a+len-.1))]};setTarget(cases[b.dataset.case]);});
$('dimensionality').oninput=e=>{animation=null;const t=+e.target.value/100;Object.assign(state,dimensionalView(lastQ[0],t));state.view=t===0?'plane':t===1?'space':'transition';syncView();};
$('free-shoulder').oninput=e=>{state.freeShoulder=(planar?-1:1)*+e.target.value*Math.PI/180;solve();};
document.querySelectorAll('[data-presentation]').forEach(b=>b.onclick=()=>chooseView(b.dataset.presentation));
$('free-yaw').oninput=e=>{state.freeYaw=+e.target.value*Math.PI/180;solve();};
const overlays=[['labels','labels'],['plane-toggle','plane'],['ghosts','ghosts']];
function syncOverlays(){for(const [id,key] of overlays)$(id).setAttribute('aria-pressed',state[key]);}
for(const [id,key] of overlays)$(id).onclick=()=>{state[key]=!state[key];syncOverlays();if(construction&&key==='ghosts')drawDiagrams();};
$('help').onclick=()=>{$('help-text').hidden=!$('help-text').hidden;$('help').setAttribute('aria-expanded',!$('help-text').hidden);};
function chooseView(view,delay=0){
  state.view=view;const targets={space:{theta:-.95,phi:.38,solid:1},plane:{theta:lastQ[0]-Math.PI/2,phi:0,solid:0},top:{theta:-Math.PI/2,phi:Math.PI/2-.001,solid:state.solid}};
  animation={start:performance.now()+delay,from:{theta:state.theta,phi:state.phi,solid:state.solid},to:targets[view]};
  if(reduced()){Object.assign(state,targets[view]);$('dimensionality').value=Math.round(state.solid*100);animation=null;}syncView();
}
function recenterCamera(){state.cameraPan=[0,0,0];state.zoom=homeZoom;chooseView(state.view==='top'?'top':state.solid<.5?'plane':'space');}
$('center-view').onclick=recenterCamera;
function syncView(){
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===state.view));
  document.querySelectorAll('[data-presentation]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.presentation===state.view));
  $('view-caption').textContent=state.view==='plane'?'Plane view · Shift-drag to pan · Red target to move':state.view==='top'?'Top projection · Shift-drag to pan':'Drag to orbit · Shift-drag to pan · Scroll to zoom';
  $('dimension-caption').textContent=planar?'Drag the red target to choose a destination':state.view==='plane'?'Same joints · orthographic solving plane':state.view==='space'?'Same joints · spatial assembly':state.view==='transition'?'Lift the drawing into space':'Free inspection · target and joint state preserved';
  measureControls();
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>chooseView(b.dataset.view));
function rebuild(){if(!scene)return;if(model){world.remove(model.root);model.dispose();}const {h,a,b}=state.lengths;model=buildModel({h:h*rigScale,a:a*rigScale,b:b*rigScale});model.root.scale.setScalar(1/rigScale);model.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});world.add(model.root);renderedPose=null;}
function init(){
  camera=new T.OrthographicCamera(-6,6,4,-4,.1,100);
  viewport=createExplanationScene({element:stage,camera,exposure:1.1,onError:error=>{$('failure').hidden=false;$('failure').textContent=error.message;},onResize:size=>{width=size.width;height=size.height;$('overlay').setAttribute('viewBox',`0 0 ${width} ${height}`);measureControls();}});
  scene=viewport.scene;world=new T.Group();world.rotation.x=-Math.PI/2;scene.add(world);
  viewport.renderer.shadowMap.autoUpdate=false;
  const pmrem=new T.PMREMGenerator(viewport.renderer), room=new RoomEnvironment();environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xf8fbff,0x607583,2.2));
  const sun=new T.DirectionalLight(0xffffff,4);sun.position.set(-3,-4,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;sun.shadow.normalBias=.025;sun.shadow.bias=-.0001;world.add(sun);
  floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.13,depthWrite:false}));floor.position.z=-.02;floor.receiveShadow=true;world.add(floor);
  rebuild();const releaseControls=bindNavigation();viewport.start(updateScene,updateAnnotations);
  addEventListener('pagehide',()=>{
    releaseControls();viewport.dispose();model?.dispose();environment?.dispose();
    world.traverse(o=>{if(!model?.root.getObjectById(o.id)){o.geometry?.dispose();o.material?.dispose();}o.shadow?.dispose();});
  },{once:true});
}

function project([x,y,z]){return projectPoint([x,z,-y],camera,width,height).slice(0,2);}
function line3(a,b,color=INK,dash='',w=1){return svgLine(project(a),project(b),color,dash,w);}
function annotate(p,text,dx,dy,color=INK){const a=project(p),b=[a[0]+dx,a[1]+dy],c=[b[0]+(dx>=0?20:-20),b[1]];return svgLine(a,b,'#7e8c94')+svgLine(b,c,'#7e8c94')+`<text class="annotation ${color===RED?'red-label':''}" x="${c[0]+(dx>=0?4:-4)}" y="${c[1]-4}" text-anchor="${dx>=0?'start':'end'}">${text}</text>`;}
function angleArc(origin,start,end,r,yaw,color){let s='';const ps=Array.from({length:49},(_,i)=>{const a=start+(end-start)*i/48;return project([origin[0]+r*Math.cos(a)*Math.cos(yaw),origin[1]+r*Math.cos(a)*Math.sin(yaw),origin[2]-r*Math.sin(a)]);});s+=`<polyline points="${ps.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>`;return s;}
function figureAnnotations(ps,q){
  const p=ps.map(project),branch=state.starting||(!construction&&poseAnimation)||result.solutions.length!==2?'':figureSolutions.find(s=>s.key===state.key).superscript;
  const label=(point,text)=>svgText([clamp(point[0],32,width-32),clamp(point[1],controlsBottom?controlsBottom+26:90,height-16)],text,INK,'class="figure-label" text-anchor="middle"');
  let s='<g class="figure-annotations">';
  for(let i=0;i<2;i++){
    const start=p[i],end=p[i+1],dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
    // Keep dimension marks finite when an orbit projects a link end-on.
    const nx=length>1?dy/length:1,ny=length>1?-dx/length:0,offset=Math.max(20,length/(i?state.lengths.b:state.lengths.a)*.34/rigScale);
    const a=[start[0]+nx*offset,start[1]+ny*offset],b=[end[0]+nx*offset,end[1]+ny*offset];
    if(!construction||state.plane){
      s+=svgLine(a,b,'#bf7185');
      for(const point of [a,b])s+=svgLine([point[0]-nx*4,point[1]-ny*4],[point[0]+nx*4,point[1]+ny*4],'#bf7185');
    }
    const along=construction?(i?.63:.23):!state.starting&&i===0?.35:.5,gap=i?13:28;
    s+=label([a[0]+(b[0]-a[0])*along+nx*gap,a[1]+(b[1]-a[1])*along+ny*gap],i?'L₂':'L₁');
    if(selected||state.starting){
      const origin=ps[i],from=i?q[1]:0,to=from+q[i+1],radius=(i?.5:.65)/rigScale;
      const onAngle=(angle,r)=>[origin[0]+r*Math.cos(angle),0,origin[2]-r*Math.sin(angle)];
      s+='<g class="joint-angle">'+line3(origin,onAngle(from,radius+.3/rigScale),'#8c989f','3 3')+angleArc(origin,from,to,radius,0,RED)+'</g>';
      const at=project(onAngle((from+to)/2,radius+(i?.05:.25)/rigScale));
      s+=label([at[0],at[1]-10],(i?'q₂':'q₁')+branch);
    }
  }
  const tip=p[2],target=project(state.target);
  s+=label([tip[0]-(state.starting?20:35),tip[1]-22],'x(q)');
  s+=label([target[0]+27,target[1]+27],'x<tspan baseline-shift="sub" font-size="70%">D</tspan>');
  return s+'</g>';
}
function drawOverlay(){
  const q=lastQ,{h,a,b}=state.lengths, ps=points(q),target=state.target,ground=[target[0],target[1],0],shoulder=[0,0,h];
  let s='';
  if(state.plane){
    s+=line3([0,0,0],[target[0],target[1],0],BLUE,'5 5')+line3(ground,target,BLUE,'5 5');
    if(state.view!=='top')s+=line3(shoulder,target,RED,'5 5');
    if(state.labels&&!planar)s+=annotate([target[0]/2,target[1]/2,0],`r = ${fmt(result.rho)}`,12,30,BLUE);
  }
  if(construction&&selected&&result.d>1e-9&&Math.abs(selected.q[1]-q[1])>1e-6){
    const end=Math.atan2(h-target[2],target[0]);
    s+='<g class="shoulder-sweep">'+angleArc(shoulder,end-selected.q[1]+q[1],end,result.d,0,'#b46b7c')+'</g>';
  }
  if(state.ghosts&&(construction||(!state.starting&&!poseAnimation)))for(const sol of result.solutions){if(sol===selected)continue;const p=points(shoulderPose(sol));s+=line3(p[0],p[1],'#7c97a7','6 5',1.3)+line3(p[1],p[2],'#7c97a7','6 5',1.3);s+=circle(project(p[1]),4,'#7c97a7','none');}
  if(state.solid<1&&(!construction||state.plane)){
    const yaw=q[0], R=a+b, origin=[0,0,h];
    const world=(u,v)=>[u*Math.cos(yaw),u*Math.sin(yaw),h+v];
    s+=`<g opacity="${1-state.solid}">`;
    s+=line3(world(-R-.3,0),world(R+.3,0),'#9eafb8','4 4')+line3(world(0,-R-.3),world(0,R+.3),'#9eafb8','4 4');
    for(const radius of [R,Math.abs(a-b)]){const ring=Array.from({length:97},(_,i)=>project(world(radius*Math.cos(i*Math.PI/48),radius*Math.sin(i*Math.PI/48))));s+=`<polyline points="${ring.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#b6c4cc" stroke-dasharray="4 6"/>`;}
    s+=svgText(project(world(R+.35,0)),planar?'x':'r',BLUE)+svgText(project(world(0,R+.35)),planar?'y':'z − L₁',BLUE);
    if(!state.plane||state.view==='top')s+=line3(origin,target,RED,'5 5');
    s+='</g>';
  }
  const skeletonOpacity=1-state.solid*.8;
  s+=`<g opacity="${selected||state.starting?skeletonOpacity:.35}">`+line3(ps[0],ps[1],INK,'',2.5)+line3(ps[1],ps[2],INK,'',2.5)+ps.map(p=>circle(project(p),5)).join('')+'</g>';
  if(!planar&&selected&&(state.step===1||state.solid<.5)){s+=angleArc(ps[0],0,q[1],.6,q[0],RED)+angleArc(ps[1],q[1],q[1]+q[2],.4,q[0],RED);}
  if(!planar&&state.step>=2&&state.plane){const arc=Array.from({length:65},(_,i)=>{const t=q[0]*i/64;return project([.8*Math.cos(t),.8*Math.sin(t),.03]);});s+=`<polyline points="${arc.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${RED}" stroke-width="3"/>`;}
  if(state.labels&&planar)s+=figureAnnotations(ps,q);
  if(state.labels&&!planar){
    s+=annotate(ps[0],`Shoulder · q₂ ${selected?deg(q[1]):'—'}`,-55,-30);
    s+=annotate(ps[1],`Elbow · q₃ ${selected?deg(q[2]):'—'}`,50,-35);
    s+=annotate([0,0,.35],`Base · q₁ ${selected?deg(q[0]):'—'}`,-65,30);
    const mid1=ps[0].map((v,i)=>(v+ps[1][i])/2), mid2=ps[1].map((v,i)=>(v+ps[2][i])/2);
    s+=svgText(project(mid1).map((v,i)=>v+(i===0?-20:0)),`L₂ ${fmt(a,1)}`)+svgText(project(mid2).map((v,i)=>v+(i===0?10:0)),`L₃ ${fmt(b,1)}`);
    s+=annotate(target,`Target (${target.map(v=>fmt(v,1)).join(', ')})`,45,43,RED);
  }
  s+=cross(project(target),12);
  if(!selected&&!state.starting){const p=project(ps[2]);s+=svgText([p[0]+16,p[1]+15],'Last valid pose','#657078');}
  $('overlay').innerHTML=s;
}
function pathPoint(time){
  const radius=(2.5+.35*Math.cos(2*time))/rigScale;
  const yaw=planar?0:.4+.65*Math.sin(time);
  return [radius*Math.cos(yaw),radius*Math.sin(yaw),.5*Math.sin(2*time)/rigScale];
}
function updateScene(now,dt){
  if(state.playing){
    const previous=pathPoint(state.pathTime);
    state.pathTime+=dt*.45;
    const next=pathPoint(state.pathTime);
    // Apply only the curve's displacement so the path follows the user's target.
    setTarget(state.target.map((value,i)=>clamp(value+(next[i]-previous[i]),-8,8)));
  }
  if(poseAnimation){
    const t=reduced()?1:clamp((now-poseAnimation.start)/850,0,1);
    if(construction){
      const {fromTurn,toTurn}=poseAnimation;
      setShoulderTurn(t===1?toTurn:fromTurn+(toTurn-fromTurn)*smooth(t));
      lastQ=shoulderPose(selected);
    }else{
      const {from,to}=poseAnimation;
      lastQ=t===1?to.slice():from.map((angle,i)=>wrap(angle+wrap(to[i]-angle)*smooth(t)));
    }
    state.pose=lastQ.slice();
    if(t===1)poseAnimation=null;
    updatePoseReadout();drawDiagrams();
  }
  if(animation){if(state.view==='plane')animation.to.theta=lastQ[0]-Math.PI/2;const t=clamp((now-animation.start)/(reduced()?1:1150),0,1);Object.assign(state,transition(animation.from,animation.to,t));$('dimensionality').value=Math.round(state.solid*100);if(t===1)animation=null;}
  if(state.view==='plane'&&!animation)state.theta=lastQ[0]-Math.PI/2;
  frameCamera(camera,{az:state.theta+Math.PI/2,el:state.phi,zoom:state.zoom,target:[.9/rigScale,state.lengths.h+(construction?.08:.5)/rigScale,-.25/rigScale].map((v,i)=>v+state.cameraPan[i])},{width,height,span:Math.max(width<700?7.3:6.5,7*height/width),distance:15});
  // Lower the compact mechanism below its overlaid view controls. The 2D drawing reaches higher; the 3D base and shadow sit lower.
  camera.setViewOffset(width,height,0,-Math.round(controlsBottom*(.75-.45*state.solid)),width,height);
  // Only moving or rebuilding the arm changes its shadow in the fixed light.
  if(renderedPose!==lastQ||renderedSolid!==state.solid){
    viewport.renderer.shadowMap.needsUpdate=renderedPose!==lastQ;
    model.update(lastQ,state.solid);
    renderedPose=lastQ;renderedSolid=state.solid;
  }
  floor.material.opacity=.13*state.solid;floor.visible=state.solid>.01;
}
function updateAnnotations(now){
  drawOverlay();
  if(now-lastTime>150){lastTime=now;publishState();}
}
function bindNavigation(){
  function freeView(){
    if(state.view==='free')return;
    state.view='free';syncView();
  }
  return bindCameraControls(stage,{
    interrupt(){if(animation){animation=null;freeView();}},
    orbit(az,el){state.theta+=az;state.phi=clamp(state.phi+el,-Math.PI/2+.001,Math.PI/2-.001);freeView();},
    pan(dx,dy){state.cameraPan=panCamera(camera,state.cameraPan,dx,dy,{width,height}).map(v=>clamp(v,-100,100));},
    getZoom:()=>state.zoom,keyElevation:.1,
    setZoom(value,keyEvent){state.zoom=clamp(value,.45,3);if(keyEvent)freeView();},
    home:recenterCamera,
    beginDrag(event){
      const rect=stage.getBoundingClientRect(),target=project(state.target);
      if(Math.hypot(event.clientX-rect.left-target[0],event.clientY-rect.top-target[1])>=25)return;
      stop();
      const yaw=lastQ[0],plane=new T.Plane(new T.Vector3(-Math.sin(yaw),Math.cos(yaw),0),0);
      return move=>{
        const {ray}=rayFromPointer(move,stage,camera),p=new T.Vector3();
        ray.applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2));
        if(Math.abs(ray.direction.dot(plane.normal))>.02&&ray.intersectPlane(plane,p))
          setTarget([clamp(p.x,-8,8),planar?0:clamp(p.y,-8,8),clamp(p.z,-8,8)]);
      };
    },
  });
}
// A pointer press on an already keyboard-focused stage can retain :focus-visible.
stage.onpointerdown=()=>stage.classList.add('pointer-focus');
stage.onblur=()=>stage.classList.remove('pointer-focus');
stage.onkeydown=e=>{
  stage.classList.remove('pointer-focus');
  if(['1','2','3'].includes(e.key)){e.preventDefault();chooseView({1:'space',2:'plane',3:'top'}[e.key]);}
};
let planeDragging=false;
function movePlanar(e){const rect=$('planar').getBoundingClientRect(),scale=92/Math.max(state.lengths.a+state.lengths.b,4.2/rigScale),u=((e.clientX-rect.left)*280/rect.width-140)/scale,z=(108-(e.clientY-rect.top)*210/rect.height)/scale+state.lengths.h,yaw=lastQ[0];setTarget([clamp(u*Math.cos(yaw),-8,8),clamp(u*Math.sin(yaw),-8,8),clamp(z,-8,8)]);}
$('planar').onpointerdown=e=>{stop();planeDragging=true;$('planar').setPointerCapture(e.pointerId);movePlanar(e);};$('planar').onpointermove=e=>{if(planeDragging)movePlanar(e);};$('planar').onpointerup=$('planar').onpointercancel=()=>planeDragging=false;
function publishState(){
  if(!embedded)return;
  parent.postMessage({type:'ik-state',state:validateState(state,planar)},location.origin==='null'?'*':location.origin);
}
addEventListener('message',event=>{
  if(!embedded||event.source!==parent||event.origin!==location.origin)return;
  if(event.data?.type==='ik-layout'&&typeof event.data.compact==='boolean'){
    document.body.classList.toggle('embedded',event.data.compact);measureControls();return;
  }
  if(event.data?.type==='ik-state-request')publishState();
  if(event.data?.type==='ik-view'&&['plane','space'].includes(event.data.view))chooseView(event.data.view);
});
$('dimensionality').value=state.solid*100;
syncOverlays();
$('trace').textContent=state.playing?'Pause target path':'Play target path';$('trace').setAttribute('aria-pressed',state.playing);
updateLesson();solve(restored&&planar);syncView();
try{init();if(embedded&&!restored){Object.assign(state,dimensionalView(lastQ[0],0));chooseView('space',650);}}catch(error){console.error(error);$('failure').hidden=false;$('failure').textContent='The 3D view needs WebGL 2. Open this file in a browser with graphics acceleration enabled. The target controls and planar diagrams still work.';}
