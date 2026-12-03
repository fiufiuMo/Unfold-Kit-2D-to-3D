# From a planar triangle to a spatial inverse

Source studied: [Kris Hauser, Robotic Systems, Chapter 6](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html), especially the planar 2R and spatial 3R constructions. The equations below document the independently implemented solver and its coordinate convention.

## Coordinate contract

World z points up. The base rotates about +z by q₁; shoulder and elbow rotate about the base's local +y by q₂ and q₃. Thus positive pitch moves an initially horizontal link downward. L₁ is pedestal height; L₂ and L₃ are the moving link lengths. The target is the mathematical end of L₃; the drawn gripper is a decorative attachment beyond it.

For a given configuration, define

```
R = L₂ cos(q₂) + L₃ cos(q₂ + q₃)
x = R cos(q₁)
y = R sin(q₁)
z = L₁ − L₂ sin(q₂) − L₃ sin(q₂ + q₃)
```

The renderer uses this same transform hierarchy. Its projected centerlines are computed independently from these expressions, so the mechanism, annotations, diagrams and residual all share a coordinate contract.

## Reduction and reconstruction

Let `r = hypot(x,y)`. For the forward-facing base, `q₁ = atan2(y,x)`. Rotating the target into that base frame gives planar coordinates `(u,v) = (r,L₁−z)`. For the backward-facing base, add π to q₁ and use `u = −r`. The sign of v follows the positive-y pitch convention, not the screen's upward direction.

For either planar target:

```
d² = u² + v²
c = (d² − L₂² − L₃²) / (2 L₂ L₃)
q₃ = ± acos(c)
q₂ = atan2(v,u) − atan2(L₃ sin(q₃), L₂ + L₃ cos(q₃))
```

This follows by squaring the two planar forward coordinates and eliminating the shoulder rotation. The shoulder then subtracts the elbow-dependent heading from the target's heading. Changing the base branch changes u, not the distance d or the law-of-cosines term.

Both base choices and both elbow signs give four configurations away from singularities. Every returned configuration is checked by the forward equations in the tests. Angles are equivalent modulo 2π; branch identity is maintained separately from displayed angle wrapping.

## Cases that change the answer

| Target condition | Solver result | Interface behavior |
| --- | --- | --- |
| `d > L₂+L₃` | Empty set | Target stays put; last valid joint configuration is identified |
| `d < abs(L₂−L₃)` | Empty set | Inner-gap explanation |
| Strictly between boundaries, `r > 0` | Four configurations | A–D branches, shared endpoint |
| At inner or outer boundary, `r > 0` | Two configurations | Elbow-sign duplicates collapse |
| `r = 0`, reachable | Infinite yaw family | Representative elbow choices plus free base angle |
| `r = 0`, `z = L₁`, `L₂ = L₃` | Both yaw and shoulder free, elbow folded | Two free-angle controls |

The folded unequal-link case needs the full shoulder heading correction. If L₃ is longer than L₂, a folded arm points opposite its first link. A blanket `q₂ = atan2(v,u)` special case is insufficient. The tests explicitly check both length orderings. Numerical clipping of acos is used only after reachability testing, within a small floating-point tolerance; requested unreachable coordinates are never projected onto the workspace.

## What the broader chapter adds

The chapter distinguishes task coordinates from joint coordinates. This app's three-dimensional task is position only, even though the gripper has a visible orientation. It should not imply a controlled tool orientation or a unique preferred pose.

The Jacobian explains the singularities geometrically. For this particular chain, the magnitude of the position Jacobian determinant is `abs(R L₂ L₃ sin(q₃))`. Rank can drop when the arm is straight/folded or its endpoint lies on the yaw axis. A locally lost motion direction is different from ordinary redundancy caused by having more joint variables than constraints.

For a 6R arm with an intersecting spherical wrist, position/orientation IK can be decomposed by subtracting the rotated tool offset, solving the wrist center with a position solver, then solving residual wrist orientation. Up to four arm branches times two wrist branches yield eight configurations in the regular case. That relies on the specified axis structure; it is not a universal solver for arbitrary robots.

Numerical approaches solve locally from an initial guess: CCD adjusts individual joints, while Jacobian methods coordinate a step. Damping and line search control difficult steps; local minima and failed seeds remain possible. This implementation uses analytical enumeration so branch counts and unreachable regions are explicit. It does not present an iteration animation as an analytical solve.

A sequence of IK solutions is also not automatically a valid trajectory. Branch changes can jump in joint space, straight joint interpolation generally curves in workspace, and collision or joint-limit feasibility needs separate treatment. Here the branch selector changes configuration immediately and the path demo retains a branch; neither claims to be a hardware motion planner.

## Why the transition matters

The same target and same solved joint angles remain fixed during view changes. Only camera pose, material treatment, shadows and construction visibility change. The planar endpoint is a true orthographic view normal to the selected arm plane. This lets the learner recognize the triangle inside the spatial mechanism, rather than comparing unrelated 2D and 3D pictures.

The small diagrams remain available for reference, but the prominent presentation switch and scrubber act on the main arm. Transition reversal starts from the current rendered state; reduced-motion settings go directly to the requested endpoint.
