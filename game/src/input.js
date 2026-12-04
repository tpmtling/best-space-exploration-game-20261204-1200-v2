// Keyboard input: arrows or WASD to thrust, Space to brake,
// E to scan, F to dock, P to pause, Enter to launch, R to restart.
// The same shape is used by the live player and by the scripted
// screenshot staging, so staged shots are the real game running.

export function makeKeys() {
  return {
    up: false, down: false, left: false, right: false,
    brake: false, scan: false, dock: false,
    pause: false, launch: false, restart: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'brake',
  KeyE: 'scan',
  KeyF: 'dock',
  KeyP: 'pause',
  Enter: 'launch',
  KeyR: 'restart',
};

export function bindKeyboard(keys, target) {
  const down = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    e.preventDefault();
    if (name === 'pause' || name === 'launch' || name === 'restart') {
      keys[name] = true; // edge-triggered: consumed by the game loop
    } else {
      keys[name] = true;
    }
  };
  const up = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (name !== 'pause' && name !== 'launch' && name !== 'restart') keys[name] = false;
  };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  return () => {
    target.removeEventListener('keydown', down);
    target.removeEventListener('keyup', up);
  };
}

// Edge-triggered keys are cleared once the game loop has seen them.
export function consumeEdgeKeys(keys) {
  keys.pause = false;
  keys.launch = false;
  keys.restart = false;
}
