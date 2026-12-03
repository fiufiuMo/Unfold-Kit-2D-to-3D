# Interactive 3D explanation template

Brick Assembly Studio and Obsidian IK Explorer are the two reference implementations. The reusable code runs their main 3D scenes, coordinates input and projection, and bundles each viewer for offline use. The editable application directories contain each explanation’s source mapping, geometry, interaction rules and interface.

## Build both references

From the repository root, run `npm ci` once, then `npm run build:template`. This command builds the two applications directly from their source.

| Reference | Open | Follow one interaction |
| --- | --- | --- |
| Brick Assembly Studio | [Assembly viewer](../../../apps/Brick-Assembly-Studio/dist/index.html) | Select a piece in **Explore model** and choose **Show placement**. Earlier pieces stay seated while the chosen piece moves into place. With the original booklet installed, pick a piece on a printed step and follow the same instance in 3D. |
| Obsidian IK Explorer | [Two-link figure](../../../apps/Obsidian-IK-Explorer/dist/figure.html) · [Spatial arm](../../../apps/Obsidian-IK-Explorer/dist/index.html) | Move the red target, choose **Solution A** and **Solution B**, then switch views. Both elbow poses reach the same target. At the reach boundary the branches merge. |

## Common code

Both application entry points call `createExplanationScene` from `@2d3d/scene-kit/template/scene`. The application supplies its camera, viewport element, resize handler and error display. It adds its model and lighting to the returned scene, then calls `start(updateScene, updateAnnotations)`. Each frame advances the model and camera, renders them, then positions the annotations against that rendered pose. [Scene template](scene.js)

Both applications also use the kit for visibility-aware rendering, resizing, camera framing and interpolation, pan, projection, pointer rays, and mouse, touch and keyboard navigation. The application decides what a tap or target drag means. Both build scripts use `bundleScript` to embed the client code and Three.js license. [Viewer API](../README.md) · [Camera input](../src/controls.js) · [Script builder](build.mjs)

## Where to adapt each explanation

| Layer | Brick Assembly Studio | Obsidian IK Explorer |
| --- | --- | --- |
| Source and identity | Map a booklet region and printed step to specific piece instances. [Manual map](../../../apps/Brick-Assembly-Studio/src/manual-map.js) · [PDF reader](../../../apps/Brick-Assembly-Studio/src/manual.js) | Match the textbook figure, preserve its caption and notation, and identify the start pose and solution branches. [Source matching](../../../apps/Obsidian-IK-Explorer/extension/source.js) · [Pose and session state](../../../apps/Obsidian-IK-Explorer/src/session.js) |
| Geometry | Assemble CAD instances with stable IDs, colors, groups and placement transforms. [Model](../../../apps/Brick-Assembly-Studio/src/model.js) · [Inventory](../../../apps/Brick-Assembly-Studio/src/inventory.js) | Build the links and joints and draw them in the solving plane or spatial view. [Model](../../../apps/Obsidian-IK-Explorer/src/model.js) · [Drafting geometry](../../../apps/Obsidian-IK-Explorer/src/drafting.js) |
| Interaction rule | Order individual pieces and subassemblies, sample their placement during playback, and stop at the selected step. [Build sequence](../../../apps/Brick-Assembly-Studio/src/lesson.js) · [Page plans](../../../apps/Brick-Assembly-Studio/src/page-assembly.js) | Solve for the target and link lengths, expose valid branches, and handle singular or unreachable positions. [Solver](../../../apps/Obsidian-IK-Explorer/src/kinematics.js) · [View transition](../../../apps/Obsidian-IK-Explorer/src/transition.js) |
| Reader interface | Connect page navigation, inventory, comparison, selection markers, isolation and replay. [App entry](../../../apps/Brick-Assembly-Studio/src/app.js) · [Piece tray](../../../apps/Brick-Assembly-Studio/src/piece-tray.js) | Connect target dragging, coordinate fields, branch selection, angle annotations and 2D/3D controls. [App entry](../../../apps/Obsidian-IK-Explorer/src/app.js) |
| Delivery | Package the viewer, CAD credits and PDF worker. The original booklet is optional and revision-checked. [Build](../../../apps/Brick-Assembly-Studio/build.mjs) | Package the 2R and 3R pages and the unpacked extension. The sidebar preserves state on expansion and pop-out. The optional native bridge handles authoring requests. [Build](../../../apps/Obsidian-IK-Explorer/build.mjs) · [Extension](../../../apps/Obsidian-IK-Explorer/extension/) · [Bridge](../../../apps/Obsidian-IK-Explorer/bridge/) |

For an assembly diagram, start with the source map and page plans. For a kinematic diagram, start with the mechanism, its degrees of freedom and its solver. In both cases, keep the reader’s current task in application state so a camera change preserves the placement or pose.

## Acceptance checks

```sh
npm test -w @2d3d/scene-kit -w brick-assembly-studio -w obsidian-ik-explorer
npm run test:e2e -w brick-assembly-studio -w obsidian-ik-explorer
```

The first command checks shared mechanics and both domain models. The browser suites exercise the complete readers, including selection and replay in Brick and target manipulation, branch switching and extension state in IK. For the full booklet test, supply the original PDF as described in the Brick guide. The IK guide lists the Chrome requirements for extension tests. [Brick guide](../../../apps/Brick-Assembly-Studio/README.md) · [IK guide](../../../apps/Obsidian-IK-Explorer/README.md)
