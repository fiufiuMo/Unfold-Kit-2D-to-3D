// Coordinates are pixels in the source, with the origin at its upper left.
import {solvePlanar} from '../../apps/Obsidian-IK-Explorer/src/kinematics.js';

const point = (p, width, height) => Array.isArray(p) && p.length === 2 &&
  p.every(Number.isFinite) && p[0] >= 0 && p[0] <= width && p[1] >= 0 && p[1] <= height;
const positive = n => Number.isFinite(n) && n > 0 && n <= 100000;
const palette = ['#547f74', '#d49b4e', '#768ca4', '#b56e58'];

export function readStudy(input) {
  if (!input || !Array.isArray(input.size) || input.size.length !== 2 || !input.size.every(n => positive(n) && Number.isInteger(n))) {
    throw Error('size must be the picture width and height in pixels.');
  }
  const [w, h] = input.size;
  for (const key of ['title', 'question', 'assumptions', 'credit']) {
    if (input[key] !== undefined && (typeof input[key] !== 'string' || !input[key].trim())) throw Error(key + ' must be text.');
  }
  if (Boolean(input.joints) === Boolean(input.parts)) throw Error('Supply either joints or parts.');
  if (input.joints) {
    const joints = input.joints;
    if (!Array.isArray(joints) || joints.length !== 3 || !joints.every(p => point(p, w, h))) throw Error('joints needs three [x,y] landmarks inside the picture.');
    const [shoulder, elbow, tip] = joints;
    const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (distance(shoulder, elbow) < 1 || distance(elbow, tip) < 1) throw Error('Each link must span at least one pixel.');
    const parts = [
      {id: 'upper', name: 'First link', description: 'Rotates about the fixed shoulder.', line: [shoulder, elbow], color: palette[0]},
      {id: 'lower', name: 'Second link', description: 'Rotates at the elbow to meet the target.', line: [elbow, tip], color: palette[1]},
    ];
    return {...input, parts};
  }
  if (!Array.isArray(input.parts) || !input.parts.length) throw Error('parts must contain at least one part in placement order.');
  const ids = new Set();
  const parts = [];
  for (const [i, part] of input.parts.entries()) {
    if (!part || typeof part.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(part.id) || ids.has(part.id)) throw Error('Give each part a unique lowercase ID.');
    ids.add(part.id);
    const {rect, id, depth = .05 * w, color = palette[i % palette.length], name = id.replaceAll('-', ' '), note = name} = part;
    if (!Array.isArray(rect) || rect.length !== 4 || !point(rect.slice(0, 2), w, h) ||
        !rect.slice(2).every(positive) || rect[0] + rect[2] > w || rect[1] + rect[3] > h) throw Error(id + '.rect must fit inside size as [left,top,width,height].');
    let base = part.base;
    if (base === undefined) {
      const [left, top, width, height] = rect;
      base = 0;
      for (const placed of parts) {
        const [x, y, w, h] = placed.rect;
        if (left < x + w && x < left + width && top < y + h && y < top + height) {
          base = Math.max(base, placed.base + placed.depth);
        }
      }
    }
    if (!positive(depth) || !Number.isFinite(base) || base < 0 || base > 100000) throw Error(id + ' needs positive depth and nonnegative base.');
    if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) throw Error(id + '.color needs #rrggbb.');
    if (typeof name !== 'string' || !name.trim() || typeof note !== 'string' || !note.trim()) throw Error(id + ' needs readable name and note text.');
    parts.push({id, name, description: note, color, rect, base, depth});
  }
  return {...input, parts};
}

// A radial target path lets the reader compare both bends all the way to full reach.
export function armPose(joints, progress, alternate) {
  const [[x, y], [ex, ey], [tx, ty]] = joints;
  const a = Math.hypot(ex - x, ey - y), b = Math.hypot(tx - ex, ty - ey);
  const start = Math.hypot(tx - x, ty - y);
  const end = Math.abs(start - a - b) < 1e-8 ? Math.abs(a - b) : a + b;
  const reach = progress === 1 ? end : start + (end - start) * progress;
  const angle = start > 0 ? Math.atan2(ty - y, tx - x) : Math.atan2(ey - y, ex - x);
  const u = reach * Math.cos(angle), v = reach * Math.sin(angle);
  const result = solvePlanar(a, b, u, v, Math.atan2(ey - y, ex - x));
  // Use the bend visible in the source as the default branch.
  const cross = (ex - x) * (ty - ey) - (ey - y) * (tx - ex);
  const branch = (cross < 0) !== alternate ? 1 : 0;
  const [shoulder, elbow] = result.solutions[branch] ?? result.solutions[0];
  const atLimit = Math.abs(reach - a - b) < 1e-8 || Math.abs(reach - Math.abs(a-b)) < 1e-8;
  const kind = result.kind === 'regular' && atLimit ? 'boundary' : result.kind;
  return {points: [[x, y], [x + a * Math.cos(shoulder), y + a * Math.sin(shoulder)], [x + u, y + v]], reach,
    kind, elbow};
}

export function placement(index, count, progress) {
  return Math.min(1, Math.max(0, progress * count - index));
}
