import {interpolateView} from '@2d3d/unfold-kit/transition';
export const smooth = t => t*t*(3-2*t);
export function transition(from,to,progress) {
  const view = v=>({az:v.theta,el:v.phi,dimension:v.solid,zoom:1,target:[0,0,0]});
  const next=interpolateView(view(from),view(to),progress);
  return {theta:next.az,phi:next.el,solid:next.dimension};
}
export function dimensionalView(yaw,progress) {
  return transition({theta:yaw-Math.PI/2,phi:0,solid:0},{theta:-.95,phi:.38,solid:1},progress);
}
