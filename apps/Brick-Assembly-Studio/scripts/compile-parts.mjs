// Run only when updating CAD assets: node scripts/compile-parts.mjs /path/to/ldraw
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {LDrawLoader} from 'three/addons/loaders/LDrawLoader.js';
import {LDrawConditionalLineMaterial} from 'three/addons/materials/LDrawConditionalLineMaterial.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {CATALOG} from '../src/catalog.js';
import {INVENTORY} from '../src/inventory.js';

assert.ok(process.argv[2],'Supply an extracted official LDraw library');
assert.deepEqual(Object.keys(CATALOG).sort(),Object.keys(INVENTORY).sort());
const library=resolve(process.argv[2]),sources=new Map(),assets={},bounds={};
async function collect(name,files){
 name=name.replaceAll('\\','/').toLowerCase();if(files.has(name))return;
 let source=sources.get(name);
 if(!source){
  for(const dir of ['parts','p'])try{source=await readFile(resolve(library,dir,name),'utf8');break;}catch(e){if(e.code!=='ENOENT')throw e;}
  assert.ok(source,`Missing CAD dependency ${name}`);sources.set(name,source);
 }
 files.set(name,source);
 for(const line of source.split(/\r?\n/))if(/^1\s/.test(line))await collect(line.trim().split(/\s+/).slice(14).join(' '),files);
}
const config=await readFile(resolve(library,'LDConfig.ldr'),'utf8');
for(const design of new Set(Object.values(CATALOG).map(([id])=>id))){
 const files=new Map();await collect(`${design}.dat`,files);
 const loader=new LDrawLoader().setConditionalLineMaterial(LDrawConditionalLineMaterial);
 loader.setFileMap(Object.fromEntries([...files.keys()].map(name=>[name,name])));
 const mpd=`0 FILE model.ldr\n${config}\n0 !LDRAW_ORG Model\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 ${design}.dat\n`+[...files].map(([name,text])=>`0 FILE ${name}\n${text}`).join('\n');
 const model=await new Promise((ok,fail)=>loader.parse(mpd,ok,fail));model.updateMatrixWorld(true);
 const meshes=[];const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
 model.traverse(m=>{
  if(!m.isMesh)return;
  const g=mergeVertices(m.geometry.clone().applyMatrix4(m.matrixWorld).rotateX(Math.PI).scale(.05,.05,.05),.00001);
  const p=Array.from(g.attributes.position.array,v=>Math.round(v*100000)/100000);
  const n=Array.from(g.attributes.normal.array,v=>Math.round(v*10000)/10000);
  assert.ok(p.length>0&&p.every(Number.isFinite)&&n.every(Number.isFinite));
  for(let i=0;i<p.length;i++){const axis=i%3;min[axis]=Math.min(min[axis],p[i]);max[axis]=Math.max(max[axis],p[i]);}
  const articulation={};
  if(design==='76382p3o'){
   const point=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(m.matrixWorld).multiply(new Vector3(.05,-.05,-.05)).toArray();
   articulation.component=m.parent.userData.fileName;
   articulation.origin=point(0,0,0);
   if(articulation.component==='3820.dat')articulation.grip=point(0,-.8229,-9.8948);
  }
  meshes.push({...articulation,position:p,normal:n,index:Array.from(g.index.array),groups:g.groups,colors:(Array.isArray(m.material)?m.material:[m.material]).map(mat=>mat.userData.code==='16'?null:mat.color.getHexString())});
 });
 assert.ok(meshes.length,`No mesh for ${design}`);assets[design]=meshes;bounds[design]={min,max};
 if(design==='76382p3o'){
  assert.equal(meshes.filter(m=>m.component==='3818.dat'||m.component==='3819.dat').length,2);
  assert.equal(meshes.filter(m=>m.grip?.length===3&&m.grip.every(Number.isFinite)).length,2);
 }
}
const colors={};for(const code of new Set(Object.values(CATALOG).map(([,c])=>c))){
 const line=config.split(/\r?\n/).find(l=>new RegExp(`CODE\\s+${code}\\s`).test(l));assert.ok(line,`Missing colour ${code}`);
 colors[code]={hex:line.match(/VALUE\s+(#[\dA-Fa-f]+)/)[1],alpha:line.match(/ALPHA\s+(\d+)/)?.[1]/255||1,metalness:/PEARLESCENT|METAL/.test(line)?.3:0};
}
await mkdir('src/cad',{recursive:true});
await writeFile('src/cad/parts.json',JSON.stringify({assets,bounds,colors}));
const attribution=['LDraw.org Parts Library — https://library.ldraw.org/','Downloaded from https://library.ldraw.org/library/updates/complete.zip','Meshes converted to indexed Three.js geometry, scaled to 1 unit per stud and rotated to Y-up.','Source author, licence and history credits follow for every included part and primitive.',''];
for(const [name,source] of [...sources].sort(([a],[b])=>a.localeCompare(b)))attribution.push(name,...source.split(/\r?\n/).filter(l=>/^0 (Author:|!LICENSE|!HISTORY)/.test(l)),'');
await writeFile('LDRAW-CREDITS.txt',attribution.join('\n'));
for(const file of ['CAlicense.txt','CAlicense4.txt'])await writeFile(`src/cad/${file}`,await readFile(resolve(library,file)));
console.log(`Compiled ${Object.keys(assets).length} designs for ${Object.keys(CATALOG).length} elements from ${sources.size} source files.`);
console.log(JSON.stringify(bounds,null,2));
