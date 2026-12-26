// Units, weapons, stages and the arcade route. Numbers live here, behaviour lives in sim.js.
// Distances are metres (a mech is 18 m tall), times are seconds, damage is armour points.

export const TEAM_COST = 6000
export const TIME_LIMIT = 210
export const DOWN_LIMIT = 5                 // Down value that floors a mech and ends the combo

/** How a hit moves the target: stagger < spin < launch < blast. */
const beam = {kind: 'beam', speed: 230, homing: 20, radius: 1.5, react: 'stagger', down: 2, scale: .28, life: 1.8}

export const UNITS = {
  in01: {
    id: 'in01', brand: 'Intel', name: 'Blue Empress', code: 'IN-01', pilot: 'intel', cost: 2500, hp: 660,
    role: 'All-rounder', blurb: 'Rifle, sabre, shield and wing bits. An answer for every range.',
    color: '#4aa3ff', aura: [.25, .6, 1.2], beam: [.45, 1.1, 2.2],
    walk: 21, dash: 82, rise: 36, tank: 100, lock: 150, bladeLength: 12, blade: [.5, 1.3, 2.4],
    stats: {Power: 3, Range: 3, Speed: 3, Armour: 4, Melee: 3},
    main: {name: 'Beam Rifle', ammo: 7, reload: 2.6, wind: .16, recover: .3, dmg: 72, ...beam, muzzle: ['rifleTip'], pose: 'rifle', sound: 'beam'},
    sub: {name: 'Tri-Lance Volley', ammo: 1, reload: 9, wind: .3, recover: .42, root: true, count: 3, fan: 9, dmg: 80, ...beam, speed: 205, radius: 1.9, muzzle: ['rifleTip'], pose: 'rifle', sound: 'heavy'},
    shot: {name: 'Citadel Bits', ammo: 1, reload: 14, wind: .34, recover: .18, type: 'bits', count: 4, dmg: 28, ...beam, speed: 260, down: 1, scale: .1, radius: 1.1, pose: 'command', sound: 'deploy'},
    melee: {
      reach: 9.5, rush: 104, time: .74,
      neutral: [{at: .16, end: .4, dmg: 65, down: 1.7, scale: .2, react: 'stagger', pose: 'cutR'}, {at: .14, end: .4, dmg: 60, down: .3, scale: .15, react: 'stagger', pose: 'cutL'}, {at: .22, end: .6, dmg: 90, down: 1, scale: .15, react: 'blast', pose: 'cutDown'}],
      side: [{at: .15, end: .38, dmg: 60, down: 1.7, scale: .2, react: 'spin', pose: 'cutL'}, {at: .18, end: .5, dmg: 70, down: .3, scale: .15, react: 'launch', pose: 'rising'}],
      front: [{at: .1, end: .5, dmg: 80, down: 1.8, scale: .2, react: 'blast', pose: 'thrust', reach: 12}],
    },
    rush: {name: 'Aegis Charge', kind: 'charge', reach: 8, speed: 96, time: .85, guard: true, hits: [{at: .06, end: .5, dmg: 95, down: 2.4, scale: .25, react: 'blast', pose: 'bash'}]},
    burst: {name: 'X86 CITADEL', kind: 'full', dmg: 58, ticks: 6, wind: .9, time: 1.4, count: 5, radius: 3.4, pose: 'full'},
  },
  am07: {
    id: 'am07', brand: 'AMD', name: 'Crimson Challenger', code: 'AM-07', pilot: 'amd', cost: 3000, hp: 820,
    role: 'High-mobility melee ace', blurb: 'The fastest unit on the field. Two katanas and no patience.',
    color: '#ff4a3d', aura: [1.3, .28, .1], beam: [2.2, .7, .25],
    walk: 24, dash: 94, rise: 41, tank: 116, lock: 125, bladeLength: 12, blade: [2.4, .7, .3],
    stats: {Power: 4, Range: 2, Speed: 5, Armour: 3, Melee: 5},
    main: {name: 'Rail-Carbine', ammo: 8, reload: 2.1, wind: .1, recover: .24, burst: 3, gap: .07, dmg: 30, ...beam, kind: 'shell', speed: 300, homing: 17, radius: .9, down: .7, scale: .1, muzzle: ['rifleTip'], pose: 'rifle', sound: 'rail'},
    sub: {name: 'Chiplet Toss', ammo: 2, reload: 7.5, wind: .2, recover: .28, count: 4, fan: 13, dmg: 42, ...beam, kind: 'chip', speed: 130, homing: 58, radius: 1.8, down: 1, scale: .12, muzzle: ['palmL'], pose: 'throw', sound: 'toss'},
    shot: {name: 'Heat Crescent', ammo: 2, reload: 9, wind: .24, recover: .3, root: true, dmg: 95, ...beam, kind: 'crescent', speed: 165, homing: 24, radius: 4.2, down: 2, react: 'spin', muzzle: ['palmR'], pose: 'cutR', sound: 'slash', blades: true},
    melee: {
      reach: 9.5, rush: 122, time: .8,
      neutral: [{at: .12, end: .3, dmg: 60, down: 1.6, scale: .18, react: 'stagger', pose: 'cutR'}, {at: .1, end: .28, dmg: 50, down: .2, scale: .1, react: 'stagger', pose: 'cutL'}, {at: .1, end: .3, dmg: 50, down: .2, scale: .1, react: 'stagger', pose: 'cross'}, {at: .2, end: .55, dmg: 95, down: 1, scale: .14, react: 'blast', pose: 'cutDown'}],
      side: [{at: .12, end: .32, dmg: 58, down: 1.6, scale: .18, react: 'spin', pose: 'cutL'}, {at: .1, end: .3, dmg: 50, down: .2, scale: .1, react: 'stagger', pose: 'cutR'}, {at: .16, end: .46, dmg: 70, down: .4, scale: .12, react: 'launch', pose: 'rising'}],
      front: [{at: .08, end: .42, dmg: 85, down: 1.9, scale: .2, react: 'spin', pose: 'cross', reach: 12}],
    },
    rush: {name: 'Infinity Rush', kind: 'charge', reach: 9, speed: 146, time: .7, hits: [{at: .05, end: .16, dmg: 40, down: 1, scale: .1, react: 'stagger', pose: 'cutR'}, {at: .06, end: .16, dmg: 40, down: .3, scale: .1, react: 'stagger', pose: 'cutL'}, {at: .06, end: .16, dmg: 40, down: .3, scale: .1, react: 'stagger', pose: 'cross'}, {at: .14, end: .5, dmg: 90, down: 1.4, scale: .1, react: 'launch', pose: 'rising'}]},
    burst: {name: 'THREADRIPPER FLURRY', kind: 'flurry', dmg: 30, ticks: 12, last: 120, speed: 160, time: 1.1, pose: 'cutR'},
  },
  nv09: {
    id: 'nv09', brand: 'NVIDIA', name: 'Emerald Queen', code: 'NV-09', pilot: 'nvidia', cost: 2000, hp: 600,
    role: 'Heavy artillery', blurb: 'Twin rail-cannons and a hyper-beam. Slow to turn, terrifying to face.',
    color: '#5dff4a', aura: [.3, 1.2, .25], beam: [.5, 2.2, .5],
    walk: 17, dash: 72, rise: 32, tank: 92, lock: 175, bladeLength: 12, blade: [.5, 2.4, .6],
    stats: {Power: 5, Range: 5, Speed: 2, Armour: 4, Melee: 3},
    main: {name: 'Twin Rail-Cannon', ammo: 5, reload: 3.2, wind: .2, recover: .34, twin: true, dmg: 46, ...beam, speed: 250, homing: 17, radius: 1.7, down: 1.1, scale: .16, muzzle: ['muzzleR', 'muzzleL'], pose: 'cannon', sound: 'heavy'},
    sub: {name: 'CUDA Core Vents', ammo: 1, reload: 8.5, wind: .16, recover: .3, burst: 10, gap: .045, spread: 5, dmg: 16, ...beam, kind: 'shell', speed: 215, homing: 14, radius: 1.1, down: .4, scale: .04, muzzle: ['ventR', 'ventL'], pose: 'vents', sound: 'gatling'},
    shot: {name: 'Hyper-Beam Cannon', ammo: 1, reload: 13, wind: .5, recover: .55, root: true, type: 'laser', dmg: 29, ticks: 6, time: .8, radius: 3.2, turn: 16, down: .9, scale: .07, react: 'stagger', last: 'blast', muzzle: ['muzzleR', 'muzzleL'], pose: 'cannon', sound: 'hyper'},
    melee: {
      reach: 10.5, rush: 88, time: .72,
      neutral: [{at: .24, end: .5, dmg: 85, down: 1.9, scale: .22, react: 'stagger', pose: 'cutR'}, {at: .3, end: .7, dmg: 115, down: 1.4, scale: .2, react: 'blast', pose: 'cutDown'}],
      side: [{at: .22, end: .5, dmg: 85, down: 1.9, scale: .22, react: 'spin', pose: 'cutL'}, {at: .26, end: .6, dmg: 95, down: 1, scale: .2, react: 'launch', pose: 'rising'}],
      front: [{at: .2, end: .6, dmg: 110, down: 2.4, scale: .24, react: 'blast', pose: 'cutDown', reach: 12}],
    },
    rush: {name: 'Tensor Quake', kind: 'quake', speed: 70, time: 1.1, radius: 34, hits: [{at: .1, end: .6, dmg: 100, down: 2.2, scale: .25, react: 'launch', pose: 'cutDown'}]},
    burst: {name: 'CUDA DRAGON', kind: 'dragon', dmg: 36, ticks: 9, wind: .8, time: 2.8, speed: 105, homing: 190, radius: 5.5, pose: 'cannon'},
  },
  ts03: {
    id: 'ts03', brand: 'TSMC', name: 'Quiet Queenmaker', code: 'TS-03', pilot: 'tsmc', cost: 2500, hp: 680,
    role: 'Precision sniper', blurb: 'Fast, thin, exact beams. Punishes every landing.',
    color: '#ffd27a', aura: [1.2, .85, .35], beam: [2.2, 1.6, .7],
    walk: 21, dash: 80, rise: 36, tank: 98, lock: 185, bladeLength: 11, blade: [2.4, 1.8, .7],
    stats: {Power: 3, Range: 5, Speed: 3, Armour: 2, Melee: 3},
    main: {name: 'EUV Precision Rifle', ammo: 6, reload: 2.8, wind: .18, recover: .3, dmg: 74, ...beam, speed: 330, homing: 15, radius: 1.1, muzzle: ['rifleTip'], pose: 'rifle', sound: 'euv'},
    sub: {name: '3nm Wafer Discs', ammo: 2, reload: 8, wind: .22, recover: .28, count: 2, fan: 34, dmg: 36, ...beam, kind: 'disc', speed: 105, homing: 95, radius: 2.4, down: .7, scale: .07, pierce: 3, life: 2.6, muzzle: ['palmL'], pose: 'throw', sound: 'toss'},
    shot: {name: 'Lithography Line', ammo: 1, reload: 9, wind: .46, recover: .5, root: true, dmg: 120, ...beam, kind: 'lance', speed: 900, homing: 0, radius: 1.7, down: 2.6, react: 'spin', pierce: 9, life: .6, muzzle: ['rifleTip'], pose: 'rifle', sound: 'litho'},
    melee: {
      reach: 10, rush: 108, time: .72,
      neutral: [{at: .1, end: .26, dmg: 50, down: 1.6, scale: .16, react: 'stagger', pose: 'thrust'}, {at: .08, end: .24, dmg: 45, down: .2, scale: .1, react: 'stagger', pose: 'thrustHigh'}, {at: .08, end: .24, dmg: 45, down: .2, scale: .1, react: 'stagger', pose: 'thrust'}, {at: .16, end: .5, dmg: 80, down: 1, scale: .14, react: 'blast', pose: 'cutL'}],
      side: [{at: .13, end: .36, dmg: 58, down: 1.7, scale: .2, react: 'stagger', pose: 'cutR'}, {at: .16, end: .46, dmg: 68, down: .3, scale: .15, react: 'launch', pose: 'rising'}],
      front: [{at: .06, end: .46, dmg: 78, down: 1.8, scale: .2, react: 'blast', pose: 'thrust', reach: 14}],
    },
    rush: {name: 'Yield Riposte', kind: 'counter', time: .8, hits: [{at: .06, end: .55, dmg: 130, down: 2.6, scale: .3, react: 'blast', pose: 'thrust'}]},
    burst: {name: 'WAFER GENESIS', kind: 'rain', dmg: 46, ticks: 9, wind: .8, time: 1.7, radius: 7, pose: 'raise'},
  },
}

