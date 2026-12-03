if (!globalThis.ikPick) {
  let banner;
  function cancelPicking() {
    banner?.remove();
    banner = null;
  }
  globalThis.ikPick = () => {
    cancelPicking();
    banner = document.createElement('div');
    banner.textContent = 'Click a figure to explore it in 3D · Esc to cancel';
    Object.assign(banner.style, {position: 'fixed', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: 2147483647, background: '#202a30', color: 'white', padding: '12px 20px', font: '14px Arial', pointerEvents: 'none'});
    document.documentElement.append(banner);
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelPicking();
  }, true);
  document.addEventListener('click', event => {
    const image = event.target.closest?.('img');
    if (!event.isTrusted || !image || (!banner && location.hostname !== 'motion.cs.illinois.edu')) return;
    cancelPicking();
    event.preventDefault();
    event.stopImmediatePropagation();
    const caption = image.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
    chrome.runtime.sendMessage({type: 'select-image', pageUrl: location.href, imageUrl: image.currentSrc || image.src, caption}).catch(() => {});
  }, true);
}
