# Unfold Kit

**Build, verify, and ship interactive 3D from 2D images.**

Unfold Kit helps AI agents and developers turn 2D figures into interactive 3D experiences with a reusable viewer and a build, review and repair loop. The loop helps AI agents flag unclear spatial relationships, check the built interaction against the original figure, and verify repairs. [What the kit includes](#what-unfold-kit-includes)

**Kiroween 2026 · Skeleton Crew.** Two standalone applications built on the same kit.

## Demonstration Applications Built with Unfold Kit

### 1. Obsidian IK Explorer (Textbook Companion)

| Standalone 3D page | Chrome extension beside the textbook |
| --- | --- |
| <img src="docs/images/ik-explorer-standalone.gif" height="220" alt="Obsidian IK Explorer showing the robot arm, target controls, and 2D schematic"> | <img src="docs/images/ik-explorer-chrome-extension.gif" height="220" alt="Figure 1 in the textbook next to the 3D robot arm in the Chrome side panel"> |

An interactive textbook companion that students can open beside the original figure with the Chrome extension or use on its own as an offline 3D page. In Obsidian IK Explorer, students can explore Inverse Kinematics hands-on—moving a target point in 3D space to see how a connected arm bends and adjusts to reach it.

**[Try the demo](#ik-explorer-)** · [Read the design](.kiro/specs/obsidian-ik-explorer/design.md#overview)

---

### 2. Brick Assembly Studio (Interactive Assembly Guide)

| Explore the complete model | Read &amp; Build alongside the booklet |
| --- | --- |
| <img src="docs/images/brick-assembly-studio-explore.gif" height="220" alt="Explore mode replaying the base and porch assembly"> | <img src="docs/images/brick-assembly-studio-read-and-build.gif" height="220" alt="Read and Build mode showing the printed instructions beside the animated 3D house assembly"> |

An interactive 3D assembly guide for LEGO Trick or Treat. In Explore, builders can pick a piece, replay its placement, and rotate the model to see which way it faces and how it attaches. With the original booklet included in the build, they can switch to Read & Build to follow the printed steps beside the model. Built with 2D-to-3D reconstruction, it previews a clearer, more engaging way to experience step-by-step installation and assembly guides.

**[Try the demo](#brick-assembly-studio-)** · [Read the design](.kiro/specs/brick-assembly-studio/design.md#overview)

## Get Started with Unfold Kit

### Clone and Install

Install Node.js 22.13 or newer, then clone the repository and install its dependencies. [Download Node.js](https://nodejs.org/en/download)

```sh
git clone https://github.com/fiufiuMo/Unfold-Kit-2D-to-3D.git
cd Unfold-Kit-2D-to-3D
npm ci
```

If you already have a checkout, run `npm ci` from the repository root.

### Try the Demonstration Applications

Run these commands from the repository root.

#### IK Explorer 🎯

1. **While reading the textbook.**

   1. **Build the app.** Run `npm run build --workspace=obsidian-ik-explorer` from the repository root.
   2. **Load the Chrome extension.** Open `chrome://extensions`, turn on **Developer mode**, and click **Load unpacked**. Select the `apps/Obsidian-IK-Explorer/dist/extension/` folder.
   3. **Open the textbook in Chrome.** [Open the textbook](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK)

      Click the **Figure 1 image** to open IK Explorer in the side panel beside the drawing.

2. **On a local server.** With Python 3 installed, run `npm run dev:ik` to build and serve the explorer. [Open the local viewer](http://127.0.0.1:5186/)
3. **Offline.** Run `npm run build --workspace=obsidian-ik-explorer`, then open `apps/Obsidian-IK-Explorer/dist/index.html` in your browser.

Drag the red target somewhere the arm can reach. Keep the target in place and switch between **Solution A (b)** and **Solution B (c)**. Watch where the elbow goes in each pose. The tip lands on the same spot both times.

Select **3D assembly** and drag the view around to look at the arm from the side. Use that angle to see that both joints move in the same plane. Turn back to face the arm and compare how differently the shoulder and elbow bend to reach the same point.

Now move the target farther away. At full reach, both poses become one straight arm. Move the target a little farther and the arm can no longer reach it.

#### Brick Assembly Studio 🦇

1. **With the original booklet.** Follow the booklet setup to include the PDF in the build, then choose **Read & Build** to follow the printed steps beside the 3D model. [Booklet setup](apps/Brick-Assembly-Studio/COMPANION_GAPS.md)
2. **On a local server.** With Python 3 installed, run `npm run dev:bricks` to build and serve the studio. [Open the local viewer](http://127.0.0.1:5192/)
3. **Offline.** Run `npm run build --workspace=brick-assembly-studio`, then open `apps/Brick-Assembly-Studio/dist/index.html` in your browser.

To try a placement with or without the booklet, click **Explore**, select a brick, then click **Show placement**. Rotate the model to see where the brick fits.

## What Unfold Kit Includes

Each app uses the kit’s viewer and keeps its source mapping, 3D model and interaction rules in its own workspace.

| Component | What you can reuse |
| --- | --- |
| **3D viewer and HTML builder** | Mouse, touch and keyboard camera controls, part picking, and standalone HTML packaging for offline use. Both demos share this code. [Viewer API](unfold-kit/README.md#interface) · [Shared implementation](unfold-kit/template/README.md#common-code) |
| **Editable starter** | A working scene with a selectable drawing, 3D parts, a progress control and tests. Copy it into a new app and replace the source map, geometry and behavior. [Starter guide](unfold-kit/starter/README.md) |
| **Picture recipes** | Two shortcuts for supported geometry: marked rectangular footprints for stacked parts, or shoulder, elbow and tip landmarks for a planar two-link arm. [Recipe examples](tools/picture/examples/README.md) |
| **Build, Review and Repair Loop** | Turn source details into checks, flag ambiguous geometry, and use independent review to verify the build and any repairs. Works with Kiro, Codex, Claude Code, and other coding agents that can edit the project, run builds, and execute browser tests. [Authoring guide](unfold-kit/AUTHORING.md) |

## Start Your Own Project

Unfold Kit is designed to help AI coding agents turn 2D images into interactive 3D scenes. Thus, we recommend using it with your preferred coding agent.

### 1. Open the repository in your coding agent

After [cloning and installing dependencies](#clone-and-install), open the repository root in Kiro, Codex, Claude Code or another coding agent that can read images, edit files and run commands. The included browser tests require Google Chrome.

### 2. Provide your source and goal

Attach a figure, drawing or booklet page, or give the agent its local file path. Describe one interaction you want to explore. If you already have a project spec, include its path too.

Use this prompt to get started:

> Use Unfold Kit to turn this image into an interactive 3D scene where user can [describe the interaction]. Follow `AGENTS.md` and `unfold-kit/AUTHORING.md`. Create a new app under `apps/`, keep the source labels and units, and ask me about missing details that would change the result. Build and verify the scene, then give me the HTML path, test results and any assumptions.

The agent handles setup, chooses a starter or picture recipe, and writes checks based on the source. Answer any questions it raises about unclear geometry or behavior.

### 3. Open and review the result

Open the HTML file the agent reports—for example, `apps/my-scene/dist/index.html`. Try the interaction beside the original image. The page works offline.

If something looks wrong, use the shortcut for your agent to start the review and repair loop:

| Agent | Command or prompt |
| --- | --- |
| Kiro | With [Workflows enabled](https://kiro.dev/docs/workflows/), run `/workflow run` and select [`unfold-author`](.kiro/workflows/unfold-author.workflow.json). Supply the source image, reader goal with the issue to investigate, and existing spec directory, such as `.kiro/specs/my-scene`. |
| Codex | `$unfold-review apps/my-scene — the selected part moves in the wrong direction.` |
| Claude Code | `/unfold-review apps/my-scene — the selected part moves in the wrong direction.` |

Include the source image path and spec directory if they are not already in the conversation. The agent reproduces the issue, checks it against the source, repairs confirmed mismatches, and repeats the tests and independent review. Before sharing, check its report for unresolved assumptions or checks that did not run.

The **unfold-review** skill for Codex and Claude Code is included in this checkout. If it does not appear, restart your agent session. In other agents, ask it to read and follow [the skill instructions](.claude/skills/unfold-review/SKILL.md). [Full review procedure](unfold-kit/AUTHORING.md#3-compare-fix-and-repeat)

## Project Specs

- [Unfold Kit](.kiro/specs/unfold-kit/requirements.md) — build a 3D experience from an image and check it against the source.
- [Obsidian IK Explorer](.kiro/specs/obsidian-ik-explorer/requirements.md) — explore how two elbow poses reach one target.
- [Brick Assembly Studio](.kiro/specs/brick-assembly-studio/requirements.md) — follow one piece from a printed step to its place in the model.

[MIT license](LICENSE) · [Asset credits](NOTICE.md)
