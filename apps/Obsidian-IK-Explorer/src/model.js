import * as T from 'three';
import {draftTools,group,PI} from './drafting.js';
// The original viewer's drafting primitives keep both studies visually related.
export function buildModel({h,a,b}) {
  const root=new T.Group(), d=draftTools(), {box,cyl}=d;
  box(root,1,2,0,0,.1,1.12,1.02,.2);
  for(const x of [-.43,.43])for(const y of [-.38,.38]) {
    cyl(root,1,4,x,y,.22,.065,.06,'z',6);
    cyl(root,1,5,x,y,.255,.025,.012,'z',12);
  }
  cyl(root,1,3,0,0,.28,.46,.18,'z',48);
  cyl(root,1,0,0,0,.4,.4,.08,'z',48);
  const yaw=group(root);cyl(yaw,1,1,0,0,.51,.32,.18,'z',40);
  box(yaw,1,1,0,0,(h+.55)/2,.38,.42,h-.55);
  for(const y of [-.28,.28])box(yaw,1,2,0,y,h-.13,.42,.1,.5);
  const shoulder=group(yaw,0,0,h), elbow=group(shoulder,a,0,0);
  function joint(g,p,r) {
    cyl(g,p,3,0,0,0,r,.58,'y',40);
    for(const y of [-.315,.315]){
      cyl(g,p,0,0,y,0,r*.86,.07,'y',40);
      cyl(g,p,4,0,y*1.15,0,r*.4,.04,'y',24);
      for(let i=0;i<6;i++){const t=i*PI/3;cyl(g,p,3,r*.64*Math.cos(t),y*1.14,r*.64*Math.sin(t),.025,.025,'y',6);}
    }
  }
  function link(g,p,len,w) {
    box(g,p,0,len/2,0,0,len-.12,.3,w);
    for(const y of [-.17,.17]){
      box(g,p,2,len/2,y,0,len-.32,.045,w*.72);
      box(g,p,5,len/2,y*1.17,0,len-.7,.018,.065);
      for(const x of [.32,len-.32])cyl(g,p,4,x,y*1.2,0,.04,.03,'y',6);
    }
    box(g,p,3,len/2,0,w*.5,len-.6,.18,.035);
  }
  joint(shoulder,2,.3);link(shoulder,2,a,.36);
  joint(elbow,3,.24);link(elbow,3,b,.28);
  const tip=group(elbow,b,0,0);cyl(tip,4,3,0,0,0,.16,.32,'y',32);
  cyl(tip,4,0,.12,0,0,.13,.2,'x',24);
  for(const y of [-.14,.14]){box(tip,4,3,.27,y,0,.24,.07,.12);box(tip,4,4,.39,y*.65,0,.05,.15,.12);}
  d.finish();
  return {root,d,shoulder,elbow,yaw,tip,update(q,solid){
    yaw.rotation.z=q[0];shoulder.rotation.y=q[1];elbow.rotation.y=q[2];
    root.traverse(o=>{if(o.isMesh){o.material.color.copy(o.material.userData.base).lerp(new T.Color('#eef2f3'),1-solid);o.material.metalness=.82*solid;o.material.roughness=.85-.53*solid;}if(o.isLineSegments)o.material.opacity=.75-.5*solid;});
  },dispose(){root.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});}};
}
