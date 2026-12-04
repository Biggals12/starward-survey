// input.js — keyboard and mouse for STARWARD.
// One job: remember what the player is pressing and where the mouse is,
// in game coordinates, so the loop never touches the DOM events itself.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.pressed = new Set(); // keys pressed since last consume
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
      this.pressed.add(e.key.toLowerCase());
    });
    canvas.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.clickX = e.clientX - rect.left;
      this.mouse.clickY = e.clientY - rect.top;
      this.mouse.clicked = true;
    });
    canvas.addEventListener('blur', () => this.keys.clear());
  }

  down(key) {
    return this.keys.has(key.toLowerCase());
  }

  // True once per physical press; the loop consumes it after reading.
  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  consumePressed() {
    this.pressed.clear();
  }

  consumeClick() {
    const was = this.mouse.clicked;
    this.mouse.clicked = false;
    return was;
  }

  get thrust() {
    return this.down('w') || this.down('arrowup');
  }

  get brake() {
    return this.down('s') || this.down('arrowdown');
  }

  get steerLeft() {
    return this.down('a') || this.down('arrowleft');
  }

  get steerRight() {
    return this.down('d') || this.down('arrowright');
  }

  get scanKey() {
    return this.wasPressed(' ');
  }

  get surveyKey() {
    return this.down('e');
  }

  get refuelKey() {
    return this.down('r');
  }

  get confirmKey() {
    return this.wasPressed('enter');
  }
}
