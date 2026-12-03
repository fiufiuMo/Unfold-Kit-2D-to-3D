import {clamp,smooth,placementDirections,sequence,stages} from './lesson.js';

const ids=(first,last=first)=>Array.from({length:last-first+1},(_,i)=>`part-${first+i}`);
const zero=[0,0,0],lift=[0,2.5,0];
const add=(a,b)=>a.map((v,i)=>v+b[i]);

// Authored against all 28 booklet pages, including separately built subassemblies.
export function createPagePlans(parts){
 const plans=new Map(),byId=new Map(parts.map(p=>[p.id,p]));
 function page(number,title,copy,base=[],camera={}){
  const plan={page:number,title,copy,base,actions:[],layout:{},camera:{az:.65,el:.52,zoom:1,target:[2,4,0],span:15,...camera},doorOpen:0};
  plans.set(number,plan);return plan;
 }
 function action(plan,label,partIds,from=lift,to=zero,step=null){plan.actions.push({label,ids:partIds,from,to,step});}
 function pieces(plan,label,partIds,step,offset=zero){
  for(const id of partIds)action(plan,`${label} · ${byId.get(id)?.name}`, [id],add(offset,placementDirections[id]||lift),offset,step);
 }
 function subassembly(plan,label,partIds,step){
  pieces(plan,label,partIds,step,lift);
  action(plan,`${label} · place the assembly`,partIds,lift,zero,step);
 }
 const whole={target:[-1.25,7.5,0],span:28,az:.52,el:.39};
 for(const [number,title,copy] of [
  [1,'Trick or Treat','Watch all 133 pieces come together to make the scene on the cover.'],
  [2,'Before you build','Sort your pieces and follow the booklet. Watch the complete set assemble here.'],
  [26,'The completed scene','Replay the full build: the house, tree, witch and skeleton together.'],
  [27,'133 pieces · one complete set','The booklet lists the pieces in the set. Explore the completed Trick or Treat model here.'],
  [28,'You’ve reached the back cover','This page advertises a different set, 40123. Your completed Trick or Treat model stays here.'],
 ]){
  const p=page(number,title,copy,ids(1),whole);p.doorOpen=.4;p.speed=5.5;p.fullBuild=true;
  for(const part of sequence(parts))action(p,`${stages[part.stage].title} · ${part.name}`,[part.id],placementDirections[part.id]||[0,3.5,0]);
 }
 let p=page(3,'Assemble the characters','Build the witch and her accessories, then the skeleton’s body, legs, head and arms.',ids(121),{target:[-1,3.2,4.5],span:13,az:.3,el:.28});
 for(const id of ids(128,133))p.layout[id]=[0,-2,7.15];
 pieces(p,'Witch',ids(122,124),0);
 action(p,'Bucket · set out the bucket',ids(125),[0,2,2],[0,0,2],0);
 action(p,'Bucket · attach the handle',ids(126),[0,2.5,2],[0,0,2],0);
 action(p,'Witch · place the bucket handle in the hand',ids(125,126),[0,0,2],zero,0);
 action(p,'Witch · attach the broom',ids(127),[0,0,3],zero,0);
 action(p,'Skeleton 1 · body',ids(128),lift,zero,1);
 action(p,'Skeleton 1 · left leg',ids(129),[0,-1.2,0],zero,1);
 action(p,'Skeleton 1 · right leg',ids(130),[0,-1.2,0],zero,1);
 action(p,'Skeleton 1 · head',ids(133),lift,zero,1);
 action(p,'Skeleton 2 · left arm',ids(131),[-2,0,0],zero,2);
 action(p,'Skeleton 2 · right arm',ids(132),[2,0,0],zero,2);

 const house=parts.filter(p=>p.manual?.assembly==='house');
 for(let number=4;number<=21;number++){
  if([10,11,16,17].includes(number))continue;
  const additions=house.filter(p=>p.manual.page===number),steps=[...new Set(additions.map(p=>p.manual.step))];
  p=page(number,`House ${steps.length===1?'step':'steps'} ${steps.join(' & ')}`,'Watch this page’s pieces join the build. Earlier pieces stay in place.',house.filter(p=>p.manual.page<number).map(p=>p.id),{target:[2,number<10?1.5:number<16?3.5:6,0],span:number<10?14:number<16?15:18});
  if(number<=5){p.camera.el=-.65;p.camera.target=[2,.4,0];p.camera.span=18;p.copy='The base is shown from underneath, as in the booklet.';}
  if(number===8||number===9){p.camera.span=17;p.camera.target[1]=2.5;}
  if(number===13){p.camera.span=19;p.camera.target[1]=5;}
  if(number===14){p.camera.span=21;p.camera.target[1]=5.8;}
  if(number>=18){p.camera.span=24;p.camera.target[1]=7.5;}
  if(number===4){p.base=ids(1);action(p,'House 1 · bring the base plates together',ids(2),[4,0,0],zero,1);continue;}
  for(const step of steps){
   const partIds=additions.filter(p=>p.manual.step===step).map(p=>p.id),label=`House ${step}`;
   if(step===15){subassembly(p,'House 15 · spider mount',ids(56,57),step);pieces(p,label,['part-58','part-60'],step);}
   else if(step===17){subassembly(p,'House 17 · left window',ids(63,66),step);subassembly(p,'House 17 · right window',ids(67,70),step);}
   else if(step===18){subassembly(p,'House 18 · raised pumpkin',ids(71,72),step);subassembly(p,'House 18 · base pumpkin',ids(73,74),step);pieces(p,label,ids(75),step);}
   else if(step===20){subassembly(p,'House 20 · left roof cap',ids(79,81),step);subassembly(p,'House 20 · right roof cap',ids(82,84),step);}
   else if(step===26){subassembly(p,'House 26 · left chimney',ids(99,100),step);subassembly(p,'House 26 · right chimney',ids(101,102),step);}
   else pieces(p,label,partIds,step);
  }
 }
 p=page(10,'House step 12 · build the tombstone','Build this small assembly on its own. It joins the base on the next page.',ids(38),{target:[-1,3.2,2.3],span:11,az:.9});
 pieces(p,'Tombstone 2',ids(39,40),12);pieces(p,'Tombstone 3',ids(41,42),12);pieces(p,'Tombstone 4',ids(43),12);pieces(p,'Tombstone 5',ids(44),12);
 action(p,'Tombstone 5 · clip in the bone',ids(45),[2,0,0],zero,12);
 p=page(11,'Place the tombstone · House step 13','Place the completed tombstone, then raise both pillars.',[...ids(1,37),...ids(46,49)]);
 action(p,'House 12 · place the completed tombstone',ids(38,45),lift,zero,12);pieces(p,'House 13',ids(50,51),13);
 p=page(16,'House step 19 · build the door','Clip the door into the frame, then press the purple knob onto the door. The complete assembly joins the house on page 17.',ids(76),{target:[2,6,-1.7],span:13,az:.4,el:.15});
 action(p,'Door 1 · clip the door into its frame',ids(77),[-2,0,1],zero,19);
 action(p,'Door 2 · attach the knob',ids(78),[0,0,2],zero,19);
 p=page(17,'House step 19 · install the door','Lower the completed door and frame onto the porch floor.',ids(1,75),{target:[2,5,0],span:18});
 action(p,'House 19 · place the completed door',ids(76,78),lift,zero,19);

 for(let number=22;number<=25;number++){
  const tree=parts.filter(p=>p.manual?.assembly==='tree'),additions=tree.filter(p=>p.manual.page===number),steps=[...new Set(additions.map(p=>p.manual.step))];
  p=page(number,`Tree steps ${steps.join(' & ')}`,'Build the tree on its own base, following the numbered steps on this page.',tree.filter(p=>p.manual.page<number).map(p=>p.id),{target:[-8.5,number===22?2:4,-1.5],span:number===22?10:15});
  if(number===22)p.base=ids(103);
  if(number===23){p.camera.span=11;p.camera.target[1]=3;}
  if(number>=24){p.camera.target[1]=5.4;p.camera.span=18;}
  for(const step of steps){
   if(step===3){pieces(p,'Tree 3 · trunk',ids(108),step);subassembly(p,'Tree 3 · pumpkin',ids(106,107),step);}
   else if(step===5)subassembly(p,'Tree 5 · upper trunk',ids(111,112),step);
   else pieces(p,`Tree ${step}`,additions.filter(p=>p.manual.step===step&&p.id!=='part-103').map(p=>p.id),step);
  }
 }
 // Validate authored references at the domain boundary, before the renderer uses them.
 if(byId.size!==parts.length||plans.size!==28)throw new Error('Invalid page coverage');
 for(const plan of plans.values()){
  const seen=new Set(plan.base);
  if(!plan.base.length||plan.base.some(id=>!byId.has(id))||seen.size!==plan.base.length)throw new Error('Invalid page base');
  if(![plan.camera.az,plan.camera.el,plan.camera.zoom,plan.camera.span,...plan.camera.target].every(Number.isFinite)||plan.camera.zoom<=0||plan.camera.span<=0||Object.entries(plan.layout).some(([id,v])=>!byId.has(id)||v.length!==3||!v.every(Number.isFinite)))throw new Error('Invalid page view');
  for(const a of plan.actions){
   if(!a.ids.length||new Set(a.ids).size!==a.ids.length||a.ids.some(id=>!byId.has(id))||[a.from,a.to].some(v=>v.length!==3||!v.every(Number.isFinite)))throw new Error('Invalid page action');
   a.ids.forEach(id=>seen.add(id));
  }
  plan.parts=[...seen];
 }
 return plans;
}

export function samplePage(plan,progress){
 if(!Number.isFinite(progress))throw new TypeError('Invalid page progress');
 const amount=clamp(progress,0,plan.actions.length),poses=new Map(plan.base.map(id=>[id,zero]));
 for(let i=0;i<plan.actions.length&&i<amount;i++){
  const a=plan.actions[i],t=smooth(amount-i),offset=a.from.map((v,k)=>v+(a.to[k]-v)*t);
  for(const id of a.ids)poses.set(id,offset);
 }
 for(const [id,offset] of poses)if(plan.layout[id])poses.set(id,add(offset,plan.layout[id]));
 return poses;
}
