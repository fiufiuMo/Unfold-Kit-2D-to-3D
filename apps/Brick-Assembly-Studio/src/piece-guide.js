import {CATALOG} from './catalog.js';

const colors={0:'Black',4:'Red',10:'Bright green',14:'Yellow',15:'White',25:'Orange',28:'Dark tan',29:'Pink',33:'Transparent dark blue',34:'Transparent green',52:'Transparent purple',70:'Reddish brown',71:'Light gray',72:'Dark gray',85:'Purple',191:'Gold-colored',288:'Earth green',297:'Pearl gold',321:'Dark azure',330:'Olive green',484:'Dark orange'};
export const pieceColor=element=>colors[CATALOG[element][1]];

// Each physical instance appears once, at its first instruction, never again when an assembly moves.
export function createPieceGuide(parts){
 const groups=new Map(),seen=new Set();
 for(const part of parts){
  const m=part.manual,n=Number(part.id.slice(5));
  if(seen.has(part.id)||!m||!Number.isInteger(m.page)||!Number.isInteger(m.step)||!CATALOG[part.element])throw new Error('Invalid piece guide mapping');
  seen.add(part.id);
  let label=`${m.assembly==='house'?'House':'Tree'} step ${m.step}`,order=m.step;
  if(m.assembly==='characters'){order=n<128?0:n===131||n===132?2:1;label=order?`Skeleton step ${order}`:'Witch & accessories';}
  if(m.page===10){order=n===38?1:n<=40?2:n<=42?3:n===43?4:5;label=`Tombstone step ${order}`;}
  if(m.page===16){order=n===78?2:1;label=`Door step ${order}`;}
  const key=`${m.page}:${order}`;
  if(!groups.has(key))groups.set(key,{key,page:m.page,order,label,ids:[],pieces:[]});
  const group=groups.get(key);group.ids.push(part.id);
  let entry=group.pieces.find(p=>p.element===part.element);
  if(!entry){entry={element:part.element,name:part.name,color:pieceColor(part.element),ids:[]};group.pieces.push(entry);}
  entry.ids.push(part.id);
 }
 return [...groups.values()].sort((a,b)=>a.page-b.page||a.order-b.order);
}
export function elementUses(guide,element){return guide.filter(g=>g.pieces.some(p=>p.element===element)).map(g=>({...g,quantity:g.pieces.find(p=>p.element===element).ids.length}));}
export function neededLater(guide,element,group){return elementUses(guide,element).filter(g=>g.page>group.page||g.page===group.page&&g.order>group.order).reduce((sum,g)=>sum+g.quantity,0);}
