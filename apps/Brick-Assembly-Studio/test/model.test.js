import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildModel,PLATE_HEIGHT} from '../src/model.js';
import {sections,stages,sequence,sampleBuild,stepParts,helpStep,spiderRepair,assignManualSteps,newHelp,validateHelpSession} from '../src/lesson.js';
import {INVENTORY} from '../src/inventory.js';
import {CATALOG} from '../src/catalog.js';
import {manualRegions,validateManualRegions,pieceComparisons} from '../src/manual-map.js';
import {createPagePlans,samplePage} from '../src/page-assembly.js';
import {createPieceGuide,elementUses,neededLater,pieceColor} from '../src/piece-guide.js';
import {frameCamera} from '@2d3d/unfold-kit';

test('every booklet page has a nonempty model and every assembly page has its own sequence',()=>{
 const model=buildModel(),plans=createPagePlans(model.parts);
 try{
  const counts=[133,133,13,2,6,13,22,31,41,8,51,55,62,70,75,3,78,84,89,94,102,3,8,14,18,133,133,133];
  for(let page=1;page<=28;page++){
   const plan=plans.get(page);
   assert.ok(plan.actions.length>0);
   for(const progress of [0,plan.actions.length/2,plan.actions.length]){
    const poses=samplePage(plan,progress);
    assert.ok(poses.size>0,`Page ${page} has context even at the beginning`);
    assert.ok([...poses.values()].every(v=>v.length===3&&v.every(Number.isFinite)));
    model.update({pageState:{plan,progress}});
    assert.equal(model.parts.filter(p=>p.group.visible).length,poses.size);
   }
   assert.equal(model.parts.filter(p=>p.group.visible).length,counts[page-1],`Completed page ${page}`);
  }
  assert.equal(new Set(plans.get(27).parts.map(id=>model.parts.find(p=>p.id===id).element)).size,64);
  assert.deepEqual(plans.get(27).camera,plans.get(28).camera,'Pages 27 and 28 use the same full-model framing');
  assert.deepEqual(samplePage(plans.get(27),133),samplePage(plans.get(28),133),'Pages 27 and 28 show the same completed assembly');
  assert.ok(model.parts.every(p=>p.manual),'All 133 pieces have exact printed-step references');
  assert.throws(()=>samplePage(plans.get(3),NaN),/progress/);
  assert.throws(()=>createPagePlans(model.parts.slice(1)),/base|action/);
 }finally{model.dispose();}
});

test('a completed printed step does not reveal the next step’s first piece',()=>{
 const model=buildModel();
 try{
  const plan=createPagePlans(model.parts).get(23),end=plan.actions.findIndex(action=>action.step===4);
  const poses=samplePage(plan,end);
  assert.equal(poses.size,6);
  assert.ok(!poses.has('part-109'));
  assert.ok(samplePage(plan,end+.01).has('part-109'),'The piece enters when the next action starts');
 }finally{model.dispose();}
});

test('subassemblies move as connected groups and page changes restore the original model',()=>{
 const model=buildModel(),plans=createPagePlans(model.parts),part=n=>model.parts[n-1];
 try{
  const homes=model.parts.map(p=>p.group.getWorldPosition(new T.Vector3()));
  for(const [page,numbers] of [[11,[38,39,40,41,42,43,44,45]],[17,[76,77,78]]]){
   model.update({pageState:{plan:plans.get(page),progress:.5}});
   for(const n of numbers)assert.ok(part(n).group.getWorldPosition(new T.Vector3()).distanceTo(homes[n-1].clone().add(new T.Vector3(0,1.25,0)))<1e-8,`Page ${page}: part ${n} moves with its assembly`);
  }
  const caps=plans.get(18),leftPlacement=caps.actions.findIndex(a=>a.ids.length===3);
  model.update({pageState:{plan:caps,progress:leftPlacement+.5}});
  for(const n of [79,80,81])assert.ok(part(n).group.getWorldPosition(new T.Vector3()).distanceTo(homes[n-1].clone().add(new T.Vector3(0,1.25,0)))<1e-8);
  model.update({pageState:{plan:plans.get(3),progress:99}});
  assert.equal(part(128).group.position.y,part(128).home.y-2,'The skeleton stands beside the witch on page 3');
  for(const page of [27,5,16,3,21,10,28])model.update({pageState:{plan:plans.get(page),progress:99}});
  model.update();
  for(const [i,p] of model.parts.entries())assert.ok(p.group.getWorldPosition(new T.Vector3()).distanceTo(homes[i])<1e-8,'Leaving page playback restores every piece');
 }finally{model.dispose();}
});

