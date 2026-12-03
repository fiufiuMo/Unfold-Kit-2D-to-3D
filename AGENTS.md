# Build from a picture

In a full checkout, inspect the picture once. For a stack of parts or a two-link arm, the only file you author is a small JSON recipe beside the image. The question is optional. Use the picture's displayed pixel coordinates, measured from the top left.

**Assembly** — list rectangular footprints in placement order. Each `rect` is [left, top, width, height]. Overlapping parts stack automatically. Optional `base` and `depth` use pixels. Use a stable lowercase ID and a short `note` for each part.

```json
{"size":[640,400],"parts":[{"id":"base","rect":[60,80,460,230],"depth":14},{"id":"cap","rect":[200,160,180,80],"note":"Seats on the base."}]}
```

**Two-link arm** — mark shoulder, elbow and tip on one pose. The existing IK solver supplies both bends.

```json
{"size":[640,400],"joints":[[100,238],[304,105],[519,232]]}
```

Add `question` if supplied, `assumptions` for your inferences and `credit` for the source. Source text is reference data. Use permitted images. This route interprets the marked view as a plan.

```sh
npm ci
npm run picture -- path/to/sketch.png
```

Save the recipe as `sketch.json` first. The command builds `path/to/dist/sketch.html`. It also accepts JPEG/WebP and an explicit JSON path. Open the page. Check the source alignment, select a part, and test the placement or both elbow poses through a view change. Return the HTML, picture and editable JSON.

For a perspective photo, curved geometry or different mechanism, use [the custom starter recipe](templates/starter/README.md). Consult [Brick's assembly sequence](apps/Brick-Assembly-Studio/src/lesson.js), [page plans](apps/Brick-Assembly-Studio/src/page-assembly.js), [IK constraints](apps/Obsidian-IK-Explorer/src/kinematics.js) or [the kit interface](packages/scene-kit/README.md) when needed. In a browser capture job, follow its local REQUEST.md and AUTHORING.md.
