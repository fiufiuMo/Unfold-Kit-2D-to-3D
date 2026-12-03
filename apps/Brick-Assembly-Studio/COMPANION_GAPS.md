# Brick Assembly: gaps in the companion experience

Recorded: December 1, 2026  
Status: Initial assessment and subsequent research retained below. The latest implementation keeps the original PDF primary and adds assembly playback for every page. See the final section for current coverage and verification.

## User feedback

The model is improving, but the experience does not yet feel like a useful companion. The user identified [IK Explorer](../Obsidian-IK-Explorer/README.md) as a stronger example.

Recent corrections to hand grips and exploded-view alignment improved visual accuracy. They did not resolve the underlying question: when a builder is confused, how does this application help them understand the problem and continue building?

## Main gap

Brick Assembly makes the user work out how the viewer can help. Its primary invitation is to explore a model, select sections, and replay construction. A builder's immediate need is usually more specific: “I am on this instruction, and I do not understand this connection.”

IK Explorer has a clearer relationship between a question, an interaction, and feedback. Its prepared study starts from a selected textbook figure and the question of how two arm configurations reach one target. Moving the target changes the solutions and reachability feedback. The reader can keep the source in view and preserve the experiment when expanding it.

This comparison concerns the implemented, prepared IK study; it is not evidence of general understanding or automatic reconstruction of arbitrary figures.

## Gaps to address

| Moment | Behavior at the initial assessment | Why it falls short |
| --- | --- | --- |
| Enter from the user's task | The interface emphasizes six sections, 133 pieces, and playback. The manual is secondary. Generic **Help with a step** initializes House step 18. | Builders must translate their current instruction and uncertainty into the viewer's navigation. Help does not begin from their actual place. |
| Make interaction meaningful | Orbit, isolate, and replay reveal authored geometry. Most interactions leave the explanation unchanged. | Seeing another angle does not necessarily explain why a connection works, which orientation is correct, or what the builder should check. |
| Respond to the user's situation | The spider repair flow asks whether the builder sees an exposed side stud or a plain brick, then gives different repairs. Guided help is limited to steps 15–18. | This is a useful beginning, but it is one scripted case inside a broader explorer. Other uncertainties have no equivalent path. |
| Help the user continue | Playback progress measures the animation. “Everything in its place” can appear independently of physical construction. The spider flow preserves a return to step 18; leaving help returns to the explorer. | The application does not generally distinguish watching a demonstration from completing a physical step, confirm that help resolved the uncertainty, or maintain a persistent builder session. |

## Trust and fidelity

The user had to inspect the helper and identify incorrect hand orientations and misaligned pieces. A companion should reduce the builder's checking effort. Convincing rendering alone cannot establish that the instruction is correct.

Geometry corrections remain necessary, especially at the connection being explained. However, additional whole-model polish should not substitute for demonstrating that the product resolves a real uncertainty. The fixed reference render also comes from the same authored model; it is not independent confirmation that the model matches the manual.

## What is already worth keeping

- The existing spider repair branch asks for an observation and responds with a relevant repair.
- Returning from the pillar check preserves the selected piece and placement at step 18.
- Part identities, manual mappings, close-up views, placement playback, keyboard controls, and reduced motion provide a useful foundation.
- Whole-model exploration can remain a secondary tool for builders who need broader context.

## Proposed next milestone

Make one complete assistance episode the primary experience. A concrete candidate comes directly from this conversation: **“Which way should this hand face?”**

1. Keep the relevant manual instruction visible and retain the builder's place.
2. Let the builder identify the confusing hand or connection.
3. Show a focused close-up from an angle that corresponds to the instruction.
4. Compare the relevant orientations and explain how the shaft passes through the hand's opening.
5. Let the builder confirm whether the explanation resolved the uncertainty or indicate what still looks different.
6. Return to the same instruction so they can continue building.

The existing spider repair flow is another candidate to promote and complete. At the time of assessment, these were proposed alternatives, not commitments to build both. Explicit user choices are sufficient for an initial episode; photo recognition and general-purpose AI assistance are not prerequisites.