test('page cameras keep incoming pieces in frame on desktop and mobile',()=>{
 const model=buildModel(),plans=createPagePlans(model.parts),camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);
 try{
  for(const plan of plans.values())for(const [width,height] of [[558,440],[390,350]]){
   frameCamera(camera,plan.camera,{width,height,span:Math.max(plan.camera.span,plan.camera.span/(width/height)),distance:40});
   for(let progress=0;progress<=plan.actions.length;progress++){
    model.update({pageState:{plan,progress}});
    for(const p of model.parts.filter(p=>p.group.visible))for(const mesh of p.meshes){
     const box=new T.Box3().setFromObject(mesh);
     for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const point=new T.Vector3(x,y,z).project(camera);
      assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1,`Page ${plan.page}, action ${progress}, ${p.id} stays inside ${width} × ${height}`);
     }
    }
   }
  }
 }finally{model.dispose();}
});

test('page 27 inventory has all 64 element IDs and exactly 133 individually selectable pieces',()=>{
 const model=buildModel();
 try{
  const counts={};for(const p of model.parts)counts[p.element]=(counts[p.element]||0)+1;
  assert.deepEqual(counts,INVENTORY);assert.equal(model.parts.length,133);assert.equal(Object.keys(counts).length,64);
  assert.deepEqual(Object.keys(CATALOG).sort(),Object.keys(INVENTORY).sort());
  // These were previously represented as different molds or colours.
  for(const [element,design,color] of [
   ['4515373','60481a',0],['4581280','88292',0],['4521208','60623',0],['4535833','60596',72],
   ['4543086','32028',72],['4226221','3044c',72],['4511896','3626b',25],['6006425','2423',330],
   ['4650260','98138',71],['4666322','87087',484],['4654247','95344',297],['6031019','41879a',321],
   ['6023594','76382p3o',15]
  ])assert.deepEqual(CATALOG[element],[design,color]);
  assert.ok(model.parts.find(p=>p.element==='6023594').meshes.some(m=>m.name==='973p3o.dat'),'The compiled torso uses the manual’s blue ribbon print');
 }finally{model.dispose();}
});

test('door sits in the front frame sockets, with four open panes and a knob that follows its hinge',()=>{
 const model=buildModel();
 try{
  const frame=model.parts.find(p=>p.element==='4535833'),door=model.parts.find(p=>p.hinged),knob=model.parts.find(p=>p.name.includes('door knob'));
  assert.ok(Math.abs(new T.Box3().setFromObject(frame.group).getSize(new T.Vector3()).z-1)<1e-8,'frame retains its one-stud depth');
  const front=(part,x,y)=>new T.Raycaster(new T.Vector3(x,y,3),new T.Vector3(0,0,-1)).intersectObjects(part.meshes,false)[0].point.z;
  assert.ok(Math.abs(front(frame,3.9,5.8)-front(door,2,6.75)-.15)<1e-6,'closed door is recessed only 0.15 studs from the front jamb');
  const sockets=[-.2,-6.8].map(y=>frame.meshes[0].localToWorld(new T.Vector3(1.6,y,-.25)));
  for(const open of [0,.5,1]){
   model.update({doorOpen:open});
   for(const [i,y] of [-.2,-6.8].entries())assert.ok(door.group.localToWorld(new T.Vector3(0,y,0)).distanceTo(sockets[i])<1e-8,'hinge stays seated in both frame sockets');
  }
  model.update({doorOpen:0});
  const hit=(x,y)=>{
   const origin=door.group.localToWorld(new T.Vector3(x,y,2));
   return new T.Raycaster(origin,new T.Vector3(0,0,-1)).intersectObjects(door.meshes,false).length;
  };
  for(const x of [.825,2.375])for(const y of [-1.15,-2.45])assert.equal(hit(x,y),0,'pane must be open, without invented glazing');
  assert.ok(hit(1.6,-5.1)>0);assert.ok(hit(1.6,-2.45)>0,'central muntin is solid');
  const before=knob.group.getWorldPosition(new T.Vector3());model.update({doorOpen:1});
  assert.ok(before.distanceTo(knob.group.getWorldPosition(new T.Vector3()))>2);
  model.update({doorOpen:0});assert.ok(before.distanceTo(knob.group.getWorldPosition(new T.Vector3()))<1e-8);
 }finally{model.dispose();}
});

