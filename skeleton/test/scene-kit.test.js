import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Mesh, BoxGeometry, MeshBasicMaterial, OrthographicCamera, Raycaster, Vector3} from 'three';
import {createViewTransition, interpolateView, frameCamera, panCamera, projectPoint, rayFromPointer, pickPart} from '../src/index.js';

const flat = {az: 0, el: Math.PI / 2 - .001, zoom: 1, target: [0, 0, 0], dimension: 0};
const space = {az: .5, el: .4, zoom: 2, target: [1, 2, 3], dimension: 1};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('panning follows screen pixels across views, zoom and aspect ratios without mutating the target', () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 100);
  for (const [width, height] of [[1200, 600], [390, 844]]) for (const preset of [flat, space]) for (const zoom of [.6, 2]) {
    const view = {...preset, zoom, target: [1, 2, 3]}, size = {width, height, span: 8};
    frameCamera(camera, view, size);
    const before = projectPoint([2, 3, 1], camera, width, height);
    const target = panCamera(camera, view.target, 63, -47, size);
    assert.deepEqual(view.target, [1, 2, 3]);
    frameCamera(camera, {...view, target}, size);
    const after = projectPoint([2, 3, 1], camera, width, height);
    near(after[0] - before[0], 63); near(after[1] - before[1], -47); near(after[2], before[2]);
  }
});

test('2D/3D endpoints, clamping and many reversals preserve domain state', () => {
  const view = {...flat, selected: 'board', progress: .75}, transition = createViewTransition(view, {duration: 100});
  assert.deepEqual(interpolateView(flat, space, -1), flat);
  const end = interpolateView(flat, space, 2);
  for (const key of ['az', 'el', 'zoom', 'dimension']) near(end[key], space[key]);
  assert.deepEqual(end.target, space.target);
  for (let i = 0; i < 20; i++) {
    transition.move(i % 2 ? flat : space, i * 100);
    transition.update(i * 100 + 37);
    const previous = structuredClone(view);
    transition.move(i % 2 ? space : flat, i * 100 + 37);
    transition.update(i * 100 + 37);
    assert.deepEqual(view, previous);
  }
  assert.equal(view.selected, 'board'); assert.equal(view.progress, .75);
});
test('shortest rotation works after any number of full turns', () => {
  for (const turns of [-100, -4, 0, 8, 100]) {
    const from = {...flat, az: 3.1 + turns * Math.PI * 2}, to = {...space, az: -3.1};
    near(interpolateView(from, to, .5).az - from.az, Math.PI - 3.1);
  }
});
test('reduced motion, interruption and caller-owned targets', () => {
  let reduce = false;
  const view = structuredClone(flat), motion = createViewTransition(view, {duration: 100, reducedMotion: () => reduce});
  const target = structuredClone(space);
  motion.move(target, 0); target.target[0] = 900;
  motion.update(50); near(view.target[0], .5);
  motion.cancel(); const stopped = structuredClone(view); motion.update(100);
  assert.deepEqual(view, stopped); assert.equal(motion.active, false);
  motion.move(space, 200); reduce = true; motion.update(201);
  assert.deepEqual(view, space); assert.equal(motion.active, false);
  motion.move(flat, 300); assert.deepEqual(view, flat);
  assert.throws(() => createViewTransition(view, {duration: -1}), RangeError);
});
test('projection and pointer picking agree across aspect ratios; hidden parents are skipped', () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 100);
  const group = new Group(), back = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
  group.userData.part = 'front';
  const front = back.clone(); front.position.z = 2; group.add(front); group.updateMatrixWorld(true);
  back.userData.part = 'back'; back.updateMatrixWorld(true);
  for (const [width, height] of [[1200, 600], [390, 844]]) {
    frameCamera(camera, {...flat, el: 0}, {width, height, span: 6});
    const [x, y] = projectPoint([0, 0, 0], camera, width, height);
    near(x, width / 2); near(y, height / 2);
    const element = {getBoundingClientRect: () => ({left: 20, top: 30, width, height})};
    const ray = rayFromPointer({clientX: x + 20, clientY: y + 30}, element, camera);
    group.visible = true; assert.equal(pickPart(ray, [group, back]), 'front');
    group.visible = false; assert.equal(pickPart(ray, [group, back]), 'back');
  }
  assert.equal(pickPart(new Raycaster(new Vector3(99, 99, 99), new Vector3(0, 0, -1)), [back]), null);
  back.geometry.dispose(); back.material.dispose();
});
