// Pilots, aircraft stats, and the 5 aerial combat stage definitions.

export const PILOTS = [
  {
    id: 'fx01',
    name: 'Intel',
    title: 'The Blue Empress',
    code: 'FX-01',
    plane: 'Skyflow',
    spec: 'V12 · 2 × 20 mm Wing Cannon · Precision Ace',
    color: '#1e88ff',
    accent: '#7cd4ff',
    tracerColor: 0x62d4ff,
    overdriveName: 'x86 AEGIS WAVE',
    speed: 1.0,
    fireRate: 1.0,
    gunDamage: 14,
    missileCap: 6,
    maxHp: 100,
    quotes: {
      launch: 'FX-01 Skyflow on catapult. Precision ends battles before they begin.',
      boss: 'An oversized target. Maintain discipline and dismantle it.',
      hit: 'Minor hull scrape. Stay composed.',
      overdrive: 'x86 Aegis Wave — clearing the airspace!',
      clear: 'Sector secured. Advancing to the next theater.',
      victory: 'Absolute air superiority. As expected of the Citadel.',
      home: 'Three flags on one deck. I will allow it, just this once.'
    }
  },
  {
    id: 'ax02',
    name: 'AMD',
    title: 'The Crimson Challenger',
    code: 'AX-02',
    plane: 'Redstone',
    spec: 'Twin Radial · 6 × Wing Guns · Rapid Striker',
    color: '#f22443',
    accent: '#ff8a5c',
    tracerColor: 0xff7b42,
    overdriveName: 'CHIPLET BARRAGE',
    speed: 1.12,
    fireRate: 1.24,
    gunDamage: 11.5,
    missileCap: 8,
    maxHp: 95,
    quotes: {
      launch: 'AX-02 Redstone hot! Ten times my size? Makes winning ten times sweeter!',
      boss: 'Oh, a giant boss? Perfect — watch these chiplets tear it apart!',
      hit: 'Tch! Lucky shot — I am returning that with interest!',
      overdrive: 'Chiplet Barrage — eat crimson lightning!',
      clear: 'Boom! Next formation, bring it on!',
      victory: 'Every single sky conquered! Who is the underdog now?!',
      home: 'You two were cheering for ME? Say it louder, I want it on record!'
    }
  },
  {
    id: 'nv09',
    name: 'NVIDIA',
    title: 'The Emerald Queen',
    code: 'NV-09',
    plane: 'Blackwell',
    spec: 'Twin Turbo V12 · 6-Gun Nose Battery · Heavy Interceptor',
    color: '#84e81d',
    accent: '#63ffb2',
    tracerColor: 0x8cff47,
    overdriveName: 'CUDA DRAGON STORM',
    speed: 1.06,
    fireRate: 1.12,
    gunDamage: 14.5,
    missileCap: 7,
    maxHp: 110,
    quotes: {
      launch: 'Blackwell online. Speed of light, darling — try to keep up.',
      boss: 'Cute fortress. Let me show it who owns the sky.',
      hit: 'How rude. You will regret scratching my paint.',
      overdrive: 'CUDA Dragon Storm — kneel to the Emerald Queen!',
      clear: 'Effortless. Ascending to the next altitude.',
      victory: 'The sky is my table, darling. Game, set, and airspace.',
      home: 'Applause, from you two? How gracious. Stay for dinner, darlings. My table, naturally.'
    }
  }
]

