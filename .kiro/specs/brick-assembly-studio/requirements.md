# Requirements Document

## Introduction

**Where does this particular brick fit, and what is already in place when it arrives?** In Brick Assembly Studio, choose **Explore**, select a visible piece and click **Show placement**. With the original booklet installed, readers can also follow the printed steps of LEGO *Trick or Treat*, set 40122. [Booklet and setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

## Requirements

### Requirement 1: Follow one piece

#### Acceptance Criteria

1. A reader can select a physical piece in the model and replay its placement using the included assets. Earlier pieces provide context while the selected piece moves into place.
2. Identical pieces remain individually selectable. Orbiting preserves the selected instance and assembly progress. Clearing the selection returns to the whole model.

### Requirement 2: Compare a printed step with the model

#### Acceptance Criteria

1. With the matching original booklet installed, **Read & Build** links printed steps and tray selections to their piece instances. Readers can pause and inspect the step from another angle.
2. For example, page 3 shows the witch’s hat fitting onto her head. Replaying that placement should end with the hat seated on the head. The printed connection establishes the final position. The animated approach and its timing are illustrative.
3. With the booklet absent, **Explore → Show placement** still works. The page offers a link to the original instructions. Printed-step verification identifies which source revision was used.
