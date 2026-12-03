# Brick Assembly Studio

An independent interactive interpretation of the [LEGO 40122 Trick or Treat manual](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf).

Open **dist/index.html** in a browser with WebGL 2. The PDF reader, 3D renderer, geometry, styling, and controls are embedded in the file and work offline. If the original PDF is present in the local reference folder at build time, it is included in that local build; otherwise the reader links to the original PDF and the model remains available in Explore mode. The original PDF link needs internet access.

## Read & build

The **actual PDF is the primary instruction**. It occupies the larger pane, with a matching 3D animation beside it. The reader starts at Characters, page 3, or restores your reading page. All 28 pages have a model.

- **Pages 3–25** animate the assembly shown on that exact page. Earlier pieces stay in place, and future construction stays hidden. Steps sharing a page play in printed order. Pausing, resuming or seeking on the page timeline continues through the rest of the page; choosing a printed step or restarting the current step limits playback to that instruction. The base is viewed from underneath on pages 4–5; page 3 includes both characters.
- Separate assemblies follow the booklet: build the tombstone on page 10 and place it on page 11; build the door on page 16 and install it on page 17. Spider mounts, window stacks, pumpkins, roof caps, chimneys and the upper trunk are built before being placed as connected groups.
- **Pages 1, 2 and 26–28** share one automatic full-model build per browser tab. The first visit plays the fast 133-piece animation. Moving between these pages continues the same run, preserving its position, playing or paused state, speed, selected piece and camera. Returning from an instruction page shows the completed model without another automatic replay. Refreshing the tab keeps this preference when session storage is available. Explicit replay remains available. **Page 27** uses the same full-model view as page 28; the original booklet still shows the parts inventory. The back cover advertises set 40123; its model view is explicitly labeled as the completed Trick or Treat set.
- **Pieces for this step** groups loose pieces by printed step, including the starting base pieces and separate tombstone, door and character substeps. Each card shows a CAD thumbnail, step quantity, name and written color. Selecting it shows its page-27 element number in the piece picker, with a contextual **Compare** or **Where used** button beside it. Selecting a card pauses playback without advancing it. A matching Selected badge and a “Selected piece” pointer identify it without changing the brick’s color. The pointer follows the model while orbiting and labels covered pieces as “Behind other pieces”; a future piece retains its faint destination preview, labeled “Placement preview”.
- **Compare** opens existing authored candidate pairs at equal scale with distinguishing features. Every element has links to its first-use steps and quantities; **Return to my step** restores the prior page, selection, camera and playback position. Counts of pieces needed later follow instruction order, including later steps on the same page. They do not track physical completion or intentional spare pieces.
- The printed-step buttons and **Previous / Next step** move between steps and booklet pages. **Watch step** replays only the selected instruction and stops before the next one. A permanent full-width playback bar groups previous/play/next beside a long scrubber, the action picker and **Restart current step**. Restart replays the selected printed step from its beginning and stops before the next step; full-build pages restart the complete build. **Animation speed** offers 0.5×, 1×, 2× and 4× for individual steps and sections in both workspaces. Their default 1× is the former 2× pace (0.55 seconds per booklet action); 0.5× is the former 1×, and the former 0.5× is removed. Whole-model demonstrations retain 0.5×, 1×, 2×, 4× and 8×, defaulting to 4× (about six seconds for all 133 pieces). Whole-model and part speeds are remembered separately in the current tab, and changing speed preserves playback position and selection. Press **Space** to pause or resume, including after clicking navigation buttons, playback controls or a timeline. Space controls playback instead of activating the focused control; **Enter** still activates buttons and timeline arrow keys still seek. Text-entry fields and open dialogs retain their usual keyboard behavior. Tab navigation keeps a visible focus indicator; mouse interactions and Space playback do not add a button outline. The picker groups actions by assembly and shows the piece or action name without repeating its context; the complete label remains in its tooltip. The piece selector stays with the piece tray; selecting a hand reveals wrist controls in the same reserved area. Opening another instruction page starts its complete page animation. Reduced motion shows the result immediately and keeps manual stepping available. Reload restores the reading page without autoplay.
- Use page navigation and zoom to follow the booklet. The preview toggle collapses the model while keeping the piece tray and playback bar available. Desktop keeps the booklet, current pieces, model and primary controls within the window. **Fit page** fits both width and height; **Reading options** opens above its control. The playback bar always occupies the same bottom row. Scrubbing and contextual wrist tools keep the booklet and model viewport dimensions fixed. On a phone, instructions come first, then pieces and collapsible 3D help, with step navigation fixed at the bottom. The authored two-column Tree pages (22–25) show only the selected column at the default mobile zoom; other pages retain the full booklet layout.
- The existing marked PDF details on pages 3 and 13–15 still select their pieces. **Look at a piece** and model picking also identify pieces and highlight an authored source region where one exists. The page picker covers the entire booklet.
- **Broom hand** and **Bucket hand** retain the wrist comparison: the wrist stays seated while the accessory moves clear. Home restores the page view; Escape clears the selected detail. The former lower question, repair and helpfulness panel has been removed.
- **Explore model** retains whole-model exploration. Switching workspaces preserves the page, selection, wrist comparison and playback position in the current tab. The reading page is saved locally; unavailable storage leaves the tab usable.

