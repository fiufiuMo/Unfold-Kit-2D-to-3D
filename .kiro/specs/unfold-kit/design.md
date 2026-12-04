# Design Document

## Overview

Unfold Kit turns a 2D image into a 3D experience people can explore. It is built around these two core ideas:

1. **Reuse the 3D interaction layer.** The kit handles rendering, camera controls, part picking, and offline HTML packaging out of the box—saving the agent from regenerating boilerplate on every app and preserving its token budget for image-specific geometry, labels, and behavior. [Kit interface](../../../unfold-kit/README.md)

2. **Verify against the source and iterate.** Start with the user's goal, derive concrete checks from the 2D image, build the scene, and have an independent reviewer test the HTML output against the source. If anything is off, repair the responsible file, rebuild, and re-verify the same interaction. [Authoring guide](../../../unfold-kit/AUTHORING.md) · [Implementation tasks](tasks.md)

## Architecture

```mermaid
flowchart LR
  Source["Image and reader goal"] --> Starter["Page starter (optional picture recipe)"]
  Source --> App["Custom app"]
  Starter --> Kit["Shared viewer and bundler"]
  App --> Kit
  Kit --> HTML["Standalone HTML"]
  HTML --> Verify["Tests and source review"]
  Source --> Verify
```

1. **Choose a route.** Use the starter for part selection, progress controls and view presets. A picture recipe can supply a stack of rectangular parts or a two-link arm. Use the kit helpers directly for custom controls such as IK solution buttons or a booklet timeline. [Starter guide](../../../unfold-kit/starter/README.md) · [Picture recipes](../../../tools/picture/examples/README.md)
2. **Build the page.** The app owns the source mapping, geometry and task state. The kit supplies rendering, camera controls, picking and HTML packaging. [Viewer API](../../../unfold-kit/README.md) · [Reference implementations](../../../unfold-kit/template/README.md)
3. **Verify against the image.** Run model and browser checks, then compare the same build with the source. If the page differs from an agreed reading, repair the responsible file, rebuild and check again. [Authoring guide](../../../unfold-kit/AUTHORING.md#3-compare-fix-and-repeat)

## Components and Interfaces

### 1. Page starter and picture builder

- **Page build** — `buildPage({drawing, studyModule, outputPath})` takes trusted drawing markup and the absolute path to a study module, then writes the standalone HTML.
- **Study module** — Exports `study`, `parts`, `views`, `describeProgress(fraction)` and `buildModel()`. The model supplies motion bounds and applies selection and progress through `update({selected, explode})`. [Starter interface](../../../unfold-kit/starter/README.md#custom-study-interface)
- **Picture builder** — `npm run picture -- path/to/image.png` reads the adjacent JSON recipe and writes `dist/image.html` beside the inputs. Mark footprints in assembly order or mark shoulder, elbow and tip in image pixels. [Recipe format](../../../tools/picture/examples/README.md#build-from-your-own-picture)

### 2. Shared viewer for custom apps

- **Rendering and camera** — Use `createViewport()` for the render loop, `frameCamera()` for orthographic framing and `bindCameraControls()` for input.
- **Selection** — `pickPart()` returns the nearest visible tagged part among the supplied objects. The app uses that ID to update selection and highlight the relevant source or model item.
- **Packaging** — The two reference apps use `bundleScript()` to embed the client code in their HTML builds. [Viewer API](../../../unfold-kit/README.md#interface) · [Reference implementations](../../../unfold-kit/template/README.md#common-code)

### 3. Authoring and review

- **Start or resume** — Derive checks from the image and goal, or load the checks in the existing project spec. Run the app’s own build, model and browser commands.
- **Independent review** — Give a fresh reviewer the image, goal and exact HTML. Capture their first observation before revealing the checks, then record their reading of each check against the same HTML digest.

### 4. Kiro integration

- **Steering** — The checked-in steering file directs the agent to the authoring guide.
- **Workflow and hook** — `unfold-author` builds or resumes a scene and runs a bounded verification loop. After Kiro saves an app file, the hook runs that app’s model tests and reports the result and failing test names. [Workflow](../../workflows/unfold-author.workflow.json) · [Save hook](../../hooks/model-tests-on-save.json) · [Implementation tasks](tasks.md)

## Data Models

### 1. Starter part

- **Identity** — One stable `id` links the source region’s `data-part`, the part list entry and the 3D group’s `userData.part`.
- **Display** — The part entry supplies the reader-facing `name` and `description`. [Starter interface](../../../unfold-kit/starter/README.md#custom-study-interface)

### 2. Source check

- **Evidence** — Record the figure or page, landmark, units and whether the detail is labeled, measured or inferred. State what depth represents when it matters to the result.
- **Expected behavior** — Record the reader’s action, pose or step, expected relationship and how to check it. Include a tolerance for rounded measurements and flag checks that affect the intended interaction.
- **Example** — In IK Figure 1, choose A and B at the same interior target. Compare the two bend directions with panels (b) and (c) and measure the tip position in each pose.

### 3. Verification record

- **Evidence from the run** — Record the HTML path and digest, observed result and the reviewer’s initial and per-check readings. Keep differing readings with their source locations.
- **Outcome** — Use **not run** for a pending check, **passing** for a match, **failing** for a page mismatch, **disputed** for conflicting source readings and **open** for missing evidence.
- **After a rebuild** — Run tests and review again against the new build. Carry unresolved source questions forward.

## Correctness Properties

### Property 1: Selection and camera changes preserve the task

Selecting the same part in the source, controls or 3D model resolves to the same ID wherever those controls exist. Orbiting or changing views preserves the current selection and task state.

**Validates: Requirements 1.2** · [Reuse the viewer](requirements.md#requirement-1-reuse-the-viewer)

### Property 2: Starter reset restores the opening state

From any starter pose, reset clears selection, sets progress to zero, restores the assembled model and returns the camera to its default view.

**Validates: Requirements 1.2** · [Reuse the viewer](requirements.md#requirement-1-reuse-the-viewer)

### Property 3: The delivered page works offline

From disk with networking disabled, the HTML supports the main interaction. If WebGL is unavailable, the source and task readout remain usable and the page explains how to restore 3D.

**Validates: Requirements 1.3** · [Reuse the viewer](requirements.md#requirement-1-reuse-the-viewer)

### Property 4: Expected results trace to evidence

Every expected result comes from a source landmark or the reader’s input. The page credits the source and labels inferred details. If a different reading would change the answer or essential evidence is missing, ask the author before building.

**Validates: Requirements 2.1, 2.2, 2.3** · [Build from the figure](requirements.md#requirement-2-build-from-the-figure)

### Property 5: Verification applies to one build

The reviewer records a first observation before seeing the checks. A build passes when every source check passes and the reviewer agrees on the same HTML digest. The delivery report gives the HTML path, assumptions and separate build, model, browser and review results, including checks that did not run.

**Validates: Requirements 3.1, 3.2, 3.3** · [Catch and repair a wrong interpretation](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation)

### Property 6: Repair follows the agreed source reading

An agreed mismatch triggers a repair, rebuild and fresh verification. A disputed reading preserves both observations and source locations for the author. Verification pauses by the third unsuccessful attempt, and pauses for source evidence or disputes spend no attempt.

**Validates: Requirements 3.2, 3.4** · [Catch and repair a wrong interpretation](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation)

## Error Handling

- **Missing or disputed evidence.** Pause and ask the author when essential evidence is missing or competing source readings change the result. Preserve the observations and source locations. Waiting for evidence or a decision spends no attempt.
- **Failed verification.** Reproduce an agreed mismatch at the same pose or step. Fix the recipe, model, control or test that caused it, then rebuild and check again. Pause and ask the author if a repair makes no change or the third attempt fails. [Authoring guide](../../../unfold-kit/AUTHORING.md#3-compare-fix-and-repeat)

## Testing Strategy

### 1. Model and browser checks

- **Model** — Run `npm test` from the repository root. For an authored scene, measure the relationship recorded in its source check, such as tip-to-target distance or a joint’s seating position.
- **Browser** — Run `npm run test:e2e` after building. Exercise selection, the main control and a view change. For delivery, open the exact HTML from disk with the network disabled and check the fallback with WebGL unavailable.

### 2. Source review and repair trial

1. In a disposable copy of IK Explorer, swap the A and B solution mappings. Use a reach-only check to show that both tips still reach the same interior target.
2. Give a fresh reviewer Figure 1, the goal and the built page. Ask them to compare the elbow bends with panels (b) and (c). Record the mismatch and HTML digest.
3. Add a check for which bend belongs to A and B, restore the mapping and rebuild. Rerun the checks and inspect the same target on the new page. Keep the before and after results. [Requirement 3.2](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Requirement 4.1](requirements.md#requirement-4-demonstrate-that-it-helps)

### 3. Held-out figure

- Use a figure outside the examples. Record time to the first verified build, each correction and who caught it.
- Compare runs with and without the workflow for a speed claim. Compare total session tokens with and without the prebuilt viewer for a token-savings claim. [Requirement 4.2](requirements.md#requirement-4-demonstrate-that-it-helps)
