import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const PI=Math.PI;
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
// Batch rigid pieces that move together. Keep only crease and silhouette ink.
export function draftTools(){
  const batches=new Map(), surfaces=new Map(), strokes=new Map(), hitMeshes=[];
  const tones=['#dbe0e2','#353d42','#68757d','#161d21','#05090b','#c50035'];
  function surface(part,tone){
    const key=part+'-'+tone;
    if(surfaces.has(key)) return surfaces.get(key);
    const mat=new T.MeshStandardMaterial({color:tones[tone],metalness:tone===5?.4:.82,roughness:tone===4?.28:.32,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    mat.userData.base=mat.color.clone();mat.userData.part=part;surfaces.set(key,mat);return mat;
  }
  function stroke(id){
    if(!strokes.has(id))strokes.set(id,new T.LineBasicMaterial({color:0x10191f,transparent:true,opacity:.92}));
    return strokes.get(id);
  }
  function put(parent,part,tone,geom,x,y,z,rx=0,ry=0,rz=0,ink=true){
    let geometry=geom.index?geom.toNonIndexed():geom;
    geometry.deleteAttribute('uv');geometry.clearGroups();
    geometry.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1)));
    if(!batches.has(parent))batches.set(parent,new Map());
    let sets=batches.get(parent),key=part+'-'+tone;
    if(!sets.has(key))sets.set(key,{part,tone,fill:[],lines:[]});
    const b=sets.get(key);b.fill.push(geometry);
    if(ink)b.lines.push(new T.EdgesGeometry(geometry,24));
  }
  function box(g,p,t,x,y,z,l,h,w,rx=0,ry=0,rz=0){
    put(g,p,t,new T.BoxGeometry(l,h,w),x,y,z,rx,ry,rz);
  }
  function cyl(g,p,t,x,y,z,r,h,axis='y',n=32,r2=r,tilt=0){
    put(g,p,t,new T.CylinderGeometry(r,r2,h,n),x,y,z,axis==='z'?PI/2:0,0,axis==='x'?-PI/2+tilt:tilt);
  }
  // Cross-sections form a closed shell. Flat normals keep the facets legible in elevation.
  function shell(g,p,t,sections){
    const pos=[],tri=(a,b,c)=>pos.push(...a,...b,...c),n=sections[0].length;
    for(let k=1;k<sections.length;k++){
      const a=sections[k-1],b=sections[k];
      for(let i=0;i<n;i++){const j=(i+1)%n;tri(a[i],b[i],a[j]);tri(b[i],b[j],a[j]);}
    }
    for(let i=1;i<n-1;i++){tri(sections[0][0],sections[0][i],sections[0][i+1]);tri(sections.at(-1)[0],sections.at(-1)[i+1],sections.at(-1)[i]);}
    const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.computeVertexNormals();put(g,p,t,shape,0,0,0);
  }
  function finish(){
    for(const [parent,sets] of batches){
      for(const {part,tone,fill,lines} of sets.values()){
        const mesh=new T.Mesh(mergeGeometries(fill),surface(part,tone));mesh.userData.part=part;parent.add(mesh);hitMeshes.push(mesh);
        if(lines.length)parent.add(new T.LineSegments(mergeGeometries(lines),stroke(part)));
        for(const g of [...fill,...lines])g.dispose();
      }
    }
    batches.clear();
  }
  function highlight(id){
    for(const mat of surfaces.values()){mat.color.copy(mat.userData.base);if(mat.userData.part===id)mat.color.lerp(new T.Color('#c77c65'),.48);}
    for(const [part,mat] of strokes)mat.color.set(part===id?0xce0036:0x10191f);
  }
  return {box,cyl,shell,finish,surface,stroke,hitMeshes,highlight};
}
