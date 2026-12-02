// Keyboard and mouse input: arrows / WASD to drive, Enter to start,
// R to restart, P to pause, click to start too.
export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    started: false,
    restart: false,
    pause: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function bindInput(input, canvas, onStart) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') {
      input.started = true;
      if (onStart) onStart();
    }
    if (event.code === 'KeyR') input.restart = true;
    if (event.code === 'KeyP') input.pause = !input.pause;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointerdown', () => {
    input.started = true;
    if (onStart) onStart();
  });
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
  });
}
