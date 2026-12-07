import { loadProgress, loadSettings, saveProgress } from './persistence.js';

export const WORLD_W = 1200;
export const WORLD_H = 720;

export const GameState = Object.freeze({
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  SETTINGS: 'SETTINGS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

export const PALETTE = Object.freeze({
  abyssBlack: '#020408',
  abyssNavy: '#060E18',
  oceanDeep: '#091828',
  oceanMid: '#0F263B',
  metalDark: '#121A24',
  metalMid: '#212D3C',
  metalLight: '#3B4C61',
  glassBg: 'rgba(6, 13, 22, 0.82)',
  glassBorder: 'rgba(175, 196, 218, 0.24)',

  solarGold: '#F5C451',
  solarWarm: '#FFF2C6',
  solarDeep: '#D18E1E',
  solarGlow: 'rgba(245, 196, 81, 0.36)',

  cyanSubtle: '#4FD1C5',
  bioTeal: '#2B8A88',
  safeGreen: '#4CD97B',
  warnAmber: '#F59E0B',
  dangerRed: '#E5484D',

  textPrimary: '#EEF2F7',
  textSecondary: '#94A6BC',
  textMuted: '#58697E',
});

export function createInitialState() {
  const progress = loadProgress();
  const settings = loadSettings();

  return {
    mode: GameState.MENU,
    level: progress.currentLevel,
    levelMeta: null,
    progress,
    settings,

    gameTime: 0,
    levelTime: 0,
    stateTime: 0,
    isPaused: false,

    // Player submersible / chamber-ballast craft
    player: {
      x: 180,
      y: 340,
      vx: 0,
      vy: 0,
      radius: 20,
      tilt: 0,
      facing: 1,
      dashTimer: 0,
      dashCooldown: 0,
      nearestMirrorId: null,
      nearestMirrorDist: Infinity,
      activeMirrorId: null,
    },

    // Optical system
    sun: {
      x: 240,
      y: 0,
      angle: 90, // degrees downward (90 = straight down)
      power: 1.0,
    },
    mirrors: [],
    receivers: [],
    obstacles: [],
    currents: [],
    beamSegments: [],
    beamContacts: [],

    // Energy & Depth systems
    energy: 100,
    maxEnergy: 100,
    energyDrainMove: 0.4,
    energyDashCost: 14,
    energyRegen: 2.2,
    failOnEmptyEnergy: false,
    energyLowWarning: false,

    depth: {
      current: 2100,
      safeMax: 2800,
      warnMax: 3200,
      critMax: 3600,
      crushDepth: 3750,
      baseDepth: 1800,
      depthSpan: 1700,
      zone: 'SAFE', // 'SAFE' | 'WARNING' | 'CRITICAL' | 'CRUSH'
      hullIntegrity: 100,
    },

    // Level outcome & sequencing
    objectiveText: 'Redirect solar beam into the receiver.',
    completionEfficiency: 100,
    newlyUnlockedLevel: null,
    isPerfectClear: false,
    isFinaleClear: false,
    failReason: '',
    crushSequence: {
      active: false,
      progress: 0,
    },

    // UI & Interaction
    ui: {
      hoveredId: null,
      activeId: null,
      activeTimer: 0,
      buttons: [],
      settingsTab: 'AUDIO', // 'AUDIO' | 'DISPLAY' | 'CONTROLS' | 'GAMEPLAY'
      confirmReset: false,
      confirmResetTimer: 0,
      hintsMoved: false,
      hintsRotated: false,
      hintsTimer: 0,
      shakeX: 0,
      shakeY: 0,
      shakeAmp: 0,
      sonarPulse: 0,
      flashGold: 0,
      flashRed: 0,
      toastText: '',
      toastTimer: 0,
    },

    // Mobile / Touch virtual control state
    touch: {
      isTouchDevice: false,
      joyActive: false,
      joyOriginX: 0,
      joyOriginY: 0,
      joyX: 0,
      joyY: 0,
      joyAxisX: 0,
      joyAxisY: 0,
      rotateDir: 0, // -1 or +1 when holding mobile rotate button
    },

    // Viewport layout metrics computed by Renderer
    layout: {
      vw: 1280,
      vh: 720,
      isPortrait: false,
      worldScale: 1,
      worldX: 0,
      worldY: 0,
      leftHudReserve: 0,
      showTouchControls: false,
    },
  };
}

export function transitionState(state, nextMode) {
  state.mode = nextMode;
  state.stateTime = 0;
  state.ui.hoveredId = null;
  state.isPaused = nextMode === GameState.PAUSED;
}

export function recordLevelWin(state) {
  const lvl = state.level;
  const p = state.progress;

  if (!p.completedLevels.includes(lvl)) {
    p.completedLevels.push(lvl);
    p.completedLevels.sort((a, b) => a - b);
  }

  const prevTime = p.bestTimes[lvl];
  if (typeof prevTime !== 'number' || state.levelTime < prevTime) {
    p.bestTimes[lvl] = Number(state.levelTime.toFixed(1));
  }

  const isPerfect = state.energy >= 55 && state.depth.hullIntegrity >= 95;
  state.isPerfectClear = isPerfect;
  if (isPerfect && !p.perfectLevels.includes(lvl)) {
    p.perfectLevels.push(lvl);
    p.perfectLevels.sort((a, b) => a - b);
  }

  const prevHighest = p.highestUnlocked;
  if (lvl < 20 && p.highestUnlocked < lvl + 1) {
    p.highestUnlocked = lvl + 1;
    state.newlyUnlockedLevel = lvl + 1;
  } else {
    state.newlyUnlockedLevel = null;
  }

  p.currentLevel = lvl < 20 ? lvl + 1 : 20;
  state.isFinaleClear = lvl === 20;
  saveProgress(p);
  return p.highestUnlocked > prevHighest;
}
