# Implementation Plan: Brick Assembly Studio

## Overview

Build the 3D assembly viewer and verify both ways to use it. Test Explore in a clean checkout, then test the linked steps with the matching original booklet.

## Tasks

- [x] 1. Build the CAD assembly and assign piece IDs
  - Build the house, tree and figures from the included CAD assets. Store each piece’s assembled position and give each physical copy its own instance ID.
  - _Requirements: 1.1, 1.2, 2.2_
  - [x] 1.1 Check inventory and connections in the model tests
    - Check the piece counts, unique instance IDs and seated connections, including the witch’s hat on the head stud.
    - _Requirements: 1.2, 2.2_

- [x] 2. Implement Explore selection and placement replay
  - Use Unfold Kit for picking, camera controls and rendering. Use the selected instance ID to replay the piece in context and return to the whole assembly when selection is cleared.
  - _Requirements: 1.1, 1.2_
  - [x] 2.1 Cover piece selection and camera changes in browser tests
    - Exercise **Show placement** in the clean build and check that the selected piece stays selected. Check that the selection pointer follows camera changes in the booklet build.
    - _Requirements: 1.1, 1.2, 2.1, 2.3_

- [x] 3. Author the booklet page plans and placement sequences
  - Define the pieces already assembled, the movements that belong to each printed step, and the page’s camera preset. Preserve completed subassemblies when they move as a group.
  - _Requirements: 2.1, 2.2_
  - [x] 3.1 Check page plans and printed step boundaries in the model tests
    - Sample all 28 page plans. Check that later pieces stay hidden at the end of a step and that page 13 keeps the pillar placements separate across steps 15 and 16.
    - _Requirements: 2.1, 2.2_

- [x] 4. Connect the booklet and piece tray to the model
  - Render the matching PDF in **Read & Build**. Link printed regions, step controls and tray choices to the relevant page plans and piece IDs.
  - _Requirements: 2.1_
  - [x] 4.1 Cover linked selections and playback in browser tests
    - Exercise page changes, printed step selection, tray highlighting, pause, and replay against the embedded booklet.
    - _Requirements: 2.1_

- [x] 5. Package the offline HTML and validate the booklet revision
  - Bundle the viewer with Unfold Kit. Embed the optional booklet only when its checksum matches the revision used to author the page mappings.
  - _Requirements: 2.3, 2.4_

- [x] 6. Handle unavailable booklet and rendering features
  - Keep the original PDF link available when the booklet is missing or unreadable. Explain when the browser cannot start the 3D view and keep the embedded booklet readable when it is available.
  - _Requirements: 2.3, 2.4, 2.5_
  - [x] 6.1 Cover booklet and WebGL fallbacks in browser tests
    - Exercise missing and unreadable embedded PDFs and WebGL failure. Check that the available reading options still work.
    - _Requirements: 2.3, 2.4, 2.5_

- [x] 7. Verify Explore in a clean checkout
  - Build without the booklet and open `apps/Brick-Assembly-Studio/dist/index.html` from disk. Confirm that the **Original PDF** link is available.
  - Pick one of two identical pieces and use **Show placement**. Confirm the selected copy moves while earlier pieces stay visible. Pause and orbit, then confirm that the selection and playback position are preserved. Clear the selection to return to the whole model.
  - Run the browser suite against the build without an embedded booklet and record the result.
  - _Requirements: 1.1, 1.2, 2.3_

- [x] 8. Verify linked instructions on page 13
  - Build with the original booklet and open page 13. In House step 15, select the pieces in the tray and turn the model to check that the left pillar uses the white 1 × 1 behind the brown side-stud brick, the right pillar uses the white 1 × 2, and the purple plate attaches to the front-facing side stud.
  - Run the browser suite against the booklet build and record the result.
  - _Requirements: 2.1, 2.3_

- [x] 9. Verify the final connection and the step boundary
  - Pause at the end of House step 15 on page 13 and confirm that step 16’s cap pieces are still hidden.
  - Replay the hat placement on page 3 and confirm that the socket seats on the stud shown in the illustration. Record the booklet revision, page and pose used for the comparison.
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 10. Verify the booklet and rendering fallbacks
  - Check the unreadable-PDF and WebGL fallback results from the booklet browser suite. In a separate checkout, build with a mismatched local booklet and confirm the error identifies the expected revision.
  - _Requirements: 2.4, 2.5_

- [x] 11. Record the final verification results
  - Run the model tests and record the result alongside the clean-build and booklet-build browser results and the manual source comparisons.
  - Include the HTML path used for each build, the booklet revision where applicable, and any checks still open.
  - **Verified results.** All 20 model tests, both browser suites and the source comparisons passed. The local report at `output/brick-verification.wd6G3B/verification.md` records both HTML builds, the booklet revision, screenshots and test logs.

## Notes

- From the repository root, run `npm run build -w brick-assembly-studio` and `npm run test:e2e -w brick-assembly-studio` for each build configuration. Run the model suite with `npm test -w brick-assembly-studio`. [Booklet setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)
- Both builds write `dist/index.html`. Use separate checkouts if running the clean-build and booklet-build checks in parallel.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["3.1"] },
    { "id": 2, "tasks": ["5"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["6.1"] },
    { "id": 6, "tasks": ["7", "8"] },
    { "id": 7, "tasks": ["9", "10"] },
    { "id": 8, "tasks": ["11"] }
  ]
}
```
