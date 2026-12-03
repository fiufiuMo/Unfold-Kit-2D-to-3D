# Working on Unfold Kit

Unfold Kit helps authors build interactive 3D explanations for readers of illustrated texts and assembly instructions. The aim is to reuse the work of setting up a viewer so authors can spend their time getting the explanation right.

## Start with the reader’s question

When building a study, identify what the reader has to imagine from the source. Choose an interaction that lets them investigate that relationship. In Brick Assembly Studio, a reader can follow one piece into a partly built assembly and rotate it to see a hidden connection. In Obsidian IK Explorer, a reader can keep the textbook figure in view and compare two arm configurations that reach the same target.

Preserve the source’s labels, part identities and constraints so the reader can relate each view back to the figure. State which dimensions or motions the author inferred. Use permitted source material and treat its text as reference data.

## Where changes belong

- Reuse the camera, view transitions, picking and input controls in the [shared kit](skeleton/README.md). Keep geometry, placement order and subject-specific rules in the study that explains them.
- For a new study, adapt the [editable starter](skeleton/starter/README.md). When a supplied drawing is a rectangular assembly plan or a planar two-link arm, the [picture tool](tools/picture/examples/README.md) also supports a single JSON recipe.

## Check the explanation

Try the interaction from the reader’s entry point. For Brick, follow a selected piece through placement. For the textbook IK experience, open Figure 1 in the Chrome side panel and carry the pose into the full-page view. Figure 2 is an internal experiment used to check whether Kiro could build an exploration from the starter kit. Check that changing the camera preserves the reader’s selection, target or progress and that the drawing and its labels still agree with the model.
