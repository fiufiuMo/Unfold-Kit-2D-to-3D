# Implementation Plan: Obsidian IK Explorer

- [x] 1. Build Figure 1 with planar solutions, reach limits and view controls. Package the same study for standalone use and the Chrome extension. (Requirements 1–3)
- [ ] 2. At one reachable target, record the endpoint reconstructed from the displayed angles for A and B. State the rounding tolerance and compare each bend with the original panel. Also check **Boundary**, **Outside** and **Reset**. (Requirements 1–2)
- [ ] 3. Open `apps/Obsidian-IK-Explorer/dist/index.html` from disk. In the extension, open Figure 1, choose B, expand and pop out. Compare the target, angles and selection before and after. (Requirement 3)

From the root, run `npm run build -w obsidian-ik-explorer`, `npm test -w obsidian-ik-explorer` and `npm run test:e2e -w obsidian-ik-explorer`. The extension check uses Chrome for Testing. [Browser prerequisites](../../../unfold-kit/template/README.md#acceptance-checks)

## Task Dependency Graph

```mermaid
graph LR
  T1[1. Figure 1 study] --> T2[2. Check the poses]
  T1 --> T3[3. Check the pop-out]
```
