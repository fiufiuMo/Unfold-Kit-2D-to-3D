# Held-out figure trial record

This record covers [task 5.1](tasks.md): build and verify an experience from a figure outside the examples, and record the time to the first verified build, each correction and who caught it. It makes no speed or token claims. Those need the comparison runs in task 5.2. [Requirement 4.2](requirements.md#requirement-4-demonstrate-that-it-helps) · [Project spec](../dovetail-joint/requirements.md)

## Inputs and setup

- **Figure.** `output/task-5.1-dovetail.png`, 500 × 925 px, SHA-256 `cfceecc2253d2f83bb91f86fdc6d10c0c4ed188c26d8a036fde7b5bc93ae42d0`. It shows a through-dovetail corner, assembled above and separated below. It has no labels or dimensions, and its origin and licence are not stated. It is not one of the kit's examples.
- **Reader goal.** “Slide the two boards from the separated view into the assembled corner, then rotate the joint to see how the tails fit between the pins.”
- **Route.** The editable starter, copied with the guide's `rsync` command to `apps/Dovetail-Joint-Explorer/` as workspace `dovetail-joint-explorer`. Neither picture recipe fits: one stacks rectangular footprints and the other is a two-link arm. The shared viewer, camera, selection and bundler are used unchanged.
- **Tools.**
  - Kiro IDE 1.6.8 (`807b7df85891839b5bd5d1972f6400b0c21e7515`, arm64) and kiro-cli 3.8.1 are installed. This trial ran as a spec-task sub-agent session (machine ID `acp-client`). The session does not report which of the two hosted it.
  - Node v24.22.2, npm 11.19.1 and Google Chrome 158.0.8127.108 on macOS.
- **`unfold-author` workflow.** Not used. This sub-agent session has no workflow runner, so the steps of `unfold-kit/AUTHORING.md` were followed by hand. The withholding approach from task 4.2 was used for the review.
- **Save hook.** Not observed. No hook output appeared after any edit in `apps/Dovetail-Joint-Explorer/` during the session. The hook script leaves no log, so this record cannot tell whether it ran. All model test results below come from explicit `npm test -w dovetail-joint-explorer` runs.
- **Evidence folder.** `output/held-out-trial/` (gitignored). It holds `evidence/` (logs, digests, read-only copies of builds 2 and 3), `builder/` (inspection script and screenshots) and `review-1/` (the reviewer's inputs and outputs).
- **Build numbering.** Build 1 is the first build. Build 2 is the first rebuild, after correction 1. Build 3 is the second rebuild, after correction 2. The evidence files take their numbers from the order of the logged runs, so they start at build 2: `build1-index.html` is a copy of build 2, and `build2-index.html` is a copy of build 3.

## Timeline

All times are local (+08:00) on 2026-12-04, taken from `date`, the logs and file birth times.

| Time | Event | Build (SHA-256) |
| --- | --- | --- |
| 12:20:45 | **Start**, recorded before the figure was opened | |
| 12:29:32 | Figure read and measured: landmarks L1–L7, pin and tail profile, slide vector. No blocking ambiguity found. | |
| 12:30:57 | Spec `.kiro/specs/dovetail-joint/requirements.md` written. Starter copied and renamed. | |
| 12:33:59 | **First build.** Model tests: 7 of 7 passing. | `ba55499805e28a44ea3cf94071de38bf475f4df1dd02687589dd823ef4385f6f` |
| ≈12:35 | Builder inspection screenshots (`builder/shots/`) show the source credit clipped. This is **correction 1**. | ba55499… |
| 12:36:49 | Rebuild after correction 1 | `f85205f12b524a0112bccea2eede1fb1811bd24f25f0f4147f56e929500904f3` |
| 12:40:10–12:40:20 | Build, model tests (7 of 7) and browser suite all passing | f85205f… |
| 12:45:02 | Offline and no-WebGL check: 17 of 17 passing | f85205f… |
| ≈12:47 | Builder inspection finds that the no-WebGL notice does not say how to restore 3D. The check is tightened. This is **correction 2**. | f85205f… |
| 12:48:43 | Correction 2 reproduced: the tightened check **fails** on the kept copy of f85205f… (`evidence/offline-1-repro.log`) | f85205f… |
| 12:48:44 | Rebuild after correction 2 | `07dcf9604c5e16ce66918e2d40a3bc3958f2ea69bf6335b32fad67dcbe4cb65d` |
| 12:48:44–12:48:57 | Build, model tests (7 of 7), browser suite and offline/no-WebGL check (18 of 18) all passing | 07dcf96… |
| 12:52:55 | Release watcher started. No checks inside `review-1/`. | |
| 12:53:22 | Fresh reviewer starts | 07dcf96… |
| 13:15:00 | Reviewer's `first-observation.md` saved | 07dcf96… |
| 13:15:21 | Marker seen. First observation made read-only (SHA-256 `de89c198…d4ad`), then the checks released | |
| 14:01:59 | Reviewer's `per-check.md` saved: S1–S7 all passing, and the reviewer agrees the build passes. **First verified build.** | 07dcf96… |

- **Time to first verified build:** **1 h 41 min 14 s**, from 12:20:45 to 14:01:59.
  - **Builder phase:** 28 min 12 s from start until every builder check passed on the build that was later verified (12:48:57).
  - **Wait before review:** 4 min 25 s (12:48:57 to 12:53:22).
  - **Independent review:** 1 h 08 min 37 s (12:53:22 to 14:01:59).
- **Time to first build:** 13 min 14 s.

## Corrections

| # | What was wrong | Responsible file | Repair | Caught by | Build before → after |
| --- | --- | --- | --- | --- | --- |
| 1 | The source credit line under the embedded figure ran past the SVG's 500-unit width. It showed as “ource: … origin not stat”, so the page's credit was unreadable (project Requirement 2.2). | `apps/Dovetail-Joint-Explorer/src/source.svg` | Split the credit into two 17-unit lines and enlarged the viewBox to 500 × 1005. | **Builder inspection** (screenshot of the first build). No test covered it. | ba55499… → f85205f… |
| 2 | With WebGL unavailable, the notice read “The 3D view could not start. Use the source drawing, part buttons and movement readout below.” It did not explain how to restore 3D, which Unfold Kit Requirement 1.3 asks for. The first offline check passed because it only matched “could not start”. | The notice text comes from the shared `unfold-kit/template/viewer.js` (`failure()`). The app-side repair is in `apps/Dovetail-Joint-Explorer/src/experience.js` (`study.assumptions`). The check is `output/held-out-trial/offline-check.mjs`. | Added restore guidance to the always-visible assumptions footer: open in a browser with WebGL 2 and graphics acceleration enabled, then reload. Tightened the check to require it. The shared viewer was **not** changed, which keeps the change inside the app and avoids rerunning tasks 4.1–4.3. | **Builder inspection** of the offline/no-WebGL output against Requirement 1.3. The tightened **browser check** (offline/no-WebGL) then failed on f85205f… and passed on 07dcf96…. | f85205f… → 07dcf96… |

- **Model tests and browser suite.** Neither caught a correction. Both passed on every build.
- **Reviewer.** Reported no mismatch, so no correction came from the review.

## Verified build

- **HTML.** `/Volumes/Project_Related/Kiroween_2026/apps/Dovetail-Joint-Explorer/dist/index.html`
- **SHA-256.** `07dcf9604c5e16ce66918e2d40a3bc3958f2ea69bf6335b32fad67dcbe4cb65d`. The reviewer's copy `output/held-out-trial/review-1/explorer.html` and the kept copy `output/held-out-trial/evidence/build2-index.html` (build 3, read-only) have the same digest.

### Results on 07dcf96…

| Check | Command | Result | Log |
| --- | --- | --- | --- |
| Build | `npm run build -w dovetail-joint-explorer` | **passing**, exit 0 | `evidence/build-2.log` |
| Model tests | `npm test -w dovetail-joint-explorer` | **passing**, 7 of 7. They cover ID mapping and selection, motion bounds, S1 counts, S2 profile within ±3 px at both faces, S3 tiling and flush ends (1e-6), S4 slide of 113 ± 4 px with a 68 ± 4 px gap, and the S5 lock. | `evidence/model-2.log` |
| Browser suite | `npm run test:e2e -w dovetail-joint-explorer` | **passing**, exit 0. It is the starter suite plus the S4 slide out and back with its readout, a check that the tail board moves only along +X and the pin board stays still, and S6: linked selection, state kept through camera changes, picking, reset, Home, keyboard, framing at three widths, reduced motion, context loss and teardown. | `evidence/browser-2.log` |
| Offline | `node output/held-out-trial/offline-check.mjs …/dist/index.html …/evidence build2` | **passing**. Networking was blocked three ways and the page made 0 requests. The PNG is embedded as `data:`. The credit shows. The slider at 100 % reads “Separated…” and at 0 % reads “Assembled…”. Selection and progress survive orbit and the 2D view, and reset clears them. | `evidence/offline-2.log`, `evidence/build2-offline-check.json` |
| No WebGL | same script | **passing**. The notice is shown and the restore guidance is on the page. The drawing, board buttons and slider readout work. The 4 console errors are three.js reporting that it cannot create a WebGL context. There were no page errors. | same |
| Independent review | fresh `semantic_reviewer` sub-agent | **passing**. S1–S7 all passing, none disputed, and the reviewer agrees on 07dcf96…. | `review-1/first-observation.md`, `review-1/per-check.md` |

### Independent review

- **Reviewer and inputs.** A new `semantic_reviewer` session with none of the builder's context. It received only `review-1/figure.png` (same digest as the source), `review-1/goal.txt` and `review-1/explorer.html`. It was told not to read anything outside `review-1/`. It drove the page with its own scripts in `review-1/reviewer/`.
- **Checks withheld.** The checks existed only in `/tmp/dovetail-sealed.QzyoUU/checks.md`, outside the workspace, until the first observation was saved. The watcher log (`evidence/review-1-release.log`) and file birth times show this order:
  1. Watcher start at 12:52:55, with no `checks/` folder.
  2. `first-observation.md` born 13:15:00.
  3. Marker seen 13:15:21. The first observation was made read-only, and `checks/checks.md` was born the same second.
  4. `per-check.md` born 14:01:59.

  As in task 4.2, this cannot rule out the reviewer reading the `/tmp` copy. The reviewer was told not to.
- **Digest measured by the reviewer.** `07dcf96…` at 04:54:31Z, 05:13:59Z and 06:00:50Z (UTC).
- **First observation.** The reviewer found the same reading on its own: the lighter board holds 3 tails and the darker board holds 2 pins and 2 half pins. It based this on end grain, with rectangles on the darker face and tapered wedges on the lighter face. The pins taper from about 14 to 43 px and the slope is about 1 : 2.8. The tail board slides (+80, +77) px along the pin board's length. The reviewer found that the page matches all of this. It noted these flaws, none blocking:
  - The page opens assembled.
  - 2D plan looks along the slide, so the slide cannot be seen there.
  - The 3D shading reverses the figure's tones: the tail board's face is darker.
  - Clicking empty drawing space does not clear the selection.
  - The slider has no `aria-valuetext`.
- **Per-check reading.**
  - **S1:** passing. The reviewer measured the tail ends at 63.5–64 px and the pin ends widening from 17.5 to 45 px.
  - **S2:** passing within ±3 px. The reviewer read the half pin's inner width as 31.5 px against the check's 34, which is inside the tolerance.
  - **S3:** passing visually. The 1e-6 tolerance and hidden overlap cannot be seen in a rendering.
  - **S4:** passing. The slide is 113.6 px against 113 ± 4, and the clearance is about 68.6 px against 68. The pin board does not move. The reviewer also corrected its own 16 px gap from phase 1, which mixed two drawing axes, and left the first observation unedited.
  - **S5:** passing on geometry. The page states the lock but has no control that tries the pull.
  - **S6:** passing.
  - **S7:** passing. The reviewer noted that the restore guidance is in the footer, not in the notice. It also noted that the notice says “part buttons … below”, which does not match the labels or the desktop layout.
- **Not verified by the reviewer.**
  - S3's numeric tolerance and the exact 90° angle.
  - The S4 distance in absolute model units. The reviewer measured it as a ratio to the rendered thickness.
  - Whether the camera is orthographic.
  - The selected-board outline without WebGL.
  - Touch input, screen readers and other browsers.

## Carried forward (not failed or disputed checks)

- **Shared template fallback.** The no-WebGL notice in `unfold-kit/template/viewer.js` does not explain how to restore 3D for any starter-based page. That includes the starter itself, whose browser test only checks for “Reload” after context loss. Its wording (“part buttons … below”) also fits only some layouts. This app works around it in its footer. Fixing the template would change the shared viewer, which under the task 4.3 standing rule means repeating the repair trial and the clean-checkout check. This is for the author to decide.
- **Shading.** The 3D lighting renders the tail board's outer face darker than the pin board's, the reverse of the figure's flat tones. Colours are listed as illustrative and no check covers them.
- **Interface.** The page opens assembled because the starter's reset must restore the assembled pose. The fixed **2D plan** label shows a side elevation here. Clicking empty drawing space does not clear the selection, and the slider has no `aria-valuetext`. These come from the template.

## Checks that did not run

- The `unfold-author` workflow and its verification gate (`verification-status.json`) did not run. The steps were followed by hand.
- No save-hook result was observed.
- The browser suite and offline check were not rerun on the first build (ba55499…). It had only the build and the model tests (7 of 7).
- Root `npm test` and `npm run test:e2e` across all workspaces were not run. Only the new workspace's commands ran.
- No clean-checkout run. The app and its spec are gitignored locally (see the next section).

## Repository changes

- **Added.**
  - `apps/Dovetail-Joint-Explorer/`
  - `.kiro/specs/dovetail-joint/` (`requirements.md`, `.config.kiro`)
  - this record
- **Modified.** `package-lock.json`, by `npm install` registering the new workspace.
- **Changed by someone else.** The working tree's `.gitignore` now lists `/.kiro/specs/dovetail-joint/` and `/apps/Dovetail-Joint-Explorer/` under “Local dovetail trial”. It was unmodified when this trial first ran `git status` (about 12:22), and this trial did not edit it. So someone else edited it during the session. `.kiro/specs/brick-assembly-studio/design.md` and `.kiro/specs/obsidian-ik-explorer/tasks.meta.json` also changed during the session without this trial editing them.
- **Unchanged.** The shared kit (`unfold-kit/`).

## Claims and comparisons (task 5.2)

[Task 5.2](tasks.md) and [Requirement 4.2](requirements.md#requirement-4-demonstrate-that-it-helps) say a speed claim needs runs with and without the `unfold-author` workflow, and a token-savings claim needs total session tokens for the same task with and without the prebuilt viewer. **No comparison run was made in this task, and no measurement below is estimated.** Every claim found is therefore unsupported by such a comparison.

### Claims found

The search covered `README.md`, `AGENTS.md`, `NOTICE.md`, `unfold-kit/README.md`, `unfold-kit/AUTHORING.md`, the starter, template and picture-recipe READMEs, `COMPANION_GAPS.md`, every `package.json` (none has a `description`), the steering, workflow and hook files, and the requirements, design and tasks of every spec including `dovetail-joint`. Search terms included *faster, quick, speed, save, spend, focus on, so you can, fewer, less, token, effort, cost, from scratch*. Lines that only restate Requirement 4.2 or describe animation playback speed are left out.

| # | Location | Wording | Kind | Comparison meeting 4.2 | Status |
| --- | --- | --- | --- | --- | --- |
| C1 | `.kiro/specs/unfold-kit/requirements.md:7` | “An agent can use those pieces in each app and spend its time and tokens on the shapes, labels and behavior specific to the image.” | Implied time and token saving from reusing the viewer | None | **Unsupported.** It names time and tokens, so a reader can take it as a saving. |
| C2 | `.kiro/specs/unfold-kit/requirements.md:55` | “…measure what it saves so I can evaluate it on a new figure.” | Presumes a saving exists | None | **Unsupported.** No saving has been measured. |
| C3 | `.kiro/steering/unfold-kit.md:7` (also the injected `unfold-kit` rule) | “An existing picture recipe can save work when its geometry fits.” | Work saving from a picture recipe | None. The picture-recipe context counts (C5) do not measure work. | **Unsupported** as a measured saving. |
| C4 | `README.md:3` | “Unfold Kit supplies the viewer, controls and offline HTML build so you or your coding agent can focus on modeling those relationships and checking them against the source.” | States intent. It does not claim speed or tokens. | Not required | **No claim to support.** The same holds for “so I can focus” (`requirements.md:23`), “so you can focus” (steering line 7) and “Reuse the viewer” (`AGENTS.md:12`). |
| C5 | `tools/picture/examples/README.md:41–43` | Reading-context counts: starter route **3,234** tokens and picture route **472** (`AGENTS.md` only), measured with `js-tiktoken` 1.0.21 `o200k_base` at revision `c9db907`. Recipes are 139 and 52 tokens. The section says total session tokens and elapsed authoring time “have not been benchmarked.” | Measured file token counts for two kit routes. Not a session total, and it does not compare with and without the viewer. | Not a 4.2 comparison | **Accurate as stated.** It does not support C1 or C3 as a session-token or time claim. This task did not re-measure it. Revision `c9db907` is not in this clone's history (`git cat-file` fails), so the count cannot be reproduced from it here. |
| C6 | `.kiro/specs/obsidian-ik-explorer/design.md:7` | “…helped me grasp concepts faster.” | The author's learning anecdote about interactive textbook graphs. It is not about authoring with the kit. | Out of scope for 4.2 | **No authoring claim.** |

No document says the kit or workflow is faster or uses fewer tokens.

### Why the comparisons did not run here

- **Task 5.1 has no comparison arm.** It is one run that followed `unfold-kit/AUTHORING.md` by hand and used the starter. It has no run with the workflow and no run without the prebuilt viewer. Its 1 h 41 min 14 s is a single observation. It recorded no session tokens.
- **The workflow was not available.** This spec-task sub-agent session has no workflow runner, so it could not produce the “with workflow” arm. That is the same limit as in task 5.1.
- **No session token totals were found.**
  - This session has no tool that reports its own token or credit use.
  - The local session stores under `~/.kiro/sessions/` (`session.json`, `messages.jsonl`, `sub-executions/*.jsonl`) were searched for usage fields (`inputTokens`, `input_tokens`, `totalTokens`, `tokenUsage`). None were found. The only matches were this session's own search commands.
  - `kiro-cli 3.8.1 chat --help` lists no token or usage output option. This task did not check whether an interactive Kiro usage view reports per-session totals.
- **Cost.** One 5.1-style run took 1 h 41 min with a 1 h 09 min review. Matched pairs need fresh sessions per run. Starting them here would have produced wall-clock times without the token totals that C1 needs, and without the workflow arm that a speed claim needs.

### Comparison protocol

**Held constant in every run.**

- Same figure, identified by SHA-256, and the same goal text, given as the first prompt.
- Same repository revision, Kiro product and version, model and effort setting.
- One fresh Kiro session per run with no earlier conversation. The workspace is a clean clone at that revision. A clean clone of `3e31d1e` has none of the 5.1 artifacts: the dovetail app, its spec and `output/` are gitignored, and this record is untracked. Copy only the figure in. Prefer a new held-out figure, because anyone who has read this record knows the dovetail answer.
- Same finish line: a **verified build** under [Requirement 3.3](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation). All source checks pass, a fresh reviewer who gets only the image, goal and HTML agrees on the same digest, and the HTML works offline and shows the no-WebGL fallback with restore guidance ([Requirement 1.3](requirements.md#requirement-1-reuse-the-viewer)).
- Same save-hook state in both arms. Record whether it fired.
- Alternate which arm runs first. Run at least two per arm and report each run, not only an average. One pair supports a statement about that pair only.

**Speed: with and without the workflow.**

- **Arm W.** Start `unfold-author` with the image and goal.
- **Arm H.** Same kit, starter, steering and guide, with no workflow invocation. The agent follows `AUTHORING.md`, as in task 5.1.
- A claim must name its baseline. Arm H measures what the workflow adds on top of the guide. A claim against having no guide at all needs a third arm with the guide and steering removed.

**Tokens: with and without the prebuilt viewer.**

- **Arm K.** Starter copy or kit helpers (`unfold-kit/`), as in task 5.1.
- **Arm S.** From-scratch three.js. Use the same `three` 0.187.0 dependency. Do not import `@2d3d/unfold-kit`, copy the starter, or read `unfold-kit/` or the reference apps. Remove them and the steering from the clone, and give the agent the guide's checking steps as a plain document so that only the viewer differs. It must still deliver one offline HTML file with selection, camera controls, reset and the no-WebGL fallback.
- Use the same workflow setting in both arms. Choose either both W or both H.

**Record for each run.**

| Field | Source |
| --- | --- |
| Run ID, arm, order | Author |
| Kiro product, version and build, model, effort | Kiro about or version output, session settings |
| Repository revision, figure SHA-256, goal text | `git rev-parse HEAD`, `shasum -a 256` |
| Start time, first-build time, first verified build time, wall-clock to first verified build | `date` at the first prompt and the reviewer's agreement time, as in the timeline above |
| Time spent waiting for the author or for evidence | Logged separately, then included in and subtracted from the wall-clock |
| Each correction: what was wrong, responsible file, and who caught it (builder model test, builder inspection, browser or offline check, save hook, fresh reviewer, author) | Run log, as in the corrections table above |
| Verification attempts and pauses | Workflow state (`verification-status.json`) or the run log |
| Verified HTML path and SHA-256 | `shasum -a 256` |
| **Total session tokens**: input, output and cached input as reported, for the builder session and each sub-agent including the reviewer, plus the sum | Kiro's session or usage report. Give the report's name and a screenshot or export. If Kiro reports only credits, record credits and say no token totals exist. |

### What an author must run to support a claim

1. **Find a usage report.** Before any run, confirm that the Kiro version in use reports total tokens for a session and its sub-agents. Note where the report appears. Without it, C1 and any token claim stay unsupported. Wall-clock alone cannot support them.
2. **Speed (C3, or any “faster” wording).** Prepare a clean clone and a held-out figure. Run arms W and H at least twice each in alternating order, all to a verified build, and fill in the table above.
3. **Tokens (C1).** Run arms K and S at least twice each to a verified build under the same conditions, and record total session tokens from the report.
4. **Add the runs** to this section with their HTML digests. State each claim only as the numbers show it, with its baseline, for example “on figure X, two runs each, median wall-clock A vs B”.

### Suggested rewording for the author

These documents were **not edited**. The author decides.

- **C1, `.kiro/specs/unfold-kit/requirements.md:7`.** Current: “An agent can use those pieces in each app and spend its time and tokens on the shapes, labels and behavior specific to the image.” Suggested: “An agent can reuse those pieces in each app and put its effort into the shapes, labels and behavior specific to the image. Requirement 4.2 defines how to measure whether this saves time or tokens.”
- **C2, `.kiro/specs/unfold-kit/requirements.md:55`.** Current: “…measure what it saves so I can evaluate it on a new figure.” Suggested: “…measure whether it saves time or tokens so I can evaluate it on a new figure.”
- **C3, `.kiro/steering/unfold-kit.md:7`.** Current: “An existing picture recipe can save work when its geometry fits.” Suggested: “When an existing picture recipe's geometry fits, it can supply the parts and interaction.” The injected `unfold-kit` rule carries the same sentence and would need the same change.
- **C4–C6.** No change needed. C4 states intent. C5 names what it measured and says what was not benchmarked. C6 is not about authoring.
