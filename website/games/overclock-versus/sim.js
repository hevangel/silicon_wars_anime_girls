// The whole fight without any drawing: movement, boost, lock-on, weapons, melee, damage and team cost.
// `world.events` collects what happened in a step for the renderer, the HUD and the sound.
import {UNITS, DRIVES, TEAM_COST, TIME_LIMIT, DOWN_LIMIT, LEVELS} from './config.js'
import {Brain} from './ai.js'

export const STEP = 1 / 60
export const ARENA = 185
const TAU = Math.PI * 2, GRAVITY = 62, HEIGHT = 18, RAD = Math.PI / 180

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI }
const toward = (v, to, by) => v < to ? Math.min(v + by, to) : Math.max(v - by, to)
const turn = (a, to, by) => a + clamp(wrap(to - a), -by, by)
const len3 = v => Math.hypot(v.x, v.y, v.z)

export class Random {
  constructor(seed) { this.s = seed >>> 0 || 1 }
  next() { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s >>> 0; return this.s / 4294967296 }
  range(a, b) { return a + (b - a) * this.next() }
}

export const IDLE = {x: 0, y: 0, jump: false, dash: false, step: null, main: false, melee: false, sub: false, shot: false, rush: false, burst: false, guard: false, swap: false, view: null}

let serial = 0

export class Fighter {
  constructor(world, slot, options) {
    const unit = UNITS[options.unit]
    Object.assign(this, {
      id: ++serial, world, slot, team: options.team, unit, drive: DRIVES[options.drive || 'blade'], human: !!options.human,
      boss: !!options.boss, scale: options.boss ? 2.1 : 1, cost: options.boss ? TEAM_COST : unit.cost,
    })
    this.maxHp = Math.round(unit.hp * (this.boss ? 4.2 : 1))
    this.level = options.level || LEVELS.normal
    this.brain = this.human ? null : new Brain(this, this.level)
    this.pos = {x: 0, y: 0, z: 0}
    this.vel = {x: 0, y: 0, z: 0}
    this.ex = this.boss ? 100 : 0
    this.combo = {hits: 0, dmg: 0, t: 0}
    this.score = {dmg: 0, kills: 0, deaths: 0}
    this.radius = 4.2 * this.scale
    this.height = HEIGHT * this.scale
    this.ready()
  }

  /** Fresh frame: at the start and after every respawn. */
  ready(hp = this.maxHp) {
    Object.assign(this, {
      hp, state: 'free', t: 0, boost: 100, over: false, gun: null, act: null, down: 0, corr: 1, heal: 0, safe: 0, freeze: 0,
      yaw: this.yaw || 0, grounded: true, burst: 0, burstUsed: false, still: 0, cuts: 0, dashDir: 0, target: this.target || null, lowSaid: false, armour: 0,
    })
    this.vel.x = this.vel.y = this.vel.z = 0
    this.ammo = {}
    for (const slot of ['main', 'sub', 'shot']) this.ammo[slot] = {n: this.unit[slot].ammo, t: 0}
  }

  get alive() { return this.state !== 'dead' }
  get busy() { return ['stagger', 'down', 'lie', 'wake', 'dead', 'drop'].includes(this.state) }
  get mid() { return this.pos.y + this.height * .58 }
  get invulnerable() { return this.safe > 0 || this.state === 'lie' || this.state === 'wake' || this.state === 'drop' || this.state === 'dead' }
  get bursting() { return this.burst > 0 }
  mult(key) { return this.burst > 0 ? this.drive[key] || 1 : 1 }

  distance(o) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) }
  bearing(o) { return Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z) }
  /** Red lock: close enough for homing. */
  locked(o = this.target) { return !!o && o.alive && Math.hypot(this.distance(o), o.pos.y - this.pos.y) < this.unit.lock * (this.boss ? 1.3 : 1) }

  enter(state, extra) { this.state = state; this.t = 0; Object.assign(this, extra) }
}

export class World {
  constructor({fighters, blocks = [], seed = 1, time = TIME_LIMIT, training = false}) {
    this.random = new Random(seed)
    this.blocks = blocks.map(b => ({...b, hp: b.hp ?? Infinity, alive: true}))
    this.time = time
    this.training = training
    this.clock = 0
    this.events = []
    this.shots = []
    this.lasers = []
    this.bits = []
    this.waves = []
    this.cost = [TEAM_COST, TEAM_COST]
    this.over = null
    this.fighters = fighters.map((f, i) => new Fighter(this, i, f))
    const seats = [0, 0]
    for (const f of this.fighters) {
      const n = seats[f.team]++, side = f.team ? 1 : -1
      const alone = this.fighters.filter(o => o.team === f.team).length === 1
      f.pos.x = alone ? 0 : (n ? 26 : -26) * side
      f.pos.z = 78 * side
      f.yaw = f.team ? Math.PI : 0
    }
    for (const f of this.fighters) f.target = this.foes(f)[f.slot % 2] || this.foes(f)[0]
  }

  foes(f) { return this.fighters.filter(o => o.team !== f.team) }
  mate(f) { return this.fighters.find(o => o.team === f.team && o !== f) }
  emit(type, data) { this.events.push({type, ...data}) }

  // ---------------------------------------------------------------- terrain
  floor(x, z, y, r = 2) {
    let top = 0
    for (const b of this.blocks) {
      if (b.alive && Math.abs(x - b.x) < b.w / 2 + r * .4 && Math.abs(z - b.z) < b.d / 2 + r * .4 && y >= b.h - 2.5) top = Math.max(top, b.h)
    }
    return top
  }

  collide(f) {
    const p = f.pos, r = f.radius * .85
    for (const b of this.blocks) {
      if (!b.alive || p.y >= b.h - 2.4) continue
      const dx = p.x - b.x, dz = p.z - b.z, ox = b.w / 2 + r - Math.abs(dx), oz = b.d / 2 + r - Math.abs(dz)
      if (ox > 0 && oz > 0) {
        if (ox < oz) p.x += Math.sign(dx || 1) * ox
        else p.z += Math.sign(dz || 1) * oz
        if (f.boss) this.damageBlock(b, 60)
      }
    }
    const d = Math.hypot(p.x, p.z), limit = ARENA - r
    if (d > limit) { p.x *= limit / d; p.z *= limit / d; f.atWall = true } else f.atWall = false
    for (const o of this.fighters) {
      if (o === f || !o.alive || o.state === 'down' || f.state === 'down') continue
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z, gap = (f.radius + o.radius) * .8, near = Math.hypot(dx, dz)
      if (near < gap && Math.abs(p.y - o.pos.y) < f.height * .8) {
        const k = (gap - near) / (near || 1) * .5
        p.x += (dx || .1) * k; p.z += dz * k
      }
    }
  }

