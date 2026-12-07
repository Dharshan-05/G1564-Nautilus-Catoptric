import { GameState } from './state.js';

/**
 * Unified Desktop (WASD/Arrows + Q/E + Mouse) & Mobile Touch Input Controller.
 */
export class InputController {
  constructor(canvas, renderer, state, callbacks) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.state = state;
    this.callbacks = callbacks;

    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false,
      rotLeft: false,
      rotRight: false,
      shift: false,
    };

    this.dashQueued = false;
    this.joyPointerId = null;
    this.mirrorDragPointerId = null;
    this.mirrorDragId = null;
    this.holdBtnPointerId = null;
    this.holdRotDir = 0;

    this._bindEvents();
  }

  getInputFrame(worldPointer = null) {
    let moveX = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    let moveY = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);

    if (this.state.touch.joyActive) {
      moveX += this.state.touch.joyAxisX;
      moveY += this.state.touch.joyAxisY;
    }

    let rotateAxis = (this.keys.rotRight ? 1 : 0) - (this.keys.rotLeft ? 1 : 0);
    if (this.holdRotDir !== 0) rotateAxis = this.holdRotDir;

    const dashPressed = this.dashQueued;
    this.dashQueued = false;

    return {
      moveX,
      moveY,
      rotateAxis,
      fine: this.keys.shift,
      dashPressed,
      pointerAimMirror:
        this.mirrorDragPointerId !== null && this.mirrorDragId && worldPointer
          ? { id: this.mirrorDragId, x: worldPointer.x, y: worldPointer.y }
          : null,
    };
  }

  _bindEvents() {
    this.lastWorldPointer = null;

    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerUp(e));

    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
  }

  _hitButton(sx, sy) {
    const btns = this.state.ui.buttons;
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i];
      if (!b.enabled) continue;
      if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  _onPointerDown(e) {
    this.callbacks.unlockAudio();
    this.canvas.focus();

    if (e.pointerType === 'touch') {
      this.state.touch.isTouchDevice = true;
    }

    const sp = this.renderer.clientToScreen(e.clientX, e.clientY);

    // 1. Check screen-space buttons (UI & mobile action pads)
    const btn = this._hitButton(sp.x, sp.y);
    if (btn) {
      this.state.ui.activeId = btn.id;
      this.state.ui.activeTimer = 0.14;
      if (btn.action === 'TOUCH_ROT_LEFT') {
        this.holdBtnPointerId = e.pointerId;
        this.holdRotDir = -1;
        return;
      }
      if (btn.action === 'TOUCH_ROT_RIGHT') {
        this.holdBtnPointerId = e.pointerId;
        this.holdRotDir = 1;
        return;
      }
      if (btn.action === 'TOUCH_DASH') {
        this.dashQueued = true;
        return;
      }
      this.callbacks.handleAction(btn.action);
      return;
    }

    if (this.state.mode !== GameState.PLAYING) return;

    // 2. Check Virtual Joystick area when touch controls are visible
    if (this.state.layout.showTouchControls) {
      const t = this.state.touch;
      const jd = Math.hypot(sp.x - t.joyOriginX, sp.y - t.joyOriginY);
      if (jd <= (t.joyRadius || 48) * 1.45) {
        this.joyPointerId = e.pointerId;
        t.joyActive = true;
        this._updateJoystick(sp.x, sp.y);
        return;
      }
    }

    // 3. Check direct mirror drag aiming when player is in range
    const wp = this.renderer.screenToWorld(sp.x, sp.y, this.state);
    this.lastWorldPointer = wp;
    const nearId = this.state.player.nearestMirrorId;
    if (nearId) {
      const nearM = this.state.mirrors.find((m) => m.id === nearId);
      if (nearM && Math.hypot(wp.x - nearM.x, wp.y - nearM.y) <= (nearM.halfLen || 42) + 32) {
        this.mirrorDragPointerId = e.pointerId;
        this.mirrorDragId = nearId;
      }
    }
  }

  _onPointerMove(e) {
    const sp = this.renderer.clientToScreen(e.clientX, e.clientY);

    if (e.pointerId === this.joyPointerId && this.state.touch.joyActive) {
      this._updateJoystick(sp.x, sp.y);
      return;
    }

    if (e.pointerId === this.mirrorDragPointerId) {
      this.lastWorldPointer = this.renderer.screenToWorld(sp.x, sp.y, this.state);
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    const btn = this._hitButton(sp.x, sp.y);
    if (btn) {
      this.state.ui.hoveredId = btn.id;
      this.canvas.style.cursor = 'pointer';
    } else {
      this.state.ui.hoveredId = null;
      this.canvas.style.cursor = 'default';
    }
  }

  _onPointerUp(e) {
    if (e.pointerId === this.joyPointerId) {
      this.joyPointerId = null;
      this.state.touch.joyActive = false;
      this.state.touch.joyAxisX = 0;
      this.state.touch.joyAxisY = 0;
    }
    if (e.pointerId === this.holdBtnPointerId) {
      this.holdBtnPointerId = null;
      this.holdRotDir = 0;
    }
    if (e.pointerId === this.mirrorDragPointerId) {
      this.mirrorDragPointerId = null;
      this.mirrorDragId = null;
      this.canvas.style.cursor = 'default';
    }
  }

  _updateJoystick(sx, sy) {
    const t = this.state.touch;
    const maxR = t.joyRadius || 48;
    const dx = sx - t.joyOriginX;
    const dy = sy - t.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    t.joyX = t.joyOriginX + Math.cos(ang) * clamped;
    t.joyY = t.joyOriginY + Math.sin(ang) * clamped;
    t.joyAxisX = (Math.cos(ang) * clamped) / maxR;
    t.joyAxisY = (Math.sin(ang) * clamped) / maxR;
  }

  _onKeyDown(e) {
    this.callbacks.unlockAudio();
    const k = e.key.toLowerCase();

    if (k === 'w' || k === 'arrowup') {
      this.keys.up = true;
      if (e.key.startsWith('Arrow')) e.preventDefault();
    } else if (k === 's' || k === 'arrowdown') {
      this.keys.down = true;
      if (e.key.startsWith('Arrow')) e.preventDefault();
    } else if (k === 'a' || k === 'arrowleft') {
      this.keys.left = true;
      if (e.key.startsWith('Arrow')) e.preventDefault();
    } else if (k === 'd' || k === 'arrowright') {
      this.keys.right = true;
      if (e.key.startsWith('Arrow')) e.preventDefault();
    } else if (k === 'q' || k === 'j') {
      this.keys.rotLeft = true;
    } else if (k === 'e' || k === 'k') {
      this.keys.rotRight = true;
    } else if (k === 'shift') {
      this.keys.shift = true;
    } else if ((k === ' ' || k === 'enter') && !e.repeat) {
      e.preventDefault();
      if (k === ' ' && this.state.mode === GameState.PLAYING) {
        this.dashQueued = true;
      } else if (this.state.mode === GameState.MENU) {
        this.callbacks.handleAction('PLAY_CURRENT');
      } else if (this.state.mode === GameState.PAUSED && k === 'enter') {
        this.callbacks.handleAction('RESUME');
      } else if (this.state.mode === GameState.LEVEL_COMPLETE) {
        this.callbacks.handleAction(this.state.level < 20 ? 'NEXT_LEVEL' : 'RESTART');
      } else if (this.state.mode === GameState.GAME_OVER) {
        this.callbacks.handleAction('RESTART');
      }
    } else if (k === 'r' && !e.repeat) {
      if (
        this.state.mode === GameState.PLAYING ||
        this.state.mode === GameState.PAUSED ||
        this.state.mode === GameState.GAME_OVER ||
        this.state.mode === GameState.LEVEL_COMPLETE
      ) {
        this.callbacks.handleAction('RESTART');
      }
    } else if (k === 'escape' && !e.repeat) {
      if (this.state.mode === GameState.PLAYING) {
        this.callbacks.handleAction('PAUSE');
      } else if (this.state.mode === GameState.PAUSED) {
        this.callbacks.handleAction('RESUME');
      } else if (
        this.state.mode === GameState.LEVEL_SELECT ||
        this.state.mode === GameState.HOW_TO_PLAY
      ) {
        this.callbacks.handleAction('GO_MENU');
      } else if (this.state.mode === GameState.SETTINGS) {
        this.callbacks.handleAction('GO_BACK_FROM_SETTINGS');
      }
    }
  }

  _onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') this.keys.up = false;
    else if (k === 's' || k === 'arrowdown') this.keys.down = false;
    else if (k === 'a' || k === 'arrowleft') this.keys.left = false;
    else if (k === 'd' || k === 'arrowright') this.keys.right = false;
    else if (k === 'q' || k === 'j') this.keys.rotLeft = false;
    else if (k === 'e' || k === 'k') this.keys.rotRight = false;
    else if (k === 'shift') this.keys.shift = false;
  }
}
