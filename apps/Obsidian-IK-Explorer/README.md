# IK Explorer · from a figure to an experience

Select a figure beside your reading, watch its linked drawing become a spatial model, then expand it or open the same state in a new window.

The first supported source is **Figure 1** in Kris Hauser's [Robotic Systems, Chapter 6](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK): the two-link arm with two configurations for one target. This is a **prepared, authored study**, with illustrative dimensions. Selecting another image captures a request for your coding agent; it does not pretend to reconstruct it automatically.

## Try the study

From the repository root:

```sh
npm run build -w obsidian-ik-explorer
npm test -w obsidian-ik-explorer
npm run dev -w obsidian-ik-explorer
```

- Open **http://127.0.0.1:5186/figure.html** for the corrected 2R figure, or open [dist/figure.html](dist/figure.html) directly.
- [dist/index.html](dist/index.html) preserves the original 3R study.
- The built files include JavaScript, styles, procedural geometry and the Three.js license. They work offline.

The 2R study opens at **Start (a)**, labeled **Fixed pose**. The arm stays still while you drag the red target or edit X/Y to choose a destination. Guidance above the scene and before the coordinate fields explains this behavior. Choose **Solution A (b)** or **Solution B (c)**, labeled **Move arm**, to animate to that destination. Once a solution is selected, the arm follows subsequent target changes. These names match the source figure: A is the lower-elbow pose and B the upper-elbow pose at the default target. Start is not counted as a third solution. Reduced motion switches poses immediately. You can move the target or try **Boundary / Outside**; a boundary shows a merged solution, and unreachable targets disable the solution choices.

Both joints remain in one fixed plane even when you orbit the model. X and Y are measured from the shoulder; the renderer retains its original Z-up domain coordinates internally. Positive displayed q₁/q₂ rotate counterclockwise in the source plane. A fixed pedestal is illustrative, not a third movable joint. Start/solution selection survives view changes, expansion and opening a new window; Reset returns to Start. Existing shared links retain their original pose and stable branch IDs.

The 3D view opens with the arm and its floor shadow. Turn on **Overlays → Plane guides** to see the target’s dashed projection lines.

Drag away from the red target to orbit. Shift-drag, right-drag, or drag with two fingers to pan left/right and up/down; scroll or pinch to zoom. With the viewport focused, Shift + arrow keys pan and Home recenters the camera. The ↺ button also recenters without changing the target, pose, or lesson. Camera panning survives view changes, sidebar expansion and opening a new window.

The 2D/3D buttons and slider move the camera and change the model's presentation without changing its target or solution. The two exploration ideas are freely selectable; there is no quiz or required sequence.

Both views show the source figure's notation by default, including in the sidebar: L₁/L₂ dimension marks, q₁/q₂ angle arcs with the selected A/B branch, the end point x(q), and target xᴅ. The **Labels** control in the full explorer can hide these marks; that choice is preserved when changing views or opening a new window.

## Use it beside the textbook in Chrome

1. Build as above. Open **chrome://extensions**, enable **Developer mode**, choose **Load unpacked**, and select this app's **extension** folder. The build also produces an identical distributable in **dist/extension**; either folder works after building.
2. Reload the [textbook page](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html). Click the first robot figure (alt text `fig:2RIK`). The extension opens its own Chrome sidebar.
3. The selected image and nearby context appear above the prepared 2R model. It starts in the drawing plane and transitions into 3D. Reduced motion skips the animation.
4. Use **Expand** for the complete explorer inside the sidebar, or **New window** for the full workspace. Target, branch, link lengths, overlays and camera state are preserved.
5. On other ordinary webpages, click the extension toolbar button, then choose an image; or right-click an image and choose **Explore in 3D**. Browser settings pages and built-in PDF viewers are outside this first implementation.

If the sidebar shows a build error, run the build command again, click **Reload** for IK Explorer in chrome://extensions, and reload the textbook tab. Both extension folders need the generated runtime files; no coding agent is needed to open the prepared study.

The sidebar keeps the actual image pixels, exact page URL (including any fragment), image URL, title, nearest preceding heading, caption, selected text and nearby text. The address-bar fragment can point to a different section after scrolling; it does not override the selected figure. Cross-origin images can use a visible-image crop when browser permissions allow it; otherwise the sidebar asks you to bring the whole image into view and select it again.

The prepared link matches the source page and exact Figure 1 image path. Creating a study for Figure 2 starts from the same mechanical IK Explorer. Its shoulder slider shows how each elbow bend rotates onto the target. Other source images use the general starter.

