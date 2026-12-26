// Two line drawings of one simulation: through the game's camera, and from outside.
import {BAY, river} from '../config.js'
import {AerialSim} from '../sim.js'
import {basisFromQuat, clamp, lerp, qConj, qLookAt, qRotateV3, smootherstep, v3, v3Add, v3AddScaled, v3Dist, v3Dot, v3Lerp, v3Scale, v3Sub} from '../math.js'
import {autopilot, keepFlying} from './pilot.js'

const STEP = 1 / 60
// Where the plane may go in each stage: four corners of a flat window in the 3D world
const WINDOW = [
  [v3(0, 8, 28), v3(0, 60, 28), v3(0, 60, -32), v3(0, 8, -32)],
  [v3(-48, 34, 30), v3(48, 34, 30), v3(48, 34, -34), v3(-48, 34, -34)],
  [v3(-44, 9, 14), v3(44, 9, 14), v3(44, 48, 14), v3(-44, 48, 14)],
  [v3(-40, 13, 0), v3(40, 13, 0), v3(40, 56, 0), v3(-40, 56, 0)],
  null
]
// The outside view: what it looks at and from where
const OUTSIDE = [
  {at: v3(38, 20, 0), from: v3(60, 95, 215)},
  {at: v3(0, 62, -8), from: v3(215, 105, 150)},
  {at: v3(34, 28, 20), from: v3(-120, 120, 215)},
  {at: v3(0, 28, -22), from: v3(120, 78, 110)},
  {at: v3(0, 0, 0), from: v3(74, 26, 22)}
]
const INK = {sky: '#101f38', ground: '#16344a', land: '#2c5a70', grid: '#5b9bb0', river: '#4aa8e0', you: '#59b7ff', foe: '#ff9d42', shot: '#fff04d', enemyShot: '#ff5aa8', camera: '#5ae8ff', window: '#efff4d'}

class View {
  constructor(canvas) {
    this.canvas = canvas
    this.c = canvas.getContext('2d')
  }
  begin(cam) {
    const {canvas, c} = this, ratio = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio) }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.fillStyle = INK.sky
    c.fillRect(0, 0, w, h)
    this.w = w
    this.h = h
    this.pos = cam.pos
    this.inv = qConj(cam.quat)
    // The pictures are drawn for a wide frame, so a narrow one opens the lens
    this.k = h / 2 / (Math.tan(cam.fov * Math.PI / 360) * Math.max(1, 1.25 / (w / h)))
  }
  local(p) { return qRotateV3(this.inv, v3Sub(p, this.pos)) }
  flat(q) { return [this.w / 2 - q.x / q.z * this.k, this.h / 2 + q.y / q.z * this.k] }
  point(p) { const q = this.local(p); return q.z < -1 ? this.flat(q) : null }
  /** Line or filled shape, cut where it passes behind the camera. */
  path(points, {stroke, fill, width = 1.5, close = false, dash} = {}) {
    const c = this.c, L = points.map(p => this.local(p)), out = [], near = -1
    for (let i = 0; i < L.length + (close ? 1 : 0); i++) {
      const b = L[i % L.length], a = i ? L[(i - 1) % L.length] : null
      if (a && (a.z < near) !== (b.z < near)) { const t = (near - a.z) / (b.z - a.z); out.push({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: near - 1e-3}) }
      if (b.z < near) out.push(b)
    }
    if (out.length < 2) return
    c.beginPath()
    out.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...this.flat(q)))
    if (fill) { c.fillStyle = fill; c.fill() }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]) }
  }
  dot(p, size, color) {
    const q = this.local(p)
    if (q.z > -1) return
    this.c.fillStyle = color
    this.c.beginPath()
    this.c.arc(...this.flat(q), clamp(size * this.k / -q.z, 1.4, 14), 0, 7)
    this.c.fill()
  }
  label(p, text, color, dy = -14) {
    const at = this.point(p)
    if (!at) return
    const c = this.c
    c.font = '700 14px system-ui, sans-serif'
    c.textAlign = 'center'
    const half = c.measureText(text).width / 2 + 6, x = clamp(at[0], half, this.w - half), y = clamp(at[1] + dy, 54, this.h - 10)
    c.fillStyle = '#0a1626d0'
    c.fillRect(x - half, y - 14, half * 2, 20)
    c.fillStyle = color
    c.fillText(text, x, y + 1)
  }
  /** A small aircraft. */
  plane({pos, quat}, color, size = 1, shadow = false) {
    const at = (x, y, z) => v3Add(pos, qRotateV3(quat, v3(x * size, y * size, z * size)))
    const line = shadow ? undefined : '#08111f', part = (points, fill = color) => this.path(points, {fill, stroke: line, width: 1, close: true})
    // Wings, tail, then a body with both a top and a side, so it shows from every angle
    part([at(-7.4, 0, 1.4), at(-7.2, 0, 0), at(0, 0, -2.4), at(7.2, 0, 0), at(7.4, 0, 1.4), at(0, 0, 1.4)])
    part([at(-2.8, 0, 5.8), at(0, 0, 3.8), at(2.8, 0, 5.8)])
    part([at(-0.9, 0, 5.8), at(-1, 0, -4), at(0, 0, -6.6), at(1, 0, -4), at(0.9, 0, 5.8)])
    part([at(0, -0.8, 5.6), at(0, -1.1, -3.8), at(0, 0, -6.6), at(0, 1.1, -2.6), at(0, 1.5, 0), at(0, 0.8, 3), at(0, 3.2, 5), at(0, 3.2, 6), at(0, 0.4, 6)])
  }
}

