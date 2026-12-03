export const SOURCE='https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf';
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const smooth=t=>(t=clamp(t))*t*(3-2*t);
export const sections=[
  {id:'ground',name:'Base & porch',short:'Base',color:'#63844d',pages:[4,9],anchor:[2,1.4,2],offset:[0,-.35,0],description:'Two 4 × 8 plates tied together by a plate frame underneath form the base. Layered plates raise the floor, and tiles make two steps up to the doorway. Brown cones hold the porch corner plates.',instruction:'Join the base plates with the underside frame, layer the floor plates, then add the steps, cones, and corner plates.'},
  {id:'walls',name:'Door & pillars',short:'Doorway',color:'#886bc0',pages:[8,17],anchor:[2,5.8,-2.5],offset:[0,2.7,-1],description:'Two white pillars stand at the back corners. Transparent plates and bricks form the narrow windows. The door frame stands on the brown floor plate in front of them.',instruction:'Build both pillars up to the window stacks, then set the door frame and its hinged door on the floor.'},
  {id:'roof',name:'Roof & chimneys',short:'Roof',color:'#555b66',pages:[18,21],anchor:[2,11,-2.5],offset:[0,6,-1],description:'Purple plates and black slopes cap each pillar. A 2 × 8 plate spans the pillars behind the door frame, and a 3 × 4 slope covers the doorway. Two cones with round plate caps finish the chimneys.',instruction:'Cap the pillars, lay the long plate, add the roof slopes, and finish with the ridge and chimneys.'},
  {id:'garden',name:'Garden & tombstone',short:'Garden',color:'#dc8133',pages:[9,15],anchor:[-1,2,2.2],offset:[-2.4,.5,3],description:'The tombstone is built separately on a 2 × 2 plate and placed at the front corner. Curled plants, two pumpkins, and a spider decorate the porch.',instruction:'Plant the two stems, build the tombstone, then add the pumpkins and the spider.'},
  {id:'tree',name:'Tree & bat',short:'Tree',color:'#847349',pages:[22,25],anchor:[-8,6,-1.5],offset:[-4,0,0],description:'The tree stands on its own round corner plate. Two steep slopes form the trunk, stepped ogee arches make the branches, and leaves and a bat sit on top.',instruction:'Set the two trunk slopes, add the branches, then the leaves, the top plates, and the bat.'},
  {id:'figures',name:'Witch & skeleton',short:'Characters',color:'#cfac3e',pages:[3,3],anchor:[-4.4,3,4.5],offset:[2.5,0,4],description:'The witch carries a broom and a bucket. The skeleton waits behind the opening door.',instruction:'Connect legs, torso, and head, then add the hat and accessories. Place the skeleton behind the door.'}
];
export const stages=[
  {title:'Lay the base',section:'ground',page:4,copy:'Steps 1–3. Put two 4 × 8 plates side by side and join them underneath with two 1 × 8 and two 1 × 6 plates.'},
  {title:'Raise the floor and steps',section:'ground',page:6,copy:'Steps 4–8. Three layers of plates build the raised floor at the back. A 2 × 4 plate and tiles make two steps up to it.'},
  {title:'Add the threshold and porch corners',section:'ground',page:8,copy:'Steps 9–11. Lay the 1 × 4 threshold tile, stand three brown cones in each front corner, and cap them with corner plates.'},
  {title:'Plant the porch and build the tombstone',section:'garden',page:9,copy:'Steps 11–12. Two curled stems go beside the steps. The tombstone is built on a 2 × 2 plate and placed at the front left.'},
  {title:'Raise the side pillars',section:'walls',page:11,copy:'Steps 9 and 13–16. Masonry and white bricks start each pillar. Corner bricks, plates, and white bricks continue them upward.'},
  {title:'Stack the windows',section:'walls',page:14,copy:'Step 17. Each window is a dark blue plate, a green plate, a purple brick, and another green plate.'},
  {title:'Add the pumpkins and the spider',section:'garden',page:15,copy:'Step 18. One pumpkin sits on the right corner plate and one on the base. The spider clips onto the left pillar.'},
  {title:'Hang the door',section:'walls',page:16,copy:'Step 19. Clip the door into its frame, add the purple knob, and stand the frame on the brown floor plate.'},
  {title:'Start the roof',section:'roof',page:18,copy:'Steps 20–21. A purple 2 × 3 plate, a 2 × 2 slope, and a 1 × 2 brick cap each pillar. A 2 × 8 plate joins them.'},
  {title:'Build the roof slopes',section:'roof',page:19,copy:'Steps 22–23. Side slopes and two bricks go on the long plate. The 3 × 4 slope covers the doorway.'},
  {title:'Finish the ridge and chimneys',section:'roof',page:20,copy:'Steps 24–26. Purple plates and small slopes form the ridge. Jumper plates carry two cones, each topped by a round plate.'},
  {title:'Build the tree',section:'tree',page:22,copy:'Tree steps 1–8. Two two-brick-high slopes, a brick, and ogee arches make the trunk and branches. Leaves and the bat go on top.'},
  {title:'Assemble the characters',section:'figures',page:3,copy:'Assemble the witch and the skeleton. Put the skeleton behind the door and the witch beside the tree.'}
];
export function sequence(parts,section=null){return parts.filter(p=>!section||p.section===section).slice().sort((a,b)=>a.stage-b.stage||a.order-b.order);}
export function sampleBuild(parts,progress){
  const amount=clamp(progress,0,parts.length),whole=Math.floor(amount);
  return {complete:whole,current:parts[whole]??null,fraction:amount-whole,total:parts.length};
}