export const UNIT_IDS = ['in01', 'am07', 'nv09', 'ts03']

export const DRIVES = {
  blade: {name: 'Blade Clock', short: 'BLADE', color: '#ff5a4a', text: 'Melee hits harder, reaches further and closes in faster.', melee: 1.2, shot: 1.04, rush: 1.25, dash: 1.1, thrift: .9},
  cache: {name: 'Cache Clock', short: 'CACHE', color: '#4ab4ff', text: 'Ammo refills at once and reloads three times as fast.', melee: 1.04, shot: 1.12, rush: 1.05, dash: 1.05, thrift: .9, reload: 3},
  cool: {name: 'Coolant Clock', short: 'COOLANT', color: '#7dffb0', text: 'Boost is almost free and landings barely slow you down.', melee: 1.06, shot: 1.05, rush: 1.1, dash: 1.16, thrift: .55},
}

/** AI skill. `react` is the chance to dodge a shot that is about to land. */
export const LEVELS = {
  easy: {name: 'Easy', think: .52, react: .2, aim: .5, melee: .35, burst: .3, hurt: .72, rest: 2.6},
  normal: {name: 'Normal', think: .3, react: .45, aim: .7, melee: .6, burst: .7, hurt: .9, rest: 2.2},
  hard: {name: 'Hard', think: .16, react: .74, aim: 1, melee: .85, burst: 1, hurt: 1, rest: 1.3},
}

