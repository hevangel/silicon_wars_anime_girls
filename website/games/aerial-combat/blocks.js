// The game without its art: every aircraft, ship and shot as plain boxes. The tutorial page peels
// the picture back to this, and it is what the simulation really works with.
import * as T from '../cyber-circuit/garage/three.min.js'
import {SHAPES} from './sim.js'

const MAX = 400
const PLANE = [[0, 0, 0, 1.6, 1.6, 9], [0, 0, -0.6, 12, 0.4, 2.2], [0, 0.2, 4, 4.4, 0.4, 1.3], [0, 1.4, 4, 0.4, 2.4, 1.4]]

export class Blocks {
  constructor(scene) {
    this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({roughness: 0.9}), MAX)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.parent = new T.Object3D()
    this.part = new T.Object3D()
    this.parent.add(this.part)
    this.color = new T.Color()
    scene.add(this.mesh)
  }

  put({pos, quat}, parts, color) {
    this.parent.position.set(pos.x, pos.y, pos.z)
    if (quat) this.parent.quaternion.set(quat.x, quat.y, quat.z, quat.w)
    else this.parent.quaternion.set(0, 0, 0, 1)
    for (const [x, y, z, w, h, d] of parts) {
      if (this.mesh.count >= MAX) return
      this.part.position.set(x, y, z)
      this.part.scale.set(w, h, d)
      this.parent.updateMatrixWorld(true)
      this.mesh.setMatrixAt(this.mesh.count, this.part.matrixWorld)
      this.mesh.setColorAt(this.mesh.count++, this.color.set(color))
    }
  }

  draw(sim, {units, shots}) {
    this.mesh.count = 0
    if (units) {
      if (!sim.player.down) this.put(sim.player, PLANE, sim.pilot.color)
      for (const e of [...sim.enemies, ...sim.wrecks]) {
        const shape = SHAPES[e.kind]
        this.put(e, shape ? shape.map(([x, y, z, r]) => [x, y, z, r * 1.5, r * 1.3, r * 1.5]) : e.ground ? [[0, 3, 0, 7, 6, 7]] : PLANE, e.isBoss ? 0xff3355 : 0xffa23a)
      }
      if (sim.carrierZ !== null) this.put({pos: {x: 0, y: 5, z: sim.carrierZ}}, [[0, 0, 0, 29, 10, 130]], 0x8b949b)
    }
    if (shots) {
      for (const b of sim.bullets) this.put({pos: b.pos}, [[0, 0, 0, 0.8, 0.8, b.kind === 'cannon' ? 6 : 3]], 0xfff04d)
      for (const b of sim.ebullets) this.put({pos: b.pos}, [[0, 0, 0, 2, 2, 2]], 0xff3aa0)
    }
    this.mesh.visible = this.mesh.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}