test('brick proportions and close-up placements match the manual',()=>{
 const model=buildModel();
 try{
  assert.equal(PLATE_HEIGHT,.4);
  const find=id=>model.parts.find(p=>p.element===id),bounds=p=>new T.Box3().setFromObject(p.group);
  const trunk=bounds(find('4515373')).getSize(new T.Vector3());assert.ok(Math.abs(trunk.y-2.6)<1e-5,'two bricks plus one stud, not three bricks');
  const bone=bounds(find('4600294')).getSize(new T.Vector3());assert.ok(bone.z>1.9&&bone.y<1&&bone.x<.5,'bone lies horizontally on the face toward the steps');
  const clip=find('6028812');assert.ok(Math.abs(find('4600294').home.y-(clip.home.y+.3))<1e-8);
  assert.equal(find('4600294').home.x,clip.home.x+1);assert.equal(find('4600294').home.z,clip.home.z);
  const cap=bounds(find('4226221')).getSize(new T.Vector3());assert.ok(cap.z>1.99&&cap.x<1.01,'tombstone cap runs front to back');
  const bowl=find('4624184'),jumper=model.parts.find(p=>p.element==='6092572'&&p.section==='garden');
  assert.equal(bowl.home.x,jumper.home.x);assert.equal(bowl.home.z,jumper.home.z);assert.ok(Math.abs(bowl.home.y-jumper.home.y-.4)<1e-8);
  const spider=find('4593768');const outward=new T.Vector3(0,1,0).applyEuler(spider.group.rotation);assert.ok(outward.z>.99,'spider body faces away from its wall mount');
  const headDirection=new T.Vector3(0,0,1).applyEuler(spider.group.rotation);assert.ok(headDirection.y>.99,'spider head points up');
  const leaves=model.parts.filter(p=>p.element==='6006425'),mounts=model.parts.filter(p=>p.element==='4566522'&&p.section==='tree');
  leaves.slice(0,2).forEach((leaf,i)=>{assert.ok(Math.abs(Math.hypot(leaf.home.x-mounts[i].home.x,leaf.home.z-mounts[i].home.z)-1)<1e-8,'leaf is beside its purple spacer');assert.equal(leaf.home.y,mounts[i].home.y+.4);});
  const crown=leaves[2],plates=model.parts.filter(p=>p.element==='362326');
  assert.ok(plates.every(p=>Math.abs(crown.home.y-p.home.y-.8)<1e-8),'crown leaf is above both plates');
  assert.equal(find('4106513').home.y,crown.home.y);
 }finally{model.dispose();}
});

