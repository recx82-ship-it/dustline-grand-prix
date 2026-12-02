// Keyboard and mouse input. Keys drive the car; the mouse clicks the
// title-screen buttons (and the same buttons answer to Enter).
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Mouse position in canvas pixels, for hover and clicks.
    mouse: { x: -1, y: -1, clicked: false },
    // Buttons the title and results screens offer, in canvas coordinates.
    buttons: [],
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
          e.preventDefault();
        }
        keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      });
      window.addEventListener('keyup', (e) => {
        keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      });
      window.addEventListener('blur', () => keys.clear());
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
        input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      });
      canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
        input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
        input.mouse.clicked = true;
      });
    },
    down(...names) {
      return names.some((n) => keys.has(n));
    },
    pressed(...names) {
      // A key pressed this frame: main.js clears `justPressed` each frame.
      return names.some((n) => input.justPressed.has(n));
    },
    justPressed: new Set(),
    /** The drive input for the player car this frame. */
    drive() {
      const steer =
        (this.down('ArrowLeft', 'a') ? -1 : 0) + (this.down('ArrowRight', 'd') ? 1 : 0);
      return {
        throttle: this.down('ArrowUp', 'w') ? 1 : 0,
        brake: this.down('ArrowDown', 's') ? 1 : 0,
        steer,
        handbrake: this.down(' ') ? true : false,
      };
    },
    /** Which button (if any) the mouse just clicked, by its id. */
    clickedButton() {
      if (!this.mouse.clicked) return null;
      this.mouse.clicked = false;
      for (const b of this.buttons) {
        if (
          this.mouse.x >= b.x &&
          this.mouse.x <= b.x + b.w &&
          this.mouse.y >= b.y &&
          this.mouse.y <= b.y + b.h
        ) {
          return b.id;
        }
      }
      return null;
    },
  };
  return input;
}
