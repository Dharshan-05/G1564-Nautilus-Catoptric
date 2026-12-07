import { PALETTE } from '../state.js';
import { FONTS, chamferPath } from '../ui/theme.js';

/**
 * Renders the player's futuristic abyssal submersible craft:
 * - Armored streamlined hull with dorsal fin, panel seams, and ballast keel
 * - Twin thruster nozzles with propulsion & dash wake glow
 * - Golden observation cockpit & forward searchlight cone
 * - Compact optical tether to nearest interactable mirror
 */
export function drawPlayer(ctx, state) {
  const p = state.player;
  const nearM = p.nearestMirrorId
    ? state.mirrors.find((m) => m.id === p.nearestMirrorId)
    : null;

  ctx.save();

  // Contextual optical tether line when near an interactable mirror
  if (nearM) {
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(nearM.x, nearM.y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);

  const dir = p.facing;
  const speed = Math.hypot(p.vx, p.vy);
  const isDashing = p.dashTimer > 0;

  // Propulsion / Dash wake
  if (isDashing || speed > 35) {
    const wakeR = isDashing ? 40 : Math.min(26, 12 + speed * 0.05);
    const wakeGrad = ctx.createRadialGradient(-dir * 26, 2, 2, -dir * 28, 2, wakeR);
    wakeGrad.addColorStop(0, isDashing ? 'rgba(255, 242, 198, 0.92)' : 'rgba(79, 209, 197, 0.65)');
    wakeGrad.addColorStop(0.45, isDashing ? 'rgba(245, 196, 81, 0.48)' : 'rgba(79, 209, 197, 0.18)');
    wakeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = wakeGrad;
    ctx.beginPath();
    ctx.arc(-dir * 27, 2, wakeR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Forward searchlight cone
  ctx.save();
  const coneGrad = ctx.createLinearGradient(dir * 14, 0, dir * 135, 0);
  coneGrad.addColorStop(0, 'rgba(245, 196, 81, 0.22)');
  coneGrad.addColorStop(0.55, 'rgba(79, 209, 197, 0.06)');
  coneGrad.addColorStop(1, 'rgba(245, 196, 81, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(dir * 14, -4);
  ctx.lineTo(dir * 135, -30);
  ctx.lineTo(dir * 135, 30);
  ctx.lineTo(dir * 14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Underwater drop shadow
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();

  // Flip horizontally according to facing direction
  ctx.save();
  ctx.scale(dir, 1);

  // Dorsal stabilizer tower + sensor mast
  ctx.fillStyle = '#111B27';
  ctx.strokeStyle = '#47607B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(-4, -22);
  ctx.lineTo(8, -22);
  ctx.lineTo(13, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cyan mast beacon
  ctx.fillStyle = PALETTE.cyanSubtle;
  ctx.beginPath();
  ctx.arc(2, -23, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Aft twin thruster shroud
  ctx.fillStyle = '#0D1520';
  ctx.strokeStyle = '#48607A';
  ctx.lineWidth = 1.3;
  ctx.fillRect(-28, -6, 7, 14);
  ctx.strokeRect(-28, -6, 7, 14);

  // Main streamlined armored submersible hull
  const hullGrad = ctx.createLinearGradient(-24, -14, 24, 16);
  hullGrad.addColorStop(0, '#384D65');
  hullGrad.addColorStop(0.5, '#192637');
  hullGrad.addColorStop(1, '#0B121C');

  ctx.beginPath();
  ctx.moveTo(-24, -5);
  ctx.lineTo(-16, -13);
  ctx.lineTo(11, -13);
  ctx.lineTo(25, -4);
  ctx.lineTo(26, 5);
  ctx.lineTo(15, 14);
  ctx.lineTo(-17, 14);
  ctx.lineTo(-24, 7);
  ctx.closePath();
  ctx.fillStyle = hullGrad;
  ctx.fill();

  const hullStroke =
    state.depth.zone === 'CRUSH' || state.depth.zone === 'CRITICAL'
      ? PALETTE.dangerRed
      : nearM
      ? PALETTE.solarGold
      : '#6682A0';
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = hullStroke;
  ctx.stroke();

  // Metallic panel seam & gold operational trim line
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, 5);
  ctx.lineTo(12, 5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(140, 175, 210, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, -13);
  ctx.lineTo(-3, 14);
  ctx.stroke();

  // Ballast keel fin
  ctx.fillStyle = '#121C29';
  ctx.strokeStyle = '#4B637E';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-13, 13, 24, 4.5);
  ctx.strokeRect(-13, 13, 24, 4.5);

  // Illuminated gold cockpit dome
  const domeGrad = ctx.createRadialGradient(13, -1, 1, 14, 0, 8);
  domeGrad.addColorStop(0, '#FFF8DF');
  domeGrad.addColorStop(0.42, PALETTE.solarGold);
  domeGrad.addColorStop(1, '#684712');
  ctx.beginPath();
  ctx.arc(14, 0, 7, -Math.PI * 0.58, Math.PI * 0.58);
  ctx.closePath();
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = '#9FB7D1';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.restore();
  ctx.restore();

  // Compact floating interaction prompt above/below nearest mirror (world space, clamped)
  if (nearM) {
    ctx.save();
    const hintText = state.layout.showTouchControls
      ? 'ROTATE MIRROR  [↺] [↻]  OR  DRAG'
      : 'ROTATE MIRROR  [Q] [E]  •  DRAG';
    ctx.font = `700 10px ${FONTS.mono}`;
    const tw = ctx.measureText(hintText).width + 20;
    const lx = Math.max(12, Math.min(1200 - tw - 12, nearM.x - tw * 0.5));
    const ly = nearM.y > 110 ? nearM.y - (nearM.halfLen || 42) - 34 : nearM.y + (nearM.halfLen || 42) + 18;

    chamferPath(ctx, lx, ly, tw, 22, 5);
    ctx.fillStyle = 'rgba(5, 12, 22, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.solarWarm;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hintText, lx + tw * 0.5, ly + 11);
    ctx.restore();
  }
}
