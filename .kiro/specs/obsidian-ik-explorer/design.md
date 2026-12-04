# Design Document: Obsidian IK Explorer

## Overview

For the Obsidian IK Explorer demo, I chose a textbook diagram of Inverse Kinematics, which explains the mathematical process of working backward from a goal to figure out how a body or robot needs to move to get there. [Figure 1 in Kris Hauser’s *Robotic Systems*](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK). Inverse Kinematics is an ideal example for this use case because it is fundamentally about spatial relationships, physical constraints, and trade-offs that are difficult to grasp from formulas and static 2D drawings alone. Transforming this diagram into an interactive 3D exploration lets users manipulate the target in real time, immediately building intuition for reach boundaries, joint limits, and multiple valid solutions.

The idea came from the interactive graphs in my professor’s textbook. Changing a value and watching the result update immediately helped me grasp concepts faster. However, most textbooks only have static 2D graphs complementing the text. I often needs to look up many videos to see the more visual intuitions.  That inspired this use case: turning static 2D figures into interactive 3D explorations so students can inspect concepts from any angle.

## Architecture

### High-Level Architecture

```mermaid
flowchart TD
  Standalone["Standalone HTML<br/>Open from disk"] --> Input
  Chrome["Chrome side panel<br/>Open from Figure 1"] --> Input

  subgraph Viewer["Shared Figure 1 viewer"]
    Input["Set the target and link lengths"] --> Solver["Explorer’s planar solver"]
    Solver -->|Reach status and joint angles| Presentation["Show the selected pose in 2D or 3D"]
    Presentation -.->|Uses| Kit["Unfold Kit library<br/>Viewport, camera and pointer helpers"]
  end
```

### Unfold Kit Integration

- **In the shared viewer.** `app.js` uses `createExplanationScene()` to set up the viewport and render loop. It uses the kit’s camera helpers to orbit, pan and frame the arm, `projectPoint()` to position annotations on screen, and `rayFromPointer()` to project the pointer into the scene. The Explorer intersects that ray with the arm’s plane to move the red target. The arm geometry, inverse kinematics and Figure 1 pose mapping live in the Explorer. [Viewer application](../../../apps/Obsidian-IK-Explorer/src/app.js) · [Unfold Kit design](../unfold-kit/design.md)
- **At build time.** `build.mjs` calls the kit’s `bundleScript()` once to bundle the shared viewer. The Explorer embeds that bundle in the standalone HTML and writes it as a separate script for the Chrome extension. [Explorer build](../../../apps/Obsidian-IK-Explorer/build.mjs) · [Kit script bundler](../../../unfold-kit/template/build.mjs)

### Component Interaction Flow

1. **Open the study.** The standalone HTML loads Figure 1 directly. The extension matches the selected textbook figure to the same study and loads it in the side panel.
2. **Set the target.** Dragging the red marker or editing the coordinates updates the target in the arm’s plane. The solver returns the reachable poses.
3. **Choose a pose.** The application maps the solutions to panels (b) and (c), then updates the arm and its angle annotations. **Start (a)** holds the initial arm pose while the reader positions the target.
4. **Inspect the model.** The schematic and 3D assembly use the same joint angles. Camera changes update how the arm is seen.
5. **Open a new window.** The side panel requests the current state from the viewer. The new window restores it from a URL fragment.

## Components and Interfaces

### 1. Explorer Application

**Responsibilities**

- Manage the target, link lengths and pose selection, and label each pose with its textbook panel.
- Use `setTarget()` and `solve()` to update the pose controls and readouts. Use `chooseView()` to switch between the schematic and 3D assembly. [Application](../../../apps/Obsidian-IK-Explorer/src/app.js)

### 2. Planar Solver

**Key functions**

- `solvePlanar(a, b, u, v, freeShoulder)` calculates the joint angles and classifies reach for a target relative to the shoulder.
- `solveFigure(target, lengths, freeShoulder)` maps the planar result to the viewer’s coordinates and assigns solution keys. `forward(pose, lengths)` calculates the endpoint for a given pose. [Kinematics](../../../apps/Obsidian-IK-Explorer/src/kinematics.js) · [Figure adapter](../../../apps/Obsidian-IK-Explorer/src/session.js)

### 3. Arm Model and Viewer

**Responsibilities**

- `buildModel({ h, a, b })` constructs the articulated arm. Its `update(pose, solid)` method applies joint angles and the current presentation.
- Unfold Kit supplies the Three.js scene, camera controls, and pointer projection. The app draws the schematic, target and angle annotations. [Arm model](../../../apps/Obsidian-IK-Explorer/src/model.js) · [Unfold Kit design](../unfold-kit/design.md)

### 4. Chrome Companion

**Responsibilities**

- `linkedFigure(source)` matches the chapter and image URLs to Figure 1. The side panel shows the original image and loads the linked explorer in an iframe.
- **Expand** changes the layout of the current viewer. **New window** requests and validates a state snapshot before opening the pop-out. [Source matching](../../../apps/Obsidian-IK-Explorer/extension/source.js) · [Side panel](../../../apps/Obsidian-IK-Explorer/extension/panel.js)

## Data Models

