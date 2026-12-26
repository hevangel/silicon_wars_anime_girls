// Computer pilots. They press the same buttons as a person and see only what is on screen.

const RANGE = {in01: [55, 105], am07: [18, 60], nv09: [95, 155], ts03: [90, 150]}
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI }

export class Brain {
  constructor(f, level) {
    this.f = f
    this.level = level
    this.wait = 0
    this.plan = {x: 0, y: 0}
    this.hold = 0
    this.seen = new Set()
    this.press = {}
    this.retarget = 3
    this.rest = 0
  }

  think(world, dt) {
    const f = this.f, r = world.random, L = this.level
    const ctl = {x: this.plan.x, y: this.plan.y, jump: false, dash: false, step: null, main: false, melee: false, sub: false, shot: false, rush: false, burst: false, guard: false, swap: false, view: null}
    const o = f.target
    if (!o || f.state === 'dead') return ctl
    this.hold = Math.max(0, this.hold - dt)
    this.retarget -= dt
    if (this.retarget < 0) {
      this.retarget = r.range(3, 7)
      const foes = world.foes(f).filter(e => e.alive)
      const mate = world.mate(f)
      const best = foes.sort((a, b) => this.value(a, mate) - this.value(b, mate))[0]
      if (best && best !== o) { f.target = best; return ctl }
    }

    // Reactions happen every frame, plans only now and then
    const danger = this.threat(world)
    if (danger && !f.busy && !f.over && f.boost > 14 && f.state !== 'step') {
      if (danger.melee && L.react > .3 && r.next() < L.react * .5) { ctl.guard = true; this.guarding = .35 } else ctl.step = {x: r.next() < .5 ? -1 : 1, y: .15}
      return ctl
    }
    if (this.guarding > 0) { this.guarding -= dt; ctl.guard = true; return ctl }
    if (f.state === 'down' && f.t > .65) ctl.jump = r.next() < L.react * .1
    if (f.ex >= (f.hp < f.maxHp * .45 ? 50 : 100) && !f.bursting && r.next() < L.burst * .03) ctl.burst = !(f.state === 'down' && f.down >= 5)
    if (f.bursting && !f.burstUsed && !f.busy && f.locked() && f.burstFull - f.burst > 1.5 && r.next() < L.burst * (this.open(o) ? .1 : .012)) { ctl.burst = true; return ctl }
    if (f.state === 'act_melee') { ctl.melee = f.act.connected !== false && r.next() < .3 + L.melee * .4; return ctl }

    this.wait -= dt
    if (this.wait <= 0) {
      this.wait = L.think * r.range(.7, 1.5)
      this.decide(world, ctl)
    }
    ctl.x = this.plan.x; ctl.y = this.plan.y
    ctl.jump = this.plan.jump && f.boost > 35
    if (this.press.dash) { ctl.dash = true; this.press.dash = false }
    if (this.press.step) { ctl.step = this.press.step; this.press.step = null }
    this.rest -= dt
    if (this.press.fire) { ctl[this.press.fire] = true; this.press.fire = null; this.rest = L.rest * r.range(.5, 1.5) * (f.bursting ? .5 : 1) }
    // Come down before the tank runs dry
    if (f.state === 'dash' && f.boost < 26) { ctl.x = ctl.y = 0; ctl.jump = false }
    return ctl
  }

  value(e, mate) {
    const f = this.f
    let v = f.distance(e) + e.hp * .12
    if (mate && mate.target === e) v -= 12
    if (e.state === 'lie' || e.safe > 1) v += 60
    return v
  }

  /** Worst moments of the opponent: landing, staggering, reloading in the open. */
  open(o) { return o.state === 'land' || o.state === 'stagger' || (o.state === 'act' && o.t > .3) || o.over }

  threat(world) {
    const f = this.f, r = world.random
    for (const s of world.shots) {
      if (s.team === f.team || this.seen.has(s.id)) continue
      const dx = f.pos.x - s.x, dy = f.mid - s.y, dz = f.pos.z - s.z, d = Math.hypot(dx, dy, dz)
      if (d > s.speed * .32 + 8) continue
      const closing = (dx * s.dir.x + dy * s.dir.y + dz * s.dir.z) / (d || 1)
      if (closing < .9) continue
      this.seen.add(s.id)
      if (this.seen.size > 200) this.seen.clear()
      if (r.next() < this.level.react) return {shot: s}
    }
    for (const e of world.foes(f)) {
      const a = e.act
      if (a?.phase === 'rush' && e.target === f && !a.lost && f.distance(e) < 30 && !this.seen.has(a)) {
        this.seen.add(a)
        if (r.next() < this.level.react) return {melee: true}
      }
    }
    return null
  }

  decide(world, ctl) {
    const f = this.f, o = f.target, r = world.random, L = this.level, p = this.plan
    const d = f.distance(o), [near, far] = RANGE[f.unit.id]
    const high = o.pos.y - f.pos.y
    // Where to go: keep the favourite distance, circle inside it
    const spin = this.side ||= r.next() < .5 ? -1 : 1
    if (r.next() < .18) this.side = -spin
    if (world.clock > (this.until || 0)) { this.bold = r.next() < L.melee * .5; this.until = world.clock + r.range(3, 7) }
    p.y = d > far || this.bold ? 1 : d < near ? -.8 : r.range(-.35, .45)
    p.x = this.side * (d > far * 1.3 ? .25 : .9)
    if (f.atWall) { p.x = this.side; p.y = 1 }
    p.jump = !f.over && (high > 14 || r.next() < .2) && f.boost > 45
    if (f.state === 'free' && !f.over && f.boost > 55 && r.next() < .62) this.press.dash = true
    if (f.state === 'dash' && r.next() < .14 && f.boost > 45) this.press.step = {x: this.side, y: 0}

    if (o.invulnerable || f.gun || this.rest > 0) return
    const open = this.open(o)
    const wish = L.aim * (open ? 1 : f.unit.id === 'am07' ? .75 : .5)
    if (r.next() > wish) return
    const clear = !world.blocked({x: f.pos.x, y: f.mid + 3, z: f.pos.z}, {x: o.pos.x, y: o.mid, z: o.pos.z})
    // The melee ace hunts, the others draw a blade when somebody is close or caught in the open
    const ace = f.unit.id === 'am07', keen = ace ? 1.35 : f.unit.id === 'nv09' ? .8 : 1
    if (d < (ace ? 84 : open ? 78 : 62) * (f.bursting ? 1.2 : 1) && f.boost > 24 && r.next() < L.melee * keen * (open ? 1 : d < 42 ? .75 : ace ? .42 : .3)) {
      this.press.fire = r.next() < .3 && f.unit.rush.kind !== 'counter' ? 'rush' : 'melee'
      if (r.next() < .4) p.x = this.side, p.y = 0
      return
    }
    if (f.unit.rush.kind === 'counter' && o.act?.phase === 'rush' && d < 34 && r.next() < L.react) { this.press.fire = 'rush'; return }
    if (!f.locked() || !clear) { if (r.next() < .25 && f.locked()) this.press.fire = 'sub'; return }
    const has = k => f.ammo[k].n > 0
    const facing = Math.abs(wrap(f.bearing(o) - f.yaw)) < 1.8 || open
    if (has('shot') && r.next() < (open ? .75 : f.unit.shot.root ? .22 : .5)) this.press.fire = 'shot'
    else if (has('sub') && d < 120 && r.next() < .45) this.press.fire = 'sub'
    else if (has('main') && facing) this.press.fire = 'main'
  }
}
