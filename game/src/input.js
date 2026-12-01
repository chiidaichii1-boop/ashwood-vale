// Ashwood Vale — input: one keyboard set, one mouse position, and a queue of
// clicks the game loop consumes once each. Nothing here knows what a click
// does; main.js decides (swing the axe, press a menu button).

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 360, inside: false },
    clicks: [], // {x, y} in canvas pixels, consumed by the loop
    pressed: new Set(), // keys pressed since the last frame, consumed by the loop
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicks.push({
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    });
  });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

// Per-frame housekeeping: forget this frame's one-shot presses and clicks.
export function endFrame(input) {
  input.pressed.clear();
  input.clicks.length = 0;
}
