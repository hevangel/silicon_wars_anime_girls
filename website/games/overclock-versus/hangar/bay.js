// The hangar camera and the mech on the lift: orbiting, part lookup, and the overlays for frame, glass and triangles.
import * as T from '../three.min.js'
import {View} from '../view.js'
import {loadModel} from '../rig.js'
import {COMMON, Shadow} from '../gl.js'
import {UNITS} from '../config.js'
import {kit, KIT, shade, finder, glass, wires} from './kit.js'
import {Skeleton} from './skeleton.js'

const DEG = 180 / Math.PI
const v = new T.Vector3(), box = new T.Box3()
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)

/** Close-ups: the bone to look at, how far above it, the metres that must fit, and the side to stand on. */
export const SHOTS = {
  full: {name: 'Whole robot', y: 9.6, size: [21.5, 15]},
  head: {name: 'Head', bone: 'head', up: .9, size: [5, 5], yaw: .45, pitch: .06},
  chest: {name: 'Chest', bone: 'torso', up: 2.6, size: [8.5, 9], yaw: .3, pitch: .08},
  arm: {name: 'Arm', bone: 'foreR', up: .6, size: [9, 7], yaw: -.95, pitch: .06},
  legs: {name: 'Legs', y: 4.6, size: [11, 9], yaw: .5, pitch: .12},
  back: {name: 'Back', bone: 'torso', up: 2, size: [14, 13], yaw: Math.PI - .4, pitch: .1},
  weapon: {name: 'Weapon', bone: 'weapon', up: 0, size: [11, 13], yaw: -1.15, pitch: .1},
}

export class Bay extends View {
  constructor(canvas, options) {
    super(canvas, options)
    this.kit = kit
    this.shadow.target.dispose()
    this.shadow = new Shadow(options.touch ? 1024 : 2048, 17)              // A small, sharp shadow map for close looks
    this.shadow.material = shade
    COMMON.uShadowBias.value.set(.06, .00016)
    this.camera.near = .3
    this.look = {yaw: .5, pitch: .06, dist: 60, x: 0, y: 9.6, z: 0}
    this.want = {...this.look}
    this.inset = {left: 0, right: 0, top: 0, bottom: 0}
    this.closeup = 'full'
    this.turning = !this.calm
    this.bones = {fade: 0, grown: 1, picked: ''}
    this.probe = new T.WebGLRenderTarget(1, 1)
    this.eyeglass = new T.PerspectiveCamera()
    this.eyeglass.layers.set(1)
    this.skeleton = new Skeleton(this.scene, '#4cc9ff')
    this.mode = 'menu'
  }

  async load(id) { this.models ||= {}; this.models[id] = await loadModel(id, '../models/') }

  /** Put a mech on the lift and work out what its parts are. */
  put(id) {
    this.show('hangar', [{id}], {y: 9})
    this.id = id
    const unit = this.units[0], {mech, f} = unit, gltf = this.models[id], tint = new T.Color(UNITS[id].color)
    glass.uniforms.uTint.value.copy(tint)
    wires.uniforms.uTint.value.copy(tint).lerp(new T.Color('#fff'), .5)
    this.unit = unit
    for (const t of unit.trails) t.mesh.material.uniforms.uColor.value.multiplyScalar(.45)       // Seen from close by
    this.fighter = f
    this.wire = []
    for (const mesh of mech.meshes) {
      const net = new T.Mesh(mesh.geometry, wires), shell = new T.Mesh(mesh.geometry, glass)
      shell.renderOrder = 5
      net.renderOrder = 4
      net.visible = false
      mesh.add(net, shell)
      this.wire.push(net)
      for (const o of [mesh, net, shell, ...mech.inks]) o.frustumCulled = false       // Parts fly outside the box of their mesh
    }
    this.skeleton.attach(mech)
    this.stance = {}
    const turn = new T.Euler()
    for (const [name, bone] of Object.entries(mech.bones)) {
      const q = bone.userData.stance
      if (!q || Math.abs(q[3]) > .99999) continue
      turn.setFromQuaternion(new T.Quaternion(...q), 'YXZ')
      this.stance[name] = [turn.x * DEG, turn.y * DEG, turn.z * DEG]
    }
    this.facts = gltf.scene.userData
    this.parts = gltf.scene.userData.parts.map((p, number) => ({...p, number, triangles: 0, size: null, uv: null}))
    for (const mesh of mech.meshes) this.survey(mesh.geometry)
    this.aim(this.closeup, true)
  }

  /** Count triangles, measure parts and remember where they lie on the paint sheet. */
  survey(g) {
    const pos = g.attributes.position, uv = g.attributes.uv, part = g.attributes._part, index = g.index, groups = new Map()
    for (let i = 0; i < index.count; i += 3) {
      const n = part.getX(index.getX(i))
      if (!groups.has(n)) groups.set(n, [])
      groups.get(n).push(i)
    }
    for (const [n, faces] of groups) {
      const p = this.parts[n], list = new Float32Array(faces.length * 6)
      box.makeEmpty()
      faces.forEach((f, i) => { for (let k = 0; k < 3; k++) { const j = index.getX(f + k); box.expandByPoint(v.fromBufferAttribute(pos, j)); list[i * 6 + k * 2] = uv.getX(j); list[i * 6 + k * 2 + 1] = uv.getY(j) } })
      box.getSize(v)
      Object.assign(p, {triangles: faces.length, size: [v.x, v.y, v.z], uv: list})
    }
  }