test('the path is centered, the hat is seated, and the hands grip the accessories',()=>{
 const model=buildModel();
 try{
  const find=id=>model.parts.find(p=>p.element===id),point=(p,v)=>p.group.localToWorld(new T.Vector3(...v));
  const tiles=model.parts.filter(p=>p.element==='4650260'),frame=find('4535833');
  assert.equal((tiles[0].home.x+tiles[1].home.x)/2,frame.home.x,'two stepping tiles straddle the doorway center');
  assert.equal(tiles[1].home.z-tiles[0].home.z,1);
  assert.ok(point(find('4492341'),[0,0,0]).distanceTo(point(find('4584727'),[0,0,0]))<1e-8,'hat socket sits directly on the head top');
  const hands=find('6023594').meshes.filter(m=>m.name==='3820.dat');assert.equal(hands.length,2);
  const basketHand=hands.find(m=>m.userData.origin[0]<0),broomHand=hands.find(m=>m.userData.origin[0]>0);
  const grip=m=>m.localToWorld(new T.Vector3(...m.userData.grip));
  const handle=find('4654247'),bucket=find('6003001');
  assert.ok(grip(basketHand).distanceTo(point(handle,[0,.875,0]))<1e-8,'handle bar passes through the hand grip');
  assert.ok(point(handle,[0,0,0]).distanceTo(point(bucket,[0,1.03425,0]))<1e-8,'handle stays attached to bucket hinges');
  assert.ok(new T.Box3().setFromObject(basketHand,true).min.y>new T.Box3().setFromObject(bucket.group,true).max.y,'hand stays above the bucket rim');
  assert.ok(Math.abs(new T.Box3().setFromObject(bucket.group,true).min.y)<1e-6,'bucket stands on the ground');
  assert.ok(new T.Vector3(0,1,0).applyQuaternion(bucket.group.quaternion).y>1-1e-9,'bucket stays upright');
  const bar=new T.Vector3(1,0,0).applyQuaternion(handle.group.quaternion);
  assert.ok(Math.abs(bar.y)<1e-9,'handle bar is level');
  // Sample inside the .2-radius bar so touching CAD surfaces do not count as intersections.
  for(const [y,z] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]])for(const side of [-1,1]){
   const origin=point(handle,[side*.5,.875+y,z]);
   const ray=new T.Raycaster(origin,bar.clone().multiplyScalar(-side),0,1);
   assert.equal(ray.intersectObject(basketHand,false).length,0,'handle passes through the open clip, not through the palm');
  }
  const wrist=basketHand.localToWorld(new T.Vector3(...basketHand.userData.origin));
  assert.ok(grip(basketHand).y<wrist.y-.05,'hand reaches down onto the handle from above');
  const broom=find('4597642'),axis=new T.Vector3(0,-1,0).applyQuaternion(broom.group.quaternion),offset=grip(broomHand).sub(broom.home);
  assert.ok(offset.clone().cross(axis).length()<1e-8,'broom shaft passes through the other hand');
  for(const [x,z] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]])for(const side of [-1,1]){
   const origin=grip(broomHand).add(new T.Vector3(x,0,z).applyQuaternion(broom.group.quaternion)).addScaledVector(axis,side*.5);
   const ray=new T.Raycaster(origin,axis.clone().multiplyScalar(-side),0,1);
   assert.equal(ray.intersectObject(broomHand,false).length,0,'broom shaft passes through the open clip, not through the palm');
  }
  const before=grip(basketHand);model.update({explode:1});model.update();
  assert.ok(grip(basketHand).distanceTo(before)<1e-8,'reassembly preserves the hand pose');
 }finally{model.dispose();}
});

test('hand comparison keeps the wrist seated, pulls the accessory clear, and restores both correct grips',()=>{
 const model=buildModel(),torso=model.parts.find(p=>p.element==='6023594');
 try{
  assert.equal(stepParts(model.parts,0).length,13);
  for(const [id,side] of [['part-126',-1],['part-127',1]]){
   model.update();
   const hand=torso.meshes.find(m=>m.name==='3820.dat'&&Math.sign(m.userData.origin[0])===side),accessory=model.parts.find(p=>p.id===id);
   const wrist=()=>hand.localToWorld(new T.Vector3(...hand.userData.origin)),before=wrist(),quaternion=hand.quaternion.clone();
   const help={...newHelp(),selected:id,phase:'checking',handTurn:0};model.update({help});
   assert.equal(model.parts.filter(p=>p.group.visible).length,13,'Both characters from page 3 remain available');
   assert.ok(wrist().distanceTo(before)<1e-8,'Rotating the clip does not pull the wrist out of its sleeve');
   assert.ok(hand.quaternion.angleTo(quaternion)>1,'The comparison actually turns the hand');
   assert.ok(accessory.group.position.distanceTo(accessory.home)>.8,'The incorrect grip is shown detached');
   model.update({help:{...help,handTurn:1}});
   assert.ok(hand.quaternion.angleTo(quaternion)<1e-7);
   assert.deepEqual(accessory.group.position.toArray(),accessory.home.toArray());
   assert.ok(hand.localToWorld(new T.Vector3(...hand.userData.grip)).distanceTo(model.handTargets.get(id))<1e-8);
   model.update({help});model.update();
   assert.ok(hand.quaternion.angleTo(quaternion)<1e-7,'Leaving the comparison restores the actual model');
  }
 }finally{model.dispose();}
});

