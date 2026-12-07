import { PALETTE } from '../state.js';
import { FONTS, chamferPath } from '../ui/theme.js';

/**
 * Renders sophisticated catoptric optical devices (mirrors & splitters):
 * - Chamfered metallic chassis & gimbal mounting arms
 * - Solar-gold reflective surface (or cyan prism splitter)
 * - Circular angular protractor indicator & degree readout when selected
 * - Mechanical rotation arc limits (Level 16)
 */
export function drawMirrors(ctx, state) {
  const nearestId = state.player.nearestMirrorId;

  for (const m of state.mirrors) {
    const isNear = m.id === nearestId;
    const isSplitter = m.type === 'splitter';
    const isAuto = Boolean(m.autoRotateSpeed);
    const half = m.halfLen || 42;

    ctx.save();
    ctx.translate(m.x, m.y);

    // Subtle oscillation rail if moving mirror
    if (m.movePath) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(m.baseX - m.x - (m.movePath.dx || 0), m.baseY - m.y - (m.movePath.dy || 0));
      ctx.lineTo(m.baseX - m.x + (m.movePath.dx || 0), m.baseY - m.y + (m.movePath.dy || 0));
      ctx.stroke();
      ctx.restore();
    }

    // Outer circular gimbal / angular protractor ring
    const ringR = half + 9;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = isNear
      ? 'rgba(245, 196, 81, 0.65)'
      : m.isLit
      ? 'rgba(245, 196, 81, 0.30)'
      : 'rgba(130, 165, 200, 0.16)';
    ctx.lineWidth = isNear ? 1.8 : 1.1;
    ctx.stroke();

    // Fine degree tick marks when selected
    if (isNear) {
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.45)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r1 = ringR - 3;
        const r2 = ringR + 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
    }

    // Constrained rotation limits arc (Level 16)
    if (typeof m.minAngle === 'number' && typeof m.maxAngle === 'number') {
      ctx.beginPath();
      ctx.arc(0, 0, half + 14, (m.minAngle * Math.PI) / 180, (m.maxAngle * Math.PI) / 180);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // Center gimbal hub pedestal
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#0D1622';
    ctx.fill();
    ctx.strokeStyle = isNear ? PALETTE.solarGold : isAuto ? PALETTE.cyanSubtle : m.fixed ? '#45576B' : '#7892AF';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Rotate to mirror angle
    ctx.rotate((m.angle * Math.PI) / 180);

    // Optical illumination bloom when hit by solar beam
    if (m.isLit) {
      ctx.save();
      ctx.shadowColor = isSplitter ? PALETTE.cyanSubtle : PALETTE.solarGold;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = isSplitter ? 'rgba(79, 209, 197, 0.55)' : 'rgba(245, 196, 81, 0.55)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Chamfered metallic frame housing
    chamferPath(ctx, -half - 4, -6.5, (half + 4) * 2, 13, 4);
    const frameG = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    frameG.addColorStop(0, '#2B3B4E');
    frameG.addColorStop(0.5, '#15202E');
    frameG.addColorStop(1, '#0C131C');
    ctx.fillStyle = frameG;
    ctx.fill();
    ctx.strokeStyle = isNear ? PALETTE.solarGold : isSplitter ? PALETTE.cyanSubtle : '#5E7692';
    ctx.lineWidth = isNear ? 1.8 : 1.4;
    ctx.stroke();

    // Reflective solar-gold catoptric core (or cyan prism core)
    const surfGrad = ctx.createLinearGradient(-half, 0, half, 0);
    if (isSplitter) {
      surfGrad.addColorStop(0, 'rgba(79, 209, 197, 0.55)');
      surfGrad.addColorStop(0.5, '#BDF7F1');
      surfGrad.addColorStop(1, 'rgba(79, 209, 197, 0.55)');
    } else {
      surfGrad.addColorStop(0, PALETTE.solarDeep);
      surfGrad.addColorStop(0.5, m.isLit ? '#FFFFFF' : PALETTE.solarWarm);
      surfGrad.addColorStop(1, PALETTE.solarDeep);
    }
    ctx.fillStyle = surfGrad;
    ctx.fillRect(-half + 3, -2.5, (half - 3) * 2, 5);

    // Mechanical mounting clamps at tips & center
    for (const ex of [-half - 1, half + 1]) {
      ctx.fillStyle = isNear ? PALETTE.solarGold : isAuto ? PALETTE.cyanSubtle : m.fixed ? '#435468' : '#89A4C4';
      ctx.fillRect(ex - 3, -5, 6, 10);
    }

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = isNear ? PALETTE.solarWarm : '#96B0CC';
    ctx.fill();

    ctx.restore();

    // Clean degree indicator badge below selected mirror
    if (isNear) {
      ctx.save();
      const degTxt = `${Math.round(m.angle)}°`;
      ctx.font = `700 10.5px ${FONTS.mono}`;
      const dw = Math.max(38, ctx.measureText(degTxt).width + 12);
      const dy = m.y + half + 18;
      chamferPath(ctx, m.x - dw * 0.5, dy - 9, dw, 18, 4);
      ctx.fillStyle = 'rgba(5, 12, 22, 0.9)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.solarGold;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = PALETTE.solarWarm;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(degTxt, m.x, dy);
      ctx.restore();
    }
  }
}
