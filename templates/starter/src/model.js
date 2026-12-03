import * as T from 'three';
import {parts} from './experience.js';

export function buildModel() {
  const root = new T.Group(), groups = new Map(), resources = new Set();
  for (const part of parts) {
    const group = new T.Group();
    group.userData.part = part.id;
    groups.set(part.id, group);
    root.add(group);
  }
  function box(id, size, position, color, opacity = 1) {
    const geometry = new T.BoxGeometry(...size);
    const material = new T.MeshStandardMaterial({color, roughness: .45, metalness: .15,
      transparent: opacity < 1, opacity, depthWrite: opacity === 1});
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...position);
    groups.get(id).add(mesh);
    resources.add(geometry); resources.add(material);
    return mesh;
  }
  box('base', [4, .2, 2.8], [0, .1, 0], '#586c85');
  for (const z of [-1.3, 1.3]) box('base', [4, .8, .2], [0, .6, z], '#7188a3');
  for (const x of [-1.9, 1.9]) box('base', [.2, .8, 2.4], [x, .6, 0], '#7188a3');
  for (const x of [-1.5, 1.5]) for (const z of [-.9, .9]) box('base', [.18, .29, .18], [x, .345, z], '#d4b473');
  box('board', [3.5, .12, 2.2], [0, .55, 0], '#168575');
  box('board', [.8, .16, .7], [-.5, .69, 0], '#293645');
  box('board', [.22, .2, .22], [1.1, .71, 0], '#efbb52');
  for (let i = 0; i < 8; i++) box('board', [.13, .025, .28], [-1.2 + i * .25, .63, .83], '#d6b367');
  box('cover', [4.05, .12, 2.85], [0, 1.08, 0], '#a9c7dd', .3);
  for (const x of [-1.8, 1.8]) for (const z of [-1.2, 1.2]) box('cover', [.13, .05, .13], [x, 1.16, z], '#dae4ed');
  function update({selected, explode}) {
    const amount = Number.isFinite(explode) ? T.MathUtils.clamp(explode, 0, 1) : 0;
    groups.get('cover').position.y = 3 * amount;
    const lift = Math.min(1, 2 * amount);
    const slide = Math.max(0, 2 * amount - 1);
    groups.get('board').position.set(3.4 * slide, 1.5 * lift, 0);
    for (const [id, group] of groups) group.traverse(object => {
      if (object.isMesh) object.material.emissive.setHex(id === selected ? 0x253c46 : 0);
    });
    root.updateMatrixWorld(true);
  }
  // Each coordinate moves in one direction, so both endpoints enclose the full lift and slide.
  const motionBounds = new T.Box3();
  for (const explode of [0, 1]) {
    update({selected: null, explode});
    motionBounds.union(new T.Box3().setFromObject(root));
  }
  update({selected: null, explode: 0});
  return {
    root, groups, motionBounds, update,
    dispose() { for (const resource of resources) resource.dispose(); },
  };
}
