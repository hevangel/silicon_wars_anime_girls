// Puts the simulation on screen: mechs, camera and the effects that belong to each event.
import * as T from './three.min.js'
import {COMMON, Shadow} from './gl.js'
import {Post} from './post.js'
import {Mech, loadModel} from './rig.js'
import {Stage} from './stage.js'
import {Fx, Trail, KIND, BEAM} from './fx.js'
import {pose, blend, SHOTS, SWINGS} from './poses.js'
import {UNITS} from './config.js'
import {clamp, wrap} from './sim.js'

const DEG = 180 / Math.PI
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3()
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const LEGS = ['thighR', 'shinR', 'thighL', 'shinL', 'footR', 'footL', 'lift']
const JETS = {dash: 1.1, step: .9, drop: 1.3, down: 0, guard: 0, land: 0, lie: 0, stagger: 0, dead: 0}

/** One mech on screen, following one fighter of the simulation. */
class Unit {
  constructor(view, f, gltf, alt) {
    this.view = view
    this.f = f
    this.mech = new Mech(gltf, {aura: f.unit.aura, kit: view.kit})
    this.mech.root.scale.setScalar(f.scale || 1)
    this.mech.skin.own.uAlt.value = alt ? 1 : 0
    this.pos = new T.Vector3()
    this.yaw = 0
    this.flash = this.jet = this.stride = this.twist = this.burst = 0
    this.aims = {armR: 0, armL: 0, cannonR: 0, cannonL: 0}
    this.mark = new T.Vector3(0, 10, 50)
    this.dust = 0
    this.trails = [new Trail(view.scene, f.unit.blade)]
    if (this.mech.bones.blade2) this.trails.push(new Trail(view.scene, f.unit.blade))
    this.edge = ['in01', 'ts03'].includes(f.unit.id)                    // Blade made of light
    this.edgeSize = 0
    if (this.mech.bones.disc) this.mech.bones.disc.visible = false
    this.tips = ['rifleTip', 'muzzleR', 'muzzleL', 'ventR', 'ventL', 'palmR', 'palmL'].filter(n => this.mech.bones[n])
    f.muzzles = {}
    for (const n of this.tips) f.muzzles[n] = new T.Vector3()
    view.scene.add(this.mech.root)
  }

  /** What the joints should do right now. */
  target(clock) {
    const f = this.f, g = f.gun, id = f.unit.id
    let p = f.pose ? {...f.pose} : pose(f, clock + f.slot * 1.7)      // The hangar sets joints by hand
    if (g) {
      let shot
      if (SWINGS[g.w.pose]) shot = blend(...SWINGS[g.w.pose], clamp((g.t - g.w.wind * .7) / .12, 0, 1))
      else shot = g.w.pose === 'throw' && g.t < g.w.wind * .75 ? SHOTS.throwWind : SHOTS[g.w.pose]
      if (f.state !== 'act') { shot = {...shot}; for (const k of LEGS) delete shot[k] }
      p = {...p, ...shot}
    }
    if (id === 'nv09') {
      if (!p.aimCannon) p = {cannonR: [-26, 0, 0], cannonL: [-26, 0, 0], ...p}
      if (f.state === 'free' || f.state === 'land' || f.state === 'wake') p = {...p, armR: [18, 0, -24], foreR: [-22, 0, 0], handR: [46, -14, 0]}   // The cleaver hangs at the side
    }
    if (id === 'in01') {
      const s = Math.sin(clock * 1.9 + f.slot) * 2, wide = this.jet * 16 + this.burst * 14
      if (g && g.w.pose === 'rifle') p = {...p, armL: [8, 0, 34], foreL: [-34, 0, 0]}       // Keeps the shield out of its face
      p = {...p, wingUR: [this.jet * -8, 0, -s - wide], wingUL: [this.jet * -8, 0, s + wide], wingLR: [this.jet * 14, 0, s - wide * .7], wingLL: [this.jet * 14, 0, -s + wide * .7]}
    }
    if (id === 'am07') {
      const v = Math.hypot(f.vel.x, f.vel.z), s = Math.sin(clock * (3 + v * .06)) * (3 + v * .05), back = Math.min(26, v * .3)
      p = {...p, sheath: [-24, 196, 0], tail1: [back, s, 0], tail2: [back * .8, 0, s * 1.4], tail3: [back * .5, 0, s * 1.8], tail4: [back * .3, 0, s * 2]}
    }
    return p
  }

