// Appended to viewer.js only by the browser test's bundler; no probe ships in dist.

globalThis.sceneSnapshot = () => {
  const {width, height} = viewport.size;
  return {
    width, height, active: motion.active,
    view: {...view, target: view.target.slice()},
    frustum: [camera.left, camera.right, camera.top, camera.bottom, camera.near, camera.far],
    parts: [...model.groups].map(([id, group]) => {
      const {min, max} = new T.Box3().setFromObject(group), points = [];
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
        points.push(projectPoint([x, y, z], camera, width, height));
      }
      return {id, points};
    }),
  };
};
