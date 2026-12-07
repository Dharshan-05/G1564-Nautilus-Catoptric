import { PALETTE, GameState } from '../state.js';
import { FONTS, chamferPath, drawChamferPanel, drawSegmentedBar } from './theme.js';

/**
 * Cinematic Abyssal Sci-Fi Gameplay HUD:
 * - Top-Left: LEVEL 04 / 20
 * - Top-Center: OBJECTIVE + Receiver link telemetry
 * - Top-Right: ENERGY 100% (gold segmented bar) + Restart & Pause controls
 * - Left Side: Vertical DEPTH instrumentation (SAFE / WARNING / CRITICAL / CRUSH)
 * - Right Side: Compact auto-fading Controls Cards
 */
export function drawHUD(ctx, state) {
  const L = state.layout;
  const compact = L.vw < 900 || L.isPortrait;

  ctx.save();

  // 1. TOP-LEFT: LEVEL 04 / 20
  const lvlW = compact ? 114 : 146;
  const lvlH = 52;
  drawChamferPanel(ctx, 12, 10, lvlW, lvlH, {
    cut: [6, 12, 6, 10],
    border: 'rgba(245, 196, 81, 0.55)',
    innerGlow: 'rgba(245, 196, 81, 0.08)',
    brackets: true,
    accentCorner: PALETTE.solarGold,
  });

  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `700 9.5px ${FONTS.mono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LEVEL', 24, 23);

  ctx.fillStyle = PALETTE.solarGold;
  ctx.font = `800 ${compact ? 18 : 21}px ${FONTS.display}`;
  ctx.fillText(`${String(state.level).padStart(2, '0')}`, 24, 43);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `600 12px ${FONTS.mono}`;
  ctx.fillText('/ 20', compact ? 50 : 54, 44);

  // 2. TOP-RIGHT: ENERGY + RESTART / PAUSE
  const btnSize = compact ? 36 : 42;
  const energyW = compact ? 148 : 218;
  const rightEdge = L.vw - 12;
  const pauseX = rightEdge - btnSize;
  const restartX = pauseX - btnSize - 8;
  const energyX = restartX - energyW - 10;

  const eColor = state.energy <= 22 ? PALETTE.dangerRed : state.energy <= 45 ? PALETTE.warnAmber : PALETTE.solarGold;
  drawChamferPanel(ctx, energyX, 10, energyW, 52, {
    cut: [10, 6, 10, 6],
    border: state.energyLowWarning ? PALETTE.dangerRed : 'rgba(130, 165, 200, 0.36)',
    innerGlow: state.energyLowWarning ? 'rgba(229, 72, 77, 0.14)' : 'rgba(245, 196, 81, 0.06)',
  });

  ctx.fillStyle = state.energyLowWarning ? PALETTE.dangerRed : PALETTE.textSecondary;
  ctx.font = `700 9.5px ${FONTS.mono}`;
  ctx.textAlign = 'left';
  ctx.fillText('ENERGY', energyX + 12, 23);

  ctx.textAlign = 'right';
  ctx.fillStyle = state.energyLowWarning ? PALETTE.dangerRed : PALETTE.solarWarm;
  ctx.font = `800 14px ${FONTS.mono}`;
  ctx.fillText(`${Math.round(state.energy)}%`, energyX + energyW - 12, 23);

  drawSegmentedBar(ctx, energyX + 12, 34, energyW - 24, 11, state.energy / state.maxEnergy, eColor, compact ? 8 : 12);

  _drawHudIconBtn(ctx, state, { id: 'hud_restart', x: restartX, y: 15, w: btnSize, h: btnSize, action: 'RESTART', kind: 'RESTART' });
  _drawHudIconBtn(ctx, state, { id: 'hud_pause', x: pauseX, y: 15, w: btnSize, h: btnSize, action: 'PAUSE', kind: 'PAUSE' });

  // 3. TOP-CENTER: OBJECTIVE PANEL
  const objY = L.isPortrait ? 68 : 10;
  const objX = L.isPortrait ? 12 : lvlW + 22;
  const objW = L.isPortrait ? L.vw - 24 : Math.max(220, energyX - objX - 12);
  const objH = L.isPortrait ? 38 : 52;

  if (objW > 160) {
    drawChamferPanel(ctx, objX, objY, objW, objH, {
      cut: [8, 8, 8, 8],
      border: 'rgba(130, 165, 200, 0.30)',
      innerGlow: 'rgba(79, 209, 197, 0.05)',
    });

    const primaries = state.receivers.filter((r) => !r.isDecoy);
    const totalPct = primaries.length
      ? Math.round(primaries.reduce((acc, r) => acc + r.charge, 0) / primaries.length)
      : 0;
    const allOnline = primaries.length > 0 && primaries.every((r) => r.charge >= 100);

    if (!L.isPortrait) {
      ctx.fillStyle = PALETTE.cyanSubtle;
      ctx.font = `700 9.5px ${FONTS.mono}`;
      ctx.textAlign = 'left';
      ctx.fillText(`OBJECTIVE  •  ${state.levelMeta ? state.levelMeta.name : ''}`, objX + 14, objY + 15);

      ctx.textAlign = 'right';
      ctx.fillStyle = allOnline ? PALETTE.safeGreen : PALETTE.solarGold;
      ctx.fillText(allOnline ? 'SIGNAL ONLINE' : `LINK ${totalPct}%`, objX + objW - 14, objY + 15);

      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.font = `600 12.5px ${FONTS.body}`;
      ctx.fillText(state.objectiveText, objX + 14, objY + 36, objW - 124);

      drawSegmentedBar(
        ctx,
        objX + objW - 102,
        objY + 29,
        88,
        10,
        totalPct / 100,
        allOnline ? PALETTE.safeGreen : PALETTE.solarGold,
        8
      );
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.font = `600 11px ${FONTS.body}`;
      ctx.fillText(state.objectiveText, objX + 12, objY + 19, objW - 76);

      ctx.textAlign = 'right';
      ctx.fillStyle = allOnline ? PALETTE.safeGreen : PALETTE.solarGold;
      ctx.font = `700 11px ${FONTS.mono}`;
      ctx.fillText(`${totalPct}%`, objX + objW - 12, objY + 19);
    }
  }

  // 4. LEFT SIDE: DEPTH INSTRUMENTATION GAUGE
  if (!L.isPortrait) {
    _drawLeftDepthGauge(ctx, state);
  } else {
    _drawPortraitDepthBar(ctx, state);
  }

  // 5. RIGHT SIDE: AUTO-FADING CONTROLS PANEL (Desktop / non-touch)
  if (!L.isPortrait && !L.showTouchControls && state.settings.showControlHints !== false && state.mode === GameState.PLAYING) {
    _drawRightControlsPanel(ctx, state);
  }

  // 6. Transient contextual alert toast (e.g. Decoy hit)
  if (state.ui.toastTimer > 0 && state.ui.toastText) {
    const tw = Math.min(360, L.vw - 32);
    const tx = L.vw * 0.5 - tw * 0.5;
    const ty = objY + objH + 10;
    drawChamferPanel(ctx, tx, ty, tw, 32, {
      cut: 7,
      bg: 'rgba(26, 6, 10, 0.92)',
      bgBottom: 'rgba(14, 3, 6, 0.96)',
      border: PALETTE.dangerRed,
    });
    ctx.fillStyle = '#FFD4D6';
    ctx.font = `700 11.5px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText(`▲ ${state.ui.toastText}`, L.vw * 0.5, ty + 16);
  }

  ctx.restore();
}

