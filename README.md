# Unfold Kit

Build interactive 3D explanations for the parts of a textbook figure or assembly diagram that a reader has to imagine. Unfold Kit supplies the viewer, camera controls, selection and transitions between drawing and spatial views. Each app supplies the geometry, the rules for how it moves, and the question the reader can explore.

## Two apps built with the kit

| App | Try one interaction |
| --- | --- |
| [Obsidian IK Explorer](apps/Obsidian-IK-Explorer/) | In the textbook’s Figure 1, move the target and compare the two arm poses that reach it. Open the study beside the figure in Chrome, then carry the same pose into a full window. |
| [Brick Assembly Studio](apps/Brick-Assembly-Studio/) | Select a brick in **Explore model** and choose **Show placement**. Rotate the assembly while the surrounding pieces stay seated to see where that brick fits. |

### Run the demos

Use Node.js 22.13 or newer. At the repository root, run `npm ci` once. Start either app in its own terminal.

| Command | Local viewer |
| --- | --- |
| `npm run dev:ik` | [IK Explorer](http://127.0.0.1:5186/) |
| `npm run dev:bricks` | [Brick Assembly Studio](http://127.0.0.1:5192/) |

To read with the IK extension, run `npm run build -w obsidian-ik-explorer`. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `apps/Obsidian-IK-Explorer/extension/`. Click Figure 1 in the inverse kinematics chapter. **Expand** gives the study more space in the side panel. **New window** carries your current target, pose and camera into a separate viewer. [Textbook chapter](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#fig:2RIK)

Brick’s model works with the included parts. To follow the original printed steps, the builder can also embed a locally supplied booklet. [Asset credits](NOTICE.md)

## Build your own exploration with Kiro

1. **Choose a question and a source figure.** Choose a drawing you have permission to use. Identify what someone should be able to discover by changing the model or the camera.
2. **Create a study in the workspace.** Open the repository in Kiro. From the root, copy the editable starter into a fresh app folder and give it its own package name.

   ```sh
   cp -R skeleton/starter apps/hinged-box
   npm pkg set name=hinged-box --prefix apps/hinged-box
   npm install
   ```

3. **Create a Kiro spec for that app.** Add the drawing to the new app folder. In Kiro’s **Specs** panel, choose **New Spec** and describe the source, the interaction, and one way to check that the model explains the figure correctly. For example, with a side drawing of a hinged box, you might write:

   > In apps/hinged-box, use my drawing to explain how the lid clears the back wall. Let the reader swing the lid and rotate the box midway. Keep the hinge fixed to the back edge and preserve the lid angle when the view changes. Use the measurements labeled in the drawing and identify any depth you had to assume.

4. **Implement and refine the study in the same folder.** Ask Kiro to adapt the starter’s source drawing, geometry, movement, and tests to the spec. Build it and run it locally:

   ```sh
   npm run build -w hinged-box
   npm run dev -w hinged-box
   ```

   Open [the study viewer](http://127.0.0.1:5194/). Compare the drawing and model at the critical point in the motion. If the pivot is misplaced, correct it in the same study and rebuild. Once the interaction matches the source, run `npm test -w hinged-box` and `npm run test:e2e -w hinged-box` against your updated checks. The build produces `apps/hinged-box/dist/index.html`.

The starter guide maps each editable file to its role. The shared kit and demo implementation guide explain which mechanics you can reuse. [Starter guide](skeleton/starter/README.md) · [Kit interface](skeleton/README.md) · [Demo implementation guide](skeleton/template/README.md)
