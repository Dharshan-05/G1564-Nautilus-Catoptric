import { PALETTE } from '../state.js';

/**
 * Unified Sci-Fi Instrumentation Theme & Geometry Primitives
 * for G1564 — NAUTILUS CATOPTRIC.
 */
export const FONTS = Object.freeze({
  display: '"Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
  body: '"Segoe UI", "Inter", system-ui, sans-serif',
  mono: '"Cascadia Mono", "Consolas", "Courier New", monospace',
});

/**
 * Traces an octagonal / chamfered angular polygon path.
 * cut can be a single number or [tl, tr, br, bl].
 */
export function chamferPath(ctx, x, y, w, h, cut = 10) {
  let tl, tr, br, bl;
  if (Array.isArray(cut)) {
    [tl, tr, br, bl] = cut;
  } else {
    tl = tr = br = bl = cut;
  }
  const maxC = Math.min(w * 0.45, h * 0.45);
  tl = Math.min(tl, maxC);
  tr = Math.min(tr, maxC);
  br = Math.min(br, maxC);
  bl = Math.min(bl, maxC);

  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.lineTo(x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.lineTo(x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.lineTo(x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.closePath();
}

/**
 * Draws a translucent metallic dark-glass instrumentation panel
 * with chamfered corners, subtle inner rim glow, and corner brackets.
 */
export function drawChamferPanel(ctx, x, y, w, h, opts = {}) {
  const {
    cut = 10,
    bg = 'rgba(6, 14, 24, 0.86)',
    bgBottom = 'rgba(3, 8, 15, 0.92)',
    border = 'rgba(130, 165, 200, 0.32)',
    innerGlow = null,
    accentCorner = null,
    lineWidth = 1.4,
    brackets = false,
  } = opts;

  ctx.save();
  chamferPath(ctx, x, y, w, h, cut);

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle top metallic specular hairline
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(210, 232, 255, 0.05)';
  ctx.fillRect(x, y, w, 2);
  if (innerGlow) {
    const ig = ctx.createRadialGradient(x + w * 0.5, y, 4, x + w * 0.5, y + h * 0.4, Math.max(w, h) * 0.7);
    ig.addColorStop(0, innerGlow);
    ig.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ig;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  chamferPath(ctx, x, y, w, h, cut);
  ctx.strokeStyle = border;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Optional corner technical brackets
  if (brackets) {
    const bCol = accentCorner || border;
    const arm = Math.min(12, Math.min(w, h) * 0.25);
    const c = Array.isArray(cut) ? cut[0] : cut;
    ctx.strokeStyle = bCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Top-left bracket
    ctx.moveTo(x, y + c + arm);
    ctx.lineTo(x, y + c);
    ctx.lineTo(x + c, y);
    ctx.lineTo(x + c + arm, y);
    // Bottom-right bracket
    ctx.moveTo(x + w, y + h - c - arm);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + w - c - arm, y + h);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders a premium sci-fi angular button supporting:
 * DEFAULT, HOVER, ACTIVE (click press), DISABLED, FOCUS states.
 */
export function drawSciFiButton(ctx, state, btn) {
  const enabled = btn.enabled !== false;
  const hovered = enabled && state.ui.hoveredId === btn.id;
  const pressed = enabled && state.ui.activeId === btn.id && state.ui.activeTimer > 0;
  const focused = enabled && btn.focused;
  const accent = btn.accent || PALETTE.solarGold;
  const isPrimary = Boolean(btn.primary);
  const cut = btn.cut ?? (isPrimary ? 12 : 8);

  const offsetX = hovered && !pressed ? 2 : 0;
  const offsetY = pressed ? 1.5 : 0;
  const bx = btn.x + offsetX;
  const by = btn.y + offsetY;
  const bw = btn.w;
  const bh = btn.h;

  ctx.save();
  if (!enabled) {
    ctx.globalAlpha = 0.42;
  }

  // Outer glow on primary or hovered buttons
  if ((hovered || isPrimary) && enabled) {
    ctx.save();
    ctx.shadowColor = isPrimary ? 'rgba(245, 196, 81, 0.45)' : accent;
    ctx.shadowBlur = hovered ? 18 : 10;
    chamferPath(ctx, bx, by, bw, bh, cut);
    ctx.fillStyle = 'rgba(0,0,0,0.01)';
    ctx.fill();
    ctx.restore();
  }

  // Button fill
  chamferPath(ctx, bx, by, bw, bh, cut);
  const fillGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  if (!enabled) {
    fillGrad.addColorStop(0, 'rgba(10, 16, 26, 0.72)');
    fillGrad.addColorStop(1, 'rgba(6, 10, 16, 0.8)');
  } else if (isPrimary) {
    fillGrad.addColorStop(0, hovered ? 'rgba(68, 52, 18, 0.94)' : 'rgba(42, 33, 14, 0.90)');
    fillGrad.addColorStop(1, hovered ? 'rgba(22, 26, 36, 0.96)' : 'rgba(11, 18, 28, 0.94)');
  } else {
    fillGrad.addColorStop(0, hovered ? 'rgba(22, 38, 56, 0.94)' : 'rgba(10, 20, 32, 0.88)');
    fillGrad.addColorStop(1, hovered ? 'rgba(10, 20, 34, 0.96)' : 'rgba(5, 11, 20, 0.92)');
  }
  ctx.fillStyle = fillGrad;
  ctx.fill();

  // Subtle metallic bevel highlight inside top edge
  ctx.save();
  ctx.clip();
  ctx.fillStyle = hovered ? 'rgba(255, 245, 214, 0.12)' : 'rgba(200, 225, 250, 0.06)';
  ctx.fillRect(bx, by, bw, 2);
  ctx.restore();

  // Metallic border
  chamferPath(ctx, bx, by, bw, bh, cut);
  ctx.strokeStyle = !enabled
    ? 'rgba(110, 130, 155, 0.28)'
    : hovered || focused
    ? accent
    : isPrimary
    ? 'rgba(245, 196, 81, 0.78)'
    : 'rgba(130, 165, 200, 0.36)';
  ctx.lineWidth = hovered || isPrimary || focused ? 1.8 : 1.2;
  ctx.stroke();

  // Left technical accent bar / chamfer notch
  if (btn.accentBar !== false) {
    ctx.fillStyle = enabled ? accent : PALETTE.textMuted;
    ctx.fillRect(bx + 8, by + 8, isPrimary ? 4 : 3, bh - 16);
  }

  // Focus reticle corners
  if (focused) {
    ctx.strokeStyle = PALETTE.solarWarm;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);
  }

  // Optional custom vector icon or text glyph + label
  const hasGlyph = Boolean(btn.iconKind || btn.icon);
  const textX = btn.align === 'left' ? bx + 22 : bx + bw * 0.5 + (hasGlyph ? 11 : 0);
  ctx.textAlign = btn.align === 'left' ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = !enabled
    ? PALETTE.textMuted
    : hovered
    ? '#FFFFFF'
    : isPrimary
    ? PALETTE.solarWarm
    : PALETTE.textPrimary;
  ctx.font = `700 ${btn.fontSize || 15}px ${FONTS.display}`;
  ctx.fillText(btn.label, textX, by + bh * 0.5 + 0.5);

  if (btn.iconKind) {
    const labelW = ctx.measureText(btn.label).width;
    const iconX = btn.align === 'left' ? bx + bw - 24 : textX - labelW * 0.5 - 16;
    const iconY = by + bh * 0.5;
    _drawButtonVectorIcon(ctx, btn.iconKind, iconX, iconY, enabled ? accent : PALETTE.textMuted, hovered);
  } else if (btn.icon) {
    const iconX = btn.align === 'left' ? bx + bw - 24 : textX - ctx.measureText(btn.label).width * 0.5 - 14;
    ctx.fillStyle = enabled ? accent : PALETTE.textMuted;
    ctx.font = `700 ${Math.max(12, (btn.fontSize || 15) - 1)}px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.fillText(btn.icon, iconX, by + bh * 0.5 + 0.5);
  }

  if (btn.subLabel) {
    ctx.textAlign = 'right';
    ctx.fillStyle = hovered ? PALETTE.solarWarm : PALETTE.textSecondary;
    ctx.font = `600 11px ${FONTS.mono}`;
    ctx.fillText(btn.subLabel, bx + bw - 14, by + bh * 0.5 + 0.5);
  }

  ctx.restore();

  state.ui.buttons.push({ ...btn, enabled });
}

function _drawButtonVectorIcon(ctx, kind, cx, cy, color, hovered) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = hovered ? '#FFFFFF' : color;
  ctx.strokeStyle = hovered ? '#FFFFFF' : color;
  ctx.lineWidth = 1.5;

  if (kind === 'PLAY') {
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(7, 0);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'GRID') {
    const s = 4.5;
    const g = 2;
    ctx.fillRect(-s - g * 0.5, -s - g * 0.5, s, s);
    ctx.fillRect(g * 0.5, -s - g * 0.5, s, s);
    ctx.fillRect(-s - g * 0.5, g * 0.5, s, s);
    ctx.fillRect(g * 0.5, g * 0.5, s, s);
  } else if (kind === 'BOOK') {
    ctx.strokeRect(-6, -5, 12, 10);
    ctx.beginPath();
    ctx.moveTo(-3, -1.5);
    ctx.lineTo(3, -1.5);
    ctx.moveTo(-3, 2);
    ctx.lineTo(1.5, 2);
    ctx.stroke();
  } else if (kind === 'GEAR') {
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5);
      ctx.lineTo(Math.cos(a) * 6.8, Math.sin(a) * 6.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws a crisp segmented sci-fi progress/telemetry bar.
 */
export function drawSegmentedBar(ctx, x, y, w, h, ratio, fillColor, segments = 10, bgColor = 'rgba(4, 10, 18, 0.9)') {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(130, 165, 200, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  const gap = 2;
  const segW = (w - gap * (segments + 1)) / segments;
  const activeCount = clamped * segments;

  for (let i = 0; i < segments; i++) {
    const sx = x + gap + i * (segW + gap);
    const sy = y + 2;
    const sh = h - 4;
    if (i + 1 <= activeCount) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(sx, sy, segW, sh);
    } else if (i < activeCount) {
      const frac = activeCount - i;
      ctx.fillStyle = 'rgba(30, 48, 70, 0.45)';
      ctx.fillRect(sx, sy, segW, sh);
      ctx.fillStyle = fillColor;
      ctx.fillRect(sx, sy, segW * frac, sh);
    } else {
      ctx.fillStyle = 'rgba(26, 42, 62, 0.35)';
      ctx.fillRect(sx, sy, segW, sh);
    }
  }
  ctx.restore();
}

/**
 * Formats seconds as MM:SS (e.g. 01:42).
 */
export function formatTimeMMSS(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
