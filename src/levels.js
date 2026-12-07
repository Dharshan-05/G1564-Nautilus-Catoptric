// 20-Level Progression Configuration for G1564 — NAUTILUS CATOPTRIC

function m(id, x, y, angle, opts = {}) {
  return {
    id,
    x,
    y,
    baseX: x,
    baseY: y,
    angle,
    halfLen: opts.halfLen || 42,
    fixed: Boolean(opts.fixed),
    type: opts.type || 'mirror', // 'mirror' | 'splitter'
    autoRotateSpeed: opts.autoRotateSpeed || 0,
    movePath: opts.movePath || null,
    minAngle: typeof opts.minAngle === 'number' ? opts.minAngle : null,
    maxAngle: typeof opts.maxAngle === 'number' ? opts.maxAngle : null,
    isLit: false,
    solutionAngle: typeof opts.sol === 'number' ? opts.sol : angle,
  };
}

function rec(id, x, y, opts = {}) {
  return {
    id,
    x,
    y,
    baseX: x,
    baseY: y,
    radius: opts.radius || 24,
    charge: 0,
    chargeRate: opts.chargeRate || 58,
    decayRate: opts.decayRate || 14,
    timedDecay: Boolean(opts.timedDecay),
    volatile: Boolean(opts.volatile),
    order: opts.order || null,
    isDecoy: Boolean(opts.isDecoy),
    movePath: opts.movePath || null,
    state: opts.isDecoy ? 'DECOY' : 'INACTIVE',
    isReceiving: false,
  };
}

function obs(id, x, y, w, h, opts = {}) {
  return {
    id,
    x,
    y,
    baseX: x,
    baseY: y,
    w,
    h,
    movePath: opts.movePath || null,
    active: true,
  };
}

function cur(x, y, w, h, fx, fy) {
  return { x, y, w, h, fx, fy };
}

