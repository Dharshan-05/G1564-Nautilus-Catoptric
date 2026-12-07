import { WORLD_W, WORLD_H, PALETTE, GameState } from './state.js';

/**
 * Pooled Underwater Particle System (60 FPS, zero GC churn):
 * - Drifting abyssal marine snow & bioluminescent motes
 * - Subtle rising micro-bubbles
 * - Submersible propulsion wake & dash burst particles
 * - Optical beam reflection & receiver contact sparks
 */
export class AbyssalParticles {
  constructor() {
    this.moteCount = 72;
    this.motes = Array.from({ length: this.moteCount }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      vy: -(6 + Math.random() * 14),
      vx: (Math.random() - 0.5) * 10,
      size: 1.0 + Math.random() * 1.9,
      alpha: 0.12 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      bio: Math.random() < 0.28,
    }));

    this.bubbleCount = 24;
    this.bubbles = Array.from({ length: this.bubbleCount }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      vy: -(18 + Math.random() * 24),
      r: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.18,
    }));

    this.sparkCount = 88;
    this.sparks = Array.from({ length: this.sparkCount }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: PALETTE.solarGold,
      size: 2,
    }));
    this.cursor = 0;
  }

  emit(x, y, count, color = PALETTE.solarWarm, speed = 95) {
    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.cursor];
      this.cursor = (this.cursor + 1) % this.sparkCount;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.7);
      s.active = true;
      s.x = x;
      s.y = y;
      s.vx = Math.cos(a) * spd;
      s.vy = Math.sin(a) * spd;
      s.maxLife = 0.22 + Math.random() * 0.30;
      s.life = s.maxLife;
      s.color = color;
      s.size = 1.4 + Math.random() * 1.9;
    }
  }

  update(state, dt) {
    for (let i = 0; i < this.moteCount; i++) {
      const m = this.motes[i];
      m.phase += dt * 1.4;
      m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = WORLD_H + 10;
        m.x = Math.random() * WORLD_W;
      }
      if (m.x < -10) m.x = WORLD_W + 10;
      if (m.x > WORLD_W + 10) m.x = -10;
    }

    for (let i = 0; i < this.bubbleCount; i++) {
      const b = this.bubbles[i];
      b.phase += dt * 2.2;
      b.x += Math.sin(b.phase) * 10 * dt;
      b.y += b.vy * dt;
      if (b.y < -10) {
        b.y = WORLD_H + 12;
        b.x = Math.random() * WORLD_W;
      }
    }

    if (state.mode === GameState.PLAYING) {
      // Subtle contact sparks on lit mirrors & receiving nodes
      if (Math.random() < 0.5) {
        for (const c of state.beamContacts) {
          if (Math.random() < 0.32) {
            const col = c.kind === 'DECOY' ? PALETTE.dangerRed : c.kind === 'SPLITTER' ? PALETTE.cyanSubtle : PALETTE.solarWarm;
            this.emit(c.x, c.y, 1, col, 78);
          }
        }
      }

      // Submersible thruster & dash propulsion particles
      const p = state.player;
      const spd = Math.hypot(p.vx, p.vy);
      if (p.dashTimer > 0) {
        this.emit(p.x - p.facing * 24, p.y + (Math.random() - 0.5) * 8, 2, PALETTE.solarGold, 110);
      } else if (spd > 65 && Math.random() < 0.38) {
        this.emit(p.x - p.facing * 24, p.y + (Math.random() - 0.5) * 6, 1, PALETTE.cyanSubtle, 42);
      }
    }

    for (let i = 0; i < this.sparkCount; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.exp(-3 * dt);
      s.vy *= Math.exp(-3 * dt);
    }
  }

  render(ctx, state) {
    const highQ = state.settings.quality !== 'BALANCED';
    const moteLimit = highQ ? this.moteCount : Math.floor(this.moteCount * 0.55);

    ctx.save();
    for (let i = 0; i < moteLimit; i++) {
      const m = this.motes[i];
      const pulse = 0.65 + 0.35 * Math.sin(m.phase * 1.6);
      ctx.fillStyle = m.bio ? PALETTE.cyanSubtle : '#9FB6CC';
      ctx.globalAlpha = m.alpha * pulse;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (highQ) {
      ctx.strokeStyle = 'rgba(175, 220, 245, 0.45)';
      ctx.lineWidth = 1;
      for (let i = 0; i < this.bubbleCount; i++) {
        const b = this.bubbles[i];
        ctx.globalAlpha = b.alpha;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (let i = 0; i < this.sparkCount; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
