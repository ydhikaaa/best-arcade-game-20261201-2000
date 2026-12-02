// Keyboard and mouse state for the moon's controls. Movement keys are read
// as a held set every frame (controls answer in the same frame they are
// pressed); one-shot actions like start, restart and surge are queued as
// presses and consumed exactly once by the world.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.presses = new Set();
    this.mouse = { x: 0, y: 0, inside: false, clicked: false };

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.presses.add(event.code);
      this.held.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
    canvas.addEventListener('mousedown', () => {
      this.mouse.clicked = true;
      this.presses.add('MouseDown');
    });
  }

  // Held-direction axes: -1, 0 or 1 for orbit rotation and ring choice.
  orbitAxis() {
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA');
    const right = this.held.has('ArrowRight') || this.held.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  ringAxis() {
    const inward = this.held.has('ArrowUp') || this.held.has('KeyW');
    const outward = this.held.has('ArrowDown') || this.held.has('KeyS');
    return (outward ? 1 : 0) - (inward ? 1 : 0);
  }

  // True once per physical press of any of the given codes.
  pressed(...codes) {
    for (const code of codes) {
      if (this.presses.has(code)) return true;
    }
    return false;
  }

  get clickQueued() {
    return this.mouse.clicked;
  }

  // Called by the game loop after each fixed step so a press is spent once.
  endStep() {
    this.presses.clear();
    this.mouse.clicked = false;
  }
}
