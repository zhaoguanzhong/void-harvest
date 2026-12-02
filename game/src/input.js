// Keyboard and mouse state, read fresh every frame. The ship moves with
// WASD or the arrow keys, fires toward the mouse while it is held, and
// dashes with Space or Shift. P pauses, M mutes, R restarts, Enter starts.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 360, down: false };
  const pressed = new Set();
  // Fresh clicks only: holding the button never restarts the game.
  const clicked = new Set();

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyP: 'pause', KeyM: 'mute', KeyR: 'restart', Enter: 'start',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === 'dash' || action === 'pause' || action === 'mute' ||
        action === 'restart' || action === 'start') {
      event.preventDefault();
      if (!event.repeat) pressed.add(action);
    }
    keys.add(action);
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(event) {
    if (event.button === 0) {
      mouse.down = true;
      clicked.add('click');
    }
    onMouseMove(event);
  }

  function onMouseUp(event) {
    if (event.button === 0) mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);

  return {
    mouse,
    held(action) { return keys.has(action); },
    /** True once for each fresh press; the game clears it every frame. */
    pressed,
    /** True once for each fresh click; the game clears it every frame. */
    clicked,
    moveX() { return (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0); },
    moveY() { return (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0); },
  };
}
