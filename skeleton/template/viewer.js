import * as T from 'three';
import {bindCameraControls, panCamera, projectPoint, createViewport, createViewTransition, interpolateView, frameCamera, rayFromPointer, pickPart} from '@2d3d/unfold-kit';
import {parts, views as presets, study, describeProgress, buildModel} from '@diagram-study';

const $ = id => document.getElementById(id), stage = $('stage');
const state = {selected: null, explode: 0};
const views = {space: {...presets.space}, flat: {...presets.flat}};
const view = {...views.space, target: views.space.target.slice()};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = createViewTransition(view, {reducedMotion: () => reduced.matches});
const scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 100);
let viewport, model, releaseControls;
const label = $('model-label'), anchor = new T.Vector3(), selectionBounds = new T.Box3();
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

document.title = $('title').textContent = study.title;
$('question').textContent = study.question;
$('assumptions').textContent = study.assumptions;
$('action').textContent = study.action;

const regions = [...$('drawing').querySelectorAll('[data-part]')];
for (const region of regions) region.onclick = () => select(region.dataset.part);
for (const part of parts) {
  const button = document.createElement('button');
  button.className = 'part';
  button.dataset.part = part.id;
  button.textContent = part.name;
  button.onclick = () => select(part.id);
  $('parts').append(button);
}
function updateModel() {
  model?.update(state);
  selectionBounds.makeEmpty();
  if (model && state.selected) {
    model.root.traverseVisible(object => {
      if (object.userData.part === state.selected) selectionBounds.expandByObject(object);
    });
  }
  if (selectionBounds.isEmpty()) label.hidden = true;
  else selectionBounds.getCenter(anchor);
}
function select(id) {
  const part = parts.find(part => part.id === id);
  state.selected = part?.id ?? null;
  $('part-name').textContent = part?.name ?? 'Explore the drawing';
  $('part-description').textContent = part?.description ?? study.overview;
  for (const button of $('parts').children) {
    button.setAttribute('aria-pressed', button.dataset.part === state.selected);
  }
  for (const region of regions) region.classList.toggle('selected', region.dataset.part === state.selected);
  stage.dataset.selected = state.selected ?? '';
  label.hidden = true;
  label.textContent = part?.name ?? '';
  updateModel();
}
function syncView() {
  $('dimension').value = Math.round(view.dimension * 100);
  $('dimension-value').textContent = view.dimension < .001 ? '2D' : view.dimension > .999 ? '3D' : `${Math.round(view.dimension * 100)}%`;
  $('flat').setAttribute('aria-pressed', view.dimension < .001);
  $('space').setAttribute('aria-pressed', view.dimension > .999);
  stage.dataset.dimension = view.dimension.toFixed(3);
}
function chooseView(name) { motion.move(views[name]); syncView(); }
function zoom(factor) { motion.cancel(); view.zoom = clamp(view.zoom * factor, .65, 2.5); }
$('flat').onclick = () => chooseView('flat');
$('space').onclick = () => chooseView('space');
$('home').onclick = () => chooseView('space');
$('zoom-in').onclick = () => zoom(1.15);
$('zoom-out').onclick = () => zoom(1 / 1.15);
$('dimension').oninput = event => {
  motion.cancel();
  Object.assign(view, interpolateView(views.flat, views.space, event.target.valueAsNumber / 100));
  syncView();
};
function setProgress(percent) {
  state.explode = percent / 100;
  $('explode').value = percent;
  $('explode-value').textContent = Math.round(percent) + '%';
  $('readout').textContent = describeProgress(state.explode);
  updateModel();
}
$('explode').oninput = event => setProgress(event.target.valueAsNumber);
$('reset').onclick = () => {
  setProgress(0);
  select(null);
  chooseView('space');
};
function bindNavigation() {
  return bindCameraControls(stage, {
    interrupt: () => motion.cancel(),
    orbit(az, el) {
      view.az += az;
      view.el = clamp(view.el + el, .05, Math.PI / 2 - .001);
      view.dimension = 1;
      syncView();
    },
    pan(dx, dy) { view.target = panCamera(camera, view.target, dx, dy, viewport.size); },
    getZoom: () => view.zoom,
    setZoom(value) { view.zoom = clamp(value, .65, 2.5); },
    keyZoom: 1.15,
    tap: event => select(pickPart(rayFromPointer(event, stage, camera), [model.root])),
    home: () => chooseView('space'),
    clear: () => select(null),
  });
}
function failure(error) {
  document.querySelector('.viewer').classList.add('no-graphics');
  $('failure').hidden = false;
  $('failure').textContent = `${error.message} Use the source drawing, part buttons and movement readout below.`;
}
try {
  viewport = createViewport({element: stage, onError: failure});
  model = buildModel(); scene.add(model.root);
  const {center, radius} = model.motionBounds.getBoundingSphere(new T.Sphere());
  if (!Number.isFinite(radius) || radius <= 0 || !center.toArray().every(Number.isFinite)) {
    throw new Error('The model needs finite, nonempty movement bounds.');
  }
  for (const preset of Object.values(views)) preset.target = center.toArray();
  view.target = center.toArray();
  camera.near = radius; camera.far = radius * 5;
  scene.add(new T.HemisphereLight('#ffffff', '#7d92ac', 2.5));
  const sun = new T.DirectionalLight('#fff4d9', 3); sun.position.set(-3, 8, 5); scene.add(sun);
  releaseControls = bindNavigation();
  viewport.start(now => {
    if (motion.update(now)) syncView();
    const {width, height} = viewport.size;
    // A fixed motion envelope keeps every orbit fitted without zooming as layers move.
    frameCamera(camera, view, {width, height, span: radius * 2.5 * Math.max(1, height / width), distance: radius * 3});
    viewport.renderer.render(scene, camera);
    if (!selectionBounds.isEmpty()) {
      const [x, y, depth] = projectPoint(anchor.toArray(), camera, width, height);
      label.hidden = depth < -1 || depth > 1 || x < 0 || x > width || y < 0 || y > height;
      if (!label.hidden) {
        label.style.left = clamp(x - label.offsetWidth / 2, 0, width - label.offsetWidth) + 'px';
        label.style.top = clamp(y - label.offsetHeight - 8, 0, height - label.offsetHeight) + 'px';
      }
    }
    stage.dataset.ready = 'true';
  });
} catch (error) {
  releaseControls?.(); viewport?.dispose(); model?.dispose(); model = null; viewport = null;
  failure(new Error('The 3D view could not start.'));
  console.error(error);
}
window.addEventListener('pagehide', event => { if (!event.persisted) { releaseControls?.(); viewport?.dispose(); model?.dispose(); } });
syncView();
select(null);
setProgress(0);