  update(dt, k) {
    const {f, mech, view} = this, b = mech.bones, prev = f.prev || f.pos, own = mech.skin.own
    this.pos.set(prev.x + (f.pos.x - prev.x) * k, prev.y + (f.pos.y - prev.y) * k, prev.z + (f.pos.z - prev.z) * k)
    const from = f.prev?.yaw ?? f.yaw
    this.yaw = from + wrap(f.yaw - from) * k
    mech.root.visible = f.state !== 'dead'
    this.flash = Math.max(0, this.flash - dt * 6)
    this.burst += ((f.bursting ? 1 : 0) - this.burst) * ease(9, dt)
    own.uFlash.value = this.flash * .75
    own.uBurst.value = this.burst
    own.uWorn.value = 1 - f.hp / f.maxHp
    own.uGlow.value = .9 + this.burst * 1.4
    own.uPower.value = f.state === 'lie' ? .4 : 1
    if (!mech.root.visible) { for (const t of this.trails) t.update(v1, v2, false, dt); return }

    const frozen = f.freeze > 0 ? .04 : 1, shake = f.freeze > 0 && f.state !== 'act_melee' ? .35 : 0
    mech.root.position.copy(this.pos)
    if (shake) { mech.root.position.x += (Math.random() - .5) * shake; mech.root.position.z += (Math.random() - .5) * shake }
    mech.root.rotation.y = this.yaw + (f.spin && f.state === 'stagger' ? Math.min(1, f.t * 1.6) * Math.PI * 2 : 0)

    // Legs run at the speed of the ground
    const speed = Math.hypot(f.vel.x, f.vel.z)
    this.stride += speed * dt * .285 / f.scale
    f.stride = this.stride
    const p = this.target(view.clock)
    const o = f.target
    let look = 0
    if (o && ['free', 'dash', 'act', 'step', 'guard'].includes(f.state)) look = clamp(wrap(f.bearing(o) - this.yaw) * DEG, -78, 78)
    this.twist += (look - this.twist) * ease(12, dt)
    const share = f.gun ? .8 : f.state === 'free' ? .3 : .12
    if (p.torso && f.state !== 'act') { p.torso = [p.torso[0], p.torso[1] + this.twist * share, p.torso[2]]; if (p.head) p.head = [p.head[0], clamp(p.head[1] + this.twist * .45, -65, 65), p.head[2]] }
    const quick = f.state === 'act_melee' ? 42 : f.gun ? 26 : f.state === 'step' || f.state === 'dash' || f.state === 'stagger' ? 22 : 13
    mech.pose(p, dt * frozen, quick)
    mech.settle(f.grounded || f.state === 'lie', p.lying || 0)

    // Weapons in hand
    const cutting = f.state === 'act_melee' || !!p.blades || !!f.gun?.w.blades || f.act?.super?.kind === 'flurry'
    if (b.rifle) b.rifle.visible = !cutting
    if (b.blade) b.blade.visible = cutting || !b.rifle
    if (b.blade2) b.blade2.visible = cutting
    if (b.disc) b.disc.visible = f.gun?.w.kind === 'disc' && f.gun.t < f.gun.w.wind
    this.edgeSize += ((cutting && this.edge ? 1 : 0) - this.edgeSize) * ease(24, dt)

    mech.root.updateMatrixWorld(true)
    if (f.gun?.w.type === 'laser' || f.act?.super) { const l = view.world?.lasers.find(l => l.f === f && !l.fan); if (l?.out) this.mark.set(l.x + l.out.x * 90, l.y + l.out.y * 90, l.z + l.out.z * 90); else if (o) this.mark.set(o.pos.x, o.mid, o.pos.z) }
    else if (o) this.mark.lerp(v1.set(o.pos.x, o.mid, o.pos.z), ease(24, dt))
    const want = {armR: (b.rifle && p.aimR) || 0, armL: p.aimL || 0, cannonR: (b.cannonR && p.aimCannon) || 0, cannonL: (b.cannonL && p.aimCannon) || 0}
    for (const name in want) {
      this.aims[name] += (want[name] - this.aims[name]) * ease(30, dt * frozen)
      if (this.aims[name] > .02 && b[name]) { mech.aim(name, this.mark, this.aims[name]); b[name].updateMatrixWorld(true) }
    }
    for (const n of this.tips) f.muzzles[n].setFromMatrixPosition(b[n].matrixWorld)

    // Fade the own mech when the camera is pushed into it
    const near = view.camera.position.distanceTo(v1.copy(this.pos).setY(this.pos.y + 9 * f.scale))
    own.uGhost.value = view.mode === 'battle' ? clamp((20 * f.scale - near) / 9, 0, .85) : 0
    this.jets(dt)
    this.blades(dt, cutting)
  }

