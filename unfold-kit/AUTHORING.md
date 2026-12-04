# Build and verify an interactive 3D experience

Start with the original image and one thing someone should be able to do. In IK Explorer, move a target to see how two elbow poses reach it. In Brick Assembly Studio, replay a piece to see where it attaches. [IK Explorer spec](../.kiro/specs/obsidian-ik-explorer/requirements.md) · [Brick Assembly Studio spec](../.kiro/specs/brick-assembly-studio/requirements.md)

## 1. Turn the source into checks

In the project spec, write the goal, the action someone takes and the expected result. Identify the source view, labels, units and what the third dimension represents. For example:

> **Booklet, page 3, hat arrow.** Replay the witch’s hat. Its socket should meet the stud on her head. Compare the two positions in the assembled model. A gap or sideways offset would reveal an error.

Use the figure or the reader’s input to determine what should happen. In the example, the booklet establishes contact. The placement table supplies the model being checked. Record whether each detail is labeled, measured or inferred. If two readings change the answer, or an essential measurement is missing, pause before building and ask the author. For an illustrative detail, state the assumption on the page and test what the page promises.

## 2. Build the smallest useful version

Run `npm ci` from the repository root. Choose a route and record why it fits.

- **Editable starter.** For custom geometry with part selection and a progress slider, copy the starter to a new workspace. Match each selectable drawing region, part label and model group by ID. Replace the enclosure-specific tests with checks for your figure. [Starter guide](starter/README.md)
- **Kit helpers.** For a custom interface such as solution buttons or a booklet timeline, keep the page, model and task state in the app. Reuse the kit’s scene, camera controls, picking and bundler. [Examples and imports](template/README.md)

**Optional shortcut.** The picture builder has two ready-made recipes for the page template. One turns marked rectangular footprints into stacked parts. The other uses three landmarks (shoulder, elbow and tip) to build a planar two-link arm. If one fits your image, put its JSON recipe beside the image and run `npm run picture -- path/to/figure.png`. The command prints the HTML path. [Picture examples](../tools/picture/examples/README.md)

For a starter copy, choose an unused name under `apps/`. This example uses `rsync` to copy the sources and tests and leave old builds and screenshots behind.

```sh
mkdir apps/my-scene && rsync -a --exclude=node_modules/ --exclude=dist/ --exclude=artifacts/ unfold-kit/starter/ apps/my-scene/
npm pkg set name=my-scene --prefix apps/my-scene
npm install
npm run build -w my-scene
```

Open the built HTML and try the intended interaction. Preserve the source credit and labels, and show any assumptions you made.

## 3. Compare, fix and repeat

For an existing project, start with its recorded checks. Rebuild when its inputs change.

1. **Check the current build.** Measure geometry in a model test. Exercise selection, motion and view changes in a browser. For a starter copy, run `npm test -w my-scene` and `npm run test:e2e -w my-scene`. The browser suite requires Chrome. For a recipe, run the checks recorded for that image. Record the build identity with the results.
2. **Get an independent reading.** Give a fresh agent session or a second person only the source image, the goal and that built page. Ask them to try the interaction and record which landmarks matter, including anything missing. Then reveal the checks. Keep their first observation alongside their per-check reading.
3. **Decide what to fix.** If the page misses an agreed expectation, record the action, expected and observed values, and capture the figure beside the matching view. Repair the recipe, model, interaction or test responsible. If either reading disputes the expected result, finish reviewing the other checks, preserve the readings and ask the author before editing. Record any essential relationship the builder overlooked.
4. **Rebuild and verify.** Open the new HTML at the same pose, rerun all checks, and get an independent reading of that build. Pause if no repair was made or the third unsuccessful verification attempt is reached. Pauses for missing evidence or disputes do not consume an attempt.

## 4. Deliver the verified experience

Open the final HTML from disk with the network disabled. Exercise the main control, switch views, and check the readable fallback when WebGL is unavailable. Finish when every source check and the reviewer agree on the same build. Report the page path, editable inputs and assumptions. List build, model tests, browser tests and review separately, with missing or disputed evidence visible.
