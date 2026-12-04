# Design Document

## Overview

Unfold Kit helps you turn a 2D image into a 3D experience people can explore. Start with what is hard to see on the page. In a biology diagram, someone might peel back the layers of a leaf to see where a vein sits. In a set of assembly instructions, they might rotate two pieces to find the joint hidden behind one of them.

The reusable code lives in `unfold-kit/`. It handles the viewer, camera controls, selection and HTML build. The project supplies the geometry and defines what each interaction means. [Kit interface](../../../unfold-kit/README.md)

The repair procedure lives in the authoring guide. Kiro’s steering directs the agent to follow it. The saved workflow and test-on-save hook are planned automation for that same procedure. [Authoring guide](../../../unfold-kit/AUTHORING.md) · [Implementation tasks](tasks.md)

## Architecture

**Use the page starter** when the standard controls fit your interaction. Supply the drawing, labels, shapes and how they move. The viewer connects each selectable region to its model part and frames the model throughout its motion. The optional picture builder fills in this same template when an existing recipe fits. [Page starter](../../../unfold-kit/starter/README.md) · [Available recipes](../../../tools/picture/examples/README.md)

**Use the kit helpers directly** when you want to design your own interface. Both demos do this. IK Explorer lets someone move a target and compare poses. Brick Assembly Studio lets someone replay a printed step and inspect a connection from another angle. Both reuse the same camera, input and packaging code. [Viewer interface](../../../unfold-kit/README.md)

## Components and Interfaces

The agent starts with the image and what someone should be able to do with it, or resumes from the project’s recorded checks. The saved workflow should call the project’s existing build and test commands. Model tests check geometry. Browser tests exercise the controls. An independent reviewer checks whether the source supports the result.

Give the reviewer access to the figure and the exact built HTML. A local preview can serve those two files for visual inspection. Test offline delivery separately by opening that HTML from disk with the network disabled. Identify the reviewed build by its HTML digest and discard earlier results after a rebuild.

Steering should load the authoring guide. A file-save hook should report the affected app’s model test result and failing test names. The workflow owns retries. Start with three verification attempts. Ask for input on a disputed reading, missing essential evidence, a repair that made no change, or the last unsuccessful attempt. Waiting for source evidence spends no attempt.

## Data Models

Keep one short record per check in the project spec. Record the source location, whether the detail is labeled, measured or inferred, the user’s action, the expected result and how to measure it. Flag checks that affect the intended interaction. Name a tolerance when the display rounds a value. After the run, add the build identity, test result and reviewer’s original observation. Preserve a different later reading alongside it.

The five outcomes are **not run**, **passing**, **failing** (the page differs), **disputed** (the source reading differs), and **open** (evidence is missing). A new build needs fresh test and review results. An unresolved source question survives a rebuild.

## Testing Strategy

Use a disposable copy for the first repair trial. Swap the two elbow solutions while leaving a test that checks only that both tips reach the target. The reviewer should catch the reversed bend using Figure 1. Add the missing bend check, fix the mapping, and inspect the same target on the rebuilt page. Keep that exercise reproducible for changes to the viewer or workflow.