// Printed house steps; IDs refer to authored instances, not inventory element types.
const houseSteps=[
 [4,[1,2]],[5,[3]],[5,[4,5,6]],[6,[7,8,9,10]],[6,[11,12,13]],
 [7,[14,15,16,17,18,19]],[7,[20,21,22]],[8,[23,24,25,26]],
 [8,[27,46,47,48,49]],[9,[28,29,30,31,32,33]],[9,[34,35,36,37]],
 [10,[38,39,40,41,42,43,44,45]],[11,[50,51]],[12,[52,53,54,55]],
 [13,[56,57,58,60]],[13,[59,61,62]],[14,[63,64,65,66,67,68,69,70]],[15,[71,72,73,74,75]],
 [16,[76,77,78]],[18,[79,80,81,82,83,84]],[19,[85]],[19,[86,87,88,89]],
 [20,[90]],[20,[91,92,93,94]],[21,[95,96,97,98]],[21,[99,100,101,102]],
];
const treeSteps=[[22,[103,104]],[22,[105]],[23,[106,107,108]],[23,[109,110]],
 [24,[111,112]],[24,[113,114,115,116]],[25,[117,118]],[25,[119,120]]];
export const helpSteps=[
 {step:0,page:3,label:'Characters',title:'Assemble the witch',copy:'Attach the head and hat, then help her hold the broom and bucket. Choose the hand you want to check.',selected:'part-127'},
 {step:15,page:13,title:'The pillars are different',copy:'Facing the front steps: the left pillar has a side-stud brick and a white 1 × 1. The right pillar has a white 1 × 2.',selected:'part-57'},
 {step:16,page:13,title:'Cap both pillars',copy:'Add a white 1 × 2 on top of each pillar. The purple attachment point must still face forward on the left.',selected:'part-61'},
 {step:17,page:14,title:'Build both window stacks',copy:'Each stack starts with a blue plate, then green, purple, and green. Keep the left pillar’s purple attachment point uncovered.',selected:'part-63'},
 {step:18,page:15,title:'Give the spider a place to attach',copy:'Two pumpkins sit on the porch and base. The spider attaches to the purple round plate on the left pillar, with its head up.',selected:'part-75'},
].map(s=>({...s,label:s.label||`House step ${s.step}`}));
export const handConnections={
 'part-127':{name:'Broom hand',side:1,title:'The opening follows the broom shaft',copy:'Turn the hand so its opening runs up and down along the straight shaft. The wrist peg stays seated in the sleeve.',loose:'If the opening already follows the shaft, check that the wrist peg is seated in the sleeve and the straight section of the broom is inside the clip. Do not force the wider bristles through it.'},
 'part-126':{name:'Bucket hand',side:-1,title:'The opening follows the handle bar',copy:'Turn the hand so its opening runs across the top bar of the gold handle. The curved palm wraps around that bar; the bucket hangs below.',loose:'Check that the hand holds the straight top bar, not a side of the handle. Seat the wrist peg in the sleeve and check that both handle ends are attached to the bucket.'},
};
export const placementDirections={'part-3':[0,-3.5,0],'part-4':[0,-3.5,0],'part-5':[0,-3.5,0],'part-6':[0,-3.5,0],'part-57':[0,0,2],'part-75':[0,0,3]};
export const placementNotes={
 'part-56':'Left pillar, front stud. Turn the side stud toward the front steps.',
 'part-57':'Press the purple round plate horizontally onto the outward-facing side stud.',
 'part-58':'Left pillar, behind the side-stud brick. Use a white 1 × 1 here.',
 'part-60':'Right pillar. This white 1 × 2 covers both studs; the left pillar is different.',
 'part-59':'Place the pink decoration on the inner stud beside the left pillar.',
 'part-61':'Cap the left pillar with a white 1 × 2; leave the purple dot exposed on its front.',
 'part-62':'Cap the right pillar with the other white 1 × 2.',
 'part-71':'Place one orange pumpkin on the raised corner plate to the right of the steps.',
 'part-72':'Press a green stalk into the pumpkin on the raised right corner.',
 'part-73':'Place the other orange pumpkin on the base, in front of the right pillar.',
 'part-74':'Press the other green stalk into the pumpkin on the base.',
 'part-75':'Face the spider outward, head up. Press it horizontally onto the left pillar’s purple round plate.',
};
export function assignManualSteps(parts){
 const byId=new Map(parts.map(p=>[p.id,p])),seen=new Set();
 if(byId.size!==parts.length)throw new Error('Duplicate part ID');
 for(const [assembly,steps] of [['house',houseSteps],['tree',treeSteps]])steps.forEach(([page,ids],i)=>ids.forEach(n=>{
  const id=`part-${n}`,part=byId.get(id);
  if(!part||seen.has(id))throw new Error(`Invalid manual mapping: ${id}`);
  seen.add(id);part.manual={assembly,step:i+1,page};
 }));
 for(let n=121;n<=133;n++){
  const part=byId.get(`part-${n}`);if(!part)throw new Error('Invalid character mapping');
  part.manual={assembly:'characters',step:0,page:3};
 }
}
export function helpStep(number){
 const step=helpSteps.find(s=>s.step===number);
 if(!step)throw new RangeError('Supported help covers Characters and House steps 15–18.');
 return step;
}
export function stepParts(parts,number){helpStep(number);return parts.filter(p=>p.manual?.assembly===(number===0?'characters':'house')&&p.manual.step===number);}
export function newHelp(number=0){
 return {version:1,step:number,selected:helpStep(number).selected,placement:1,playing:false,mixup:false,origin:null,observation:null,phase:number===0?'overview':'checking',handTurn:1,handConcern:'orientation',still:false};
}
export function validateHelpSession(input,parts){
 if(!input||input.version!==1)throw new TypeError('Invalid saved place');
 const validPlace=p=>p&&stepParts(parts,p.step).some(part=>part.id===p.selected)&&Number.isFinite(p.placement)&&p.placement>=0&&p.placement<=1;
 if(!validPlace(input)||!['overview','checking','resolved'].includes(input.phase)||!['orientation','loose'].includes(input.handConcern))throw new TypeError('Invalid saved place');
 if(!Number.isFinite(input.handTurn)||input.handTurn<0||input.handTurn>1||typeof input.mixup!=='boolean'||typeof input.still!=='boolean')throw new TypeError('Invalid saved connection');
 if(input.step===0&&!Object.hasOwn(handConnections,input.selected))throw new TypeError('Invalid hand connection');
 if(input.observation!==null&&!['bare-stud','plain-brick'].includes(input.observation))throw new TypeError('Invalid observation');
 if(input.origin!==null&&(input.step!==15||input.origin?.step!==18||!validPlace(input.origin)))throw new TypeError('Invalid return step');
 if((input.mixup||input.observation!==null)&&!input.origin)throw new TypeError('Missing return step');
 return {...newHelp(input.step),selected:input.selected,placement:input.placement,mixup:input.mixup,observation:input.observation,
  origin:input.origin?{step:18,selected:input.origin.selected,placement:input.origin.placement}:null,
  phase:input.phase,handTurn:input.handTurn,handConcern:input.handConcern,still:input.still};
}
export function spiderRepair(observation){
 const repairs={
  'bare-stud':{title:'Add the missing purple plate',copy:'If the side-stud brick is already there, press the purple round plate (4566522) onto its front-facing stud. You can leave the pillar in place.',selected:'part-57'},
  'plain-brick':{title:'Rebuild just this layer',copy:'If a white 1 × 2 covers both studs on the left, lift any brick above it and remove that 1 × 2. Put the dark orange side-stud brick at the front and the white 1 × 1 behind it. Add the purple round plate to the side stud, then restore the white 1 × 2 cap from step 16.',selected:'part-56'},
 };
 if(!Object.hasOwn(repairs,observation))throw new RangeError('Choose what you see on your pillar.');
 return repairs[observation];
}
