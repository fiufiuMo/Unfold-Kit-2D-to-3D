const keys = ['az', 'el', 'zoom', 'dimension'];
const copy = view => Object.fromEntries([
  ...keys.filter(key => key in view).map(key => [key, view[key]]),
  ['target', view.target.slice()],
]);
const wrap = angle => ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

/** Interpolate a Y-up camera pose; domain state never enters this module. */
export function interpolateView(from, to, progress) {
  const p = Math.max(0, Math.min(1, progress)), t = p * p * (3 - 2 * p);
  const view = copy(from);
  for (const key of keys) {
    if (!(key in from) || !(key in to)) continue;
    const delta = key === 'az' ? wrap(to[key] - from[key]) : to[key] - from[key];
    view[key] = from[key] + delta * t;
  }
  view.target = from.target.map((value, i) => value + (to.target[i] - value) * t);
  return view;
}

/** Mutates only view fields. Call update before rendering; cancel before direct manipulation. */
export function createViewTransition(view, {duration = 700, reducedMotion = () => false} = {}) {
  if (!Number.isFinite(duration) || duration < 0) throw new RangeError('duration must be nonnegative');
  let animation = null;
  return {
    get active() { return animation !== null; },
    move(to, now = performance.now()) {
      const target = copy({...view, ...to});
      if (reducedMotion() || duration === 0) {
        Object.assign(view, target);
        animation = null;
      } else animation = {from: copy(view), to: target, start: now};
    },
    update(now) {
      if (!animation) return false;
      const progress = reducedMotion() ? 1 : (now - animation.start) / duration;
      Object.assign(view, interpolateView(animation.from, animation.to, progress));
      if (progress >= 1) animation = null;
      return true;
    },
    cancel() { animation = null; },
  };
}