export const LEVEL_DEFS = [
  // 01 — FIRST REFLECTION
  {
    id: 1,
    code: '01',
    name: 'FIRST REFLECTION',
    objective: 'Swim near mirrors and rotate [Q/E or Drag] to guide light to the receiver.',
    playerStart: { x: 160, y: 440 },
    sun: { x: 260, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 0, dashCost: 6, regen: 14, failOnEmpty: false },
    depth: { base: 1400, span: 900, safeMax: 2600, warnMax: 2900, critMax: 3200, crush: 9999 },
    mirrors: [
      m('M1', 260, 480, 18, { sol: 45 }),
      m('M2', 820, 480, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 820, 210)],
    obstacles: [obs('O1', 490, 120, 48, 250)],
    currents: [],
  },

  // 02 — SECOND NODE
  {
    id: 2,
    code: '02',
    name: 'SECOND NODE',
    objective: 'Chain three catoptric nodes around the trench bulkhead.',
    playerStart: { x: 160, y: 240 },
    sun: { x: 240, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 0.6, dashCost: 12, regen: 5, failOnEmpty: false },
    depth: { base: 1600, span: 1100, safeMax: 2800, warnMax: 3100, critMax: 3400, crush: 9999 },
    mirrors: [
      m('M1', 240, 230, 45, { fixed: true, sol: 45 }),
      m('M2', 600, 230, 15, { sol: 45 }),
      m('M3', 600, 540, 10, { sol: 45 }),
    ],
    receivers: [rec('R1', 980, 540)],
    obstacles: [obs('O1', 740, 150, 52, 290)],
    currents: [],
  },

  // 03 — THREE NODE CHAMBER
  {
    id: 3,
    code: '03',
    name: 'THREE NODE CHAMBER',
    objective: 'Align all three rotatable mirrors through the zig-zag optical corridor.',
    playerStart: { x: 140, y: 540 },
    sun: { x: 210, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 0.8, dashCost: 12, regen: 4, failOnEmpty: false },
    depth: { base: 1750, span: 1150, safeMax: 2950, warnMax: 3250, critMax: 3500, crush: 9999 },
    mirrors: [
      m('M1', 210, 540, 20, { sol: 45 }),
      m('M2', 560, 540, -15, { sol: -45 }),
      m('M3', 560, 200, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 990, 200)],
    obstacles: [
      obs('O1', 360, 100, 48, 340),
      obs('O2', 750, 310, 48, 340),
    ],
    currents: [],
  },

  // 04 — MOVING RECEIVER
  {
    id: 4,
    code: '04',
    name: 'MOVING RECEIVER',
    objective: 'Align the reflector chain to intercept the oscillating receiver.',
    playerStart: { x: 160, y: 480 },
    sun: { x: 240, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 0.8, dashCost: 12, regen: 4, failOnEmpty: false },
    depth: { base: 1850, span: 1150, safeMax: 3050, warnMax: 3350, critMax: 3600, crush: 9999 },
    mirrors: [
      m('M1', 240, 500, 12, { sol: 45 }),
      m('M2', 880, 500, -12, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 880, 210, {
        chargeRate: 78,
        movePath: { dx: 70, dy: 0, speed: 1.2 },
      }),
    ],
    obstacles: [obs('O1', 500, 120, 52, 280)],
    currents: [],
  },

  // 05 — LIMITED ENERGY
  {
    id: 5,
    code: '05',
    name: 'LIMITED ENERGY',
    objective: 'Conserve battery power — zero recharge. Avoid unnecessary dashing.',
    playerStart: { x: 150, y: 220 },
    sun: { x: 230, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 3.4, dashCost: 22, regen: 0, failOnEmpty: true },
    depth: { base: 1950, span: 1100, safeMax: 3100, warnMax: 3400, critMax: 3700, crush: 9999 },
    mirrors: [
      m('M1', 230, 220, 12, { sol: 45 }),
      m('M2', 640, 220, 15, { sol: 45 }),
      m('M3', 640, 540, 18, { sol: 45 }),
    ],
    receivers: [rec('R1', 1000, 540)],
    obstacles: [
      obs('O1', 410, 320, 50, 310),
      obs('O2', 810, 130, 50, 310),
    ],
    currents: [],
  },

  // 06 — DEPTH WARNING
  {
    id: 6,
    code: '06',
    name: 'DEPTH WARNING',
    objective: 'Dive carefully to align the deep mirror without exceeding crush depth.',
    playerStart: { x: 160, y: 220 },
    sun: { x: 250, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.2, dashCost: 14, regen: 3.2, failOnEmpty: false },
    depth: { base: 2000, span: 1600, safeMax: 2950, warnMax: 3150, critMax: 3320, crush: 3460 },
    mirrors: [
      m('M1', 250, 240, 45, { fixed: true, sol: 45 }),
      m('M2', 560, 240, 18, { sol: 45 }),
      m('M3', 560, 585, 10, { sol: 45 }),
      m('M4', 960, 585, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 960, 220)],
    obstacles: [obs('O1', 740, 200, 54, 290)],
    currents: [],
  },

  // 07 — MOVING MIRROR
  {
    id: 7,
    code: '07',
    name: 'MOVING MIRROR',
    objective: 'Time your alignment with the oscillating deep-sea gimbal mirror.',
    playerStart: { x: 160, y: 460 },
    sun: { x: 240, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.0, dashCost: 14, regen: 3.5, failOnEmpty: false },
    depth: { base: 2100, span: 1500, safeMax: 3050, warnMax: 3280, critMax: 3460, crush: 3600 },
    mirrors: [
      m('M1', 240, 480, 10, { sol: 45 }),
      m('M2', 640, 480, -18, { movePath: { dx: 0, dy: 70, speed: 1.3 }, sol: -45 }),
      m('M3', 640, 200, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 1000, 200, { chargeRate: 95 })],
    obstacles: [obs('O1', 420, 120, 48, 270)],
    currents: [],
  },

  // 08 — MOVING HAZARDS
  {
    id: 8,
    code: '08',
    name: 'MOVING HAZARDS',
    objective: 'Avoid moving hydraulic gates and route the beam through the timing window.',
    playerStart: { x: 160, y: 240 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.2, dashCost: 14, regen: 3.0, failOnEmpty: false },
    depth: { base: 2150, span: 1500, safeMax: 3100, warnMax: 3320, critMax: 3500, crush: 3650 },
    mirrors: [
      m('M1', 220, 260, 15, { sol: 45 }),
      m('M2', 740, 260, 12, { sol: 45 }),
      m('M3', 740, 520, 12, { sol: 45 }),
    ],
    receivers: [rec('R1', 1020, 520, { chargeRate: 85 })],
    obstacles: [
      obs('O1', 470, 220, 44, 150, { movePath: { dx: 0, dy: 140, speed: 1.5 } }),
      obs('O2', 880, 160, 44, 240),
    ],
    currents: [],
  },

  // 09 — MULTIPLE RECEIVERS (Ordered #1 then #2)
  {
    id: 9,
    code: '09',
    name: 'MULTIPLE RECEIVERS',
    objective: 'Activate Receiver #1 first, then re-aim M2 to charge Receiver #2.',
    playerStart: { x: 170, y: 390 },
    sun: { x: 240, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.2, dashCost: 14, regen: 3.2, failOnEmpty: false },
    depth: { base: 2200, span: 1500, safeMax: 3150, warnMax: 3380, critMax: 3560, crush: 3720 },
    mirrors: [
      m('M1', 240, 390, 45, { fixed: true, sol: 45 }),
      m('M2', 610, 390, -10, { sol: -45 }),
      m('M3', 610, 200, -45, { fixed: true, sol: -45 }),
      m('M4', 610, 560, 45, { fixed: true, sol: 45 }),
    ],
    receivers: [
      rec('R1', 980, 200, { order: 1, chargeRate: 65 }),
      rec('R2', 980, 560, { order: 2, chargeRate: 65 }),
    ],
    obstacles: [obs('O1', 790, 330, 52, 120)],
    currents: [],
  },

  // 10 — MIDPOINT CHALLENGE
  {
    id: 10,
    code: '10',
    name: 'MIDPOINT CHALLENGE',
    objective: 'Combine ordered receivers, moving gate, energy discipline & crush depth.',
    playerStart: { x: 150, y: 260 },
    sun: { x: 210, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 2.0, dashCost: 16, regen: 1.2, failOnEmpty: true },
    depth: { base: 2250, span: 1550, safeMax: 3150, warnMax: 3380, critMax: 3550, crush: 3690 },
    mirrors: [
      m('M1', 210, 380, 12, { sol: 45 }),
      m('M2', 620, 380, -15, { sol: -45 }),
      m('M3', 620, 190, -10, { sol: -45 }),
      m('M4', 620, 570, 12, { sol: 45 }),
    ],
    receivers: [
      rec('R1', 1000, 190, { order: 1, chargeRate: 75 }),
      rec('R2', 1000, 570, { order: 2, chargeRate: 75 }),
    ],
    obstacles: [
      obs('O1', 420, 290, 42, 180, { movePath: { dx: 0, dy: 110, speed: 1.4 } }),
      obs('O2', 800, 320, 48, 140),
    ],
    currents: [],
  },

  // 11 — BEAM SPLIT
  {
    id: 11,
    code: '11',
    name: 'BEAM SPLIT',
    objective: 'Route the solar beam through the cyan prism splitter to power both nodes.',
    playerStart: { x: 160, y: 380 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.2, dashCost: 14, regen: 2.8, failOnEmpty: false },
    depth: { base: 2300, span: 1500, safeMax: 3250, warnMax: 3480, critMax: 3640, crush: 3780 },
    mirrors: [
      m('M1', 220, 380, 15, { sol: 45 }),
      m('S1', 580, 380, -45, { type: 'splitter', fixed: true, sol: -45 }),
      m('M2', 580, 180, -12, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 990, 380, { chargeRate: 56 }),
      rec('R2', 990, 180, { chargeRate: 56 }),
    ],
    obstacles: [obs('O1', 390, 110, 46, 180)],
    currents: [],
  },

  // 12 — TIMED RECEIVER
  {
    id: 12,
    code: '12',
    name: 'TIMED RECEIVER',
    objective: 'Lock both timed receivers using the splitter before charge decays.',
    playerStart: { x: 150, y: 500 },
    sun: { x: 210, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.4, dashCost: 14, regen: 2.5, failOnEmpty: false },
    depth: { base: 2350, span: 1500, safeMax: 3280, warnMax: 3500, critMax: 3680, crush: 3820 },
    mirrors: [
      m('M1', 210, 500, 14, { sol: 45 }),
      m('S1', 560, 500, -15, { type: 'splitter', sol: -45 }),
      m('M2', 560, 210, -18, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 990, 500, { timedDecay: true, decayRate: 12, chargeRate: 62 }),
      rec('R2', 990, 210, { timedDecay: true, decayRate: 12, chargeRate: 62 }),
    ],
    obstacles: [obs('O1', 760, 310, 48, 120)],
    currents: [],
  },

  // 13 — CURRENT ZONES
  {
    id: 13,
    code: '13',
    name: 'CURRENT ZONES',
    objective: 'Counteract abyssal currents while aligning the three-mirror chain.',
    playerStart: { x: 150, y: 240 },
    sun: { x: 230, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.4, dashCost: 14, regen: 2.6, failOnEmpty: false },
    depth: { base: 2400, span: 1500, safeMax: 3320, warnMax: 3540, critMax: 3720, crush: 3860 },
    mirrors: [
      m('M1', 230, 250, 10, { sol: 45 }),
      m('M2', 640, 250, 12, { sol: 45 }),
      m('M3', 640, 540, 12, { sol: 45 }),
    ],
    receivers: [rec('R1', 1000, 540)],
    obstacles: [obs('O1', 420, 340, 50, 280)],
    currents: [
      cur(340, 140, 260, 190, -240, 150),
      cur(520, 420, 260, 200, 220, -170),
    ],
  },

  // 14 — PRESSURE CHAMBER
  {
    id: 14,
    code: '14',
    name: 'PRESSURE CHAMBER',
    objective: 'Manage energy, deep currents & hull pressure to align the deep relay.',
    playerStart: { x: 160, y: 240 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 2.1, dashCost: 16, regen: 1.0, failOnEmpty: true },
    depth: { base: 2450, span: 1550, safeMax: 3250, warnMax: 3480, critMax: 3640, crush: 3760 },
    mirrors: [
      m('M1', 220, 230, 45, { fixed: true, sol: 45 }),
      m('M2', 560, 230, 15, { sol: 45 }),
      m('M3', 560, 570, 15, { sol: 45 }),
      m('M4', 960, 570, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 960, 200)],
    obstacles: [obs('O1', 730, 220, 52, 260)],
    currents: [cur(460, 440, 560, 190, -210, 120)],
  },

  // 15 — MULTI-PATH PUZZLE
  {
    id: 15,
    code: '15',
    name: 'MULTI-PATH PUZZLE',
    objective: 'Analyze the chamber layout — bypass the sealed upper shaft via the lower route.',
    playerStart: { x: 160, y: 370 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.6, dashCost: 14, regen: 2.0, failOnEmpty: false },
    depth: { base: 2500, span: 1500, safeMax: 3400, warnMax: 3620, critMax: 3780, crush: 3920 },
    mirrors: [
      m('M1', 220, 220, 12, { sol: 45 }),
      m('M2', 440, 220, 12, { sol: 45 }),
      m('M3', 440, 540, 10, { sol: 45 }),
      m('M4', 980, 540, -15, { sol: -45 }),
    ],
    receivers: [rec('R1', 980, 210)],
    obstacles: [
      obs('O1', 600, 160, 52, 180), // blocks direct upper horizontal route
      obs('O2', 710, 270, 52, 180),
    ],
    currents: [],
  },

  // 16 — LIMITED ROTATION
  {
    id: 16,
    code: '16',
    name: 'LIMITED ROTATION',
    objective: 'Mirrors have mechanical gimbal stops — solve using available angle ranges.',
    playerStart: { x: 160, y: 420 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.5, dashCost: 14, regen: 2.2, failOnEmpty: false },
    depth: { base: 2550, span: 1500, safeMax: 3450, warnMax: 3670, critMax: 3820, crush: 3960 },
    mirrors: [
      m('M1', 220, 480, 22, { minAngle: 15, maxAngle: 75, sol: 45 }),
      m('M2', 620, 480, -25, { minAngle: -75, maxAngle: -10, sol: -45 }),
      m('M3', 620, 190, -20, { minAngle: -70, maxAngle: -10, sol: -45 }),
    ],
    receivers: [rec('R1', 1000, 190)],
    obstacles: [
      obs('O1', 400, 110, 48, 280),
      obs('O2', 800, 280, 48, 280),
    ],
    currents: [],
  },

  // 17 — DECOY SYSTEM
  {
    id: 17,
    code: '17',
    name: 'DECOY SYSTEM',
    objective: 'Avoid the red Decoy node — route the solar beam around to the real receiver.',
    playerStart: { x: 160, y: 360 },
    sun: { x: 220, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 1.6, dashCost: 14, regen: 2.0, failOnEmpty: false },
    depth: { base: 2600, span: 1500, safeMax: 3500, warnMax: 3720, critMax: 3880, crush: 4020 },
    mirrors: [
      m('M1', 220, 220, 45, { fixed: true, sol: 45 }),
      m('M2', 560, 220, 0, { sol: 45 }),
      m('M3', 560, 540, 15, { sol: 45 }),
    ],
    receivers: [
      rec('D1', 960, 220, { isDecoy: true }), // Decoy straight ahead from M2 if left at 0!
      rec('R1', 960, 540, { chargeRate: 62 }),
    ],
    obstacles: [obs('O1', 730, 320, 50, 120)],
    currents: [],
  },

  // 18 — ABYSSAL GAUNTLET
  {
    id: 18,
    code: '18',
    name: 'ABYSSAL GAUNTLET',
    objective: 'Split the beam past the moving gate amidst currents & strict pressure.',
    playerStart: { x: 140, y: 240 },
    sun: { x: 210, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 2.2, dashCost: 16, regen: 1.2, failOnEmpty: true },
    depth: { base: 2650, span: 1550, safeMax: 3480, warnMax: 3700, critMax: 3860, crush: 4000 },
    mirrors: [
      m('M1', 210, 440, 14, { sol: 45 }),
      m('S1', 590, 440, -15, { type: 'splitter', sol: -45 }),
      m('M2', 590, 190, -14, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 1000, 440, { chargeRate: 70 }),
      rec('R2', 1000, 190, { chargeRate: 70 }),
    ],
    obstacles: [
      obs('O1', 410, 340, 42, 160, { movePath: { dx: 0, dy: 105, speed: 1.6 } }),
    ],
    currents: [cur(460, 210, 270, 190, -230, 140)],
  },

  // 19 — FINAL PREPARATION
  {
    id: 19,
    code: '19',
    name: 'FINAL PREPARATION',
    objective: 'Master reflection, depth, current & timing to lock the moving deep receiver.',
    playerStart: { x: 140, y: 240 },
    sun: { x: 210, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 2.3, dashCost: 16, regen: 1.0, failOnEmpty: true },
    depth: { base: 2700, span: 1550, safeMax: 3500, warnMax: 3720, critMax: 3880, crush: 4020 },
    mirrors: [
      m('M1', 210, 230, 12, { sol: 45 }),
      m('M2', 540, 230, 12, { sol: 45 }),
      m('M3', 540, 555, 12, { sol: 45 }),
      m('M4', 940, 555, -15, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 940, 200, {
        chargeRate: 82,
        movePath: { dx: 55, dy: 0, speed: 1.45 },
      }),
    ],
    obstacles: [
      obs('O1', 730, 310, 42, 170, { movePath: { dx: 0, dy: 105, speed: 1.7 } }),
    ],
    currents: [
      cur(320, 140, 260, 180, -240, 150),
      cur(620, 440, 280, 170, 240, -140),
    ],
  },

  // 20 — THE NAUTILUS CORE (Finale!)
  {
    id: 20,
    code: '20',
    name: 'THE NAUTILUS CORE',
    objective: 'Route solar energy through the abyssal catoptric chain to restore the Nautilus Core.',
    playerStart: { x: 140, y: 240 },
    sun: { x: 200, y: 0, angle: 90, power: 1 },
    energy: { start: 100, drainMove: 2.4, dashCost: 16, regen: 1.2, failOnEmpty: true },
    depth: { base: 2800, span: 1600, safeMax: 3620, warnMax: 3840, critMax: 4000, crush: 4140 },
    mirrors: [
      m('M1', 200, 240, 12, { sol: 45 }),
      m('M2', 540, 240, 12, { sol: 45 }),
      m('S1', 540, 535, 10, { type: 'splitter', sol: 45 }),
      m('M3', 840, 535, -14, { sol: -45 }),
    ],
    receivers: [
      rec('R1', 540, 650, { order: 1, chargeRate: 78 }), // Transmitted downward branch from S1!
      rec('R2', 840, 210, { order: 2, chargeRate: 78 }), // Reflected right from S1 -> M3 up to Core R2!
    ],
    obstacles: [
      obs('O1', 350, 310, 40, 150, { movePath: { dx: 0, dy: 110, speed: 1.6 } }),
      obs('O2', 680, 140, 46, 260),
    ],
    currents: [
      cur(420, 410, 300, 170, -250, 130),
      cur(710, 390, 260, 180, 230, -150),
    ],
  },
];