  jets(dt) {
    const {f, mech, view} = this, b = mech.bones, fx = view.fx
    let want = JETS[f.state] ?? 0
    if (f.state === 'free' && !f.grounded) want = f.vel.y > 6 ? 1 : .32
    if (f.state === 'act_melee') want = f.act?.phase === 'rush' ? 1.35 : f.act?.phase === 'leap' ? 1 : .25
    if (f.state === 'act' && !f.grounded) want = .45
    this.jet += (want - this.jet) * ease(want > this.jet ? 26 : 11, dt)
    if (this.jet < .04) return
    const color = f.unit.aura.map(c => c * (1.3 + this.burst)), s = f.scale
    v3.set(-f.vel.x, 0, -f.vel.z)
    const speed = v3.length()
    v3.multiplyScalar(1 / Math.max(speed, 1) * Math.min(1, speed / 40))
    v3.y = f.vel.y > 6 ? -1.3 : -.42
    v3.normalize()
    for (const [name, size, len] of [['jetR', 1.15, 11], ['jetL', 1.15, 11], ['legjetR', .7, 5.5], ['legjetL', .7, 5.5]]) {
      if (!b[name]) continue
      mech.at(name, v1)
      v2.copy(v1).addScaledVector(v3, len * this.jet * s * (.86 + Math.random() * .28))
      fx.beams.add(v1, v2, size * s * (.7 + this.jet * .5), color, BEAM.flame, Math.min(1, this.jet * 1.3), f.slot + size)
    }
    this.dust -= dt
    if (this.dust < 0 && this.pos.y < 7 && speed > 35 && this.jet > .5) { this.dust = .045; fx.puff({x: this.pos.x, y: .8, z: this.pos.z}, 2, {speed: [3, 12], size: [1.6 * s, 6 * s]}) }
  }

  blades(dt, on) {
    const {f, mech, view} = this, b = mech.bones, a = f.act
    const cut = on && (a?.phase === 'swing' && a.t < a.spec.at + .14 || !!f.gun?.w.blades && f.gun.t > f.gun.w.wind * .7 || a?.phase === 'leap')
    if (b.blade && b.bladeTip) {
      mech.at('blade', v1); mech.at('bladeTip', v2)
      if (this.edgeSize > .03) {
        v3.copy(v1).lerp(v2, this.edgeSize)
        view.fx.beams.add(v1, v3, (.95 + this.burst * .5) * f.scale, f.unit.blade, BEAM.blade, 1, 1)
      } else if (this.burst > .1 && on) view.fx.beams.add(v1, v2, 1.3 * this.burst * f.scale, f.unit.aura, BEAM.tracer, .7)
      this.trails[0].update(v3.copy(v1).lerp(v2, .25), v2, cut, dt)
    }
    if (b.blade2) { mech.at('blade2', v1); mech.at('blade2Tip', v2); this.trails[1].update(v3.copy(v1).lerp(v2, .25), v2, cut, dt) }
  }

  dispose() {
    this.view.scene.remove(this.mech.root)
    for (const t of this.trails) t.dispose()
    this.mech.skin.body.dispose(); this.mech.skin.ink.dispose()
  }
}

