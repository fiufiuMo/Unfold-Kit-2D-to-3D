import {ACESFilmicToneMapping, PCFSoftShadowMap, Scene} from 'three';
import {createViewport} from '../src/index.js';

export function createExplanationScene({element, camera, exposure = 1, onResize, onError}) {
  const scene = new Scene();
  const viewport = createViewport({element, onResize, onError});
  const {renderer} = viewport;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  return {
    scene, renderer,
    start(update, annotate) {
      viewport.start((now, dt) => {
        update(now, dt);
        renderer.render(scene, camera);
        annotate(now);
      });
    },
    dispose: viewport.dispose,
  };
}
