// Loads a mech, dresses it in cel shading and poses its joints.
import * as T from './three.min.js'
import {armour} from './gl.js'

const D = Math.PI / 180
const euler = new T.Euler(), quat = new T.Quaternion()
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), matrix = new T.Matrix4()
const cache = new Map()

export async function loadModel(id, base = 'models/') {
  if (!cache.has(id)) cache.set(id, new T.GLTFLoader().loadAsync(`${base}${id}.glb`))
  return cache.get(id)
}

export class Mech {
  constructor(gltf, look) {
    this.root = new T.Group()
    this.lean = new T.Group()                          // Whole-body tilt around the hips
    this.body = gltf.scene.clone(true)
    this.root.add(this.lean)
    this.lean.add(this.body)
    this.bones = {}
    let map = null
    const meshes = []
    this.body.traverse(o => {
      this.bones[o.name] = o
      if (o.isMesh) { meshes.push(o); map = o.material.map }
    })
    map.anisotropy = 8
    this.skin = armour(map, look.aura, look.kit)
    this.meshes = meshes
    this.inks = []
    for (const mesh of meshes) {
      mesh.material = this.skin.body
      mesh.layers.enable(1)
      const ink = new T.Mesh(mesh.geometry, this.skin.ink)
      mesh.add(ink)
      this.inks.push(ink)
    }
    this.hipHeight = this.bones.hips.position.y
    this.rest = {}
    for (const [name, bone] of Object.entries(this.bones)) this.rest[name] = bone.position.clone()
    this.state = {}
    this.lift = this.sink = this.lying = 0
    const b = this.bones
    this.leg = -(b.shinR.position.y + b.footR.position.y)
    this.sole = this.hipHeight + b.thighR.position.y - this.leg
    this.length = {thigh: -b.shinR.position.y, shin: -b.footR.position.y}
  }

  /** Ease every joint toward a pose: {bone: [x, y, z]} in degrees. `rate` is how fast, per second. */
  pose(target, dt, rate = 16) {
    const k = rate === Infinity ? 1 : 1 - Math.exp(-rate * dt)
    for (const name in this.bones) {
      const bone = this.bones[name]
      const want = target[name]
      if (!want && !this.state[name] || name.startsWith('flap')) continue
      this.state[name] = true
      const [x, y, z] = want || [0, 0, 0]
      quat.setFromEuler(euler.set(x * D, y * D, z * D, 'YXZ'))
      bone.quaternion.slerp(quat, k)
    }
    const tilt = target.lean || [0, 0, 0]
    quat.setFromEuler(euler.set(tilt[0] * D, tilt[1] * D, tilt[2] * D, 'YXZ'))
    this.lean.quaternion.slerp(quat, k)
    this.lift += ((target.lift || 0) - this.lift) * k
  }

  /** Hips over the lower foot when standing, soles level, skirt plates pushed by the thighs. */
  settle(grounded, lying = 0) {
    const b = this.bones
    const drop = side => {
      const t = b['thigh' + side].quaternion, s = b['shin' + side].quaternion
      v1.set(0, -this.length.thigh, 0).applyQuaternion(t)
      v2.set(0, -this.length.shin, 0).applyQuaternion(s).applyQuaternion(t)
      return v1.add(v2).y
    }
    const sink = grounded ? -Math.min(drop('R'), drop('L')) - this.leg : 0
    this.sink += (sink - this.sink) * .5
    this.lying += (lying - this.lying) * .3
    this.body.position.y = -this.hipHeight
    this.lean.position.y = (this.hipHeight + this.sink + this.lift) * (1 - this.lying) + 3.1 * this.lying
    for (const side of 'RL') {
      const t = b['thigh' + side], pitch = euler.setFromQuaternion(t.quaternion, 'YXZ').x, out = euler.z
      if (grounded && !lying) {                                       // Cancel leg pitch and roll at the ankle
        quat.copy(t.quaternion).multiply(b['shin' + side].quaternion)
        if (this.lean.quaternion) quat.premultiply(this.lean.quaternion)
        euler.setFromQuaternion(quat, 'YXZ')
        euler.set(-euler.x, 0, -euler.z, 'XZY')
        b['foot' + side].quaternion.slerp(quat.setFromEuler(euler), .7)
      }
      b['flapF' + side].rotation.set(Math.min(0, pitch * .82) - .02, 0, out * .4)
      b['flapB' + side].rotation.set(Math.max(0, pitch * .7) + .02, 0, out * .4)
      b['flapS' + side].rotation.set(pitch * .3, 0, out * .9)
    }
    if (b.sash) b.sash.rotation.x = Math.min(b.flapFR.rotation.x, b.flapFL.rotation.x) - .04
  }

  /** Point an arm (its forearm and gun) at a world position. `k` is how firmly, 0 to 1. */
  aim(name, target, k) {
    const bone = this.bones[name], parent = bone.parent
    parent.updateWorldMatrix(true, false)
    bone.getWorldPosition(v1)
    v2.copy(target).sub(v1).normalize()
    parent.getWorldQuaternion(quat).invert()
    v2.applyQuaternion(quat)
    if (name.startsWith('cannon')) {
      quat.setFromUnitVectors(v3.set(0, 0, 1), v2)
      bone.quaternion.slerp(quat, k)
      return
    }
    // -Y runs down the arm, +Z is the sight side of the gun and stays up
    v3.set(0, 1, 0).applyQuaternion(quat).addScaledVector(v2, -v3.dot(v2)).normalize()
    v4.copy(v2).negate()
    v5.crossVectors(v4, v3)
    matrix.makeBasis(v5, v4, v3)
    bone.quaternion.slerp(quat.setFromRotationMatrix(matrix), k)
    const side = name.slice(-1)
    for (const lower of ['fore', 'hand']) this.bones[lower + side].quaternion.slerp(quat.identity(), k)
  }

  /** World position of a bone or anchor. */
  at(name, out = new T.Vector3()) {
    const bone = this.bones[name] || this.bones.torso
    return out.setFromMatrixPosition(bone.matrixWorld)
  }

  set outline(on) { for (const ink of this.inks) ink.visible = on }
}
