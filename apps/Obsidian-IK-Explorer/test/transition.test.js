import test from 'node:test';
import assert from 'node:assert/strict';
import {transition,dimensionalView} from '../src/transition.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('drawing and assembly endpoints keep camera and material in sync',()=>{
  const p=dimensionalView(.4,0),s=dimensionalView(.4,1);
  near(p.theta,.4-Math.PI/2);near(p.phi,0);near(p.solid,0);
  near(s.theta,-.95);near(s.phi,.38);near(s.solid,1);
});
test('a reversing transition starts at the current rendered state with no jump',()=>{
  const p=dimensionalView(.4,0),s=dimensionalView(.4,1),mid=transition(p,s,.37);
  assert.deepEqual(transition(mid,p,0),mid);near(transition(mid,p,1).solid,0);
  near(transition(p,s,.5).solid,.5);
});
test('camera transitions choose the shortest route across angle wrap',()=>{
  const mid=transition({theta:3.1,phi:0,solid:0},{theta:-3.1,phi:1,solid:1},.5);
  near(mid.theta,Math.PI);near(mid.phi,.5);
});
