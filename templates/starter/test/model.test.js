import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/model.js';
import {parts} from '../src/experience.js';

test('diagram IDs map to model groups, separation is reversible, resources are released', () => {
  const model = buildModel();
  assert.deepEqual([...model.groups.keys()], parts.map(part => part.id));
  const source = readFileSync(new URL('../src/source.svg', import.meta.url), 'utf8');
  const regionIds = [...source.matchAll(/data-part="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(regionIds).size, parts.length);
  assert.deepEqual(regionIds.sort(), parts.map(part => part.id).sort());
  for (const [id, group] of model.groups) assert.equal(group.userData.part, id);
  let meshes = 0, disposed = 0;
  model.root.traverse(object => {
    if (!object.isMesh) return;
    meshes++;
    object.geometry.addEventListener('dispose', () => disposed++);
    object.material.addEventListener('dispose', () => disposed++);
  });
  model.update({selected: null, explode: 0});
  const original = model.root.toJSON();
  model.update({selected: 'board', explode: 1});
  assert.equal(model.groups.get('cover').position.y, 3);
  assert.equal(model.groups.get('board').position.y, 1.5);
  assert.ok(model.groups.get('board').children[0].material.emissive.getHex() > 0);
  model.update({selected: null, explode: 0});
  assert.deepEqual(model.root.toJSON(), original);
  model.update({selected: null, explode: NaN});
  assert.equal(model.groups.get('cover').position.y, 0);
  model.dispose(); assert.equal(disposed, meshes * 2);
});

test('movement bounds contain every layer throughout separation and leave the model assembled', () => {
  const model = buildModel();
  try {
    assert.equal(model.groups.get('cover').position.y, 0);
    assert.equal(model.groups.get('board').position.y, 0);
    assert.ok(!model.motionBounds.isEmpty());
    for (const explode of [0, .25, .5, .75, 1]) {
      model.update({selected: 'board', explode});
      for (const [id, group] of model.groups) {
        assert.ok(model.motionBounds.containsBox(new Box3().setFromObject(group)), `${id} at ${explode}`);
      }
    }
  } finally { model.dispose(); }
});

test('the four posts stay in the case while the board rises clear of them', () => {
  const model = buildModel();
  try {
    const base = model.groups.get('base');
    const posts = base.children.filter(mesh => mesh.geometry.parameters.width === .18);
    const board = model.groups.get('board').children[0];
    assert.equal(posts.length, 4);
    for (const post of posts) {
      const top = new Box3().setFromObject(post).max.y;
      assert.ok(Math.abs(top - new Box3().setFromObject(board).min.y) < 1e-6);
    }
    model.update({selected: 'board', explode: .5});
    assert.equal(base.position.y, 0);
    assert.equal(model.groups.get('board').position.y, 1.5);
    assert.equal(model.groups.get('board').position.x, 0, 'clear the walls before sliding');
    model.update({selected: 'board', explode: 1});
    assert.equal(model.groups.get('board').position.x, 3.4);
  } finally { model.dispose(); }
});
