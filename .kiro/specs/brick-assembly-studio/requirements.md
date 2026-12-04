# Requirements Document

## Introduction

**Where does this particular brick fit, and what is already in place when it arrives?** In Brick Assembly Studio, choose **Explore**, select a visible piece and click **Show placement**. With the original booklet installed, readers can also follow the printed steps of LEGO *Trick or Treat*, set 40122. [Booklet and setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

## Glossary

- A **piece instance** is one physical piece in the model. Copies with the same **element number** have distinct instance IDs.
- **Explore** is the workspace for selecting a piece and replaying its placement in the model.
- **Read & Build** shows the printed instructions alongside the 3D replay.
- The **piece tray** lists the pieces introduced in the current printed step.
- The **matching booklet** is the original LEGO set 40122 booklet revision used to author the page and step mappings.

## Requirements

### Requirement 1: Follow one piece

**User Story:** As a builder, I want to replay the placement of the piece I picked so I can see where it goes and what is already assembled when it arrives.

#### Acceptance Criteria

1. WHEN a builder selects a piece in **Explore** and chooses **Show placement**, THEN the viewer SHALL replay that instance’s placement using the included assets and keep earlier pieces visible for context.
2. The viewer SHALL allow builders to select individual copies of identical pieces. WHEN a builder orbits the model, THEN the viewer SHALL preserve the selected instance and playback progress. WHEN the selection is cleared, THEN the viewer SHALL restore the whole model.

### Requirement 2: Compare a printed step with the model

**User Story:** As a builder following the booklet, I want to replay a printed step and inspect it from another angle so I can identify the right pieces and see how they connect.

#### Acceptance Criteria

1. WHEN the matching booklet is installed, THEN **Read & Build** SHALL link printed steps and tray selections to their piece instances. The viewer SHALL let builders pause and rotate the model, and pieces introduced in later steps SHALL stay hidden at the end of the current step.
2. WHEN a builder replays the witch’s hat placement on page 3, THEN the replay SHALL end with the hat seated on the head stud shown in the booklet. The approach and timing are illustrative.
3. IF the booklet is absent, THEN **Explore → Show placement** SHALL remain usable and the viewer SHALL offer an **Original PDF** link. Printed-step verification SHALL record the booklet revision that was used.
4. IF a locally supplied booklet has a different revision, THEN the build SHALL reject it and identify the expected booklet. IF an embedded booklet or page cannot be opened, THEN the viewer SHALL show a message and direct the builder to **Original PDF**.
5. IF WebGL 2 is unavailable, THEN the viewer SHALL explain why 3D cannot start, keep an available booklet readable and retain the **Original PDF** link.
6. WHEN a builder clicks a printed parts-list entry on pages 4–16 or 18–25, THEN the right-hand tray SHALL select the matching piece in the printed step or substep. On page 4, the two drawn base plates SHALL select distinct instances of the same 4 × 8 plate.
