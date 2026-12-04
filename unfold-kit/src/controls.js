// The host applies camera limits and decides whether a press manipulates its model.
export function bindCameraControls(element, {
  orbit, pan, getZoom, setZoom, home, interrupt,
  tap, hover, beginDrag, clear, dragScale = [.007, .006],
  keyElevation = .12, keyZoom = 1.1,
}) {
  const listeners = new AbortController();
  const pointers = new Map();
  let drag, pinch;
  const listen = (name, handler, options) =>
    element.addEventListener(name, handler, {...options, signal: listeners.signal});

  function fingers() {
    const [a, b] = pointers.values();
    return {
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
      distance: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }
  listen('contextmenu', event => event.preventDefault());
  listen('pointerdown', event => {
    if (pointers.size >= 2) return;
    element.focus({preventScroll: true});
    element.setPointerCapture(event.pointerId);
    const point = {x: event.clientX, y: event.clientY};
    pointers.set(event.pointerId, point);
    interrupt();
    if (pointers.size === 2) {
      drag = null;
      pinch = {...fingers(), zoom: getZoom()};
    } else {
      const panning = event.shiftKey || event.button !== 0;
      drag = {start: point, moved: false, panning, moveTarget: panning ? null : beginDrag?.(event)};
    }
  });
  listen('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) {
      if (!pointers.size && event.pointerType !== 'touch') hover?.(event);
      return;
    }
    const x = event.clientX, y = event.clientY;
    pointers.set(event.pointerId, {x, y});
    if (pinch) {
      const next = fingers();
      pan(next.x - pinch.x, next.y - pinch.y);
      pinch.x = next.x;
      pinch.y = next.y;
      setZoom(pinch.zoom * next.distance / Math.max(1, pinch.distance));
    } else if (drag) {
      // A selectable part can be tapped despite a few pixels of hand movement.
      if (tap && !drag.moved && Math.hypot(x - drag.start.x, y - drag.start.y) <= 5) return;
      const from = drag.moved ? previous : drag.start;
      drag.moved = true;
      if (drag.panning) pan(x - from.x, y - from.y);
      else if (drag.moveTarget) drag.moveTarget(event);
      else orbit((from.x - x) * dragScale[0], (y - from.y) * dragScale[1]);
    }
  });
  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (event.type === 'pointerup' && drag && !drag.moved && !drag.panning && !drag.moveTarget) tap?.(event);
    drag = pinch = null;
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(name, release);
  listen('wheel', event => {
    event.preventDefault();
    interrupt();
    setZoom(getZoom() * Math.exp(-event.deltaY * .001));
  }, {passive: false});
  listen('keydown', event => {
    const {key} = event;
    if (key === 'Home') home();
    else if (key === 'Escape' && clear) clear();
    else if (['+', '=', '-'].includes(key)) {
      interrupt();
      setZoom(getZoom() * (key === '-' ? 1 / keyZoom : keyZoom), event);
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      interrupt();
      const x = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft');
      const y = Number(key === 'ArrowDown') - Number(key === 'ArrowUp');
      if (event.shiftKey) pan(x * 40, y * 40);
      else orbit(x * .12, -y * keyElevation);
    } else return;
    event.preventDefault();
  });
  return () => {
    listeners.abort();
    for (const id of pointers.keys()) if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
    pointers.clear();
    drag = pinch = null;
  };
}
