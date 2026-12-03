// Normalized rectangles on the original 6123835.pdf, not inferred from the CAD model.
export const MANUAL_SHA256='997d66f93c8b110395051cfc14c1801d1373349276573fcc3730ff9089b281c4';
export const manualRegions=[
 [3,0,'Broom hand',[.275,.815,.04,.065],[127]],
 [3,0,'Bucket hand',[.327,.807,.045,.065],[126]],
 [13,15,'House step 15',[.045,.2,.07,.08],[]],
 [13,15,'White 1 × 2 brick',[.075,.06,.05,.065],[60]],
 [13,15,'White 1 × 1 brick',[.155,.065,.035,.065],[58]],
 [13,15,'Purple round plate',[.212,.086,.035,.055],[57]],
 [13,15,'Brick with a side stud',[.265,.065,.04,.065],[56]],
 [13,15,'Attach the purple plate',[.18,.21,.125,.14],[57]],
 [13,15,'Left pillar attachment',[.217,.475,.044,.065],[57]],
 [13,16,'House step 16',[.535,.2,.07,.08],[]],
 [13,16,'Pink decoration',[.598,.08,.04,.06],[59]],
 [13,16,'Two white caps',[.7,.06,.05,.065],[61,62]],
 [13,16,'Left pillar cap',[.718,.41,.06,.075],[61]],
 [13,16,'Right pillar cap',[.849,.53,.06,.08],[62]],
 [14,17,'House step 17',[.04,.2,.08,.08],[]],
 [14,17,'Green plates',[.055,.08,.035,.05],[64,66,68,70]],
 [14,17,'Blue plates',[.14,.08,.035,.05],[63,67]],
 [14,17,'Purple bricks',[.239,.065,.035,.065],[65,69]],
 [14,17,'Left window stack',[.46,.45,.05,.1],[63,64,65,66]],
 [14,17,'Right window stack',[.567,.52,.05,.1],[67,68,69,70]],
 [15,18,'House step 18',[.04,.2,.08,.08],[]],
 [15,18,'Green stalks',[.08,.08,.04,.05],[72,74]],
 [15,18,'Orange pumpkins',[.16,.06,.035,.07],[71,73]],
 [15,18,'Red spider',[.239,.06,.055,.07],[75]],
 [15,18,'Spider attachment',[.418,.47,.06,.09],[75]],
 [15,18,'Raised pumpkin',[.547,.66,.045,.07],[71,72]],
 [15,18,'Pumpkin on the base',[.494,.79,.045,.07],[73,74]],
].map(([page,step,label,rect,ids],index)=>({id:`region-${index}`,page,step,label,rect,parts:ids.map(n=>`part-${n}`)}));

export function validateManualRegions(regions,parts){
 const seen=new Set();
 for(const r of regions){
  if(!r||typeof r.id!=='string'||!r.id||seen.has(r.id)||typeof r.label!=='string'||!r.label.trim()||!Number.isInteger(r.page)||r.page<1||r.page>28||!Number.isInteger(r.step)||!Array.isArray(r.parts)||!Array.isArray(r.rect)||r.rect.length!==4||!r.rect.every(Number.isFinite))throw new Error('Invalid manual region');
  seen.add(r.id);const [x,y,w,h]=r.rect;
  if(x<0||y<0||w<=0||h<=0||x+w>1||y+h>1||!parts.some(p=>p.manual?.page===r.page&&p.manual.step===r.step)||r.parts.some(id=>!parts.some(p=>p.id===id&&p.manual?.step===r.step&&p.manual.page===r.page)))throw new Error('Invalid manual region mapping');
 }
 return regions;
}

// Only useful comparisons for the supported instructions; these are not interchangeable parts.
export const pieceComparisons={
 '4666322':{other:'300501',feature:'1 × 1 footprint; one top stud and one side stud.',difference:'The white 1 × 1 has no side stud. It cannot hold the spider mount.'},
 '300501':{other:'300401',feature:'1 × 1 footprint; one top stud.',difference:'The 1 × 2 spans two studs. On the left pillar, leave room for the side-stud brick.'},
 '300401':{other:'300501',feature:'1 × 2 footprint; two top studs.',difference:'The 1 × 1 covers only one stud. Check whether the booklet calls for a full cap or a single brick.'},
 '4566522':{other:'614126',feature:'Round 1 × 1 plate; purple; one stud.',difference:'The black round plate has the same shape. Use the purple element for this attachment.'},
 '4266417':{other:'4217436',feature:'Transparent dark blue 1 × 1 plate; one stud.',difference:'The green plate has the same shape. The blue plate starts each window stack.'},
 '4217436':{other:'4266417',feature:'Transparent green 1 × 1 plate; one stud.',difference:'The blue plate has the same shape. Green goes above the blue plate and on top of the purple brick.'},
 '6066120':{other:'300501',feature:'Transparent purple 1 × 1 brick; one stud; three plates tall.',difference:'The white brick has the same footprint and height. Use the transparent purple brick in the window.'},
 '4619599':{other:'4624184',feature:'Bright green flower plate; four petals and one center stud.',difference:'The gold-colored flower belongs on the tombstone. The green element is the pumpkin stalk.'},
};