/** A stand-in fighter for menus and the victory screen. */
export const model = (id, state = 'free', more = {}) => ({
  unit: UNITS[id], state, t: 1, pos: {x: 0, y: 0, z: 0}, vel: {x: 0, y: 0, z: 0}, yaw: 0, grounded: true, hp: 1, maxHp: 1, scale: 1, slot: 0, freeze: 0, gun: null, act: null, target: null, bursting: false, stun: 1, lag: 1, stepDir: 0, ...more,
})

export class View {
  constructor(canvas, {touch = false, calm = false} = {}) {
    this.renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'})
    this.renderer.info.autoReset = false
    this.scene = new T.Scene()
    this.scene.matrixWorldAutoUpdate = false
    this.camera = new T.PerspectiveCamera(54, 1, .5, 3200)
    this.camera.rotation.order = 'YXZ'
    this.post = new Post(this.renderer, touch ? 0 : 4)
    this.shadow = new Shadow(touch ? 1024 : 2048, 105)
    this.touch = touch
    this.calm = calm
    this.units = []
    this.clock = 0
    this.trauma = this.rush = this.hurt = this.flash = 0
    this.yaw = this.pitch = 0
    this.zoom = 1
    this.quality = touch ? 1.25 : 1.5
    this.slow = 0
    this.frames = []
    this.eye = new T.Vector3()
    this.anchor = new T.Vector3()
    this.mode = 'menu'
    this.shift = [0, 0]
  }

  async load(ids) { this.models ||= {}; await Promise.all(ids.map(async id => { this.models[id] = await loadModel(id) })) }

