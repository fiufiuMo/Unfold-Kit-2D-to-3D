import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSource,linkedFigure,authoringPrompt} from '../extension/source.js';
import {FIGURE_START_POSE,solveFigure,validateState,stateFromHash} from '../src/session.js';
import {forward} from '../src/kinematics.js';
const source={pageUrl:'https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#Analytical_IK_in_3D',imageUrl:'https://motion.cs.illinois.edu/RoboticSystems/figures/modeling/ik_2R.png',heading:'General discussion',caption:'Figure 1: two solutions',imageData:'data:image/png;base64,aGVsbG8='};
test('match the selected figure independently of a stale section fragment; preserve source context',()=>{
 const s=validateSource(source,{requireImage:true});
 assert.equal(linkedFigure(s),'2r');assert.equal(s.heading,'General discussion');assert.equal(s.pageUrl,source.pageUrl);assert.equal(s.imageData,source.imageData);
 assert.equal(linkedFigure({...s,imageUrl:s.imageUrl.replace('ik_2R','ik_2Rb')}),'2r-construction');
 assert.equal(linkedFigure({...s,imageUrl:s.imageUrl.replace('ik_2R','jacobian')}),null);
 assert.equal(linkedFigure({...s,pageUrl:'https://example.org/RoboticSystems/InverseKinematics.html'}),null);
 assert.throws(()=>validateSource({...source,pageUrl:'javascript:alert(1)'}));
 assert.throws(()=>validateSource({...source,imageData:'data:image/svg+xml,<script>oops</script>'}));
 assert.throws(()=>validateSource({...source,imageData:''},{requireImage:true}));
 assert.match(authoringPrompt('Compare the elbows'),/Compare the elbows/);
});
test('2R branches reach one target in one fixed plane, including boundaries and folded singularity',()=>{
 const lengths={h:1.2,a:2.4,b:1.8};
 for(const target of [[2.9,0,2.2],[-2,0,1.5],[0,0,3]]){
  const r=solveFigure(target,lengths);assert.equal(r.kind,'regular');assert.equal(r.solutions.length,2);
  for(const s of r.solutions){assert.equal(s.q[0],0);assert.ok(Math.hypot(...forward(s.q,lengths).map((v,i)=>v-target[i]))<1e-8);}
 }
 assert.equal(solveFigure([4.2,0,1.2],lengths).solutions.length,1);
 assert.equal(solveFigure([4.3,0,1.2],lengths).kind,'unreachable');
 assert.equal(solveFigure([0,0,1.2],{...lengths,a:2,b:2}).kind,'infinite');
 assert.throws(()=>solveFigure([2,1,1],lengths));
});
export const state={starting:false,pose:[0,-.3,1],pathTime:2.5,target:[2.9,0,2.2],lengths:{h:1.2,a:2.4,b:1.8},key:'front-1',step:1,view:'free',solid:.4,labels:true,plane:true,ghosts:true,playing:false,freeYaw:0,freeShoulder:0,theta:-1,phi:.4,zoom:1.2,cameraPan:[.5,-.3,.2]};
test('popout serialization preserves domain and camera state; rejects malformed values',()=>{
 assert.deepEqual(stateFromHash('#state='+encodeURIComponent(JSON.stringify(state)),true),state);
 assert.throws(()=>validateState({...state,target:[0,NaN,0]},true));
 assert.throws(()=>validateState({...state,target:[0,1,0]},true));
 assert.throws(()=>validateState({...state,zoom:0},true));
 for(const [phi,zoom] of [[-Math.PI/2+.001,.45],[Math.PI/2-.001,3]]){
  const view={...state,phi,zoom,plane:false};
  assert.deepEqual(stateFromHash('#state='+encodeURIComponent(JSON.stringify(view)),true),view);
 }
 for(const cameraPan of [null,[0,0],[0,NaN,0],[0,Infinity,0],[0,101,0],['1',0,0]])assert.throws(()=>validateState({...state,cameraPan},true));
 const {cameraPan,...legacy}=state;
 assert.deepEqual(validateState(legacy,true).cameraPan,[0,0,0]);
 const saved=validateState(state,true);saved.cameraPan[0]=99;assert.equal(state.cameraPan[0],.5);
 assert.throws(()=>validateState({...state,pose:[1,0,0]},true));
 assert.deepEqual(stateFromHash('#state='+encodeURIComponent(JSON.stringify({...state,target:[8,0,1.2]})),true).pose,state.pose);
 assert.throws(()=>validateState({...state,key:'back-0'},true));
 assert.throws(()=>stateFromHash('#state=%7Bbroken',true));
});
test('the initial pose stays distinct from the two solutions and survives sharing; legacy views stay solved',()=>{
 const start={...state,starting:true,pose:FIGURE_START_POSE.slice()};
 assert.deepEqual(stateFromHash('#state='+encodeURIComponent(JSON.stringify(start)),true),start);
 assert.ok(Math.hypot(...forward(start.pose,state.lengths).map((v,i)=>v-state.target[i]))>1);
 assert.equal(solveFigure(state.target,state.lengths).solutions.length,2);
 const {starting,...legacy}=state;
 assert.deepEqual(validateState(legacy,true),state);
 assert.throws(()=>validateState({...state,starting:'yes'},true));
 assert.throws(()=>validateState({...state,starting:null},true));
 assert.throws(()=>validateState(start,false));
});
