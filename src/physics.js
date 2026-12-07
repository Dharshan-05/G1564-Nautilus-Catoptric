import { WORLD_W, WORLD_H } from './state.js';

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Updates moving mirrors, moving obstacles, moving receivers, and underwater currents.
 */
export function updateWorldMotion(state, dt) {
  const t = state.levelTime;

  for (const m of state.mirrors) {
    if (m.autoRotateSpeed) {
      m.angle = normalizeAngle(m.angle + m.autoRotateSpeed * dt);
    }
    if (m.movePath) {
      const mp = m.movePath;
      const osc = Math.sin(t * (mp.speed || 1) + (mp.phase || 0));
      m.x = m.baseX + (mp.dx || 0) * osc;
      m.y = m.baseY + (mp.dy || 0) * osc;
    }
  }

  for (const obs of state.obstacles) {
    if (obs.movePath) {
      const mp = obs.movePath;
      const osc = Math.sin(t * (mp.speed || 1) + (mp.phase || 0));
      obs.x = obs.baseX + (mp.dx || 0) * osc;
      obs.y = obs.baseY + (mp.dy || 0) * osc;
    }
  }

  for (const rec of state.receivers) {
    if (rec.movePath) {
      const mp = rec.movePath;
      const osc = Math.sin(t * (mp.speed || 1) + (mp.phase || 0));
      rec.x = rec.baseX + (mp.dx || 0) * osc;
      rec.y = rec.baseY + (mp.dy || 0) * osc;
    }
  }
}

/**
 * Updates player submersible movement, underwater currents, dash & collision,
 * proximity detection to interactable mirrors, and mirror rotation.
 */
export function updatePlayerAndMirrors(state, input, dt, audio) {
  const p = state.player;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.dashTimer = Math.max(0, p.dashTimer - dt);

  let ax = input.moveX;
  let ay = input.moveY;
  const mag = Math.hypot(ax, ay);
  if (mag > 1) {
    ax /= mag;
    ay /= mag;
  }

  // Handle Dash burst (Space / Mobile Dash button)
  if (input.dashPressed && p.dashCooldown <= 0 && state.energy >= state.energyDashCost && mag > 0.1) {
    state.energy = Math.max(0, state.energy - state.energyDashCost);
    p.dashTimer = 0.22;
    p.dashCooldown = 0.55;
    p.vx += ax * 460;
    p.vy += ay * 460;
    audio.playDash();
  }

  // Movement speed reduced slightly if battery completely depleted
  const lowPowerMul = state.energy <= 0 ? 0.58 : 1.0;
  const accel = (p.dashTimer > 0 ? 1850 : 1240) * lowPowerMul;
  p.vx += ax * accel * dt;
  p.vy += ay * accel * dt;

  // Apply underwater current zones (Level 13+)
  for (const cur of state.currents) {
    if (p.x >= cur.x && p.x <= cur.x + cur.w && p.y >= cur.y && p.y <= cur.y + cur.h) {
      p.vx += cur.fx * dt;
      p.vy += cur.fy * dt;
    }
  }

  // Hydrodynamic water drag
  const drag = p.dashTimer > 0 ? 3.2 : 5.6;
  p.vx *= Math.exp(-drag * dt);
  p.vy *= Math.exp(-drag * dt);

  const maxSpeed = p.dashTimer > 0 ? 540 : 275 * lowPowerMul;
  const spd = Math.hypot(p.vx, p.vy);
  if (spd > maxSpeed) {
    p.vx = (p.vx / spd) * maxSpeed;
    p.vy = (p.vy / spd) * maxSpeed;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Tilt-driven chamber attitude
  p.tilt = lerp(p.tilt, clamp(p.vx / 260, -1, 1) * 0.24, dt * 8);
  if (Math.abs(ax) > 0.15) {
    p.facing = ax > 0 ? 1 : -1;
  }

  // Resolve boundary & obstacle collisions
  const margin = p.radius + 10;
  p.x = clamp(p.x, margin, WORLD_W - margin);
  p.y = clamp(p.y, margin + 46, WORLD_H - margin);

  for (const obs of state.obstacles) {
    if (obs.active === false) continue;
    const hit = resolveCircleRect(p, obs);
    if (hit && spd > 95) {
      audio.playCollision(spd);
    }
  }

  // Find nearest interactable mirror within proximity range
  let nearest = null;
  let bestDist = Infinity;
  const interactRange = 132;
  for (const m of state.mirrors) {
    if (m.fixed || m.autoRotateSpeed) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d <= interactRange && d < bestDist) {
      bestDist = d;
      nearest = m;
    }
  }

  p.nearestMirrorId = nearest ? nearest.id : null;
  p.nearestMirrorDist = bestDist;

  // Rotate nearest mirror via Q/E or mobile rotate buttons, or pointer drag aiming
  if (nearest) {
    if (input.rotateAxis !== 0) {
      const rotSpeed = input.fine ? 36 : 86;
      const nextAngle = nearest.angle + input.rotateAxis * rotSpeed * dt;
      applyMirrorAngle(nearest, nextAngle);
      audio.playMirrorRotateLoop();
    } else if (input.pointerAimMirror && input.pointerAimMirror.id === nearest.id) {
      const targetAngle = (Math.atan2(input.pointerAimMirror.y - nearest.y, input.pointerAimMirror.x - nearest.x) * 180) / Math.PI;
      applyMirrorAngle(nearest, targetAngle);
      audio.playMirrorRotateLoop();
    }
  }
}

export function applyMirrorAngle(mirror, rawAngle) {
  let a = normalizeAngle(rawAngle);
  if (typeof mirror.minAngle === 'number' && typeof mirror.maxAngle === 'number') {
    a = clamp(a, mirror.minAngle, mirror.maxAngle);
  }
  mirror.angle = a;
}

