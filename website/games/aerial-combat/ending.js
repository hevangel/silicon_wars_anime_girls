// The way home. The fighter climbs away from its last fight, then the picture cuts to Carrier 88 at
// sunset, which watches it come back and land. Like sim.js this only moves numbers. world.js draws it.
import {
  TAU, clamp, damp, lerp, smoothstep, smootherstep,
  v3, v3Clone, v3Add, v3Sub, v3AddScaled, v3Norm, v3Lerp,
  qClone, qFromYXZ, qLookAt, qMul, qNorm, qRotateV3, qSlerp, basisFromQuat
} from './math.js'
import {EVENING, bayHeight} from './config.js'

const CLIMB = 6.4       // Seconds from the last explosion to the cut
const TOUCHDOWN = 8     // Seconds from the cut until the wheels meet the deck
const APPROACH = 52     // Metres a second, measured from the ship
const WIRE = 44         // Where on the deck the wheels touch. The bow points along -Z.
const ROLL = 46         // Length of the landing run
const STOP = ROLL * 2.4 / APPROACH
const FINISH = TOUCHDOWN + 7
const KNOTS = 9         // Ship speed
const WHEELS = 11.9     // Height of the fighter's origin with its wheels on the deck

// Camera set-ups after the cut, in seconds. Each one looks from a place on the ship or beside the fighter.
const SHOTS = [['watch', 0], ['glide', 4.7], ['touch', 7], ['crane', TOUCHDOWN + 1.15]]

/** Where the fighter is `t` seconds after the wheels touch (before that when negative), seen from the ship. */
export function landing(t) {
  if (t < 0) {
    const run = -t * APPROACH, sway = smoothstep((run - 25) / 260)
    return {
      pos: v3(Math.sin(run * 0.016) * 5 * sway, WHEELS + 0.0734 * (Math.hypot(run, 10) - 10), WIRE + run),
      pitch: 0.07 + Math.sin(run * 0.03) * 0.012, roll: Math.cos(run * 0.016) * 0.17 * sway, yaw: Math.sin(run * 0.016) * 0.03 * sway,
      deck: 0
    }
  }
  const k = clamp(t / STOP, 0, 1)
  return {
    pos: v3(0, WHEELS, WIRE - ROLL * (1 - (1 - k) ** 2.4)),
    pitch: 0.07 * Math.exp(-5 * t) - 0.055 * Math.exp(-2.4 * t) * Math.sin(8 * t), roll: 0.03 * Math.exp(-3 * t) * Math.sin(11 * t), yaw: 0,
    deck: smoothstep((t - 0.3) / 1.4)
  }
}

export class Ending {
  /** chase(player) returns the normal camera of the last stage, so the first shot grows out of it. */
  constructor(sim, chase) {
    this.sim = sim
    this.chase = chase
    this.time = 0           // Since the climb began
    this.clock = 0          // Since the cut
    this.evening = false
    this.shot = 'climb'
    this.deck = 0           // Weight on wheels
    this.prop = 1           // Propeller speed
    this.wire = null        // How far the arresting wire has been dragged
    this.done = false
    const p = sim.player, {forward} = basisFromQuat(p.quat), look = basisFromQuat(sim.camera.quat).forward
    this.from = {quat: qClone(p.quat), speed: p.speed}
    this.follow = v3Clone(p.pos) // What the camera hangs on to during the climb
    this.heading = Math.atan2(-forward.x, -forward.z)
    this.back = v3Norm(v3(-look.x, 0, -look.z), v3(0, 0, 1))
    // Sail out of the sunset, a few degrees off, so the fighter comes home beside the sun
    this.ship = {pos: v3(-80, 0, -40), yaw: Math.atan2(EVENING.sun[0], EVENING.sun[2]) + 0.12}
  }

  step(dt) {
    this.time += dt
    if (this.evening) this._home(dt)
    else {
      this._climb(dt)
      if (this.time >= CLIMB) this._cut()
    }
  }