test('saved companion state validates references and numeric values and resumes a repair without autoplay',()=>{
 const model=buildModel();
 try{
  const session={...newHelp(),selected:'part-126',phase:'checking',handTurn:.35,still:true};
  assert.deepEqual(validateHelpSession(JSON.parse(JSON.stringify(session)),model.parts),session);
  const repair={...newHelp(15),origin:{step:18,selected:'part-75',placement:.45},observation:'plain-brick',mixup:true,playing:true};
  const restored=validateHelpSession(repair,model.parts);
  assert.equal(restored.playing,false);assert.deepEqual(restored.origin,repair.origin);assert.equal(restored.mixup,true);
  for(const changes of [{version:2},{step:'0'},{step:19},{selected:'part-1'},{selected:'__proto__'},{handTurn:NaN},{handTurn:Infinity},{placement:-1},{handTurn:2},{mixup:'true'},{phase:'complete'},{origin:{step:18,selected:'part-75',placement:1}},{observation:'plain-brick'}]){
   assert.throws(()=>validateHelpSession({...session,...changes},model.parts));
  }
 }finally{model.dispose();}
});

test('every modeled piece belongs to a reachable assembly and a valid manual-linked stage',()=>{
 const model=buildModel();
 try{
  const ids=new Set();
  for(const part of model.parts){
   assert.ok(!ids.has(part.id));ids.add(part.id);
   assert.ok(sections.some(s=>s.id===part.section));
   assert.equal(stages[part.stage].section,part.section);
   assert.ok(part.meshes.length>0);
   for(const mesh of part.meshes){
    assert.equal(mesh.userData.part,part);assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite));
    assert.ok([...mesh.geometry.attributes.normal.array].every(Number.isFinite));
    const count=mesh.geometry.attributes.position.count;assert.ok([...mesh.geometry.index.array].every(i=>i>=0&&i<count));
   }
  }
  assert.equal(new Set(model.parts.map(p=>p.stage)).size,stages.length);
  for(const s of sections){assert.ok(sequence(model.parts,s.id).length>0);assert.ok(s.pages.every(p=>p>=1&&p<=28));}
  const bounds=new T.Box3().setFromObject(model.root);assert.ok(bounds.min.y>-.1);assert.ok(bounds.max.y<14);
  console.log(`${model.parts.length} modeled pieces; ${sections.length} sections; ${stages.length} stages`);
 }finally{model.dispose();}
});

test('scrubbing, reversing, section replay, and exploded reassembly preserve the model',()=>{
 const model=buildModel(),all=sequence(model.parts);
 try{
  model.update({ordered:all,progress:0});assert.equal(model.parts.filter(p=>p.group.visible).length,0);
  model.update({ordered:all,progress:1.5});assert.equal(model.parts.filter(p=>p.group.visible).length,2);assert.equal(all[0].group.position.y,all[0].home.y);assert.ok(all[1].group.position.y>all[1].home.y);
  model.update({ordered:all,progress:all.length});assert.equal(model.parts.filter(p=>p.group.visible).length,all.length);
  for(const p of model.parts)assert.deepEqual(p.group.position.toArray(),p.home.toArray());
  const roof=sequence(model.parts,'roof');model.update({ordered:roof,progress:2,isolated:true,active:'roof'});
  assert.deepEqual([...model.groups].filter(([,g])=>g.visible).map(([id])=>id),['roof']);assert.equal(roof.filter(p=>p.group.visible).length,2);
  model.update({explode:1});assert.ok(model.groups.get('roof').position.y>0);
  model.update({explode:0,doorOpen:1});assert.equal(model.groups.get('roof').position.y,0);assert.ok(model.parts.find(p=>p.hinged).group.rotation.y<-.5);
  model.update({doorOpen:0});assert.ok(Math.abs(model.parts.find(p=>p.hinged).group.rotation.y)<1e-10);
  assert.equal(sampleBuild(all,-100).complete,0);assert.equal(sampleBuild(all,all.length+100).current,null);
  assert.equal(sampleBuild(all,1.5).fraction,.5);
 }finally{model.dispose();}
});

