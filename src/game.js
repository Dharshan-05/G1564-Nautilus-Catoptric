import { GameState, createInitialState, transitionState, recordLevelWin } from './state.js';
import { loadLevelIntoState } from './levels.js';
import { traceSolarBeams } from './beam.js';
import { updateWorldMotion, updatePlayerAndMirrors, updateEnergyAndDepth, updateReceivers } from './physics.js';
import { AbyssalParticles } from './particles.js';
import { AudioEngine } from './audio.js';
import { Renderer } from './renderer.js';
import { InputController } from './input.js';
import { resetProgressStorage, saveProgress, saveSettings } from './persistence.js';

/**
 * Central Game Engine for G1564 — NAUTILUS CATOPTRIC.
 */
export class NautilusGame {
  constructor(canvas) {
    this.state = createInitialState();
    this.renderer = new Renderer(canvas);
    this.particles = new AbyssalParticles();
    this.audio = new AudioEngine();
    this.settingsReturnMode = GameState.MENU;

    this.input = new InputController(canvas, this.renderer, this.state, {
      unlockAudio: () => this.audio.unlock(),
      handleAction: (action) => this.handleAction(action),
    });

    window.addEventListener('resize', () => this.renderer.resize(this.state));
    window.addEventListener('blur', () => {
      if (this.state.mode === GameState.PLAYING) {
        transitionState(this.state, GameState.PAUSED);
      }
    });

    transitionState(this.state, GameState.MENU);
  }

  startLevel(levelNum) {
    const s = this.state;
    const lvl = Math.max(1, Math.min(20, Number(levelNum) || 1));
    if (lvl > s.progress.highestUnlocked) {
      this.audio.playWarningBeep();
      return false;
    }
    loadLevelIntoState(s, lvl);
    s.ui.hintsTimer = 0;
    s.ui.hintsMoved = false;
    s.ui.hintsRotated = false;
    s.ui.confirmReset = false;
    saveProgress(s.progress);
    traceSolarBeams(s);
    this.audio.playLevelStart(lvl);
    transitionState(s, GameState.PLAYING);
    return true;
  }

  handleAction(action) {
    const s = this.state;

    if (typeof action === 'string' && action.startsWith('SETTINGS_TAB:')) {
      s.ui.settingsTab = action.split(':')[1] || 'AUDIO';
      s.ui.confirmReset = false;
      this.audio.playClick(680);
      return;
    }

    if (typeof action === 'string' && action.startsWith('SELECT_LEVEL:')) {
      const lvl = Number(action.split(':')[1]);
      if (this.startLevel(lvl)) {
        this.audio.playClick(740);
      }
      return;
    }

    switch (action) {
      case 'PLAY_CURRENT':
        this.audio.playClick(720);
        this.startLevel(s.progress.currentLevel);
        break;

      case 'NEXT_LEVEL':
        this.audio.playClick(760);
        this.startLevel(Math.min(20, s.level + 1));
        break;

      case 'RESTART':
        this.audio.playClick(680);
        this.startLevel(s.level);
        break;

      case 'PAUSE':
        if (s.mode === GameState.PLAYING) {
          this.audio.playClick(520);
          transitionState(s, GameState.PAUSED);
        }
        break;

      case 'RESUME':
        if (s.mode === GameState.PAUSED) {
          this.audio.playClick(680);
          transitionState(s, GameState.PLAYING);
        }
        break;

      case 'OPEN_LEVEL_SELECT':
        this.audio.playClick(640);
        transitionState(s, GameState.LEVEL_SELECT);
        break;

      case 'OPEN_HOW_TO_PLAY':
        this.audio.playClick(640);
        transitionState(s, GameState.HOW_TO_PLAY);
        break;

      case 'OPEN_SETTINGS':
        this.audio.playClick(640);
        s.ui.confirmReset = false;
        this.settingsReturnMode = s.mode === GameState.PAUSED ? GameState.PAUSED : GameState.MENU;
        transitionState(s, GameState.SETTINGS);
        break;

      case 'GO_BACK_FROM_SETTINGS':
        this.audio.playClick(540);
        transitionState(s, this.settingsReturnMode || GameState.MENU);
        break;

      case 'GO_MENU':
        this.audio.playClick(540);
        this.audio.resetLevelAudio();
        transitionState(s, GameState.MENU);
        break;

      case 'TOGGLE_AMBIENCE':
        s.settings.ambienceEnabled = !s.settings.ambienceEnabled;
        saveSettings(s.settings);
        this.audio.playClick(600);
        break;

      case 'TOGGLE_SOUND':
        s.settings.soundEnabled = !s.settings.soundEnabled;
        saveSettings(s.settings);
        if (s.settings.soundEnabled) this.audio.playClick(700);
        break;

      case 'TOGGLE_MUSIC':
        s.settings.musicEnabled = !s.settings.musicEnabled;
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;

      case 'CYCLE_MASTER_VOL': {
        const steps = [0.25, 0.5, 0.7, 0.85, 1.0];
        const i = steps.findIndex((v) => Math.abs(v - s.settings.masterVolume) < 0.08);
        s.settings.masterVolume = steps[(i + 1) % steps.length];
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;
      }

      case 'CYCLE_AMBIENCE_VOL': {
        const steps = [0.0, 0.25, 0.5, 0.7, 0.85, 1.0];
        const cur = typeof s.settings.ambienceVolume === 'number' ? s.settings.ambienceVolume : 0.85;
        const i = steps.findIndex((v) => Math.abs(v - cur) < 0.08);
        s.settings.ambienceVolume = steps[(i + 1) % steps.length];
        saveSettings(s.settings);
        this.audio.playClick(580);
        break;
      }

      case 'CYCLE_MUSIC_VOL': {
        const steps = [0.0, 0.25, 0.45, 0.65, 0.85, 1.0];
        const i = steps.findIndex((v) => Math.abs(v - s.settings.musicVolume) < 0.08);
        s.settings.musicVolume = steps[(i + 1) % steps.length];
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;
      }

      case 'CYCLE_SFX_VOL': {
        const steps = [0.0, 0.25, 0.5, 0.7, 0.85, 1.0];
        const i = steps.findIndex((v) => Math.abs(v - s.settings.sfxVolume) < 0.08);
        s.settings.sfxVolume = steps[(i + 1) % steps.length];
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;
      }

      case 'TOGGLE_SHAKE':
        s.settings.screenShake = !s.settings.screenShake;
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;

      case 'CYCLE_TOUCH': {
        const modes = ['AUTO', 'ON', 'OFF'];
        const i = modes.indexOf(s.settings.touchControls);
        s.settings.touchControls = modes[(i + 1) % modes.length];
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;
      }

      case 'CYCLE_QUALITY':
        s.settings.quality = s.settings.quality === 'HIGH' ? 'BALANCED' : 'HIGH';
        saveSettings(s.settings);
        this.audio.playClick(660);
        break;

      case 'TOGGLE_HINTS':
        s.settings.showControlHints = !s.settings.showControlHints;
        if (s.settings.showControlHints) {
          s.ui.hintsTimer = 0;
          s.ui.hintsMoved = false;
          s.ui.hintsRotated = false;
        }
        saveSettings(s.settings);
        this.audio.playClick(640);
        break;

      case 'TOGGLE_FULLSCREEN':
        this.audio.playClick(680);
        try {
          if (!document.fullscreenElement) {
            const el = document.documentElement;
            if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
          } else if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
        } catch {
          // Graceful fallback if fullscreen is blocked
        }
        break;

      case 'RESET_PROGRESS':
        if (!s.ui.confirmReset) {
          s.ui.confirmReset = true;
          s.ui.confirmResetTimer = 4.0;
          this.audio.playWarningBeep(false);
        } else {
          s.ui.confirmReset = false;
          s.ui.confirmResetTimer = 0;
          s.progress = resetProgressStorage();
          s.level = 1;
          this.audio.playClick(460);
        }
        break;

      default:
        break;
    }
  }