The included booklet opens automatically; there is no PDF import control. Its identity is checked before enabling linked assembly playback and regions. PDF tasks are released when the reader closes. If 3D fails, the manual and written instructions remain available.

These are authored assembly demonstrations, not physical-build recognition or automatic reconstruction. See [the companion notes](COMPANION_GAPS.md) for the design history.

## Explore

- Drag the model to orbit; Shift-drag, right-drag, or drag with two fingers to pan left/right and up/down. Scroll or pinch to zoom. Reset recenters the camera on the model. Use Front, Top, Under, or 3D for a preset view.
- Click an individual brick to identify it and its parent assembly. **Show placement** replays that piece entering the assembly.
- Choose any of the six sections, then **Isolate section** or **Watch this section**.
- Choose **Exploded** to separate the assemblies. **Assembled** brings them back together.
- **Open door** reveals the skeleton behind the doorway.
- Replay the whole scene, step forward/back by one modeled piece, scrub the timeline, or jump to one of 13 learning stages. Progress is labeled as a demonstration; it does not track physical construction.
- The section buttons provide keyboard access to every assembly. With the viewport focused, arrow keys orbit, Shift + arrow keys pan, +/− zoom, Home resets the camera, and Escape returns to the whole scene. Reduced motion removes camera easing and falling-piece animation.

## Fidelity

The model contains all **133 pieces across the 64 element IDs on page 27** of `reference/6123835.pdf`. Each element is mapped to its mold and color in `src/catalog.js`. Geometry comes from the official community-maintained LDraw Parts Library, including the four-pane door and frame, stepped tree arches, leaves, spider, bone, flower plate, and decorated minifigure parts. One stud is one scene unit; a plate is 0.4 units and a brick is 1.2 units tall.

Assembly positions are authored against the instruction diagrams. The spider faces outward with its head up. The tombstone faces the steps, with a horizontal bone and an orange flower plate on its jumper; the two round stepping tiles straddle the doorway center. The tree trunk starts on the square rear corner studs of its base, leaving the pumpkin on the curved front as shown on pages 22–23. Tree leaves, purple spacers, crown plates, and bat follow the layers on pages 24–25. The witch's hat socket sits on the head stud, and the articulated arms and hands grip the basket handle and broom. Select a piece to see its page-27 element number.

LDraw is community CAD, not LEGO manufacturing CAD. The six assemblies and 13 learning stages group the original instructions for exploration; stage numbers are not the manual's step numbers. Use the original manual for physical assembly.

## Develop

Node.js 22.13+:

This app imports camera transitions, camera input, projection, picking and viewport lifecycle from `@2d3d/scene-kit`. From the repository root, use `npm install` and `npm run dev:bricks`. Keep `packages/scene-kit` beside `apps/` when copying the source; the built HTML remains standalone. See [the template guide](../../packages/scene-kit/template/README.md).

```sh
npm install
npm run build
npm test
npm run dev
```

The development server serves `dist/` at `http://127.0.0.1:5192`. Rebuild after source changes. `npm run test:e2e` exercises the viewer in an installed Google Chrome and captures desktop/mobile screenshots in `test/artifacts/`.

PDF.js 6.5.438 is the one added runtime dependency for the interactive reader; the app continues to use the existing Three.js and scene kit. Its parser worker and Apache 2.0 license are embedded in the built HTML.

For a local build that opens immediately to the booklet, save the [original PDF](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf) as `reference/6123835.pdf` before building. That ignored reference file is not part of the source repository. The build checks its SHA-256 against the authored revision and includes it only when present. Without it, the built reader offers the original PDF link and Explore mode. On a clean build the browser suite checks the manual link and replays a picked brick in Explore. With the original PDF supplied, it also checks the embedded booklet, page rendering, region alignment, and missing or invalid booklet fallbacks.

## Files

- `src/inventory.js`: page-27 element quantities; `src/catalog.js`: element-to-design and color mapping.
- `src/cad.js`, `src/cad/parts.json`: cached CAD geometry and part materials.
- `src/model.js`: selectable piece identity, assembly positions, placement animation, and door hinge.
- `src/lesson.js`: source references, sections, explorer stages, complete printed-step mappings, hand explanations and legacy connection helpers.
- `src/page-assembly.js`: validated page sequences, subassembly motion, page cameras, full-model replay and pure playback sampling.
- `src/manual.js`: local PDF lifecycle, page rendering, zoom, and linked region controls.
- `src/manual-map.js`: validated source rectangles, exact booklet identity, and authored piece comparisons.
- `src/piece-guide.js`, `src/piece-tray.js`: unique-instance step quantities, usage links, later-use counts and the accessible piece tray.
- `src/piece-comparison.js`: retained equal-scale CAD preview helper using the scene kit.
- `src/app.js`: page-linked assembly playback, reading-page persistence, picking, camera, source dialog, touch and keyboard controls.
- `src/sheet.html`, `src/style.css`, `src/icons.js`: responsive interface and section illustrations.
- `build.mjs`: bundles everything into one portable HTML file.
- `test/model.test.js`: complete inventory, door openings and hinge, close-up placement, geometry integrity, stage coverage, replay, isolation, and reversible transforms.
- `test/browser.mjs`: browser interaction and screenshot checks.

