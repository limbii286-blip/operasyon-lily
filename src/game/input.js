/**
 * Klavye ve çoklu dokunmatik (multi-touch) girdi yöneticisi.
 * Klavye ve dokunmatik kaynakları ayrı tutarak iki kaynağın birbirini
 * sıfırlamadan sorunsuz birlikte çalışmasını sağlar.
 */
export class InputManager {
  /**
   * @param {{ onInteraction?: () => void }} [options]
   */
  constructor(options = {}) {
    this.onInteraction = options.onInteraction || null;
    this.state = {
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      barkPressed: false,
      resetPressed: false,
    };

    this.attached = false;
    this.keyboardActions = new Set();
    this.touchActions = new Set();
    /** @type {Map<number, { action: string, element: HTMLElement }>} */
    this.activePointers = new Map();
    /** @type {Array<() => void>} */
    this.touchCleanups = [];
  }

  #preventZoom = (e) => {
    e.preventDefault();
  };

  attach() {
    if (this.attached) return;
    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
    window.addEventListener('blur', this.#onBlur);
    document.addEventListener('gesturestart', this.#preventZoom, { passive: false });
    document.addEventListener('gesturechange', this.#preventZoom, { passive: false });
    document.addEventListener('gestureend', this.#preventZoom, { passive: false });
    this.attached = true;
  }

  detach() {
    if (!this.attached) return;
    window.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('keyup', this.#onKeyUp);
    window.removeEventListener('blur', this.#onBlur);
    document.removeEventListener('gesturestart', this.#preventZoom);
    document.removeEventListener('gesturechange', this.#preventZoom);
    document.removeEventListener('gestureend', this.#preventZoom);
    for (const cleanup of this.touchCleanups) {
      cleanup();
    }
    this.touchCleanups = [];
    this.activePointers.clear();
    this.keyboardActions.clear();
    this.touchActions.clear();
    this.#syncContinuousState();
    this.attached = false;
  }

  /**
   * Bir dokunmatik HTML butonunu ilgili aksiyona bağlar.
   * @param {HTMLElement} element
   * @param {'left' | 'right' | 'jump' | 'bark' | 'reset'} action
   */
  bindTouchButton(element, action) {
    const onPointerDown = (e) => {
      e.preventDefault();
      this.onInteraction?.();
      try {
        element.setPointerCapture(e.pointerId);
      } catch {
        // Bazı tarayıcılarda setPointerCapture desteklenmeyebilir.
      }
      this.activePointers.set(e.pointerId, { action, element });
      element.classList.add('is-pressed');

      if (action === 'jump') {
        this.state.jumpPressed = true;
      } else if (action === 'bark') {
        this.state.barkPressed = true;
      } else if (action === 'reset') {
        this.state.resetPressed = true;
      }

      this.#rebuildTouchActions();
    };

    const releasePointer = (e) => {
      e.preventDefault?.();
      const entry = this.activePointers.get(e.pointerId);
      if (!entry) return;
      this.activePointers.delete(e.pointerId);
      // Aynı elemente basılı başka pointer yoksa pressed sınıfını kaldır
      const stillHeld = [...this.activePointers.values()].some(
        (item) => item.element === entry.element,
      );
      if (!stillHeld) {
        entry.element.classList.remove('is-pressed');
      }
      this.#rebuildTouchActions();
    };

    const preventNativeTouchZoom = (e) => {
      e.preventDefault();
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointerup', releasePointer);
    element.addEventListener('pointercancel', releasePointer);
    element.addEventListener('lostpointercapture', releasePointer);
    element.addEventListener('touchstart', preventNativeTouchZoom, { passive: false });
    element.addEventListener('touchmove', preventNativeTouchZoom, { passive: false });
    element.addEventListener('touchend', preventNativeTouchZoom, { passive: false });
    element.addEventListener('dblclick', preventNativeTouchZoom);

    this.touchCleanups.push(() => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointerup', releasePointer);
      element.removeEventListener('pointercancel', releasePointer);
      element.removeEventListener('lostpointercapture', releasePointer);
      element.removeEventListener('touchstart', preventNativeTouchZoom);
      element.removeEventListener('touchmove', preventNativeTouchZoom);
      element.removeEventListener('touchend', preventNativeTouchZoom);
      element.removeEventListener('dblclick', preventNativeTouchZoom);
    });
  }

  /**
   * Tek karelik (edge-triggered) tuş basımlarını sıfırlar.
   */
  endFrame() {
    this.state.jumpPressed = false;
    this.state.barkPressed = false;
    this.state.resetPressed = false;
  }

  /**
   * @param {KeyboardEvent} e
   */
  #onKeyDown = (e) => {
    const action = this.#mapKeyCode(e.code);
    if (!action) return;

    if (
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    this.onInteraction?.();

    if (!e.repeat) {
      if (action === 'jump') {
        this.state.jumpPressed = true;
      } else if (action === 'bark') {
        this.state.barkPressed = true;
      } else if (action === 'reset') {
        this.state.resetPressed = true;
      }
    }

    if (action === 'left' || action === 'right' || action === 'jump') {
      this.keyboardActions.add(action);
      this.#syncContinuousState();
    }
  }

  /**
   * @param {KeyboardEvent} e
   */
  #onKeyUp = (e) => {
    const action = this.#mapKeyCode(e.code);
    if (!action) return;
    if (this.keyboardActions.delete(action)) {
      this.#syncContinuousState();
    }
  }

  #onBlur = () => {
    this.keyboardActions.clear();
    for (const entry of this.activePointers.values()) {
      entry.element.classList.remove('is-pressed');
    }
    this.activePointers.clear();
    this.touchActions.clear();
    this.#syncContinuousState();
  }

  #rebuildTouchActions() {
    this.touchActions.clear();
    for (const { action } of this.activePointers.values()) {
      if (action === 'left' || action === 'right' || action === 'jump') {
        this.touchActions.add(action);
      }
    }
    this.#syncContinuousState();
  }

  #syncContinuousState() {
    this.state.left =
      this.keyboardActions.has('left') || this.touchActions.has('left');
    this.state.right =
      this.keyboardActions.has('right') || this.touchActions.has('right');
    this.state.jump =
      this.keyboardActions.has('jump') || this.touchActions.has('jump');
  }

  /**
   * @param {string} code
   * @returns {'left' | 'right' | 'jump' | 'bark' | 'reset' | null}
   */
  #mapKeyCode(code) {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        return 'left';
      case 'ArrowRight':
      case 'KeyD':
        return 'right';
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        return 'jump';
      case 'KeyE':
      case 'KeyF':
        return 'bark';
      case 'KeyR':
        return 'reset';
      default:
        return null;
    }
  }
}