test('exploding sections preserves their internal connections, including the isolated base',()=>{
 const model=buildModel();
 try{
  const assembled=model.parts.map(p=>p.group.getWorldPosition(new T.Vector3()));
  for(const isolated of [false,true])for(const explode of [.5,1,0]){
   model.update({active:'ground',isolated,explode});
   for(const [i,p] of model.parts.entries()){
    const offset=new T.Vector3(...sections.find(s=>s.id===p.section).offset).multiplyScalar(explode);
    const expected=assembled[i].clone().add(offset);
    assert.ok(p.group.getWorldPosition(new T.Vector3()).distanceTo(expected)<1e-8,`${p.name} moves with its section`);
   }
  }
 }finally{model.dispose();}
});

test('printed step mapping follows pages 13–15, with earlier masonry and later caps kept separate',()=>{
 const model=buildModel();
 try{
  const elements=step=>stepParts(model.parts,step).map(p=>p.element).sort();
  assert.deepEqual(elements(15),['4666322','4566522','300501','300401'].sort());
  assert.deepEqual(elements(16),['6060795','300401','300401'].sort());
  assert.deepEqual(elements(18),['4511896','4511896','4619599','4619599','4593768'].sort());
  assert.equal(stepParts(model.parts,17).length,8);
  assert.equal(model.parts.find(p=>p.element==='4646577').manual.step,9);
  assert.equal(model.parts.find(p=>p.id==='part-57').manual.page,13);
  assert.equal(helpStep(18).page,15);
  assert.throws(()=>helpStep(19),RangeError);assert.throws(()=>helpStep('18'),RangeError);
  assert.throws(()=>assignManualSteps(model.parts.slice(1)),/mapping/);
  assert.throws(()=>assignManualSteps([...model.parts,model.parts[0]]),/Duplicate/);
  assert.equal(spiderRepair('bare-stud').selected,'part-57');
  assert.equal(spiderRepair('plain-brick').selected,'part-56');
  assert.throws(()=>spiderRepair('unknown'),RangeError);assert.throws(()=>spiderRepair('__proto__'),RangeError);
 }finally{model.dispose();}
});

test('step help keeps attachment supports, excludes future parts, and places the spider sideways with a persistent cue',()=>{
 const model=buildModel(),find=id=>model.parts.find(p=>p.id===id);
 try{
  const help={step:18,selected:'part-75',placement:0,mixup:false};
  model.update({help});
  assert.equal(model.parts.filter(p=>p.group.visible).length,75);
  for(const id of ['part-35','part-56','part-57'])assert.equal(find(id).group.visible,true,'Earlier connection remains visible');
  for(const id of ['part-76','part-79','part-103','part-121'])assert.equal(find(id).group.visible,false,'Future construction is hidden');
  assert.equal(find('part-75').group.position.y,find('part-75').home.y);
  assert.equal(find('part-75').group.position.z,find('part-75').home.z+3);
  const ghost=model.root.getObjectByName('placement-preview');assert.equal(ghost.visible,true);
  assert.deepEqual(ghost.position.toArray(),find('part-75').home.toArray());
  model.update({help:{...help,placement:1}});
  assert.deepEqual(find('part-75').group.position.toArray(),find('part-75').home.toArray());
  assert.equal(ghost.visible,false);assert.equal(model.selectionTarget,find('part-75').group);
  model.update({help:{step:15,selected:'part-57',placement:.5}});
  assert.equal(model.parts.filter(p=>p.group.visible).length,59);
  assert.equal(find('part-57').group.position.y,find('part-57').home.y);
  assert.equal(find('part-57').group.position.z,find('part-57').home.z+1);
  assert.equal(find('part-61').group.visible,false,'Step 16 cap is absent while checking step 15');
 }finally{model.dispose();}
});

