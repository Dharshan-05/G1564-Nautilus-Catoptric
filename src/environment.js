import { WORLD_W, WORLD_H, PALETTE, GameState } from './state.js';

/**
 * Layered Abyssal Ocean & Ancient Catoptric Facility Environment Renderer.
 * Provides consistent cinematic depth across Gameplay, Main Menu, Level Archive,
 * Briefing, and Settings screens.
 */
export class AbyssalEnvironment {
  constructor() {
    this.debris = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 193) % 1200) / 1200,
      y: ((i * 317) % 720) / 720,
      w: 2 + (i % 4) * 1.4,
      h: 1 + (i % 3) * 0.8,
      speed: 0.008 + (i % 5) * 0.004,
      phase: i * 0.9,
      alpha: 0.08 + (i % 4) * 0.04,
    }));
  }

  /**
   * Renders the full-viewport cinematic abyssal background (behind chamber or menus).
   */
  drawViewportOcean(ctx, state) {
    const { vw, vh } = state.layout;
    const t = state.gameTime;
    const highQ = state.settings.quality !== 'BALANCED';

    // Layer 1: Deep black / abyssal navy ocean gradient
    const bg = ctx.createLinearGradient(0, 0, 0, vh);
    bg.addColorStop(0, '#071626');
    bg.addColorStop(0.35, '#040C17');
    bg.addColorStop(0.75, '#02060C');
    bg.addColorStop(1, '#010306');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, vw, vh);

    // Subtle upper water surface caustics glow
    const surfGlow = ctx.createRadialGradient(vw * 0.5, -vh * 0.1, 20, vw * 0.5, 0, Math.max(vw, vh) * 0.75);
    surfGlow.addColorStop(0, 'rgba(30, 88, 120, 0.22)');
    surfGlow.addColorStop(0.55, 'rgba(12, 38, 60, 0.08)');
    surfGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = surfGlow;
    ctx.fillRect(0, 0, vw, vh);

    // Layer 2: Distant underwater ruins silhouettes
    ctx.save();
    ctx.fillStyle = 'rgba(4, 11, 20, 0.72)';
    const ridgeY = vh * 0.76;
    ctx.beginPath();
    ctx.moveTo(0, vh);
    ctx.lineTo(0, ridgeY + 20);
    ctx.lineTo(vw * 0.12, ridgeY - 36);
    ctx.lineTo(vw * 0.22, ridgeY + 12);
    ctx.lineTo(vw * 0.38, ridgeY - 52);
    ctx.lineTo(vw * 0.54, ridgeY + 18);
    ctx.lineTo(vw * 0.72, ridgeY - 44);
    ctx.lineTo(vw * 0.88, ridgeY - 12);
    ctx.lineTo(vw, ridgeY - 38);
    ctx.lineTo(vw, vh);
    ctx.closePath();
    ctx.fill();

    // Volumetric surface light rays
    const rayCount = highQ ? 4 : 2;
    for (let i = 0; i < rayCount; i++) {
      const rx = vw * (0.2 + i * 0.22) + Math.sin(t * 0.22 + i * 1.7) * 28;
      const rw = 55 + (i % 2) * 35;
      const rg = ctx.createLinearGradient(rx, 0, rx + 110, vh * 0.82);
      rg.addColorStop(0, i === 1 ? 'rgba(245, 196, 81, 0.075)' : 'rgba(79, 209, 197, 0.045)');
      rg.addColorStop(0.65, 'rgba(20, 62, 92, 0.02)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, 0);
      ctx.lineTo(rx + rw * 0.5, 0);
      ctx.lineTo(rx + rw * 2.2, vh * 0.85);
      ctx.lineTo(rx - rw * 1.1, vh * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Renders the Main Menu Hero Scene:
   * - Left: Futuristic original Nautilus submersible with searchlight
   * - Right: Monumental ancient catoptric underwater structure with solar core
   * - Background: Sunken ruins, columns, light rays, subtle movement
   */
  drawMenuHeroScene(ctx, state) {
    const { vw, vh, isPortrait } = state.layout;
    const t = state.gameTime;
    const highQ = state.settings.quality !== 'BALANCED';

    ctx.save();

    // Distant ancient sunken colonnade silhouettes
    const colBaseY = vh * 0.88;
    const colPositions = [0.08, 0.19, 0.81, 0.92];
    for (let i = 0; i < colPositions.length; i++) {
      const cx = vw * colPositions[i];
      const ch = vh * (0.34 + (i % 2) * 0.11);
      const cw = Math.max(24, vw * 0.025);
      ctx.fillStyle = 'rgba(7, 17, 29, 0.72)';
      ctx.fillRect(cx - cw * 0.5, colBaseY - ch, cw, ch);
      ctx.fillStyle = 'rgba(79, 209, 197, 0.06)';
      ctx.fillRect(cx - cw * 0.5, colBaseY - ch, 2, ch);
    }

    // RIGHT: Huge Ancient Catoptric Structure with glowing Solar Core
    const coreX = isPortrait ? vw * 0.84 : vw * 0.80;
    const coreY = isPortrait ? vh * 0.30 : vh * 0.50;
    const coreScale = isPortrait ? Math.min(vw, vh) / 860 : Math.min(vw / 1380, vh / 780);
    this._drawAncientSolarStructure(ctx, coreX, coreY, Math.max(0.45, coreScale), t, highQ);

    // LEFT: Futuristic Nautilus Submersible
    const subX = isPortrait ? vw * 0.18 : vw * 0.19;
    const subY = (isPortrait ? vh * 0.78 : vh * 0.55) + Math.sin(t * 1.15) * 9;
    const subScale = isPortrait ? Math.min(vw, vh) / 760 : Math.min(vw / 1280, vh / 740);
    this._drawHeroSubmersible(ctx, subX, subY, Math.max(0.55, subScale), t);

    // Subtle beam / solar dust linking structure toward center atmosphere
    if (highQ) {
      const beamG = ctx.createLinearGradient(coreX, coreY, vw * 0.45, coreY - vh * 0.12);
      beamG.addColorStop(0, 'rgba(245, 196, 81, 0.16)');
      beamG.addColorStop(1, 'rgba(245, 196, 81, 0)');
      ctx.strokeStyle = beamG;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(coreX, coreY);
      ctx.lineTo(vw * 0.48, coreY - vh * 0.12);
      ctx.stroke();
    }

    // Deep seafloor geological shelf
    const floorG = ctx.createLinearGradient(0, vh * 0.85, 0, vh);
    floorG.addColorStop(0, 'rgba(4, 10, 18, 0)');
    floorG.addColorStop(1, 'rgba(1, 3, 6, 0.96)');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, vh * 0.85, vw, vh * 0.15);

    ctx.restore();
  }

  _drawAncientSolarStructure(ctx, cx, cy, scale, t, highQ) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Deep monolith pedestal & flanking ancient arches
    ctx.fillStyle = '#06101B';
    ctx.strokeStyle = 'rgba(79, 209, 197, 0.16)';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(-140, 320);
    ctx.lineTo(-108, -110);
    ctx.lineTo(-64, -180);
    ctx.lineTo(64, -180);
    ctx.lineTo(108, -110);
    ctx.lineTo(140, 320);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Carved ancient horizontal ribbing & vertical conduits
    ctx.strokeStyle = 'rgba(130, 165, 200, 0.12)';
    ctx.lineWidth = 1.2;
    for (let y = -130; y <= 240; y += 36) {
      ctx.beginPath();
      ctx.moveTo(-92, y);
      ctx.lineTo(92, y);
      ctx.stroke();
    }

    // Glowing solar core aura
    const auraR = 230 + Math.sin(t * 1.4) * 14;
    const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, auraR);
    aura.addColorStop(0, 'rgba(255, 242, 198, 0.65)');
    aura.addColorStop(0.22, 'rgba(245, 196, 81, 0.36)');
    aura.addColorStop(0.55, 'rgba(209, 142, 30, 0.10)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Rotating concentric catoptric rings
    const rings = [
      { r: 128, speed: 0.12, dash: [28, 16], col: 'rgba(245, 196, 81, 0.42)', lw: 3 },
      { r: 102, speed: -0.18, dash: [18, 12], col: 'rgba(79, 209, 197, 0.35)', lw: 2 },
      { r: 74, speed: 0.25, dash: [12, 8], col: 'rgba(245, 196, 81, 0.65)', lw: 2.5 },
    ];
    for (const rg of rings) {
      ctx.save();
      ctx.rotate(t * rg.speed);
      ctx.setLineDash(rg.dash);
      ctx.strokeStyle = rg.col;
      ctx.lineWidth = rg.lw;
      ctx.beginPath();
      ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Precision framing arcs & ancient gold glyphs
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(0, 0, 144, a - 0.16, a + 0.16);
      ctx.stroke();
    }

    // Inner core orb
    const orb = ctx.createRadialGradient(-6, -6, 3, 0, 0, 46);
    orb.addColorStop(0, '#FFFFFF');
    orb.addColorStop(0.32, '#FFF2C6');
    orb.addColorStop(0.7, PALETTE.solarGold);
    orb.addColorStop(1, 'rgba(180, 110, 18, 0.85)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    if (highQ) {
      // Rising vertical solar shaft from core
      const shaft = ctx.createLinearGradient(0, -40, 0, -420);
      shaft.addColorStop(0, 'rgba(245, 196, 81, 0.32)');
      shaft.addColorStop(1, 'rgba(245, 196, 81, 0)');
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(22, -40);
      ctx.lineTo(54, -420);
      ctx.lineTo(-54, -420);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _drawHeroSubmersible(ctx, cx, cy, scale, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(Math.sin(t * 0.7) * 0.035);

    // Searchlight beam cutting rightwards into the abyss
    const cone = ctx.createLinearGradient(42, 6, 320, 32);
    cone.addColorStop(0, 'rgba(245, 196, 81, 0.28)');
    cone.addColorStop(0.45, 'rgba(79, 209, 197, 0.08)');
    cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(46, -4);
    ctx.lineTo(320, -64);
    ctx.lineTo(320, 74);
    ctx.lineTo(46, 16);
    ctx.closePath();
    ctx.fill();

    // Propulsion thruster glow (aft left)
    const thrustPulse = 0.75 + 0.25 * Math.sin(t * 7);
    const wake = ctx.createRadialGradient(-92, 6, 2, -104, 6, 48 * thrustPulse);
    wake.addColorStop(0, 'rgba(79, 209, 197, 0.85)');
    wake.addColorStop(0.45, 'rgba(79, 209, 197, 0.24)');
    wake.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = wake;
    ctx.beginPath();
    ctx.arc(-98, 6, 48 * thrustPulse, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal fin & tower
    ctx.fillStyle = '#121D2B';
    ctx.strokeStyle = '#3F5670';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, -24);
    ctx.lineTo(-14, -50);
    ctx.lineTo(24, -50);
    ctx.lineTo(38, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sensor mast & cyan beacon
    ctx.strokeStyle = '#5C7694';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(8, -50);
    ctx.lineTo(8, -68);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cyanSubtle;
    ctx.beginPath();
    ctx.arc(8, -70, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Main armored submarine hull
    const hullGrad = ctx.createLinearGradient(-85, -36, 75, 42);
    hullGrad.addColorStop(0, '#2E4056');
    hullGrad.addColorStop(0.45, '#162231');
    hullGrad.addColorStop(1, '#091019');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#607B9B';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(-88, -10);
    ctx.lineTo(-68, -28);
    ctx.lineTo(36, -28);
    ctx.lineTo(84, -8);
    ctx.lineTo(88, 8);
    ctx.lineTo(54, 30);
    ctx.lineTo(-62, 30);
    ctx.lineTo(-88, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hull panel seams & gold trim stripe
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-58, 12);
    ctx.lineTo(44, 12);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 165, 200, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.lineTo(-18, 30);
    ctx.moveTo(22, -28);
    ctx.lineTo(22, 30);
    ctx.stroke();

    // Aft thruster cowling
    ctx.fillStyle = '#0D1520';
    ctx.strokeStyle = '#4B637E';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-98, -8, 14, 28);
    ctx.strokeRect(-98, -8, 14, 28);

    // Panoramic gold-illuminated cockpit dome
    const domeG = ctx.createRadialGradient(54, -2, 2, 58, 2, 20);
    domeG.addColorStop(0, '#FFF7DF');
    domeG.addColorStop(0.4, PALETTE.solarGold);
    domeG.addColorStop(1, '#583B0E');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(58, 2, 16, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9FB7D1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lower ballast keel & spotlight pod
    ctx.fillStyle = '#0D1520';
    ctx.strokeStyle = '#4C647E';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-44, 30, 78, 10);
    ctx.strokeRect(-44, 30, 78, 10);

    ctx.restore();
  }

  /**
   * Renders the 1200x720 Gameplay Chamber layered deep-ocean ruins environment.
   * Carefully maintains controlled contrast so beams, mirrors, receivers, and player pop cleanly.
   */
  drawChamberEnvironment(ctx, state) {
    const t = state.gameTime;
    const highQ = state.settings.quality !== 'BALANCED';
    const px = ((state.player.x / WORLD_W) - 0.5) * 22;
    const py = ((state.player.y / WORLD_H) - 0.5) * 12;

    // Layer 1: Deep ocean chamber gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    skyGrad.addColorStop(0, '#091B2D');
    skyGrad.addColorStop(0.45, '#050F1B');
    skyGrad.addColorStop(1, '#02050A');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Layer 2: Distant ancient sunken arches & monoliths (slow parallax)
    ctx.save();
    ctx.fillStyle = 'rgba(5, 13, 23, 0.85)';
    const archPositions = [180, 580, 960];
    for (let i = 0; i < archPositions.length; i++) {
      const ax = archPositions[i] - px * 0.35;
      const ay = 420 - py * 0.25;
      ctx.fillRect(ax - 70, ay - 210, 26, 360);
      ctx.fillRect(ax + 44, ay - 210, 26, 360);
      ctx.fillRect(ax - 78, ay - 224, 156, 22);
    }

    // Layer 3: Background geological ridge & ancient catoptric ruins (mid parallax)
    ctx.fillStyle = '#040B13';
    ctx.beginPath();
    ctx.moveTo(-40, WORLD_H);
    ctx.lineTo(90 - px * 0.65, 535 - py * 0.4);
    ctx.lineTo(250 - px * 0.65, 590 - py * 0.4);
    ctx.lineTo(470 - px * 0.65, 505 - py * 0.4);
    ctx.lineTo(740 - px * 0.65, 575 - py * 0.4);
    ctx.lineTo(980 - px * 0.65, 495 - py * 0.4);
    ctx.lineTo(WORLD_W + 40, 550 - py * 0.4);
    ctx.lineTo(WORLD_W + 40, WORLD_H);
    ctx.closePath();
    ctx.fill();

    // Submerged machinery conduits & ancient stone-metal pillars along chamber edges
    ctx.strokeStyle = 'rgba(79, 209, 197, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 668 - py * 0.5);
    ctx.lineTo(WORLD_W, 668 - py * 0.5);
    ctx.stroke();

    for (let x = 140; x < WORLD_W; x += 260) {
      const rx = x - px * 0.55;
      ctx.fillStyle = 'rgba(10, 22, 36, 0.55)';
      ctx.fillRect(rx - 14, 0, 28, 720);
      ctx.strokeStyle = 'rgba(130, 165, 200, 0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx - 14, 0, 28, 720);
    }

    // Subtle calibration reticle ticks on edges (replaces flat prototype grid)
    ctx.strokeStyle = 'rgba(130, 165, 200, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 100; x < WORLD_W; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 8);
      ctx.moveTo(x, WORLD_H - 8);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    for (let y = 100; y < WORLD_H; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(8, y);
      ctx.moveTo(WORLD_W - 8, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }

    // Layer 4: Subtle suspended debris
    if (highQ) {
      for (const d of this.debris) {
        const dx = ((d.x + t * d.speed) % 1) * WORLD_W;
        const dy = (d.y * WORLD_H + Math.sin(t * 0.8 + d.phase) * 8);
        ctx.fillStyle = `rgba(160, 195, 225, ${d.alpha})`;
        ctx.fillRect(dx, dy, d.w, d.h);
      }
    }

    // Layer 5: Volumetric surface light shafts from sun aperture & skylight
    const sunX = state.sun ? state.sun.x : 260;
    const sway = Math.sin(t * 0.45) * 14;
    const rayGrad = ctx.createLinearGradient(sunX, 0, sunX + 120 + sway, 520);
    rayGrad.addColorStop(0, 'rgba(245, 196, 81, 0.16)');
    rayGrad.addColorStop(0.55, 'rgba(79, 209, 197, 0.04)');
    rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(sunX - 42, 0);
    ctx.lineTo(sunX + 42, 0);
    ctx.lineTo(sunX + 210 + sway, 540);
    ctx.lineTo(sunX - 125 + sway, 540);
    ctx.closePath();
    ctx.fill();

    // Secondary ambient cyan light shaft
    const cShaftX = WORLD_W * 0.72 + Math.sin(t * 0.25 + 1.2) * 20;
    const cGrad = ctx.createLinearGradient(cShaftX, 0, cShaftX + 90, 480);
    cGrad.addColorStop(0, 'rgba(79, 209, 197, 0.06)');
    cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(cShaftX - 30, 0);
    ctx.lineTo(cShaftX + 30, 0);
    ctx.lineTo(cShaftX + 140, 480);
    ctx.lineTo(cShaftX - 70, 480);
    ctx.closePath();
    ctx.fill();

    // Subtle sonar sweep pulse
    const sonarT = (t * 0.22) % 1;
    ctx.strokeStyle = `rgba(79, 209, 197, ${(1 - sonarT) * 0.085})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(WORLD_W * 0.5, WORLD_H * 0.55, sonarT * 540, 0, Math.PI * 2);
    ctx.stroke();

    // Level 20 Finale Activation Lighting!
    if (state.level === 20 && state.mode === GameState.LEVEL_COMPLETE) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.5);
      const finaleGlow = ctx.createRadialGradient(840, 210, 12, 840, 210, 520);
      finaleGlow.addColorStop(0, `rgba(255, 242, 198, ${0.38 + pulse * 0.14})`);
      finaleGlow.addColorStop(0.4, 'rgba(245, 196, 81, 0.20)');
      finaleGlow.addColorStop(1, 'rgba(245, 196, 81, 0)');
      ctx.fillStyle = finaleGlow;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Awakened golden structural conduits across chamber
      ctx.strokeStyle = `rgba(245, 196, 81, ${0.28 + pulse * 0.2})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(840, 210, 80 + pulse * 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
