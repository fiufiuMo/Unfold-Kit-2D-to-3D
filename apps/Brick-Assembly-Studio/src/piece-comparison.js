import * as T from 'three';
import {createViewport,frameCamera} from '@2d3d/unfold-kit';
import {createParts} from './cad.js';

export function createPieceComparison(element,onError){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,100);
 scene.add(new T.HemisphereLight('#ffffff','#a3a3c2',2.5));
 const sun=new T.DirectionalLight('#ffffff',3);sun.position.set(-4,8,6);scene.add(sun);
 let cad=null,groups=[],span=4,dirty=true;
 const viewport=createViewport({element,onError,onResize:()=>dirty=true});
 viewport.renderer.toneMapping=T.ACESFilmicToneMapping;viewport.renderer.toneMappingExposure=1.2;
 function render(){
  if(!dirty||!groups.length)return;dirty=false;
  const {width,height}=viewport.size,half=width/groups.length;
  viewport.renderer.setScissorTest(true);
  for(let i=0;i<groups.length;i++){
   groups.forEach((g,n)=>g.visible=n===i);
   viewport.renderer.setViewport(i*half,0,half,height);viewport.renderer.setScissor(i*half,0,half,height);
   frameCamera(camera,{az:.6,el:.45,zoom:1,target:[0,0,0]},{width:half,height,span:Math.max(span,span*height/half),distance:15});
   viewport.renderer.render(scene,camera);
  }
  viewport.renderer.setScissorTest(false);
 }
 viewport.start(render);
 return {
  show(elements){
   groups.forEach(g=>scene.remove(g));cad?.dispose();cad=createParts();span=2.5;
   groups=elements.map(id=>{const g=new T.Group();cad.create(id).meshes.forEach(m=>g.add(m));const box=new T.Box3().setFromObject(g),size=box.getSize(new T.Vector3());g.position.sub(box.getCenter(new T.Vector3()));span=Math.max(span,Math.max(size.x,size.y,size.z)*1.5);scene.add(g);return g;});dirty=true;
  },
  capture(){dirty=true;render();return viewport.renderer.domElement.toDataURL();},
  dispose(){viewport.dispose();cad?.dispose();groups=[];}
 };
}
