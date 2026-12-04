# Working on Unfold Kit

Help someone run the two reference apps or build an interactive 3D experience from a 2D image. Use the [root README](README.md) for the install command, built files and demo entry points.

## Guide a reader

- **Obsidian IK Explorer** demonstrates Figure 1 of the inverse kinematics chapter. Check that Solution A and Solution B reach the same target and that the Chrome pop-out preserves the pose. Figure 2 is an internal starter-kit experiment.
- **Brick Assembly Studio** demonstrates where a selected piece fits. Test **Explore → Show placement** with a clean checkout. The original booklet is optional and enables the linked printed steps. [Booklet setup](apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

## Guide an author

Follow the [authoring and verification workflow](unfold-kit/AUTHORING.md). Record what someone should be able to do and which detail in the source will tell you it works. Use a picture recipe when its geometry and interaction fit. For a custom scene, work in a fresh copy of `unfold-kit/starter` under `apps/` with its own workspace name. Reuse the viewer and keep the source mapping, model and tests in that app.

Open the built HTML and compare it with the source. When a check fails, reproduce the mismatch, fix the recipe or app that owns it, and rerun the check against a fresh build. Report the HTML path, the relationship verified and the assumptions the reader needs.
