export function linkedFigure(source) {
  let page, image;
  try {
    page = new URL(source?.pageUrl);
    image = new URL(source?.imageUrl);
  } catch {
    return null;
  }
  if (page.origin !== 'https://motion.cs.illinois.edu' || image.origin !== page.origin ||
      page.username || page.password || image.username || image.password ||
      page.pathname !== '/RoboticSystems/InverseKinematics.html') return null;
  if (image.pathname === '/RoboticSystems/figures/modeling/ik_2R.png') return '2r';
  return null;
}
