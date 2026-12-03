export const TAU = 2 * Math.PI;
export const EPS = 1e-9;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const degrees = a => a * 180 / Math.PI;

export function solvePlanar(a, b, u, v, freeShoulder = 0) {
  if (![a,b,u,v,freeShoulder].every(Number.isFinite) || a <= 0 || b <= 0) throw new RangeError('Finite coordinates and positive link lengths are required.');
  const d = Math.hypot(u, v), c = (d*d - a*a - b*b) / (2*a*b);
  if (d > a+b+EPS || d < Math.abs(a-b)-EPS) return {kind:'unreachable', solutions:[], c, d};
  if (d < EPS && Math.abs(a-b) < EPS) return {kind:'infinite', solutions:[[wrap(freeShoulder), Math.PI]], c:-1, d};
  const e = Math.acos(clamp(c,-1,1));
  const elbows = Math.abs(Math.sin(e)) < EPS ? [e] : [e,-e];
  const solutions = elbows.map(q => [wrap(Math.atan2(v,u)-Math.atan2(b*Math.sin(q),a+b*Math.cos(q))),q]);
  return {kind:solutions.length === 1 ? 'boundary' : 'regular', solutions, c, d};
}

export function forward([yaw, shoulder, elbow], {h,a,b}) {
  const r = a*Math.cos(shoulder)+b*Math.cos(shoulder+elbow);
  return [r*Math.cos(yaw),r*Math.sin(yaw),h-a*Math.sin(shoulder)-b*Math.sin(shoulder+elbow)];
}

export function solveSpatial(target, lengths, freeYaw = 0, freeShoulder = 0) {
  const [x,y,z] = target, {h,a,b} = lengths;
  if (![x,y,z,h,freeYaw,freeShoulder].every(Number.isFinite)) throw new RangeError('Finite coordinates are required.');
  const rho = Math.hypot(x,y), onAxis = rho < EPS, heading = onAxis ? freeYaw : Math.atan2(y,x);
  const front = solvePlanar(a,b,rho,h-z,freeShoulder);
  const solutions = [];
  for (const side of onAxis ? [1] : [1,-1]) {
    const plane = side === 1 ? front : solvePlanar(a,b,-rho,h-z,freeShoulder);
    plane.solutions.forEach(([s,e],i) => solutions.push({key:`${side===1?'front':'back'}-${i}`, side, elbow:i, q:[wrap(heading+(side===1?0:Math.PI)),s,e]}));
  }
  const kind = !solutions.length ? 'unreachable' : onAxis || front.kind === 'infinite' ? 'infinite' : front.kind;
  return {kind, solutions, rho, d:front.d, c:front.c, onAxis, freeShoulder:front.kind==='infinite'};
}