## Connect your own coding agent

Give your coding agent the [figure authoring instructions](AUTHORING.md) with the captured image and your question.

For an automatic local handoff, install and sign in to **Kiro CLI** or **Codex CLI** using their own setup. The desktop Kiro application alone is insufficient. Then copy this extension's ID from chrome://extensions or the sidebar's setup details and run:

```sh
npm run install:bridge -w obsidian-ik-explorer -- YOUR_EXTENSION_ID
```

The installer registers a Chrome native-messaging host for that extension only, on macOS or Linux. On macOS it installs the bridge, study templates and build dependencies under `~/Library/Application Support/IK Explorer/`, so Chrome can launch it when the checkout is on an external drive. Generated jobs live under `apps/Obsidian-IK-Explorer/.agent-jobs/` in that copy. On Linux the launcher uses the checkout. Rerun the installer after updating the bridge or changing the extension ID. It does not read or change your credentials.

In the sidebar, enter a question, choose your agent and click **Create with my agent**. This sends the selected image and captured context through your installed CLI and account; no model API key is needed by this project. Account usage is governed by the chosen agent.

- Kiro uses [ACP over stdio](https://kiro.dev/docs/cli/acp/), with image content, progress, cancellation and tool-permission requests displayed in the sidebar. An authentication error asks you to run `kiro-cli login`.
- Codex uses `codex exec --json --image` with workspace-write sandboxing. If a task needs approval that noninteractive execution cannot obtain, continue in the agent's own interface.
- Each request creates `.agent-jobs/<id>/` containing `source.png`, `source.json`, `REQUEST.md`, authoring guidance, the scene kit and an editable app copy. Figures 1 and 2 start with this explorer. Other figures start with the shared starter.
- Existing installed dependency directories are linked for builds. Keep those dependencies unchanged. The workspace copy is not an OS security boundary; the agent retains its own permissions.
- Only an actual built artifact is marked generated. A single-file preview is served on a random local URL and embedded separately from extension privileges. Keep Chrome/the bridge connected while using that URL. The files remain after disconnect.
- **Stop** terminates the current local agent process group. Job files are retained. The first version runs one request at a time.

**Download image + context request** is a portable alternative. Its JSON includes PNG bytes as `source.imageData`, the question and the authoring instructions. Ask another coding agent to extract the image into source.png, inspect it together with the text, and follow AUTHORING.md.

To uninstall the local bridge, remove `com.kiro.ik_explorer.json` from `~/Library/Application Support/Google/Chrome/NativeMessagingHosts/` (macOS) or `~/.config/google-chrome/NativeMessagingHosts/` (Linux). Remove the extension in chrome://extensions. Private captures and generated files stay local unless you explicitly send them to an agent or export them.

## Build and verification

```sh
npm run build
npm test
npm run test:e2e -w obsidian-ik-explorer
```

The regression test inspects Chrome's actual side-panel document using the unpacked source folder, and checks that its generated runtime files match the distributable. Browser tests use installed Google Chrome for the standalone app and Chrome for Testing for the unpacked extension. On macOS they discover an existing Playwright cache; otherwise set `IK_EXTENSION_CHROME` to its executable. No browser is downloaded by the suite. Screenshots are under `test/artifacts/`.

Checks cover planar/spatial inverse solutions, boundaries, state validation, source matching, source capture, keyboard/reduced motion, view transitions, pop-out continuity, and the actual packaged extension. A local ACP fixture checks image delivery and permission round trips. The end-to-end suite also runs a native-host fixture that creates a real job, builds its copied app, and verifies the restricted local preview. These fixtures do not call a model and are not evidence of a live Kiro or Codex generation.

## Architecture and limits

`skeleton` now owns viewport lifecycle, framing, camera input, projection, pointer rays and interpolation for this app. Its template build entry also bundles the standalone viewer. An app-owned world transform retains the original Z-up kinematics while using the kit's Y-up camera. Geometry, IK math, source matching, UI and agent adapters remain here.

The original 3R study solves position-only Z–Y–Y inverse kinematics with unrestricted angles. The 2R mode fixes base yaw and has only two movable joints. Neither model imposes joint limits, collisions, orientation constraints or hardware calibration. See [RESEARCH.md](RESEARCH.md) for the original derivation.

The procedural metal model and prior visual references are retained. Three.js remains MIT licensed. The selected textbook image is captured from the reader's page at runtime; it is not bundled in the extension or relicensed. Preserve the original source and its asset terms when sharing captures. Prepared Kiro steering does not establish that Kiro authored this implementation.