  /** Jump to the last picture. */
  skip() {
    if (!this.evening) this._cut()
    this.clock = Math.max(this.clock, FINISH)
    this._home(0)
  }

  // ------------------------------------------------------- one: up and away
  _climb(dt) {
    const {sim, time: t, from} = this, p = sim.player, before = p.pos
    const pitch = 1.02 * smootherstep((t - 0.5) / 2.1), roll = TAU * smootherstep((t - 2.6) / 1.8)
    p.quat = qSlerp(from.quat, qFromYXZ(this.heading, pitch, -roll), smootherstep(t / 1.1))
    p.speed = lerp(from.speed, 205, smoothstep(t / 3))
    p.pos = v3AddScaled(p.pos, basisFromQuat(p.quat).forward, p.speed * dt)
    p.pos.y = Math.max(p.pos.y, bayHeight(p.pos.x, p.pos.z) + 12)
    p.boosting = true
    p.controls = {pitch: t > 0.4 && t < 2.2 ? 0.7 : 0, roll: t > 2.6 && t < 4.4 ? 0.8 : 0, yaw: 0, flaps: 0}

    // First the camera swings out beside the fighter and pulls up with it. Then it lets go: it stops
    // climbing, drops back below the clouds and leaves a chalk line over the islands.
    const swing = smootherstep((t - 0.3) / 2), free = smootherstep((t - 2.5) / 1.5), fall = smootherstep((t - 2.7) / (CLIMB - 2.5))
    this.follow = v3AddScaled(this.follow, v3Sub(p.pos, before), 1 - free)
    const side = v3(-this.back.z, 0, this.back.x), chase = this.chase(p)
    const pos = v3AddScaled(v3AddScaled(this.follow, this.back, lerp(23, 13, swing) + 440 * fall), side, 15 * swing + 90 * fall)
    pos.y = Math.max(lerp(this.follow.y + lerp(6, -5, swing), 92, fall), bayHeight(pos.x, pos.z) + 26)
    const gap = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z), rise = Math.atan2(p.pos.y - pos.y, gap)
    const look = v3AddScaled(v3(p.pos.x, pos.y + gap * Math.tan(rise - 0.31 * fall), p.pos.z), basisFromQuat(p.quat).forward, 5 * (1 - fall))
    const quat = qSlerp(chase.quat, qLookAt(pos, look, v3(0, 1, 0)), swing)
    const c = sim.camera, k = 1 - Math.exp(-(6.5 + swing * 9) * dt)
    c.pos = v3Lerp(v3AddScaled(c.pos, v3Sub(p.pos, before), 1 - free), v3Lerp(chase.pos, pos, smoothstep(t / 0.8)), k)
    c.quat = qSlerp(c.quat, quat, k)
    c.fov = damp(c.fov, lerp(lerp(66, 54, swing), 62, fall), 5, dt)
  }

  _cut() {
    this.evening = true
    this.clock = 0
    const p = this.sim.player
    p.boosting = false
    p.hp = p.maxHp
    this.sim.screenShake = 0
    this.sim.emit('cut')
    this._home(0)
  }

  // ------------------------------------------------------- two: the ship
  /** From ship space (bow along -Z, water at 0) to the world. */
  place(v) {
    return v3Add(this.ship.pos, qRotateV3(qFromYXZ(this.ship.yaw, 0, 0), v))
  }

  _home(dt) {
    const {sim, ship} = this, p = sim.player, before = this.clock
    // Time stretches while the wheels meet the deck
    const near = smoothstep((this.clock - TOUCHDOWN + 0.16) / 0.12) * (1 - smoothstep((this.clock - TOUCHDOWN - 0.3) / 0.4))
    dt *= 1 - 0.62 * near
    this.clock += dt
    const t = this.clock, down = t - TOUCHDOWN, turn = qFromYXZ(ship.yaw, 0, 0)
    ship.pos = v3Add(ship.pos, qRotateV3(turn, v3(0, 0, -KNOTS * dt)))

    const at = landing(down)
    this.local = at.pos
    this.deck = at.deck
    this.prop = 1 - smootherstep((down - STOP - 0.2) / 3)
    this.wire = down > 0 ? at.pos.z + 4.4 : null
    p.pos = this.place(at.pos)
    p.quat = qNorm(qMul(turn, qFromYXZ(at.yaw, at.pitch, -at.roll)))
    p.gear = 1 - smootherstep((t - 3.4) / 2.6)
    p.flaps = smoothstep((t - 2.6) / 2) * (1 - smoothstep((down - 2.6) / 1.6))
    p.controls = {pitch: down < 0 ? 0.35 + Math.sin(t * 5) * 0.12 : 0.8 * Math.exp(-down), roll: Math.sin(t * 3.1) * 0.25 * smoothstep(-down / 2), yaw: Math.sin(t * 2.3) * 0.2 * smoothstep(-down), flaps: p.flaps}
    p.speed = down < 0 ? 84 : lerp(84, 8, clamp(down / STOP, 0, 1))
    if (before < TOUCHDOWN && t >= TOUCHDOWN && t < FINISH) {
      sim.screenShake = 0.62
      sim.emit('touchdown', {pos: v3Clone(p.pos)})
      sim.emit('sfx', {name: 'touchdown'})
    }

    this.shot = SHOTS.findLast(([, start]) => t >= start)[0]
    const {eye, look, fov} = this._frame(t, down, at)
    const c = sim.camera
    c.pos = this.place(eye)
    c.quat = qLookAt(c.pos, this.place(look), v3(0, 1, 0))
    c.fov = fov
    if (t >= FINISH) this.done = true
  }

  /** Eye, target and lens of the current shot, in ship space. */
  _frame(t, down, at) {
    const p = at.pos
    if (this.shot === 'watch') {
      // Standing on the deck by the bow, looking back over the wires. The lens closes in as the speck grows.
      const k = t / 4.7, s = smootherstep(k)
      return {eye: v3(5 - k * 1.2, 12.5 + k * 1.3, -26 + k * 9), look: v3(p.x * 0.85 - lerp(26, 4, s), lerp(p.y - 6, 14.8, s), p.z), fov: lerp(30, 12.5, s)}
    }
    if (this.shot === 'glide') {
      // Off the wing, sliding in behind the tail while the deck grows ahead
      const s = smootherstep((t - 4.7) / 2.5)
      return {eye: v3Add(p, v3(lerp(-13, -4.4, s), lerp(0.6, 3.6, s), lerp(6, 17, s))), look: v3Lerp(v3Add(p, v3(0, 0.8, -4)), v3(-1, 12, 0), 0.02 + 0.44 * s), fov: 48}
    }
    if (this.shot === 'touch') {
      // Lying at the deck edge beside the wires. The head turns a little late.
      const late = landing(down - 0.07).pos
      return {eye: v3(11.8, 11.1, 35), look: v3(late.x, late.y - 0.7 + smoothstep(-down) * 1.5, late.z), fov: lerp(34, 50, smoothstep((down + 1.1) / 1.2))}
    }
    // Nose to nose as it stops, then up and back until the whole ship sails out of the sunset
    const k = smootherstep((down - 1.7) / 6.2), drift = Math.max(0, down - 1.7) * 0.35, u = 1 - k
    const path = [v3(3.6, 11.4, -19), v3(5, 20, -28), v3(22, 36, -66), v3(37, 29, -122)]
    const weigh = axis => u ** 3 * path[0][axis] + 3 * u * u * k * path[1][axis] + 3 * u * k * k * path[2][axis] + k ** 3 * path[3][axis]
    return {
      eye: v3(weigh('x') + drift, weigh('y'), weigh('z') - drift * 2),
      look: v3Lerp(v3(p.x, 12.4, p.z - 2), v3(-2, 19, 6), k), fov: lerp(43, 41, k)
    }
  }
}
