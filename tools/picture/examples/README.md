# Two studies from pictures

Both inputs are original PNG drawings. The coding agent supplies a short JSON annotation beside the picture. Both examples use the built-in question. The original pixels are embedded in the portable page and remain available offline.

| Picture | What the agent marked | Try the result |
| --- | --- | --- |
| [Registration plates](plates.png) | Three rectangular footprints in assembly order, with illustrative thickness. The builder derives elevation from overlap. [Recipe](plates.json) | Select **spacer** and replay its placement. The backing stays seated and the cap waits above it. [Open assembly](dist/plates.html) |
| [Drafting arm](arm.png) | Shoulder, elbow and tip from a single drawn pose. The link lengths follow from these points. [Recipe](arm.json) | Move the target partway, then switch elbow bends. The displayed angle changes at the same target distance. At full reach the branches meet. [Open arm](dist/arm.html) |

Run `npm ci` and `npm run build` at the root to build both pages and the existing examples. To rebuild only one, run `npm run picture -- tools/picture/examples/arm.png` or substitute `plates.png`. The picture command reuses the starter's viewer and the IK example's solver. The readout labels measurements in image pixels.

## Authoring context measured

Using `js-tiktoken` 1.0.21 with `o200k_base`, the previous first-build reading route totaled **3,234 text tokens** at revision `c9db907`. It comprised root AGENTS.md (656) and the starter's source.svg (535), experience.js (350), model.js (883) and model.test.js (810). At the time of measurement, the picture route required just **AGENTS.md (472)**. Both counts use the complete UTF-8 files, including their final newline.

The two new editable recipes are **139 tokens** for the plates and **52** for the arm. These are counts of the authored JSON files. The measurements exclude the image, user prompt, tool output, optional reading and agent reasoning. Total session tokens and elapsed authoring time have not been benchmarked.
