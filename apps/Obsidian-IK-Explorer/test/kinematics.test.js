import test from 'node:test';
import assert from 'node:assert/strict';
import {solvePlanar,solveSpatial,forward} from '../src/kinematics.js';
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
const lengths = {h:1.2,a:2.4,b:1.8};
test('all four branches reach the same spatial target, across quadrants',()=>{
  for(const x of [-3,-1,1,3]) for(const y of [-1,0,1]) for(const z of [-.3,1.2,2.8]) {
    const target=[x,y,z], result=solveSpatial(target,lengths);
    if(result.kind==='unreachable')continue;
    assert.equal(result.solutions.length,4);
    for(const {q} of result.solutions) forward(q,lengths).forEach((v,i)=>close(v,target[i]));
  }
});
test('planar inverse handles a longer second link at the inner boundary',()=>{
  for(const [a,b] of [[2,1],[1,2]]) for(const [u,v] of [[1,0],[-1,0],[0,1]]) {
    const {solutions,kind}=solvePlanar(a,b,u,v);assert.equal(kind,'boundary');
    const [s,e]=solutions[0];close(a*Math.cos(s)+b*Math.cos(s+e),u);close(a*Math.sin(s)+b*Math.sin(s+e),v);
  }
});
test('inner and outer unreachable regions are rejected without clamping targets',()=>{
  assert.equal(solveSpatial([5,0,1.2],lengths).kind,'unreachable');
  assert.equal(solveSpatial([.2,0,1.2],lengths).solutions.length,0);
  assert.equal(solveSpatial([4.2,0,1.2],lengths).solutions.length,2);
  assert.equal(solveSpatial([.6,0,1.2],lengths).solutions.length,2);
});
test('axis singularity keeps arbitrary yaw and marks a continuum',()=>{
  for(const yaw of [-2,0,.7,3]){
    const target=[0,0,3], result=solveSpatial(target,lengths,yaw);
    assert.equal(result.kind,'infinite');assert.equal(result.solutions.length,2);
    result.solutions.forEach(({q})=>{close(q[0],yaw);forward(q,lengths).forEach((v,i)=>close(v,target[i]));});
  }
});
test('equal links folded at shoulder allow arbitrary shoulder and yaw',()=>{
  const ls={h:1.2,a:2,b:2}, target=[0,0,1.2];
  for(const yaw of [0,1])for(const shoulder of [-2,0,2]) {
    const r=solveSpatial(target,ls,yaw,shoulder);assert.equal(r.kind,'infinite');assert.ok(r.freeShoulder);
    forward(r.solutions[0].q,ls).forEach((v,i)=>close(v,target[i]));
  }
});
test('forward-generated poses round trip through the inverse',()=>{
  for(let i=0;i<200;i++){
    const q=[i*.37,i*.71-2,i*.13-1];const p=forward(q,lengths);
    const r=solveSpatial(p,lengths);assert.notEqual(r.kind,'unreachable');
    r.solutions.forEach(({q})=>forward(q,lengths).forEach((v,j)=>close(v,p[j])));
  }
});
test('invalid geometry is rejected at the solver boundary',()=>{
  assert.throws(()=>solvePlanar(0,1,0,0),RangeError);
  assert.throws(()=>solveSpatial([NaN,0,0],lengths),RangeError);
});
