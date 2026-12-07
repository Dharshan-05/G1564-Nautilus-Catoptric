import { PALETTE, WORLD_W, WORLD_H } from '../state.js';
import { FONTS, chamferPath, drawSegmentedBar } from '../ui/theme.js';

/**
 * Renders Solar Receivers (and Decoys) with ancient catoptric collector rings,
 * energy transfer ripples, and compact solar-gold status panels near the receiver.
 */
export function drawReceivers(ctx, state) {
  const t = state.gameTime;

  for (const r of state.receivers) {
    ctx.save();
    ctx.translate(r.x, r.y);

    const isDecoy = Boolean(r.isDecoy);
    const isOnline = !isDecoy && r.state === 'ONLINE';
    const isCharging = !isDecoy && r.state === 'CHARGING';
    const isLocked = !isDecoy && r.state === 'LOCKED';

    const coreColor = isDecoy
      ? PALETTE.dangerRed
      : isOnline
      ? PALETTE.safeGreen
      : isCharging || r.isReceiving
      ? PALETTE.solarGold
      : isLocked
      ? '#4A586B'
      : '#B98A2B';

    // Outer ambient aura & energy transfer ripples
    if (isOnline || isCharging || r.isReceiving) {
      const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, r.radius * 2.5);
      aura.addColorStop(
        0,
        isDecoy ? 'rgba(229, 72, 77, 0.36)' : isOnline ? 'rgba(76, 217, 123, 0.38)' : 'rgba(245, 196, 81, 0.44)'
      );
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Radiating energy transfer pulse rings
      const p1 = (t * 1.6) % 1;
      ctx.strokeStyle = isDecoy
        ? `rgba(229, 72, 77, ${(1 - p1) * 0.6})`
        : isOnline
        ? `rgba(76, 217, 123, ${(1 - p1) * 0.55})`
        : `rgba(245, 196, 81, ${(1 - p1) * 0.7})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius + p1 * 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rotating outer metallic collector prongs
    ctx.save();
    ctx.rotate(isCharging || isOnline ? t * 0.65 : t * 0.12);
    ctx.strokeStyle = isDecoy ? 'rgba(229, 72, 77, 0.6)' : isOnline ? PALETTE.safeGreen : 'rgba(245, 196, 81, 0.5)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius + 3, a - 0.32, a + 0.32);
      ctx.stroke();
    }
    ctx.restore();

    // Armored collector ring
    ctx.beginPath();
    ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#08101A';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = isDecoy ? 'rgba(229, 72, 77, 0.8)' : isOnline ? PALETTE.safeGreen : '#5E7792';
    ctx.stroke();

    // Charge progress ring
    if (r.charge > 0 && !isDecoy) {
      ctx.beginPath();
      ctx.arc(0, 0, r.radius + 7, -Math.PI * 0.5, -Math.PI * 0.5 + (r.charge / 100) * Math.PI * 2);
      ctx.strokeStyle = isOnline ? PALETTE.safeGreen : PALETTE.solarGold;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Inner optical solar lens
    const lensR = r.radius * 0.56;
    const lensGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, lensR);
    lensGrad.addColorStop(0, isOnline || isCharging || r.isReceiving ? '#FFFFFF' : '#4C5E74');
    lensGrad.addColorStop(0.5, coreColor);
    lensGrad.addColorStop(1, '#070C13');

    ctx.beginPath();
    ctx.arc(0, 0, lensR, 0, Math.PI * 2);
    ctx.fillStyle = lensGrad;
    ctx.fill();

    // Decoy warning X vs Order badge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isDecoy) {
      ctx.strokeStyle = '#FFD4D6';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, -7);
      ctx.lineTo(7, 7);
      ctx.moveTo(7, -7);
      ctx.lineTo(-7, 7);
      ctx.stroke();
    } else if (r.order) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONTS.mono}`;
      ctx.fillText(`#${r.order}`, 0, 1);
    }

    ctx.restore();

    // Compact Receiver Status Panel (near receiver, clamped inside chamber)
    ctx.save();
    const panelW = isDecoy ? 78 : 114;
    const panelH = isDecoy ? 22 : 34;
    const preferBelow = r.y < WORLD_H - 92;
    const px = Math.max(10, Math.min(WORLD_W - panelW - 10, r.x - panelW * 0.5));
    const py = preferBelow ? r.y + r.radius + 14 : r.y - r.radius - panelH - 14;

    const borderCol = isDecoy
      ? PALETTE.dangerRed
      : isOnline
      ? PALETTE.safeGreen
      : isCharging
      ? PALETTE.solarGold
      : 'rgba(245, 196, 81, 0.42)';

    chamferPath(ctx, px, py, panelW, panelH, 5);
    ctx.fillStyle = 'rgba(5, 11, 20, 0.90)';
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    if (isDecoy) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.dangerRed;
      ctx.font = `700 10px ${FONTS.mono}`;
      ctx.fillText('▲ DECOY', px + panelW * 0.5, py + panelH * 0.5);
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.textSecondary;
      ctx.font = `700 8.5px ${FONTS.mono}`;
      ctx.fillText(isLocked ? `LOCK #${r.order}` : r.timedDecay ? 'TIMED' : 'RECEIVER', px + 7, py + 10);

      ctx.textAlign = 'right';
      ctx.fillStyle = isOnline ? PALETTE.safeGreen : PALETTE.solarGold;
      ctx.font = `800 9.5px ${FONTS.mono}`;
      ctx.fillText(isOnline ? 'ONLINE' : `${Math.round(r.charge)}%`, px + panelW - 7, py + 10);

      drawSegmentedBar(
        ctx,
        px + 7,
        py + 18,
        panelW - 14,
        9,
        r.charge / 100,
        isOnline ? PALETTE.safeGreen : PALETTE.solarGold,
        8
      );
    }
    ctx.restore();
  }
}