  resize() {
    this.camera.fov = innerWidth < innerHeight ? 54 : 30                    // A long lens, unless the hangar wall gets in the way
    super.resize()
    this.frameUp()
  }

  /** Keep the mech in the part of the window that no panel covers. */
  frameUp() {
    const {left, right, top, bottom} = this.inset
    this.shiftX = (right - left) / 2
    this.shiftY = (bottom - top) / 2
    this.camera.setViewOffset(this.width, this.height, this.shiftX, this.shiftY, this.width, this.height)
    if (this.closeup) this.aim(this.closeup, false, true)
  }

  fit([tall, wide]) {
    const {left, right, top, bottom} = this.inset, half = Math.tan(this.camera.fov / 2 / DEG)
    return Math.max(tall / 2 / half * this.height / Math.max(80, this.height - top - bottom), wide / 2 / half * this.height / Math.max(80, this.width - left - right))
  }

  /** Go to a close-up. `zoom` alone keeps the direction the player looks from. */
  aim(name, jump = false, zoom = false) {
    const s = SHOTS[name]
    this.closeup = name
    this.want.dist = this.fit(s.size)
    if (!zoom) {
      this.offset = {x: 0, y: 0, z: 0}
      if (s.yaw != null) { const turns = Math.round((this.want.yaw - s.yaw) / (2 * Math.PI)); this.want.yaw = s.yaw + turns * 2 * Math.PI; this.want.pitch = s.pitch }
      else this.want.pitch = .06
    }
    if (jump) { this.locate(1); Object.assign(this.look, this.want) }
  }

  orbit(dx, dy) { this.want.yaw -= dx * .0062; this.want.pitch = Math.max(-.32, Math.min(1.45, this.want.pitch + dy * .0052)) }
  zoomBy(k) { this.want.dist = Math.max(3.2, Math.min(95, this.want.dist * k)) }
  pan(dx, dy) {
    const m = this.look.dist * Math.tan(this.camera.fov / 2 / DEG) * 2 / this.height, {yaw, pitch} = this.look, o = this.offset
    const up = dy * m * Math.sin(pitch), cap = x => Math.max(-12, Math.min(12, x))
    o.x = cap(o.x - Math.cos(yaw) * dx * m - Math.sin(yaw) * up)
    o.z = cap(o.z + Math.sin(yaw) * dx * m - Math.cos(yaw) * up)
    o.y = cap(o.y + dy * m * Math.cos(pitch))
  }

  /** The point the camera looks at follows the bone, so a close-up also works on a moving mech. */
  locate() {
    const s = SHOTS[this.closeup], b = this.unit.mech.bones
    if (s.bone) {
      const bone = s.bone === 'weapon' ? [b.rifle, b.blade].find(x => x?.visible) || b.blade : b[s.bone]
      const tip = s.bone === 'weapon' && bone.children.find(c => c.name.endsWith('Tip'))
      v.setFromMatrixPosition(bone.matrixWorld)
      if (tip) v.lerp(new T.Vector3().setFromMatrixPosition(tip.matrixWorld), .42)
      v.y += s.up
    } else v.set(0, s.y + this.fighter.pos.y * .6, 0)
    this.want.x = v.x + this.offset.x; this.want.y = Math.max(.4, v.y + this.offset.y); this.want.z = v.z + this.offset.z
  }

  browse(dt) {
    if (!this.unit) return
    if (this.turning) this.want.yaw += dt * .26
    this.locate()
    const {look, want} = this, k = ease(7, dt)
    for (const n of ['yaw', 'pitch', 'dist', 'x', 'y', 'z']) look[n] += (want[n] - look[n]) * k
    const flat = Math.cos(look.pitch) * look.dist
    this.camera.position.set(look.x + Math.sin(look.yaw) * flat, Math.max(.5, look.y + Math.sin(look.pitch) * look.dist), look.z + Math.cos(look.yaw) * flat)
    this.camera.lookAt(look.x, look.y, look.z)
    this.skeleton.update(this.bones.fade, this.bones.grown, this.bones.picked)
  }

  /** Number of the part under a point of the window, or -1. */
  async find(x, y) {
    const {renderer, probe, eyeglass: cam, camera, scene} = this
    cam.fov = camera.fov; cam.aspect = camera.aspect; cam.near = camera.near; cam.far = 400
    cam.setViewOffset(this.width, this.height, this.shiftX + x, this.shiftY + y, 1, 1)
    cam.position.copy(camera.position); cam.quaternion.copy(camera.quaternion); cam.updateMatrixWorld()
    scene.overrideMaterial = finder
    renderer.setRenderTarget(probe)
    renderer.setClearColor(0, 1)
    renderer.clear()
    renderer.render(scene, cam)
    scene.overrideMaterial = null
    renderer.setRenderTarget(null)
    const out = new Uint8Array(4)
    await renderer.readRenderTargetPixelsAsync(probe, 0, 0, 1, 1, out)
    return out[2] > 128 ? out[0] + out[1] * 256 : -1
  }
}
export {KIT, glass}
