# Implementation Plan: Unfold Kit

- [x] 1. Document the two viewer routes and the manual [authoring procedure](../../../unfold-kit/AUTHORING.md). The two app specs show what each reader can investigate. (Requirements 1–3)
- [ ] 2. Save a Kiro workflow that follows the guide. Exercise creation, resume, a fresh reviewer, a repair, an author dispute and the retry limit. Tie results to the exact page reviewed. (Requirements 2–3)
- [ ] 3. Wire authoring steering and the model-test save hook. In a fresh Kiro session verify that the guide actually loads and the hook reports a failing test. Check in the Kiro version and observed result for each authoring version used. (Requirement 3)
- [ ] 4. Run the repeatable repair trial in the design. Keep the before/after observations and freshly built page results. From a clean checkout run `npm ci`, `npm run build:template` and `npm test`, then open both demo pages. Repeat the exercise and clean-checkout checks when setup, guidance or the shared viewer changes. (Requirements 1, 3–4)
- [ ] 5. Build an experience from a held-out image and record the baseline described in Requirement 4. (Requirement 4)

## Task Dependency Graph

```mermaid
graph LR
  T1[1. Guide] --> T2[2. Workflow]
  T1 --> T3[3. Steering and hook]
  T2 --> T4[4. Repair trial]
  T3 --> T4
  T4 --> T5[5. Test on a new image]
```
