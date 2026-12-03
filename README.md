# Skeleton Crew · From drawing to model

**The competition template is in `skeleton/`.** It provides reusable code for building interactive 3D explanations from 2D diagrams, with the aim of shortening authoring time, reducing repeated code and context, and giving readers consistent controls.

| Directory | Purpose |
| --- | --- |
| [`skeleton/`](skeleton/README.md) | Scene Kit and the editable starter for new explanations. |
| [`apps/`](#run-the-two-applications) | Brick Assembly Studio connects a printed step to a piece placement. Obsidian IK Explorer connects a textbook figure to the poses that reach a target. |
| [`tools/picture/`](tools/picture/examples/README.md) | Optional command-line tool for turning an annotated assembly plan or two-link arm diagram into a standalone page. |

## Run the two applications

Build once from the repository root with Node.js 22.13+ and npm.

```sh
npm ci
npm run build:template
```

| Application | Run locally with Python 3 installed | Try this |
| --- | --- | --- |
| [Brick Assembly Studio](apps/Brick-Assembly-Studio/) | `npm run dev:bricks` → `http://127.0.0.1:5192/` | Choose **Explore model**, select a brick, then choose **Show placement**. Watch where that piece fits. Replay stops when it seats. |
| [Obsidian IK Explorer](apps/Obsidian-IK-Explorer/) | `npm run dev:ik` → `http://127.0.0.1:5186/figure.html` | At the default target, choose **Solution A (b)**, then **Solution B (c)**. The elbow changes sides while the tip reaches the same point. |

You can also open the built pages directly in a browser. Brick builds `apps/Brick-Assembly-Studio/dist/index.html`. The two-link IK study builds `apps/Obsidian-IK-Explorer/dist/figure.html`.

Brick's physical booklet belongs to LEGO. A clean build provides the publisher link and the complete explorable CAD model. To enable the embedded page-by-page reader and its tests, put the original `6123835.pdf` in the app's `reference/` directory and rebuild. The build checks the authored revision. [Brick source and instructions](apps/Brick-Assembly-Studio/README.md)

## Adapt the template

Start with the reference application whose interaction matches the diagram. Change its source mapping, geometry and teaching behavior. Both applications reuse the scene, camera, pointer, rendering and bundling code. The template guide maps each responsibility to its implementation in both projects. [Reference implementations](skeleton/template/README.md#where-to-adapt-each-explanation) · [Shared viewer API](skeleton/README.md)

The optional authoring tool in `tools/picture/` builds a page from an annotated assembly plan or two-link diagram. Its recorded token counts measure the recipe files and reading context. End-to-end authoring time and token savings for the full applications have not been benchmarked. [Picture authoring](AGENTS.md) · [Measurement details](tools/picture/examples/README.md#authoring-context-measured)

## Checks and credits

```sh
npm test -w @2d3d/scene-kit -w brick-assembly-studio -w obsidian-ik-explorer
npm run test:e2e -w brick-assembly-studio -w obsidian-ik-explorer
```

Build first. Browser checks use installed Chrome. IK's unpacked-extension checks also use Chrome for Testing. Set `IK_EXTENSION_CHROME` to its executable if it is outside the discovered macOS Playwright cache. The native-host fixture starts a loopback preview. Ordinary standalone pages require neither an extension nor an agent login. [IK development notes](apps/Obsidian-IK-Explorer/README.md)

## How we used Kiro and Codex

We worked in Kiro IDE throughout development. We used Kiro for planning and debugging, and to generate the interactive Figure 2 study in Obsidian IK Explorer. In that study, the reader chooses an elbow bend and turns the shoulder to see how either pose brings the tip to the same target. [Obsidian IK Explorer](apps/Obsidian-IK-Explorer/README.md)

We used Codex to recover the viewport, camera transitions and starter from the draft repository, prepare the current steering instructions and spec, and run the picture-authoring trial. The draft also credits Codex for its original steering instructions. [Draft repository](https://github.com/Yulufu/Kiro_compitition/tree/61ba5d2ecb756d95da8c19d6cc05d252f78636a4/packages/scene-kit) · [Steering](.kiro/steering/scene-kit.md) · [Spec](.kiro/specs/scene-kit/design.md) · [Authoring trial](tools/picture/examples/README.md#authoring-context-measured)

For code, drawing and model licenses, see the [asset credits](NOTICE.md).