test('possible mix-up is reversible and selection preserves the supplied material colors',()=>{
 const model=buildModel(),find=id=>model.parts.find(p=>p.id===id);
 try{
  const materials=model.parts.flatMap(p=>p.meshes.flatMap(m=>Array.isArray(m.material)?m.material:[m.material]));
  const colors=materials.map(m=>m.color.getHex()),opacities=materials.map(m=>m.opacity);
  const help={step:15,selected:'part-56',placement:1,mixup:true};model.update({help});
  assert.equal(model.root.getObjectByName('possible-pillar-mixup').visible,true);
  for(const id of ['part-56','part-57','part-58'])assert.equal(find(id).group.visible,false);
  assert.equal(find('part-60').group.visible,true,'The correct right pillar is still available for comparison');
  model.update({help:{...help,mixup:false}});
  for(const id of ['part-56','part-57','part-58'])assert.equal(find(id).group.visible,true);
  model.update({active:'walls',selected:'part-77'});
  assert.deepEqual(materials.map(m=>m.color.getHex()),colors);
  assert.ok(materials.every(m=>m.emissive.getHex()===0),'No gold tint is added to a black or gray piece');
  model.update();assert.deepEqual(materials.map(m=>m.opacity),opacities);
  assert.equal(model.parts.length,133,'The hypothetical replacement never becomes an inventory instance');
  assert.equal(model.root.getObjectByName('possible-pillar-mixup').visible,false);
 }finally{model.dispose();}
});

test('manual regions distinguish instructions sharing a page and reference real pieces',()=>{
 const model=buildModel();
 try{
  assert.equal(validateManualRegions(manualRegions,model.parts),manualRegions);
  assert.deepEqual([...new Set(manualRegions.filter(r=>r.page===13).map(r=>r.step))],[15,16]);
  assert.ok(manualRegions.some(r=>r.page===15&&r.parts.includes('part-75')));
  for(const group of createPieceGuide(model.parts).filter(g=>g.page>=4)){
   const regions=manualRegions.filter(r=>r.page===group.page);
   for(const {name,ids} of group.pieces){
    assert.ok(regions.some(r=>!r.outline&&r.parts.length===ids.length&&ids.every(id=>r.parts.includes(id))),
     `Page ${group.page}, ${group.label}: the printed ${name} links all ${ids.length} copies`);
   }
   if(group.page<13||group.page>15)for(const id of group.ids){
    assert.ok(regions.some(r=>r.outline&&r.parts[0]===id),`Missing placement drawing for ${id} on page ${group.page}`);
   }
  }
  for(const region of [
   {...manualRegions[0],rect:[NaN,0,.1,.1]},
   {...manualRegions[0],rect:[.9,0,.2,.1]},
   {...manualRegions[0],parts:['part-75']},
   {...manualRegions[0],step:18},
  ])assert.throws(()=>validateManualRegions([region],model.parts));
  assert.throws(()=>validateManualRegions([manualRegions[0],manualRegions[0]],model.parts));
  for(const [element,comparison] of Object.entries(pieceComparisons)){
   assert.ok(CATALOG[element]&&CATALOG[comparison.other]);assert.notEqual(element,comparison.other);
   assert.ok(model.parts.some(p=>p.element===comparison.other));
  }
 }finally{model.dispose();}
});

test('before/after retains the camera-independent step state and highlights additions without recoloring bricks',()=>{
 const model=buildModel(),help={...newHelp(18),placement:0};
 try{
  const colors=model.parts.map(p=>p.meshes.map(m=>(Array.isArray(m.material)?m.material:[m.material]).map(m=>m.color.getHex())));
  model.update({help,stepView:'before'});
  assert.equal(model.parts.filter(p=>p.group.visible).length,70);
  assert.equal(model.root.getObjectByName('connection-target').visible,false);
  model.update({help:{...help,placement:1},stepView:'added'});
  assert.equal(model.parts.filter(p=>p.group.visible).length,75);
  for(const p of stepParts(model.parts,18))assert.ok(p.meshes.every(m=>m.children.some(c=>c.isLineSegments&&c.visible)));
  assert.deepEqual(model.parts.map(p=>p.meshes.map(m=>(Array.isArray(m.material)?m.material:[m.material]).map(m=>m.color.getHex()))),colors);
  model.update({help});assert.equal(model.root.getObjectByName('connection-target').visible,true);
  assert.equal(model.root.getObjectByName('insertion-direction').visible,true);
  assert.equal(help.selected,'part-75');assert.equal(help.placement,0);
  model.update();assert.equal(model.root.getObjectByName('connection-target').visible,false);
  assert.ok(model.parts.every(p=>p.meshes.every(m=>m.children.every(c=>!c.isLineSegments||!c.visible))));
 }finally{model.dispose();}
});


