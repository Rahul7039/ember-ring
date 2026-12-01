// EMBER RING — keyboard, mouse and touch, read as one input state.
// The player rides the ring: left/right (or A/D) steer along it, the mouse
// points at an angle to ride toward, Space dashes, P pauses, M mutes.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.dashPressed = false;
    this.mouseAngle = null;
    this.mouseActive = false;
    this.mouseDown = false;
    this.anyKey = false;
    this.pressedKeys = new Set();

    window.addEventListener('keydown', (event) => {
      this.anyKey = true;
      this.pressedKeys.add(event.code);
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') this.left = true;
      if (event.code === 'ArrowRight' || event.code === 'KeyD') this.right = true;
      if (event.code === 'Space') {
        this.dashPressed = true;
        event.preventDefault();
      }
      if (['ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      this.pressedKeys.delete(event.code);
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') this.left = false;
      if (event.code === 'ArrowRight' || event.code === 'KeyD') this.right = false;
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      this.mouseAngle = Math.atan2(y, x);
      this.mouseActive = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      this.mouseDown = true;
      this.anyKey = true;
      if (event.button === 0) this.dashPressed = true;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      this.mouseAngle = Math.atan2(y, x);
      this.mouseActive = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });

    canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      this.anyKey = true;
      this.touchTo(event.touches[0]);
    }, { passive: false });
    canvas.addEventListener('touchmove', (event) => {
      event.preventDefault();
      this.touchTo(event.touches[0]);
    }, { passive: false });
    canvas.addEventListener('touchend', () => {
      this.mouseActive = false;
    });
  }

  touchTo(touch) {
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left - rect.width / 2;
    const y = touch.clientY - rect.top - rect.height / 2;
    this.mouseAngle = Math.atan2(y, x);
    this.mouseActive = true;
  }

  // True once for a key pressed since the last check, then cleared.
  wasPressed(code) {
    if (this.pressedKeys.has(code)) {
      this.pressedKeys.delete(code);
      return true;
    }
    return false;
  }

  // Dash is an edge trigger: read once per frame, then cleared.
  takeDash() {
    const pressed = this.dashPressed;
    this.dashPressed = false;
    return pressed;
  }

  // Steering: -1 (counter-clockwise), 0, +1, or toward the mouse angle.
  steerAngle(playerAngle) {
    if (this.left && !this.right) return -1;
    if (this.right && !this.left) return 1;
    if (this.mouseActive && this.mouseAngle !== null) {
      let diff = this.mouseAngle - playerAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 0.06) return diff > 0 ? 1 : -1;
    }
    return 0;
  }

  clearMouseSteer() {
    this.mouseActive = false;
  }
}
