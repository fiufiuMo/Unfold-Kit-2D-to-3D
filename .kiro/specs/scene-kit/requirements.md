# Shared 2D-to-3D foundation

Prepared with Codex, November 30, 2026. Implementation spec; not a claim of Kiro execution.

1. A developer can copy one small starter, replace its parts/model/task, and produce a standalone page without an AI key.
2. Two distinct applications import the same substantive rendering-interaction package. They retain their own domain logic and visual treatment.
3. When a user changes views or reverses a transition midway, selected part and task progress remain unchanged. Camera angles use the shortest rotation.
4. A visible tagged part can be selected through its mesh or parent group. A hidden ancestor prevents picking that part.
5. Resizing preserves projection/pointer agreement. Keyboard controls and reduced-motion behavior expose the same task.
6. Missing WebGL and context loss leave the 2D/text explanation available. Teardown stops rendering and releases owned resources.
7. Documentation identifies extension points, supported coordinates, authored mappings and asset terms. Competition claims distinguish existing behavior from future plans.
