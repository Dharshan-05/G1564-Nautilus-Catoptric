import { GameState, PALETTE } from '../state.js';
import { LEVEL_DEFS } from '../levels.js';
import {
  FONTS,
  chamferPath,
  drawChamferPanel,
  drawSciFiButton,
  drawSegmentedBar,
  formatTimeMMSS,
} from './theme.js';

/**
 * Unified Screen-Space Sci-Fi Interfaces for G1564 — NAUTILUS CATOPTRIC.
 * Renders: MENU, LEVEL_SELECT, HOW_TO_PLAY, SETTINGS, PAUSED, LEVEL_COMPLETE / FINAL_CLEAR, GAME_OVER.
 */
export function drawScreens(ctx, state, env = null) {
  switch (state.mode) {
    case GameState.MENU:
      if (env) env.drawMenuHeroScene(ctx, state);
      _drawMainMenu(ctx, state);
      break;
    case GameState.LEVEL_SELECT:
      _drawLevelSelect(ctx, state);
      break;
    case GameState.HOW_TO_PLAY:
      _drawHowToPlay(ctx, state);
      break;
    case GameState.SETTINGS:
      _drawSettings(ctx, state);
      break;
    case GameState.PAUSED:
      _drawPaused(ctx, state);
      break;
    case GameState.LEVEL_COMPLETE:
      _drawWinScreen(ctx, state);
      break;
    case GameState.GAME_OVER:
      _drawLoseScreen(ctx, state);
      break;
    default:
      break;
  }
}

/* ============================================================================
 * 1. MAIN MENU
 * ========================================================================== */
