import {createViewport} from '@2d3d/unfold-kit';

const element = document.createElement('div');
element.style.cssText = 'width:320px;height:200px';
document.body.append(element);
let frames = 0, error = null;
const viewport = createViewport({element, onError: value => { error = value.message; }});
viewport.start(() => frames++);
globalThis.viewportFixture = {
  viewport, element,
  snapshot: () => ({frames, error, ...viewport.size, canvases: element.querySelectorAll('canvas').length}),
};
