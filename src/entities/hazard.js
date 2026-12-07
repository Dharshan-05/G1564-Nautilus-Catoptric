import { PALETTE } from '../state.js';
import { chamferPath } from '../ui/theme.js';

/**
 * Renders abyssal chamber structural bulkheads (ancient metal/stone gates)
 * and hydrodynamic underwater current zones.
 */
export function drawHazards(ctx, state) {
  // 1. Underwater Current Zones (Level 13+)
  for (const cur of state.currents) {
    ctx.save();
    chamferPath(ctx, cur.x, cur.y, cur.w, cur.h, 8);
    ctx.fillStyle = 'rgba(79, 209, 197, 0.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(79, 209, 197, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Animated directional flow chevrons
    const mag = Math.hypot(cur.fx, cur.fy) || 1;
    const ux = cur.fx / mag;
    const uy = cur.fy / mag;
    const ang = Math.atan2(uy, ux);
    const cols = Math.max(2, Math.floor(cur.w / 64));
    const rows = Math.max(2, Math.floor(cur.h / 54));

    ctx.strokeStyle = 'rgba(79, 209, 197, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    const shift = (state.gameTime * 62) % 40;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const px = cur.x + 28 + c * (cur.w / cols) + ux * (shift - 20);
        const py = cur.y + 24 + r * (cur.h / rows) + uy * (shift - 20);
        if (px < cur.x + 12 || px > cur.x + cur.w - 12 || py < cur.y + 12 || py > cur.y + cur.h - 12) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.lineTo(4, 0);
        ctx.lineTo(-5, 5);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 2. Solid Ancient Metallic / Geological Bulkheads
  for (const obs of state.obstacles) {
    if (obs.active === false) continue;
    ctx.save();

    if (obs.movePath) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(obs.baseX + obs.w * 0.5 - (obs.movePath.dx || 0), obs.baseY + obs.h * 0.5 - (obs.movePath.dy || 0));
      ctx.lineTo(obs.baseX + obs.w * 0.5 + (obs.movePath.dx || 0), obs.baseY + obs.h * 0.5 + (obs.movePath.dy || 0));
      ctx.stroke();
      ctx.restore();
    }

    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.w, obs.y + obs.h);
    grad.addColorStop(0, '#1D2938');
    grad.addColorStop(0.5, '#101824');
    grad.addColorStop(1, '#080D14');

    chamferPath(ctx, obs.x, obs.y, obs.w, obs.h, 5);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = obs.movePath ? 'rgba(245, 196, 81, 0.62)' : '#384D65';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Structural inner bevel & rivets
    ctx.strokeStyle = 'rgba(130, 165, 200, 0.16)';
    ctx.lineWidth = 1;
    if (obs.w > obs.h) {
      ctx.beginPath();
      ctx.moveTo(obs.x + 8, obs.y + obs.h * 0.5);
      ctx.lineTo(obs.x + obs.w - 8, obs.y + obs.h * 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(obs.x + obs.w * 0.5, obs.y + 8);
      ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h - 8);
      ctx.stroke();
    }

    // Moving hydraulic gate accent chevrons
    if (obs.movePath) {
      ctx.fillStyle = PALETTE.warnAmber;
      ctx.fillRect(obs.x + 5, obs.y + 5, obs.w - 10, 3);
      ctx.fillRect(obs.x + 5, obs.y + obs.h - 8, obs.w - 10, 3);
    }

    ctx.restore();
  }
}
