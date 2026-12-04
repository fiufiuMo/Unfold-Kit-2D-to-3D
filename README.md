# Unfold Kit

**Build, verify, and ship interactive 3D from 2D images.**

We built Unfold, a developer toolkit for AI agents and developers to construct interactive 3D from 2D images.

It provides reusable viewer code to save tokens on setup and a review workflow that cuts down on manual checking by comparing each build with the source, flagging unclear depth or connections, and rechecking fixes.

## Demonstration Applications Built with Unfold Kit

### 1. Obsidian IK Explorer (Textbook Companion)

| Standalone 3D page | Chrome extension beside the textbook |
| --- | --- |
| <img src="docs/images/ik-explorer-standalone.png" height="220" alt="Obsidian IK Explorer showing the robot arm, target controls, and 2D schematic"> | <img src="docs/images/ik-explorer-chrome-extension.png" height="220" alt="Figure 1 in the textbook next to the 3D robot arm in the Chrome side panel"> |

An interactive textbook companion that students can open beside the original figure with the Chrome extension or use on its own as an offline 3D page. In Obsidian IK Explorer, students can explore Inverse Kinematics hands-on—moving a target point in 3D space to see how a connected arm bends and adjusts to reach it.

**[Try the demo](#ik-explorer)** · [Read the design](.kiro/specs/obsidian-ik-explorer/design.md#overview)

---

### 2. Brick Assembly Studio (Interactive Assembly Guide)

| Explore the complete model | Read &amp; Build alongside the booklet |
| --- | --- |
| <img src="docs/images/brick-assembly-studio-explore.png" height="220" alt="Explore mode showing the assembled LEGO Trick or Treat model and its labeled sections"> | <img src="docs/images/brick-assembly-studio-read-and-build.png" height="220" alt="Read and Build mode showing a selected pumpkin in House step 18 and its placement on the 3D model"> |

An interactive 3D assembly guide for LEGO Trick or Treat. In Explore, builders can pick a piece, replay its placement, and rotate the model to see which way it faces and how it attaches. With the original booklet included in the build, they can switch to Read & Build to follow the printed steps beside the model. Built with 2D-to-3D reconstruction, it previews a clearer, more engaging way to experience step-by-step installation and assembly guides.

**[Try the demo](#brick-assembly-studio)** · [Read the design](.kiro/specs/brick-assembly-studio/design.md#overview)

Both demos reuse the kit’s rendering, camera controls, part selection and offline HTML packaging. To build your own, start with one thing someone should be able to do. Have a fresh reviewer try it in the built page and compare what happens with the source image. If something is off, fix it, rebuild and check the same interaction again. [Authoring workflow](unfold-kit/AUTHORING.md)

## 1. Try the two demos

Install Node.js 22.13 or newer, then run these commands in a terminal. [Download Node.js](https://nodejs.org/en/download)

```sh
git clone https://github.com/fiufiuMo/Kiroween_2026.git
cd Kiroween_2026
npm ci
npm run build:template
```

### IK Explorer

- **While reading the textbook.** In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select `apps/Obsidian-IK-Explorer/extension/`. Then click Figure 1 in the chapter to open the demo beside the original drawing. [Open the textbook](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK)
- **On its own.** After building the demos, open `apps/Obsidian-IK-Explorer/dist/index.html` in your browser. It works offline.

In either version, drag the red target somewhere the arm can reach. Keep the target in place and switch between **Solution A (b)** and **Solution B (c)**. Watch where the elbow goes in each pose. The tip lands on the same spot both times.

Select **3D assembly** and drag the view around to look at the arm from the side. Use that angle to see that both joints move in the same plane. Turn back to face the arm and compare how differently the shoulder and elbow bend to reach the same point.

Now move the target farther away. At full reach, both poses become one straight arm. Move the target a little farther and the arm can no longer reach it.

### Brick Assembly Studio

Open `apps/Brick-Assembly-Studio/dist/index.html`. Click **Explore**, select a brick, then click **Show placement**. Rotate the model to see where the brick fits. To follow the printed steps alongside the model, add the original booklet. [Booklet setup](apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

## 2. Use Unfold Kit

The reusable code lives in `unfold-kit/`. Build its editable starter from the repository root:

```sh
npm run build -w @2d3d/starter
```

Open `unfold-kit/starter/dist/index.html`. Select **Circuit board** in the drawing and move **Separate layers** to see what supports the board. The starter connects three files:

| File in `unfold-kit/starter/src/` | What you change |
| --- | --- |
| `source.svg` | The 2D drawing and the parts readers can select |
| `model.js` | The 3D shapes and how they move |
| `experience.js` | The question, labels and text readers see |

## 3. Start your own project

Give your coding agent an image, an interaction and a concrete check. Start with the editable viewer for your own model, or use the kit helpers directly for a custom interface. If an existing picture recipe fits your image, it offers a shortcut. [Build and verify a scene](unfold-kit/AUTHORING.md#2-build-the-smallest-useful-version) · [Picture recipes](tools/picture/examples/README.md#build-from-your-own-picture)

> Use Unfold Kit to turn [source image] into a 3D experience where people can [action]. At [particular pose or step], check that [expected relationship]. Keep the source labels and units, and document any inferred depth or motion. Build the HTML, compare it with the image and fix any mismatch.

[Starter guide](unfold-kit/starter/README.md) · [Asset credits](NOTICE.md)

## Project specs

- [Unfold Kit](.kiro/specs/unfold-kit/requirements.md) — build a 3D experience from an image and check it against the source.
- [Obsidian IK Explorer](.kiro/specs/obsidian-ik-explorer/requirements.md) — explore how two elbow poses reach one target.
- [Brick Assembly Studio](.kiro/specs/brick-assembly-studio/requirements.md) — follow one piece from a printed step to its place in the model.
