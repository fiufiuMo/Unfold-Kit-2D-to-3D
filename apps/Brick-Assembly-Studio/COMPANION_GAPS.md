# Follow a brick from a printed step into the model

Brick Assembly Studio recreates the LEGO *Trick or Treat* set 40122. Start with the [two-demo setup](../../README.md#try-the-demonstration-applications). After building, open `apps/Brick-Assembly-Studio/dist/index.html`. For a local server, run `npm run dev:bricks` from the repository root. [Local viewer](http://127.0.0.1:5192/)

## Try a connection with the included parts

Choose **Explore** in the top bar, click a visible brick and select **Show placement**. Watch where the piece begins and which pieces are in place when it arrives. Drag to orbit and inspect the connection from the other side. This path works with the assets in a fresh checkout.

## Follow the original booklet

1. Download the original set 40122 booklet. Create the `reference` folder inside `apps/Brick-Assembly-Studio` and save the file as `reference/6123835.pdf` there. The builder checks the revision because the printed regions must line up with the authored steps. [Original LEGO PDF](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/6123835.pdf)
2. From the repository root, run `npm run build -w brick-assembly-studio` and reopen the built file or refresh the running viewer.
3. Choose **Read & Build**. Enter **3** in the **Page** field to see the figures being assembled, then choose a part from the step’s tray. Compare its orientation in the drawing with its placement in the scene. Move to the next page to follow the build.

Pages 3–25 have authored placement sequences. Subassemblies such as the door are built before they join the house. Page 27 is the printed inventory. Without the local booklet, **Original PDF** opens the source separately and **Explore** provides the model. The printed instructions retain their own asset terms. [Credits](../../NOTICE.md)

## Reuse this pattern for a new drawing

When several pieces look alike, assign an ID to each *instance*. Use that ID for the region on the page, its placement in the sequence and its mesh. A reader can then follow the same piece through an occluded connection. Brick’s source map and page plans show how this works in a larger app. [Manual map](src/manual-map.js) · [Page plans](src/page-assembly.js) · [Create your own app](../../unfold-kit/starter/README.md)

The original companion assessment records earlier designs and the feedback that led to the page-by-page walkthrough. [Design history](https://github.com/fiufiuMo/Unfold-Kit-2D-to-3D/blob/611de422509866d6f782aadf4e3448d863f15733/apps/Brick-Assembly-Studio/COMPANION_GAPS.md)