/**
 * `blocks` are the buildings a mech can hide behind: [look, x, z, width, depth, height, armour]. No armour means it never falls.
 * Looks are drawn in stage.js. Both launch lanes at z = -78 and z = 78 stay clear.
 */
export const STAGES = {
  citadel: {
    name: 'Sapphire Citadel', place: 'Frozen parade ground of the x86 kingdom', tempo: 148,
    blocks: [
      ['spire', 0, 0, 17, 17, 58, 700], ['wall', -72, 34, 13, 46, 24], ['wall', 72, -34, 13, 46, 24], ['tower', -122, -14, 25, 25, 56], ['tower', 122, 14, 25, 25, 56],
      ['crystal', -46, -34, 13, 13, 26, 190], ['crystal', 46, 34, 13, 13, 26, 190], ['crystal', -64, 118, 15, 15, 32, 230], ['crystal', 64, -118, 15, 15, 32, 230],
      ['wall', 18, 132, 40, 11, 20], ['wall', -18, -132, 40, 11, 20],
    ],
  },
  foundry: {
    name: 'Redstone Foundry', place: 'Canyon smelter at sunset', tempo: 160,
    blocks: [
      ['smelter', -6, 4, 30, 24, 46], ['mesa', -92, 40, 48, 38, 34], ['mesa', 98, -30, 42, 52, 42], ['tank', 50, 38, 20, 20, 24, 240], ['tank', 74, 52, 20, 20, 24, 240],
      ['tank', -54, -34, 20, 20, 24, 240], ['mesa', -70, -112, 44, 30, 24], ['mesa', 60, 124, 50, 30, 28], ['crates', 34, -46, 18, 14, 15, 110], ['crates', -38, 60, 18, 14, 15, 110],
    ],
  },
  datacenter: {
    name: 'Emerald Core', place: 'Server district, midnight', tempo: 152,
    blocks: [
      ['core', 0, 0, 24, 24, 72], ['rack', -46, 28, 13, 48, 30, 420], ['rack', 46, -28, 13, 48, 30, 420], ['rack', -82, -36, 13, 48, 30, 420], ['rack', 82, 36, 13, 48, 30, 420],
      ['rack', -118, 34, 13, 54, 38], ['rack', 118, -34, 13, 54, 38], ['rack', 30, 122, 54, 13, 26, 420], ['rack', -30, -122, 54, 13, 26, 420],
      ['coil', 40, 62, 13, 13, 22, 170], ['coil', -40, -62, 13, 13, 22, 170],
    ],
  },
  fab: {
    name: 'Hsinchu Fab 18', place: 'Cleanroom campus, golden hour', tempo: 144,
    blocks: [
      ['fab', -104, 6, 42, 96, 30], ['office', 92, 46, 30, 34, 62], ['office', 104, -44, 26, 30, 44, 900], ['wafer', 0, 0, 26, 12, 44, 700], ['crates', 38, -30, 18, 14, 15, 110],
      ['crates', -40, 34, 18, 14, 15, 110], ['tank', -44, -44, 18, 18, 22, 240], ['tank', 44, 48, 18, 18, 22, 240], ['fab', 10, -140, 74, 24, 24], ['bridge', -4, 134, 60, 14, 22],
    ],
  },
}

