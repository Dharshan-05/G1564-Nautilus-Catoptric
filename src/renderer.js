import { WORLD_W, WORLD_H, PALETTE, GameState } from './state.js';
import { AbyssalEnvironment } from './environment.js';
import { drawHazards } from './entities/hazard.js';
import { drawReceivers } from './entities/receiver.js';
import { drawMirrors } from './entities/mirror.js';
import { drawPlayer } from './entities/player.js';
import { drawHUD } from './ui/hud.js';
import { drawScreens } from './ui/screens.js';
import { drawMobileControls } from './ui/mobileControls.js';
import { FONTS, chamferPath } from './ui/theme.js';

/**
 * Resolution-Independent Abyssal Ocean & Optical Beam Renderer.
 * Ensures HUD & Left Depth Gauge never obscure the 1200x720 puzzle chamber.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.env = new AbyssalEnvironment();
    this.dpr = 1;
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.resize();
  }

  resize(state = null) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;

    this.canvas.width = Math.floor(this.vw * this.dpr);
    this.canvas.height = Math.floor(this.vh * this.dpr);
    this.canvas.style.width = `${this.vw}px`;
    this.canvas.style.height = `${this.vh}px`;

    if (state) this.computeLayout(state);
  }

  computeLayout(state) {
    const vw = this.vw;
    const vh = this.vh;
    const isPortrait = vw / Math.max(1, vh) < 1.15;
    const touchSetting = state.settings.touchControls;
    const isTouchEnv = state.touch.isTouchDevice || vw <= 920 || isPortrait;
    const showTouch = touchSetting === 'ON' ? true : touchSetting === 'OFF' ? false : isTouchEnv;

    const leftHudReserve = isPortrait ? 0 : vw >= 1180 ? 116 : 98;
    const rightReserve = isPortrait ? 12 : 16;
    const topReserve = isPortrait ? 112 : 70;
    const bottomReserve = showTouch ? (isPortrait ? 186 : 134) : isPortrait ? 64 : vw >= 1420 ? 18 : 44;

    const availW = Math.max(200, vw - leftHudReserve - rightReserve);
    const availH = Math.max(180, vh - topReserve - bottomReserve);

    const worldScale = Math.min(availW / WORLD_W, availH / WORLD_H);
    const worldX = leftHudReserve + (availW - WORLD_W * worldScale) * 0.5;
    const worldY = topReserve + (availH - WORLD_H * worldScale) * 0.5;

    state.layout = {
      vw,
      vh,
      isPortrait,
      worldScale,
      worldX,
      worldY,
      leftHudReserve,
      showTouchControls: showTouch,
    };
  }

  clientToScreen(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  screenToWorld(sx, sy, state) {
    const L = state.layout;
    return {
      x: (sx - L.worldX) / L.worldScale,
      y: (sy - L.worldY) / L.worldScale,
    };
  }

  render(state, particles) {
    this.computeLayout(state);

    const ctx = this.ctx;
    const L = state.layout;
    state.ui.buttons.length = 0;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Full-screen deep abyssal backdrop
    this.env.drawViewportOcean(ctx, state);

    const showWorldEntities =
      state.mode === GameState.PLAYING ||
      state.mode === GameState.PAUSED ||
      state.mode === GameState.LEVEL_COMPLETE ||
      state.mode === GameState.GAME_OVER;

    if (showWorldEntities) {
      // 2. Contained 1200x720 underwater puzzle chamber
      ctx.save();
      ctx.translate(L.worldX + state.ui.shakeX, L.worldY + state.ui.shakeY);
      ctx.scale(L.worldScale, L.worldScale);

      ctx.beginPath();
      ctx.rect(0, 0, WORLD_W, WORLD_H);
      ctx.clip();

      this.env.drawChamberEnvironment(ctx, state);
      particles.render(ctx, state);
      this._drawDepthZones(ctx, state);
      this._drawSunAperture(ctx, state);
      drawHazards(ctx, state);
      drawReceivers(ctx, state);
      drawMirrors(ctx, state);
      this._drawSolarBeams(ctx, state);
      drawPlayer(ctx, state);

      // Chamber metallic frame border + technical corner brackets
      ctx.strokeStyle = 'rgba(130, 165, 198, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, WORLD_W - 2, WORLD_H - 2);

      ctx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
      ctx.lineWidth = 2.2;
      const bArm = 26;
      ctx.beginPath();
      // TL
      ctx.moveTo(2, bArm);
      ctx.lineTo(2, 2);
      ctx.lineTo(bArm, 2);
      // TR
      ctx.moveTo(WORLD_W - bArm, 2);
      ctx.lineTo(WORLD_W - 2, 2);
      ctx.lineTo(WORLD_W - 2, bArm);
      // BR
      ctx.moveTo(WORLD_W - 2, WORLD_H - bArm);
      ctx.lineTo(WORLD_W - 2, WORLD_H - 2);
      ctx.lineTo(WORLD_W - bArm, WORLD_H - 2);
      // BL
      ctx.moveTo(bArm, WORLD_H - 2);
      ctx.lineTo(2, WORLD_H - 2);
      ctx.lineTo(2, WORLD_H - bArm);
      ctx.stroke();

      ctx.restore();

      // 3. Screen-space HUD & Mobile Touch Deck
      drawHUD(ctx, state);
      if (L.showTouchControls && state.mode === GameState.PLAYING) {
        drawMobileControls(ctx, state);
      }
    } else {
      // Ambient drifting particles on Menu / Archive / Settings screens
      ctx.save();
      const sScale = Math.max(L.vw / WORLD_W, L.vh / WORLD_H);
      ctx.scale(sScale, sScale);
      particles.render(ctx, state);
      ctx.restore();
    }

    this._drawScreenEffects(ctx, state);
    drawScreens(ctx, state, this.env);
  }

  _drawDepthZones(ctx, state) {
    const d = state.depth;
    if (d.crushDepth > 8000) return;

    const depthToY = (meters) => ((meters - d.baseDepth) / d.depthSpan) * WORLD_H;
    const warnY = Math.max(0, Math.min(WORLD_H, depthToY(d.warnMax)));
    const critY = Math.max(0, Math.min(WORLD_H, depthToY(d.critMax)));

    if (warnY < WORLD_H) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.045)';
      ctx.fillRect(0, warnY, WORLD_W, Math.max(0, critY - warnY));

      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, warnY);
      ctx.lineTo(WORLD_W, warnY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(245, 196, 81, 0.65)';
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.fillText(`WARNING ${d.warnMax}m`, 14, warnY - 6);
      ctx.restore();
    }

    if (critY < WORLD_H) {
      ctx.save();
      ctx.fillStyle = 'rgba(229, 72, 77, 0.11)';
      ctx.fillRect(0, critY, WORLD_W, WORLD_H - critY);

      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(229, 72, 77, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, critY);
      ctx.lineTo(WORLD_W, critY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(229, 72, 77, 0.85)';
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.fillText(`☠ CRITICAL / CRUSH ${d.critMax}m+`, 14, critY - 6);
      ctx.restore();
    }
  }

  _drawSunAperture(ctx, state) {
    const sx = state.sun.x;
    ctx.save();
    const glow = ctx.createRadialGradient(sx, 10, 4, sx, 10, 62);
    glow.addColorStop(0, '#FFFFFF');
    glow.addColorStop(0.28, 'rgba(255, 242, 198, 0.88)');
    glow.addColorStop(0.55, 'rgba(245, 196, 81, 0.42)');
    glow.addColorStop(1, 'rgba(245, 196, 81, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, 10, 62, 0, Math.PI * 2);
    ctx.fill();

    // Chamfered metallic skylight emitter housing
    chamferPath(ctx, sx - 32, 0, 64, 16, [0, 0, 6, 6]);
    ctx.fillStyle = '#141F2D';
    ctx.fill();
    ctx.strokeStyle = PALETTE.solarGold;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Emitter slit
    ctx.fillStyle = '#FFF8DF';
    ctx.fillRect(sx - 12, 11, 24, 4);
    ctx.restore();
  }

  _drawSolarBeams(ctx, state) {
    const anyReceiving = Boolean(state.receivers && state.receivers.some((r) => !r.isDecoy && r.isReceiving));
    const alignBoost = anyReceiving ? 1.18 : 1.0;

    ctx.save();
    ctx.lineCap = 'round';

    for (const seg of state.beamSegments) {
      const alpha = Math.max(0.28, Math.min(1.15, seg.intensity * alignBoost));

      // Wide atmospheric golden bloom
      ctx.strokeStyle = `rgba(245, 196, 81, ${0.14 * alpha})`;
      ctx.lineWidth = 24 * alpha;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Rich solar-gold beam body
      ctx.strokeStyle = `rgba(245, 196, 81, ${0.72 * Math.min(1, alpha)})`;
      ctx.lineWidth = 6.5 * Math.min(1.15, alpha);
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Bright warm-white core ray
      ctx.strokeStyle = `rgba(255, 248, 224, ${0.98 * Math.min(1, alpha)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Traveling energy pulses along beam
      const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
      if (len > 24) {
        const count = Math.max(1, Math.floor(len / 85));
        for (let i = 0; i < count; i++) {
          const t = (state.gameTime * 1.45 + i / count) % 1;
          const px = seg.x1 + (seg.x2 - seg.x1) * t;
          const py = seg.y1 + (seg.y2 - seg.y1) * t;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.82 * Math.min(1, alpha);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    // Glowing reflection & receiver energy transfer points
    for (const c of state.beamContacts) {
      const col =
        c.kind === 'DECOY'
          ? 'rgba(229, 72, 77, 0.90)'
          : c.kind === 'SPLITTER'
          ? 'rgba(79, 209, 197, 0.90)'
          : 'rgba(255, 242, 198, 0.95)';
      const r = c.kind === 'RECEIVER' ? 22 : 14;
      const g = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, r);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.4, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawScreenEffects(ctx, state) {
    const L = state.layout;
    if (
      state.mode === GameState.PLAYING &&
      (state.depth.zone === 'CRITICAL' || state.depth.zone === 'CRUSH')
    ) {
      const pulse = 0.14 + 0.12 * Math.sin(state.gameTime * 9);
      const vig = ctx.createRadialGradient(
        L.vw * 0.5,
        L.vh * 0.5,
        Math.min(L.vw, L.vh) * 0.25,
        L.vw * 0.5,
        L.vh * 0.5,
        Math.max(L.vw, L.vh) * 0.75
      );
      vig.addColorStop(0, 'rgba(229, 72, 77, 0)');
      vig.addColorStop(1, `rgba(229, 72, 77, ${pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, L.vw, L.vh);
    }

    if (state.ui.flashGold > 0) {
      ctx.fillStyle = `rgba(245, 196, 81, ${state.ui.flashGold * 0.16})`;
      ctx.fillRect(0, 0, L.vw, L.vh);
    }
    if (state.ui.flashRed > 0) {
      ctx.fillStyle = `rgba(229, 72, 77, ${state.ui.flashRed * 0.22})`;
      ctx.fillRect(0, 0, L.vw, L.vh);
    }
  }
}