export class Lab {
  constructor({seen, outside, onChange}) {
    this.seen = new View(seen)
    this.outside = new View(outside)
    this.onChange = onChange
    this.input = null // {x, y} while someone is flying
    this.lens = null
    this.orbit = {yaw: 0, pitch: 0}
    this.go(0)
  }

  go(stage) {
    this.stage = stage
    this.change = null
    this.lens = null
    this.orbit = {yaw: 0, pitch: 0}
    this.sim = new AerialSim(0, stage, {invertPitch: false, difficulty: 'hard'})
    for (let i = 0; i < 60 * (stage === 4 ? 0.5 : 5); i++) this.tick()
  }

  tick() {
    const flying = this.input && this.sim.phase === 'stage'
    keepFlying(this.sim)
    this.sim.step(STEP, flying ? {...this.input, fire: true} : {...autopilot(this.sim), fire: this.sim.totalTime % 3 < 0.7, missile: false})
    this.sim.drainEvents()
  }

  /** Fly one transition and keep every frame of it, so it can be scrubbed both ways. */
  watch(from) {
    const sim = new AerialSim(0, from, {invertPitch: false})
    for (let i = 0; i < 60 * 6; i++) { keepFlying(sim); sim.step(STEP, autopilot(sim)) }
    sim.triggerNextTransition()
    const frames = [], shot = () => frames.push({
      player: {pos: {...sim.player.pos}, quat: {...sim.player.quat}}, camera: {pos: {...sim.camera.pos}, quat: {...sim.camera.quat}, fov: sim.camera.fov}, scroll: sim.scroll, edge: sim.edges[from], bay: sim.bay
    })
    shot()
    while (sim.phase === 'transition') { sim.step(STEP, {}); shot() }
    this.stage = from
    this.lens = null
    this.orbit = {yaw: 0, pitch: 0}
    this.change = {from, frames, t: 0, playing: true}
  }

  update(dt) {
    if (this.change) {
      const c = this.change
      if (c.playing) {
        c.t = Math.min(1, c.t + dt / 7)
        if (c.t === 1) c.playing = false
        this.onChange(c)
      }
    } else for (let n = Math.min(4, Math.round(dt / STEP)); n > 0; n--) this.tick()
    this.draw()
  }

  /** Same framing through another lens: closer when wide, farther when narrow. */
  relens(cam, focus) {
    if (!this.lens) return cam
    const {forward} = basisFromQuat(cam.quat), d = Math.max(4, v3Dot(v3Sub(focus, cam.pos), forward))
    const near = d * Math.tan(cam.fov * Math.PI / 360) / Math.tan(this.lens * Math.PI / 360)
    return {quat: cam.quat, fov: this.lens, pos: v3AddScaled(cam.pos, forward, d - near)}
  }

