import * as T from 'three';
import data from './cad/parts.json' with {type:'json'};
import {CATALOG} from './catalog.js';

export const cadBounds=data.bounds;
export function createParts(){
 const geometries=new Map(),materials=new Set();
 function create(element){
  const [design,code]=CATALOG[element],color=data.colors[code];
  if(!geometries.has(design))geometries.set(design,data.assets[design].map(asset=>{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(asset.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(asset.normal,3));g.setIndex(asset.index);
   for(const group of asset.groups)g.addGroup(group.start,group.count,group.materialIndex);
   return g;
  }));
  const meshes=data.assets[design].map((asset,i)=>{
   const mats=asset.colors.map(hex=>{
    const m=new T.MeshStandardMaterial({color:hex?`#${hex}`:color.hex,roughness:.3,metalness:hex?0:color.metalness,transparent:!hex&&color.alpha<1,opacity:hex?1:color.alpha});materials.add(m);return m;
   });
   const mesh=new T.Mesh(geometries.get(design)[i],mats.length===1?mats[0]:mats);mesh.name=asset.component||design;
   if(asset.origin)mesh.userData.origin=asset.origin;
   if(asset.grip)mesh.userData.grip=asset.grip;
   mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
  });
  return {design,color:color.hex,meshes};
 }
 return {create,dispose(){geometries.forEach(gs=>gs.forEach(g=>g.dispose()));materials.forEach(m=>m.dispose());}};
}
