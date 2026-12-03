# Skeleton Crew · From drawing to model

**A reusable coding template for building interactive 3D explanations from 2D diagrams.** It is designed to shorten authoring time, reduce repeated code and context, and give readers consistent controls. Brick Assembly Studio connects a printed step to a piece placement. Obsidian IK Explorer connects a textbook figure to the poses that reach a chosen target. Both execute the shared scene template with their own source mapping, model and interaction rules. [Template and source map](packages/scene-kit/template/README.md)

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

Start with the reference application whose interaction matches the diagram. Change its source mapping, geometry and teaching behavior. Both applications reuse the scene, camera, pointer, rendering and bundling code. The template guide maps each responsibility to its implementation in both projects. [Reference implementations](packages/scene-kit/template/README.md#where-to-adapt-each-explanation) · [Shared viewer API](packages/scene-kit/README.md)

The repository also includes a compact authoring route for rectangular footprints and two-link diagrams. Its recorded token counts measure the recipe files and reading context. End-to-end authoring time and token savings for the full applications have not been benchmarked. [Picture authoring](AGENTS.md) · [Measurement details](picture/examples/README.md#authoring-context-measured)

## Checks and credits

```sh
npm test -w @2d3d/scene-kit -w brick-assembly-studio -w obsidian-ik-explorer
npm run test:e2e -w brick-assembly-studio -w obsidian-ik-explorer
```

Build first. Browser checks use installed Chrome. IK's unpacked-extension checks also use Chrome for Testing. Set `IK_EXTENSION_CHROME` to its executable if it is outside the discovered macOS Playwright cache. The native-host fixture starts a loopback preview. Ordinary standalone pages require neither an extension nor an agent login. [IK development notes](apps/Obsidian-IK-Explorer/README.md)

Codex recovered the original viewport and transition code from [the draft repository](https://github.com/Yulufu/Kiro_compitition/tree/61ba5d2ecb756d95da8c19d6cc05d252f78636a4/packages/scene-kit) and the starter, prepared the current steering and spec, and carried out the authoring trial. The draft also identifies Codex as the author of its original steering. IK includes a Kiro CLI adapter tested against a local ACP fixture. There is no recorded live Kiro contribution to this build. [Kiro steering](.kiro/steering/scene-kit.md) · [Spec](.kiro/specs/scene-kit/design.md) · [Asset credits](NOTICE.md)
