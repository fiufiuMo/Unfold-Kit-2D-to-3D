# Design Document

## Overview

The reader compares panels (b) and (c) while holding the target fixed. The third dimension gives a new view of the same planar motion. [Figure 1](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK)

## Architecture

IK uses the [Unfold Kit helpers](../unfold-kit/design.md) for the scene, camera, input and offline bundle. Its own page supplies the starting pose, draggable target, branch buttons and angle annotations.

## Components and Interfaces

The planar solver computes the joint angles. The app connects each solution to its panel and draws the links. The extension carries the study state from the side panel to the pop-out. [Solver](../../../apps/Obsidian-IK-Explorer/src/kinematics.js) · [App](../../../apps/Obsidian-IK-Explorer/src/app.js) · [Session state](../../../apps/Obsidian-IK-Explorer/src/session.js)

## Data Models

Keep the target, link lengths, chosen solution and pose together. Store camera orientation separately so orbiting preserves the answer.

## Testing Strategy

| Source or input | Reader action | What would expose an error? |
| --- | --- | --- |
| The entered target and lengths, and the shared tip position in Figure 1(b,c) | Choose A and B for the same reachable target | Reconstruct the tip from each displayed pair of joint angles and link lengths. A tip outside the tolerance allowed by display rounding misses the target. |
| In Figure 1(b) the elbow is below the line from shoulder to target. In (c) it is above. | Compare A with (b), then B with (c), using the figure’s target and schematic view | Reversed bends reveal swapped labels, even if both tips reach the target. |
| The reader’s chosen pose | Switch to 3D, expand the side panel, then pop out | A changed target, solution or joint angle reveals lost state. |

Recompute the endpoint in the check independently of the solver’s residual. For the visual check, have the reviewer record the bend in the textbook before revealing the app’s panel mapping. [Browser checks](../../../apps/Obsidian-IK-Explorer/test/browser.mjs)
