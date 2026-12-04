# Design Document

## Overview

Page 3 provides a simple check a reader can make by eye. The arrow leads from the witch’s hat to the stud on her head. Pause the model after placement and orbit behind it. A hat that floats above the stud or sits on the skeleton is wrong, even if playback ended at the correct step. [Original booklet, page 3](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf#page=3)

## Architecture

Brick uses the [Unfold Kit helpers](../unfold-kit/design.md) for the 3D scene, navigation, picking and offline bundle. The app owns the CAD parts, their connections, assembly order and optional booklet reader. The build embeds a locally supplied booklet only after checking its revision.

## Components and Interfaces

The source map links regions of a printed page to pieces. Page plans choose which pieces to show and when. Playback moves a selected instance to its assembled position. The camera reset reframes the current subject in Explore and returns to the booklet framing in Read & Build. [Source map](../../../apps/Brick-Assembly-Studio/src/manual-map.js) · [Page plans](../../../apps/Brick-Assembly-Studio/src/page-assembly.js) · [App controls](../../../apps/Brick-Assembly-Studio/src/app.js)

## Data Models

Each physical piece has an instance ID, even when several pieces share a catalog number. Selection, page mapping and playback refer to that ID. The reader’s state includes the piece, page or step, and progress within the placement.

## Testing Strategy

| Source or input | Reader action | What would expose an error? |
| --- | --- | --- |
| The piece the reader picked in Explore | Use **Show placement**, then orbit | A different copy moves or selection jumps when the camera turns. |
| Page 3, hat arrow and head stud | Replay the hat and pause at the seated pose | A gap or offset between the hat socket and head stud. Read these positions from the assembled meshes. Take the expected contact from the booklet. |
| The completed step on the printed page | Stop at the end of the step | A piece first introduced in the following step is already present. |

The model tests cover contact and assembly order. The browser suite selects its clean-checkout or booklet path according to the built page. Record which path ran. [Model checks](../../../apps/Brick-Assembly-Studio/test/model.test.js) · [Browser entry point](../../../apps/Brick-Assembly-Studio/test/checkout.mjs)
