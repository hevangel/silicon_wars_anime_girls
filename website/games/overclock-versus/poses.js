// Joint angles in degrees for every state and move.
// x < 0 swings a limb forward, y > 0 turns to the mech's left, z < 0 lifts the right arm or leg outward.
const mix = (a, b, k) => a + (b - a) * k
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)
const snap = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - (1 - k) ** 3

/** Joint-wise blend. A joint missing on one side counts as straight. */
export function blend(a, b, k) {
  const out = {}
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = a[name], q = b[name]
    if (typeof (p ?? q) === 'number') { out[name] = mix(p || 0, q || 0, k); continue }
    const u = p || [0, 0, 0], v = q || [0, 0, 0]
    out[name] = [mix(u[0], v[0], k), mix(u[1], v[1], k), mix(u[2], v[2], k)]
  }
  return out
}

const legs = {
  stand: {thighR: [-13, -14, -9], shinR: [19, 0, 0], thighL: [7, 12, 10], shinL: [13, 0, 0]},
  wide: {thighR: [-22, -20, -20], shinR: [30, 0, 0], thighL: [6, 18, 21], shinL: [22, 0, 0]},
  lunge: {thighR: [28, -10, -7], shinR: [16, 0, 0], thighL: [-52, 8, 7], shinL: [58, 0, 0]},
  lungeR: {thighR: [-52, -8, -7], shinR: [58, 0, 0], thighL: [28, 10, 7], shinL: [16, 0, 0]},
  hang: {thighR: [-20, -4, -5], shinR: [36, 0, 0], thighL: [8, 4, 5], shinL: [20, 0, 0], footR: [26, 0, 0], footL: [30, 0, 0]},
  trail: {thighR: [22, 0, -5], shinR: [26, 0, 0], thighL: [-6, 0, 6], shinL: [62, 0, 0], footR: [34, 0, 0], footL: [38, 0, 0]},
}

const ready = {armR: [14, 0, -13], foreR: [-78, 12, 0], armL: [10, 0, 14], foreL: [-34, 0, 0]}
const armed = {armR: [2, -10, -24], foreR: [-52, 0, 0], handR: [28, 0, 0], armL: [6, 8, 24], foreL: [-46, 0, 0], handL: [28, 0, 0]}

