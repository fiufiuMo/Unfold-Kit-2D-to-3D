import * as T from 'three';
import {sections,smooth,clamp,assignManualSteps,placementDirections} from './lesson.js';
import {CATALOG} from './catalog.js';
import {createParts,cadBounds} from './cad.js';
import {samplePage} from './page-assembly.js';

// One stud is 20 LDraw units; a plate is 8, and a brick is 24.
export const PLATE_HEIGHT=.4;
const P=PLATE_HEIGHT,PI=Math.PI;
const HOUSE={ox:-1.5,oz:-3.5},TREE={ox:-10.5,oz:-3};
const at=(g,x,z,w,d,level)=>[g.ox+x+(w-1)/2,level*P,g.oz+z+(d-1)/2];

export function buildModel(){
 const root=new T.Group(),parts=[],groups=new Map(),cad=createParts();let door;
 for(const section of sections){const g=new T.Group();g.name=section.id;root.add(g);groups.set(section.id,g);}
 function piece(element,section,stage,name,position,rotation=[0,0,0],offset=[0,0,0]){
  const group=new T.Group(),shape=cad.create(element);
  const part={id:`part-${parts.length+1}`,element,section,stage,name,...shape,group,home:new T.Vector3(...position),order:parts.length};
  group.position.copy(part.home);group.rotation.set(...rotation);group.userData.part=part;group.name=name;
  for(const mesh of part.meshes){mesh.position.set(...offset);mesh.userData.part=part;group.add(mesh);}
  groups.get(section).add(group);parts.push(part);return part;
 }
 function gridPart(e,s,stage,name,g,x,z,w,d,level,rotation){
  const [design]=CATALOG[e],{min,max}=cadBounds[design];
  // Rails, side studs and clips project beyond the normal stud footprint.
  const center=design==='32028'||design==='87087'||design==='11476'?[0,0]:[(min[0]+max[0])/2,(min[2]+max[2])/2];
  const y=design==='11476'?P:-min[1];
  const angle=rotation??(max[0]-min[0]>max[2]-min[2]+.01&&w<d?PI/2:0);
  return piece(e,s,stage,name,at(g,x,z,w,d,level),[0,angle,0],[-center[0],y,-center[1]]);
 }
 function corner(e,s,stage,name,g,x,z,level,missing){return gridPart(e,s,stage,name,g,x,z,2,2,level,missing[0]===0?PI/2:0);}
 function slope(e,s,stage,name,g,x,z,w,d,level,facing){
  return gridPart(e,s,stage,name,g,x,z,w,d,level,{'+z':0,'-z':PI,'+x':PI/2,'-x':-PI/2}[facing]);
 }
 function pumpkin(s,stage,g,x,z,level){
  gridPart('4511896',s,stage,'Orange minifigure head (pumpkin)',g,x,z,1,1,level);
  gridPart('4619599',s,stage,'Bright green four-petal flower plate',g,x,z,1,1,level+3);
 }
  // ---- Base & porch ----
  gridPart('4505051','ground',0,'Earth green 4 × 8 plate',HOUSE,0,0,4,8,1);
  gridPart('4505051','ground',0,'Earth green 4 × 8 plate',HOUSE,4,0,4,8,1);
  for(const x of [0,7])gridPart('4210998','ground',0,'Underside 1 × 8 frame plate',HOUSE,x,0,1,8,0);
  for(const z of [0,7])gridPart('4211056','ground',0,'Underside 1 × 6 frame plate',HOUSE,1,z,6,1,0);
  for(const x of [0,7])gridPart('371026','ground',1,'Black 1 × 4 plate',HOUSE,x,0,1,4,2);
  for(const z of [0,3])gridPart('4211056','ground',1,'Dark gray 1 × 6 plate',HOUSE,1,z,6,1,2);
  gridPart('4211395','ground',1,'Light gray 2 × 4 plate (lower step)',HOUSE,2,4,4,2,2);
  for(const [x,z] of [[3,6],[4,7]])gridPart('4650260','ground',1,'Light gray round stepping tile',HOUSE,x,z,1,1,2);
  for(const [x,z] of [[0,0],[4,0],[0,3],[4,3]])gridPart('371026','ground',1,'Black 1 × 4 plate',HOUSE,x,z,4,1,3);
  for(const x of [0,7])gridPart('4655695','ground',1,'Purple 1 × 2 plate',HOUSE,x,1,1,2,3);
  gridPart('4211445','ground',1,'Light gray 1 × 4 plate (upper step)',HOUSE,2,4,4,1,3);
  gridPart('4211151','ground',1,'Reddish brown 1 × 2 tile',HOUSE,2,5,2,1,3);
  gridPart('6092572','ground',1,'Dark gray 1 × 2 jumper plate',HOUSE,4,5,2,1,3);
  gridPart('4210997','ground',1,'Dark gray 2 × 8 plate (floor)',HOUSE,0,0,8,2,4);
  gridPart('4211211','ground',1,'Reddish brown 2 × 8 plate (porch floor)',HOUSE,0,2,8,2,4);
  gridPart('4211052','ground',1,'Dark gray 1 × 2 tile',HOUSE,2,4,2,1,4);
  gridPart('4211151','ground',1,'Reddish brown 1 × 2 tile',HOUSE,4,4,2,1,4);
  gridPart('4211053','ground',2,'Dark gray 1 × 4 threshold tile',HOUSE,2,3,4,1,5);
  for(const [x,z] of [[0,2],[0,3],[1,3],[7,2],[7,3],[6,3]])gridPart('4529242','ground',2,'Reddish brown 1 × 1 cone',HOUSE,x,z,1,1,5);
  corner('4211353','ground',2,'Light gray 2 × 2 corner plate',HOUSE,0,2,8,[1,0]);
  corner('4211353','ground',2,'Light gray 2 × 2 corner plate',HOUSE,6,2,8,[0,0]);

 // Garden and tombstone (pages 9–11).
 for(const [x,angle] of [[1,-PI/2],[6,PI/2]])piece('6055509','garden',3,'Olive curled grass stem',at(HOUSE,x,4,1,1,2),[0,angle,0]);
 gridPart('4211094','garden',3,'Dark gray 2 × 2 tombstone plate',HOUSE,0,5,2,2,2);
 gridPart('4655695','garden',3,'Purple 1 × 2 plate',HOUSE,0,5,1,2,3);
 gridPart('6092572','garden',3,'Dark gray 1 × 2 jumper plate',HOUSE,1,5,1,2,3);
 gridPart('4211088','garden',3,'Dark gray 1 × 2 brick',HOUSE,0,5,1,2,4);
 gridPart('4624184','garden',3,'Bright light orange four-petal flower plate',HOUSE,1,5.5,1,1,4);
 gridPart('6028812','garden',3,'Light gray 1 × 2 plate with horizontal clip',HOUSE,0,5,1,2,7);
 gridPart('4226221','garden',3,'Dark gray 2 × 1 double slope 45°',HOUSE,0,5,1,2,8,PI);
 piece('4600294','garden',3,'White short bone',[HOUSE.ox+1,8*P-.1,HOUSE.oz+5.5],[PI/2,0,0]);

 // Pillars and stained-glass stacks (pages 8, 11–15).
 for(const x of [0,7])gridPart('4646577','walls',4,'Dark tan 1 × 2 masonry brick',HOUSE,x,0,1,2,5);
 for(const x of [1,6])gridPart('300501','walls',4,'White 1 × 1 brick',HOUSE,x,1,1,1,5);
 corner('235701','walls',4,'White 2 × 2 corner brick',HOUSE,0,0,8,[1,0]);
 corner('235701','walls',4,'White 2 × 2 corner brick',HOUSE,6,0,8,[0,0]);
 for(const x of [0,6]){
  gridPart('4543086','walls',4,'Dark gray 1 × 2 plate with rail',HOUSE,x,1,2,1,11);
  gridPart('4655695','walls',4,'Purple 1 × 2 plate',HOUSE,x,0,2,1,11);
 }
 gridPart('4666322','walls',4,'Dark orange 1 × 1 brick with side stud',HOUSE,0,1,1,1,12);
 piece('4566522','walls',4,'Purple round plate (spider mount)',[HOUSE.ox,13.5*P,HOUSE.oz+1+.5+P], [PI/2,0,0]);
 gridPart('300501','walls',4,'White 1 × 1 brick',HOUSE,0,0,1,1,12);
 piece('6060795','walls',4,'Bright pink round plate with swirled top',at(HOUSE,1,0,1,1,12));
 gridPart('300401','walls',4,'White 1 × 2 brick',HOUSE,7,0,1,2,12);
 for(const x of [0,7])gridPart('300401','walls',4,'White 1 × 2 brick',HOUSE,x,0,1,2,15);
 for(const x of [1,6]){
  gridPart('4266417','walls',5,'Trans dark blue 1 × 1 plate',HOUSE,x,1,1,1,12);
  gridPart('4217436','walls',5,'Trans green 1 × 1 plate',HOUSE,x,1,1,1,13);
  gridPart('6066120','walls',5,'Trans purple 1 × 1 brick',HOUSE,x,1,1,1,14);
  gridPart('4217436','walls',5,'Trans green 1 × 1 plate',HOUSE,x,1,1,1,17);
 }
 pumpkin('garden',6,HOUSE,6,3,9);pumpkin('garden',6,HOUSE,6,6,2);
 piece('4593768','garden',6,'Red spider with clip',[HOUSE.ox,13.5*P,HOUSE.oz+1+.5+P+.2],[PI/2,PI,0]);

 // Turn the frame's hinge sockets toward the porch (+Z); the door origin is the hinge axis.
 gridPart('4535833','walls',7,'Dark gray 1 × 4 × 6 door frame',HOUSE,2,2,4,1,5,PI);
 const doorPart=piece('4521208','walls',7,'Black four-pane door',[HOUSE.ox+3.5-1.6,23*P,HOUSE.oz+2+.25]);
 door=doorPart.group;doorPart.hinged=true;
 const knob=piece('4566522','walls',7,'Purple round plate (door knob)',[2.9,-3.4,.15+P],[PI/2,0,0]);
 door.add(knob.group);

 // Roof (pages 18–21).
 for(const x of [0,6]){
  gridPart('4225142','roof',8,'Purple 2 × 3 plate',HOUSE,x,0,2,3,18);
  slope('303926','roof',8,'Black 2 × 2 slope 45°',HOUSE,x,1,2,2,19,'+z');
  gridPart('300426','roof',8,'Black 1 × 2 brick',HOUSE,x,0,2,1,19);
 }
 gridPart('4210997','roof',8,'Dark gray 2 × 8 roof plate',HOUSE,0,0,8,2,22);
 slope('303926','roof',9,'Black 2 × 2 slope 45°',HOUSE,0,0,2,2,23,'-x');
 slope('303926','roof',9,'Black 2 × 2 slope 45°',HOUSE,6,0,2,2,23,'+x');
 for(const x of [2,4])gridPart('300426','roof',9,'Black 1 × 2 brick',HOUSE,x,0,2,1,23);
 slope('329726','roof',9,'Black 3 × 4 slope 33°',HOUSE,2,1,4,3,23,'+z');
 for(const z of [0,1])gridPart('4655695','roof',10,'Purple 1 × 2 plate',HOUSE,3,z,2,1,26);
 for(const [x,facing] of [[2,'-x'],[5,'+x']])slope('4548180','roof',10,'Black 1 × 2 slope 30°',HOUSE,x,0,1,2,26,facing);
 for(const x of [1,6])gridPart('6092585','roof',10,'Black 1 × 2 jumper plate',HOUSE,x,0,1,2,26);
 for(const [x,facing] of [[3,'-x'],[4,'+x']])slope('4548180','roof',10,'Black 1 × 2 slope 30°',HOUSE,x,0,1,2,27,facing);
 for(const x of [1,6]){
  gridPart('4529236','roof',10,'Black 1 × 1 cone (chimney)',HOUSE,x,.5,1,1,27);
  gridPart('614126','roof',10,'Black round plate (chimney cap)',HOUSE,x,.5,1,1,30);
 }

 // Page 22 roots the trunk at the square rear corner, leaving space around the pumpkin.
 const trunk={ox:TREE.ox-1,oz:TREE.oz-1};
 gridPart('4629681','tree',11,'Earth green 4 × 4 round corner plate',TREE,0,0,4,4,0);
 slope('4515373','tree',11,'Black 2 × 1 × 2 slope 65°',trunk,1,1,1,2,1,'+z');
 slope('4515373','tree',11,'Black 2 × 1 × 2 slope 65°',trunk,2,1,2,1,1,'+x');
 pumpkin('tree',11,TREE,2,2,1);
 gridPart('300426','tree',11,'Black 1 × 2 trunk brick',trunk,1,1,2,1,7);
 piece('4581280','tree',11,'Black 1 × 3 × 2 ogee arch',at(trunk,1,1,1,1,16),[0,PI,0]);
 piece('4581280','tree',11,'Black 1 × 3 × 2 ogee arch',at(trunk,2,1,1,1,16),[0,-PI/2,0]);
 gridPart('4655695','tree',11,'Purple 1 × 2 plate',trunk,1,1,2,1,13);
 gridPart('300426','tree',11,'Black 1 × 2 upper trunk brick',trunk,1,1,2,1,14);
 for(const [x,z,angle] of [[1,2,0],[3,1,PI/2]]){
  gridPart('4566522','tree',11,'Purple round plate (leaf mount)',trunk,x,z,1,1,16);
  // The leaf and purple plate sit side by side on the two high arch studs (page 24).
  piece('6006425','tree',11,'Olive 4 × 3 leaves',at(trunk,x+(angle?1:0),z+(angle?0:1),1,1,17),[0,angle,0]);
 }
 gridPart('362326','tree',11,'Black 1 × 3 crown plate',trunk,1,1,1,3,17);
 gridPart('362326','tree',11,'Black 1 × 3 crown plate',trunk,2,1,3,1,17);
 piece('6006425','tree',11,'Olive 4 × 3 crown leaves',at(trunk,1,1,1,1,19),[0,PI/4,0]);
 piece('4106513','tree',11,'Black bat',at(trunk,1,1,1,1,19),[0,PI/4,0]);

 // Characters use the same CAD scale as the bricks; decorations are mesh colours.
 const wx=-4.4,wz=4.5,witchStart=parts.length;
 piece('6031019','figures',12,'Dark azure short minifigure legs',[wx,1.2,wz]);
 const torso=piece('6023594','figures',12,'White corset torso with blue ribbon and lacing',[wx,2.8,wz]);
 piece('4584727','figures',12,'Yellow head with freckles and open smile',[wx,4,wz]);
 piece('4492341','figures',12,'Black witch hat',[wx,4,wz]);
 const grips=new Map(),hands=new Map(),armTilt=Math.atan2(.17,.985),handTilt=14.5*PI/180;let clip;
 const around=(pivot,axis,angle)=>new T.Matrix4().makeTranslation(...pivot.toArray()).multiply(new T.Matrix4().makeRotationAxis(axis,angle)).multiply(new T.Matrix4().makeTranslation(...pivot.clone().negate().toArray()));
 // Keep each arm and hand connected while raising the forearms to hold the accessories.
 // Raise the broom arm past 45° to compensate for the clip tilt; the bucket arm rises 30°.
 for(const mesh of torso.meshes){
  if(!['3818.dat','3819.dat','3820.dat'].includes(mesh.name))continue;
  const side=Math.sign(mesh.userData.origin[0]),shoulder=new T.Vector3(side*.7776,-.45,0),axis=new T.Vector3(.985,side*.17,0).normalize();
  const pose=around(shoulder,axis,side===1?-PI/4-handTilt:-PI/6);
  if(mesh.name==='3820.dat'&&side===-1){
   const wrist=new T.Vector3(...mesh.userData.origin).applyMatrix4(pose);
   // The CAD wrist bends 45°; its clip axis is tilted 14.5° from perpendicular to the wrist peg.
   const forearm=new T.Vector3(side*Math.sin(armTilt),-Math.cos(armTilt),1).normalize().transformDirection(pose);
   clip=forearm.clone().cross(axis).multiplyScalar(Math.cos(handTilt)).addScaledVector(forearm,Math.sin(handTilt));
   const vertical=forearm.y*clip.dot(forearm),across=forearm.clone().cross(clip);
   const twist=Math.atan2(across.y,clip.y-vertical)-Math.acos(-vertical/Math.hypot(clip.y-vertical,across.y));
   pose.premultiply(around(wrist,forearm,twist));
   clip.applyAxisAngle(forearm,twist);
  }
  mesh.applyMatrix4(pose);
  if(mesh.userData.grip){
   grips.set(side,new T.Vector3(...mesh.userData.grip).applyMatrix4(pose).add(torso.home));
   hands.set(side,{mesh,pose:pose.clone(),wrist:new T.Vector3(...mesh.userData.origin).applyMatrix4(pose),axis:new T.Vector3(side*Math.sin(armTilt),-Math.cos(armTilt),1).normalize().transformDirection(pose)});
  }
 }
 // The bucket stands on the ground in front of the hand. Its handle swings back on the hinges until the bar sits in the clip.
 // LDraw's handle grip is 17.5 LDU above its hinge; the bucket hinge is 20.685 LDU above its base.
 const bucketGrip=grips.get(-1),hingeHeight=1.03425,handleReach=.875;
 const swing=Math.acos(clamp((bucketGrip.y-hingeHeight)/handleReach)),bucketYaw=Math.atan2(-clip.z,clip.x);
 const handleRotation=[-swing,bucketYaw,0,'YXZ'],handleQuaternion=new T.Quaternion().setFromEuler(new T.Euler(...handleRotation));
 const handlePosition=bucketGrip.clone().sub(new T.Vector3(0,handleReach,0).applyQuaternion(handleQuaternion));
 const bucketPosition=handlePosition.clone().sub(new T.Vector3(0,hingeHeight,0));
 piece('6003001','figures',12,'Red bucket',bucketPosition.toArray(),[0,bucketYaw,0]);
 piece('4654247','figures',12,'Pearl gold bucket handle',handlePosition.toArray(),handleRotation);
 const broomAxis=new T.Vector3(-Math.sin(armTilt),Math.cos(armTilt),0),broomGrip=grips.get(1);
 const broomBase=broomGrip.clone().addScaledVector(broomAxis,-(broomGrip.y-.05)/broomAxis.y);
 piece('4597642','figures',12,'Reddish brown broom',broomBase.toArray(),[PI,0,-armTilt]);
 const witchOrigin=new T.Vector3(wx,0,wz),witchTurn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI/6);
 const handTargets=new Map([['part-126',-1],['part-127',1]].map(([id,side])=>[id,grips.get(side).clone().sub(witchOrigin).applyQuaternion(witchTurn).add(witchOrigin)]));
 for(const part of parts.slice(witchStart)){
  part.home.sub(witchOrigin).applyQuaternion(witchTurn).add(witchOrigin);
  part.group.quaternion.premultiply(witchTurn);
 }
 const sx=HOUSE.ox+3.5,sz=HOUSE.oz+.85,sy=5*P,neck=sy+3.64;
 piece('4508143','figures',12,'White skeleton torso with shoulder rods',[sx,neck,sz]);
 for(const s of [-1,1])piece('6038450','figures',12,'White skeleton leg',[sx+s*.5,sy+1.4,sz]);
 for(const s of [-1,1])piece('6037870','figures',12,'White bent skeleton arm with vertical clip',[sx+s*1.05,neck-.4,sz],[0,0,s*.18]);
 piece('4651445','figures',12,'White head with standard skull pattern',[sx,neck+1.2,sz]);

 assignManualSteps(parts);
 let selectionTarget=null;
 const mixup=new T.Group(),wrongBrick=cad.create('300401'),rightBrick=parts.find(p=>p.id==='part-60');
 mixup.name='possible-pillar-mixup';mixup.position.set(-1.5,4.8,-3);mixup.quaternion.copy(rightBrick.group.quaternion);
 wrongBrick.meshes.forEach((mesh,i)=>{mesh.position.copy(rightBrick.meshes[i].position);mixup.add(mesh);});root.add(mixup);
 let ghost=null,ghostId=null;
 const outlines=new Map(),edgeGeometries=new Map(),edgeMaterial=new T.LineBasicMaterial({color:'#592b8c',depthTest:false,transparent:true,opacity:.8});
 const contact=parts.find(p=>p.id==='part-57').home.clone().add(new T.Vector3(0,0,.2));
 const connectionRing=new T.Mesh(new T.TorusGeometry(.26,.025,8,40),new T.MeshBasicMaterial({color:'#592b8c',depthTest:false}));
 connectionRing.name='connection-target';connectionRing.position.copy(contact);connectionRing.renderOrder=6;root.add(connectionRing);
 const insertionArrow=new T.ArrowHelper(new T.Vector3(0,0,-1),contact.clone().add(new T.Vector3(0,0,2)),1.8,'#592b8c',.3,.18);insertionArrow.name='insertion-direction';root.add(insertionArrow);
 function clearGhost(){if(ghost){root.remove(ghost);ghost.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});ghost=null;}ghostId=null;}
 function update({active=null,selected=null,isolated=false,explode=0,progress=null,ordered=parts,doorOpen=0,help=null,stepView='after',pageState=null}={}){
  const pagePoses=pageState?samplePage(pageState.plan,pageState.progress):null;
  const checkingHand=help?.step===0&&help.phase==='checking',handSide=help?.selected==='part-126'?-1:1,turn=checkingHand?1-(help.handTurn??1):0;
  for(const [side,hand] of hands){
   hand.pose.decompose(hand.mesh.position,hand.mesh.quaternion,hand.mesh.scale);
   if(side===handSide&&turn>0)hand.mesh.applyMatrix4(around(hand.wrist,hand.axis,turn*PI/2));
  }
  const order=new Map(ordered.map((p,i)=>[p.id,i]));
  for(const section of sections){const group=groups.get(section.id);group.position.fromArray(section.offset).multiplyScalar(help||pageState?0:explode);group.visible=!!help||!!pageState||!isolated||section.id===active;}
  const focused=pageState?pageState.selected:help?.selected||selected||(progress!==null&&progress>0&&progress<ordered.length?ordered[Math.ceil(progress)-1]?.id:null);
  mixup.visible=!!help?.mixup;
  for(const p of parts){
   const i=order.get(p.id),t=pageState||progress===null||i===undefined?1:clamp(progress-i);
   p.group.visible=help?help.step===0?p.manual?.assembly==='characters':p.manual?.assembly==='house'&&p.manual.step<=help.step:t>0;
   if(help&&stepView==='before'&&p.manual?.step===help.step)p.group.visible=false;
   const added=!!help&&help.step!==0&&stepView==='added'&&p.manual?.step===help.step;
   if(added&&!outlines.has(p.id))outlines.set(p.id,p.meshes.map(mesh=>{
    if(!edgeGeometries.has(mesh.geometry))edgeGeometries.set(mesh.geometry,new T.EdgesGeometry(mesh.geometry,35));
    const lines=new T.LineSegments(edgeGeometries.get(mesh.geometry),edgeMaterial);lines.renderOrder=5;lines.raycast=()=>{};mesh.add(lines);return lines;
   }));
   outlines.get(p.id)?.forEach(lines=>lines.visible=added);
   if(mixup.visible&&['part-56','part-57','part-58'].includes(p.id))p.group.visible=false;
   const amount=help?(help.step!==0&&p.id===help.selected?help.placement:1):t,direction=placementDirections[p.id]||[0,3.5,0];
   p.group.position.copy(p.home).addScaledVector(new T.Vector3(...direction),1-smooth(amount));
   // Pull the accessory clear before comparing a turned wrist; an incorrect grip must not look attached.
   if(turn>0&&(handSide===1?p.id==='part-127':['part-125','part-126'].includes(p.id)))p.group.position.addScaledVector(new T.Vector3(handSide*.9,0,.6).applyQuaternion(witchTurn),Math.min(1,turn*5));
   if(pagePoses){
    p.group.visible=pagePoses.has(p.id);
    const offset=pagePoses.get(p.id);
    if(offset)p.group.position.add(new T.Vector3(...offset));
    // The knob inherits the door's motion; subtract it so a grouped placement moves both once.
    const parentOffset=pagePoses.get(p.group.parent.userData.part?.id);
    if(parentOffset)p.group.position.sub(new T.Vector3(...parentOffset));
   }
  }
  door.rotation.y=pageState?-(pageState.progress>=pageState.plan.actions.length?pageState.plan.doorOpen:0)*PI*.58:help?0:-doorOpen*PI*.58;
  const part=parts.find(p=>p.id===focused),pageGhost=!!pageState&&!!part&&!pagePoses.has(part.id),showGhost=pageGhost||help&&stepView!=='before'&&help.step!==0&&part&&help.placement<1&&!help.mixup;
  connectionRing.visible=insertionArrow.visible=!pageGhost&&!!showGhost&&['part-57','part-75'].includes(part.id);
  if(showGhost&&(ghostId!==part.id||(!pageGhost&&ghost?.userData.pageGhost))){
   clearGhost();ghost=new T.Group();ghost.name='placement-preview';ghost.position.copy(part.home);ghost.quaternion.copy(part.group.quaternion);
   for(const mesh of part.meshes){
    const mats=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>{const copy=m.clone();copy.opacity=.22;copy.transparent=true;copy.depthWrite=false;return copy;});
    const copy=new T.Mesh(mesh.geometry,Array.isArray(mesh.material)?mats:mats[0]);copy.position.copy(mesh.position);copy.quaternion.copy(mesh.quaternion);copy.scale.copy(mesh.scale);ghost.add(copy);
   }
   root.add(ghost);ghostId=part.id;
  }
  if(ghost){ghost.visible=!!showGhost;ghost.userData.pageGhost=pageGhost;}
  root.updateMatrixWorld(true);
  if(pageGhost&&ghost){
   part.group.matrixWorld.decompose(ghost.position,ghost.quaternion,ghost.scale);
   if(pageState.plan.layout[part.id])ghost.position.add(new T.Vector3(...pageState.plan.layout[part.id]));
   ghost.updateMatrixWorld(true);
  }
  const marked=help?.step===0?(checkingHand?hands.get(handSide).mesh:null):mixup.visible?mixup:showGhost?ghost:part?.group||groups.get(active);
  selectionTarget=marked?.visible&&marked.parent.visible?marked:null;
 }
 update();
 return {root,parts,groups,handTargets,get selectionTarget(){return selectionTarget;},update,dispose(){clearGhost();edgeGeometries.forEach(g=>g.dispose());edgeMaterial.dispose();connectionRing.geometry.dispose();connectionRing.material.dispose();insertionArrow.dispose();cad.dispose();}};
}