  draw() {
    const c = this.change, frame = c ? c.frames[Math.round(c.t * (c.frames.length - 1))] : null
    const {sim} = this, player = frame ? frame.player : sim.player, scroll = frame ? frame.scroll : sim.scroll
    const cam = frame ? frame.camera : this.relens(sim.camera, player.pos)
    const blend = c ? smootherstep(c.t) : 0, a = OUTSIDE[this.stage], b = OUTSIDE[Math.min(4, this.stage + (c ? 1 : 0))]
    const home = i => i === 4 ? player.pos : v3()
    const at = v3Lerp(v3Add(a.at, home(this.stage)), v3Add(b.at, home(c ? this.stage + 1 : this.stage)), blend)
    let from = v3Sub(v3Lerp(v3Add(a.from, home(this.stage)), v3Add(b.from, home(c ? this.stage + 1 : this.stage)), blend), at)
    const flat = Math.hypot(from.x, from.z), yaw = Math.atan2(from.x, from.z) + this.orbit.yaw, pitch = clamp(Math.atan2(from.y, flat) + this.orbit.pitch, 0.05, 1.45), r = Math.hypot(flat, from.y)
    from = v3(Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r)
    const eye = v3Add(at, from)
    const scene = {player, scroll, frame, cam, blend, free: this.stage === 4 || (c && this.stage === 3 && c.t > 0.5)}
    this.seen.begin(cam)
    this.scene(this.seen, scene, false)
    this.outside.begin({pos: eye, quat: qLookAt(eye, at, v3(0, 1, 0)), fov: 42})
    this.scene(this.outside, scene, true)
  }