/** Attacks: a wind-up pose and a follow-through. */
export const SWINGS = {
  cutR: [
    {...legs.wide, torso: [4, -58, 0], head: [0, 46, 0], armR: [-62, -66, -34], foreR: [-58, 0, 0], handR: [10, 0, 0], armL: [-30, 20, 26], foreL: [-50, 0, 0]},
    {...legs.lunge, torso: [16, 52, 4], head: [-6, -40, 0], armR: [-84, 48, 0], foreR: [-8, 0, 0], handR: [62, 0, 0], armL: [34, 0, 38], foreL: [-30, 0, 0]}],
  cutL: [
    {...legs.wide, torso: [6, 58, 0], head: [0, -46, 0], armR: [-78, 66, 0], foreR: [-66, 0, 0], handR: [20, 0, 0], armL: [-62, 60, 34], foreL: [-50, 0, 0], handL: [10, 0, 0]},
    {...legs.lungeR, torso: [14, -54, -4], head: [-6, 42, 0], armR: [-84, -54, -20], foreR: [-6, 0, 0], handR: [62, 0, 0], armL: [-84, -40, 0], foreL: [-10, 0, 0], handL: [60, 0, 0]}],
  cutDown: [
    {...legs.wide, torso: [-20, -14, 0], head: [14, 10, 0], armR: [-176, 0, -16], foreR: [-46, 0, 0], handR: [-10, 0, 0], armL: [-160, 0, 22], foreL: [-60, 0, 0], handL: [-10, 0, 0], lift: 1},
    {...legs.lunge, torso: [40, 14, 0], head: [-26, -8, 0], armR: [-58, 16, 0], foreR: [-8, 0, 0], handR: [64, 0, 0], armL: [-40, -10, 14], foreL: [-30, 0, 0], handL: [60, 0, 0]}],
  rising: [
    {...legs.wide, torso: [26, -44, 0], head: [-14, 36, 0], armR: [12, -24, -30], foreR: [-20, 0, 0], handR: [60, 0, 0], armL: [-20, 0, 24], foreL: [-60, 0, 0], handL: [40, 0, 0]},
    {...legs.lungeR, torso: [-16, 36, 0], head: [6, -26, 0], armR: [-158, 26, -12], foreR: [-6, 0, 0], handR: [44, 0, 0], armL: [20, 0, 44], foreL: [-20, 0, 0], lift: 1.6}],
  thrust: [
    {...legs.wide, torso: [4, -56, 0], head: [0, 48, 0], armR: [28, -14, -30], foreR: [-112, 0, 0], handR: [78, 0, 0], armL: [-74, 14, 10], foreL: [-14, 0, 0]},
    {...legs.lunge, torso: [14, 46, 0], head: [-8, -38, 0], armR: [-90, -36, 0], foreR: [0, 0, 0], handR: [90, 0, 0], armL: [36, 0, 34], foreL: [-46, 0, 0]}],
  thrustHigh: [
    {...legs.wide, torso: [-4, -50, 0], head: [0, 42, 0], armR: [10, -30, -46], foreR: [-124, 0, 0], handR: [78, 0, 0], armL: [-60, 14, 20], foreL: [-30, 0, 0]},
    {...legs.lungeR, torso: [6, 40, 0], head: [-6, -32, 0], armR: [-106, -30, 0], foreR: [0, 0, 0], handR: [94, 0, 0], armL: [30, 0, 30], foreL: [-60, 0, 0]}],
  cross: [
    {...legs.wide, torso: [16, 0, 0], head: [-10, 0, 0], armR: [-80, 58, 0], foreR: [-50, 0, 0], handR: [30, 0, 0], armL: [-88, -58, 0], foreL: [-50, 0, 0], handL: [30, 0, 0]},
    {...legs.lunge, torso: [6, 0, 0], head: [-6, 0, 0], armR: [-82, -62, -16], foreR: [-6, 0, 0], handR: [62, 0, 0], armL: [-82, 62, 16], foreL: [-6, 0, 0], handL: [62, 0, 0]}],
  bash: [
    {...legs.lungeR, torso: [10, -48, 0], head: [0, 40, 0], armL: [-20, 0, 20], foreL: [-60, 0, 0], armR: [20, 0, -30], foreR: [-60, 0, 0]},
    {...legs.lunge, torso: [18, -78, 0], head: [-6, 62, 0], armL: [-14, 0, 66], foreL: [-30, 0, 0], armR: [34, 0, -36], foreR: [-50, 0, 0]}],
}

/** Shooting: `aimR`, `aimL` and `aimCannon` tell the view which parts track the target. */
export const SHOTS = {
  rifle: {torso: [2, -16, 0], head: [0, 14, 0], armR: [-88, 0, 0], armL: [-56, -34, 0], foreL: [-52, 0, 0], aimR: 1},
  full: {...legs.wide, torso: [4, 0, 0], armR: [-88, 0, 0], armL: [-88, 16, 8], foreL: [-6, 0, 0], aimR: 1},
  cannon: {...legs.wide, torso: [12, 0, 0], head: [-8, 0, 0], armR: [14, 0, -34], foreR: [-46, 0, 0], armL: [14, 0, 34], foreL: [-46, 0, 0], aimCannon: 1},
  vents: {torso: [-10, 0, 0], head: [8, 0, 0], armR: [30, 0, -40], foreR: [-60, 0, 0], armL: [30, 0, 40], foreL: [-60, 0, 0]},
  command: {torso: [0, -22, 0], head: [0, 20, 0], armL: [-88, 10, 4], foreL: [-4, 0, 0], armR: [10, 0, -20], foreR: [-70, 0, 0], aimL: 1},
  throw: {torso: [6, -36, 0], head: [0, 30, 0], armL: [-86, 0, 6], foreL: [-8, 0, 0], armR: [16, 0, -20], foreR: [-70, 0, 0]},
  throwWind: {torso: [-4, 46, 0], head: [0, -38, 0], armL: [-60, 70, 30], foreL: [-80, 0, 0], armR: [10, 0, -20], foreR: [-70, 0, 0]},
  raise: {...legs.wide, torso: [-10, 0, 0], head: [-22, 0, 0], armR: [-174, 0, -8], foreR: [-4, 0, 0], armL: [-160, 0, 22], foreL: [-14, 0, 0]},
}

export const HELD = {ready, armed}

export function stand(t, blades) {
  const s = Math.sin(t * 1.7)
  const arms = blades ? armed : ready
  return {...legs.stand, ...arms, torso: [3 + s * 1.2, -10, 0], head: [-2 - s, 10, 0], lift: -.12 + s * .1}
}

