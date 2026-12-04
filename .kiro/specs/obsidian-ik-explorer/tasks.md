# Implementation Plan: Obsidian IK Explorer

## Overview

Build the interactive Figure 1 study for the standalone page and Chrome extension, then verify both against the textbook and the requirements.

## Tasks

- [x] 1. Implement the planar solver for Figure 1
  - Calculate both sets of shoulder and elbow angles for a target within reach.
  - Handle the merged pose at full reach, targets outside the reachable region and the fully folded family for equal link lengths.
  - _Requirements 1.2, 2.1, 2.3 and 2.4._

- [x] 2. Build the interactive viewer
  - Keep the starting pose fixed while students position the target. Map **Solution A (b)** and **Solution B (c)** to the textbook panels and display the corresponding joint angles.
  - Use Unfold Kit for the viewport, camera and pointer controls. Show the same planar pose in the schematic and 3D assembly. Add adjustable link dimensions, reach feedback, **Reset** and the planar fallback when WebGL 2 is unavailable.
  - _Requirements 1.1–1.5 and 2.1–2.4._

- [x] 3. Package the offline page and Chrome companion
  - Bundle the shared viewer with Unfold Kit. Embed it in the standalone HTML and package it for the Chrome extension.
  - Match Figure 1 to the viewer and show it beside the source. Preserve the study when expanding the panel or opening a new window, and handle unsupported figures and invalid or unavailable state.
  - _Requirements 3.1–3.4._

- [x] 4. Build and run the automated checks
  - From the repository root, run `npm run build -w obsidian-ik-explorer`, `npm test -w obsidian-ik-explorer` and `npm run test:e2e -w obsidian-ik-explorer`. The extension suite uses Chrome for Testing. [Browser prerequisites](../../../unfold-kit/template/README.md#acceptance-checks)
  - Record build, unit test and browser test results separately.

- [x] 5. Verify the standalone study against Figure 1
  - Open `apps/Obsidian-IK-Explorer/dist/index.html` from disk with networking disabled. Select **Start (a)** and move the target. Confirm the starting pose holds and the endpoint and target are distinguishable.
  - Record the bend in panels (b) and (c) before checking the app’s labels. Compare both poses in the schematic at the figure’s target. At one reachable target, reconstruct both endpoints independently from the displayed angles and link lengths. Record the two endpoints, the target and the tolerance from display rounding.
  - Switch to **3D assembly** and rotate the view. Check that the motion stays planar and the target, link lengths and selected pose survive the view change. Change the link lengths and confirm that the viewer labels them as illustrative.
  - Try **Boundary**, **Outside**, a target inside the inner gap, and equal links folded at the shoulder. Verify the reported solutions, then check that **Reset** restores the starting pose and target. With WebGL 2 unavailable, confirm that the planar diagram and target controls still work and the viewer explains the fallback.
  - _Requirements 1.1–1.5, 2.1–2.4 and 3.1._
  - **Closed by user acceptance.** The user manually compared IK Explorer with the 2D Figure 1 image and confirmed that it matches. The user accepted this task and authorized closing it. Only the figure match is covered by that statement. The checks below were not run or recorded by the agent: independent endpoint reconstruction with tolerance, 3D view persistence, illustrative link-length labels, Boundary/Outside/inner-gap/folded cases, Reset, and the WebGL 2 fallback. Automated results from task 4 stand as recorded there.

- [x] 6. Verify the Chrome companion and session handoff
  - Open Figure 1 in the unpacked extension. Move the target, choose B and change the view. Record the target, link lengths, selected solution and angles, then compare them after **Expand** and **New window**. Check that the new window also restores the presentation and camera settings.
  - Select an unsupported image, open a shared view with invalid state, and simulate an unavailable state snapshot. Confirm that the viewer directs the reader to Figure 1, opens the default study, or offers a retry for the respective case.
  - _Requirements 3.1–3.4._
  - **Closed by user acceptance.** The user accepted this task and authorized closing it. Their manual check confirmed the Figure 1 match only. **Chrome session handoff is unverified:** no manual or agent-run record exists for target, link lengths, solution and angles surviving **Expand** and **New window**, or for presentation and camera restoration in the new window. The unsupported-image, invalid-state and unavailable-snapshot checks are also unrecorded. Any coverage from the task 4 extension suite is as recorded there.

## Notes

- Use the same fresh build for the standalone and Chrome companion checks.
- If a check fails, reproduce the mismatch, fix the responsible code, and repeat the check on a fresh build.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5", "6"] }
  ]
}
```