  resize() {
    const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio || 1, this.quality)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    const pw = Math.max(2, Math.floor(w * ratio)), ph = Math.max(2, Math.floor(h * ratio))
    this.post.resize(pw, ph)
    COMMON.uPixel.value.set(1 / pw, 1 / ph)
    this.ink = Math.max(1, ph / 720)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.width = w; this.height = h
  }

  /** Lower the resolution when the frame rate stays low, raise it again when there is room. */
  watch(ms) {
    this.frames.push(ms)
    if (this.frames.length < 90) return
    const mid = this.frames.sort((a, b) => a - b)[60]
    this.frames.length = 0
    const top = this.touch ? 1.25 : 1.5
    if (mid > 21 && this.quality > .6) { this.quality = Math.max(.6, Math.min(this.quality, devicePixelRatio || 1) * .84); this.resize() }
    else if (mid < 11 && this.quality < top && this.raised !== this.quality) { this.raised = this.quality; this.quality = Math.min(top, this.quality * 1.12); this.resize() }
  }

  clear() {
    for (const u of this.units) u.dispose()
    this.units = []
    this.fx?.clear()
    this.post.shocks = []
    this.trauma = this.rush = this.hurt = this.flash = 0
    this.post.u.uGrey.value = 0
  }

  setStage(id) {
    if (this.stage?.id === id && !this.stage.dirty) return
    this.stage?.dispose()
    this.stage = new Stage(id, this.scene)
    this.fx ||= new Fx(this.scene, this.stage.look)
    this.fx.dust = this.stage.look.dust
  }

  // ---------------------------------------------------------------- battle
  battle(stage, world, player) {
    this.clear()
    this.setStage(stage)
    this.stage.dirty = true
    this.world = world
    this.mode = 'battle'
    const seen = new Set()
    this.units = world.fighters.map(f => {
      const twin = seen.has(f.unit.id) && world.fighters.some(o => o !== f && o.unit === f.unit && o.slot < f.slot)
      seen.add(f.unit.id)
      return new Unit(this, f, this.models[f.unit.id], twin)
    })
    this.me = this.units[player]
    this.yaw = this.me.f.bearing(this.me.f.target)
    this.pitch = 0
    this.anchor.set(this.me.f.pos.x, this.me.f.pos.y, this.me.f.pos.z)
    this.finale = null
    this.snap = true
    for (const o of world.blocks) o.full = o.hp
  }

  /** Call right before a simulation step: frames in between are blended from here. */
  before() { for (const f of this.world.fighters) { f.prev ||= {}; f.prev.x = f.pos.x; f.prev.y = f.pos.y; f.prev.z = f.pos.z; f.prev.yaw = f.yaw } }

  unit(f) { return this.units[f.slot] }

  /** 0 to 1 how much an event matters to the player's eyes. */
  near(p) { return clamp(1.25 - Math.hypot(p.x - this.me.pos.x, p.z - this.me.pos.z) / 130, 0, 1) }
  shake(k) { if (!this.calm) this.trauma = Math.min(1, this.trauma + k) }
  ripple(p, power) { const s = this.project(p); if (s.front && !this.calm) this.post.shock(s.x / this.width, 1 - s.y / this.height, power) }

  event(e) {
    const {fx, stage, world} = this, f = e.f, u = f && this.units[f.slot], mine = f && f === this.me.f
    const mid = f && {x: f.pos.x, y: f.mid, z: f.pos.z}
    switch (e.type) {
      case 'jump': fx.puff({x: f.pos.x, y: f.pos.y + .8, z: f.pos.z}, 7); break
      case 'dash': fx.puff({x: f.pos.x, y: f.pos.y + (f.pos.y < 3 ? .8 : 6), z: f.pos.z}, f.pos.y < 3 ? 8 : 0); fx.one(KIND.ring, mid, f.unit.aura, .8, .28, 4, 15 * f.scale); if (mine) this.rush = .5; break
      case 'step': fx.spray(KIND.spark, mid, 12, f.unit.aura, {speed: [20, 60], life: [.14, .3], size: [.5, .1], spread: 5}); break
      case 'land': fx.puff({x: f.pos.x, y: f.pos.y + .6, z: f.pos.z}, 5 + e.speed * .16 | 0, {speed: [8, 14 + e.speed * .4]}); if (e.speed > 30) this.shake(.10 * this.near(f.pos)); break
      case 'overheat': fx.spray(KIND.smoke, mid, 8, [.45, .45, .5], {speed: [6, 16], life: [.5, 1], size: [1.6, 5], drag: 2, alpha: .3}); break
      case 'recover': fx.one(KIND.ring, mid, f.unit.aura, 1, .3, 3, 16); break
      case 'arrive': fx.puff({x: f.pos.x, y: .8, z: f.pos.z}, 18, {speed: [16, 44], size: [2, 8]}); fx.one(KIND.wave, {x: f.pos.x, y: f.pos.y + .4, z: f.pos.z}, f.unit.aura, 1, .6, 3, 34); this.shake(.24 * this.near(f.pos)); break
      case 'respawn': break
      case 'fire': fx.muzzle(e.from, e.dir, f.unit.beam, (e.slot === 'main' || e.slot === 'bit' ? .8 : 1.3) * f.scale); if (e.w.kind === 'lance') { this.shake(.3 * this.near(f.pos)); fx.one(KIND.ring, e.from, f.unit.beam, 1.6, .3, 2, 20) } break
      case 'splash': {
        fx.splash(e.at, e.s.owner.unit.beam, e.s.kind === 'beam' ? 1 : .7)
        if (e.at.y < 1 && ['beam', 'lance'].includes(e.s.kind)) stage.burn(e.at.x, e.at.z, 5)
        break
      }
      case 'laser': fx.muzzle(e.laser, e.laser.dir, f.unit.beam, 2.2 * f.scale); this.shake(.35 * this.near(f.pos)); break
      case 'deploy': fx.one(KIND.star, mid, f.unit.aura, 1.4, .3, 10, 24); break
      case 'mark': fx.one(KIND.wave, {x: e.v.x, y: .4, z: e.v.z}, e.v.f.unit.beam, 1.2, .46, e.v.radius * 2.4, e.v.radius); break
      case 'strike': {
        const at = {x: e.v.x, y: 1, z: e.v.z}
        fx.one(KIND.wave, at, e.v.f.unit.beam, 1.6, .5, 2, 26); fx.one(KIND.glow, at, e.v.f.unit.beam, 1.4, .4, 26, 8)
        fx.spray(KIND.spark, at, 16, e.v.f.unit.beam, {speed: [30, 90], life: [.25, .6], size: [.5, .08], drag: 2, gravity: -50, dir: v1.set(0, 1, 0).clone(), cone: .8})
        fx.puff(at, 5, {speed: [10, 26], size: [2, 7]}); stage.burn(at.x, at.z, 8); this.shake(.16 * this.near(at)); break
      }
      case 'clash': fx.slash(e.at, {x: 0, y: 1, z: 0}, [2, 1.8, 1.2], 1.5); this.ripple(e.at, 1); this.shake(.5 * this.near(e.at)); break
      case 'swing': if (mine) this.rush = Math.max(this.rush, .16); break
      case 'rush': fx.one(KIND.ring, mid, f.unit.aura, 1, .3, 4, 17 * f.scale); fx.puff({x: f.pos.x, y: f.pos.y + .8, z: f.pos.z}, f.pos.y < 3 ? 6 : 0); if (mine) this.rush = .7; break
      case 'riposte': fx.guard(mid, f.unit.beam); this.ripple(mid, .9); break
      case 'quake': {
        const at = {x: f.pos.x, y: f.pos.y + .5, z: f.pos.z}
        fx.one(KIND.wave, at, f.unit.beam, 1.3, .45, 4, e.radius * 1.15); fx.one(KIND.wave, at, f.unit.aura, .6, .7, 3, e.radius * 1.3); fx.puff(at, 26, {speed: [30, 86], size: [2, 8]})
        fx.spray(KIND.chunk, at, 16, stage.look.dust, {speed: [30, 70], life: [.7, 1.4], size: [1, .8], drag: .3, gravity: -70, alpha: 0, dir: v1.set(0, 1, 0).clone(), cone: .8})
        stage.burn(at.x, at.z, 13); this.shake(.6 * this.near(f.pos)); this.ripple(at, 1); break
      }
      case 'guard': fx.guard(e.at, f.unit.aura); break
      case 'hit': {
        const color = e.by.unit.beam, power = clamp(e.dmg / 70, .55, 1.6), involved = f === this.me.f || e.by === this.me.f
        u.flash = Math.max(u.flash, f.boss ? .3 : clamp(e.dmg / 60, .45, 1))
        if (e.source === 'melee') fx.slash(e.at, {x: -e.dir.z + e.dir.x * .4, y: Math.random() * 1.6 - .8, z: e.dir.x + e.dir.z * .4}, e.by.unit.blade, power)
        else fx.hit(e.at, color, e.source === 'laser' ? .6 : power, v1.set(-e.dir.x, .3, -e.dir.z).clone())
        if (e.react === 'blast' || e.react === 'spin') this.ripple(e.at, .5 * power)
        if (mine) { this.shake(.16 + power * .2); this.hurt = Math.min(1, this.hurt + .25 + power * .25) } else if (involved) this.shake(e.source === 'melee' ? .2 : .07)
        break
      }
      case 'floored': fx.one(KIND.ring, mid, [1.8, 1.6, .7], 1.4, .4, 4, 24); break
      case 'destroy': {
        const s = f.scale, at = {...mid}
        fx.explode(at, f.unit.beam, 1.1 * s); stage.burn(at.x, at.z, 12 * s)
        fx.at(.16, () => fx.explode({x: at.x + 5 * s, y: at.y + 5 * s, z: at.z - 3 * s}, f.unit.beam, .7 * s))
        fx.at(.32, () => fx.explode({x: at.x - 6 * s, y: at.y - 3 * s, z: at.z + 4 * s}, f.unit.beam, .8 * s))
        this.ripple(at, 1.6); this.shake(mine ? 1 : .7 * this.near(f.pos)); if (this.near(f.pos) > .5 && !this.calm) this.flash = .18
        break
      }
      case 'burst': fx.burst(mid, f.unit.aura); this.ripple(mid, 1.4); this.shake(.4 * this.near(f.pos)); if (mine && !this.calm) this.flash = .16; break
      case 'super': fx.burst(mid, f.unit.beam); break
      case 'dragon': this.shake(.5 * this.near(f.pos)); break
      case 'collapse': { const i = world.blocks.indexOf(e.block); stage.collapse(i); fx.collapse(e.block); this.shake(.4 * this.near(e.block)); break }
      case 'over': break
    }
  }

  /** Behind the player, turned toward the target, both in the picture. */
  follow(dt) {
    const me = this.me, f = me.f, o = f.target && this.unit(f.target), cam = this.camera
    const wide = this.camera.aspect < 1 ? 1.35 : 1
    const melee = f.state === 'act_melee' && f.act?.phase === 'swing', boss = o?.f.boss
    this.zoom += ((melee ? .84 : f.act?.super ? 1.12 : f.state === 'dash' ? 1.05 : 1) * (boss ? 1.16 : 1) * wide - this.zoom) * ease(5, dt)
    this.anchor.lerp(me.pos, this.snap ? 1 : ease(f.state === 'dead' ? 2 : 17, dt))
    const P = this.anchor
    if (o && f.state !== 'dead') {
      const dx = o.pos.x - P.x, dz = o.pos.z - P.z, d = Math.hypot(dx, dz)
      const rate = this.snap ? 1e3 : 9 * clamp((d - 7) / 34, .06, 1)
      this.yaw = wrap(this.yaw + wrap(Math.atan2(dx, dz) - this.yaw) * ease(rate, dt))
      const up = Math.atan2(o.pos.y + 9 * o.f.scale - P.y - 10, Math.max(d, 20))
      this.pitch += (clamp(up, -.75, .6) - this.pitch) * ease(this.snap ? 1e3 : 6, dt)
      this.reach = d
    }
    const dist = 51 * this.zoom, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw)
    let back = dist * Math.cos(this.pitch * .75)
    while (back > 14 && Math.hypot(P.x - sx * back, P.z - sz * back) > 207) back -= 1
    const y = Math.max(3.2, P.y + 24 - Math.sin(this.pitch * .75) * dist * .85)
    this.eye.set(P.x - sx * back, y, P.z - sz * back)
    const low = Math.atan2(P.y + 9 - y, back), high = o ? Math.atan2(o.pos.y + 9 * o.f.scale - y, back + (this.reach || 60)) : low
    const half = cam.fov / 2 / DEG
    const aim = clamp((low + high) / 2 + .03, low + .05, low + half * .6)
    cam.position.copy(this.eye)
    cam.rotation.set(aim, this.yaw + Math.PI, 0)
    const fov = (this.camera.aspect < 1 ? 66 : 54) + this.rush * 5 + (f.bursting ? 2 : 0)
    if (Math.abs(fov - cam.fov) > .02) { cam.fov += (fov - cam.fov) * ease(8, dt); cam.updateProjectionMatrix() }
    this.snap = false
  }

  /** Slow circle around the place where the match was decided. */
  orbit(dt) {
    const c = this.finale
    c.t += dt
    const a = c.yaw + c.t * .22, r = c.r * (1 + Math.min(1, c.t * .3) * .12)
    this.camera.position.set(c.x + Math.sin(a) * r, c.y + c.h, c.z + Math.cos(a) * r)
    v1.set(c.x, c.y + c.look, c.z)
    this.camera.up.set(0, 1, 0)
    this.camera.lookAt(v1)
    if (c.side) this.camera.translateX(-c.side * r)
  }

  celebrate(f, side = 0) {
    f.state = 'win'; f.t = 0; f.vel.x = f.vel.y = f.vel.z = 0; f.pos.y = this.world.floor(f.pos.x, f.pos.z, f.pos.y + 3); f.grounded = true; f.gun = f.act = null; f.burst = 0
    this.finale = {x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw + .5, r: 32 * f.scale, h: 5 * f.scale, look: 10.5 * f.scale, t: 0, side}
  }

  // ---------------------------------------------------------------- menus
  /** Put stand-in mechs on a stage and circle around them. */
  show(stage, list, camera) {
    const same = this.mode === 'menu' && this.stage?.id === stage && this.key === JSON.stringify(list)
    this.finale = null
    this.shot = {yaw: .55, spin: .16, r: 40, h: 8, look: 9.4, side: 0, x: 0, z: 0, ...camera}
    if (same) return
    this.clear()
    this.setStage(stage)
    this.world = null
    this.mode = 'menu'
    this.key = JSON.stringify(list)
    this.units = list.map(({id, alt, ...more}, i) => new Unit(this, model(id, more.state || 'free', {...more, slot: i}), this.models[id], alt))
    this.me = this.units[0]
    for (const u of this.units) for (let k = 0; k < 24; k++) u.update(.05, 1)
    this.turn = 0
  }

  browse(dt) {
    const s = this.shot
    this.turn += dt * (this.calm ? 0 : s.spin)
    const a = s.yaw + (s.sway ? Math.sin(this.turn) * s.sway : this.turn), portrait = this.camera.aspect < 1
    const r = s.r * (portrait ? s.tall || 1.5 : 1)
    this.camera.position.set(s.x + Math.sin(a) * r, s.h, s.z + Math.cos(a) * r)
    this.camera.lookAt(v1.set(s.x, s.look, s.z))
    if (!portrait && s.side) this.camera.translateX(s.side * r)
    if (portrait && s.drop) this.camera.translateY(-s.drop * r)
    const fov = portrait && s.wide || 40
    if (this.camera.fov !== fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix() }
  }

  // ---------------------------------------------------------------- one picture
  frame(dt, k = 1) {
    this.clock += dt
    COMMON.uTime.value = this.clock
    const {post, fx, camera: cam} = this, u = post.u
    fx.update(dt)
    this.stage.update(dt)
    for (const unit of this.units) unit.update(dt, k)
    if (this.mode === 'battle') { this.finale ? this.orbit(dt) : this.follow(dt) } else this.browse(dt)
    this.trauma = Math.max(0, this.trauma - dt * 1.9)
    if (this.trauma > 0) {
      const t = this.trauma ** 2, s = this.clock * 34
      cam.position.x += Math.sin(s * 1.1) * t * 1.5; cam.position.y += Math.sin(s * 1.7 + 2) * t * 1.5
      cam.rotation.z = Math.sin(s * 1.3 + 4) * t * .02
    } else cam.rotation.z = 0
    cam.updateMatrixWorld()
    if (this.world) fx.draw(this.world, k, dt)
    fx.upload()

    const f = this.me.f, battle = this.mode === 'battle'
    if (battle) {
      this.stage.focus.copy(this.me.pos).setY(this.me.pos.y + 9)
      this.stage.clear(cam.position, v1.copy(this.me.pos).setY(this.me.pos.y + 9), dt)
      for (const [i, b] of this.world.blocks.entries()) if (b.alive && b.full < Infinity) this.stage.damage(i, b.hp / b.full)
    }
    this.rush = Math.max(battle && f.state === 'dash' ? .22 : 0, this.rush - dt * 1.7)
    this.hurt = Math.max(battle && f.hp > 0 && f.hp < f.maxHp * .25 ? .16 + .08 * Math.sin(this.clock * 5) : 0, this.hurt - dt * 2.4)
    this.flash = Math.max(0, this.flash - dt * 2.6)
    u.uRush.value = this.calm ? 0 : this.rush
    u.uHurt.value = this.hurt
    u.uFlash.value = this.flash
    const a = f.unit.aura, k2 = battle && f.bursting && !this.finale && !this.world.over ? 1 : 0
    u.uBurst.value.set(a[0], a[1], a[2], u.uBurst.value.w + (k2 * (this.calm ? .3 : .8) - u.uBurst.value.w) * ease(7, dt))
    for (const unit of this.units) unit.mech.skin.own.uInk.value = 1.35 * this.ink

    this.scene.updateMatrixWorld()
    if (battle && !this.finale) v2.copy(this.me.pos).addScaledVector(v3.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 38).setY(0)
    else if (battle) v2.set(this.finale.x, 0, this.finale.z)
    else v2.set(this.shot.x, this.shot.y || 0, this.shot.z)
    this.renderer.info.reset()
    this.shadow.render(this.renderer, this.scene, v2)
    post.render(this.scene, cam, dt, this.clock)
  }

  /** Screen position of a point in the world, in CSS pixels. */
  project(p) {
    v1.set(p.x, p.y, p.z).applyMatrix4(this.camera.matrixWorldInverse)
    const front = v1.z < -1, depth = -v1.z
    v1.applyMatrix4(this.camera.projectionMatrix)
    return {x: (v1.x * .5 + .5) * this.width, y: (.5 - v1.y * .5) * this.height, front, depth}
  }
}
