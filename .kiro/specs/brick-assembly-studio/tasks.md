# Implementation Plan: Brick Assembly Studio

- [x] 1. Build per-instance selection, placement replay and camera controls using the kit. Link the optional original booklet to page plans. (Requirements 1–2)
- [ ] 2. From a clean checkout without the booklet, open `apps/Brick-Assembly-Studio/dist/index.html`. Pick one of two similar pieces, choose **Show placement**, and confirm that the same one moves and stays selected while orbiting. (Requirement 1)
- [ ] 3. Build with the matching booklet and open page 3. Compare the hat’s final connection with the printed arrow. Pause at a step boundary and check that later pieces have yet to appear. Record the page and pose reviewed. (Requirement 2)

From the root, run `npm run build -w brick-assembly-studio`, `npm test -w brick-assembly-studio` and `npm run test:e2e -w brick-assembly-studio` for the relevant build. [Optional booklet setup](../../../apps/Brick-Assembly-Studio/COMPANION_GAPS.md)

## Task Dependency Graph

```mermaid
graph LR
  T1[1. Assembly viewer] --> T2[2. Check Explore]
  T1 --> T3[3. Check the booklet]
```