export const STAGES = [
  {
    index: 0,
    mode: 'side',
    code: 'STAGE 01',
    name: 'Carrier Launch',
    subtitle: 'Pacific Fleet',
    style: 'CARRIER AIR WING · SIDE-SCROLL',
    hint: 'W/S climb & dive · A/D forward/back · Space guns · Shift missile · E overdrive',
    scroll: 34,
    air: {fog: 0xa8dcf4, near: 260, far: 1240, haze: 0xf2fbff, zenith: 0x1659b8, sun: [0.42, 0.74, -0.32], light: 0xfff3dc, power: 1.22, fill: 0x9cc6ee, lift: 0.56, lit: 0xffffff, shade: 0x8fb2dc},
    duration: 42,
    bossName: 'IRON ALBATROSS',
    bossTitle: 'Twin-Hull Assault Gunship',
    bossHp: 8400,
    transitionLabel: 'CLIMBING TO HIGH ALTITUDE · OVERHEAD STRIKE',
    musicTempo: 138
  },
  {
    index: 1,
    mode: 'vertical',
    code: 'STAGE 02',
    name: 'Archipelago Strike',
    subtitle: 'Coral Sea Armada',
    style: 'STRIKERS 1945 · VERTICAL SHMUP',
    hint: 'WASD weave through bullets · Space rapid cannons · Shift homing missiles · E bomb',
    scroll: 36,
    air: {fog: 0x86c9ee, near: 260, far: 1240, haze: 0xe9f8ff, zenith: 0x1659b8, sun: [0.46, 0.74, -0.40], light: 0xfff6e2, power: 1.26, fill: 0x9cc6ee, lift: 0.56, lit: 0xffffff, shade: 0xa6c4e6},
    duration: 44,
    bossName: 'DREADNOUGHT KRONOS',
    bossTitle: 'Armored Super-Carrier',
    bossHp: 9000,
    transitionLabel: 'DESCENDING OVER CONTINENT · ISOMETRIC RAID',
    musicTempo: 148
  },
  {
    index: 2,
    mode: 'isometric',
    code: 'STAGE 03',
    name: 'River Valley Raid',
    subtitle: 'Iron Bridge Corridor',
    style: 'BLUE MAX · ISOMETRIC',
    hint: 'A/D bank across river · W/S climb & dive altitude · Space cannons · Shift drop bombs on reticle',
    scroll: 44,
    air: {fog: 0xb7dcea, near: 220, far: 1100, haze: 0xfff6dc, zenith: 0x2a72c8, sun: [0.50, 0.70, -0.34], light: 0xfff0d0, power: 1.30, fill: 0xa8c8e4, lift: 0.52, lit: 0xffffff, shade: 0xa4bcd6},
    duration: 46,
    bossName: 'AEGIS ZEPPELIN',
    bossTitle: 'Citadel Command Airship',
    bossHp: 9400,
    transitionLabel: 'IGNITING AFTERBURNERS · SUNSET CANYON',
    musicTempo: 132
  },
  {
    index: 3,
    mode: 'afterburner',
    code: 'STAGE 04',
    name: 'Crimson Afterburner',
    subtitle: 'Sunset Canyon Rush',
    style: 'AFTER BURNER · BEHIND CHASE',
    hint: 'A/D bank · W dive / S climb (Y-inv) · Sweep to multi-lock · Shift salvo · E barrel-roll',
    scroll: 178,
    air: {fog: 0xe58a55, near: 120, far: 860, haze: 0xffd287, zenith: 0x43305f, sun: [0.27, 0.16, -0.95], light: 0xffa65a, power: 1.75, fill: 0xb47a96, lift: 0.62, lit: 0xffc07a, shade: 0x7c4a68},
    duration: 46,
    bossName: 'VALKYRIE STRATO-WING',
    bossTitle: 'Supersonic Flying-Wing Carrier',
    bossHp: 9000,
    transitionLabel: 'BREAKING STRATOSPHERE · FREE 360° COMBAT',
    musicTempo: 158
  },
  {
    index: 4,
    mode: 'free3d',
    code: 'STAGE 05',
    name: 'Ace of Silicon',
    subtitle: '360° Sky Arena',
    style: 'AIR COMBAT 22 · TRUE 3D FLIGHT',
    hint: 'A/D roll & turn · W dive / S climb (Y-inv) · Q brake · Space guns · Shift missile · E OD',
    scroll: 0,
    air: {fog: 0xaedcf5, near: 380, far: 1320, haze: 0xf6fcff, zenith: 0x1557b4, sun: [0.44, 0.60, -0.58], light: 0xfff4de, power: 1.28, fill: 0x9cc6ee, lift: 0.56, lit: 0xffffff, shade: 0x93b4dc},
    duration: 999, // Objective-based: Ace wave -> Overlord-22 Sky Fortress boss!
    bossName: 'OVERLORD-22 FORTRESS',
    bossTitle: 'Airborne Command Citadel',
    bossHp: 2400,
    transitionLabel: 'ALL SKIES SECURED · VICTORY',
    musicTempo: 150
  }
]

