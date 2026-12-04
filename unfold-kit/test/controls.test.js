import test from 'node:test';
import assert from 'node:assert/strict';
import {bindCameraControls} from '../src/index.js';

test('tap, target drag and two-finger navigation stay distinct through cancellation and disposal', () => {
  const stage = new EventTarget(), captured = new Set(), actions = [];
  stage.focus = () => {};
  stage.setPointerCapture = id => captured.add(id);
  stage.hasPointerCapture = id => captured.has(id);
  stage.releasePointerCapture = id => captured.delete(id);
  let zoom = 1;
  const dispose = bindCameraControls(stage, {
    interrupt() {}, home() { actions.push('home'); },
    orbit() { actions.push('orbit'); }, pan(x, y) { actions.push([x, y]); },
    getZoom: () => zoom, setZoom: value => { zoom = value; },
    tap: () => actions.push('tap'),
    beginDrag: event => event.clientX === 10 ? () => actions.push('target') : null,
  });
  const send = (type, id, x, y) => stage.dispatchEvent(Object.assign(new Event(type),
    {button: 0, pointerId: id, clientX: x, clientY: y}));
  send('pointerdown', 1, 5, 0); send('pointermove', 1, 6, 0); send('pointerup', 1, 6, 0);
  send('pointerdown', 1, 10, 0); send('pointermove', 1, 30, 0);
  send('pointerdown', 2, 50, 0); send('pointermove', 2, 70, 0);
  send('pointercancel', 2, 70, 0); send('pointerup', 1, 30, 0);
  assert.deepEqual(actions, ['tap', 'target', [10, 0]]);
  assert.equal(zoom, 2);
  stage.dispatchEvent(Object.assign(new Event('keydown'), {key: 'ArrowUp', shiftKey: true}));
  send('pointerdown', 3, 5, 0); send('pointermove', 3, 25, 0);
  dispose(); dispose();
  assert.equal(captured.has(3), false);
  send('pointerup', 3, 25, 0);
  stage.dispatchEvent(Object.assign(new Event('keydown'), {key: 'Home'}));
  assert.deepEqual(actions, ['tap', 'target', [10, 0], [0, -40], 'orbit']);
});