  scene(view, {player, scroll, frame, cam, blend, free}, outside) {
    const {sim, stage, change} = this
    // Ground: a grid that slides past, the river, the islands of the bay
    const step = 20, cx = Math.round(player.pos.x / step) * step, cz = Math.round(player.pos.z / step) * step, shift = stage === 4 && !change ? 0 : scroll % step
    const wide = 220, back = outside ? 90 : 60, far = stage >= 3 ? 420 : 260
    view.path([v3(cx - wide, -0.2, cz + back), v3(cx + wide, -0.2, cz + back), v3(cx + wide, -0.2, cz - far), v3(cx - wide, -0.2, cz - far)], {fill: INK.ground, close: true})
    for (let x = -wide; x <= wide; x += step) view.path([v3(cx + x, 0, cz + back), v3(cx + x, 0, cz - far)], {stroke: x % 100 ? INK.land : INK.grid, width: 1})
    for (let z = back; z >= -far; z -= step) view.path([v3(cx - wide, 0, cz + z + shift), v3(cx + wide, 0, cz + z + shift)], {stroke: INK.land, width: 1})
    const wet = change ? (stage === 1 ? [frame.edge, 1e9] : stage === 2 ? [-1e9, 1e9] : stage === 3 ? [-1e9, frame.edge] : null) : stage === 2 || stage === 3 ? [-1e9, 1e9] : null
    if (wet) for (const side of [-1, 1]) {
      const line = []
      for (let z = back; z >= -far; z -= 12) { const s = scroll - z; if (s > wet[0] && s < wet[1]) line.push(v3(river(s) + side * 17, 0, z)) }
      if (line.length > 1) view.path(line, {stroke: INK.river, width: 3})
    }
    if (free) for (const [x, z, radius, peak] of BAY) {
      const off = change ? scroll - frame.bay : 0, ring = Array.from({length: 13}, (_, i) => v3(x + Math.cos(i * 0.5236) * radius, 0, z + off + Math.sin(i * 0.5236) * radius))
      if (Math.hypot(x - player.pos.x, z + off - player.pos.z) > 700) continue
      view.path(ring, {stroke: '#5fd08c', fill: '#1f6b4699', close: true, width: 1.5})
      for (let i = 0; i < 12; i += 2) view.path([ring[i], v3(x, peak, z + off)], {stroke: '#5fd08caa', width: 1})
    }
    // The border of the next region, laid ahead when a change starts
    if (change) {
      const z = scroll - frame.edge
      if (z > -far && z < back) {
        view.path([v3(-wide, 0, z), v3(wide, 0, z)], {stroke: '#ffffff', width: 3, dash: [10, 7]})
        if (outside) view.label(v3(60, 0, z), 'Next region starts here', '#fff')
      }
    }
    // The window the plane is held in
    const box = change ? null : WINDOW[stage]
    if (box) {
      view.path(box, {fill: outside ? '#efff4d26' : undefined, stroke: outside ? INK.window : '#efff4d88', close: true, width: 2})
    }
    // Height above the ground
    const foot = v3(player.pos.x, 0, player.pos.z)
    view.path([player.pos, foot], {stroke: '#ffffff70', width: 1.5, dash: [5, 5]})
    view.plane({pos: v3Add(foot, v3(0, 0.1, 0)), quat: qLookAt(v3(), v3(basisFromQuat(player.quat).forward.x, 0, basisFromQuat(player.quat).forward.z), v3(0, 1, 0))}, '#00000090', 1.15, true)
    if (!change) {
      for (const e of sim.enemies) {
        if (e.ground) {
          const s = 6, [x, z] = [e.pos.x, e.pos.z], at = [[-s, -s], [s, -s], [s, s], [-s, s]]
          view.path(at.map(([i, j]) => v3(x + i, 7, z + j)), {fill: INK.foe, close: true})
          view.path([v3(x - s, 0, z + s), v3(x - s, 7, z + s), v3(x + s, 7, z + s), v3(x + s, 0, z + s)], {fill: '#c06f22', close: true})
        } else view.plane(e, INK.foe)
      }
      for (const b of sim.bullets) view.dot(b.pos, 0.7, INK.shot)
      for (const b of sim.ebullets) view.dot(b.pos, 1.3, INK.enemyShot)
      if (stage === 2) {
        const r = sim.player.reticle, ring = Array.from({length: 17}, (_, i) => v3(r.x + Math.cos(i * 0.3927) * 8, 0.5, r.z + Math.sin(i * 0.3927) * 8))
        view.path(ring, {stroke: INK.window, width: 2.5})
      }
    }
    view.plane(player, INK.you, 1.15)
    if (!outside) return
    // The game's camera and what it can see
    const {forward, right, up} = basisFromQuat(cam.quat), d = clamp(v3Dot(v3Sub(player.pos, cam.pos), forward), 12, 400)
    const h = Math.tan(cam.fov * Math.PI / 360) * d, w = h * 1.5
    const corner = (i, j) => v3Add(v3AddScaled(cam.pos, forward, d), v3Add(v3Scale(right, w * i), v3Scale(up, h * j)))
    const frameCorners = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
    for (const p of frameCorners) view.path([cam.pos, p], {stroke: '#5ae8ffa0', width: 1.3})
    view.path(frameCorners, {stroke: '#5ae8ffd0', fill: '#5ae8ff12', close: true, width: 1.6})
    if (change) {
      view.path(change.frames.filter((_, i) => i % 6 === 0).map(f => f.camera.pos), {stroke: INK.camera, width: 2, dash: [3, 5]})
    }
    const s = clamp(v3Dist(cam.pos, view.pos) * 0.018, 1.2, 5)
    const k = (x, y, z) => v3Add(cam.pos, v3Add(v3Scale(right, x * s), v3Add(v3Scale(up, y * s), v3Scale(forward, z * s))))
    view.path([k(-1, -1, 0), k(1, -1, 0), k(1, 1, 0), k(-1, 1, 0)], {fill: INK.camera, close: true})
    view.path([k(-1, 1, 0), k(1, 1, 0), k(1, 1, -2.4), k(-1, 1, -2.4)], {fill: '#a5f3ff', close: true})
    view.path([k(1, -1, 0), k(1, 1, 0), k(1, 1, -2.4), k(1, -1, -2.4)], {fill: '#36b4cc', close: true})
    view.path([k(-1, -1, 0), k(-1, 1, 0), k(-1, 1, -2.4), k(-1, -1, -2.4)], {fill: '#36b4cc', close: true})
    const close = free && blend > 0.9 || stage === 4
    if (box) view.label(box.reduce((a, b) => a.y - a.z * 0.2 > b.y - b.z * 0.2 ? a : b), 'You can fly inside this', INK.window)
    view.label(cam.pos, 'Game camera', INK.camera, close ? 40 : -18)
    view.label(player.pos, 'You', '#9fd4ff', close ? -30 : 34)
  }
}
