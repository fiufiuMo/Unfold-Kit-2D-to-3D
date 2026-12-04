---
inclusion: manual
---

# Delegate implementation to Codex

Kiro owns `requirements.md`, `design.md`, and `tasks.md`. For the task the user selects, identify the relevant requirements, design constraints, and observable acceptance checks. Follow [AGENTS.md](../../AGENTS.md) and the [Unfold Kit authoring guide](../../unfold-kit/AUTHORING.md).

1. Check `git status --short` and the existing diff before delegating. From the repository root, run `codex exec --sandbox workspace-write --json` with a prompt naming the spec paths, task number, allowed scope, and checks. Attach the source image with `--image` when the task depends on it. Ask Codex to preserve existing work and report changed files, test results, and blockers. Leave spec updates and the task checkbox to Kiro. While Codex is running, keep Kiro's workspace access read-only.
2. Inspect the diff and any new files against the requirements. Run the relevant checks independently. For a scene change, open the built HTML and verify the requested interaction against the source using the authoring guide. Record the build and verification results.
3. If a check fails, send the expected result, observed result, and reproduction steps back with `codex exec resume <thread_id>`, using the ID from the initial run's `thread.started` event. Recheck the rebuilt result before marking the task complete. Report any checks that could not run.

Ask the user before destructive operations or deployment.
