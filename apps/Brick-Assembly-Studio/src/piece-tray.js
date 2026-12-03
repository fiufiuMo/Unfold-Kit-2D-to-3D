import {createPieceGuide,elementUses,neededLater,pieceColor} from './piece-guide.js';
import {pieceComparisons} from './manual-map.js';
import {createPieceComparison} from './piece-comparison.js';
import {INVENTORY} from './inventory.js';

export function createPieceTray({parts,select,visit}){
 const $=id=>document.getElementById(id),guide=createPieceGuide(parts),thumbnails=new Map();
 let preview=null,thumbnailView=null,thumbnailHost=null,failed=false;
 const text=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;};
 function thumbnail(element){
  if(thumbnails.has(element))return thumbnails.get(element);
  if(failed)return null;
  try{
   if(!thumbnailView){thumbnailHost=document.createElement('div');thumbnailHost.className='piece-thumbnail-renderer';document.body.append(thumbnailHost);thumbnailView=createPieceComparison(thumbnailHost,()=>{failed=true;});}
   thumbnailView.show([element]);const url=thumbnailView.capture();thumbnails.set(element,url);return url;
  }catch{failed=true;return null;}
 }
 function open(element,group){
  const comparison=pieceComparisons[element],elements=comparison?[element,comparison.other]:[element];
  $('piece-dialog-title').textContent=comparison?'Compare similar pieces':'Identify this piece';
  $('piece-preview-labels').replaceChildren(...elements.map((id,i)=>{
   const node=text('div',`${i===0?'Selected: ':'Similar: '}${parts.find(p=>p.element===id).name}`);
   node.append(text('small',`${pieceColor(id)} · Element ${id}`));return node;
  }));
  $('piece-difference').textContent=comparison?`${comparison.feature} ${comparison.difference}`:'Match the shape and color name with the piece in your hand.';
  $('piece-use-summary').textContent=`${INVENTORY[element]} in the set.${group?` ${neededLater(guide,element,group)} needed after ${group.label} (page ${group.page}), according to the instructions.`:''}`;
  $('piece-uses').replaceChildren();
  for(const use of elementUses(guide,element)){
   const button=text('button',`Page ${use.page} · ${use.label} · ${use.quantity}×`);button.className='quiet';
   button.onclick=()=>{$('piece-dialog').close();visit(use,use.pieces.find(p=>p.element===element).ids[0]);};$('piece-uses').append(button);
  }
  $('piece-dialog').showModal();
  try{preview??=createPieceComparison($('piece-preview'),()=>{$('piece-preview').textContent='3D preview unavailable. Use the piece descriptions below.';});preview.show(elements);}
  catch{$('piece-preview').textContent='3D preview unavailable. Use the piece descriptions below.';}
 }
 $('close-piece-dialog').onclick=()=>$('piece-dialog').close();
 $('piece-dialog').addEventListener('close',()=>{preview?.dispose();preview=null;});
 return {
  render(plan){
   $('step-pieces').replaceChildren();
   const groups=guide.filter(g=>g.page===plan.page);
   $('piece-tray').hidden=!groups.length;
   for(const group of groups){
    const section=document.createElement('section');section.className='step-piece-group';section.dataset.guideGroup=group.key;
    section.append(text('h3',group.label));const cards=document.createElement('div');cards.className='piece-cards';section.append(cards);
    for(const entry of group.pieces){
     const card=document.createElement('div');card.className='piece-card';card.dataset.element=entry.element;
     const button=document.createElement('button');button.className='piece-select';button.dataset.pieceIds=entry.ids.join(' ');button.setAttribute('aria-pressed','false');
     const url=thumbnail(entry.element);if(url){const img=document.createElement('img');img.src=url;img.alt='';img.width=96;img.height=80;button.append(img);}
     button.title=`${entry.name} · ${entry.color} · Element ${entry.element}`;
     button.append(text('strong',`${entry.ids.length}× ${({4511896:'Pumpkin',4619599:'Stem',300426:'Brick'}[entry.element]||entry.name.replace(new RegExp(`^${entry.color} `,'i'),''))}`),text('small',entry.element==='300426'?`${entry.color} · 1 × 2`:entry.color));
     button.onclick=()=>select(entry.ids[0]);card.append(button);
     cards.append(card);
    }
    $('step-pieces').append(section);
   }
   return groups;
  },
  sync(selected,group){
   $('piece-tray').hidden=!group;$('tray-empty').hidden=!group||group.ids.length>0;
   document.querySelectorAll('[data-piece-ids]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pieceIds.split(' ').includes(selected)));
   for(const section of $('step-pieces').children)section.hidden=!!group&&section.dataset.guideGroup!==group.key;
   $('tray-title').textContent=group?`Pieces for ${group.label.replace(/^.*? step /,'step ').replace(/^Witch & accessories$/,'the witch')}`:'Pieces for this step';
   const count=group?.ids.length||0;$('tray-count').textContent=`${count} ${count===1?'piece':count?'pieces':'new pieces'}`;
   const part=parts.find(p=>p.id===selected);
   $('piece-details').textContent=pieceComparisons[part?.element]?'Compare':'Where used';
  },
  open(element,plan,progress){
   const action=plan.actions[Math.min(Math.floor(progress),plan.actions.length-1)];
   const group=guide.find(g=>g.page===plan.page&&action?.ids.some(id=>g.ids.includes(id)))||guide.filter(g=>g.page===plan.page).at(-1);
   open(element,group);
  },
  dispose(){preview?.dispose();thumbnailView?.dispose();thumbnailHost?.remove();}
 };
}