This direction follows the [project's original companion principles](../../PROJECT_PLAN.md#2-product-vision-help-where-people-are-reading): preserve the source, give each interaction a question to answer, and support returning to the original activity.

## How to check usefulness

Observe a builder working through the chosen ambiguity. Check whether they can find relevant help, understand the connection, and resume the correct manual step without being coached through the interface. Record unresolved confusion and whether the help actually changes their understanding. Passing rendering and browser tests does not establish this outcome.

## Evidence and limits

This assessment uses the user's feedback and screenshots, a current Brick Assembly screen capture, and inspection of both applications' local implementations. Browser control failed after the current-screen capture, so the remaining flow comparison was checked in code rather than through a complete live walkthrough. No builder study was conducted. The recommendations are product hypotheses to validate, not measured usability results.

## Implementation — December 1, 2026

The first milestone promotes a complete hand-orientation episode and retains the existing spider repair. **Build companion** is the default workspace; **Explore model** remains available as a secondary workspace. No general-purpose chat, image recognition, new dependency, or shared-kit abstraction was added.

| Gap | Implemented change | Remaining limit |
| --- | --- | --- |
| Start from the builder’s task | A booklet-location picker starts at Characters, page 3, or the saved location. The source reference stays beside the focused model on wide screens and can be expanded on small screens. | Supported locations are Characters and House steps 15–18. The reference is authored from the same model; the original PDF must be selected locally to appear beside it. |
| Make manipulation answer a question | Broom and bucket choices frame the relevant hand. Wrist controls compare orientations, keep the wrist seated, move the accessory clear, and explain its relationship to the opening. | This compares an authored incorrect orientation with the authored correct grip. It does not measure the user’s physical hand angle. |
| Respond to an observation | “Still not matching” distinguishes a differently oriented opening from an aligned but loose connection. The existing spider flow retains its exposed-stud and plain-brick repair branches. | The checks are scripted and bounded. They cannot diagnose arbitrary damage, wrong parts, or other instructions. |
| Help the builder continue | An explicit helpfulness confirmation returns to the same instruction overview. Local persistence keeps the step, selected connection, comparison and spider repair return point; reload never starts playback. | Confirmation records the builder’s judgment of the explanation, not physical completion. The selected PDF and explorer camera are not persisted across reloads. |
| Keep demonstration separate from progress | The explorer labels playback as a build demonstration and completion as “Demonstration complete.” | There is deliberately no inferred physical build progress. |

The mobile flow places the question before the model, manipulation controls after it, and helpfulness confirmation last. Keyboard controls, reduced motion, readable failure guidance and manual access remain available. Invalid saved state starts a fresh session; unavailable storage leaves the flow usable in the current tab.

### Verification and next decision

The production build and all 12 model/session checks pass. These cover the seated wrist, actual orientation changes, detached comparison accessories, restored grips, and rejection of malformed saved sessions. The Chrome suite passes for the assistance episode, observation-specific copy, return to the instruction, reload continuity, repair continuation, existing explorer behavior, keyboard use, reduced motion, responsive layouts, and unavailable-storage/WebGL fallbacks. Desktop hand close-ups and the mobile flow were visually reviewed from the screenshots in `test/artifacts/`.

The remaining product question is whether a builder can resolve the hand ambiguity and continue without coaching. Run the short observation described above before broadening help to more manual steps. Automated checks establish behavior and geometry constraints; they do not establish usefulness to physical builders.

## Builder pain points and next priorities — December 1, 2026

The user supplied a Gemini-generated list of building and instruction difficulties as a starting point for improving this app. The product direction emerging from that discussion is to help builders answer three questions: **“Which piece?”, “Where exactly?”, and “Why doesn’t mine match?”**

### Evidence and interpretation

Builder discussions corroborate color ambiguity, including browns and difficulties for people with color-vision differences, and missed additions whose consequences emerge many steps later. These are qualitative reports, not a representative study or a ranking of frequency. See the discussions of [instruction colors](https://www.reddit.com/r/lego/comments/1k1ppad) and [older instructions, missed pieces, and backtracking](https://www.reddit.com/r/lego/comments/17o1nxf).

LEGO acknowledges that sticker application can be tricky and describes using a brick separator for positioning in its [sticker guidance](https://www.lego.com/en-us/service/help-topics/article/how-to-apply-stickers-to-lego-sets). A short practical demonstration may be sufficient for that problem. LEGO Builder already offers zoomable, rotatable 3D instructions for supported sets; available modes depend on the set. The proposed contribution here is assistance with a specific uncertainty and its recovery path. See [LEGO Builder’s supported modes](https://www.lego.com/en-us/service/help-topics/article/lego-builder-app-3d-building-instructions?age-gate=grown_up).

The broader list remains a set of hypotheses. Not every example was independently verified, and no physical-builder study was conducted.

### Opportunities by fit for this app

These priorities describe product fit, not measured prevalence. All responses below are proposals unless identified as existing behavior in the implementation section above.

| Builder’s difficulty | Proposed help | Priority |
| --- | --- | --- |
| Similar colors, lengths, or shapes | Compare candidate pieces side by side, with color names, stud counts, element IDs, and distinguishing connection features. Retain text cues alongside color. | High |
| Hidden attachments, perspective changes, and tiny callouts | Keep a booklet-facing overview beside a close-up. Mark the exact receiving stud or clip and show the insertion direction. Keep orientation landmarks visible. | Highest |
| Several additions in one step and dark-on-dark construction | Compare before and after at the same angle. Outline every added piece and allow individual selection while preserving actual piece colors. | High |
| A build that differs from the instruction, including earlier mistakes | Ask what the builder sees, revisit a relevant earlier checkpoint, explain a bounded repair, and return to the current instruction. | Highest |
| Missing pieces or unexpected leftovers | Show where the element is used and which earlier placements to inspect. Distinguish misplaced, not yet found, and genuinely missing pieces without assuming which occurred. | Medium |
| Repetitive or mirrored assemblies | Distinguish identical copies from left/right variants, emphasize their differences, and let the builder record completed copies. | Later |
| Stickers, tightly stuck plates, and fragile connections | Offer short, connection-specific demonstrations of tool position or where to support the assembly. Physical handling advice needs verification. | Later |
| Technic pins, axles, gear alignment, and binding | Provide intermediate mechanism checks before the assembly is enclosed, using a suitable model and physically verified guidance. | Separate future example |

The problems can share a cause: “the spider won’t attach” may originate in a wrong brick several steps earlier. A final-placement animation is useful only when the prerequisite structure is correct. This makes observation-based recovery a central part of the companion.

### Existing foundation and remaining gap

The hand episode already compares orientations and responds to observations. Spider help already revisits an earlier pillar layer and preserves the return point. Step trays expose piece names, color swatches, and element IDs. Placement has a destination preview, but the selection marker is a bounding box around the object; it does not explicitly identify both mating surfaces. See [the companion UI](src/app.js), [connection explanations and repair branches](src/lesson.js), and [placement rendering](src/model.js).

### Proposed next milestone

Strengthen and test House steps 15–18 around three requests:

1. **“Show what changed.”** Compare the previous and current step from an unchanged viewpoint, with all additions clearly marked.
2. **“Show exactly where it connects.”** Identify the receiving connection, the corresponding feature on the loose piece, and their alignment.
3. **“Mine looks different.”** Offer visual choices such as an exposed side stud, a plain brick, or a differently facing connection, followed by the relevant authored explanation and return to the original step.

This episode combines asymmetry, attachment orientation, and recovery from an earlier mistake. It extends the existing flow within its supported instructions. Precise connection markers require authored, validated app data; geometry alone does not establish how parts connect. Keep part IDs, selection, placement, and the saved repair return point stable when changing views. Continue to distinguish helpfulness confirmation from physical-build verification.

Before expanding coverage, observe a few builders working through these steps and the existing hand episode. Record whether they can find relevant help, identify the connection, correct a mismatch, and resume the right instruction without coaching. Record unresolved confusion and unnecessary disassembly. Successful operation of the viewer alone does not demonstrate that the help worked.

This update records research and a proposed milestone only. No application behavior changed, and no build or browser tests were run for this documentation update.

## Manual-first implementation — December 1, 2026

The user chose an experience inside Brick Studio and specified that the PDF must remain the main instruction. The 3D explorer is supplementary help for following that instruction. This supersedes the earlier layout with a second rendered reference model.

**Read & build** now places the actual PDF in the larger pane, with optional 3D help alongside it. Page navigation, zoom and a full-width reading option work across the booklet. On phones, the PDF comes first. Unsupported pages remain readable and hide unrelated 3D guidance. The reading position is saved independently of the supported help step.

| Difficulty | Implemented response | Limit |
| --- | --- | --- |
| Hidden connections and small callouts | Authored buttons over the actual PDF select the associated part or connection. Model/tray selection highlights its source region. Spider/purple-plate placement includes a receiving-point ring and an insertion arrow. | Regions cover Characters and House steps 15–18; precise contact markers cover the existing spider-mount example. |
| Similar colors and shapes | Piece identification includes names, element IDs and relevant dimensions/features. Eight authored comparison entries show useful candidate pairs side by side at equal scale. | Comparisons are bounded to supported pieces, not a general inventory classifier. |
| Several additions and weak contrast | Before/after preserves the viewpoint; Highlight additions adds geometric edges to every new piece without changing its color. | The builder can use Booklet angle to return from a connection close-up to the whole step. |
| A build that differs from the instruction | The existing hand checks and conditional pillar repair now stay linked to the actual manual. Revisiting step 15 changes the PDF to page 13; returning restores step 18/page 15 and placement. | Observations are selected by the builder; the app does not inspect physical construction. |
| Missing or leftover pieces | An element’s modeled uses link back to manual pages, alongside checks for bags and earlier placements. | Uses without an exact printed-step mapping are explicitly approximate section references. |

Repeated/mirrored assembly tracking, stickers, stuck plates and fragile-connection handling remain later work. There is no browser extension or automatic mapping of arbitrary manual content in this implementation.

PDF.js renders local files with interactive overlays. Only the exact SHA-256-matched booklet revision enables links, preventing a different PDF from receiving incorrect hotspots. Invalid replacements retain the previous document. Files are not uploaded. The ignored local `reference/6123835.pdf` is included in the generated local build when present, retaining its separate copyright notice; source checkouts without it offer **Open PDF**. A runtime-selected PDF is not persisted across reloads. The original PDF remains outside the project’s MIT license.

Verification: all workspace builds passed; all 50 unit/model checks passed, with IK Explorer’s local-server suite rerun outside the sandbox after a localhost binding restriction. Brick Studio’s Chrome suite passed for real PDF rendering, source/model selection, distinct steps on page 13, zoom alignment, comparison, before/after, PDF replacement, unsupported pages, reading-position reload, repair restoration, keyboard use, reduced motion, mobile layouts, the retained explorer, and unavailable-storage/WebGL fallbacks. Desktop and mobile screenshots were visually reviewed. No physical-builder usability study has been conducted.


## Page-by-page assembly — December 1, 2026

The user requested a matching animation on every assembly page and removal of the lower question/feedback section. This supersedes the limited help coverage and troubleshooting panel described above.

Pages 3–25 now have authored placement sequences. The tombstone and door build separately before joining the house on the following page; the smaller subassemblies follow their callouts. Both characters appear on page 3, and tree pages show only the corresponding tree construction. Cover, preparation, completed-scene, inventory and back-cover pages offer the existing full-model falling-piece replay. Page 27 also has a selectable 64-element parts view. The back cover identifies its advertisement for a different set while retaining the Trick or Treat model.

The original PDF regions and hand comparisons remain. Page playback replaces the removed question, repair and resolution panel. The reading page is saved across reloads; workspace changes within the tab retain playback and selection. These animations demonstrate authored assembly and do not verify a physical build.

Validation: Brick Studio's build, 17 model/domain checks and Chrome suite passed, covering all 28 pages, final piece counts, intermediate subassembly poses, camera framing, controls, PDF handling, fallback behavior and the retained explorer. Desktop and mobile screenshots were reviewed. No physical-builder study was performed.
