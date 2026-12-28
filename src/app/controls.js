// The keys of the keyboard, by their place on it, and the buttons of the console.

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyX: 'a', KeyZ: 'b', Enter: 'start', Backspace: 'select',
};
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function createControls(gameboy) {
  const held = new Set(); // the buttons whose keys are down, in the order they were pressed

  /** The control cross cannot go two opposite ways at once, and some games go wrong if it does. The later way counts. */
  function update() {
    const order = [...held];
    for (const button of Object.values(KEYS)) {
      const covered = order.indexOf(OPPOSITE[button]) > order.indexOf(button);
      if (held.has(button) && !covered) gameboy.press(button); else gameboy.release(button);
    }
  }
  return {
    /** Tells whether the key is a button of the console. */
    down(key) {
      if (!Object.hasOwn(KEYS, key)) return false;
      held.add(KEYS[key]);
      update();
      return true;
    },
    up(key) { if (held.delete(KEYS[key])) update(); },
    releaseAll() { held.clear(); update(); },
  };
}
