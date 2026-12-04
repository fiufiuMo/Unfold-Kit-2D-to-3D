# Requirements Document

## Introduction

**How can two elbow poses put the tip of a robot arm on the same target?** Open Obsidian IK Explorer, move the red target within reach, and choose **Solution A** and **Solution B**. Rotate the arm to inspect each pose. Figure 1 in Kris Hauser’s *Robotic Systems* supplies the relationship between the arm, its endpoint and the target. [Original figure and caption](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK)

## Requirements

### Requirement 1: Recreate the three panels

#### Acceptance Criteria

1. In **Start (a)**, moving the target leaves the arm at its starting pose. Readers can see the difference between the endpoint `x(q)` and the destination `xD`.
2. For a target strictly inside the reachable region, **Solution A (b)** and **Solution B (c)** both put the tip on the target. Each elbow bends as drawn in its own panel.
3. Turning the camera into 3D lets readers see the links from another angle. Both joints still rotate in one plane. Label the adjustable lengths as illustrative dimensions.

### Requirement 2: Explore the limits

#### Acceptance Criteria

1. At full reach, where the shoulder-to-target distance equals the sum of the link lengths, show one merged solution. Beyond that distance, report that the target is unreachable and disable the solution choices.
2. Switching between schematic and 3D preserves the selected solution, target and link lengths. **Reset** restores the starting pose and initial target.

### Requirement 3: Read beside the source

#### Acceptance Criteria

1. The standalone Figure 1 study opens from disk. The unpacked Chrome extension also opens it beside Figure 1 in the chapter.
2. Expanding or popping out the study preserves the reader’s target, selected solution and pose.