export function getLevelDef(levelNum) {
  const idx = Math.max(1, Math.min(20, Number(levelNum) || 1)) - 1;
  return LEVEL_DEFS[idx];
}

export function loadLevelIntoState(state, levelNum) {
  const def = getLevelDef(levelNum);
  state.level = def.id;
  state.progress.currentLevel = def.id;
  state.levelMeta = def;
  state.levelTime = 0;
  state.objectiveText = def.objective;
  state.failReason = '';
  state.newlyUnlockedLevel = null;
  state.isPerfectClear = false;
  state.isFinaleClear = false;
  state.crushSequence = { active: false, progress: 0 };

  state.player.x = def.playerStart.x;
  state.player.y = def.playerStart.y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.tilt = 0;
  state.player.dashTimer = 0;
  state.player.dashCooldown = 0;
  state.player.nearestMirrorId = null;

  state.sun = { ...def.sun };

  state.energy = def.energy.start;
  state.maxEnergy = 100;
  state.energyDrainMove = def.energy.drainMove;
  state.energyDashCost = def.energy.dashCost;
  state.energyRegen = def.energy.regen;
  state.failOnEmptyEnergy = Boolean(def.energy.failOnEmpty);
  state.energyLowWarning = false;

  state.depth = {
    current: def.depth.base + (def.playerStart.y / 720) * def.depth.span,
    safeMax: def.depth.safeMax,
    warnMax: def.depth.warnMax,
    critMax: def.depth.critMax,
    crushDepth: def.depth.crush,
    baseDepth: def.depth.base,
    depthSpan: def.depth.span,
    zone: 'SAFE',
    hullIntegrity: 100,
  };

  state.mirrors = def.mirrors.map((item) => ({
    ...item,
    movePath: item.movePath ? { ...item.movePath } : null,
  }));
  state.receivers = def.receivers.map((item) => ({
    ...item,
    movePath: item.movePath ? { ...item.movePath } : null,
  }));
  state.obstacles = def.obstacles.map((item) => ({
    ...item,
    movePath: item.movePath ? { ...item.movePath } : null,
  }));
  state.currents = def.currents.map((item) => ({ ...item }));
  state.beamSegments = [];
  state.beamContacts = [];
}
