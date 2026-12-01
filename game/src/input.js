// Keyboard and mouse state, kept apart from the game rules: main.js asks
// it what moved and what was just pressed, never reads events itself.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = [];
  let mouseX = 640;
  let mouseY = 360;
  let mouseDown = false;
  let clicked = false;

  const CODE_ALIASES = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    pressed.push(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouseDown = true;
    clicked = true;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });

  return {
    get mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },

    /** Normalised -1..1 movement axis from WASD / arrows. */
    moveAxis() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      const len = Math.hypot(x, y);
      if (len > 0) { x /= len; y /= len; }
      return { x, y };
    },

    dashHeld() {
      return keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    },

    wasClicked() { return clicked; },
    clearClick() { clicked = false; },

    /** Codes pressed since the last call, consumed once. */
    takePresses() {
      const out = pressed.splice(0, pressed.length);
      return out;
    },

    alias(code) { return CODE_ALIASES[code] ?? code; },
  };
}
