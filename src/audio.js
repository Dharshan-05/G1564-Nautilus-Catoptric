import { GameState } from './state.js';

/**
 * Deep-Ocean / Abyssal Web Audio Engine for G1564 — NAUTILUS CATOPTRIC.
 *
 * Signal Hierarchy (OCEAN FIRST • GAMEPLAY SECOND • MUSIC THIRD):
 *   AmbienceBus ─┐
 *   MusicBus    ─┼─> DynamicsCompressorNode ─> MasterGain ─> Destination
 *   SfxBus      ─┘
 *
 * Uses long crossfaded noise buffers + non-harmonic LFO modulation so the
 * underwater soundscape evolves continuously without audible short loops.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.initialized = false;
    this.failedInit = false;

    // Precomputed noise buffers
    this.brownBuffer = null;
    this.waterBuffer = null;

    // Persistent Layer 1-3: Ocean Bed, Movement, Chamber Machinery
    this.oceanBedGain = null;
    this.oceanBedFilter = null;
    this.subBassOsc1 = null;
    this.subBassOsc2 = null;
    this.subBassGain = null;

    this.currentMoveFilter = null;
    this.currentMoveGain = null;
    this.currentMovePan = null;

    this.chamberHumFilter = null;
    this.chamberHumGain = null;
    this.ventGain = null;

    // Layer 4: Pressure resonance
    this.pressureFilter = null;
    this.pressureGain = null;

    // Layer 6: Continuous Solar Beam Energy tone
    this.beamHumOsc1 = null;
    this.beamHumOsc2 = null;
    this.beamHumFilter = null;
    this.beamHumGain = null;

    // Layer 12: Continuous Submarine Propulsion hum
    this.propOsc = null;
    this.propFilter = null;
    this.propGain = null;
    this.propWaterGain = null;

    // Layer 17: Abyssal Ambient Music Pad
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.padOsc3 = null;
    this.padFilter = null;
    this.padGain = null;

    // Schedulers & debounce state
    this.lastGameTime = 0;
    this.lfoTime = 0;
    this.nextMusicNoteAt = 1.5;
    this.musicStepIdx = 0;
    this.nextCreakAt = 4.0;
    this.nextCreatureAt = 12.0;

    this.lastRotSound = 0;
    this.lastChargeSound = 0;
    this.lastBeamReflectSound = 0;
    this.lastEnergyWarnAt = 0;
    this.lastDepthWarnAt = 0;
    this.lastCollisionAt = 0;

    // State trackers for level transitions
    this.prevMirrorBounces = 0;
    this.prevReceiverReceiving = false;
    this.beamWasActive = false;
    this.duckMusicUntil = 0;
  }

  unlock() {
    if (this.failedInit) return;
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      this.failedInit = true;
      return;
    }

    try {
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.85;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.88;

      this.ambienceGain.connect(this.compressor);
      this.musicGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._buildNoiseBuffers();
      this._setupOceanAndChamberAmbience();
      this._setupSolarBeamLoop();
      this._setupPropulsionLoop();
      this._setupAbyssalMusicPad();

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.initialized = true;
    } catch (err) {
      console.warn('[AudioEngine] Web Audio initialization fallback:', err);
      this.initialized = false;
      this.failedInit = true;
    }
  }

  _buildNoiseBuffers() {
    const ctx = this.ctx;
    const sr = ctx.sampleRate || 44100;

    // 11-second seamless deep ocean brown/pink noise (stereo)
    const brownLen = Math.floor(sr * 11);
    const brownBuf = ctx.createBuffer(2, brownLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = brownBuf.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < brownLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.022 * white) / 1.022;
        data[i] = lastOut * 3.1;
      }
      this._crossfadeLoopEdges(data, Math.floor(sr * 0.75));
    }
    this.brownBuffer = brownBuf;

    // 13-second seamless filtered water current noise (stereo)
    const waterLen = Math.floor(sr * 13);
    const waterBuf = ctx.createBuffer(2, waterLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = waterBuf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < waterLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.11;
      }
      this._crossfadeLoopEdges(data, Math.floor(sr * 0.9));
    }
    this.waterBuffer = waterBuf;
  }

  _crossfadeLoopEdges(data, fadeSamples) {
    const n = data.length;
    const f = Math.min(fadeSamples, Math.floor(n / 4));
    for (let i = 0; i < f; i++) {
      const t = i / f;
      const tailIdx = n - f + i;
      const blended = data[i] * t + data[tailIdx] * (1 - t);
      data[i] = blended;
      data[tailIdx] = blended * (1 - t) + data[i] * t;
    }
  }

  _makePanner(panVal = 0) {
    if (typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = panVal;
      return p;
    }
    return null;
  }

  _setupOceanAndChamberAmbience() {
    const ctx = this.ctx;

    // Layer 1: Deep Ocean Sub-Rumble Bed
    const bedSrc = ctx.createBufferSource();
    bedSrc.buffer = this.brownBuffer;
    bedSrc.loop = true;

    this.oceanBedFilter = ctx.createBiquadFilter();
    this.oceanBedFilter.type = 'lowpass';
    this.oceanBedFilter.frequency.value = 115;
    this.oceanBedFilter.Q.value = 0.8;

    this.oceanBedGain = ctx.createGain();
    this.oceanBedGain.gain.value = 0.34;

    bedSrc.connect(this.oceanBedFilter);
    this.oceanBedFilter.connect(this.oceanBedGain);
    this.oceanBedGain.connect(this.ambienceGain);
    bedSrc.start();

    // Layer 1b: Abyssal ultra-low hydrostatic resonance (36Hz & 54Hz beating)
    this.subBassOsc1 = ctx.createOscillator();
    this.subBassOsc1.type = 'sine';
    this.subBassOsc1.frequency.value = 36.0;

    this.subBassOsc2 = ctx.createOscillator();
    this.subBassOsc2.type = 'sine';
    this.subBassOsc2.frequency.value = 54.15;

    this.subBassGain = ctx.createGain();
    this.subBassGain.gain.value = 0.08;

    this.subBassOsc1.connect(this.subBassGain);
    this.subBassOsc2.connect(this.subBassGain);
    this.subBassGain.connect(this.ambienceGain);
    this.subBassOsc1.start();
    this.subBassOsc2.start();

    // Layer 2: Distant Ocean Movement / Muffled Current Flow
    const moveSrc = ctx.createBufferSource();
    moveSrc.buffer = this.waterBuffer;
    moveSrc.loop = true;

    this.currentMoveFilter = ctx.createBiquadFilter();
    this.currentMoveFilter.type = 'bandpass';
    this.currentMoveFilter.frequency.value = 230;
    this.currentMoveFilter.Q.value = 1.1;

    this.currentMoveGain = ctx.createGain();
    this.currentMoveGain.gain.value = 0.14;

    this.currentMovePan = this._makePanner(0);
    moveSrc.connect(this.currentMoveFilter);
    if (this.currentMovePan) {
      this.currentMoveFilter.connect(this.currentMovePan);
      this.currentMovePan.connect(this.currentMoveGain);
    } else {
      this.currentMoveFilter.connect(this.currentMoveGain);
    }
    this.currentMoveGain.connect(this.ambienceGain);
    moveSrc.start();

    // Layer 3: Submarine / Chamber Machinery Hum + Soft Ventilation
    const chamberOsc = ctx.createOscillator();
    chamberOsc.type = 'triangle';
    chamberOsc.frequency.value = 55.0;

    const chamberHarm = ctx.createOscillator();
    chamberHarm.type = 'sine';
    chamberHarm.frequency.value = 110.25;

    this.chamberHumFilter = ctx.createBiquadFilter();
    this.chamberHumFilter.type = 'lowpass';
    this.chamberHumFilter.frequency.value = 165;

    this.chamberHumGain = ctx.createGain();
    this.chamberHumGain.gain.value = 0.035;

    chamberOsc.connect(this.chamberHumFilter);
    chamberHarm.connect(this.chamberHumFilter);
    this.chamberHumFilter.connect(this.chamberHumGain);
    this.chamberHumGain.connect(this.ambienceGain);
    chamberOsc.start();
    chamberHarm.start();

    // Subtle interior ventilation airflow
    const ventSrc = ctx.createBufferSource();
    ventSrc.buffer = this.waterBuffer;
    ventSrc.loop = true;
    const ventFilter = ctx.createBiquadFilter();
    ventFilter.type = 'bandpass';
    ventFilter.frequency.value = 620;
    ventFilter.Q.value = 1.8;
    this.ventGain = ctx.createGain();
    this.ventGain.gain.value = 0.025;
    ventSrc.connect(ventFilter);
    ventFilter.connect(this.ventGain);
    this.ventGain.connect(this.ambienceGain);
    ventSrc.start();

    // Layer 4: Abyssal Depth Pressure Resonance
    const pressOsc = ctx.createOscillator();
    pressOsc.type = 'sawtooth';
    pressOsc.frequency.value = 46.0;
    this.pressureFilter = ctx.createBiquadFilter();
    this.pressureFilter.type = 'lowpass';
    this.pressureFilter.frequency.value = 90;
    this.pressureFilter.Q.value = 2.6;
    this.pressureGain = ctx.createGain();
    this.pressureGain.gain.value = 0.0;

    pressOsc.connect(this.pressureFilter);
    this.pressureFilter.connect(this.pressureGain);
    this.pressureGain.connect(this.ambienceGain);
    pressOsc.start();
  }

  _setupSolarBeamLoop() {
    const ctx = this.ctx;
    this.beamHumOsc1 = ctx.createOscillator();
    this.beamHumOsc1.type = 'sine';
    this.beamHumOsc1.frequency.value = 196.0; // G3 warm beam base

    this.beamHumOsc2 = ctx.createOscillator();
    this.beamHumOsc2.type = 'sine';
    this.beamHumOsc2.frequency.value = 392.0; // G4 crystalline shimmer

    this.beamHumFilter = ctx.createBiquadFilter();
    this.beamHumFilter.type = 'lowpass';
    this.beamHumFilter.frequency.value = 520;
    this.beamHumFilter.Q.value = 1.4;

    this.beamHumGain = ctx.createGain();
    this.beamHumGain.gain.value = 0.0;

    this.beamHumOsc1.connect(this.beamHumFilter);
    this.beamHumOsc2.connect(this.beamHumFilter);
    this.beamHumFilter.connect(this.beamHumGain);
    this.beamHumGain.connect(this.sfxGain);

    this.beamHumOsc1.start();
    this.beamHumOsc2.start();
  }

  _setupPropulsionLoop() {
    const ctx = this.ctx;
    this.propOsc = ctx.createOscillator();
    this.propOsc.type = 'triangle';
    this.propOsc.frequency.value = 72;

    this.propFilter = ctx.createBiquadFilter();
    this.propFilter.type = 'lowpass';
    this.propFilter.frequency.value = 180;

    this.propGain = ctx.createGain();
    this.propGain.gain.value = 0.0;

    this.propOsc.connect(this.propFilter);
    this.propFilter.connect(this.propGain);
    this.propGain.connect(this.sfxGain);
    this.propOsc.start();

    // Subtle muffled water wake behind propeller
    const wakeSrc = ctx.createBufferSource();
    wakeSrc.buffer = this.waterBuffer;
    wakeSrc.loop = true;
    const wakeFilter = ctx.createBiquadFilter();
    wakeFilter.type = 'bandpass';
    wakeFilter.frequency.value = 310;
    wakeFilter.Q.value = 1.2;
    this.propWaterGain = ctx.createGain();
    this.propWaterGain.gain.value = 0.0;
    wakeSrc.connect(wakeFilter);
    wakeFilter.connect(this.propWaterGain);
    this.propWaterGain.connect(this.sfxGain);
    wakeSrc.start();
  }

  _setupAbyssalMusicPad() {
    const ctx = this.ctx;
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 250;
    this.padFilter.Q.value = 1.2;

    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.08;

    // Deep restrained C-minor open fifth + subtle upper harmonic
    this.padOsc1 = ctx.createOscillator();
    this.padOsc1.type = 'sine';
    this.padOsc1.frequency.value = 65.41; // C2

    this.padOsc2 = ctx.createOscillator();
    this.padOsc2.type = 'triangle';
    this.padOsc2.frequency.value = 98.0; // G2

    this.padOsc3 = ctx.createOscillator();
    this.padOsc3.type = 'sine';
    this.padOsc3.frequency.value = 155.56; // Eb3 (fades with tension/depth)

    this.padOsc1.connect(this.padFilter);
    this.padOsc2.connect(this.padFilter);
    this.padOsc3.connect(this.padFilter);
    this.padFilter.connect(this.padGain);
    this.padGain.connect(this.musicGain);

    this.padOsc1.start();
    this.padOsc2.start();
    this.padOsc3.start();
  }

  /**
   * Resets transient level-scoped sound states cleanly when restarting or changing levels.
   * Persistent ocean bed & music keep breathing smoothly without gaps or reboots.
   */
  resetLevelAudio() {
    this.prevMirrorBounces = 0;
    this.prevReceiverReceiving = false;
    this.beamWasActive = false;
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.beamHumGain) this.beamHumGain.gain.setTargetAtTime(0, now, 0.04);
    if (this.propGain) this.propGain.gain.setTargetAtTime(0, now, 0.04);
    if (this.propWaterGain) this.propWaterGain.gain.setTargetAtTime(0, now, 0.04);
  }

  update(state) {
    if (!this.initialized || !this.ctx) return;

    const s = state.settings;
    const now = this.ctx.currentTime;
    const dt = Math.max(0, Math.min(0.08, state.gameTime - this.lastGameTime));
    this.lastGameTime = state.gameTime;
    this.lfoTime += dt;

    // Volume mix hierarchy: OCEAN FIRST -> GAMEPLAY SECOND -> MUSIC THIRD
    const duckFactor = now < this.duckMusicUntil ? 0.55 : 1.0;
    const ambEnabled = s.ambienceEnabled !== false;
    const ambVol = typeof s.ambienceVolume === 'number' ? s.ambienceVolume : 0.85;

    this.masterGain.gain.setTargetAtTime(s.masterVolume * 1.05, now, 0.06);
    this.ambienceGain.gain.setTargetAtTime(ambEnabled ? ambVol * 1.05 : 0, now, 0.12);
    this.sfxGain.gain.setTargetAtTime(s.soundEnabled ? s.sfxVolume * 1.0 : 0, now, 0.05);
    this.musicGain.gain.setTargetAtTime(s.musicEnabled ? s.musicVolume * 0.58 * duckFactor : 0, now, 0.16);

    const inPlay = state.mode === GameState.PLAYING && !state.isPaused;
    const paused = state.mode === GameState.PAUSED;
    const lvl = state.level || 1;
    const tierNorm = Math.min(1, (lvl - 1) / 19);

    // Depth zone scalar (0 SAFE, 0.45 WARNING, 0.8 CRITICAL, 1.0 CRUSH)
    const dz = state.depth ? state.depth.zone : 'SAFE';
    const depthStress =
      !inPlay ? 0.1 : dz === 'CRUSH' ? 1.0 : dz === 'CRITICAL' ? 0.82 : dz === 'WARNING' ? 0.45 : 0.12;

    // Slow, non-repeating irrational LFO breathing
    const lfoSlow = 0.5 + 0.5 * Math.sin(this.lfoTime * 0.29);
    const lfoMid = 0.5 + 0.5 * Math.sin(this.lfoTime * 0.43 + 1.3);
    const lfoPan = Math.sin(this.lfoTime * 0.23 + 0.7) * 0.45;

    // 1. Deep Ocean Bed & Distant Ocean Movement evolution
    if (this.oceanBedFilter && this.oceanBedGain) {
      this.oceanBedFilter.frequency.setTargetAtTime(95 + lfoSlow * 45 + depthStress * 40, now, 0.35);
      this.oceanBedGain.gain.setTargetAtTime((paused ? 0.22 : 0.34) + depthStress * 0.12, now, 0.3);
      this.subBassGain.gain.setTargetAtTime(0.065 + depthStress * 0.085, now, 0.3);
    }

    if (this.currentMoveFilter && this.currentMoveGain) {
      const hasCurrents = inPlay && state.currents && state.currents.length > 0;
      this.currentMoveFilter.frequency.setTargetAtTime(
        180 + lfoMid * 150 + (hasCurrents ? 70 : 0),
        now,
        0.35
      );
      this.currentMoveGain.gain.setTargetAtTime(
        (paused ? 0.07 : 0.12) + lfoSlow * 0.05 + (hasCurrents ? 0.05 : 0),
        now,
        0.35
      );
      if (this.currentMovePan) {
        this.currentMovePan.pan.setTargetAtTime(lfoPan, now, 0.4);
      }
    }

    // 2. Submarine / Chamber Mechanical Hum & Pressure Resonance
    if (this.chamberHumGain && this.ventGain) {
      this.chamberHumGain.gain.setTargetAtTime(inPlay ? 0.048 + depthStress * 0.025 : 0.024, now, 0.25);
      this.ventGain.gain.setTargetAtTime(inPlay ? 0.028 : 0.014, now, 0.25);
    }

    if (this.pressureGain && this.pressureFilter) {
      const pulse = dz === 'CRITICAL' || dz === 'CRUSH' ? 0.7 + 0.3 * Math.sin(this.lfoTime * 4.4) : 1;
      const pTarget = inPlay && depthStress > 0.3 ? (depthStress - 0.25) * 0.18 * pulse : 0.0;
      this.pressureFilter.frequency.setTargetAtTime(85 + depthStress * 125, now, 0.2);
      this.pressureGain.gain.setTargetAtTime(pTarget, now, 0.18);
    }

    // 3. Random Chamber Hydraulic Creaks & Rare Ocean Creature Calls (Non-repetitive)
    if (!paused && ambEnabled && dt > 0) {
      this.nextCreakAt -= dt;
      if (this.nextCreakAt <= 0) {
        this.nextCreakAt = (inPlay && depthStress > 0.4 ? 3.2 : 5.8) + Math.random() * 5.5;
        this._triggerChamberCreak(depthStress, now);
      }

      this.nextCreatureAt -= dt;
      if (this.nextCreatureAt <= 0) {
        this.nextCreatureAt = 16.0 + Math.random() * 14.0;
        this._triggerDistantAbyssalCall(now);
      }
    }

    // 4. Solar Beam Continuous Tone + Reflection Shimmers
    if (inPlay && s.soundEnabled) {
      const segs = state.beamSegments || [];
      const activeBeam = segs.length > 0;
      const bounces = segs.filter((seg) => seg.hitKind === 'MIRROR').length;
      const receivingNow = Boolean(state.receivers && state.receivers.some((r) => r.isReceiving));

      if (activeBeam && !this.beamWasActive && state.levelTime > 0.25) {
        this.playBeamActivate();
      }
      this.beamWasActive = activeBeam;

      if (bounces > this.prevMirrorBounces && state.levelTime > 0.2) {
        this.playBeamReflection(bounces);
      }
      this.prevMirrorBounces = bounces;

      if (receivingNow && !this.prevReceiverReceiving && state.levelTime > 0.2) {
        this.playBeamReceiverLock();
      }
      this.prevReceiverReceiving = receivingNow;

      if (this.beamHumGain && this.beamHumFilter) {
        const beamTarget = activeBeam ? 0.032 + Math.min(3, bounces) * 0.008 : 0.0;
        this.beamHumFilter.frequency.setTargetAtTime(420 + Math.min(4, bounces) * 180 + (receivingNow ? 260 : 0), now, 0.12);
        this.beamHumGain.gain.setTargetAtTime(beamTarget, now, 0.1);
      }
    } else if (this.beamHumGain) {
      this.beamHumGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // 5. Submarine Propulsion / Underwater Movement Audio
    if (inPlay && s.soundEnabled && this.propGain && this.propOsc && this.propWaterGain) {
      const spd = Math.hypot(state.player.vx, state.player.vy);
      const speedNorm = Math.min(1, spd / 290);
      const moving = speedNorm > 0.08 ? speedNorm : 0;
      this.propOsc.frequency.setTargetAtTime(62 + speedNorm * 44, now, 0.08);
      this.propGain.gain.setTargetAtTime(moving * 0.042, now, 0.09);
      this.propWaterGain.gain.setTargetAtTime(moving * 0.065, now, 0.09);
    } else if (this.propGain && this.propWaterGain) {
      this.propGain.gain.setTargetAtTime(0, now, 0.08);
      this.propWaterGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // 6. Abyssal Atmospheric Music (Slow, evolving harmonic pad + sparse bells)
    if (this.padFilter && this.padGain) {
      const isFinale = lvl === 20;
      const climaxBoost = isFinale && inPlay ? Math.min(0.12, state.levelTime * 0.004) : 0;
      this.padFilter.frequency.setTargetAtTime(
        210 + tierNorm * 220 + depthStress * 120 + lfoSlow * 85,
        now,
        0.4
      );
      this.padGain.gain.setTargetAtTime((paused ? 0.04 : inPlay ? 0.095 : 0.07) + climaxBoost, now, 0.35);

      // Shift harmonic 3rd voice for deeper tension on Levels 11+ / Warning+
      if (this.padOsc3) {
        const thirdFreq = dz === 'CRITICAL' || dz === 'CRUSH' ? 138.59 : lvl >= 11 ? 146.83 : 155.56;
        this.padOsc3.frequency.setTargetAtTime(thirdFreq, now, 0.8);
      }
    }

    if (!paused && s.musicEnabled && dt > 0) {
      this.nextMusicNoteAt -= dt;
      if (this.nextMusicNoteAt <= 0) {
        // Sparse, spacious phrasing (1.9s - 4.0s) scaling delicately with level tier
        const baseGap = lvl >= 20 ? 1.85 : lvl >= 16 ? 2.1 : lvl >= 6 ? 2.6 : 3.4;
        this.nextMusicNoteAt = baseGap + Math.random() * 1.45;
        this._triggerAbyssalMusicTone(lvl, depthStress, now);
      }
    }

    // 7. Depth & Energy Warnings (controlled, never piercing)
    if (inPlay && s.soundEnabled) {
      if (dz === 'CRITICAL' || dz === 'CRUSH') {
        const gap = dz === 'CRUSH' ? 0.72 : 1.15;
        if (now - this.lastDepthWarnAt > gap) {
          this.lastDepthWarnAt = now;
          this._playDepthStressPulse(dz === 'CRUSH');
        }
      }
      if (state.energy <= 25) {
        const gap = state.energy <= 10 ? 0.88 : 1.65;
        if (now - this.lastEnergyWarnAt > gap) {
          this.lastEnergyWarnAt = now;
          this.playWarningBeep(state.energy <= 10);
        }
      }
    }
  }

  _triggerAbyssalMusicTone(level, depthStress, now) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Tier-based dark harmonic voicings (C2-C4 atmospheric sonar bells)
    let scale;
    if (level <= 5) {
      scale = [130.81, 196.0, 233.08, 261.63, 196.0]; // Exploration: C3, G3, Bb3, C4
    } else if (level <= 10) {
      scale = [130.81, 155.56, 196.0, 207.65, 174.61]; // Subtle tension: C3, Eb3, G3, Ab3, F3
    } else if (level <= 15) {
      scale = [130.81, 146.83, 196.0, 233.08, 293.66]; // Complex optics: C3, D3, G3, Bb3, D4
    } else if (level <= 19) {
      scale = [130.81, 138.59, 196.0, 207.65, 146.83]; // Deep tension: Db3/Ab3 minor-second dread
    } else {
      scale = [130.81, 196.0, 233.08, 293.66, 311.13, 392.0]; // Level 20 atmospheric climax
    }

    const idx = (this.musicStepIdx + (Math.random() < 0.35 ? 2 : 1)) % scale.length;
    this.musicStepIdx = idx;
    const freq = scale[idx] * (depthStress > 0.7 && Math.random() < 0.4 ? 0.5 : 1);

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const pan = this._makePanner((Math.random() * 2 - 1) * 0.4);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.value = level >= 16 ? 720 : 540;

    const amp = 0.08 + Math.min(0.05, (level / 20) * 0.04);
    const tail = 1.6 + Math.random() * 1.1;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tail);

    osc.connect(filter);
    filter.connect(gain);
    if (pan) {
      gain.connect(pan);
      pan.connect(this.musicGain);
    } else {
      gain.connect(this.musicGain);
    }
    osc.start(now);
    osc.stop(now + tail + 0.08);
  }

  _triggerChamberCreak(depthStress, now) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Faint distant metallic hull stress creak or hydraulic micro-shift
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const pan = this._makePanner((Math.random() * 2 - 1) * 0.7);

    osc.type = 'sawtooth';
    const base = 68 + Math.random() * 55;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * (0.72 + Math.random() * 0.18), now + 0.42);

    filter.type = 'bandpass';
    filter.frequency.value = 180 + Math.random() * 190;
    filter.Q.value = 4.5;

    const amp = 0.018 + depthStress * 0.036;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    if (pan) {
      gain.connect(pan);
      pan.connect(this.ambienceGain);
    } else {
      gain.connect(this.ambienceGain);
    }
    osc.start(now);
    osc.stop(now + 0.52);
  }

  _triggerDistantAbyssalCall(now) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Ultra-subtle mysterious deep-ocean creature resonance or sonar click
    const isClickPair = Math.random() < 0.35;
    const pan = this._makePanner((Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.45));

    if (isClickPair) {
      [0, 0.16].forEach((offset) => {
        const t = now + offset;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520 + Math.random() * 180, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.045);
        gain.gain.setValueAtTime(0.025, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        osc.connect(gain);
        if (pan) {
          gain.connect(pan);
          pan.connect(this.ambienceGain);
        } else {
          gain.connect(this.ambienceGain);
        }
        osc.start(t);
        osc.stop(t + 0.06);
      });
      return;
    }

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startF = 105 + Math.random() * 45;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 0.68, now + 1.3);
    osc.frequency.exponentialRampToValueAtTime(startF * 0.82, now + 2.4);

    filter.type = 'lowpass';
    filter.frequency.value = 210;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);

    osc.connect(filter);
    filter.connect(gain);
    if (pan) {
      gain.connect(pan);
      pan.connect(this.ambienceGain);
    } else {
      gain.connect(this.ambienceGain);
    }
    osc.start(now);
    osc.stop(now + 2.8);
  }

  _playDepthStressPulse(isCrush) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isCrush ? 88 : 68, now);
    osc.frequency.exponentialRampToValueAtTime(isCrush ? 34 : 42, now + 0.32);

    filter.type = 'lowpass';
    filter.frequency.value = isCrush ? 260 : 170;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isCrush ? 0.19 : 0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playClick(pitch = 620) {
    this.unlock();
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.62, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Tactile mechanical mirror servo tick ("tik... tik... tik...") with metallic micro-resonance.
   */
  playMirrorRotateLoop() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastRotSound < 0.085) return;
    this.lastRotSound = now;

    // 1. Short mechanical servo ratchet impulse
    const tickOsc = this.ctx.createOscillator();
    const tickGain = this.ctx.createGain();
    tickOsc.type = 'triangle';
    tickOsc.frequency.setValueAtTime(210, now);
    tickOsc.frequency.exponentialRampToValueAtTime(88, now + 0.032);
    tickGain.gain.setValueAtTime(0.085, now);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    tickOsc.connect(tickGain);
    tickGain.connect(this.sfxGain);
    tickOsc.start(now);
    tickOsc.stop(now + 0.04);

    // 2. Subtle metallic click ping
    const pingOsc = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    pingOsc.type = 'sine';
    pingOsc.frequency.setValueAtTime(920, now);
    pingOsc.frequency.exponentialRampToValueAtTime(540, now + 0.025);
    pingGain.gain.setValueAtTime(0.045, now);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    pingOsc.connect(pingGain);
    pingGain.connect(this.sfxGain);
    pingOsc.start(now);
    pingOsc.stop(now + 0.035);
  }

  /**
   * Soft rising crystalline resonance when the solar beam initiates.
   */
  playBeamActivate() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(293.66, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  /**
   * Crystalline "shiiing" reflection shimmer scaled with mirror chain depth.
   */
  playBeamReflection(bounceCount = 1) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBeamReflectSound < 0.14) return;
    this.lastBeamReflectSound = now;

    const baseFreq = [587.33, 659.25, 783.99, 880.0, 987.77][Math.min(4, Math.max(0, bounceCount - 1))];
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.015, now + 0.24);

    harm.type = 'sine';
    harm.frequency.setValueAtTime(baseFreq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    harm.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.3);
    harm.stop(now + 0.3);
  }

  /**
   * Warm deep optical "WHOOOM" when solar beam locks onto a receiver node.
   */
  playBeamReceiverLock() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98.0, now);
    osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.26);

    filter.type = 'lowpass';
    filter.frequency.value = 340;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /**
   * Underwater hydro-propulsion dash surge + low-frequency water displacement.
   */
  playDash() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Water displacement surge
    if (this.brownBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.brownBuffer;
      const wf = this.ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.setValueAtTime(340, now);
      wf.frequency.exponentialRampToValueAtTime(95, now + 0.28);
      wf.Q.value = 1.2;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.28, now);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      src.connect(wf);
      wf.connect(wg);
      wg.connect(this.sfxGain);
      src.start(now, Math.random() * 5, 0.32);
    }

    // 2. Mechanical hydro-jet acceleration
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.24);
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /**
   * Muffled underwater metallic thump on obstacle collision.
   */
  playCollision(impactSpeed = 140) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCollisionAt < 0.12) return;
    this.lastCollisionAt = now;

    const strength = Math.min(1.0, Math.max(0.35, impactSpeed / 320));
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    filter.type = 'lowpass';
    filter.frequency.value = 240;

    gain.gain.setValueAtTime(0.19 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Progressive receiver charging tone evolving smoothly from low hum to bright resonance.
   */
  playReceiverCharging(ratio) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChargeSound < 0.14) return;
    this.lastChargeSound = now;

    const r = Math.max(0, Math.min(1, ratio));
    const baseFreq = 196 + r * 360;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    // Richer upper harmonic emerges past 30%
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(baseFreq * (r > 0.6 ? 2.0 : 1.5), now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = r > 0.25 ? (r - 0.25) * 0.55 : 0.0;

    gain.gain.setValueAtTime(0.055 + r * 0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.13);
    harm.stop(now + 0.13);
  }

  /**
   * Receiver 100% online: Deep bass pulse + bright resonance + clean harmonic release.
   */
  playReceiverOnline() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Deep bass pulse
    const bass = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(82.4, now);
    bass.frequency.exponentialRampToValueAtTime(49.0, now + 0.42);
    bassGain.gain.setValueAtTime(0.24, now);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    bass.connect(bassGain);
    bassGain.connect(this.sfxGain);
    bass.start(now);
    bass.stop(now + 0.48);

    // 2. Bright crystalline resonance & release
    [392.0, 523.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.56);
    });
  }

  /**
   * Subtle controlled warning sonar pulse (low energy / locked level).
   */
  playWarningBeep(urgent = false) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 540 : 460, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 420 : 380, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.1 : 0.075, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Level entry environmental transition:
   * underwater rumble -> chamber activation -> small solar pulse.
   */
  playLevelStart(level = 1) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.resetLevelAudio();

    // 1. Deep chamber pressurize thud
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(75, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.45);
    subG.gain.setValueAtTime(0.18, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    sub.connect(subG);
    subG.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.5);

    // 2. Chamber relay + optical emitter ignition shimmer
    const ign = this.ctx.createOscillator();
    const ignG = this.ctx.createGain();
    ign.type = 'triangle';
    const t = now + 0.16;
    const base = level === 20 ? 392.0 : 293.66;
    ign.frequency.setValueAtTime(base, t);
    ign.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.25);
    ignG.gain.setValueAtTime(0.0001, t);
    ignG.gain.linearRampToValueAtTime(0.09, t + 0.03);
    ignG.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    ign.connect(ignG);
    ignG.connect(this.sfxGain);
    ign.start(t);
    ign.stop(t + 0.48);
  }

  /**
   * Level Completion / Level 20 Finale Climax.
   * Keeps ocean ambience running seamlessly underneath.
   */
  playLevelComplete(isFinale = false) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.duckMusicUntil = now + (isFinale ? 3.2 : 1.4);

    if (isFinale) {
      // Level 20 Climax: Deep bass -> machinery awakening -> warm solar resolution
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(65.41, now);
      sub.frequency.exponentialRampToValueAtTime(32.7, now + 1.4);
      subG.gain.setValueAtTime(0.28, now);
      subG.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
      sub.connect(subG);
      subG.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 1.55);

      const coreChord = [196.0, 261.63, 392.0, 523.25, 587.33, 659.25];
      coreChord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i < 2 ? 'triangle' : 'sine';
        const t = now + 0.14 + i * 0.16;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 2.15);
      });
      return;
    }

    // Standard level completion: deep pulse + restrained harmonic triad
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(78, now);
    sub.frequency.exponentialRampToValueAtTime(49, now + 0.5);
    subG.gain.setValueAtTime(0.2, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    sub.connect(subG);
    subG.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.58);

    [261.63, 392.0, 523.25].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  /**
   * Energy failure: electrical hum pitch-down to dark silence.
   */
  playEnergyFailure() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.duckMusicUntil = now + 1.5;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.85);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + 0.85);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  /**
   * Depth Crush failure: massive underwater pressure surge -> metallic groan -> deep impact.
   */
  playCrushFailure() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.duckMusicUntil = now + 1.8;

    // 1. Pressure surge noise
    if (this.brownBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.brownBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(65, now + 1.05);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now, Math.random() * 4, 1.2);
    }

    // 2. Massive sub-bass pressure compression
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(45, now + 1.0);
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 1.0);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.12);
  }

  playGenericFailure() {
    this.playEnergyFailure();
  }
}