export function run(phase, blades) {
  const s = Math.sin(phase), c = Math.cos(phase), arms = blades ? armed : ready
  const knee = v => 16 + 58 * Math.max(0, v)
  return {
    ...arms, lean: [9, 0, 0], torso: [7, -s * 13 - 4, 0], head: [-10, s * 12, 0],
    thighR: [-38 * s - 9, -4, -4], shinR: [knee(c), 0, 0], thighL: [38 * s - 9, 4, 4], shinL: [knee(-c), 0, 0],
    armL: [24 * s + 6, 0, 16], foreL: [-48, 0, 0], lift: Math.abs(c) * .5,
  }
}

export function pose(f, clock) {
  const t = f.t, blades = f.state === 'act_melee'
  switch (f.state) {
    case 'dash': {
      const k = snap(t / .16)
      return blend({...legs.hang, ...ready}, {...legs.trail, lean: [46, 0, 0], torso: [6, 0, 0], head: [-40, 0, 0], armR: [34, 0, -18], foreR: [-66, 0, 0], armL: [44, 0, 24], foreL: [-30, 0, 0]}, k)
    }
    case 'step': {
      const side = -Math.sin(f.stepDir - f.yaw), front = Math.cos(f.stepDir - f.yaw), k = 1 - ease((t - .2) / .14)
      return {...legs.wide, ...ready, lean: [front * 26 * k, 0, side * 30 * k], torso: [6, 0, -side * 12 * k], head: [0, 0, -side * 14 * k], armL: [10, 0, 34]}
    }
    case 'land': {
      const k = Math.sin(Math.PI * Math.min(1, .25 + t / Math.max(f.lag, .2) * .75))
      return blend(stand(clock), {...ready, thighR: [-66, -16, -12], shinR: [88, 0, 0], thighL: [-42, 16, 12], shinL: [84, 0, 0], torso: [28, 0, 0], head: [-24, 0, 0], armL: [16, 0, 36]}, k)
    }
    case 'guard':
      return f.unit.id === 'in01'
        ? {...legs.wide, torso: [8, -72, 0], head: [0, 62, 0], armL: [-18, 0, 62], foreL: [-34, 0, 0], armR: [20, 0, -20], foreR: [-80, 0, 0], lift: -.5}
        : {...legs.wide, torso: [12, 0, 0], head: [-4, 0, 0], armR: [-76, 34, 0], foreR: [-84, 0, 0], handR: [0, 0, 0], armL: [-84, -34, 0], foreL: [-84, 0, 0], lift: -.5}
    case 'stagger': {
      const k = 1 - ease((t - f.stun * .6) / (f.stun * .4)), w = Math.sin(t * 22) * 7 * k
      return blend(stand(clock), {thighR: [-30, -10, -12], shinR: [46, 0, 0], thighL: [16, 10, 14], shinL: [38, 0, 0], lean: [-16, 0, w], torso: [-26, 22 + w, 0], head: [-22, -20, w], armR: [26, 0, -52], foreR: [-30, 0, 0], armL: [-30, 0, 58], foreL: [-46, 0, 0]}, k)
    }
    case 'down': {
      const k = snap(t / .4)
      return {thighR: [-46, -8, -14], shinR: [50, 0, 0], thighL: [-18, 8, 16], shinL: [34, 0, 0], lean: [-74 * k, 0, 0], torso: [-14, 14, 0], head: [-18, 0, 0], armR: [-50, 0, -64], foreR: [-20, 0, 0], armL: [-70, 0, 58], foreL: [-30, 0, 0]}
    }
    case 'lie':
      return {thighR: [-12, -8, -12], shinR: [26, 0, 0], thighL: [-30, 8, 14], shinL: [48, 0, 0], lean: [-88, 0, 0], torso: [-4, 0, 0], armR: [-14, 0, -58], foreR: [-20, 0, 0], armL: [-14, 0, 52], foreL: [-30, 0, 0], lying: 1}
    case 'wake':
      return {...ready, thighR: [-88, -10, -10], shinR: [104, 0, 0], thighL: [-20, 10, 10], shinL: [96, 0, 0], lean: [14, 0, 0], torso: [24, 0, 0], head: [-26, 0, 0]}
    case 'drop':
      return {...legs.hang, ...ready, lean: [8, 0, 0], armR: [10, 0, -46], armL: [10, 0, 46], foreL: [-20, 0, 0]}
    case 'act': {
      if (f.act?.super && f.act.super.kind !== 'flurry') {
        const b = f.act.super, k = f.act.t < b.wind ? ease(f.act.t / (b.wind * .7)) : 1
        const wind = {...legs.wide, torso: [20, 0, 0], head: [-14, 0, 0], armR: [20, 0, -44], foreR: [-60, 0, 0], armL: [20, 0, 44], foreL: [-60, 0, 0], lift: -1}
        return blend(wind, {...legs.wide, ...SHOTS[b.pose]}, k)
      }
      return {...(f.grounded ? legs.wide : legs.hang)}
    }
    case 'act_melee': return melee(f, clock)
    case 'win': return win(f, clock)
  }
  if (!f.grounded) {
    const up = f.vel.y > 4
    return up
      ? {...legs.hang, ...ready, lean: [10, 0, 0], torso: [2, 0, 0], head: [-6, 0, 0], armR: [22, 0, -20], armL: [24, 0, 26], foreL: [-20, 0, 0]}
      : {...legs.hang, ...ready, thighR: [-34, -6, -10], shinR: [46, 0, 0], thighL: [-10, 6, 12], shinL: [40, 0, 0], lean: [-4, 0, 0], torso: [6, 0, 0], armR: [6, 0, -34], armL: [0, 0, 42], foreL: [-26, 0, 0]}
  }
  const v = Math.hypot(f.vel.x, f.vel.z)
  return v > 4 ? run(f.stride || 0, blades) : stand(clock, blades)
}

