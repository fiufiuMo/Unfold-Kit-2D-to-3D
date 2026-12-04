# Requirements Document

## Introduction

Unfold Kit helps people and coding agents turn a 2D image into an interactive 3D experience in two ways.

1. **Reuse the 3D interaction code.** The kit supplies camera controls, part selection and offline HTML packaging. An agent can use those pieces in each app and spend its time and tokens on the shapes, labels and behavior specific to the image. [Kit interface](../../../unfold-kit/README.md)
2. **Check the result against the source and repair it.** Start with what someone should be able to do. Derive an expected result from the image, build the scene, and have a fresh reviewer try it. If the model is wrong, fix it, rebuild and check the same interaction again. [Authoring guide](../../../unfold-kit/AUTHORING.md)

The two demos show different reasons to use 3D. IK Explorer lets someone move the target in a textbook diagram and see two arm poses reach it. Brick Assembly Studio lets someone replay an instruction and look behind a piece to see where it attaches. The same approach could help someone explore a leaf cross-section or follow a furniture assembly drawing. [IK Explorer](../obsidian-ik-explorer/requirements.md) · [Brick Assembly Studio](../brick-assembly-studio/requirements.md)

## Requirements

### Requirement 1: Reuse the viewer

#### Acceptance Criteria

1. Authors can supply their own geometry and interactions through the page starter or build a custom interface with the kit helpers. When an existing picture recipe fits, authors can use it to populate the starter’s page template.
2. Selection identifies the same item wherever it appears. Camera changes preserve the reader’s task. The starter provides keyboard controls, reduced motion and a reset that clears selection and progress, restores the assembled pose and returns to the default view. A custom interface defines its own reset.
3. Each experience opens from disk as one offline HTML page. When 3D is unavailable, people can still use the source material and task readout. The page explains how to restore the 3D view.
4. Keep domain rules in the app. A proposed shared module needs evidence that two existing consumers have the same unmet need before it enters the kit.

### Requirement 2: Build from the figure

#### Acceptance Criteria

1. An image and a goal are enough to start. The goal can be a question to explore or an action to perform. Before building, record the intended interaction, the source landmarks and units, what depth means and why the chosen route fits.
2. Derive each expected result from the figure or the reader’s input. Prefer a measurement or label when available. Credit the source and identify inferred details on the page.
3. Ask the author before building if two readings change the answer or essential evidence is missing. An illustrative detail can proceed as a stated assumption with a check of the promised behavior.

### Requirement 3: Catch and repair a wrong interpretation

#### Acceptance Criteria

1. A fresh reviewer first receives the image, goal and built page. They record what they see before reading the builder’s checks. They can flag an overlooked landmark as well as a wrong one.
2. If the page differs from an agreed reading, reproduce the mismatch, repair the file responsible, rebuild and rerun all checks. If either reviewer reading contradicts the expected result, preserve both readings with their source locations and ask the author to resolve it.
3. Finish when every source check passes and the reviewer agrees on the same build. Report the HTML path, assumptions, and build, model, browser and review results separately. Identify anything that did not run.
4. Provide the procedure in the authoring guide and as a saved Kiro workflow. Bound retries, support resuming an existing project, and run the affected app’s model test on save.

### Requirement 4: Demonstrate that it helps

#### Acceptance Criteria

1. Show one mistake a passing test missed, the reviewer’s observation, the repair and the result on the rebuilt page.
2. On a held-out figure, record time to the first verified build, corrections and who caught each one. To claim the workflow speeds up authoring, compare runs with and without it. To claim viewer reuse saves tokens, compare total session tokens for the same task with and without the prebuilt viewer.