function normalizeAngle(deg) {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  return a;
}

function resolveCircleRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) return false;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = circle.radius - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    circle.x += nx * overlap;
    circle.y += ny * overlap;
    const vn = circle.vx * nx + circle.vy * ny;
    if (vn < 0) {
      circle.vx -= 1.2 * vn * nx;
      circle.vy -= 1.2 * vn * ny;
    }
  } else {
    circle.y = rect.y - circle.radius;
    circle.vy = Math.min(0, circle.vy);
  }
  return true;
}

/**
 * Updates Energy consumption/regeneration and Abyssal Depth / Crush hazards.
 */
export function updateEnergyAndDepth(state, input, dt, audio) {
  // 1. Predictable Energy management
  const moveEffort = Math.min(1, Math.hypot(input.moveX, input.moveY));
  const drain = moveEffort * state.energyDrainMove * dt;
  const regen = state.energyRegen * dt;
  state.energy = clamp(state.energy - drain + regen, 0, state.maxEnergy);
  state.energyLowWarning = state.energy <= 22;

  if (state.energy <= 0 && state.failOnEmptyEnergy) {
    state.failReason = 'ENERGY DEPLETED';
    return 'LOSE';
  }

  // 2. Depth calculation mapped directly from submersible vertical position
  const d = state.depth;
  const yNorm = clamp(state.player.y / WORLD_H, 0, 1);
  d.current = d.baseDepth + yNorm * d.depthSpan;

  if (d.current >= d.crushDepth) {
    d.zone = 'CRUSH';
    d.hullIntegrity = Math.max(0, d.hullIntegrity - 48 * dt);
  } else if (d.current >= d.critMax) {
    d.zone = 'CRITICAL';
    d.hullIntegrity = Math.max(0, d.hullIntegrity - 26 * dt);
  } else if (d.current >= d.warnMax) {
    d.zone = 'WARNING';
    d.hullIntegrity = Math.min(100, d.hullIntegrity + 8 * dt);
  } else {
    d.zone = 'SAFE';
    d.hullIntegrity = Math.min(100, d.hullIntegrity + 18 * dt);
  }

  // Subtle depth shake in critical/crush zones
  if (state.settings.screenShake) {
    const shakeTarget =
      d.zone === 'CRUSH' ? 5.5 : d.zone === 'CRITICAL' ? 2.5 : state.player.dashTimer > 0 ? 1.8 : 0;
    state.ui.shakeAmp = lerp(state.ui.shakeAmp, shakeTarget, dt * 10);
    state.ui.shakeX = (Math.random() * 2 - 1) * state.ui.shakeAmp;
    state.ui.shakeY = (Math.random() * 2 - 1) * state.ui.shakeAmp;
  } else {
    state.ui.shakeX = 0;
    state.ui.shakeY = 0;
  }

  if (d.hullIntegrity <= 0) {
    state.failReason = 'DEPTH LIMIT EXCEEDED';
    audio.playCrushFailure();
    return 'LOSE';
  }

  return 'OK';
}

/**
 * Updates Receiver charging, ordering rules (Level 09+), timed decay windows (Level 12+),
 * decoy hits (Level 17), and checks for Level Completion!
 */
export function updateReceivers(state, dt, audio) {
  let allPrimaryOnline = true;
  let anyPrimary = false;

  // Determine lowest incomplete order index for ordered levels
  let lowestPendingOrder = Infinity;
  for (const r of state.receivers) {
    if (!r.isDecoy && r.charge < 100) {
      const ord = r.order || 1;
      if (ord < lowestPendingOrder) lowestPendingOrder = ord;
    }
  }

  for (const r of state.receivers) {
    if (r.isDecoy) {
      if (r.isReceiving) {
        r.state = 'DECOY_TRIPPED';
        r.charge = Math.min(100, r.charge + 55 * dt);
        state.energy = Math.max(0, state.energy - 12 * dt);
        state.ui.toastText = 'DECOY RECEIVER — REROUTE BEAM';
        state.ui.toastTimer = 0.6;
        audio.playWarningBeep();
      } else {
        r.state = 'DECOY';
        r.charge = Math.max(0, r.charge - 35 * dt);
      }
      continue;
    }

    anyPrimary = true;
    const ord = r.order || 1;
    const orderLocked = ord > lowestPendingOrder && r.charge < 100;

    if (r.charge >= 100 && !r.timedDecay) {
      r.state = 'ONLINE';
      continue;
    }

    if (orderLocked) {
      r.state = 'LOCKED';
      allPrimaryOnline = false;
      continue;
    }

    if (r.isReceiving) {
      const prevCharge = r.charge;
      const rate = r.chargeRate || 50;
      r.charge = Math.min(100, r.charge + rate * dt);
      r.state = r.charge >= 100 ? 'ONLINE' : 'CHARGING';

      if (prevCharge < 100 && r.charge >= 100) {
        state.ui.flashGold = 0.65;
        audio.playReceiverOnline();
      } else {
        audio.playReceiverCharging(r.charge / 100);
      }
    } else {
      if (r.timedDecay && r.charge > 0 && r.charge < 100) {
        r.charge = Math.max(0, r.charge - (r.decayRate || 18) * dt);
      } else if (r.timedDecay && r.charge >= 100) {
        // On timed multi-receiver levels, online receivers slowly lose lock only if marked volatile
        if (r.volatile) {
          r.charge = Math.max(0, r.charge - (r.decayRate || 9) * dt);
        }
      }
      r.state = r.charge >= 100 ? 'ONLINE' : 'INACTIVE';
    }

    if (r.charge < 100) {
      allPrimaryOnline = false;
    }
  }

  return anyPrimary && allPrimaryOnline;
}
