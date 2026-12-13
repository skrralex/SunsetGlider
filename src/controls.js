export function createControls(canvas, boostBtn) {
  const keys = new Set();
  const settings = {
    invertY: false,
    sensitivity: 1.0,
  };

  let dragActive = false;
  let dragPointerId = null;
  let anchorX = 0;
  let anchorY = 0;
  let dragX = 0;
  let dragY = 0;

  let buttonBoost = false;
  let doubleTapBoostTimer = 0;
  let lastTapTime = 0;

  // Keyboard listeners
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    dragActive = false;
    dragX = 0;
    dragY = 0;
    buttonBoost = false;
  });

  // Pointer drag steering (works for both mobile touch & desktop mouse drag)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // Double-tap boost detection for touch
    if (e.pointerType !== 'mouse') {
      const now = performance.now();
      if (now - lastTapTime < 300) {
        doubleTapBoostTimer = 2.0;
      }
      lastTapTime = now;
    }

    dragActive = true;
    dragPointerId = e.pointerId;
    anchorX = e.clientX;
    anchorY = e.clientY;
    dragX = 0;
    dragY = 0;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragActive || e.pointerId !== dragPointerId) return;
    const maxRadius = Math.min(window.innerWidth, window.innerHeight) * 0.22;
    const dx = e.clientX - anchorX;
    const dy = e.clientY - anchorY;
    dragX = Math.max(-1, Math.min(1, dx / Math.max(48, maxRadius)));
    dragY = Math.max(-1, Math.min(1, dy / Math.max(48, maxRadius)));
  });

  function endDrag(e) {
    if (e.pointerId !== dragPointerId) return;
    dragActive = false;
    dragPointerId = null;
    dragX = 0;
    dragY = 0;
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Thumb-friendly mobile boost button
  if (boostBtn) {
    const startBoost = (e) => {
      e.preventDefault();
      buttonBoost = true;
      boostBtn.classList.add('active');
    };
    const stopBoost = (e) => {
      e.preventDefault();
      buttonBoost = false;
      boostBtn.classList.remove('active');
    };
    boostBtn.addEventListener('pointerdown', startBoost);
    boostBtn.addEventListener('pointerup', stopBoost);
    boostBtn.addEventListener('pointercancel', stopBoost);
    boostBtn.addEventListener('pointerleave', stopBoost);
  }

  function getInput(dt) {
    if (doubleTapBoostTimer > 0) {
      doubleTapBoostTimer = Math.max(0, doubleTapBoostTimer - dt);
    }

    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    // Standard flight: W / Up pitches down or climbs? In cozy arcade flight, W/Up = climb, S/Down = dive (unless invertY)
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky -= 1;

    // Touch/mouse drag: dragging up (negative dy) pitches up by default
    const rawX = dragActive ? dragX : kx;
    const rawY = dragActive ? -dragY : ky;

    const ySign = settings.invertY ? -1 : 1;
    const steerX = Math.max(-1, Math.min(1, rawX * settings.sensitivity));
    const steerY = Math.max(-1, Math.min(1, rawY * settings.sensitivity * ySign));

    const keyBoost = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const boost = keyBoost || buttonBoost || doubleTapBoostTimer > 0;

    return { steerX, steerY, boost };
  }

  return { getInput, settings };
}
