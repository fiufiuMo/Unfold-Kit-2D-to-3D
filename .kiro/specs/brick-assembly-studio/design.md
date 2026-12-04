# Design Document

## Overview

Brick Assembly Studio is an interactive 3D assembly guide for LEGO *Trick or Treat* (set 40122), built with Unfold Kit. It lets builders pick a piece, replay its placement, and turn the model to see how it attaches to the parts already assembled. With the original booklet added, builders can follow the printed steps alongside the model. In House step 15 on page 13, the left pillar uses a white 1 × 1 brick behind a brown brick with a side stud. The right pillar uses a white 1 × 2 brick. Builders can replay the step and turn the model to compare the two pillars and see how the purple round plate attaches to the front-facing side stud. [Original booklet, page 13](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf#page=13) · [Demo and booklet setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

I chose LEGO to demonstrate how interactive 3D guides improve on flat 2D manuals because brick building shares the exact spatial challenges of assembling furniture, machinery, or large, complex sets. Although Trick or Treat is a compact set, it highlights how rotating the model, isolating parts, and replaying connections in 3D solves the same orientation and alignment headaches found in much bigger, real-world builds.

## Architecture

### High-Level Architecture

```mermaid
flowchart TD
  Explore["Explore<br/>Pick a piece in the model"] --> Workspace
  Read["Read & Build<br/>Follow the booklet"] --> Reader

  subgraph Studio["Brick Assembly Studio"]
    Reader["PDF reader and source mapping"] --> Workspace["Selection and playback state"]
    Workspace --> Playback["Sample the assembly sequence or page plan"]
    Playback --> Model["Brick model<br/>Apply visibility and part positions"]
    Model -.->|Rendered with| Kit["Unfold Kit viewport<br/>Camera, input, and rendering"]
  end
```

### Component Responsibilities

1. **Workspace controller.** Manages Explore and Read & Build, including the active piece, playback position and camera view.
2. **Booklet reader.** Renders the matching manual and connects printed steps and tray selections to the model.
3. **Assembly playback.** Uses a piece sequence in Explore or a page plan in Read & Build to determine which pieces are visible and where to draw them.
4. **Brick model.** Builds the CAD parts and keeps each piece’s identity, position and connection in the assembly.
5. **Unfold Kit.** Provides the viewport, camera controls, picking and script bundler that the app uses for both modes. [Unfold Kit design](../unfold-kit/design.md)

## Components and Interfaces

### Workspace Controller

`selectSection(id, partId)` selects a section or a particular piece in Explore. `selectPagePiece(id)` selects an instance on the active booklet page. The camera reset reframes the current subject in Explore and returns to the booklet framing in Read & Build. [App controls](../../../apps/Brick-Assembly-Studio/src/app.js)

### Assembly Playback

- `sequence(parts, section)` orders the whole build or a chosen section. `sampleBuild(parts, progress)` identifies the current piece and how far it has moved. [Assembly sequence](../../../apps/Brick-Assembly-Studio/src/lesson.js)
- `createPagePlans(parts)` defines the starting pieces, actions and camera preset for each page. `samplePage(plan, progress)` returns the visible piece IDs and their placement offsets. An action can move a single piece or a group such as the completed door. [Page plans](../../../apps/Brick-Assembly-Studio/src/page-assembly.js)

### Booklet Reader and Piece Tray

`createManualReader({ page, onPage, onRegion })` renders the PDF, reports page changes and sends the controller the selected region. The source map links authored regions to step numbers and piece IDs. `createPieceGuide(parts)` groups instances by the instruction where they first appear so a later move of a subassembly does not count its pieces again. [PDF reader](../../../apps/Brick-Assembly-Studio/src/manual.js) · [Source map](../../../apps/Brick-Assembly-Studio/src/manual-map.js) · [Piece guide](../../../apps/Brick-Assembly-Studio/src/piece-guide.js)

### Brick Model and Viewport

`buildModel()` returns the scene root, parts, section groups and an `update()` method. The controller supplies playback state to `update()` to set part positions and visibility. It uses Unfold Kit’s `createExplanationScene()` to render the model and `rayFromPointer()` with `pickPart()` to resolve a click to a visible piece. [Brick model](../../../apps/Brick-Assembly-Studio/src/model.js) · [Viewport integration](../../../apps/Brick-Assembly-Studio/src/app.js)

## Data Models

### Piece and Booklet Data

| Record | Key fields |
| --- | --- |
| Piece instance | `id` identifies one physical piece. `element` identifies the catalog entry and can be shared by several pieces. `home` stores the assembled position, and `manual` records the assembly, page and step. |
| Booklet region | `page`, `step` and `rect` locate the marked area. `parts` contains the instance IDs connected to that area. |
| Page plan | `base` lists the pieces in place at the start. `actions` list the piece IDs, start and end offsets, and printed step for each placement. `camera` stores the page’s default view. |

### Workspace State

- **Explore** stores the selected piece, active section, playback scope and progress through the ordered pieces.
- **Read & Build** stores the active page plan, printed step, selected piece and progress through that plan’s actions.
- **Camera** stores orbit angles, zoom and target separately so turning the model preserves the selection and playback position.

## Correctness Properties

### Property 1: Playback follows the selected piece

**Show placement** moves the selected instance into the assembly while keeping earlier pieces in view. Orbiting preserves the selected instance and playback progress, even when several pieces look alike. Clearing the selection restores the whole model.

**Validates: Requirements 1.1, 1.2** · [Follow one piece](requirements.md#requirement-1-follow-one-piece)

### Property 2: The model follows the printed step

With the matching booklet installed, **Read & Build** links the printed step and tray selections to their piece instances. Readers can pause and turn the model. When the step finishes, pieces introduced in later steps stay hidden.

**Validates: Requirements 2.1** · [Compare a printed step with the model](requirements.md#requirement-2-compare-a-printed-step-with-the-model)

### Property 3: The final connection matches the booklet

After replaying the witch’s hat placement on page 3, the hat socket is seated on the head stud. The booklet establishes the final connection. The path and timing of the replay are illustrative.

**Validates: Requirements 2.2** · [Compare a printed step with the model](requirements.md#requirement-2-compare-a-printed-step-with-the-model)

### Property 4: Explore works without the booklet

Without a local booklet, **Explore** still lets the reader select a piece and replay its placement. The reader can open the source separately through **Original PDF**. Printed-step checks record which booklet revision was used.

**Validates: Requirements 2.3** · [Compare a printed step with the model](requirements.md#requirement-2-compare-a-printed-step-with-the-model)

## Error Handling

### Booklet Errors

- **Wrong booklet revision.** The build rejects a locally supplied PDF if its checksum differs from the revision used to author the steps. The error identifies the original booklet to use. [Booklet setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)
- **Unreadable booklet or page.** The reader shows an error and directs the reader to **Original PDF**. The included model remains available in **Explore**.

### Rendering Errors

- **WebGL 2 unavailable.** The viewer explains why it could not start and how to restore the 3D view. An embedded booklet remains readable, and the original PDF link stays available.

## Testing Strategy

### Unit Testing

- Check piece counts, inventory IDs and the mapping from printed steps to piece instances.
- Check modeled connections, including the door hinge and the seated witch’s hat. [Model checks](../../../apps/Brick-Assembly-Studio/test/model.test.js)

### Property-Based Testing

The model suite checks all 28 authored pages at the start, midpoint and end of playback. It checks that pieces have valid positions and that the visible model matches the sampled plan. At printed step boundaries, it checks that the following step’s pieces remain hidden. [Model checks](../../../apps/Brick-Assembly-Studio/test/model.test.js)

### Integration Testing

- **Clean build.** Open the standalone HTML without an embedded booklet. Select a brick in Explore, replay its placement and check that the same piece stays selected.
- **Booklet build.** Open the embedded PDF, change pages or steps, replay placements and verify that tray selection and view changes stay in sync with the model. The browser suite selects the path supported by the built file. Record which path ran. [Browser entry point](../../../apps/Brick-Assembly-Studio/test/checkout.mjs)

### Manual Testing

| Source or input | Reader action | What would expose an error? |
| --- | --- | --- |
| The piece the reader picked in Explore | Use **Show placement**, then orbit | A different copy moves or selection jumps when the camera turns. |
| Page 3, hat arrow and head stud | Replay the hat and pause at the seated pose | A gap or offset between the hat socket and head stud. Read these positions from the assembled meshes. Take the expected contact from the booklet. |
| The completed step on the printed page | Stop at the end of the step | A piece first introduced in the following step is already present. |

## Implementation Notes

### Placement Animation

The model stores each piece’s assembled position. During booklet playback, the app interpolates each action’s placement offset and applies it to that position. Grouped actions carry the component pieces together when a completed subassembly is installed. [Page plans and sampling](../../../apps/Brick-Assembly-Studio/src/page-assembly.js)

### Performance Considerations

- Instances of the same CAD design share mesh geometry. [CAD asset loader](../../../apps/Brick-Assembly-Studio/src/cad.js)
- The PDF reader cancels old render requests when the reader changes the page or zoom. [PDF render loop](../../../apps/Brick-Assembly-Studio/src/manual.js)

### File Structure

```text
apps/Brick-Assembly-Studio/
├── build.mjs                 # Bundles the offline viewer and optional booklet
├── src/
│   ├── app.js                # Workspace controls and viewport integration
│   ├── model.js              # CAD assembly and part transforms
│   ├── lesson.js             # Assembly order and printed-step mapping
│   ├── page-assembly.js      # Page plans and placement sampling
│   ├── manual.js             # PDF reader
│   ├── manual-map.js         # Booklet revision and linked regions
│   └── piece-guide.js        # Piece instances grouped by instruction
├── test/                    # Model and browser checks
└── dist/index.html           # Generated standalone viewer
```
