// Drives a fighter GLB. Shared by the hangar and, later, the game.
//
// Each moving part is a node named in the GLB with a `role` in its extras:
//   prop, blades, aileron, elevator, rudder, flap, gun, gear, door, store.
// Control surfaces turn about their own local X axis. The Gear clip runs from
// extended (t = 0) to stowed (t = 1). The nose points along -X.
const rad = Math.PI/180
const clamp = (v,a,b) => Math.min(b,Math.max(a,v))

export class Airframe {
  constructor(gltf){
    this.root = gltf.scene
    this.spec = gltf.parser?.json.scenes[0].extras ?? gltf.scene.userData
    this.parts = {}
    this.root.traverse(node => {
      const role = node.userData.role
      if(role) (this.parts[role] ??= []).push(node)
    })
    this.rest = new Map()
    for(const role of ['aileron','elevator','rudder','flap']){
      for(const node of this.parts[role] ?? []) this.rest.set(node,node.quaternion.clone())
    }
    this.tracks = gltf.animations.find(a => a.name==='Gear').tracks.map(track => {
      const [name,property] = track.name.split('.')
      return [this.root.getObjectByName(name)[property],track.createInterpolant()]
    })
    this.guns = (this.parts.gun ?? []).map(node => ({node,home:node.position.x,...node.userData}))
    this.gear = 0
  }

  // 0 is down and locked, 1 is up with the doors shut.
  setGear(t){
    this.gear = clamp(t,0,1)
    for(const [target,curve] of this.tracks) target.fromArray(curve.evaluate(this.gear))
  }

  // Stick back (+pitch), stick right (+roll) and right pedal (+yaw), each -1 to 1. Flaps 0 to 1.
  setControls({pitch=0,roll=0,yaw=0,flaps=0}){
    const demand = {
      elevator:() => -pitch,
      aileron:node => -roll*node.userData.side,
      rudder:() => yaw,
      flap:() => flaps
    }
    for(const [node,rest] of this.rest){
      const {role,limit:[low,high]} = node.userData
      const v = clamp(demand[role](node),-1,1)
      node.quaternion.copy(rest)
      node.rotateX((v<0 ? -low : high)*v*rad)
    }
  }

  spinProps(angle){
    for(const node of this.parts.prop) node.rotateX(angle*node.userData.spin)
  }

  // Height and pitch of the root. On its wheels at 0, level in the air at 1.
  pose(airborne,clearance=1){
    const {pitch,height} = this.spec.ground
    this.root.position.y = height + airborne*clearance
    this.root.rotation.z = -pitch*rad*(1-airborne)
  }
}