function _drawLeftDepthGauge(ctx, state) {
  const L = state.layout;
  const d = state.depth;
  const dz = d.zone;

  const gaugeW = L.vw >= 1180 ? 96 : 82;
  const gaugeH = Math.min(360, Math.max(220, L.vh - 150));
  const gx = 12;
  const gy = Math.max(76, L.worldY + (720 * L.worldScale - gaugeH) * 0.5);

  const zColor =
    dz === 'CRUSH' || dz === 'CRITICAL'
      ? PALETTE.dangerRed
      : dz === 'WARNING'
      ? PALETTE.warnAmber
      : PALETTE.cyanSubtle;

  drawChamferPanel(ctx, gx, gy, gaugeW, gaugeH, {
    cut: [10, 8, 10, 8],
    border: dz === 'SAFE' ? 'rgba(79, 209, 197, 0.35)' : zColor,
    innerGlow: dz === 'SAFE' ? 'rgba(79, 209, 197, 0.06)' : 'rgba(229, 72, 77, 0.14)',
    brackets: true,
    accentCorner: zColor,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = gx + gaugeW * 0.5;

  // Header & digital meter readout
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = `700 9.5px ${FONTS.mono}`;
  ctx.fillText('DEPTH', cx, gy + 16);

  ctx.fillStyle = zColor;
  ctx.font = `800 18px ${FONTS.display}`;
  ctx.fillText(`${Math.round(d.current)}m`, cx, gy + 36);

  // Vertical scale track
  const trackX = gx + 14;
  const trackY = gy + 58;
  const trackW = 14;
  const trackH = gaugeH - 122;

  const minD = d.baseDepth;
  const maxD = d.baseDepth + d.depthSpan;
  const ratioOf = (m) => Math.max(0, Math.min(1, (m - minD) / Math.max(1, maxD - minD)));

  const warnFrac = ratioOf(d.warnMax);
  const critFrac = ratioOf(d.critMax);
  const crushFrac = ratioOf(d.crushDepth);

  // Zone segments on vertical track
  ctx.fillStyle = 'rgba(4, 10, 18, 0.9)';
  ctx.fillRect(trackX, trackY, trackW, trackH);

  // SAFE segment
  ctx.fillStyle = 'rgba(79, 209, 197, 0.45)';
  ctx.fillRect(trackX + 2, trackY, trackW - 4, trackH * warnFrac);

  // WARNING segment
  if (critFrac > warnFrac) {
    ctx.fillStyle = 'rgba(245, 196, 81, 0.72)';
    ctx.fillRect(trackX + 2, trackY + trackH * warnFrac, trackW - 4, trackH * (critFrac - warnFrac));
  }

  // CRITICAL segment
  if (crushFrac > critFrac) {
    ctx.fillStyle = 'rgba(245, 110, 30, 0.78)';
    ctx.fillRect(trackX + 2, trackY + trackH * critFrac, trackW - 4, trackH * (crushFrac - critFrac));
  }

  // CRUSH segment
  if (crushFrac < 1) {
    ctx.fillStyle = 'rgba(229, 72, 77, 0.88)';
    ctx.fillRect(trackX + 2, trackY + trackH * crushFrac, trackW - 4, trackH * (1 - crushFrac));
  }

  ctx.strokeStyle = 'rgba(130, 165, 200, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(trackX, trackY, trackW, trackH);

  // Current depth pointer needle
  const curFrac = ratioOf(d.current);
  const needleY = trackY + curFrac * trackH;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(trackX + trackW + 2, needleY);
  ctx.lineTo(trackX + trackW + 9, needleY - 4);
  ctx.lineTo(trackX + trackW + 9, needleY + 4);
  ctx.closePath();
  ctx.fill();

  // Zone labels along right side of vertical scale
  const zones = [
    { name: 'SAFE', active: dz === 'SAFE', col: PALETTE.safeGreen, y: trackY + trackH * 0.18 },
    { name: 'WARN', active: dz === 'WARNING', col: PALETTE.solarGold, y: trackY + trackH * 0.48 },
    { name: 'CRIT', active: dz === 'CRITICAL', col: '#F97316', y: trackY + trackH * 0.72 },
    { name: '☠ CRUSH', active: dz === 'CRUSH', col: PALETTE.dangerRed, y: trackY + trackH * 0.92 },
  ];
  ctx.textAlign = 'left';
  for (const z of zones) {
    ctx.fillStyle = z.active ? z.col : 'rgba(120, 145, 175, 0.42)';
    ctx.font = `${z.active ? '800' : '600'} ${z.active ? 10 : 8.5}px ${FONTS.mono}`;
    ctx.fillText(z.name, trackX + trackW + 11, z.y);
  }

  // Active zone pill & Hull Integrity footer
  ctx.textAlign = 'center';
  ctx.fillStyle = zColor;
  ctx.font = `800 10.5px ${FONTS.mono}`;
  ctx.fillText(dz === 'CRUSH' ? '☠ CRUSH' : dz, cx, gy + gaugeH - 40);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = `600 8.5px ${FONTS.mono}`;
  ctx.fillText(`HULL ${Math.round(d.hullIntegrity)}%`, cx, gy + gaugeH - 25);

  drawSegmentedBar(ctx, gx + 10, gy + gaugeH - 16, gaugeW - 20, 7, d.hullIntegrity / 100, zColor, 6);
}

function _drawPortraitDepthBar(ctx, state) {
  const L = state.layout;
  const d = state.depth;
  const dz = d.zone;
  const zColor =
    dz === 'CRUSH' || dz === 'CRITICAL'
      ? PALETTE.dangerRed
      : dz === 'WARNING'
      ? PALETTE.warnAmber
      : PALETTE.cyanSubtle;

  const bw = Math.min(260, L.vw - 24);
  const bh = 38;
  const bx = 12;
  const by = L.showTouchControls
    ? Math.max(L.worldY + 720 * L.worldScale + 6, L.vh - 162)
    : L.vh - bh - 12;

  drawChamferPanel(ctx, bx, by, bw, bh, {
    cut: 7,
    border: dz === 'SAFE' ? 'rgba(79, 209, 197, 0.35)' : zColor,
  });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = `700 9.5px ${FONTS.mono}`;
  ctx.fillText('DEPTH', bx + 10, by + 13);

  ctx.fillStyle = zColor;
  ctx.font = `800 11px ${FONTS.mono}`;
  ctx.fillText(`${dz === 'CRUSH' ? '☠ ' : ''}${dz} • ${Math.round(d.current)}m`, bx + 54, by + 13);

  drawSegmentedBar(ctx, bx + 10, by + 23, bw - 20, 8, d.hullIntegrity / 100, zColor, 10);
}

function _drawRightControlsPanel(ctx, state) {
  const L = state.layout;
  const fade = state.ui.hintsTimer <= 2.5 ? 1 : Math.max(0, 1 - (state.ui.hintsTimer - 2.5) / 2.0);
  if (fade <= 0.02) return;

  const cards = [
    ['MOUSE / Q E', 'Rotate Mirror'],
    ['WASD / ARROWS', 'Move Craft'],
    ['SPACE', 'Dash'],
    ['ESC', 'Pause'],
  ];

  const rightGutter = L.vw - (L.worldX + 1200 * L.worldScale);

  ctx.save();
  ctx.globalAlpha = fade;

  if (rightGutter >= 166) {
    // Wide desktop: vertical cards cleanly in right gutter outside chamber
    const cardW = 148;
    const cardH = 38;
    const gap = 6;
    const rx = L.vw - cardW - 12;
    const startY = Math.max(82, L.worldY + 12);
    cards.forEach(([key, action], i) => {
      const cy = startY + i * (cardH + gap);
      drawChamferPanel(ctx, rx, cy, cardW, cardH, {
        cut: [6, 8, 6, 6],
        bg: 'rgba(5, 12, 22, 0.82)',
        bgBottom: 'rgba(3, 7, 13, 0.88)',
        border: 'rgba(130, 165, 200, 0.26)',
      });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.solarGold;
      ctx.font = `700 9.5px ${FONTS.mono}`;
      ctx.fillText(key, rx + 10, cy + 13);

      ctx.fillStyle = PALETTE.textSecondary;
      ctx.font = `600 10.5px ${FONTS.body}`;
      ctx.fillText(action, rx + 10, cy + 27);
    });
  } else {
    // Compact desktop (1280x720 / 1366x768): sleek horizontal telemetry bar below chamber (zero overlap!)
    const totalW = Math.min(680, 1200 * L.worldScale);
    const cardW = (totalW - 24) / 4;
    const cardH = 26;
    const startX = L.worldX + (1200 * L.worldScale - totalW) * 0.5;
    const cy = Math.min(L.vh - cardH - 8, L.worldY + 720 * L.worldScale + 8);
    cards.forEach(([key, action], i) => {
      const cx = startX + i * (cardW + 8);
      drawChamferPanel(ctx, cx, cy, cardW, cardH, {
        cut: 5,
        bg: 'rgba(5, 12, 22, 0.82)',
        bgBottom: 'rgba(3, 7, 13, 0.88)',
        border: 'rgba(130, 165, 200, 0.24)',
      });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.solarGold;
      ctx.font = `700 9px ${FONTS.mono}`;
      ctx.fillText(key, cx + 8, cy + 13);

      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.textSecondary;
      ctx.font = `600 9.5px ${FONTS.body}`;
      ctx.fillText(action, cx + cardW - 8, cy + 13);
    });
  }

  ctx.restore();
}

function _drawHudIconBtn(ctx, state, btn) {
  const hovered = state.ui.hoveredId === btn.id;
  const pressed = state.ui.activeId === btn.id && state.ui.activeTimer > 0;
  const by = btn.y + (pressed ? 1.5 : 0);

  ctx.save();
  chamferPath(ctx, btn.x, by, btn.w, btn.h, 7);
  ctx.fillStyle = hovered ? 'rgba(26, 40, 58, 0.94)' : 'rgba(8, 16, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = hovered ? PALETTE.solarGold : 'rgba(130, 165, 200, 0.35)';
  ctx.lineWidth = hovered ? 1.8 : 1.2;
  ctx.stroke();

  const cx = btn.x + btn.w * 0.5;
  const cy = by + btn.h * 0.5;
  ctx.fillStyle = hovered ? PALETTE.solarWarm : PALETTE.textPrimary;
  ctx.strokeStyle = hovered ? PALETTE.solarWarm : PALETTE.textPrimary;
  if (btn.kind === 'PAUSE') {
    ctx.fillRect(cx - 5, cy - 6, 3.5, 12);
    ctx.fillRect(cx + 1.5, cy - 6, 3.5, 12);
  } else {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, -0.4, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 8);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 2, cy - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (state.mode === GameState.PLAYING) {
    state.ui.buttons.push({ ...btn, enabled: true });
  }
}