// Everything a difficulty level changes. Normal is the reference, so its factors are all 1.
export const DIFFICULTIES = [
  {
    id: 'easy', name: 'Easy', about: 'Slower shots, lighter damage, more repairs and shorter boss fights.',
    health: 0.75, boss: 0.55, // Hit points of ordinary enemies and of bosses
    rage: 0.3,                // Share of its armour at which a boss turns to its heavier attacks
    hurt: 0.6,                // Damage the player takes
    reload: 1.45, shot: 0.82, // Time between enemy shots, and how fast they fly
    wave: 1.25, aces: 4,      // Time between waves, and the size of the final ace squadron
    drops: 0.36, repair: 50   // Chance of a pickup, and armour restored between stages
  },
  {
    id: 'normal', name: 'Normal', about: 'A fair fight. Start here if you have played a shooter before.',
    health: 1, boss: 1, rage: 0.5, hurt: 1, reload: 1, shot: 1, wave: 1, aces: 5, drops: 0.24, repair: 25
  },
  {
    id: 'hard', name: 'Hard', about: 'Enemies are tougher, fire faster and hit harder. Repairs are rare.',
    health: 1.35, boss: 1.15, rage: 0.6, hurt: 1.15, reload: 0.9, shot: 1.06, wave: 0.85, aces: 6, drops: 0.17, repair: 15
  }
]

// Light for the way home. The sun stands where it does in stage 4, over a calmer sky.
export const EVENING = {fog: 0xf0a468, near: 260, far: 1500, haze: 0xffd894, zenith: 0x4a4a86, sun: [0.27, 0.16, -0.95], light: 0xffb878, power: 0.95, fill: 0xb8a4bc, lift: 0.86, lit: 0xffcf94, shade: 0x8f6480}

// The whole campaign is one strip of world. When a boss falls, the border of the next region is
// laid `ahead` metres in front of the squadron and is `behind` metres in the wake on arrival.
export const TRANSITIONS = [
  {time: 5.6, ahead: 190, behind: 180, lift: 9, roll: 0.85},
  {time: 5.8, ahead: 270, behind: 210, lift: 7, roll: -0.8},
  {time: 6.0, ahead: 480, behind: 360, lift: 5, roll: Math.PI * 2},
  {time: 6.6, ahead: 820, behind: 560, lift: 12, roll: -Math.PI * 2}
]

/** Where the river runs, x at distance s along the route. */
export const river = s => 11 * Math.sin(s * 0.0085) + 6 * Math.sin(s * 0.0213 + 1.3)

/** Islands of the final bay: x, z, radius, height. The arena circles (0, ARENA.z). */
export const ARENA = {z: -300, radius: 760}
export const BAY = [
  [-265, -440, 175, 108], [305, -480, 150, 80], [90, -960, 200, 132], [-480, -80, 125, 74],
  [480, -70, 135, 86], [-200, -840, 95, 46], [-330, 200, 105, 58], [310, 230, 112, 66],
  [36, -330, 42, 9], [590, -650, 125, 74], [-650, -620, 145, 88]
]
export function bayHeight(x, z) {
  let h = 0
  for (const [cx, cz, r, peak] of BAY) {
    const t = 1.16 - Math.hypot(x - cx, z - cz) / r
    if (t > 0) h = Math.max(h, t * 10 + peak * 1.05 * t ** 1.75)
  }
  return h
}
