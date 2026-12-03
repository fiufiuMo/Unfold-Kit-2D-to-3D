import {solvePlanar} from './kinematics.js';
export const FIGURE_START_POSE=Object.freeze([0,-.35,-.7]);
export function solveFigure(target, lengths, freeShoulder = 0) {
  const [x,y,z] = target, {h,a,b} = lengths;
  if (![x,y,z,h].every(Number.isFinite) || y !== 0) throw new RangeError('The 2R target must stay in its plane.');
  const result = solvePlanar(a,b,x,h-z,freeShoulder);
  return {...result, rho:Math.abs(x), onAxis:false, freeShoulder:result.kind==='infinite',
    solutions:result.solutions.map(([s,e],i)=>({key:`front-${i}`, side:1, elbow:i, q:[0,s,e]}))};
}
const numbers={pathTime:[0,1e9],step:[0,3],solid:[0,1],freeYaw:[-Math.PI,Math.PI],freeShoulder:[-Math.PI,Math.PI],theta:[-1e5,1e5],phi:[-Math.PI/2,Math.PI/2],zoom:[.45,3]};
export function validateState(input, planar=false) {
  if (!input || typeof input!=='object') throw new TypeError('Invalid explorer state.');
  const result={};
  if(input.shoulderTurn!==undefined){
    if(!planar||!Number.isFinite(input.shoulderTurn)||input.shoulderTurn<0||input.shoulderTurn>100)throw new RangeError('Invalid shoulder rotation progress.');
    result.shoulderTurn=input.shoulderTurn;
  }
  result.starting=input.starting===undefined?false:input.starting;
  if(typeof result.starting!=='boolean'||(!planar&&result.starting))throw new TypeError('Invalid starting pose.');
  for(const [key,[min,max]] of Object.entries(numbers)) {
    const v=input[key]; if(!Number.isFinite(v)||v<min||v>max || (key==='step'&&!Number.isInteger(v))) throw new RangeError('Invalid '+key);
    result[key]=v;
  }
  if(!Array.isArray(input.target)||input.target.length!==3||!input.target.every(v=>Number.isFinite(v)&&Math.abs(v)<=8)||(planar&&input.target[1]!==0)) throw new RangeError('Invalid target.');
  result.target=[...input.target];
  const cameraPan=input.cameraPan===undefined?[0,0,0]:input.cameraPan;
  if(!Array.isArray(cameraPan)||cameraPan.length!==3||!cameraPan.every(v=>Number.isFinite(v)&&Math.abs(v)<=100))throw new RangeError('Invalid camera pan.');
  result.cameraPan=[...cameraPan];
  if(!Array.isArray(input.pose)||input.pose.length!==3||!input.pose.every(v=>Number.isFinite(v)&&Math.abs(v)<=Math.PI)||(planar&&input.pose[0]!==0))throw new RangeError('Invalid last valid pose.');
  result.pose=[...input.pose];
  result.lengths={};
  for(const [k,min,max] of [['h',.5,2],['a',.8,3.2],['b',.8,3.2]]) {
    const v=input.lengths?.[k]; if(!Number.isFinite(v)||v<min||v>max) throw new RangeError('Invalid link length.');
    result.lengths[k]=v;
  }
  if(!['front-0','front-1',...(!planar?['back-0','back-1']:[])].includes(input.key)) throw new TypeError('Invalid branch.');
  if(!['plane','space','top','transition','free'].includes(input.view)) throw new TypeError('Invalid view.');
  result.key=input.key; result.view=input.view;
  for(const k of ['labels','plane','ghosts','playing']) {if(typeof input[k]!=='boolean') throw new TypeError('Invalid '+k);result[k]=input[k];}
  return result;
}
export function stateFromHash(hash,planar=false) {
  if(!hash.startsWith('#state=')) return null;
  if(hash.length>5000) throw new RangeError('Explorer state is too large.');
  return validateState(JSON.parse(decodeURIComponent(hash.slice(7))),planar);
}
