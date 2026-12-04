# Implementation Plan: Unfold Kit

## Overview

Document the authoring process, verify the Kiro workflow and save hook, then test the process through a repair trial and the two demos.

## Tasks

### Phase 1. Authoring guide

- [x] 1. Document how to build and verify an experience
  - [x] 1.1 Explain when to use the starter, a picture recipe or the shared helpers. Use the two demo specs to show what a reader can investigate. [Requirement 1.1](requirements.md#requirement-1-reuse-the-viewer)
  - [x] 1.2 Document how to turn a source landmark into a check, compare the built page with the figure and verify a repair. [Requirements 2.1–2.3](requirements.md#requirement-2-build-from-the-figure) · [Requirements 3.1–3.4](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Authoring guide](../../../unfold-kit/AUTHORING.md)

### Phase 2. Kiro automation

- [x] 2. Save and verify the [Kiro authoring workflow](../../workflows/unfold-author.workflow.json)
  - [x] 2.1 Start with an image and goal or resume with the checks in an existing spec. Run the app’s build, model and browser commands. [Requirements 2.1–2.3](requirements.md#requirement-2-build-from-the-figure) · [Requirement 3.4](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation)
  - [x] 2.2 Give a fresh reviewer the image, goal and exact HTML. Collect their first observation before revealing the checks. Tie the test and review results to the HTML digest. [Requirements 3.1 and 3.3](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation)
  - [x] 2.3 Exercise start, resume and a rebuild after repair. Verify that a disputed reading preserves both observations and asks the author. Check that a repair with no change or a third failed attempt pauses the workflow, and that waiting for source evidence or a decision spends no attempt. [Requirements 3.2–3.4](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation)

- [x] 3. Verify steering and add the model-test save hook
  - [x] 3.1 In a fresh Kiro session, confirm that the checked-in steering directs the agent to the authoring guide. [Steering](../../steering/unfold-kit.md)
  - [x] 3.2 Configure the hook to run the affected app’s model tests on save. Save a change that causes a known failure and confirm that the hook reports the result and failing test name. Record the Kiro version and observed behavior for each version used to author an experience. [Requirement 3.4](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Save hook](../../hooks/model-tests-on-save.json)

### Phase 3. Verification trials

- [x] 4. Reproduce the IK repair and verify both demos
  - [x] 4.1 In a disposable IK Explorer copy, swap the A and B elbow mappings. Confirm that a reach-only check still passes. Have a fresh reviewer compare the elbow bends with Figure 1 and record the mismatch against that HTML digest. [Requirement 3.1](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Requirement 4.1](requirements.md#requirement-4-demonstrate-that-it-helps)
  - [x] 4.2 Add the bend check, restore the mapping and rebuild. Rerun the checks and review the same target. Keep the before and after results with their HTML paths and digests. [Requirements 3.2–3.3](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Repair trial](design.md#2-source-review-and-repair-trial)
  - [x] 4.3 From a clean checkout, run `npm ci`, `npm run build:template` and `npm test`. Open both demo pages from disk with networking disabled. Check that IK Explorer’s two elbow poses reach the same target and that Brick Assembly Studio’s **Show placement** seats the selected piece. Repeat the repair trial and clean-checkout checks when setup, guidance or the shared viewer changes. [Requirements 1.2–1.3](requirements.md#requirement-1-reuse-the-viewer) · [Demo entry points](../../../README.md#try-the-demonstration-applications)

- [x] 5. Measure authoring on a new figure
  - [x] 5.1 Build and verify an experience from a figure outside the examples. Record time to the first verified build, each correction and who caught it. [Requirement 4.2](requirements.md#requirement-4-demonstrate-that-it-helps)
  - [x] 5.2 For any speed claim, compare runs with and without the workflow. For any token-savings claim, compare total session tokens on the same task with and without the prebuilt viewer. [Requirement 4.2](requirements.md#requirement-4-demonstrate-that-it-helps)

## Notes

### Kiro CLI 3.8.1 verification

- **Workflow** — A startup trial created a spec from an enclosure drawing and goal. In the resume trial (`wf_33ddbd2a679f0dd2`), a fresh reviewer found that the Board label selected a part named “Floor panel.” The workflow repaired the label, added a model check and rebuilt. The new digest passed all four model tests, the browser suite and the independent review. An offline Chrome check confirmed that Cover, Case and Board each selected the matching part with and without WebGL.
- **Pauses** — The startup trial paused when it had no repair to make. A control-flow probe paused after the third failed review. A second probe reported both source readings, waited for an author decision and resumed the same attempt.
- **Steering and hook** — A fresh V3 session loaded the steering and read the authoring guide. A Kiro edit in a disposable app triggered the hook. It ran that workspace’s tests, exited with status 1 and named the deliberately failing test, `phase 2 save hook probe`.

**Checkpoint** — A fresh Kiro session loads the guide, can resume verification and reports a failing model test on save.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2", "3.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["4.2"] },
    { "id": 7, "tasks": ["4.3"] },
    { "id": 8, "tasks": ["5.1"] },
    { "id": 9, "tasks": ["5.2"] }
  ]
}
```