function melee(f, clock) {
  const a = f.act
  if (!a) return stand(clock, true)
  if (a.phase === 'rush') {
    const first = SWINGS[a.move.hits[0].pose][0]
    if (a.guard) return {...legs.trail, lean: [30, 0, 0], torso: [6, -70, 0], head: [-20, 58, 0], armL: [-16, 0, 60], foreL: [-34, 0, 0], armR: [24, 0, -26], foreR: [-70, 0, 0]}
    return {...first, ...legs.trail, lean: [40, 0, 0], head: [-34, (first.head?.[1] || 0), 0], lift: 0}
  }
  if (a.phase === 'counter') return {...legs.wide, torso: [4, -34, 0], head: [0, 30, 0], armR: [-84, 40, 0], foreR: [-70, 0, 0], handR: [6, 0, 0], armL: [20, 0, 30], foreL: [-70, 0, 0], lift: -.4}
  if (a.phase === 'leap') return blend(SWINGS.cutDown[0], {...SWINGS.cutDown[0], ...legs.hang, lean: [18, 0, 0]}, 1)
  if (a.phase === 'after') return {...SWINGS.cutDown[1], lift: -1.2}
  const [wind, follow] = SWINGS[a.spec.pose] || SWINGS.cutR
  const k = a.t < a.spec.at * .7 ? 0 : snap((a.t - a.spec.at * .7) / Math.max(.07, a.spec.at * .55))
  const p = blend(wind, follow, k)
  return f.grounded ? p : {...p, footR: [18, 0, 0], footL: [22, 0, 0]}
}

export function win(f, clock) {
  const s = Math.sin(clock * 1.6)
  const id = f.unit.id
  if (id === 'am07') return {...legs.wide, torso: [-4, 18, 0], head: [-4, -10, 0], armR: [-150, -20, -26], foreR: [-20 + s * 2, 0, 0], handR: [30, 0, 0], armL: [4, 0, 40], foreL: [-30, 0, 0], handL: [50, 0, 0], blades: 1}
  if (id === 'nv09') return {...legs.wide, torso: [-6, 0, 0], head: [-10 + s, 0, 0], armR: [16, 0, -30], foreR: [-88, 60, 0], armL: [16, 0, 30], foreL: [-88, -60, 0]}
  if (id === 'in01') return {...legs.stand, torso: [-3, -14, 0], head: [-4, 14, 0], armR: [-168, 0, -10], foreR: [-6, 0, 0], armL: [-14, 0, 26], foreL: [-36, 0, 0]}
  return {...legs.stand, torso: [-2, -26, 0], head: [2, 24, 0], armR: [-34, 0, -22], foreR: [-120, 30, 0], armL: [6, 0, 16], foreL: [-24, 0, 0]}
}
