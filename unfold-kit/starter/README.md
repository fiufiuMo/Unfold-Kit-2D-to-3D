# Enclosure starter for a custom interaction

This sample answers “What holds the circuit board above the case floor?” by letting the reader lift the board. Copy it when you want to author a new interaction. For selected-piece replay or comparing elbow poses, start with the [assembly and arm recipes](../../tools/picture/examples/README.md). All three use the same viewer mechanics. [Unfold Kit](../../unfold-kit/README.md)

| File | Role |
| --- | --- |
| [src/source.svg](src/source.svg) | Draw the selectable regions and give each part an ID. |
| [src/experience.js](src/experience.js) | Define the question, part descriptions, progress readout and camera presets. |
| [src/model.js](src/model.js) | Build the 3D parts and define how they move. |
| [src/study.js](src/study.js) | Export the scene and its controls to the [shared page template](../../unfold-kit/template/README.md). The build imports its viewer, markup and styles. |

## Try the enclosure

From the repository root run `npm ci` and `npm run build -w @2d3d/starter`. Open `dist/index.html` inside this directory. Select from the drawing, labeled buttons or a visible model part. Arrow keys orbit the focused viewer, +/− zoom, and Home restores its camera. Reset study also clears selection and reseats the board. The source and movement readout remain interactive when WebGL is unavailable.

## Create your own scene

For a rectangular assembly plan or planar arm, use [the one-file picture recipe](../../tools/picture/examples/README.md#build-from-your-own-picture). For a custom interaction, copy this directory into the workspace:

```sh
cp -R unfold-kit/starter apps/my-scene
npm pkg set name=my-scene --prefix apps/my-scene
npm install
```

In the copy edit [the source map](src/source.svg), [question and descriptions](src/experience.js), [3D geometry and movement](src/model.js) and [the behavior check](test/model.test.js). Match the stable IDs in the map, descriptions and model groups. Only inline trusted, locally authored SVG. For custom controls, see the two [picture interactions](../../tools/picture/runtime.js) and their [build entry](../../tools/picture/build.mjs). Follow the [build, compare and repair loop](../../unfold-kit/AUTHORING.md#3-compare-fix-and-repeat) before handing over the page.

Supply motion bounds for every supported pose. For the enclosure, the two endpoints enclose the lift and slide because each coordinate moves in one direction. Include intermediate extrema when authoring rotations or curved paths. [Model](src/model.js) · [Source drawing](src/source.svg) · [Asset terms](../../NOTICE.md)

## Custom study interface

The starter build calls `buildPage({drawing, studyModule, outputPath})` from `@2d3d/unfold-kit/template`. Pass trusted, locally authored drawing markup, an absolute path to a study module, and the HTML output path. Put `data-part="…"` on each selectable source region. Use the same ID in the part list and on the corresponding mesh or ancestor in `userData.part`.

| Export from the study module | What the viewer reads |
| --- | --- |
| `study` | Text fields `title`, `question`, `overview`, `action` and `assumptions`. Include source credit in the drawing or assumptions. |
| `parts` | Ordered records with `id`, `name` and `description`. These also generate the keyboard-accessible part buttons. |
| `views` | `flat` and `space` presets with azimuth `az`, elevation `el` in radians, `zoom`, `target` and `dimension` (0 or 1). The viewer centers both on the movement bounds. |
| `describeProgress(fraction)` | A text explanation of the current action, available even if WebGL fails. |
| `buildModel()` | Returns a Three.js `root`, `motionBounds` covering all poses, `update({selected, explode})` and `dispose()`. The copied model tests and browser probe use the sample’s `groups` Map. Keep it or adapt those checks to your model. The existing `explode` field represents task progress from 0 to 1 for every scene built with the template. |

The page supplies selection from source or visible meshes, a projected name for the selected group, a progress slider and readout, camera presets and transitions, orbit/pan/zoom, keyboard input, reduced motion, reset and a readable fallback. Your scene defines what progress does. The assembly recipe seats pieces in order. The arm recipe moves a target and switches elbow bends.
