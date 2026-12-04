# Requirements Document

## Introduction

Obsidian IK Explorer helps students understand the concept of Inverse Kinematics. The interactive study follows Figure 1 in Kris Hauser’s *Robotic Systems*. Students can change the target and inspect the same planar motion in the schematic and from different angles in 3D. [Original figure and caption](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK) · [Explorer design](design.md)

## Glossary

- **Inverse kinematics** computes joint angles from a desired endpoint position.
- The **target** (`xD`) is the point the student wants the arm’s tip to reach.
- The **endpoint** (`x(q)`) is where the arm’s tip is for the current joint angles `q`.
- A **pose** is the arm’s configuration at a particular pair of shoulder and elbow angles.
- The **reach boundaries** mark the nearest and farthest distances the tip can reach from the shoulder. The **inner gap** is the area inside the nearest boundary when the links have different lengths.
- The **pop-out** is the separate viewer opened with **New window**.

## Requirements

### Requirement 1: Recreate the three panels

**User Story:** As a student, I want to set a target and compare the arm’s poses so I can see how two sets of joint angles reach the same point.

#### Acceptance Criteria

1. WHILE **Start (a)** is selected, the viewer SHALL let students drag the red target or edit its coordinates without moving the arm. It SHALL show the current endpoint `x(q)` separately from the target `xD`.
2. WHEN the target is between the inner and outer reach boundaries, THEN the viewer SHALL let students choose **Solution A (b)** or **Solution B (c)**. Both poses SHALL put the tip at the selected target, and the viewer SHALL display each pose’s shoulder and elbow angles. WHEN the schematic shows the figure’s target, THEN A SHALL place the elbow below the line from the shoulder to the target and B SHALL place it above, matching the textbook panels.
3. The viewer SHALL provide a **2D schematic** for comparison with Figure 1 and a **3D assembly** students can rotate to inspect the arm from the side. Both views SHALL depict the same pose and keep the target and joint motion in one plane.
4. The viewer SHALL let students adjust the two link lengths and identify them as illustrative dimensions.
5. IF WebGL 2 is unavailable, THEN the viewer SHALL explain why the 3D view cannot open and keep the planar diagrams and target controls available.
6. WHEN the student chooses **Play target path**, THEN the red target SHALL move from its current coordinates. **Pause target path** SHALL hold the target at its current point so the student can compare the two poses wherever both solutions exist, as in Figure 1(b–c).

### Requirement 2: Explore the limits

**User Story:** As a student, I want to move the target to the edge of the arm’s reach and beyond it so I can see when two solutions become one or disappear.

#### Acceptance Criteria

1. WHEN the shoulder-to-target distance equals the sum of the link lengths, THEN the viewer SHALL offer one merged solution with the arm fully extended. WHEN the target is farther away, THEN the viewer SHALL report that the target is beyond maximum reach and disable the solution choices.
2. WHEN students switch between the schematic and 3D assembly or rotate the camera, THEN the viewer SHALL preserve the target, link lengths and selected pose. WHEN students choose **Reset**, THEN the viewer SHALL restore the **Start (a)** pose and initial target.
3. WHEN the shoulder-to-target distance is less than the longer link’s length minus the shorter link’s length, THEN the viewer SHALL identify the target as inside the inner gap and disable the solution choices.
4. WHEN the links have equal lengths and the target is at the shoulder, THEN the viewer SHALL identify the family of fully folded solutions and let students vary the shoulder angle while the tip stays on the target.

### Requirement 3: Read beside the source

**User Story:** As a textbook reader, I want to try Figure 1 beside the chapter or open it directly, and keep my place when I move the study into a larger window.

#### Acceptance Criteria

1. WHEN the built standalone HTML is opened from disk, THEN the Figure 1 study SHALL work offline. WHEN a reader selects Figure 1 with the Chrome extension installed, THEN the side panel SHALL show the source figure and open the same interactive study beside the chapter.
2. WHEN the reader chooses **Expand** or **New window**, THEN the study SHALL retain the current target, link lengths, selected solution and joint angles. The new window SHALL also restore the current presentation and camera settings.
3. WHEN a reader selects an unsupported figure, THEN the side panel SHALL explain that a prepared study is unavailable and direct the reader to Figure 1.
4. IF a shared view contains invalid state, THEN the viewer SHALL explain the problem and open the default study. IF **New window** cannot obtain a valid state snapshot, THEN the side panel SHALL report the error and let the reader retry.
