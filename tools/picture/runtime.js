import * as T from 'three';
import {armPose, placement, readStudy} from './trace.js';

const input = readStudy(JSON.parse(document.getElementById('picture-recipe').textContent));
const {joints, size: [width, height]} = input;
// Browser decoding also accounts for the displayed orientation of phone photos.
const sourceImage = new Image();
const sourceWarning = document.getElementById('picture-warning');
function warnSource(message) {
  sourceWarning.textContent = message;
  sourceWarning.hidden = false;
  for (const hit of document.querySelectorAll('#drawing [data-part]')) hit.style.display = 'none';
}
sourceImage.onload = () => {
  if (sourceImage.naturalWidth !== width || sourceImage.naturalHeight !== height) {
    warnSource('The image is ' + sourceImage.naturalWidth + ' × ' + sourceImage.naturalHeight + ' pixels. Correct size and landmark coordinates in the recipe, then rebuild.');
  }
};
sourceImage.onerror = () => warnSource('The source image could not be decoded. Re-export the picture and rebuild.');
sourceImage.src = document.querySelector('#drawing image').getAttribute('href');
export const parts = input.parts;
const alternate = document.getElementById('alternate-bend');
if (alternate) {
  alternate.onchange = () => document.getElementById('explode').dispatchEvent(new Event('input'));
  document.getElementById('reset').addEventListener('click', () => { alternate.checked = false; });
}
const replay = document.getElementById('replay-part');
if (replay) {
  const slider = document.getElementById('explode');
  slider.step = String(1 / parts.length);
  let frame;
  function stop() { cancelAnimationFrame(frame); }
  function seek(percent) {
    slider.value = percent;
    slider.dispatchEvent(new Event('input'));
  }
  slider.addEventListener('input', event => { if (event.isTrusted) stop(); });
  for (const id of ['reset', 'drawing', 'parts', 'stage']) document.getElementById(id).addEventListener('click', stop, true);
  window.addEventListener('pagehide', stop);
  replay.onclick = () => {
    stop();
    const selected = document.getElementById('stage').dataset.selected;
    const index = Math.max(0, parts.findIndex(part => part.id === selected));
    document.querySelector('#parts [data-part="' + parts[index].id + '"]').click();
    const start = performance.now();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function tick(now) {
      const fraction = motion.matches ? 1 : Math.min(1, (now - start) / 850);
      seek((index + fraction) * 100 / parts.length);
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
  };
}
export const study = {
  title: input.title ?? (joints ? 'Two-link arm' : 'Assembly study'),
  question: input.question ?? (joints ? 'How can two elbow poses reach the same target?' : 'In what order do these parts fit together?'),
  overview: joints ? 'Choose a link. Move the target and compare the two elbow bends.' : 'Choose a part in the source, then replay its placement or move the slider through the entire assembly.',
  action: joints ? 'Move target' : 'Place parts',
  assumptions: [joints ? 'The three marked points define a flat, two-joint model. Link lengths use image pixels. Link thickness and target travel are illustrative.'
    : 'The rectangles are interpreted as footprints. Overlapping parts stack in the listed order unless an elevation is supplied. Thickness and vertical travel are illustrative unless documented below.',
    input.assumptions, input.credit].filter(Boolean).join(' '),
};
export const views = {
  flat: {az: 0, el: Math.PI / 2 - .001, zoom: 1, target: [0,0,0], dimension: 0},
  space: {az: .42, el: .8, zoom: 1, target: [0,0,0], dimension: 1},
};
export function describeProgress(progress) {
  if (joints) {
    const {reach, kind, elbow} = armPose(joints, progress, alternate.checked);
    const bend = kind === 'boundary' ? 'The two bends coincide.' : kind === 'infinite' ? 'Fully folded. The shoulder can rotate freely.' :
      alternate.checked ? 'Alternate elbow bend.' : 'Source elbow bend.';
    return 'Target distance ' + reach.toFixed(1) + ' image pixels. Elbow angle ' + Math.round(elbow * 180 / Math.PI) + '°. ' + bend;
  }
  const count = Math.floor(progress * parts.length + 1e-10);
  return count + ' of ' + parts.length + ' seated. ' + (parts[count] ? 'Next placement: ' + parts[count].name + '.' : 'Assembly complete.');
}

export function buildModel() {
  const root = new T.Group(), groups = new Map();
  const scale = 4 / Math.max(width, height);
  const lift = .35 * Math.max(width, height);
  for (const part of parts) {
    const [w, d, h] = joints
      ? [Math.hypot(part.line[1][0] - part.line[0][0], part.line[1][1] - part.line[0][1]), width * .035, width * .028]
      : [part.rect[2], part.rect[3], part.depth];
    const mesh = new T.Mesh(new T.BoxGeometry(w * scale, h * scale, d * scale), new T.MeshStandardMaterial({color: part.color}));
    if (joints) {
      const radius = d * scale * .72;
      const ends = part.id === 'upper' ? [-1] : [-1, 1];
      for (const end of ends) {
        const pin = new T.Mesh(new T.CylinderGeometry(radius, radius, h * scale * 1.8, 24),
          new T.MeshStandardMaterial({color: end === 1 ? '#aa4842' : '#42515a'}));
        pin.position.x = end * w * scale / 2;
        mesh.add(pin);
      }
    }
    mesh.userData.part = part.id;
    root.add(mesh);
    groups.set(part.id, mesh);
  }
  function update({selected, explode}) {
    const pose = joints && armPose(joints, explode, alternate.checked);
    parts.forEach((part, i) => {
      const mesh = groups.get(part.id);
      if (joints) {
        const [a, b] = pose.points.slice(i, i + 2);
        mesh.position.set((a[0] + b[0]) * scale / 2, i * width * .028 * scale, (a[1] + b[1]) * scale / 2);
        mesh.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      } else {
        const [x, y, w, h] = part.rect;
        // Later parts hover higher so overlapping footprints remain visible in the exploded view.
        const raised = lift * (1 + i / parts.length) * (1 - placement(i, parts.length, explode));
        mesh.position.set((x + w / 2) * scale, (part.base + part.depth / 2 + raised) * scale, (y + h / 2) * scale);
      }
      mesh.material.emissive.setHex(selected === part.id ? 0x384125 : 0);
    });
    root.updateMatrixWorld(true);
  }
  const motionBounds = new T.Box3();
  for (const explode of [0, 1]) {
    update({selected: null, explode});
    motionBounds.union(new T.Box3().setFromObject(root));
  }
  if (joints) {
    // Both elbow branches lie within one first-link length of the shoulder; the tip follows a straight segment.
    const [[x,y],[ex,ey]] = joints, r = Math.hypot(ex-x, ey-y), pad = width * .035;
    for (const sign of [-1, 1]) motionBounds.expandByPoint(new T.Vector3((x + sign*r)*scale, 0, (y + sign*r)*scale));
    motionBounds.expandByScalar(pad * scale);
  }
  update({selected: null, explode: 0});
  return {root, groups, motionBounds, update, dispose() {
    root.traverse(object => { if (object.isMesh) { object.geometry.dispose(); object.material.dispose(); } });
  }};
}
