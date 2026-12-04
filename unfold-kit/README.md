# Competition template · Unfold Kit

This directory is the competition submission. The package `@2d3d/unfold-kit` provides the reusable viewer and controls. The editable project in `starter/` shows how to turn a drawing into an interactive 3D scene.

- **Build your own 3D experience** with the [authoring and verification workflow](AUTHORING.md).
- **Run the starter** from the repository root with `npm ci`, then `npm run dev`.
- **Build both demonstrations** with `npm run build:template`. The [implementation guide](template/README.md) traces the shared code through Brick Assembly Studio and Obsidian IK Explorer.

## Shared runtime

The [interactive diagram template](template/README.md) runs the Brick and IK scenes using the runtime functions below. They share the host’s Three.js `0.187.0` instance. The Node build entry uses Rolldown.

```js
import {createViewport, createViewTransition, frameCamera} from '@2d3d/unfold-kit';

const view = {az: .5, el: .4, zoom: 1, target: [0, 0, 0], dimension: 1};
const motion = createViewTransition(view, {
  reducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
});
const viewport = createViewport({element: stage, onError: showFailure});
viewport.start(now => {
  motion.update(now);
  model.update(domainState);
  frameCamera(camera, view, {...viewport.size, span: 8});
  viewport.renderer.render(scene, camera);
});
motion.move({az: 0, el: Math.PI / 2 - .001, dimension: 0});
// On unmount: viewport.dispose(); model.dispose();
```

The host creates `stage`, `camera` (a Three.js `OrthographicCamera`), `scene`, `model`, `domainState` and an accessible `showFailure` function. The runnable version is in [the template viewer](template/viewer.js).

## Interface

| Export | Contract |
| --- | --- |
| `createViewport({element, onError, onResize?, rendererOptions?})` | Creates and appends a renderer canvas. Returns `{renderer, size, start(frame), dispose()}`. `frame(now, dt)` receives milliseconds and clamped elapsed seconds respectively. `onResize({width,height})` runs immediately and on resize. |
| `createViewTransition(view, {duration?, reducedMotion?})` | Returns `{move(partialView, now?), update(now), cancel(), active}`. Default duration 700 ms. `update()` mutates only view fields and returns whether it applied a frame. Reversal snapshots the currently rendered pose. |
| `interpolateView(from, to, progress)` | Pure smooth interpolation, clamped to 0–1, with shortest-path azimuth rotation. Does not mutate its inputs. Also available from `@2d3d/unfold-kit/transition` without loading Three.js. |
| `frameCamera(camera, view, {width,height,span,distance?})` | Y-up orthographic framing. `span` is vertical world extent before zoom; distance defaults to 20. Updates both projection and world matrices before picking/overlays. |
| `panCamera(camera, target, dx, dy, {width,height})` | Returns a new world-space target for an orthographic camera, moving the scene by the given CSS-pixel drag. Frame the camera first; cancel transitions before applying the returned target. The shared input handler supplies drag distances. |
| `bindCameraControls(element, handlers)` | Wires pointer capture, orbit, modified drag pan, two-finger pan/pinch, wheel zoom, arrow keys and Home. Returns a function that releases capture and listeners. |
| `projectPoint([x,y,z], camera, width, height)` | Returns `[pixelX,pixelY,normalizedDepth]` in the viewport's CSS pixels. Points must be in world space. |
| `rayFromPointer(event, element, camera, raycaster?)` | Converts client coordinates to a Three.js ray using the actual element rectangle. An optional existing raycaster can also intersect a drag plane. |
| `pickPart(raycaster, objects)` | Returns the nearest tagged visible part or `null`. Recurses through objects, reads the nearest `userData.part` on each hit's ancestor chain, and excludes hidden ancestors. Pass pickable objects; this is not a general occlusion solver. |

Supply `orbit(deltaAz, deltaEl)` in radians, `pan(dx, dy)` in CSS pixels, `getZoom()`, `setZoom(value)`, `home()` and `interrupt()`. The host sets camera limits and cancels camera motion on direct input. Optional `tap(event)`, `hover(event)` and `clear()` support selection and Escape. For a constrained target, `beginDrag(event)` can return a move handler that takes over a one-finger drag. A second pointer always switches to camera navigation. Make the stage focusable and set `touch-action: none`.

### Invariants

- `view` contains finite `az` and `el` in radians, positive `zoom`, and `target: [x,y,z]`. `dimension` is an optional 0–1 presentation value; only your model decides what it means. Both interpolation endpoints must contain the fields being interpolated. Validate external data before turning it into a view or model.
- The azimuth is measured from +Z toward +X. The elevation is above the XZ plane. Keep elevation slightly below ±π/2 for a stable up direction. A transition may finish at an azimuth differing by a whole turn from the supplied angle.
- Call `motion.cancel()` before direct manipulation. `move()` copies targets; it does not keep references to caller-owned arrays. Supply `reducedMotion` as a function so preference changes can be respected during a transition.
- Call `model.update()` and update world matrices before picking moving geometry. Mesh IDs, selection, highlighting, screen-space label layout and keyboard alternatives are app responsibilities. Use IDs rather than mesh array indices.
- Style the host with a nonzero size. Pixel ratio is capped at two. `size` is updated in place. One `start()` loop exists per viewport; repeated calls replace its callback. Exceptions in frames/resizing and context loss stop that loop and call `onError`.
- Renderer construction can throw before a viewport exists. Wrap initialization in `try/catch` and retain a useful 2D/text fallback. A lost context requires a reload in this small implementation.
- `dispose()` is idempotent: it removes the canvas, frame request, observer and event listeners, and disposes the renderer. It does **not** dispose application geometry, materials or textures. Release those in the model's own `dispose()`.

## Where to extend

Use Three.js loaders, materials and geometry directly inside the host app. Add a separate SVG or image with explicit part IDs when a projection is not the right 2D representation. Keep procedures and scientific rules in a pure domain module so they can be tested without WebGL. Extract another shared module only when two actual consumers need the same behavior.