function _drawMainMenu(ctx, state) {
  const { vw, vh, isPortrait } = state.layout;
  const cx = vw * 0.5;
  const s = state.settings;
  const isFs = Boolean(typeof document !== 'undefined' && document.fullscreenElement);

  ctx.save();

  // TOP-RIGHT: Compact futuristic audio & fullscreen controls
  const topBtnH = 34;
  const topBtnY = 14;
  const fsW = isPortrait ? 44 : 106;
  const musW = isPortrait ? 78 : 96;
  const sfxW = isPortrait ? 78 : 92;
  const gap = 8;

  const fsX = vw - 14 - fsW;
  const musX = fsX - gap - musW;
  const sfxX = musX - gap - sfxW;

  drawSciFiButton(ctx, state, {
    id: 'menu_sfx_top',
    label: `SFX: ${s.soundEnabled ? 'ON' : 'OFF'}`,
    x: sfxX,
    y: topBtnY,
    w: sfxW,
    h: topBtnH,
    fontSize: 11,
    cut: 6,
    accent: s.soundEnabled ? PALETTE.solarGold : PALETTE.textMuted,
    accentBar: false,
    action: 'TOGGLE_SOUND',
  });
  drawSciFiButton(ctx, state, {
    id: 'menu_mus_top',
    label: `MUSIC: ${s.musicEnabled ? 'ON' : 'OFF'}`,
    x: musX,
    y: topBtnY,
    w: musW,
    h: topBtnH,
    fontSize: 11,
    cut: 6,
    accent: s.musicEnabled ? PALETTE.solarGold : PALETTE.textMuted,
    accentBar: false,
    action: 'TOGGLE_MUSIC',
  });
  drawSciFiButton(ctx, state, {
    id: 'menu_fs_top',
    label: isPortrait ? (isFs ? '⛶' : '⛶') : isFs ? 'EXIT FULL' : 'FULLSCREEN',
    x: fsX,
    y: topBtnY,
    w: fsW,
    h: topBtnH,
    fontSize: 10.5,
    cut: 6,
    accent: PALETTE.cyanSubtle,
    accentBar: false,
    action: 'TOGGLE_FULLSCREEN',
  });

  // TOP / CENTER: Title Hierarchy
  const topY = isPortrait ? Math.max(66, vh * 0.11) : Math.max(58, vh * 0.11);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle top divider line above hero title
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.40)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 72, topY + 6);
  ctx.lineTo(cx + 72, topY + 6);
  ctx.stroke();

  // NAUTILUS / CATOPTRIC stacked hero title
  const titleSize = isPortrait ? Math.min(40, vw * 0.10) : Math.min(62, vw * 0.048);
  ctx.save();
  ctx.shadowColor = 'rgba(245, 196, 81, 0.22)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `800 ${titleSize}px ${FONTS.display}`;
  ctx.fillText('NAUTILUS', cx, topY + titleSize * 0.85);

  ctx.fillStyle = PALETTE.solarWarm;
  ctx.font = `800 ${titleSize * 0.96}px ${FONTS.display}`;
  ctx.fillText('CATOPTRIC', cx, topY + titleSize * 1.78);
  ctx.restore();

  // Subtitle
  const subY = topY + titleSize * 2.48;
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `600 ${isPortrait ? 11.5 : 13.5}px ${FONTS.mono}`;
  ctx.fillText('"REDIRECT THE LIGHT. SURVIVE THE ABYSS."', cx, subY);

  // CENTER NAVIGATION STACK
  const btnW = Math.min(310, vw - 52);
  const playH = isPortrait ? 52 : 58;
  const btnH = isPortrait ? 44 : 46;
  const btnGap = isPortrait ? 10 : 11;
  const stackStartY = Math.max(subY + 30, vh * (isPortrait ? 0.44 : 0.45));
  const bx = cx - btnW * 0.5;

  // Dominant Primary: PLAY
  drawSciFiButton(ctx, state, {
    id: 'menu_play',
    label: 'PLAY',
    iconKind: 'PLAY',
    subLabel: `LVL ${String(state.progress.currentLevel).padStart(2, '0')}`,
    x: bx,
    y: stackStartY,
    w: btnW,
    h: playH,
    fontSize: 19,
    primary: true,
    accent: PALETTE.solarGold,
    action: 'PLAY_CURRENT',
  });

  const secondary = [
    { id: 'menu_levels', label: 'LEVELS', iconKind: 'GRID', subLabel: `${state.progress.highestUnlocked}/20`, action: 'OPEN_LEVEL_SELECT', accent: PALETTE.solarGold },
    { id: 'menu_howto', label: 'HOW TO PLAY', iconKind: 'BOOK', action: 'OPEN_HOW_TO_PLAY', accent: PALETTE.cyanSubtle },
    { id: 'menu_settings', label: 'SETTINGS', iconKind: 'GEAR', action: 'OPEN_SETTINGS', accent: PALETTE.metalLight },
  ];

  secondary.forEach((b, i) => {
    drawSciFiButton(ctx, state, {
      ...b,
      x: bx,
      y: stackStartY + playH + btnGap + i * (btnH + btnGap),
      w: btnW,
      h: btnH,
      fontSize: 15,
    });
  });

  // BOTTOM-LEFT: DEEP OCEAN OPERATIONS thematic telemetry panel
  if (!isPortrait && vw >= 760) {
    const opsW = 248;
    const opsH = 68;
    const opsX = 16;
    const opsY = vh - opsH - 14;
    drawChamferPanel(ctx, opsX, opsY, opsW, opsH, {
      cut: [8, 12, 6, 6],
      bg: 'rgba(5, 12, 22, 0.80)',
      border: 'rgba(79, 209, 197, 0.34)',
      brackets: true,
      accentCorner: PALETTE.cyanSubtle,
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.cyanSubtle;
    ctx.font = `700 10.5px ${FONTS.mono}`;
    ctx.fillText('DEEP OCEAN OPERATIONS', opsX + 14, opsY + 18);

    ctx.fillStyle = PALETTE.textSecondary;
    ctx.font = `600 10px ${FONTS.mono}`;
    ctx.fillText('CATOPTRIC ARRAY // ABYSSAL SECTOR', opsX + 14, opsY + 36);
    ctx.fillStyle = PALETTE.solarGold;
    ctx.fillText(`ACTIVE DEPTH: ${1400 + (state.progress.currentLevel - 1) * 75}M`, opsX + 14, opsY + 52);
  }

  // BOTTOM CENTER: UNLOCKED & COMPLETED telemetry
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = `700 11.5px ${FONTS.mono}`;
  ctx.fillText(
    `UNLOCKED ${String(state.progress.highestUnlocked).padStart(2, '0')} / 20   •   COMPLETED ${String(state.progress.completedLevels.length).padStart(2, '0')} / 20`,
    cx,
    vh - 22
  );

  ctx.restore();
}

/* ============================================================================
 * 2. LEVEL SELECT — MISSION ARCHIVE MAP
 * ========================================================================== */
function _drawLevelSelect(ctx, state) {
  const { vw, vh, isPortrait } = state.layout;
  ctx.save();

  ctx.fillStyle = 'rgba(2, 6, 12, 0.72)';
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(1040, vw - 24);
  const ph = Math.min(660, vh - 24);
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: [16, 16, 16, 16],
    bg: 'rgba(5, 12, 22, 0.92)',
    bgBottom: 'rgba(2, 6, 12, 0.96)',
    border: 'rgba(245, 196, 81, 0.45)',
    innerGlow: 'rgba(79, 209, 197, 0.07)',
    brackets: true,
    accentCorner: PALETTE.solarGold,
  });

  // Underwater facility technical grid & bathymetric depth contour lines inside archive
  ctx.save();
  chamferPath(ctx, px + 8, py + 8, pw - 16, ph - 16, 12);
  ctx.clip();
  ctx.strokeStyle = 'rgba(79, 209, 197, 0.06)';
  ctx.lineWidth = 1;
  for (let y = py + 80; y < py + ph - 50; y += 54) {
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.bezierCurveTo(px + pw * 0.35, y - 14, px + pw * 0.65, y + 14, px + pw, y);
    ctx.stroke();
  }
  ctx.restore();

  // Header
  drawSciFiButton(ctx, state, {
    id: 'ls_back',
    label: '◀  BACK',
    x: px + 18,
    y: py + 16,
    w: 98,
    h: 36,
    fontSize: 12,
    cut: 7,
    accent: PALETTE.solarGold,
    action: 'GO_MENU',
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `700 10.5px ${FONTS.mono}`;
  ctx.fillText('NAUTILUS CATOPTRIC', vw * 0.5, py + 23);

  ctx.fillStyle = PALETTE.solarWarm;
  ctx.font = `800 ${isPortrait ? 19 : 24}px ${FONTS.display}`;
  ctx.fillText('LEVEL ARCHIVE', vw * 0.5, py + 43);

  // Depth sector labels along top-right
  if (!isPortrait) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.font = `700 10.5px ${FONTS.mono}`;
    ctx.fillText(
      `COMPLETED ${String(state.progress.completedLevels.length).padStart(2, '0')} / 20`,
      px + pw - 22,
      py + 34
    );
  }

  // 20 Level Nodes Layout
  const cols = isPortrait ? 4 : 5;
  const rows = Math.ceil(20 / cols);
  const padX = isPortrait ? 14 : 26;
  const topOffset = 74;
  const botOffset = 66;
  const gap = isPortrait ? 8 : 13;
  const cardW = (pw - padX * 2 - (cols - 1) * gap) / cols;
  const cardH = Math.min(102, (ph - topOffset - botOffset - (rows - 1) * gap) / rows);

  const highest = state.progress.highestUnlocked;
  const currentLvl = state.progress.currentLevel;
  const compSet = new Set(state.progress.completedLevels);
  const perfSet = new Set(state.progress.perfectLevels);

  // Draw connecting optical conduit lines between sequential nodes
  ctx.save();
  for (let i = 0; i < LEVEL_DEFS.length - 1; i++) {
    const col1 = i % cols;
    const row1 = Math.floor(i / cols);
    const col2 = (i + 1) % cols;
    const row2 = Math.floor((i + 1) / cols);
    const x1 = px + padX + col1 * (cardW + gap) + cardW * 0.5;
    const y1 = py + topOffset + row1 * (cardH + gap) + cardH * 0.5;
    const x2 = px + padX + col2 * (cardW + gap) + cardW * 0.5;
    const y2 = py + topOffset + row2 * (cardH + gap) + cardH * 0.5;

    const activeLink = i + 2 <= highest;
    ctx.strokeStyle = activeLink ? 'rgba(245, 196, 81, 0.28)' : 'rgba(90, 115, 140, 0.14)';
    ctx.lineWidth = activeLink ? 2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  let hoveredDef = null;

  for (let i = 0; i < LEVEL_DEFS.length; i++) {
    const def = LEVEL_DEFS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = px + padX + col * (cardW + gap);
    const cy = py + topOffset + row * (cardH + gap);

    const unlocked = def.id <= highest;
    const completed = compSet.has(def.id);
    const perfect = perfSet.has(def.id);
    const isCurrent = def.id === currentLvl && unlocked;
    const id = `ls_card_${def.id}`;
    const hovered = unlocked && state.ui.hoveredId === id;
    if (hovered) hoveredDef = def;

    const borderCol = !unlocked
      ? 'rgba(85, 105, 128, 0.24)'
      : hovered
      ? PALETTE.solarWarm
      : isCurrent || completed
      ? PALETTE.solarGold
      : 'rgba(79, 209, 197, 0.45)';

    drawChamferPanel(ctx, cx, cy, cardW, cardH, {
      cut: [8, 8, 8, 4],
      bg: !unlocked ? 'rgba(7, 12, 20, 0.72)' : hovered ? 'rgba(28, 42, 58, 0.94)' : 'rgba(10, 20, 34, 0.88)',
      bgBottom: !unlocked ? 'rgba(4, 8, 14, 0.80)' : 'rgba(5, 11, 20, 0.94)',
      border: borderCol,
      innerGlow: isCurrent ? 'rgba(245, 196, 81, 0.16)' : completed ? 'rgba(245, 196, 81, 0.08)' : null,
      lineWidth: hovered || isCurrent ? 1.8 : 1.2,
    });

    // Top status bar inside node
    const statusText = !unlocked
      ? 'LOCKED'
      : isCurrent
      ? 'CURRENT'
      : perfect
      ? '★ PERFECT'
      : completed
      ? 'COMPLETED'
      : 'AVAILABLE';
    const statusCol = !unlocked
      ? PALETTE.textMuted
      : isCurrent || completed
      ? PALETTE.solarGold
      : PALETTE.cyanSubtle;

    ctx.textAlign = 'left';
    ctx.fillStyle = !unlocked ? PALETTE.textMuted : completed || isCurrent ? PALETTE.solarGold : PALETTE.textPrimary;
    ctx.font = `800 ${isPortrait ? 17 : 21}px ${FONTS.display}`;
    ctx.fillText(def.code, cx + 10, cy + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = statusCol;
    ctx.font = `700 ${isPortrait ? 8 : 9}px ${FONTS.mono}`;
    ctx.fillText(statusText, cx + cardW - 9, cy + 17);

    // Level Name
    if (cardH >= 64) {
      ctx.textAlign = 'left';
      ctx.fillStyle = unlocked ? PALETTE.textPrimary : PALETTE.textMuted;
      ctx.font = `700 ${isPortrait ? 9 : 11}px ${FONTS.display}`;
      ctx.fillText(def.name, cx + 10, cy + cardH - 25, cardW - 20);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = `600 8.5px ${FONTS.mono}`;
      const best = state.progress.bestTimes[def.id];
      const depthStr = `${def.depth.base}M`;
      ctx.fillText(
        unlocked && typeof best === 'number' ? `${depthStr} • ${best.toFixed(1)}S` : depthStr,
        cx + 10,
        cy + cardH - 11,
        cardW - 20
      );
    }

    if (unlocked) {
      state.ui.buttons.push({
        id,
        x: cx,
        y: cy,
        w: cardW,
        h: cardH,
        action: `SELECT_LEVEL:${def.id}`,
        enabled: true,
      });
    }
  }

  // Footer telemetry / hover preview bar
  const previewDef = hoveredDef || LEVEL_DEFS[Math.max(0, currentLvl - 1)];
  const footY = py + ph - 32;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.solarGold;
  ctx.font = `700 11px ${FONTS.mono}`;
  ctx.fillText(
    `SECTOR ${previewDef.code}: ${previewDef.name}  —  ${previewDef.objective}`,
    vw * 0.5,
    footY,
    pw - 40
  );

  ctx.restore();
}

/* ============================================================================
 * 3. HOW TO PLAY — INTERACTIVE TRAINING INTERFACE
 * ========================================================================== */
function _drawHowToPlay(ctx, state) {
  const { vw, vh, isPortrait } = state.layout;
  const t = state.gameTime;
  ctx.save();

  ctx.fillStyle = 'rgba(2, 6, 12, 0.78)';
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(960, vw - 24);
  const ph = Math.min(640, vh - 24);
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: 14,
    bg: 'rgba(5, 12, 22, 0.93)',
    bgBottom: 'rgba(2, 6, 12, 0.97)',
    border: 'rgba(79, 209, 197, 0.50)',
    brackets: true,
    accentCorner: PALETTE.solarGold,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `700 10.5px ${FONTS.mono}`;
  ctx.fillText('TRAINING INTERFACE // SYSTEM BRIEFING', vw * 0.5, py + 24);

  ctx.fillStyle = PALETTE.solarWarm;
  ctx.font = `800 ${isPortrait ? 20 : 25}px ${FONTS.display}`;
  ctx.fillText('HOW TO OPERATE', vw * 0.5, py + 46);

  const modules = [
    { key: 'MOVE', title: 'MOVE', desc: 'WASD / Arrows or Joystick to pilot craft.' },
    { key: 'ROTATE', title: 'ROTATE MIRRORS', desc: 'Near mirror: Q / E or Drag to aim beam.' },
    { key: 'LIGHT', title: 'REDIRECT LIGHT', desc: 'Chain solar reflections around obstacles.' },
    { key: 'ENERGY', title: 'MANAGE ENERGY', desc: 'Space to Dash. Conserve power on deep dives.' },
    { key: 'DEPTH', title: 'WATCH DEPTH', desc: 'Stay above Critical / Crush hull limits.' },
    { key: 'RECEIVER', title: 'REACH THE RECEIVER', desc: 'Hold beam on target until 100% ONLINE.' },
  ];

  const cols = isPortrait ? 1 : 2;
  const rows = Math.ceil(modules.length / cols);
  const padX = 20;
  const topY = 74;
  const botH = 68;
  const gap = isPortrait ? 8 : 12;
  const cardW = (pw - padX * 2 - (cols - 1) * gap) / cols;
  const cardH = Math.min(150, (ph - topY - botH - (rows - 1) * gap) / rows);

  modules.forEach((mod, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = px + padX + col * (cardW + gap);
    const cy = py + topY + row * (cardH + gap);

    drawChamferPanel(ctx, cx, cy, cardW, cardH, {
      cut: 9,
      bg: 'rgba(9, 18, 30, 0.88)',
      bgBottom: 'rgba(5, 10, 18, 0.94)',
      border: 'rgba(130, 165, 200, 0.28)',
    });

    // Left mini visual demo box
    const demoW = isPortrait ? 64 : Math.min(96, cardW * 0.28);
    const demoH = cardH - 16;
    const demoX = cx + 8;
    const demoY = cy + 8;
    ctx.fillStyle = 'rgba(2, 6, 12, 0.92)';
    ctx.fillRect(demoX, demoY, demoW, demoH);
    ctx.strokeStyle = 'rgba(79, 209, 197, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(demoX, demoY, demoW, demoH);

    _drawTrainingDiagram(ctx, mod.key, demoX + demoW * 0.5, demoY + demoH * 0.5, Math.min(demoW, demoH) * 0.42, t);

    // Title + short explanation
    const tx = demoX + demoW + 14;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.solarGold;
    ctx.font = `800 13px ${FONTS.display}`;
    ctx.fillText(mod.title, tx, cy + cardH * 0.34);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = `500 ${isPortrait ? 11 : 12.5}px ${FONTS.body}`;
    ctx.fillText(mod.desc, tx, cy + cardH * 0.64, cx + cardW - tx - 12);
  });

  drawSciFiButton(ctx, state, {
    id: 'htp_play',
    label: '▶  LAUNCH MISSION',
    x: vw * 0.5 - 180,
    y: py + ph - 56,
    w: 190,
    h: 42,
    primary: true,
    accent: PALETTE.solarGold,
    action: 'PLAY_CURRENT',
  });
  drawSciFiButton(ctx, state, {
    id: 'htp_back',
    label: 'BACK',
    x: vw * 0.5 + 22,
    y: py + ph - 56,
    w: 150,
    h: 42,
    accent: PALETTE.cyanSubtle,
    action: 'GO_MENU',
  });

  ctx.restore();
}

function _drawTrainingDiagram(ctx, kind, cx, cy, r, t) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'MOVE') {
    const sx = Math.sin(t * 2.1) * r * 0.45;
    const sy = Math.cos(t * 1.4) * r * 0.28;
    ctx.strokeStyle = 'rgba(79, 209, 197, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, sy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.fillStyle = '#2A3B4F';
    ctx.strokeStyle = PALETTE.cyanSubtle;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.solarGold;
    ctx.beginPath();
    ctx.arc(sx + 4, sy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ROTATE') {
    const ang = Math.sin(t * 1.8) * 0.65;
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(ang);
    ctx.strokeStyle = PALETTE.solarGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, 0);
    ctx.lineTo(r * 0.55, 0);
    ctx.stroke();
  } else if (kind === 'LIGHT') {
    ctx.strokeStyle = PALETTE.solarGold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.7);
    ctx.lineTo(0, r * 0.3);
    ctx.lineTo(r * 0.7, -r * 0.35);
    ctx.stroke();
    ctx.strokeStyle = '#FFF2C6';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, r * 0.3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ENERGY') {
    const pct = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2));
    drawSegmentedBar(ctx, -r * 0.8, -6, r * 1.6, 12, pct, pct < 0.45 ? PALETTE.warnAmber : PALETTE.solarGold, 6);
  } else if (kind === 'DEPTH') {
    const py = Math.sin(t * 1.9) * r * 0.5;
    ctx.fillStyle = 'rgba(79, 209, 197, 0.35)';
    ctx.fillRect(-5, -r * 0.7, 10, r * 0.65);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
    ctx.fillRect(-5, -r * 0.05, 10, r * 0.35);
    ctx.fillStyle = 'rgba(229, 72, 77, 0.85)';
    ctx.fillRect(-5, r * 0.3, 10, r * 0.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(8, py);
    ctx.lineTo(14, py - 4);
    ctx.lineTo(14, py + 4);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'RECEIVER') {
    const prog = (t * 0.45) % 1;
    ctx.strokeStyle = '#5C728C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = prog > 0.9 ? PALETTE.safeGreen : PALETTE.solarGold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = prog > 0.9 ? PALETTE.safeGreen : PALETTE.solarGold;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ============================================================================
 * 4. SETTINGS — CATEGORIZED FUTURISTIC CONFIGURATION
 * ========================================================================== */
function _drawSettings(ctx, state) {
  const { vw, vh, isPortrait } = state.layout;
  const s = state.settings;
  const tab = state.ui.settingsTab || 'AUDIO';
  const isFs = Boolean(typeof document !== 'undefined' && document.fullscreenElement);

  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 12, 0.80)';
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(720, vw - 24);
  const ph = Math.min(580, vh - 24);
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: 14,
    bg: 'rgba(5, 12, 22, 0.94)',
    bgBottom: 'rgba(2, 6, 12, 0.97)',
    border: 'rgba(245, 196, 81, 0.45)',
    brackets: true,
    accentCorner: PALETTE.solarGold,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `700 10.5px ${FONTS.mono}`;
  ctx.fillText('SYSTEM CONFIGURATION', vw * 0.5, py + 24);

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = `800 24px ${FONTS.display}`;
  ctx.fillText('SETTINGS', vw * 0.5, py + 46);

  // Category Tabs: AUDIO | DISPLAY | CONTROLS | GAMEPLAY
  const tabs = ['AUDIO', 'DISPLAY', 'CONTROLS', 'GAMEPLAY'];
  const tabGap = 8;
  const tabW = (pw - 44 - tabGap * (tabs.length - 1)) / tabs.length;
  const tabY = py + 72;
  tabs.forEach((tb, i) => {
    const active = tab === tb;
    drawSciFiButton(ctx, state, {
      id: `set_tab_${tb}`,
      label: tb,
      x: px + 22 + i * (tabW + tabGap),
      y: tabY,
      w: tabW,
      h: 34,
      fontSize: isPortrait ? 10 : 12,
      cut: 6,
      primary: active,
      accent: active ? PALETTE.solarGold : PALETTE.cyanSubtle,
      accentBar: false,
      action: `SETTINGS_TAB:${tb}`,
    });
  });

  // Tab Content Rows
  const ambEnabled = s.ambienceEnabled !== false;
  const ambVol = typeof s.ambienceVolume === 'number' ? s.ambienceVolume : 0.85;
  let rows = [];

  if (tab === 'AUDIO') {
    rows = [
      { label: 'MASTER VOLUME', kind: 'BAR', ratio: s.masterVolume, val: `${Math.round(s.masterVolume * 100)}%`, id: 'set_master', action: 'CYCLE_MASTER_VOL', accent: PALETTE.solarGold },
      { label: 'MUSIC VOLUME', kind: 'BAR', ratio: s.musicVolume, val: `${Math.round(s.musicVolume * 100)}%`, id: 'set_music_vol', action: 'CYCLE_MUSIC_VOL', accent: PALETTE.solarGold },
      { label: 'SFX VOLUME', kind: 'BAR', ratio: s.sfxVolume, val: `${Math.round(s.sfxVolume * 100)}%`, id: 'set_sfx_vol', action: 'CYCLE_SFX_VOL', accent: PALETTE.solarGold },
      { label: 'OCEAN AMBIENCE VOL', kind: 'BAR', ratio: ambVol, val: `${Math.round(ambVol * 100)}%`, id: 'set_amb_vol', action: 'CYCLE_AMBIENCE_VOL', accent: PALETTE.cyanSubtle },
      { label: 'OCEAN AMBIENCE', val: ambEnabled ? 'ON' : 'OFF', id: 'set_amb_tog', action: 'TOGGLE_AMBIENCE', accent: ambEnabled ? PALETTE.safeGreen : PALETTE.dangerRed },
      { label: 'MUSIC STREAM', val: s.musicEnabled ? 'ON' : 'OFF', id: 'set_mus_tog', action: 'TOGGLE_MUSIC', accent: s.musicEnabled ? PALETTE.safeGreen : PALETTE.dangerRed },
      { label: 'SOUND FX', val: s.soundEnabled ? 'ON' : 'OFF', id: 'set_sfx_tog', action: 'TOGGLE_SOUND', accent: s.soundEnabled ? PALETTE.safeGreen : PALETTE.dangerRed },
    ];
  } else if (tab === 'DISPLAY') {
    rows = [
      { label: 'FULLSCREEN MODE', val: isFs ? 'ACTIVE' : 'WINDOWED', id: 'set_fs', action: 'TOGGLE_FULLSCREEN', accent: isFs ? PALETTE.solarGold : PALETTE.cyanSubtle },
      { label: 'RENDER QUALITY', val: s.quality || 'HIGH', id: 'set_qual', action: 'CYCLE_QUALITY', accent: s.quality === 'HIGH' ? PALETTE.solarGold : PALETTE.cyanSubtle },
      { label: 'SCREEN SHAKE', val: s.screenShake ? 'ON' : 'OFF', id: 'set_shake', action: 'TOGGLE_SHAKE', accent: s.screenShake ? PALETTE.cyanSubtle : PALETTE.textMuted },
    ];
  } else if (tab === 'CONTROLS') {
    rows = [
      { label: 'TOUCH DECK MODE', val: s.touchControls, id: 'set_touch', action: 'CYCLE_TOUCH', accent: PALETTE.cyanSubtle },
      { label: 'KEYBOARD MOVEMENT', info: 'WASD / ARROW KEYS', accent: PALETTE.solarGold },
      { label: 'MIRROR ROTATION', info: 'Q / E  OR  MOUSE DRAG (SHIFT = FINE)', accent: PALETTE.solarGold },
      { label: 'HYDRO-DASH / RESTART', info: 'SPACE = DASH  •  R = RESTART  •  ESC = PAUSE', accent: PALETTE.cyanSubtle },
      { label: 'MOBILE / TOUCH', info: 'LEFT JOYSTICK + ↺ / ↻ + DASH PADS', accent: PALETTE.cyanSubtle },
    ];
  } else {
    rows = [
      { label: 'SHOW CONTROL HINTS', val: s.showControlHints !== false ? 'ON' : 'OFF', id: 'set_hints', action: 'TOGGLE_HINTS', accent: s.showControlHints !== false ? PALETTE.solarGold : PALETTE.textMuted },
      { label: 'MISSION PROGRESS', info: `${state.progress.completedLevels.length} / 20 COMPLETED`, accent: PALETTE.cyanSubtle },
      {
        label: 'RESET MISSION ARCHIVE',
        val: state.ui.confirmReset ? 'CONFIRM?' : 'RESET',
        id: 'set_reset',
        action: 'RESET_PROGRESS',
        accent: PALETTE.dangerRed,
      },
    ];
  }

  let ry = py + 124;
  const rowH = Math.min(48, Math.floor((ph - 200) / Math.max(4, rows.length)) - 6);
  const stepY = rowH + 7;

  for (const r of rows) {
    drawChamferPanel(ctx, px + 22, ry, pw - 44, rowH, {
      cut: 7,
      bg: 'rgba(9, 18, 30, 0.86)',
      bgBottom: 'rgba(5, 10, 18, 0.92)',
      border: 'rgba(130, 165, 200, 0.22)',
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.font = `700 11.5px ${FONTS.mono}`;
    ctx.fillText(r.label, px + 36, ry + rowH * 0.5);

    if (r.info) {
      ctx.textAlign = 'right';
      ctx.fillStyle = r.accent || PALETTE.textPrimary;
      ctx.font = `700 ${isPortrait ? 10 : 11.5}px ${FONTS.mono}`;
      ctx.fillText(r.info, px + pw - 36, ry + rowH * 0.5);
    } else {
      if (r.kind === 'BAR' && !isPortrait) {
        drawSegmentedBar(ctx, px + pw - 275, ry + rowH * 0.5 - 6, 118, 12, r.ratio, r.accent, 10);
      }
      drawSciFiButton(ctx, state, {
        id: r.id,
        label: r.val,
        x: px + pw - 144,
        y: ry + 5,
        w: 112,
        h: rowH - 10,
        fontSize: 11.5,
        cut: 6,
        accent: r.accent,
        accentBar: false,
        action: r.action,
      });
    }
    ry += stepY;
  }

  drawSciFiButton(ctx, state, {
    id: 'set_back',
    label: '◀  RETURN',
    x: vw * 0.5 - 95,
    y: py + ph - 58,
    w: 190,
    h: 42,
    primary: true,
    accent: PALETTE.solarGold,
    action: 'GO_BACK_FROM_SETTINGS',
  });

  ctx.restore();
}

/* ============================================================================
 * 5. PAUSE MENU
 * ========================================================================== */
function _drawPaused(ctx, state) {
  const { vw, vh } = state.layout;
  ctx.save();

  // Keep live underwater gameplay visible behind subtle darkening scrim
  ctx.fillStyle = 'rgba(2, 6, 12, 0.62)';
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(390, vw - 32);
  const ph = 396;
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: 14,
    bg: 'rgba(5, 12, 22, 0.92)',
    bgBottom: 'rgba(2, 6, 12, 0.96)',
    border: PALETTE.solarGold,
    innerGlow: 'rgba(245, 196, 81, 0.08)',
    brackets: true,
    accentCorner: PALETTE.solarGold,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.font = `700 10px ${FONTS.mono}`;
  ctx.fillText(`SECTOR ${String(state.level).padStart(2, '0')} // STANDBY`, vw * 0.5, py + 26);

  ctx.fillStyle = PALETTE.solarWarm;
  ctx.font = `800 26px ${FONTS.display}`;
  ctx.fillText('PAUSED', vw * 0.5, py + 52);

  const btns = [
    { id: 'p_res', label: '▶  RESUME', action: 'RESUME', accent: PALETTE.solarGold, primary: true },
    { id: 'p_rst', label: '↺  RESTART LEVEL', action: 'RESTART', accent: PALETTE.warnAmber },
    { id: 'p_lvl', label: '▦  LEVEL SELECT', action: 'OPEN_LEVEL_SELECT', accent: PALETTE.cyanSubtle },
    { id: 'p_set', label: '⚙  SETTINGS', action: 'OPEN_SETTINGS', accent: PALETTE.metalLight },
    { id: 'p_men', label: 'MAIN MENU', action: 'GO_MENU', accent: PALETTE.dangerRed },
  ];

  btns.forEach((b, i) => {
    drawSciFiButton(ctx, state, {
      ...b,
      x: vw * 0.5 - (pw - 56) * 0.5,
      y: py + 86 + i * 56,
      w: pw - 56,
      h: 46,
      fontSize: 15,
    });
  });

  ctx.restore();
}

/* ============================================================================
 * 6. LEVEL COMPLETE & LEVEL 20 FINAL COMPLETION
 * ========================================================================== */
function _drawWinScreen(ctx, state) {
  const { vw, vh } = state.layout;
  const isFinale = state.level === 20;
  const t = state.stateTime;

  ctx.save();
  ctx.fillStyle = isFinale ? 'rgba(4, 8, 14, 0.58)' : 'rgba(2, 6, 12, 0.66)';
  ctx.fillRect(0, 0, vw, vh);

  // Gold celebratory light burst behind panel
  const burstR = Math.min(vw, vh) * (isFinale ? 0.68 : 0.45);
  const pulse = 0.8 + 0.2 * Math.sin(t * 3.2);
  const burst = ctx.createRadialGradient(vw * 0.5, vh * 0.48, 12, vw * 0.5, vh * 0.48, burstR * pulse);
  burst.addColorStop(0, isFinale ? 'rgba(255, 242, 198, 0.34)' : 'rgba(245, 196, 81, 0.22)');
  burst.addColorStop(0.5, 'rgba(245, 196, 81, 0.08)');
  burst.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = burst;
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(isFinale ? 620 : 540, vw - 24);
  const ph = isFinale ? 450 : 408;
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: 16,
    bg: 'rgba(6, 13, 22, 0.93)',
    bgBottom: 'rgba(2, 6, 12, 0.97)',
    border: PALETTE.solarGold,
    innerGlow: 'rgba(245, 196, 81, 0.16)',
    brackets: true,
    accentCorner: PALETTE.solarWarm,
    lineWidth: 2,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isFinale) {
    // Rotating golden core ring emblem
    ctx.save();
    ctx.translate(vw * 0.5, py + 58);
    ctx.rotate(t * 0.4);
    ctx.setLineDash([14, 8]);
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PALETTE.solarWarm;
    ctx.font = `800 30px ${FONTS.display}`;
    ctx.fillText('NAUTILUS CORE ONLINE', vw * 0.5, py + 114);

    ctx.fillStyle = PALETTE.solarGold;
    ctx.font = `700 14px ${FONTS.mono}`;
    ctx.fillText('SYSTEM RESTORED  •  FINAL CLEAR', vw * 0.5, py + 144);
  } else {
    ctx.fillStyle = PALETTE.solarGold;
    ctx.font = `700 12px ${FONTS.mono}`;
    ctx.fillText(
      `LEVEL ${String(state.level).padStart(2, '0')}` +
        (state.newlyUnlockedLevel ? `  •  LEVEL ${String(state.newlyUnlockedLevel).padStart(2, '0')} UNLOCKED` : ''),
      vw * 0.5,
      py + 34
    );

    ctx.fillStyle = PALETTE.solarWarm;
    ctx.font = `800 30px ${FONTS.display}`;
    ctx.fillText('REFLECTION COMPLETE', vw * 0.5, py + 68);
  }

  // Telemetry stats grid
  const eff = Math.round(state.energy * 0.5 + state.depth.hullIntegrity * 0.5);
  const stats = [
    ['ENERGY REMAINING', `${Math.round(state.energy)}%`],
    ['TIME', formatTimeMMSS(state.levelTime)],
    ['EFFICIENCY', `${eff}%`],
  ];
  const statsY = isFinale ? py + 178 : py + 118;
  const sw = (pw - 64) / 3;

  stats.forEach(([label, val], i) => {
    const sx = px + 24 + i * (sw + 8);
    drawChamferPanel(ctx, sx, statsY, sw, 82, {
      cut: 8,
      bg: 'rgba(10, 20, 34, 0.88)',
      bgBottom: 'rgba(5, 11, 20, 0.94)',
      border: 'rgba(245, 196, 81, 0.34)',
    });
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.font = `700 9.5px ${FONTS.mono}`;
    ctx.fillText(label, sx + sw * 0.5, statsY + 24, sw - 12);
    ctx.fillStyle = PALETTE.solarGold;
    ctx.font = `800 24px ${FONTS.display}`;
    ctx.fillText(val, sx + sw * 0.5, statsY + 54);
  });

  if (!isFinale) {
    drawSciFiButton(ctx, state, {
      id: 'w_next',
      label: '▶  NEXT LEVEL',
      x: vw * 0.5 - 145,
      y: py + ph - 142,
      w: 290,
      h: 50,
      fontSize: 17,
      primary: true,
      accent: PALETTE.solarGold,
      action: 'NEXT_LEVEL',
    });

    const subW = (pw - 68) / 2;
    drawSciFiButton(ctx, state, {
      id: 'w_rep',
      label: 'REPLAY',
      x: px + 28,
      y: py + ph - 76,
      w: subW,
      h: 44,
      accent: PALETTE.cyanSubtle,
      action: 'RESTART',
    });
    drawSciFiButton(ctx, state, {
      id: 'w_ls',
      label: 'LEVEL SELECT',
      x: px + 40 + subW,
      y: py + ph - 76,
      w: subW,
      h: 44,
      accent: PALETTE.solarGold,
      action: 'OPEN_LEVEL_SELECT',
    });
  } else {
    const subW = (pw - 76) / 3;
    drawSciFiButton(ctx, state, {
      id: 'w_rep_fin',
      label: 'REPLAY CORE',
      x: px + 28,
      y: py + ph - 82,
      w: subW,
      h: 46,
      fontSize: 13,
      primary: true,
      accent: PALETTE.solarGold,
      action: 'RESTART',
    });
    drawSciFiButton(ctx, state, {
      id: 'w_ls_fin',
      label: 'LEVEL ARCHIVE',
      x: px + 38 + subW,
      y: py + ph - 82,
      w: subW,
      h: 46,
      fontSize: 13,
      accent: PALETTE.cyanSubtle,
      action: 'OPEN_LEVEL_SELECT',
    });
    drawSciFiButton(ctx, state, {
      id: 'w_menu_fin',
      label: 'MAIN MENU',
      x: px + 48 + subW * 2,
      y: py + ph - 82,
      w: subW,
      h: 46,
      fontSize: 13,
      accent: PALETTE.metalLight,
      action: 'GO_MENU',
    });
  }

  ctx.restore();
}

/* ============================================================================
 * 7. GAME OVER — CONTEXTUAL FAILURE ALERT
 * ========================================================================== */
function _drawLoseScreen(ctx, state) {
  const { vw, vh } = state.layout;
  ctx.save();

  ctx.fillStyle = 'rgba(4, 6, 10, 0.72)';
  ctx.fillRect(0, 0, vw, vh);

  const pw = Math.min(480, vw - 24);
  const ph = 320;
  const px = (vw - pw) * 0.5;
  const py = (vh - ph) * 0.5;

  drawChamferPanel(ctx, px, py, pw, ph, {
    cut: 14,
    bg: 'rgba(10, 10, 16, 0.94)',
    bgBottom: 'rgba(4, 5, 9, 0.98)',
    border: PALETTE.dangerRed,
    innerGlow: 'rgba(229, 72, 77, 0.14)',
    brackets: true,
    accentCorner: PALETTE.dangerRed,
    lineWidth: 1.8,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.dangerRed;
  ctx.font = `700 11px ${FONTS.mono}`;
  ctx.fillText(`▲ CRITICAL ALERT // LEVEL ${String(state.level).padStart(2, '0')}`, vw * 0.5, py + 34);

  ctx.fillStyle = '#FFE4E6';
  ctx.font = `800 28px ${FONTS.display}`;
  ctx.fillText(state.failReason || 'SYSTEM FAILURE', vw * 0.5, py + 72);

  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = `600 12.5px ${FONTS.body}`;
  const subMsg =
    state.failReason === 'DEPTH LIMIT EXCEEDED'
      ? 'Hydrostatic hull pressure surpassed structural threshold.'
      : state.failReason === 'ENERGY DEPLETED'
      ? 'Submersible power reserves exhausted.'
      : 'Optical relay link terminated.';
  ctx.fillText(subMsg, vw * 0.5, py + 106, pw - 40);

  drawSciFiButton(ctx, state, {
    id: 'l_retry',
    label: '↺  RETRY',
    x: vw * 0.5 - 135,
    y: py + 148,
    w: 270,
    h: 50,
    fontSize: 16,
    primary: true,
    accent: PALETTE.dangerRed,
    action: 'RESTART',
  });

  const subW = (pw - 64) / 2;
  drawSciFiButton(ctx, state, {
    id: 'l_ls',
    label: 'LEVEL SELECT',
    x: px + 26,
    y: py + 224,
    w: subW,
    h: 44,
    fontSize: 13,
    accent: PALETTE.solarGold,
    action: 'OPEN_LEVEL_SELECT',
  });
  drawSciFiButton(ctx, state, {
    id: 'l_menu',
    label: 'MAIN MENU',
    x: px + 38 + subW,
    y: py + 224,
    w: subW,
    h: 44,
    fontSize: 13,
    accent: PALETTE.cyanSubtle,
    action: 'GO_MENU',
  });

  ctx.restore();
}