The compiled CAD assets are checked in; ordinary builds need no downloads. To regenerate them after a catalog change, download and extract the [official LDraw library](https://library.ldraw.org/), then run `node scripts/compile-parts.mjs /path/to/ldraw` from this directory. The compiler validates dependencies and inventory coverage, and regenerates the part credits and licenses alongside the meshes.

## Validation in this environment

- Production bundle: passed.
- Model and sequence tests: passed (14 tests, including all 133 pieces, 64 inventory IDs, accessory connections, wrist comparisons, session validation, printed-step mapping, placement context, color preservation and reversible mix-ups).
- All 64 catalog elements rendered in a contact sheet and compared with page 27; assembled model visually inspected in Chrome/WebGL.
- After shared-kit extraction (November 30, 2026): the full automated Chrome suite passed, including selection, placement, replay, isolation, keyboard access, reduced motion and desktop/mobile overflow. Physical mobile-device gestures have not been tested.
- Guided help (December 1, 2026): the Chrome suite passed for printed-step trays, both conditional repairs, saved placement, slow replay, local PDF validation/page links, underside views, keyboard access, reduced motion and desktop/mobile layouts. The original downloaded PDF was also visually checked beside the model. The troubleshooting flow has not been tested with physical builders.
- Companion episode (December 1, 2026): the production build, all 12 model/session checks, and Chrome suite passed. Checks cover both hand choices, orientation comparison, observation-specific guidance, helpfulness confirmation, reload continuity, repair continuation, mobile ordering, and unavailable-storage/WebGL fallbacks. Desktop hand close-ups and the mobile flow were visually reviewed from the generated screenshots.

- Manual-first reader (December 1, 2026): all 14 model/mapping checks and the Chrome suite passed for real PDF rendering, source/model selection, distinct instructions on one page, zoom alignment, comparison, before/after, invalid/foreign PDF handling, reading-position restoration, mobile layout and retained help/explorer behavior. Desktop and mobile screenshots were reviewed. Workspace builds and all 50 unit checks passed; the IK local-server check required running outside the sandbox. Physical-builder usefulness remains untested.

- Page assembly playback (December 1, 2026): the production build, 17 model/domain checks and Chrome suite passed. Checks cover all 28 page models, final piece counts, connected subassembly motion, incoming-piece framing on desktop/mobile, full-model replay, the 64-element view, PDF replacement, page restoration, playback controls, hand comparisons and the retained explorer. Physical assembly has not been tested.

- Step piece guide (December 2, 2026): app build and all 18 model/domain checks passed. Chrome checks cover tray thumbnails and quantities, selection without seeking, comparison text, later-use counts, same-page and cross-page return (including inventory replay), keyboard dismissal, mobile layout and readable WebGL fallback. Desktop comparison and mobile tray screenshots were reviewed. Physical-builder testing remains outstanding.

- Reference-led interface (December 2, 2026): production build, all 20 model/domain checks and the Chrome browser suite passed. Checks include printed-step navigation across pages, assembly-only instructions, step-scoped playback, zoom buttons, mobile tree-column focus, comparison/return, reduced motion, fallbacks and the retained explorer. Desktop and mobile screenshots were visually reviewed. Physical mobile-device testing remains outstanding.

- Desktop workspace (December 2, 2026): production build, 20 model checks and the full Chrome suite passed. New checks verify the complete PDF page, piece cards and primary controls fit without scrolling at 1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900 and 1920 × 1080. The permanent bottom playback bar stays within the viewport without overlapping the model; wrist comparison uses the reserved piece area. Laptop and large-display screenshots were reviewed.

- Bottom playback bar (December 2, 2026): the app build, 20 model checks and full Chrome suite passed. Checks cover a scrubber wider than half the viewport at all five desktop sizes, pointer and keyboard scrubbing, fixed viewport bounds during piece/wrist selection, all 28 pages, mobile ordering and retained explorer/fallback behavior.

## Attribution

PDF.js is Apache-2.0 licensed; its license is embedded in the About dialog. A locally included original manual remains © 2015 The LEGO Group and is outside the project’s MIT license.

LEGO and the LEGO logo are trademarks of the LEGO Group. This independent study is not sponsored or endorsed by the LEGO Group. Original instructions © 2015 The LEGO Group. Three.js is MIT-licensed; the license is included in `THREE-LICENSE.txt` and the standalone HTML.

Part geometry is adapted from the [LDraw.org Parts Library](https://library.ldraw.org/) under the individual files' CC BY 2.0 or CC BY 4.0 licenses. Author credits and modification histories are in `LDRAW-CREDITS.txt`; license texts are in `src/cad/`. All are embedded in the offline viewer's About dialog.