export const stageBlocks = id => STAGES[id].blocks.map(([look, x, z, w, d, h, hp]) => ({look, x, z, w, d, h, hp: hp ?? Infinity}))

/** Four rounds and a giant. Foes are picked so that the player's own unit never blocks the route. */
export function arcade(player) {
  const others = UNIT_IDS.filter(id => id !== player)
  const [a, b, c] = others
  return [
    {stage: 'fab', foes: [b, c], level: 0},
    {stage: 'citadel', foes: [a, c], level: 1},
    {stage: 'foundry', foes: [a, b], level: 1},
    {stage: 'datacenter', foes: [player, b], level: 2},
    {stage: 'datacenter', foes: ['nv09'], level: 2, boss: true},
  ]
}

export const PILOTS = {
  intel: {
    name: 'Intel', title: 'The Blue Empress', color: '#4aa3ff',
    lines: {
      start: 'IN-01, taking the field. Watch closely, child.', hit: 'A scratch. Stay composed.', kill: 'Dismissed.', down: 'My frame... I will return.',
      burst: 'x86 Citadel — kneel!', super: 'The Citadel stands. You do not.', win: 'As history expected.', lose: 'Record the error. We correct it.', low: 'Armour failing. Hold the line.', help: 'Your flank is open. I have it.',
      vs: {amd: 'You kept my keys, AMD. I kept my throne.', nvidia: 'A cannon is not a crown, Nvidia.', tsmc: 'I build my own weapons. Come and see.', intel: 'An imitation. How quaint.'},
    },
  },
  amd: {
    name: 'AMD', title: 'The Crimson Challenger', color: '#ff4a3d',
    lines: {
      start: 'AM-07, hot and ready! Who is first?', hit: 'Tch! I am sending that back.', kill: 'One down! Next!', down: 'Not yet! I am getting back up!',
      burst: 'All cores, all in!', super: 'Threadripper — count these!', win: 'Say it louder: who is the underdog?', lose: 'Rematch. Right now. I mean it.', low: 'Red alarms? They match my paint!', help: 'Hang on, partner, coming in fast!',
      vs: {intel: 'Hey, your majesty! Bring all ten times your resources!', nvidia: 'Open standards, closed casket. Let us go!', tsmc: 'You made my chips. Now test them!', amd: 'Two of me? Finally, a fair fight.'},
    },
  },
  nvidia: {
    name: 'NVIDIA', title: 'The Emerald Queen', color: '#5dff4a',
    lines: {
      start: 'NV-09 online. Take a seat at my table, darling.', hit: 'How rude.', kill: 'Thank you for playing, darling.', down: 'Thirty days... I always come back.',
      burst: 'Wake up, dragon.', super: 'CUDA Dragon — dinner is served!', win: 'The more you fight, the more I win.', lose: 'Enjoy it. I will invoice you.', low: 'Someone will pay for this plating.', help: 'Stand behind me, darling.',
      vs: {intel: 'Still guarding that old castle, darling?', amd: 'You brought two swords to a cannon fight.', tsmc: 'Without you I am nothing. Shall we dance anyway?', nvidia: 'Copying my architecture? Flattering.'},
    },
  },
  tsmc: {
    name: 'TSMC', title: 'The Quiet Queenmaker', color: '#ffd27a',
    lines: {
      start: 'TS-03. Process start.', hit: 'Within tolerance.', kill: 'Defect removed.', down: 'Yield loss. Recalculating.',
      burst: 'Exposure at maximum.', super: 'Wafer Genesis.', win: 'Yield: one hundred percent.', lose: 'I will adjust the recipe.', low: 'Margins are thin.', help: 'Covering you.',
      vs: {intel: 'You wanted a foundry. Study this one.', amd: 'I know every layer of your frame.', nvidia: 'You design the dream. I decide if it ships.', tsmc: 'A second source. Unnecessary.'},
    },
  },
}