  damageBlock(b, dmg) {
    if (b.hp === Infinity || !b.alive) return
    b.hp -= dmg
    if (b.hp <= 0) { b.alive = false; this.emit('collapse', {block: b}) }
  }

  /** First building or floor between two points, as a fraction, or null. */
  blocked(a, b) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4))
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k
      if (y < .2) return {k, block: null}
      for (const c of this.blocks) if (c.alive && y < c.h && Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) return {k, block: c}
    }
    return null
  }

  // ---------------------------------------------------------------- one tick
  step(controls = {}) {
    const dt = STEP
    this.clock += dt
    if (!this.over && !this.training) {
      this.time -= dt
      if (this.time <= 0) { this.time = 0; this.finish(this.cost[0] > this.cost[1] ? 0 : this.cost[1] > this.cost[0] ? 1 : -1, 'time') }
    }
    for (const f of this.fighters) {
      const ctl = this.over ? IDLE : f.human ? controls[f.slot] || IDLE : f.brain.think(this, dt)
      this.update(f, ctl, dt)
    }
    this.updateShots(dt)
    this.updateLasers(dt)
    this.updateBits(dt)
    this.updateWaves(dt)
  }

  update(f, ctl, dt) {
    f.t += f.freeze > 0 ? 0 : dt
    f.safe = Math.max(0, f.safe - dt)
    f.armour = Math.max(0, f.armour - dt)
    f.combo.t -= dt
    if (f.combo.t <= 0) f.combo.hits = f.combo.dmg = 0
    if (f.state === 'dead') {
      if (f.t > 2.6 && !this.over) this.respawn(f)
      return
    }
    // Damage scaling wears off once the target has been standing for a while
    if (!f.busy) { f.heal += dt; if (f.heal > 1.6) { f.down = Math.max(0, f.down - dt * 3); f.corr = Math.min(1, f.corr + dt * .8) } }
    for (const key in f.ammo) {
      const a = f.ammo[key], w = f.unit[key]
      if (a.n < w.ammo) {
        a.t += dt * f.mult('reload')
        if (a.t >= w.reload) { a.t = 0; a.n = w.reload > 4.5 ? w.ammo : a.n + 1 }
      }
    }
    if (f.burst > 0) {
      f.burst -= dt
      f.ex = Math.max(0, f.burst / f.burstFull * f.burstFrom)
      if (f.boss) { f.burst = Math.max(f.burst, 1); f.ex = 100 }
      if (f.burst <= 0) { f.burst = 0; f.ex = 0; this.emit('burstEnd', {f}) }
    } else if (!this.over) f.ex = Math.min(100, f.ex + dt * .35)
    if (f.human) ctl = this.remember(f, ctl, dt)
    if (f.freeze > 0) { f.freeze -= dt; return }
    if (f.target && !f.target.alive && !this.foes(f).every(o => !o.alive)) this.swap(f)
    if (ctl.swap) this.swap(f)
    if (ctl.burst) this.tryBurst(f)

    // Stick to world direction
    const mag = Math.min(1, Math.hypot(ctl.x, ctl.y))
    const view = ctl.view ?? (f.target ? f.bearing(f.target) : f.yaw)
    const dir = mag > .25 ? view + Math.atan2(-ctl.x, ctl.y) : null
    this['on_' + f.state](f, ctl, dt, dir, mag, view)
    if (f.gun) this.updateGun(f, dt)

    f.pos.x += f.vel.x * dt; f.pos.y += f.vel.y * dt; f.pos.z += f.vel.z * dt
    const floor = this.floor(f.pos.x, f.pos.z, f.pos.y, f.radius)
    const was = f.grounded
    if (f.pos.y <= floor && f.vel.y <= 0) {
      f.pos.y = floor
      const hard = f.vel.y
      f.vel.y = 0
      f.grounded = true
      if (!was) this.touchdown(f, hard)
    } else f.grounded = false
    this.collide(f)
  }

  /** Keep a press for a moment, so one made during a hit pause or a landing still counts. Starting a move uses it up. */
  remember(f, ctl, dt) {
    const kept = f.presses ||= {}, out = {...ctl}
    for (const k of ['main', 'sub', 'shot', 'melee', 'rush', 'burst', 'dash', 'step']) {
      if (ctl[k]) { if (!f.ammo[k] || f.ammo[k].n > 0) kept[k] = {value: ctl[k], t: .2} }
      else if (kept[k]) { if ((kept[k].t -= f.freeze > 0 ? 0 : dt) > 0) out[k] = kept[k].value; else delete kept[k] }
    }
    return out
  }

  touchdown(f, speed) {
    this.emit('land', {f, speed: -speed})
    if (f.state === 'down') { f.enter('lie'); f.vel.x *= .3; f.vel.z *= .3; f.gun = null }
    else if (f.state === 'free' || (f.state === 'dash' && f.over)) {
      const spent = 1 - f.boost / 100
      const lag = (f.over ? .72 : .13 + .42 * spent ** 1.4) * (f.bursting && f.drive === DRIVES.cool ? .35 : 1) * (f.boss ? .5 : 1)
      f.enter('land', {lag})
    }
  }

  swap(f) {
    const foes = this.foes(f).filter(o => o.alive)
    if (!foes.length) return
    const i = foes.indexOf(f.target)
    f.target = foes[(i + 1) % foes.length]
    if (f.human) this.emit('swap', {f})
  }

  spend(f, amount) {
    f.boost -= amount * f.mult('thrift') * 100 / f.unit.tank
    if (f.boost <= 0) { f.boost = 0; if (!f.over) { f.over = true; this.emit('overheat', {f}) } return false }
    return true
  }

  // ---------------------------------------------------------------- states
  /** Everything a pilot may do out of a neutral or cancelled state. Returns true when something started. */
  options(f, ctl, dir, {move = true, guns = true, melee = true} = {}) {
    if (move && !f.over && f.boost > 4) {
      if (ctl.step) return this.startStep(f, ctl)
      if (ctl.dash) return this.startDash(f, dir)
    }
    if (ctl.guard && !f.over && f.boost > 8 && f.state !== 'act') { f.enter('guard'); f.gun = null; return true }
    if (melee && ctl.rush) { this.startRush(f, f.unit.rush, 'rush'); return true }
    if (melee && ctl.melee) {
      const m = f.unit.melee
      const side = Math.abs(ctl.x) > .5 && Math.abs(ctl.x) > Math.abs(ctl.y), front = ctl.y > .5
      this.startRush(f, {kind: 'melee', hits: side ? m.side : front ? m.front : m.neutral, speed: m.rush, time: m.time, reach: m.reach, wrap: side ? -Math.sign(ctl.x) : 0}, 'melee')
      return true
    }
    if (guns && !f.gun) {
      for (const slot of ['shot', 'sub', 'main']) if (ctl[slot] && this.startShot(f, slot)) return f.state === 'act'
    }
    return false
  }

  on_free(f, ctl, dt, dir, mag) {
    if (this.options(f, ctl, dir)) return
    const slow = f.gun ? .72 : 1
    if (ctl.jump && !f.over && f.boost > 0 && f.state === 'free') {
      if (f.grounded) this.emit('jump', {f})
      f.vel.y = toward(f.vel.y, f.unit.rise, 220 * dt)
      this.spend(f, 34 * dt)
      f.grounded = false
      f.still = 0
    } else if (!f.grounded) f.vel.y = Math.max(f.vel.y - GRAVITY * dt, -52)
    if (dir !== null) {
      const speed = (f.grounded ? f.unit.walk : 27) * mag * slow
      const grip = f.grounded ? 130 : 46
      f.vel.x = toward(f.vel.x, Math.sin(dir) * speed, grip * dt)
      f.vel.z = toward(f.vel.z, Math.cos(dir) * speed, grip * dt)
      f.yaw = turn(f.yaw, dir, (f.grounded ? 9 : 5) * dt)
    } else {
      const grip = f.grounded ? 150 : 20
      f.vel.x = toward(f.vel.x, 0, grip * dt)
      f.vel.z = toward(f.vel.z, 0, grip * dt)
    }
    if (f.grounded) { f.still += dt; if (f.still > .12) { f.boost = Math.min(100, f.boost + 420 * dt); f.over = false } } else f.still = 0
  }

  startDash(f, dir) {
    if (f.act) this.drop(f)
    f.enter('dash', {dashDir: dir ?? f.yaw, act: null, presses: {}})
    f.yaw = f.dashDir
    this.spend(f, 11)
    f.vel.y = f.grounded ? 9 : Math.max(0, f.vel.y * .2)
    f.grounded = false
    f.still = 0
    this.emit('dash', {f})
    return true
  }

  on_dash(f, ctl, dt, dir) {
    if (f.t > .16 && this.options(f, ctl, dir)) return
    if (f.t <= .16 && this.options(f, {...ctl, dash: false}, dir)) return
    if (dir !== null) f.dashDir = turn(f.dashDir, dir, 2.7 * dt)
    f.yaw = turn(f.yaw, f.dashDir, 12 * dt)
    const speed = f.unit.dash * f.mult('dash') * (1 + .35 * Math.max(0, 1 - f.t / .22))
    f.vel.x = Math.sin(f.dashDir) * speed
    f.vel.z = Math.cos(f.dashDir) * speed
    f.vel.y = toward(f.vel.y, 0, 60 * dt)
    const fuel = this.spend(f, 25 * dt)
    if (!fuel || (f.t > .26 && dir === null && !ctl.jump)) { f.enter('free'); f.vel.x *= .62; f.vel.z *= .62 }
  }

  startStep(f, ctl) {
    if (f.act) this.drop(f)
    const view = f.target ? f.bearing(f.target) : f.yaw
    f.enter('step', {stepDir: view + Math.atan2(-ctl.step.x, ctl.step.y), act: null, gun: null, presses: {}})
    this.spend(f, 13)
    f.vel.y = Math.max(0, f.vel.y * .3)
    f.still = 0
    this.cut(f)
    this.emit('step', {f, dir: f.stepDir})
    return true
  }

  /** A step breaks the homing of everything that chases this mech. */
  cut(f) {
    f.cuts++
    for (const s of this.shots) if (s.target === f) s.target = null
    for (const o of this.fighters) if (o.act && o.act.phase === 'rush' && o.target === f) o.act.lost = true
  }

  on_step(f, ctl, dt, dir) {
    if (f.t > .14 && this.options(f, ctl, dir)) return
    const k = Math.max(0, 1 - f.t / .34)
    f.vel.x = Math.sin(f.stepDir) * 92 * k
    f.vel.z = Math.cos(f.stepDir) * 92 * k
    f.vel.y = f.grounded ? 0 : toward(f.vel.y, 0, 90 * dt)
    if (f.target) f.yaw = turn(f.yaw, f.bearing(f.target), 16 * dt)
    if (f.t > .32) f.enter('free')
  }

  on_land(f, ctl, dt) {
    f.vel.x = toward(f.vel.x, 0, 170 * dt)
    f.vel.z = toward(f.vel.z, 0, 170 * dt)
    if (f.t >= f.lag) { f.boost = 100; f.over = false; f.enter('free') }
  }

  on_guard(f, ctl, dt) {
    f.vel.x = toward(f.vel.x, 0, 90 * dt)
    f.vel.z = toward(f.vel.z, 0, 90 * dt)
    f.vel.y = f.grounded ? 0 : toward(f.vel.y, -4, 90 * dt)
    if (f.target) f.yaw = turn(f.yaw, f.bearing(f.target), 7 * dt)
    const fuel = this.spend(f, 14 * dt)
    if (!fuel || (f.t > .3 && !ctl.guard)) f.enter('free')
  }

  /** Does the shield face the attack? */
  shields(f, x, z) {
    const guarding = f.state === 'guard' && f.t > .05 || (f.act && f.act.guard && f.act.phase === 'rush')
    return guarding && Math.abs(wrap(Math.atan2(x - f.pos.x, z - f.pos.z) - f.yaw)) < 1.15
  }

  on_stagger(f, ctl, dt) {
    f.vel.x = toward(f.vel.x, 0, 46 * dt)
    f.vel.z = toward(f.vel.z, 0, 46 * dt)
    f.vel.y = f.grounded ? Math.min(0, f.vel.y) : Math.max(f.vel.y - GRAVITY * .35 * dt, -20)
    if (f.t > f.stun) f.enter('free')
  }

  on_down(f, ctl, dt) {
    f.vel.y -= GRAVITY * .8 * dt
    f.vel.x *= 1 - .5 * dt
    f.vel.z *= 1 - .5 * dt
    // Catch the fall with the boosters unless the frame was floored for good
    if (f.t > .6 && f.down < DOWN_LIMIT && (ctl.jump || ctl.dash) && f.boost > 25) {
      this.spend(f, 25)
      f.vel.y = 6
      f.enter('free')
      f.safe = .25
      this.emit('recover', {f})
    }
  }

  on_lie(f, ctl, dt) {
    f.vel.x = toward(f.vel.x, 0, 60 * dt)
    f.vel.z = toward(f.vel.z, 0, 60 * dt)
    if (f.t > .75 && (f.t > 1.15 || ctl.jump || ctl.dash || ctl.x || ctl.y)) { f.enter('wake'); f.boost = 100; f.over = false; f.down = 0; f.corr = 1 }
  }

  on_wake(f) { if (f.t > .42) { f.enter('free'); f.safe = 1.1 } }

  on_drop(f, ctl, dt) {
    f.vel.y = -70
    if (f.grounded) { f.vel.y = 0; f.enter('free'); f.safe = 1.8; f.boost = 100; this.emit('arrive', {f}) }
  }

  on_dead() {}

  // ---------------------------------------------------------------- shooting
  startShot(f, slot) {
    const w = f.unit[slot], a = f.ammo[slot]
    if (a.n <= 0) { if (f.human) this.emit('empty', {f, slot}); return false }
    if (f.over && w.root && !f.grounded) return false
    a.n--
    f.presses = {}
    if (a.n === w.ammo - 1) a.t = 0
    // Shooting far behind the back plants the feet and swings the body round
    const behind = f.target && Math.abs(wrap(f.bearing(f.target) - f.yaw)) > 1.95
    const gun = {slot, w, t: 0, fired: 0, locked: f.locked(), target: f.target}
    if (w.root || behind) {
      f.enter('act', {act: {phase: 'shoot', slot, pose: w.pose, behind}})
      f.vel.x *= .4; f.vel.z *= .4
    }
    f.gun = gun
    this.emit('aim', {f, slot, w})
    return true
  }

  on_act(f, ctl, dt, dir) {
    f.vel.x = toward(f.vel.x, 0, 130 * dt)
    f.vel.z = toward(f.vel.z, 0, 130 * dt)
    f.vel.y = f.grounded ? 0 : toward(f.vel.y, -3, 130 * dt)
    if (f.target) f.yaw = turn(f.yaw, f.bearing(f.target), 13 * dt)
    if (f.act.super) return this.updateSuper(f, dt)
    if (this.options(f, ctl, dir, {guns: false, melee: f.gun?.fired > 0})) return
    if (!f.gun) f.enter('free', {act: null})
  }

  /** Leave an attack early: whatever was not fired yet is lost. */
  drop(f) {
    if (f.gun && f.act) f.gun = null
    f.act = null
  }

  /** Where a shot leaves the mech. The renderer may supply exact muzzle positions through `muzzles`. */
  muzzle(f, name) {
    const known = f.muzzles?.[name]
    if (known) return {x: known.x, y: known.y, z: known.z}
    const side = /R$/.test(name) ? -1 : 1, s = f.scale
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw)
    const high = name.startsWith('muzzle') ? 16 : 11.5, out = name.startsWith('vent') ? 1.4 : 3
    return {x: f.pos.x + (fx * 7 + fz * out * side) * s, y: f.pos.y + high * s, z: f.pos.z + (fz * 7 - fx * out * side) * s}
  }

  /** Lead the target a little, then turn into a unit vector. */
  aim(from, f, w, target, locked) {
    let x = Math.sin(f.yaw), y = 0, z = Math.cos(f.yaw)
    if (target) {
      const p = target.pos
      let tx = p.x, ty = target.mid, tz = p.z
      if (locked && w.speed) {
        const time = Math.min(.8, Math.hypot(tx - from.x, tz - from.z) / w.speed) * .3
        tx += target.vel.x * time; tz += target.vel.z * time; ty += clamp(target.vel.y, -30, 30) * time * .6
      }
      x = tx - from.x; y = ty - from.y; z = tz - from.z
    }
    const l = Math.hypot(x, y, z) || 1
    return {x: x / l, y: y / l, z: z / l}
  }

  updateGun(f, dt) {
    const g = f.gun, w = g.w
    g.t += dt
    const volleys = w.burst || 1
    while (g.fired < volleys && g.t >= w.wind + g.fired * (w.gap || 0)) {
      g.fired++
      if (w.type === 'laser') this.fireLaser(f, w, g)
      else if (w.type === 'bits') this.deploy(f, w, g)
      else this.fire(f, w, g)
    }
    const hold = w.type === 'laser' ? w.time : 0
    if (g.t >= w.wind + (volleys - 1) * (w.gap || 0) + hold + w.recover) f.gun = null
  }

  fire(f, w, g) {
    const tips = w.twin ? w.muzzle : [w.muzzle[(g.fired - 1) % w.muzzle.length]]
    for (const tip of tips) {
      const from = this.muzzle(f, tip), aim = this.aim(from, f, w, g.target, g.locked)
      const n = w.count || 1
      for (let i = 0; i < n; i++) {
        let a = (i - (n - 1) / 2) * (w.fan || 0) * RAD, lift = 0
        if (w.spread) { a += this.random.range(-1, 1) * w.spread * RAD; lift = this.random.range(-1, 1) * w.spread * RAD * .6 }
        const c = Math.cos(a), s = Math.sin(a)
        this.spawn(f, w, from, {x: aim.x * c + aim.z * s, y: aim.y + lift, z: aim.z * c - aim.x * s}, g.locked ? g.target : null)
      }
      this.emit('fire', {f, w, slot: g.slot, tip, from, dir: aim})
    }
  }

  spawn(f, w, from, dir, target, extra) {
    const shot = {
      id: ++serial, owner: f, team: f.team, w, kind: w.kind, x: from.x, y: from.y, z: from.z, px: from.x, py: from.y, pz: from.z, dir: {...dir},
      speed: w.speed, homing: w.homing * RAD, radius: w.radius * (f.boss ? 1.6 : 1), target, t: 0, life: w.life, pierce: w.pierce || 0, next: new Map(), ...extra,
    }
    this.shots.push(shot)
    return shot
  }

  updateShots(dt) {
    for (const s of this.shots) {
      s.t += dt
      s.px = s.x; s.py = s.y; s.pz = s.z
      const o = s.target
      if (o && o.alive && !o.invulnerable) {
        const x = o.pos.x - s.x, y = o.mid - s.y, z = o.pos.z - s.z, l = Math.hypot(x, y, z) || 1
        const dot = (x * s.dir.x + y * s.dir.y + z * s.dir.z) / l
        if (dot < .1 && s.kind !== 'disc' && s.kind !== 'dragon') s.target = null
        else this.bend(s, x / l, y / l, z / l, dot, s.homing * dt)
      }
      s.x += s.dir.x * s.speed * dt; s.y += s.dir.y * s.speed * dt; s.z += s.dir.z * s.speed * dt
      const wall = this.blocked({x: s.px, y: s.py, z: s.pz}, s)
      const reach = wall ? wall.k : 1
      for (const f of this.fighters) {
        if (f.team === s.team || !f.alive || (s.next.get(f) || 0) > s.t) continue
        const k = this.touch(s, f)
        if (k === null || k > reach) continue
        s.next.set(f, s.t + .13)
        const at = {x: s.px + (s.x - s.px) * k, y: s.py + (s.y - s.py) * k, z: s.pz + (s.z - s.pz) * k}
        if (f.invulnerable) continue
        const result = this.hit(f, s.owner, s.w, at, {x: s.dir.x, z: s.dir.z}, 'shot')
        if (result === 'guard' || --s.pierce < 0) { s.dead = true; break }
      }
      if (!s.dead && wall && s.kind !== 'dragon') {
        s.dead = true
        const at = {x: s.px + (s.x - s.px) * wall.k, y: Math.max(0, s.py + (s.y - s.py) * wall.k), z: s.pz + (s.z - s.pz) * wall.k}
        if (wall.block) this.damageBlock(wall.block, s.w.dmg)
        this.emit('splash', {at, s})
      }
      if (s.kind === 'dragon' && s.y < 4) { s.y = 4; s.dir.y = Math.max(s.dir.y, .02) }
      if (s.t > s.life || Math.hypot(s.x, s.z) > ARENA + 160 || s.y > 260) s.dead = true
    }
    this.shots = this.shots.filter(s => !s.dead)
  }

  bend(s, x, y, z, dot, by) {
    const angle = Math.acos(clamp(dot, -1, 1))
    if (angle < 1e-4) return
    const k = Math.min(1, by / angle), d = s.dir
    // Spherical step toward the target
    const sin = Math.sin(angle), a = Math.sin((1 - k) * angle) / sin, b = Math.sin(k * angle) / sin
    if (!isFinite(a) || sin < 1e-3) { d.x = x; d.y = y; d.z = z; return }
    d.x = d.x * a + x * b; d.y = d.y * a + y * b; d.z = d.z * a + z * b
    const l = len3(d); d.x /= l; d.y /= l; d.z /= l
  }

  /** Sweep a moving sphere against the upright capsule of a mech. Returns the fraction or null. */
  touch(s, f) {
    const r = s.radius + f.radius * .72, low = f.pos.y + 2, high = f.pos.y + f.height - 2
    const steps = Math.max(1, Math.ceil(s.speed * STEP / 2.2))
    for (let i = 0; i <= steps; i++) {
      const k = i / steps, y = s.py + (s.y - s.py) * k
      const dx = s.px + (s.x - s.px) * k - f.pos.x, dz = s.pz + (s.z - s.pz) * k - f.pos.z, dy = y - clamp(y, low, high)
      if (dx * dx + dy * dy + dz * dz < r * r) return k
    }
    return null
  }

  // ---------------------------------------------------------------- lasers, bits, shock waves
  fireLaser(f, w, g, more = {}) {
    const from = this.muzzle(f, w.muzzle[0])
    const laser = {id: ++serial, f, w, t: 0, tips: w.muzzle, tick: 0, dir: this.aim(from, f, w, g.target, false), target: g.target, x: from.x, y: from.y, z: from.z, length: 320, fan: 0, ...more}
    this.lasers.push(laser)
    this.emit('laser', {f, w, laser})
    return laser
  }

  updateLasers(dt) {
    for (const l of this.lasers) {
      const {f, w} = l
      l.t += dt
      if (l.t > w.time || (f.state !== 'act' && !l.free)) { l.dead = true; continue }
      const tips = l.tips.map(t => this.muzzle(f, t))
      l.x = tips.reduce((s, p) => s + p.x, 0) / tips.length
      l.y = tips.reduce((s, p) => s + p.y, 0) / tips.length
      l.z = tips.reduce((s, p) => s + p.z, 0) / tips.length
      const o = l.target
      if (o?.alive && w.turn) {
        const x = o.pos.x - l.x, y = o.mid - l.y, z = o.pos.z - l.z, d = Math.hypot(x, y, z) || 1
        this.bend(l, x / d, y / d, z / d, (x * l.dir.x + y * l.dir.y + z * l.dir.z) / d, w.turn * RAD * dt)
      }
      const c = Math.cos(l.fan), s = Math.sin(l.fan)
      l.out = {x: l.dir.x * c + l.dir.z * s, y: l.dir.y, z: l.dir.z * c - l.dir.x * s}
      const end = {x: l.x + l.out.x * 320, y: l.y + l.out.y * 320, z: l.z + l.out.z * 320}
      const wall = this.blocked(l, end)
      l.length = 320 * (wall ? wall.k : 1)
      l.tick -= dt
      if (l.tick > 0) continue
      l.tick = w.time / w.ticks
      l.count = (l.count || 0) + 1
      if (wall?.block) this.damageBlock(wall.block, w.dmg * 1.4)
      for (const t of this.fighters) {
        if (t.team === f.team || !t.alive || t.invulnerable) continue
        const along = (t.pos.x - l.x) * l.out.x + (t.mid - l.y) * l.out.y + (t.pos.z - l.z) * l.out.z
        if (along < 0 || along > l.length + 4) continue
        const px = l.x + l.out.x * along, py = l.y + l.out.y * along, pz = l.z + l.out.z * along
        const dy = py - clamp(py, t.pos.y + 2, t.pos.y + t.height - 1)
        if (Math.hypot(px - t.pos.x, dy, pz - t.pos.z) > w.radius * (f.boss ? 1.5 : 1) + t.radius * .7) continue
        const spec = l.count >= w.ticks && w.last ? {...w, react: w.last} : w
        this.hit(t, f, spec, {x: px, y: py, z: pz}, l.out, 'laser')
      }
    }
    this.lasers = this.lasers.filter(l => !l.dead)
  }

  deploy(f, w, g) {
    for (let i = 0; i < w.count; i++) {
      this.bits.push({id: ++serial, f, w, i, t: 0, target: g.target, locked: g.locked, fired: false, x: f.pos.x, y: f.pos.y + 13, z: f.pos.z, phase: i / w.count * TAU + this.random.range(0, 1), aim: {x: 0, y: 0, z: 1}})
    }
    this.emit('deploy', {f, w})
  }

  updateBits(dt) {
    for (const b of this.bits) {
      b.t += dt
      const o = b.target
      if (!o?.alive || b.t > 2.6 || !b.f.alive) { b.dead = true; continue }
      const a = b.phase + b.t * .8, r = 30
      const tx = o.pos.x + Math.sin(a) * r, tz = o.pos.z + Math.cos(a) * r, ty = o.mid + 9 + Math.sin(b.phase * 3) * 7
      const k = 1 - Math.exp(-4.2 * dt)
      if (!b.fired) { b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.z += (tz - b.z) * k }
      const l = Math.hypot(o.pos.x - b.x, o.mid - b.y, o.pos.z - b.z) || 1
      if (!b.fired) b.aim = {x: (o.pos.x - b.x) / l, y: (o.mid - b.y) / l, z: (o.pos.z - b.z) / l}
      if (!b.fired && b.t > .95 + b.i * .2) {
        b.fired = true
        this.spawn(b.f, b.w, b, b.aim, null)
        this.emit('fire', {f: b.f, w: b.w, slot: 'bit', from: {x: b.x, y: b.y, z: b.z}, dir: b.aim})
      }
      if (b.fired && b.t > 1.4 + b.i * .2) b.dead = true
    }
    this.bits = this.bits.filter(b => !b.dead)
  }

  updateWaves(dt) {
    for (const v of this.waves) {
      v.t += dt
      if (v.delay > 0) { v.delay -= dt; if (v.delay <= 0) { v.t = 0; this.emit('strike', {v}) } else continue }
      v.r = v.radius * Math.min(1, v.t / v.time)
      for (const f of this.fighters) {
        if (f.team === v.f.team || !f.alive || f.invulnerable || v.hits.has(f)) continue
        const d = Math.hypot(f.pos.x - v.x, f.pos.z - v.z)
        if (d < v.r + f.radius * .6 && (v.tall ? f.pos.y < v.y + 60 : Math.abs(f.pos.y - v.y) < 5)) {
          v.hits.add(f)
          this.hit(f, v.f, v.spec, {x: f.pos.x, y: f.mid, z: f.pos.z}, {x: f.pos.x - v.x, z: f.pos.z - v.z}, 'shot')
        }
      }
      if (v.t > v.time) v.dead = true
    }
    this.waves = this.waves.filter(v => !v.dead)
  }

  // ---------------------------------------------------------------- melee
  startRush(f, move, key) {
    f.gun = null
    f.presses = {}
    const near = f.locked() && f.distance(f.target) < 95 * f.mult('rush')
    f.enter('act_melee', {act: {phase: move.kind === 'counter' ? 'counter' : move.kind === 'quake' ? 'leap' : 'rush', move, key, hit: 0, t: 0, guard: move.guard, lost: !near, landed: false, queued: false}})
    if (move.kind === 'quake') { f.vel.y = 46; f.grounded = false; f.act.guard = false; f.armour = .5 }
    this.emit('rush', {f, move, key})
  }

  on_act_melee(f, ctl, dt, dir) {
    const a = f.act, m = a.move, o = f.target
    a.t += dt
    // Any swing can be cancelled into a step or a dash while there is boost left
    if ((ctl.step || ctl.dash) && !f.over && f.boost > 8 && a.t > .08 && !a.super) { if (this.options(f, ctl, dir, {guns: false, melee: false})) return }
    if (ctl.melee && a.phase === 'swing') { a.queued = true; f.presses = {} }
    this['melee_' + a.phase](f, a, m, o, dt)
  }

  face(f, o, dt, speed = 14) { if (o) f.yaw = turn(f.yaw, f.bearing(o), speed * dt) }

  melee_rush(f, a, m, o, dt) {
    const speed = m.speed * f.mult('rush')
    const reach = (m.hits?.[0].reach || m.reach || 9) * f.scale + (o ? o.radius * .5 : 0)
    if (!a.lost && o?.alive) {
      const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z), gapY = o.pos.y - f.pos.y
      let heading = f.bearing(o)
      if (m.wrap) heading += m.wrap * clamp((d - 9) / 32, 0, 1) * .95          // Side attacks curve around shots
      f.yaw = turn(f.yaw, heading, 11 * dt)
      f.vel.y = clamp(gapY * 5, -speed * .75, speed * .75)
      if (d < reach && Math.abs(gapY) < 11 * f.scale) return this.swing(f, a, 0)
      // Two blades meeting: both bounce off
      if (d < reach * 1.35 && o.act?.phase === 'rush' && o.target === f && !o.act.lost && !f.boss && !o.boss) return this.clash(f, o)
    } else f.vel.y = f.grounded ? 0 : toward(f.vel.y, -2, 100 * dt)
    f.vel.x = Math.sin(f.yaw) * speed
    f.vel.z = Math.cos(f.yaw) * speed
    const fuel = this.spend(f, 17 * dt)
    if (a.t > m.time * (a.lost ? .42 : f.mult('rush')) || !fuel) this.swing(f, a, 0)
  }

  clash(f, o) {
    const at = {x: (f.pos.x + o.pos.x) / 2, y: (f.mid + o.mid) / 2, z: (f.pos.z + o.pos.z) / 2}
    for (const [p, q] of [[f, o], [o, f]]) {
      const b = q.bearing(p)
      p.act = null
      p.enter('stagger', {stun: .42})
      p.vel.x = Math.sin(b) * 46; p.vel.z = Math.cos(b) * 46; p.vel.y = 4
      p.freeze = .16
    }
    this.emit('clash', {at, f, o})
  }

  swing(f, a, index) {
    a.phase = 'swing'
    a.hit = index
    a.t = 0
    a.landed = false
    a.queued = a.move.kind !== 'melee'                                       // Special moves run through by themselves
    a.spec = a.move.hits[index]
    f.vel.x *= .3; f.vel.z *= .3; f.vel.y *= .2
    this.emit('swing', {f, spec: a.spec, index})
  }

  melee_swing(f, a, m, o, dt) {
    const h = a.spec
    f.vel.x = toward(f.vel.x, 0, 190 * dt)
    f.vel.z = toward(f.vel.z, 0, 190 * dt)
    f.vel.y = f.grounded ? 0 : toward(f.vel.y, 0, 190 * dt)
    if (!a.landed && a.t < h.at) {
      this.face(f, o, dt, 12)
      if (index(a) && o && a.connected) { const d = f.distance(o); if (d > 7.5 * f.scale) { f.vel.x = Math.sin(f.yaw) * 70; f.vel.z = Math.cos(f.yaw) * 70 } f.vel.y = clamp((o.pos.y - f.pos.y) * 6, -40, 40) }
    }
    if (!a.landed && a.t >= h.at) {
      a.landed = true
      const reach = ((h.reach || m.reach || 9.5) + 3.5) * f.scale * f.mult('rush')
      a.connected = false
      for (const t of this.foes(f)) {
        if (!t.alive || t.invulnerable) continue
        const d = f.distance(t)
        if (d > reach + t.radius * .5 || Math.abs(t.pos.y - f.pos.y) > 12 * Math.max(f.scale, t.scale) || Math.abs(wrap(f.bearing(t) - f.yaw)) > 1.25) continue
        if (t.act?.phase === 'counter' && t.act.t > .05) { this.riposte(t, f); return }
        const at = {x: t.pos.x + (f.pos.x - t.pos.x) * .3, y: t.mid, z: t.pos.z + (f.pos.z - t.pos.z) * .3}
        const last = a.hit === m.hits.length - 1
        const result = this.hit(t, f, h, at, {x: Math.sin(f.yaw), z: Math.cos(f.yaw)}, 'melee')
        if (result === 'guard') {
          f.act = null
          f.enter('stagger', {stun: .75})
          f.vel.x = -Math.sin(f.yaw) * 30; f.vel.z = -Math.cos(f.yaw) * 30
          return
        }
        if (result) {
          a.connected = true
          f.freeze = last ? .13 : .07
          if (!last && !t.boss && t.state === 'stagger') { t.vel.x = Math.sin(f.yaw) * 9; t.vel.z = Math.cos(f.yaw) * 9; t.vel.y = 0; t.stun = Math.max(t.stun, .75) }
        }
      }
    }
    const more = a.hit + 1 < m.hits.length
    if (a.landed && more && a.queued && a.connected && a.t >= h.at + .1) return this.swing(f, a, a.hit + 1)
    if (a.t >= h.end + (a.connected ? 0 : .16)) f.enter('free', {act: null})
  }

  melee_counter(f, a, m, o, dt) {
    f.vel.x = toward(f.vel.x, 0, 150 * dt); f.vel.z = toward(f.vel.z, 0, 150 * dt)
    f.vel.y = f.grounded ? 0 : toward(f.vel.y, -2, 150 * dt)
    this.face(f, o, dt, 9)
    if (a.t > m.time) f.enter('free', {act: null})
  }

  riposte(f, attacker) {
    attacker.act = null
    attacker.enter('stagger', {stun: 1})
    attacker.vel.x = attacker.vel.z = attacker.vel.y = 0
    attacker.freeze = .28
    f.target = attacker
    f.yaw = f.bearing(attacker)
    f.safe = .7
    f.boost = Math.min(100, f.boost + 35)
    this.emit('riposte', {f, attacker})
    f.act.connected = true
    this.swing(f, f.act, 0)
  }

  melee_leap(f, a, m, o, dt) {
    if (o) {
      const d = f.distance(o)
      this.face(f, o, dt, 9)
      const speed = Math.min(m.speed * f.mult('rush'), d * 2.2)
      f.vel.x = Math.sin(f.yaw) * speed; f.vel.z = Math.cos(f.yaw) * speed
    }
    f.vel.y -= 115 * dt
    if (f.grounded && a.t > .2 || a.t > 1.7) {
      f.vel.x = f.vel.z = 0
      const h = m.hits[0]
      this.waves.push({id: ++serial, f, x: f.pos.x, y: f.pos.y, z: f.pos.z, radius: m.radius * f.scale, time: .42, t: 0, spec: h, hits: new Set()})
      this.emit('quake', {f, radius: m.radius * f.scale})
      a.phase = 'after'
      a.t = 0
    }
  }

  melee_after(f, a, m, o, dt) {
    f.vel.x = f.vel.z = 0
    f.vel.y = f.grounded ? 0 : f.vel.y - GRAVITY * dt
    if (a.t > .5) f.enter('free', {act: null})
  }

  // ---------------------------------------------------------------- damage
  /** Returns 'guard', true or false. `spec` carries dmg, down, scale and react. */
  hit(t, by, spec, at, dir, source) {
    if (t.invulnerable || this.over) return false
    if (this.shields(t, at.x + (by.pos.x - at.x) * .2, at.z + (by.pos.z - at.z) * .2)) {
      const push = Math.atan2(t.pos.x - by.pos.x, t.pos.z - by.pos.z)
      if (t.state === 'guard') { t.vel.x = Math.sin(push) * 26; t.vel.z = Math.cos(push) * 26; this.spend(t, 7) }
      t.ex = t.bursting ? t.ex : Math.min(100, t.ex + 3)
      this.emit('guard', {f: t, by, at, source})
      return 'guard'
    }
    const boost = by.mult(source === 'melee' ? 'melee' : 'shot') * (by.human ? 1 : by.level.hurt * (by.boss ? .8 : 1))
    const dmg = Math.max(3, Math.round(spec.dmg * t.corr * boost * (t.bursting ? .88 : 1)))
    t.corr = Math.max(.18, t.corr - spec.scale)
    t.heal = 0
    t.down += spec.down
    t.hp = Math.max(0, t.hp - dmg)
    if (this.training && t.hp <= 0) t.hp = t.maxHp
    if (!by.bursting) by.ex = Math.min(100, by.ex + dmg * .075)
    if (!t.bursting) t.ex = Math.min(100, t.ex + dmg * .115)
    by.score.dmg += dmg
    if (by.combo.on !== t || by.combo.t <= 0) by.combo = {on: t, hits: 0, dmg: 0, t: 0}
    by.combo.hits++; by.combo.dmg += dmg; by.combo.t = 1.6
    this.emit('hit', {f: t, by, dmg, at, dir, source, spec, react: spec.react})
    if (t.hp <= 0) { this.destroy(t, by); return true }
    if (!t.lowSaid && t.hp < t.maxHp * .3) { t.lowSaid = true; this.emit('low', {f: t}) }
    if (t.boss || t.armour > 0 || t.act?.super) { if (t.boss) t.down = 0, t.corr = Math.max(t.corr, .7); return true }
    this.react(t, spec, dir, by)
    return true
  }

  react(t, spec, dir, by) {
    const floored = t.down >= DOWN_LIMIT
    const kind = floored && spec.react !== 'launch' ? 'blast' : spec.react
    t.gun = null
    t.act = null
    const l = Math.hypot(dir.x, dir.z) || 1, x = dir.x / l, z = dir.z / l
    if (kind === 'stagger' || kind === 'spin') {
      t.enter('stagger', {stun: kind === 'spin' ? 1.15 : .82, spin: kind === 'spin'})
      t.vel.x = x * 13; t.vel.z = z * 13; t.vel.y = Math.max(t.vel.y * .2, -4)
    } else {
      t.enter('down', {spin: kind === 'blast'})
      const push = kind === 'launch' ? 9 : 44
      t.vel.x = x * push; t.vel.z = z * push; t.vel.y = kind === 'launch' ? 38 : 17
      t.grounded = false
    }
    t.freeze = .06
    if (floored) { t.down = DOWN_LIMIT; t.safe = 3; this.emit('floored', {f: t, by}) }
  }

  destroy(f, by) {
    f.enter('dead', {gun: null, act: null, burst: 0})
    f.vel.x = f.vel.y = f.vel.z = 0
    f.score.deaths++
    by.score.kills++
    if (f.ex < 100) f.ex = Math.min(100, f.ex + 12)
    this.cost[f.team] = Math.max(0, this.cost[f.team] - f.cost)
    this.emit('destroy', {f, by})
    for (const b of this.bits) if (b.f === f) b.dead = true
    if (this.cost[f.team] <= 0) this.finish(1 - f.team, 'cost')
  }

  respawn(f) {
    const left = this.cost[f.team], foes = this.foes(f).filter(o => o.alive)
    let best = null
    for (let i = 0; i < 10; i++) {
      const a = this.random.range(0, TAU), r = this.random.range(50, ARENA * .72), x = Math.sin(a) * r, z = Math.cos(a) * r
      if (this.floor(x, z, 999, 6) > 0) continue
      const gap = Math.min(...foes.map(o => Math.hypot(o.pos.x - x, o.pos.z - z)), 999)
      const score = -Math.abs(gap - 95)
      if (!best || score > best.score) best = {x, z, score}
    }
    best ||= {x: 0, z: 0}
    // Cost over: a unit the team cannot fully pay for launches with a damaged frame
    const share = Math.min(1, left / f.cost)
    f.ready(Math.max(Math.round(f.maxHp * share), 120))
    Object.assign(f.pos, {x: best.x, y: 120, z: best.z})
    f.grounded = false
    f.enter('drop')
    if (!f.target?.alive) this.swap(f)
    if (f.target) f.yaw = f.bearing(f.target)
    this.emit('respawn', {f, share})
  }

  finish(winner, reason) {
    if (this.over || this.training) return
    this.over = {winner, reason, at: this.clock}
    this.emit('over', this.over)
  }

  // ---------------------------------------------------------------- overclock
  tryBurst(f) {
    if (f.bursting) { if (!f.burstUsed && !f.busy && !f.act?.super && f.burstFull - f.burst > .15) { this.startSuper(f); f.presses = {} } return }
    if (f.ex < 50 || f.state === 'dead' || f.state === 'drop' || f.state === 'lie') return
    const escape = f.busy
    f.burstFrom = f.ex
    f.burstFull = f.burst = (f.ex >= 100 ? 15 : 7.5) * (escape ? .5 : 1)
    f.burstUsed = false
    f.boost = Math.min(100, f.boost + 70)
    f.over = false
    if (f.drive.reload) for (const k in f.ammo) f.ammo[k].n = f.unit[k].ammo
    if (escape) { f.enter('free'); f.down = Math.min(f.down, 3) }
    f.safe = Math.max(f.safe, .45)
    f.presses = {}
    this.emit('burst', {f, escape})
  }

  startSuper(f) {
    const b = f.unit.burst
    f.burstUsed = true
    f.gun = null
    if (b.kind === 'flurry') {
      const hits = Array.from({length: b.ticks}, (_, i) => ({at: .05, end: .11, dmg: b.dmg, down: i ? .1 : .6, scale: .035, react: 'stagger', pose: ['cutR', 'cutL', 'cross'][i % 3]}))
      hits.push({at: .3, end: .8, dmg: b.last, down: 5, scale: .1, react: 'blast', pose: 'cutDown'})
      this.startRush(f, {kind: 'super', hits, speed: b.speed, time: b.time, reach: 10}, 'super')
      f.act.super = true
      f.armour = 1.2
    } else {
      f.enter('act', {act: {phase: 'super', super: b, pose: b.pose, t: 0, fired: 0}})
      f.armour = b.wind + .3
    }
    this.emit('super', {f, burst: b})
  }

  updateSuper(f, dt) {
    const a = f.act, b = a.super
    a.t += dt
    f.armour = Math.max(f.armour, .1)
    if (a.t < b.wind) return
    if (b.kind === 'full' && !a.fired) {
      a.fired = 1
      const w = {dmg: b.dmg, ticks: b.ticks, time: b.time, radius: b.radius, turn: 11, down: .85, scale: .06, react: 'stagger', last: 'blast', muzzle: ['rifleTip'], color: f.unit.beam}
      for (let i = 0; i < b.count; i++) this.fireLaser(f, i === 2 ? w : {...w, dmg: b.dmg * .6, radius: b.radius * .6}, {target: f.target}, {fan: (i - 2) * .13})
    }
    if (b.kind === 'dragon' && !a.fired) {
      a.fired = 1
      const w = {...f.unit.main, name: b.name, kind: 'dragon', dmg: b.dmg, down: .55, scale: .05, react: 'stagger', speed: b.speed, homing: b.homing, radius: b.radius, life: b.time, pierce: b.ticks}
      const from = this.muzzle(f, 'muzzleR')
      this.spawn(f, w, from, this.aim(from, f, w, f.target, true), f.target)
      this.emit('dragon', {f})
    }
    if (b.kind === 'rain') {
      const due = Math.floor((a.t - b.wind) / (b.time / b.ticks)) + 1
      while (a.fired < Math.min(due, b.ticks)) {
        const o = f.target, i = a.fired++, spread = i ? 17 : 0
        const x = (o ? o.pos.x + o.vel.x * .35 : f.pos.x) + this.random.range(-spread, spread), z = (o ? o.pos.z + o.vel.z * .35 : f.pos.z) + this.random.range(-spread, spread)
        const spec = {dmg: b.dmg * 1.6, down: 1.4, scale: .1, react: i === b.ticks - 1 ? 'blast' : 'spin'}
        const wave = {id: ++serial, f, x, y: 0, z, radius: b.radius, time: .3, t: 0, delay: .45, spec, hits: new Set(), tall: true}
        this.waves.push(wave)
        this.emit('mark', {v: wave})
      }
    }
    const end = b.kind === 'dragon' ? b.wind + .5 : b.wind + b.time
    if (a.t > end) f.enter('free', {act: null})
  }
}

const index = a => a.hit > 0
