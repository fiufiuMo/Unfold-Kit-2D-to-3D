import {WebGLRenderer, Vector2, Vector3, Raycaster} from 'three';
export {bindCameraControls} from './controls.js';
export {createViewTransition, interpolateView} from './transition.js';

/** Owns the canvas, resize observer and frame loop; the caller owns scene resources. */
export function createViewport({element, onResize = () => {}, onError, rendererOptions = {}}) {
  if (!element || typeof onError !== 'function') throw new TypeError('element and onError are required');
  const renderer = new WebGLRenderer({alpha: true, antialias: true, ...rendererOptions});
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.setClearColor(0, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  element.append(canvas);
  const size = {width: 1, height: 1};
  let frame = null, request = null, last = null, disposed = false, failed = false;
  function stop() {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    last = null;
  }
  function fail(error) {
    failed = true;
    stop();
    onError(error);
  }
  function schedule() {
    if (!disposed && !failed && frame && !document.hidden && request === null) request = requestAnimationFrame(tick);
  }
  function tick(now) {
    request = null;
    const dt = last === null ? 0 : Math.min((now - last) / 1000, .08);
    last = now;
    try { frame(now, dt); } catch (error) { fail(error); }
    schedule();
  }
  function resize() {
    if (disposed || failed) return;
    size.width = Math.max(1, element.clientWidth);
    size.height = Math.max(1, element.clientHeight);
    try {
      renderer.setSize(size.width, size.height);
      onResize(size);
    } catch (error) { fail(error); }
  }
  const observer = new ResizeObserver(resize);
  const visibility = () => { stop(); schedule(); };
  const contextLost = event => {
    event.preventDefault();
    fail(new Error('The graphics context was interrupted. Reload to restore the 3D view.'));
  };
  observer.observe(element);
  document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('webglcontextlost', contextLost);
  resize();
  return {
    renderer, size,
    start(callback) {
      if (disposed) throw new Error('This viewport has been disposed');
      if (typeof callback !== 'function') throw new TypeError('start requires a frame callback');
      frame = callback;
      schedule();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('webglcontextlost', contextLost);
      renderer.dispose();
      canvas.remove();
    },
  };
}

/** Y-up orthographic framing. span is the vertical extent before zoom. */
export function frameCamera(camera, view, {width, height, span, distance = 20}) {
  const aspect = Math.max(1, width) / Math.max(1, height), extent = span / view.zoom;
  camera.left = -extent * aspect / 2;
  camera.right = -camera.left;
  camera.top = extent / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  const [x, y, z] = view.target;
  camera.position.set(x + distance * Math.sin(view.az) * Math.cos(view.el),
    y + distance * Math.sin(view.el), z + distance * Math.cos(view.az) * Math.cos(view.el));
  camera.lookAt(x, y, z);
  camera.updateMatrixWorld();
}

/** Moves an orthographic target so the scene follows a CSS-pixel drag. */
export function panCamera(camera, target, dx, dy, {width, height}) {
  return new Vector3(-dx * (camera.right - camera.left) / (Math.max(1, width) * camera.zoom),
    dy * (camera.top - camera.bottom) / (Math.max(1, height) * camera.zoom), 0)
    .applyQuaternion(camera.quaternion).add(new Vector3(...target)).toArray();
}

/** Returns CSS-pixel x/y and normalized depth; point is a world-space [x,y,z]. */
export function projectPoint(point, camera, width, height) {
  const p = new Vector3(...point).project(camera);
  return [(p.x + 1) * width / 2, (1 - p.y) * height / 2, p.z];
}

export function rayFromPointer(event, element, camera, raycaster = new Raycaster()) {
  const r = element.getBoundingClientRect();
  const pointer = new Vector2((event.clientX - r.left) / Math.max(1, r.width) * 2 - 1,
    1 - (event.clientY - r.top) / Math.max(1, r.height) * 2);
  raycaster.setFromCamera(pointer, camera);
  return raycaster;
}

/** Tag a mesh or ancestor with userData.part; hidden ancestors cannot be selected. */
export function pickPart(raycaster, objects) {
  for (const hit of raycaster.intersectObjects(objects, true)) {
    let part = null, visible = true;
    for (let object = hit.object; object; object = object.parent) {
      if (!object.visible) { visible = false; break; }
      if (part === null && object.userData.part != null) part = object.userData.part;
    }
    if (visible && part !== null) return part;
  }
  return null;
}
