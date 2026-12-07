// LocalStorage Persistence for G1564 — NAUTILUS CATOPTRIC

const PROGRESS_KEY = 'g1564_nautilus_catoptric_progress_v1';
const SETTINGS_KEY = 'g1564_nautilus_catoptric_settings_v1';

export function loadProgress() {
  const fallback = {
    highestUnlocked: 1,
    completedLevels: [],
    perfectLevels: [],
    bestTimes: {},
    currentLevel: 1,
  };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw);
    const highest = Math.max(1, Math.min(20, Number(p.highestUnlocked) || 1));
    const completed = Array.isArray(p.completedLevels)
      ? [...new Set(p.completedLevels.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))].sort((a, b) => a - b)
      : [];
    const perfect = Array.isArray(p.perfectLevels)
      ? [...new Set(p.perfectLevels.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))].sort((a, b) => a - b)
      : [];
    const bestTimes = p.bestTimes && typeof p.bestTimes === 'object' ? p.bestTimes : {};
    const current = Math.max(1, Math.min(highest, Number(p.currentLevel) || 1));
    return {
      highestUnlocked: highest,
      completedLevels: completed,
      perfectLevels: perfect,
      bestTimes,
      currentLevel: current,
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Graceful fallback when storage is disabled
  }
}

export function resetProgressStorage() {
  const fresh = {
    highestUnlocked: 1,
    completedLevels: [],
    perfectLevels: [],
    bestTimes: {},
    currentLevel: 1,
  };
  saveProgress(fresh);
  return fresh;
}

export function loadSettings() {
  const fallback = {
    soundEnabled: true,
    musicEnabled: true,
    ambienceEnabled: true,
    masterVolume: 0.85,
    ambienceVolume: 0.85,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    screenShake: true,
    touchControls: 'AUTO', // 'AUTO' | 'ON' | 'OFF'
    quality: 'HIGH', // 'HIGH' | 'BALANCED'
    showControlHints: true,
  };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const s = JSON.parse(raw);
    return {
      soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : fallback.soundEnabled,
      musicEnabled: typeof s.musicEnabled === 'boolean' ? s.musicEnabled : fallback.musicEnabled,
      ambienceEnabled: typeof s.ambienceEnabled === 'boolean' ? s.ambienceEnabled : fallback.ambienceEnabled,
      masterVolume: clampUnit(s.masterVolume, fallback.masterVolume),
      ambienceVolume: clampUnit(s.ambienceVolume, fallback.ambienceVolume),
      musicVolume: clampUnit(s.musicVolume, fallback.musicVolume),
      sfxVolume: clampUnit(s.sfxVolume, fallback.sfxVolume),
      screenShake: typeof s.screenShake === 'boolean' ? s.screenShake : fallback.screenShake,
      touchControls: s.touchControls === 'ON' || s.touchControls === 'OFF' ? s.touchControls : 'AUTO',
      quality: s.quality === 'BALANCED' ? 'BALANCED' : 'HIGH',
      showControlHints: typeof s.showControlHints === 'boolean' ? s.showControlHints : fallback.showControlHints,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Graceful fallback
  }
}

function clampUnit(v, def) {
  if (typeof v !== 'number' || Number.isNaN(v)) return def;
  return Math.max(0, Math.min(1, v));
}
