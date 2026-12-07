import { PALETTE } from '../state.js';
import { FONTS, chamferPath } from './theme.js';

/**
 * Renders responsive Sci-Fi Virtual Joystick (bottom-left) and
 * angular metallic Rotate/Dash pads (bottom-right) for mobile & touch devices.
 */
export function drawMobileControls(ctx, state) {
  const L = state.layout;
  const vw = L.vw;
  const vh = L.vh;

  const joyR = L.isPortrait ? 46 : 40;
  const joyCx = 16 + joyR + 8;
  const joyCy = vh - joyR - 16;

  state.touch.joyOriginX = joyCx;
  state.touch.joyOriginY = joyCy;
  state.touch.joyRadius = joyR;

  ctx.save();

  // Virtual Joystick outer gimbal housing
  ctx.beginPath();
  ctx.arc(joyCx, joyCy, joyR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5, 12, 22, 0.84)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = state.touch.joyActive ? PALETTE.solarGold : 'rgba(130, 165, 200, 0.36)';
  ctx.stroke();

  // Inner technical crosshair
  ctx.strokeStyle = 'rgba(79, 209, 197, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(joyCx - joyR * 0.55, joyCy);
  ctx.lineTo(joyCx + joyR * 0.55, joyCy);
  ctx.moveTo(joyCx, joyCy - joyR * 0.55);
  ctx.lineTo(joyCx, joyCy + joyR * 0.55);
  ctx.stroke();

  // Thumb stick
  const thumbX = state.touch.joyActive ? state.touch.joyX : joyCx;
  const thumbY = state.touch.joyActive ? state.touch.joyY : joyCy;
  ctx.beginPath();
  ctx.arc(thumbX, thumbY, joyR * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = state.touch.joyActive ? PALETTE.solarGold : 'rgba(148, 166, 188, 0.52)';
  ctx.fill();
  ctx.strokeStyle = state.touch.joyActive ? PALETTE.solarWarm : 'rgba(200, 220, 240, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Right-side chamfered sci-fi action pads: ROTATE -, ROTATE +, DASH
  const btnS = L.isPortrait ? 56 : 50;
  const baseY = vh - btnS - 16;
  const dashX = vw - btnS - 16;
  const rotPlusX = dashX - btnS - 10;
  const rotMinusX = rotPlusX - btnS - 10;

  const actions = [
    { id: 'mob_rot_m', x: rotMinusX, y: baseY, label: '↺', action: 'TOUCH_ROT_LEFT', accent: PALETTE.solarGold },
    { id: 'mob_rot_p', x: rotPlusX, y: baseY, label: '↻', action: 'TOUCH_ROT_RIGHT', accent: PALETTE.solarGold },
    { id: 'mob_dash', x: dashX, y: baseY, label: 'DASH', action: 'TOUCH_DASH', accent: PALETTE.cyanSubtle },
  ];

  for (const b of actions) {
    const pressed = state.ui.activeId === b.id && state.ui.activeTimer > 0;
    const by = b.y + (pressed ? 1.5 : 0);

    chamferPath(ctx, b.x, by, btnS, btnS, 10);
    ctx.fillStyle = 'rgba(6, 14, 24, 0.88)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = b.accent;
    ctx.stroke();

    ctx.fillStyle = b.accent === PALETTE.solarGold ? PALETTE.solarWarm : PALETTE.textPrimary;
    ctx.font = `800 ${b.label === 'DASH' ? 11 : 20}px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + btnS * 0.5, by + btnS * 0.5 + 1);

    state.ui.buttons.push({
      id: b.id,
      x: b.x,
      y: b.y,
      w: btnS,
      h: btnS,
      action: b.action,
      holdable: b.action !== 'TOUCH_DASH',
      enabled: true,
    });
  }

  ctx.restore();
}
