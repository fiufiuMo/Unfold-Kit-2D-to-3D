# Requirements Document

## Introduction

Unfold Kit helps people and coding agents turn a 2D image into an interactive 3D experience in two ways.

1. **Reuse the 3D interaction code.** The kit supplies camera controls, part selection and offline HTML packaging. An agent can use those pieces in each app and spend its time and tokens on the shapes, labels and behavior specific to the image. [Kit interface](../../../unfold-kit/README.md)
2. **Check the result against the source and repair it.** Start with what someone should be able to do. Derive an expected result from the image, build the scene, and have a fresh reviewer try it. If the model is wrong, fix it, rebuild and check the same interaction again. [Authoring guide](../../../unfold-kit/AUTHORING.md)

The two demos show different reasons to use 3D. IK Explorer lets someone move the target in a textbook diagram and see two arm poses reach it. Brick Assembly Studio lets someone replay an instruction and look behind a piece to see where it attaches. The same approach could help someone explore a leaf cross-section or follow a furniture assembly drawing. [IK Explorer](../obsidian-ik-explorer/requirements.md) · [Brick Assembly Studio](../brick-assembly-studio/requirements.md)

## Glossary

- **Page starter** — An editable page with part selection, progress controls and camera presets.
- **Picture recipe** — JSON annotations for a supported image, such as rectangular footprints or the three joints of a two-link arm.
- **Source check** — A reader action, an expected result grounded in the source or reader’s input, and a way to verify it.
- **Verified build** — A standalone HTML file identified by its digest, with passing source checks and agreement from an independent reviewer.

## Requirements

### Requirement 1: Reuse the viewer

**User Story:** As an author, I want to reuse the viewer and build tools so I can focus on what the image shows and how readers explore it.

#### Acceptance Criteria

1. The kit SHALL accept app-specific geometry and interactions through the page starter or shared helpers. WHEN a supported picture recipe fits, the picture builder SHALL use it to populate the starter’s page template.
2. WHEN a reader selects a part in the drawing, controls or model, each available representation SHALL resolve to the same part. Camera changes SHALL preserve the current task, including selection and progress. The starter SHALL support keyboard controls and reduced motion. Its reset SHALL clear selection and progress, restore the assembled pose and return to the default view. A custom app SHALL define its own reset behavior.
3. WHEN opened from disk with networking disabled, the standalone HTML SHALL support the main interaction. IF WebGL is unavailable, the source and task readout SHALL remain usable and the page SHALL explain how to restore the 3D view.
4. Domain rules SHALL stay in the app. A new shared module SHALL require evidence that two existing consumers need the same behavior.

### Requirement 2: Build from the figure

**User Story:** As an author, I want to turn an image and a question or action into checks so I know what the scene needs to show.

#### Acceptance Criteria

1. GIVEN an image and a goal, the author SHALL record the intended interaction, source landmarks and units, what depth represents and why the chosen build route fits.
2. Each source check SHALL specify an action, an expected result and how to verify it, including a tolerance when the display rounds a measurement. The expected result SHALL come from the figure or the reader’s input, using a label or measurement where available. The page SHALL credit the source and identify inferred details.
3. IF two readings would change the answer or essential evidence is missing, the authoring process SHALL pause for clarification before building. An illustrative detail can proceed as a stated assumption with a check for the behavior the page promises.

### Requirement 3: Catch and repair a wrong interpretation

**User Story:** As an author, I want an independent reviewer to try the built page against the source so I can catch errors my tests miss.

#### Acceptance Criteria

1. WHEN review starts, a fresh reviewer SHALL receive the image, goal and exact built HTML. They SHALL record their first observation, including any overlooked landmark, before seeing the builder’s checks.
2. WHEN the page differs from an agreed expectation, the author SHALL reproduce the mismatch at the same pose or step, fix the responsible file, rebuild and repeat the checks and review. IF either reviewer reading conflicts with the expected result, the authoring process SHALL preserve the differing readings with their source locations and ask the author to resolve the dispute.
3. Verification SHALL pass only when all source checks pass and the reviewer agrees on the same HTML digest. The delivery report SHALL give the HTML path and assumptions, list build, model, browser and review results separately, and identify any checks that did not run.
4. The authoring guide and saved Kiro workflow SHALL support new and resumed projects. Verification SHALL pause if a repair makes no change or the third attempt fails. Waiting for evidence or a source decision SHALL consume no attempt. The file-save hook SHALL run the affected app’s model tests and report the result and any failing test names.

### Requirement 4: Demonstrate that it helps

**User Story:** As a maintainer, I want to see what the workflow catches and measure what it saves so I can evaluate it on a new figure.

#### Acceptance Criteria

1. The repair trial SHALL show an error a passing test missed, the reviewer’s observation, the repair and the result on the rebuilt page.
2. For a figure outside the examples, the trial SHALL record the time to the first verified build, each correction and who caught it. A speed claim SHALL compare runs with and without the workflow. A token-savings claim SHALL compare total session tokens for the same task with and without the prebuilt viewer.
