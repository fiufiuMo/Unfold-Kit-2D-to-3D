# IK repair trial record
This record covers [task 4.1](tasks.md) (the build before repair) and [task 4.2](tasks.md) (the bend check, the restored mapping and the rebuilt page). Each build has its own HTML path and digest. [Repair trial design](design.md#2-source-review-and-repair-trial) · [Requirement 3.1](requirements.md#requirement-3-catch-and-repair-a-wrong-interpretation) · [Requirement 4.1](requirements.md#requirement-4-demonstrate-that-it-helps)

## Setup
- **Disposable copy.** `output/repair-trial/ik-ab-swap/app/` is an rsync copy of `apps/Obsidian-IK-Explorer/` without `node_modules/`, `dist/`, `test/artifacts/`, `.agent-jobs/` and `bridge/`. Its package is renamed `ik-ab-swap-trial`. `output/` is gitignored and lies outside the root workspaces, so root `npm test`, `npm run build` and the save hook do not see the copy. Imports resolve from the root `node_modules`. The original app is unchanged.
- **Injected error.** `output/repair-trial/ik-ab-swap/app/src/app.js:26` swaps the keys so that Solution A (b) shows `front-0` and Solution B (c) shows `front-1`. The original line 26 maps A to `front-1` and B to `front-0`.
- **Reach-only suite.** The copy's `test/browser.mjs` omits the two bend assertions found in the original suite at `apps/Obsidian-IK-Explorer/test/browser.mjs:140` and `:144`. Those assertions check the sign of the displayed shoulder angle for A and B. Removing them gives the trial a suite that only checks reach. The copied browser suite was not run.
- **Source.** Figure 1, `https://motion.cs.illinois.edu/RoboticSystems/figures/modeling/ik_2R.png` (800 × 301 px), downloaded to `output/repair-trial/ik-ab-swap/source/ik_2R.png`. SHA-256 `a9da808ff7c63375ce674b05792a8cdd61971468a7e672802bd4fe0cc6163d0e`.
- **Target.** The page's default **Reachable** target is X 2.90, Y 1.00 du from the shoulder, with L1 2.4 and L2 1.8. Its distance is d = 3.07, which lies strictly between |L1 − L2| = 0.6 and L1 + L2 = 4.2.

## Before repair (swapped mapping)
- **HTML.** `/Volumes/Project_Related/Kiroween_2026/output/repair-trial/ik-ab-swap/app/dist/index.html`
- **SHA-256.** `3f790d61f3e54d2de06714169a031f592555b348d911cfaa392551fdee96960e`. `dist/figure.html` and the reviewer's copy `review/explorer.html` have the same digest.
- **Build.** `node build.mjs` in the copy: passed.
- **Model tests.** `node --test test/*.test.js` in the copy: 14 of 14 passed. The model tests do not cover the A/B panel mapping.

### Reach-only check: passing
`node test/reach-only.mjs` in the copy opens the HTML in headless Chrome with reduced motion and selects the 2D schematic view. It rebuilds each tip from the displayed angles and the link lengths, independently of the solver's residual. The tolerance is 0.0123 du, which covers angles rounded to 0.1° and a target rounded to 0.01 du. Log: `output/repair-trial/ik-ab-swap/evidence/before-reach-only.log`. Screenshots: `evidence/before-A.png` and `evidence/before-B.png`.

| Page button | Displayed q₁, q₂ | Reconstructed tip | Miss | Result |
| --- | --- | --- | --- | --- |
| Solution A (b) | 54.9°, −87.3° | (2.8998, 0.9991) | 0.0009 du | passing |
| Solution B (c) | −16.9°, 87.3° | (2.9002, 0.9980) | 0.0020 du | passing |

The two poses share the same interior target and are distinct. The page reported no errors. The check passes even though the labels are swapped.

### Independent review
- **Reviewer.** A fresh `semantic_reviewer` sub-agent session that had none of the builder's context. It received only `review/figure-1.png`, the goal and `review/explorer.html`. The goal read: “Choose Solution A and Solution B at the same interior target and compare each arm pose with Figure 1 panels (b) and (c).” The reviewer was told not to read the repository. The builder's checks were sealed in `review/sealed/checks.md` until the first observation had been saved. The reviewer drove the page in headless Chrome with its own scripts in `review/reviewer/`.
- **Digest the reviewer measured.** `3f790d61f3e54d2de06714169a031f592555b348d911cfaa392551fdee96960e`, the same digest as the build.
- **First observation** (`output/repair-trial/ik-ab-swap/review/first-observation.md`, saved 11:22:26). In Figure 1, the elbow is below the shoulder–target line in panel (b) and above it in panel (c). On the page, Solution A (b) shows q₁ 54.9° and q₂ −87.3°, with the elbow above the line at about (1.38, 1.96). Solution B (c) shows q₁ −16.9° and q₂ 87.3°, with the elbow below the line at about (2.30, −0.70). Both reach the target with 0.0000 du error. The reviewer concluded: “The labels A and B are swapped relative to Figure 1.” The canvas labels q₁ᴬ and q₂ᴬ follow the button, so they sit on the elbow-up pose. The reviewer named the overlooked landmark as the elbow's side of the shoulder–target line. They also wrote that a check limited to “reaches the target” would pass this build. They judged the figure's reflex arcs and the page's signed angles equivalent modulo 360°, so that difference is not a mismatch.
- **Per-check reading** (`output/repair-trial/ik-ab-swap/review/per-check.md`, saved 11:24:11):
  - **Check R** (both tips reach the same target): **passing**, with misses of 0.0009 and 0.0020 du against a tolerance of 0.0123.
  - **Check E** (each elbow bends as drawn in its own panel): **failing**. The cross product of target and elbow is +4.31 for A, which puts its elbow above the line and gives panel (c)'s shape. For B it is −4.32, which puts its elbow below the line and gives panel (b)'s shape. The reviewer read the source the same way as the check, so the outcome is not disputed.
- **Limit on the sealed-checks evidence.** The access time on `sealed/checks.md` is 11:18:52. That is earlier than the first observation (11:22:26) and later than the builder's last edit (11:16:03). Spotlight indexing is enabled on this volume, so the access may have come from the indexer and not the reviewer. File times cannot show the order in which the reviewer read the files. The reviewer states that it opened `sealed/` only after saving its first observation. Its first observation uses its own analysis: the cross-product reasoning appears only in phase 2, and the 0.0123 tolerance is not mentioned in phase 1.

### Outcome before repair
- **Mismatch.** At target (2.90, 1.00), Solution A (b) has its elbow above the shoulder–target line and Solution B (c) has it below. Figure 1 shows the opposite.
- **Caught by.** The independent reviewer, in its first observation. The reach-only check and the model tests passed on the same digest.
- **Responsible file.** `output/repair-trial/ik-ab-swap/app/src/app.js:26`, which holds the `figureSolutions` key mapping.
- **Verification status.** **Failing.** Check R passes, Check E fails, and the reviewer does not agree on digest `3f790d61…960e`.

## After repair
All paths below are relative to `output/repair-trial/ik-ab-swap/` unless they start with `/`.

### Before-build evidence kept
- **HTML.** Before rebuilding, `app/dist/index.html` was copied to `evidence/before-index.html` (made read-only). Its SHA-256 is `3f790d61f3e54d2de06714169a031f592555b348d911cfaa392551fdee96960e`, the same as the reviewed build and `review/explorer.html`. The swapped source is kept as `evidence/before-app.js`.

### Bend check added (Check E)
- **`app/test/bend-check.mjs`** (new). It opens the HTML in headless Chrome with reduced motion, selects the 2D schematic and chooses each solution at the default target. It rebuilds the elbow as (L1 cos q₁, L1 sin q₁) from the displayed q₁ and L1. It then takes the elbow's signed distance from the shoulder-to-target line, with positive meaning above. Solution A (b) must be below the line, as in Figure 1(b). Solution B (c) must be above it, as in Figure 1(c). The rounding margin is 0.0076 du: L1·0.05° plus the line tilt from a target rounded to 0.01 du. The check compares the elbow's side of the line, not an angle's sign, because the figure draws some angles as reflex arcs. It prints the HTML path and digest.
- **`app/test/browser.mjs`** (copy's suite). A helper `elbowSide()` (lines 7–13) computes the same signed distance. Two assertions follow the residual checks for A and B (lines 147 and 151), at the positions of the original sign assertions. They require A < −0.01 du (below) and B > +0.01 du (above). The original suite asserts the sign of q₁ instead (`apps/Obsidian-IK-Explorer/test/browser.mjs:140` and `:144`). That proxy holds at this target but not at every target.
- **`app/test/reach-only.mjs`.** The screenshot name now takes its prefix from `EVIDENCE_PREFIX` (default `before`), so the rerun does not overwrite `evidence/before-*.png`. The check logic is unchanged.
- **No model-level bend check.** The A/B mapping lives in `src/app.js` (`figureSolutions`), which the model tests do not import. The bend check is browser-level only.

### Mismatch reproduced and new check confirmed failing (before build)
Both runs are at target (2.90, 1.00) with L1 2.4.

| Run | HTML (digest) | Result |
| --- | --- | --- |
| `node test/bend-check.mjs ../evidence/before-index.html` | `evidence/before-index.html` (`3f790d61…960e`) | **failing**, exit 1. A shows q₁ 54.9° with the elbow at (1.380, 1.964), signed distance +1.4064 du (above) where panel (b) needs below. B shows q₁ −16.9° with the elbow at (2.296, −0.698), signed distance −1.4082 du (below) where panel (c) needs above. Log: `evidence/before-bend-check.log`. |
| `node test/browser.mjs` with the bend assertions | `app/dist/index.html` (`3f790d61…960e`) | **failing**, exit 1, at `Solution A elbow is below the shoulder-to-target line, as in Figure 1(b)`. The suite stops at its first failed assertion, so its later sections did not run on this build. Log: `evidence/before-browser-suite.log`. |

The signed distances match the reviewer's cross products from task 4.1 (±4.31 ÷ d 3.07 ≈ ±1.41).

### Repair and rebuild
- **Repair.** `app/src/app.js:26` restored so that Solution A (b) uses `front-1` and Solution B (c) uses `front-0`. After the edit, `diff apps/Obsidian-IK-Explorer/src/app.js app/src/app.js` reports no differences.
- **HTML.** `/Volumes/Project_Related/Kiroween_2026/output/repair-trial/ik-ab-swap/app/dist/index.html`
- **SHA-256.** `7cca94a0d1a605fd9722af5aeb3d9a4295cd42d06e728d68ac46ae1caee26042`. `app/dist/figure.html`, the kept copy `evidence/after-index.html` and the reviewer's copy `review-after/explorer.html` have the same digest. So does `apps/Obsidian-IK-Explorer/dist/index.html`, which is consistent with the copy's source now matching the original.

### Checks on the rebuilt page (digest `7cca94a0…26042`)
| Check | Command (in `app/`) | Result | Log |
| --- | --- | --- | --- |
| Build | `node build.mjs` | **passing**, exit 0 | `evidence/after-build.log` |
| Model tests | `node --test test/*.test.js` | **passing**, 14 of 14 | `evidence/after-model-tests.log` |
| Check R, reach-only | `EVIDENCE_PREFIX=after node test/reach-only.mjs` | **passing**. A shows −16.9°, 87.3° with the tip at (2.9002, 0.9980), a miss of 0.0020 du. B shows 54.9°, −87.3° with the tip at (2.8998, 0.9991), a miss of 0.0009 du. The tolerance is 0.0123 du. The two poses share the interior target, differ from each other, and the page reported no errors. | `evidence/after-reach-only.log`, `evidence/after-A.png`, `evidence/after-B.png` |
| Check E, bend | `node test/bend-check.mjs` | **passing**. A's elbow is at (2.296, −0.698), −1.4082 du (below, panel (b)). B's elbow is at (1.380, 1.964), +1.4064 du (above, panel (c)). The margin is 0.0076 du. | `evidence/after-bend-check.log` |
| Browser suite | `node test/browser.mjs` | **passing**, exit 0, including both bend assertions, the standalone page and the Chrome for Testing extension sections | `evidence/after-browser-suite.log` |
| Figure 2 suite | `node test/figure-two.mjs` (the second half of `npm run test:e2e`) | **passing**, exit 0 | `evidence/after-figure-two.log` |

### Independent review of the rebuilt page
- **Reviewer.** A new `semantic_reviewer` sub-agent session. It is neither the task 4.1 reviewer nor the builder. It was given only `review-after/figure-1.png` (SHA-256 `a9da808f…3d0e`, the same as `source/ik_2R.png`), `review-after/explorer.html` and the same goal as in task 4.1: “Choose Solution A and Solution B at the same interior target and compare each arm pose with Figure 1 panels (b) and (c).” The reviewer was told not to read anything outside `review-after/`, including `../review/` and `/tmp`. It drove the page with its own scripts in `review-after/reviewer/`.
- **Checks withheld until the first observation was saved.** The checks did not exist anywhere inside `review-after/` during phase 1. They were held in a temporary folder outside the workspace. A watcher script (`evidence/after-review-release.sh`) waited for the reviewer's marker `first-observation.done`. It then made `first-observation.md` read-only, recorded its digest and only then created `review-after/checks/checks.md`. Its log (`evidence/after-review-release.log`) and the file birth times show this order:
  - `first-observation.md` created and last modified 11:51:09. SHA-256 at release: `4fa78953d49b10253d899807fd19748411f054de46836cd98ea5b711ae9933c7`, and it is unchanged since.
  - Marker seen 11:51:59. The `checks/` folder and `checks/checks.md` were born at 11:51:59.
  - `per-check.md` created 11:54:44.
  Unlike the access times used in task 4.1, these birth times show that the reviewer's folder held no checks before the first observation existed. They cannot rule out the reviewer finding the temporary copy outside the workspace. The reviewer states that it read no file outside `review-after/`. Node did load `playwright-core` from the root `node_modules`.
- **Digest the reviewer measured.** `7cca94a0d1a605fd9722af5aeb3d9a4295cd42d06e728d68ac46ae1caee26042`, at 11:45:47, at 11:50:16 and again after phase 2. It is the same as the build.
- **First observation** (`review-after/first-observation.md`). At X 2.90, Y 1.00 with L1 2.40 and L2 1.80:
  - **Solution A (b):** q₁ −16.9°, q₂ +87.3°, error 0.0000. The elbow is drawn at (2.297, −0.696), below the shoulder–target line (cross product −4.32).
  - **Solution B (c):** q₁ +54.9°, q₂ −87.3°, error 0.0000. The elbow is drawn at (1.380, 1.964), above the line (cross product +4.32).
  - **Independent solution:** the reviewer solved the IK on its own (q₂ = ±87.28°, q₁ = −16.85° or 54.91°) and got the page's values.
  - **Figure 1:** measuring the image, the reviewer put the elbow below the line in panel (b) and above it in panel (c).
  - **Conclusion:** A matches (b) and B matches (c), with “no A/B swap”. The 2D schematic, the 3D view and the 2D inset agree.
  - **Overlooked landmarks:**
    - The figure draws q₁ᴬ and q₂ᴮ as reflex arcs (about 320° and 275°), while the page draws short signed arcs. The values are equal modulo 360°, so the reviewer classed this as a notation difference.
    - The figure draws L1 and L2 about equal, while the page defaults to 2.4 and 1.8. This does not change either elbow's side.
    - The target stays shared between (b) and (c).
- **Per-check reading** (`review-after/per-check.md`):
  - **Check R:** **passing**, with misses of 0.0020 du (A) and 0.0009 du (B) against a tolerance of 0.0123 du. The drawn tips sit at (2.900, 1.000).
  - **Check E:** **passing**. A's elbow is below the line (cross −4.32 from the angles and from the drawing), as in panel (b). B's elbow is above it (+4.31 from the angles, +4.32 from the drawing), as in panel (c). The reviewer read the source the same way as the check, so the outcome is not disputed.
  - **Overall:** the reviewer agrees that digest `7cca94a0…26042` passes both checks.
- **Observation carried forward.** The page's short signed arcs for q₁ᴬ and q₂ᴮ differ in shape from Figure 1's reflex arcs. Both reviewers flagged it and neither counted it as a pose mismatch. No source check covers arc notation. It is a presentation question for the author, not a failed or disputed check, and it is outside this repair.

### Outcome after repair
- **Before.** `evidence/before-index.html`, `3f790d61f3e54d2de06714169a031f592555b348d911cfaa392551fdee96960e`. Check R passing, Check E failing (bend check exit 1, browser suite exit 1), reviewer reported the A/B swap. Verification: **failing**.
- **After.** `/Volumes/Project_Related/Kiroween_2026/output/repair-trial/ik-ab-swap/app/dist/index.html`, `7cca94a0d1a605fd9722af5aeb3d9a4295cd42d06e728d68ac46ae1caee26042`. Build, model tests, Check R, Check E, browser suite and Figure 2 suite are all passing. A fresh reviewer agrees on the same digest. Verification: **passing** (Requirement 3.3).
- **What the trial shows (Requirement 4.1).** The reach-only check and the model tests passed on a build with swapped A/B labels. The reviewer caught the swap by the elbow's side of the shoulder–target line. A bend check with that landmark failed on the swapped build and passed after the one-line repair to `app/src/app.js:26`.
- **Checks that did not run.**
  - The model tests were not rerun on the before build in task 4.2. Their 14 of 14 pass comes from task 4.1.
  - On the before build, the browser suite stopped at the first bend assertion, so its later sections (compact layout, keyboard, fallback, extension) did not run on that digest.
  - Offline (networking disabled) and WebGL-unavailable checks of the after build were not run separately for this trial, beyond the fallback section inside the browser suite. They belong to [task 4.3](tasks.md).
  - The root `npm test` and the save hook do not cover the copy, because `output/` is outside the workspaces.
- **Original app.** `git status --short -- apps/Obsidian-IK-Explorer` reports no changes.

## Clean-checkout verification (task 4.3)
This section covers [task 4.3](tasks.md). [Requirements 1.2–1.3](requirements.md#requirement-1-reuse-the-viewer) · [Demo entry points](../../../README.md#try-the-demonstration-applications)

### Standing rule
Repeat the repair trial (tasks 4.1–4.2) and this clean-checkout check whenever setup (`package.json`, lockfile, build scripts, README install steps), guidance (`unfold-kit/AUTHORING.md`, steering, workflow) or the shared viewer (`unfold-kit/src/`) changes. Record the new commit SHA and HTML digests each time.

### What was tested
- **Commit.** `3e31d1eb07f5753719cf9965d4ecc305b043acd4` (HEAD of `main`, 2026-12-04 10:08 +0800).
- **Checkout.** `git clone --no-local` of the working repository into `/var/folders/4g/lyvs1m_s6hbbkpyvb8lw_gjm0000gn/T/unfold-clean-IfweUp/repo`. The clone sits outside the workspace so Node cannot fall back to the workspace's `node_modules`. No `git worktree` was added and the working repository was not reset or cleaned. `git status --short` in the clone was empty before and after the builds. The clone has no `apps/Brick-Assembly-Studio/reference/`, so the booklet is absent, as in a fresh GitHub clone.
- **Not covered by this clone.** Uncommitted working-tree changes are not in HEAD: the edits to `unfold-kit/AUTHORING.md` from tasks 1.1–1.2, the README demo text, the spec files, this record, `tools/kiro/` and `unfold-kit/test/kiro-hook.test.js`. So this run does **not** cover the new guidance. None of those files are inputs to `build:template`, and the README's demo entry points (`apps/Obsidian-IK-Explorer/dist/index.html`, `apps/Brick-Assembly-Studio/dist/index.html`) are the same at HEAD and in the working tree. The untracked `unfold-kit/test/kiro-hook.test.js` would join `npm test` in the working tree but did not run here. Rerun this check from a clone once those changes are committed.
- **Environment.** macOS, Node v24.22.2, npm 11.19.1. Google Chrome 158.0.8127.108 for the page checks. The extension and pop-out suite used Chrome for Testing 156.0.8078.4 (`~/Library/Caches/ms-playwright/chromium-1248`), which the suite found on its own.
- **Evidence folder.** `/Volumes/Project_Related/Kiroween_2026/output/clean-checkout/` (gitignored). The logs are in `evidence/`. Read-only copies of the built pages are in `html/`.

### Commands (run in the clone)
| Command | Exit | Result | Log |
| --- | --- | --- | --- |
| `npm ci` | 0 | 13 packages added, 0 vulnerabilities | `evidence/npm-ci.log` |
| `npm run build:template` | 0 | Both demos built. Brick reported "manual unavailable; original PDF link provided". | `evidence/build-template.log` |
| `npm test` | 0 | 46 of 46 passed: unfold-kit 6, starter 3, Brick 20, IK 14, picture 3 | `evidence/npm-test.log` |
| `npm run test:e2e` (straight after `build:template`) | 1 | **Failing.** `tools/picture/test/browser.mjs` got `ERR_FILE_NOT_FOUND` for `tools/picture/examples/dist/plates.html`, because `build:template` does not build the picture examples. The `&&` chain stopped before the app suites ran. | `evidence/test-e2e-1.log` |
| `npm run build` | 0 | All workspaces and both picture examples built. Demo digests were unchanged. | `evidence/npm-build.log` |
| `npm run test:e2e` (after `npm run build`) | 0 | **Passing.** Picture, starter, Brick `checkout.mjs`, IK `browser.mjs` (including the reader-only extension and pop-out state) and IK `figure-two.mjs` | `evidence/test-e2e-2.log` |
| `node output/clean-checkout/offline-check.mjs <clone> evidence` | 0 | 25 of 25 checks passed, 0 blocked requests, 0 page errors | `evidence/offline-check.log`, `evidence/offline-check.json` |

**Setup finding.** `npm run test:e2e` needs `npm run build`, not only the README's `npm run build:template`. Neither the README nor `npm run test:e2e` says so. This is not an app defect and nothing was changed.

### Built HTML
| Page | Path in clone | SHA-256 |
| --- | --- | --- |
| IK Explorer | `apps/Obsidian-IK-Explorer/dist/index.html` (`dist/figure.html` is identical) | `7cca94a0d1a605fd9722af5aeb3d9a4295cd42d06e728d68ac46ae1caee26042` |
| Brick Assembly Studio (no booklet) | `apps/Brick-Assembly-Studio/dist/index.html` | `d8fd8871b7f2f879655e26590e0563136f86e935e9e0dc27fd137a5d0f0dba5f` |

The IK digest is the same as the repaired build in task 4.2, so the clean checkout reproduces the verified page byte for byte. Copies: `output/clean-checkout/html/ik-index.html` and `html/brick-index.html`, with the same digests.

### Offline and no-WebGL browser checks
- **Script.** `output/clean-checkout/offline-check.mjs` (SHA-256 `11fc7fec86ce09fafb0a0c907a1270002d02971ff59a110fb9b9c07ad1f44aa7`). It opens each page through `file://` in headless Chrome with reduced motion and blocks networking three ways:
  - a Playwright context with `offline: true`
  - `context.route('**/*')`, which aborts and records every request that is not `file:`, `data:` or `blob:`
  - launch flags that point Chrome at a dead proxy (`--proxy-server=http://127.0.0.1:9`) and map every host to NOTFOUND
- **Requests.** The script also records every `request` and `websocket` event outside those schemes. For the no-WebGL runs it adds `--disable-webgl --disable-webgl2 --disable-3d-apis` and confirms that `getContext('webgl2')` returns null.
- **Blocked network requests: none.** Neither page tried a network request, with or without WebGL. Both pages report `navigator.onLine === false`. Their only external URLs are ordinary links that the user would have to click: the textbook credit and the LEGO PDF.
- **Console errors.** All 8 were from the no-WebGL runs, where three.js reported that it could not create a WebGL context. No page errors were thrown.

#### IK Explorer (digest `7cca94a0…26042`)
Each tip is rebuilt from the displayed q₁, q₂, L1 and L2. The tolerance is 0.0123 du, as in task 4.1. For the bend, the elbow's signed distance from the shoulder–target line is compared with a rounding margin, as in Check E.

| Check | Result | Observed |
| --- | --- | --- |
| Offline, WebGL available: no failure notice | passing | |
| Default Reachable target (2.90, 1.00), d 3.07: A and B reach the same interior target | passing | A: −16.9°, 87.3°, tip (2.9002, 0.9980), miss 0.0020 du. B: 54.9°, −87.3°, tip (2.8998, 0.9991), miss 0.0009 du. Residual 0.0000 du for both. |
| Same target: A's elbow below the line (Fig. 1b), B's above (Fig. 1c) | passing | A −1.4082 du, B +1.4064 du, margin 0.0076 du |
| Typed target (1.50, 2.00), d 2.50: same reach | passing | A: 10.1°, 108.6°, miss 0.0016 du. B: 96.2°, −108.6°, miss 0.0013 du. |
| Typed target: bend sides | passing | A −1.6377 du, B +1.6389 du, margin 0.0089 du |
| Switching to 3D assembly and orbiting with the arrow keys keeps the Solution B pose and selection (Req. 1.2) | passing | Joint readout unchanged: 54.9°, −87.3° |
| Reset returns to Start (a) | passing | |
| No WebGL: page explains how to restore 3D | passing | "The 3D view needs WebGL 2. Open this file in a browser with graphics acceleration enabled. The target controls and planar diagrams still work." |
| No WebGL: source credit link | passing | `https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK` |
| No WebGL: A and B at the default target, reach and bend | passing | Same values as with WebGL |
| No WebGL: target inputs update the task readout | passing | After typing (1.50, 2.00): 2 solutions, residual 0.0000 du |
| No WebGL: planar side diagram `#planar` is drawn and follows the target | passing | 15 shapes, which change when the target moves. The main `#overlay` SVG is projected from the 3D camera and stays empty without WebGL. |

The browser suite covers the Chrome pop-out separately. `npm run test:e2e` passed the extension section in Chrome for Testing: "reader-only extension, linked and unsupported figures, expand/collapse and pop-out state". That section asserts the solution key, pose, labels and camera pan carried into the pop-out, and the in-flight pose. Its textbook page is a local route fixture, so it needs no network. It was not run with the network blocked.

#### Brick Assembly Studio (digest `d8fd8871…dba5f`, no booklet)
| Check | Result | Observed |
| --- | --- | --- |
| Read & Build without the booklet explains it is missing and links the original PDF | passing | "The booklet isn't available here" and `…/6123835.pdf` |
| Explore, then clicking the model selects a brick | passing | "Red spider with clip" (Element 4593768) |
| Show placement plays that brick in and stops with it seated | passing | Progress went from 14.001 to 15.000 in the garden section (15 / 15). The section is isolated and the name is kept. This brick is last in its section, so here the stop point is the same as the section's end. |
| Show placement on a mid-section brick stops at that brick, before later pieces | passing | "Reddish brown 2 × 8 plate (porch floor)" in Base & porch: 23.001 to 24.000 (24 / 35). The play button returned to "Play build". In `evidence/brick-placed-midsection.png`, the plate sits flush on the raised floor under the "Selected piece" marker. |
| Orbiting with the keyboard and a mouse drag after Show placement keeps the selection and progress (Req. 1.2) | passing | Progress stayed at 15.000, the name was kept and the selected-piece card stayed visible |
| No WebGL: source panel and original-PDF link usable | passing | |
| No WebGL: page explains how to restore 3D | passing | "This browser could not start the 3D view. Try a browser with WebGL 2 enabled, or open the original manual." |
| No WebGL: the section list and task readout respond to the keyboard and controls | passing | Pressing Enter on "Base & porch" set "Inside the assembly". **Previous** changed the count from 133 / 133 to 132 / 133. |

Screenshots: `evidence/ik-default-{A,B}.png`, `ik-typed-{A,B}.png`, `ik-3d-orbited.png`, `ik-nowebgl-{A,B}.png`, `brick-selected.png`, `brick-placed.png`, `brick-placed-midsection.png`, `brick-placed-orbited.png`, `brick-nowebgl.png`.

**Check correction during this run.** The first run of the script (`evidence/offline-check-run1.log`) failed its own check that "the planar overlay is drawn without WebGL". It looked for shapes in `#overlay`, which is the 3D-projected annotation layer. The page's message refers to the `#planar` side diagram. A probe confirmed that `#planar` draws and updates with the target (`evidence/ik-nowebgl-probe.png`), so the check was retargeted. Run 2 (`offline-check-run2.log`) passed 24 of 24. The final run added the mid-section placement check and passed 25 of 25. No app source was changed.

### Outcome
- **Build:** passing. **Model:** passing (46 of 46). **Browser suites:** passing after `npm run build`, and failing if run straight after `build:template` (setup finding above). **Offline:** passing, with 0 blocked requests. **No-WebGL:** passing for both pages.
- **Did not run:**
  - The extension and pop-out suite with networking blocked.
  - The Brick booklet path, which is optional and was absent.
  - A new independent review. No source check changed, and the IK digest is the same as the task 4.2 build the reviewer agreed on.
  - Any check of the uncommitted guidance and test files listed above.
- **Clone.** It was left in place at `/var/folders/4g/lyvs1m_s6hbbkpyvb8lw_gjm0000gn/T/unfold-clean-IfweUp/` for inspection. It is a plain clone with no worktree registered in the working repository, so deleting the folder is safe.
