import { WORLD_W, WORLD_H } from './state.js';

/**
 * Exact 2D Optical Ray-Tracing Engine for G1564 — NAUTILUS CATOPTRIC.
 * Computes real ray intersections with:
 *   - Parabolic / planar catoptric mirrors & beam splitters
 *   - Solar receivers (and decoy receivers)
 *   - Solid rock/bulkhead obstacles
 *   - Playable chamber boundaries
 */

const MAX_BOUNCES = 16;
const MAX_RAYS = 24;
const EPS = 2.0;

export function traceSolarBeams(state) {
  const segments = [];
  const contacts = [];

  // Reset per-frame hit flags
  for (const m of state.mirrors) {
    m.isLit = false;
  }
  for (const r of state.receivers) {
    r.isReceiving = false;
  }

  const sunRad = (state.sun.angle * Math.PI) / 180;
  const queue = [
    {
      ox: state.sun.x,
      oy: state.sun.y,
      dx: Math.cos(sunRad),
      dy: Math.sin(sunRad),
      depth: 0,
      intensity: state.sun.power || 1.0,
      ignoreId: null,
    },
  ];

  let raysProcessed = 0;

  while (queue.length > 0 && raysProcessed < MAX_RAYS) {
    const ray = queue.shift();
    raysProcessed += 1;

    if (ray.depth > MAX_BOUNCES || ray.intensity < 0.15) continue;

    let bestT = Infinity;
    let bestHit = null;

    // 1. Test chamber bounds (0..WORLD_W, 0..WORLD_H)
    const boundT = intersectRayBounds(ray.ox, ray.oy, ray.dx, ray.dy, WORLD_W, WORLD_H);
    if (boundT !== null && boundT > EPS && boundT < bestT) {
      bestT = boundT;
      bestHit = { kind: 'BOUNDS', id: 'bounds', t: boundT };
    }

    // 2. Test solid obstacles (axis-aligned rectangles)
    for (const obs of state.obstacles) {
      if (obs.active === false) continue;
      const t = intersectRayRect(ray.ox, ray.oy, ray.dx, ray.dy, obs.x, obs.y, obs.w, obs.h);
      if (t !== null && t > EPS && t < bestT) {
        bestT = t;
        bestHit = { kind: 'OBSTACLE', id: obs.id, obj: obs, t };
      }
    }

    // 3. Test receivers (circles)
    for (const rec of state.receivers) {
      const t = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, rec.x, rec.y, rec.radius);
      if (t !== null && t > EPS && t < bestT) {
        bestT = t;
        bestHit = { kind: 'RECEIVER', id: rec.id, obj: rec, t };
      }
    }

    // 4. Test mirrors & splitters (segments)
    for (const m of state.mirrors) {
      if (ray.ignoreId === m.id) continue;
      const rad = (m.angle * Math.PI) / 180;
      const tx = Math.cos(rad);
      const ty = Math.sin(rad);
      const half = m.halfLen || 42;
      const x1 = m.x - tx * half;
      const y1 = m.y - ty * half;
      const x2 = m.x + tx * half;
      const y2 = m.y + ty * half;

      const t = intersectRaySegment(ray.ox, ray.oy, ray.dx, ray.dy, x1, y1, x2, y2);
      if (t !== null && t > EPS && t < bestT) {
        bestT = t;
        bestHit = { kind: 'MIRROR', id: m.id, obj: m, t, tx, ty };
      }
    }

    if (!bestHit) continue;

    const hx = ray.ox + ray.dx * bestHit.t;
    const hy = ray.oy + ray.dy * bestHit.t;

    segments.push({
      x1: ray.ox,
      y1: ray.oy,
      x2: hx,
      y2: hy,
      intensity: ray.intensity,
      hitKind: bestHit.kind,
    });

    if (bestHit.kind === 'MIRROR') {
      const m = bestHit.obj;
      m.isLit = true;

      // Mirror surface normal
      let nx = -bestHit.ty;
      let ny = bestHit.tx;
      const dot = ray.dx * nx + ray.dy * ny;
      if (dot > 0) {
        nx = -nx;
        ny = -ny;
      }

      const dDotN = ray.dx * nx + ray.dy * ny;
      const rx = ray.dx - 2 * dDotN * nx;
      const ry = ray.dy - 2 * dDotN * ny;
      const len = Math.hypot(rx, ry) || 1;

      contacts.push({ x: hx, y: hy, kind: m.type === 'splitter' ? 'SPLITTER' : 'MIRROR', nx, ny });

      if (m.type === 'splitter') {
        // Reflect AND transmit straight through
        queue.push({
          ox: hx,
          oy: hy,
          dx: rx / len,
          dy: ry / len,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.84,
          ignoreId: m.id,
        });
        queue.push({
          ox: hx,
          oy: hy,
          dx: ray.dx,
          dy: ray.dy,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.84,
          ignoreId: m.id,
        });
      } else {
        queue.push({
          ox: hx,
          oy: hy,
          dx: rx / len,
          dy: ry / len,
          depth: ray.depth + 1,
          intensity: ray.intensity * 0.96,
          ignoreId: m.id,
        });
      }
    } else if (bestHit.kind === 'RECEIVER') {
      const rec = bestHit.obj;
      rec.isReceiving = true;
      contacts.push({ x: hx, y: hy, kind: rec.isDecoy ? 'DECOY' : 'RECEIVER', nx: -ray.dx, ny: -ray.dy });
    } else if (bestHit.kind === 'OBSTACLE') {
      contacts.push({ x: hx, y: hy, kind: 'OBSTACLE', nx: -ray.dx, ny: -ray.dy });
    }
  }

  state.beamSegments = segments;
  state.beamContacts = contacts;
}

function intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > EPS && u >= 0 && u <= 1) return t;
  return null;
}

function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) * 0.5;
  const t2 = (-b + sqrtD) * 0.5;
  if (t1 > EPS) return t1;
  if (t2 > EPS) return t2;
  return null;
}

function intersectRayRect(ox, oy, dx, dy, rx, ry, rw, rh) {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) > 1e-8) {
    const tx1 = (rx - ox) / dx;
    const tx2 = (rx + rw - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  } else if (ox < rx || ox > rx + rw) {
    return null;
  }

  if (Math.abs(dy) > 1e-8) {
    const ty1 = (ry - oy) / dy;
    const ty2 = (ry + rh - oy) / dy;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  } else if (oy < ry || oy > ry + rh) {
    return null;
  }

  if (tmax >= Math.max(EPS, tmin)) {
    return tmin > EPS ? tmin : tmax > EPS ? tmax : null;
  }
  return null;
}

function intersectRayBounds(ox, oy, dx, dy, w, h) {
  let best = Infinity;
  if (dx > 1e-6) best = Math.min(best, (w - ox) / dx);
  else if (dx < -1e-6) best = Math.min(best, (0 - ox) / dx);
  if (dy > 1e-6) best = Math.min(best, (h - oy) / dy);
  else if (dy < -1e-6) best = Math.min(best, (0 - oy) / dy);
  return best < Infinity && best > EPS ? best : null;
}