test('piece guide counts each physical piece once and links exact first-use steps',()=>{
 const model=buildModel();
 try{
  const guide=createPieceGuide(model.parts),ids=guide.flatMap(g=>g.ids);
  assert.equal(ids.length,133);assert.equal(new Set(ids).size,133);
  for(const [element,total] of Object.entries(INVENTORY)){
   assert.equal(elementUses(guide,element).reduce((n,g)=>n+g.quantity,0),total);
   assert.ok(pieceColor(element));
  }
  assert.equal(guide.find(g=>g.page===4).pieces[0].ids.length,2,'Both starting base plates count');
  assert.equal(guide.filter(g=>g.page===10).length,5,'Tombstone substeps stay distinct');
  assert.equal(guide.filter(g=>g.page===16).length,2,'Door substeps stay distinct');
  assert.equal(guide.some(g=>g.page===17),false,'Installing the door consumes no additional loose pieces');
  const mount=guide.find(g=>g.page===13&&g.order===15);
  assert.equal(neededLater(guide,'300401',mount),2,'Later includes the next step on the same page');
  const first=guide.find(g=>g.page===14);
  assert.equal(first.pieces.find(p=>p.element==='4217436').ids.length,4,'Both window stacks are counted once');
  assert.throws(()=>createPieceGuide([model.parts[0],model.parts[0]]));
  const plans=createPagePlans(model.parts),pageState={plan:plans.get(13),progress:0,selected:'part-61'};
  model.update({pageState});
  assert.equal(pageState.progress,0);assert.equal(model.parts.find(p=>p.id==='part-61').group.visible,false);
  assert.equal(model.root.getObjectByName('placement-preview').visible,true,'Future selection previews its destination without advancing playback');
  assert.equal(model.selectionTarget,model.root.getObjectByName('placement-preview'),'The pointer follows a future piece’s destination preview');
  model.update({pageState:{...pageState,progress:pageState.plan.actions.length}});
  assert.equal(model.selectionTarget,model.parts.find(p=>p.id==='part-61').group,'The pointer follows the assembled piece once it is present');
  model.update();assert.equal(model.selectionTarget,null,'Clearing selection removes the pointer target');
  assert.equal(model.root.getObjectByName('selection-frame'),undefined,'Selection does not add a box to the geometry');
 }finally{model.dispose();}
});


test('tree trunk uses the rear corner studs and leaves the pumpkin on the curved front of the base',()=>{
 const model=buildModel();
 try{
  const part=n=>model.parts.find(p=>p.id===`part-${n}`),base=part(103);
  const origin=new T.Vector3(base.home.x-1.5,PLATE_HEIGHT,base.home.z-1.5);
  model.root.updateMatrixWorld(true);
  // The slope CAD's top stud is at its local origin; page 22 puts these on adjacent rear studs.
  for(const [n,x] of [[104,0],[105,1]]){
   const stud=part(n).meshes[0].localToWorld(new T.Vector3());
   assert.ok(Math.abs(stud.x-(origin.x+x))<1e-8);
   assert.ok(Math.abs(stud.z-origin.z)<1e-8);
  }
  assert.equal(part(106).home.x,origin.x+2);
  assert.equal(part(106).home.z,origin.z+2);
  assert.equal(part(108).home.x,origin.x+.5);
  assert.equal(part(108).home.z,origin.z);
  assert.equal(part(107).home.x,part(106).home.x);
  assert.equal(part(107).home.z,part(106).home.z);
 }finally{model.dispose();}
});
