# Design

Scene Kit owns the renderer, frame loop, camera interpolation, projection, pointer rays and camera gestures. Its scene template advances application state, renders the model, then updates annotations in both applications. Its build entry bundles their standalone scripts. Brick resolves a ray into a particular piece and replays the interval assigned to it. IK intersects a ray with a fixed plane, solves the target locally and retains the chosen branch. Each app owns what a hit or a change of view means to its reader.

The page shell in packages/scene-kit/template links selection and task controls to a supplied study module. The enclosure starter uses an authored SVG with part IDs matching its Three.js groups and written descriptions. Selection and movement progress are independent of camera state. The source and movement readout work after renderer failure. Home restores framing. Reset additionally clears the task state.

The picture command also accepts a raster with one JSON annotation. Rectangle footprints drive source hits and placement geometry. For a planar arm, three landmarks set the two lengths and initial pose for the existing IK solver. Both routes reuse the starter page and keep their interpretation outside the kit.

Build both reference applications with `npm run build:template`. Verify the shared mechanics, then use the two application suites to trace a printed step to a brick placement and a target to the IK solutions.