### Study State

| Field | Meaning |
| --- | --- |
| `target` | Viewer coordinates `[x, y, z]`. In Figure 1, `y` is always zero. |
| `lengths` | The shoulder height `h` and the first and second link lengths `a` and `b`, in illustrative units. |
| `starting`, `key` | Whether **Start (a)** is active and which solver branch is selected. `front-1` maps to **Solution A (b)** and `front-0` maps to **Solution B (c)**. |
| `pose` | The displayed joint angles `[yaw, shoulder, elbow]` in radians. Figure 1 fixes yaw at zero. |

### View and Shared State

View fields track the camera orientation, zoom and pan, along with the schematic or 3D presentation and overlay settings. A shared snapshot includes the study and view fields so the pop-out can restore both. `validateState()` checks the fields before transfer. `stateFromHash()` decodes and validates the snapshot on load. [State validation](../../../apps/Obsidian-IK-Explorer/src/session.js)

## Correctness Properties

### Property 1: Start holds the pose

Changing the destination in **Start (a)** leaves the arm at its initial angles. The endpoint and target are shown separately.

**Validates: Requirements 1.1** · [Recreate the three panels](requirements.md#requirement-1-recreate-the-three-panels)

### Property 2: Both poses reach the same point

For an interior reachable target, the tip reaches that target in both poses. At the figure’s target, the elbow is below the shoulder-to-target line in A and above it in B, as in panels (b) and (c).

**Validates: Requirements 1.2** · [Recreate the three panels](requirements.md#requirement-1-recreate-the-three-panels)

### Property 3: The solution count changes at full reach

At a distance equal to the sum of the two link lengths, the two poses merge into one straight arm. Beyond that distance, the target is out of reach and the solution buttons are disabled.

**Validates: Requirements 2.1** · [Explore the limits](requirements.md#requirement-2-explore-the-limits)

### Property 4: The study survives a change of view

Switching between 2D and 3D preserves the target, selected solution and link lengths. Both joints still rotate in one plane. **Reset** restores the initial pose and target.

**Validates: Requirements 1.3, 2.2** · [Recreate the three panels](requirements.md#requirement-1-recreate-the-three-panels) · [Explore the limits](requirements.md#requirement-2-explore-the-limits)

### Property 5: The companion opens the right study and carries the pose forward

The offline HTML and the Chrome companion both open Figure 1. Expanding the side panel or opening the pop-out preserves the target, selected solution and joint angles.

**Validates: Requirements 3.1, 3.2** · [Read beside the source](requirements.md#requirement-3-read-beside-the-source)

## Error Handling

- **Unreachable target.** The viewer explains whether the target is beyond full reach or inside the inner gap and disables the solution choices.
- **Unsupported figure.** The side panel explains that a prepared study is unavailable and directs the reader to Figure 1.
- **Invalid or unavailable state.** A malformed shared URL opens the default study and shows a message. If the side panel cannot get a snapshot, it reports the error and re-enables **New window**.
- **WebGL 2 unavailable.** The viewer reports the 3D initialization failure. The planar diagrams and target controls remain available.

## Testing Strategy

### Unit Testing

- Check that both planar branches reach the target and handle the reach boundary, the inner gap and a fully folded arm. [Kinematics tests](../../../apps/Obsidian-IK-Explorer/test/kinematics.test.js) · [Figure 1 and session tests](../../../apps/Obsidian-IK-Explorer/test/source.test.js)
- Check the 2D and 3D transition endpoints and continuity when reversing a transition. [Transition tests](../../../apps/Obsidian-IK-Explorer/test/transition.test.js)

### Integration Testing

- Open the built HTML, choose each solution and check the readouts, view changes and reach presets.
- Select Figure 1 in Chrome, choose B, expand the side panel and open the pop-out. Compare the target, angles and selection before and after. [Browser checks](../../../apps/Obsidian-IK-Explorer/test/browser.mjs)

### Manual Testing

| Check | How to verify |
| --- | --- |
| Both tips reach the target | Reconstruct the endpoint from each displayed pair of joint angles and the link lengths. Compare with the entered target using the tolerance allowed by display rounding, independently of the solver’s residual. |
| The labels match the textbook | Record the direction of each elbow bend in panels (b) and (c) before revealing the app’s mapping. Compare with A and B in the schematic at the figure’s target. |

## Implementation Notes

### Technology Stack

- JavaScript, HTML and CSS for the viewer, with Three.js and Unfold Kit for the scene and camera.
- Chrome Manifest V3 for the companion. Node’s test runner covers the solver and state, and Playwright drives the browser checks.

### Build Outputs

The build embeds the viewer code and styles in `apps/Obsidian-IK-Explorer/dist/index.html` for offline use. It also writes the viewer script and stylesheet separately for the unpacked Chrome extension. [Build script](../../../apps/Obsidian-IK-Explorer/build.mjs)

### Coordinate System

The arm moves in the viewer’s `x–z` plane, with the shoulder at `[0, 0, h]`. The Figure 1 adapter passes `(x, h - z)` to the planar solver. The 3D view changes the camera and the presentation while the solver keeps the target and joint motion in that plane.