  step(dt) {
    const s = this.state;

    s.ui.flashGold = Math.max(0, s.ui.flashGold - dt * 1.8);
    s.ui.flashRed = Math.max(0, s.ui.flashRed - dt * 1.6);
    s.ui.toastTimer = Math.max(0, s.ui.toastTimer - dt);
    s.ui.activeTimer = Math.max(0, s.ui.activeTimer - dt);
    if (s.ui.confirmReset) {
      s.ui.confirmResetTimer = Math.max(0, s.ui.confirmResetTimer - dt);
      if (s.ui.confirmResetTimer <= 0) s.ui.confirmReset = false;
    }

    if (s.mode === GameState.PAUSED) {
      this.audio.update(s);
      return;
    }

    s.gameTime += dt;
    s.stateTime += dt;

    if (s.mode === GameState.PLAYING) {
      s.levelTime += dt;

      const inputFrame = this.input.getInputFrame(this.input.lastWorldPointer);
      if (Math.abs(inputFrame.moveX) > 0.1 || Math.abs(inputFrame.moveY) > 0.1) {
        s.ui.hintsMoved = true;
      }
      if (inputFrame.rotateAxis !== 0 || inputFrame.pointerAimMirror) {
        s.ui.hintsRotated = true;
      }
      if (s.ui.hintsMoved && s.ui.hintsRotated) {
        s.ui.hintsTimer += dt;
      } else if (s.levelTime > 12) {
        s.ui.hintsTimer += dt * 0.65;
      }

      updateWorldMotion(s, dt);
      updatePlayerAndMirrors(s, inputFrame, dt, this.audio);
      traceSolarBeams(s);

      const envOutcome = updateEnergyAndDepth(s, inputFrame, dt, this.audio);
      if (envOutcome === 'LOSE') {
        s.ui.flashRed = 0.9;
        if (s.failReason === 'ENERGY DEPLETED') {
          this.audio.playEnergyFailure();
        }
        this.audio.resetLevelAudio();
        transitionState(s, GameState.GAME_OVER);
      } else {
        const won = updateReceivers(s, dt, this.audio);
        if (won) {
          recordLevelWin(s);
          this.audio.resetLevelAudio();
          this.audio.playLevelComplete(s.level === 20);
          if (s.level === 20) {
            this.particles.emit(840, 210, 42, '#FFF2C6', 220);
            s.ui.flashGold = 1.0;
          }
          transitionState(s, GameState.LEVEL_COMPLETE);
        }
      }
    }

    this.particles.update(s, dt);
    this.audio.update(s);
  }

  render() {
    this.renderer.render(this.state, this.particles);
  }
}
