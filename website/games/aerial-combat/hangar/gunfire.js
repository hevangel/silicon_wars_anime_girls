// Muzzle flash, tracers, spent cases, smoke and barrel recoil for one Airframe at a time.
import * as T from '../../cyber-circuit/garage/three.min.js'

const random = (a,b) => a + Math.random()*(b-a)

function paint(width,height,draw){
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'),width,height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Normal blending: an additive flash would vanish against the bright hangar.
const flare = () => paint(128,128,(c,w) => {
  c.translate(w/2,w/2)
  for(const [reach,color] of [[1,'#ff7a1acc'],[.74,'#ffb52eee'],[.42,'#fff6cf']]){
    c.beginPath()
    for(let i=0;i<20;i++){
      const r = w/2*reach*(i%2 ? .36 : i%4 ? .72 : .98), a = i*Math.PI/10
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.fillStyle = color
    c.fill()
  }
})
const tongue = () => paint(256,96,(c,w,h) => {
  for(const [reach,girth,color] of [[1,.46,'#ff6a14b0'],[.8,.33,'#ffae2ae0'],[.52,.19,'#fff7d6']]){
    c.beginPath()
    c.moveTo(w,h/2)
    c.bezierCurveTo(w*(1-.12*reach),h*(.5-girth*1.25),w*(1-.45*reach),h*(.5-girth*.8),w*(1-reach),h/2)
    c.bezierCurveTo(w*(1-.45*reach),h*(.5+girth*.8),w*(1-.12*reach),h*(.5+girth*1.25),w,h/2)
    c.fillStyle = color
    c.fill()
  }
})
const puff = () => paint(64,64,(c,w) => {
  const g = c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2)
  g.addColorStop(0,'#8d9298')
  g.addColorStop(1,'#8d929800')
  c.fillStyle = g
  c.fillRect(0,0,w,w)
})

class Pool {
  constructor(scene,geometry,material,count,shadow=false){
    this.mesh = new T.InstancedMesh(geometry,material,count)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = shadow
    this.items = Array.from({length:count},() => ({life:0,p:new T.Vector3(),v:new T.Vector3()}))
    this.next = 0
    this.dummy = new T.Object3D()
    scene.add(this.mesh)
    this.update(0,() => {})
  }
  spawn(){
    const item = this.items[this.next]
    this.next = (this.next+1)%this.items.length
    return item
  }
  update(dt,step){
    let live = false
    this.items.forEach((item,i) => {
      const d = this.dummy
      if(item.life>0 && (item.life -= dt)>0){
        live = true
        item.p.addScaledVector(item.v,dt)
        d.position.copy(item.p)
        d.scale.setScalar(1)
        step(item,d)
      }else d.scale.setScalar(0)
      d.updateMatrix()
      this.mesh.setMatrixAt(i,d.matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.visible = live
    return live
  }
}

export class Gunfire {
  constructor(scene){
    this.flare = new T.MeshBasicMaterial({map:flare(),transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
    this.tongue = new T.MeshBasicMaterial({map:tongue(),transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
    this.square = new T.PlaneGeometry(1,1)
    this.tracers = new Pool(scene,new T.BoxGeometry(1.5,.034,.034),new T.MeshBasicMaterial({color:'#ff8a1f',toneMapped:false}),72)
    this.cases = new Pool(scene,new T.CylinderGeometry(.016,.018,.11,8),new T.MeshStandardMaterial({color:'#c99a3f',metalness:.8,roughness:.3}),96,true)
    this.smoke = new Pool(scene,this.square,new T.MeshBasicMaterial({map:puff(),transparent:true,depthWrite:false,opacity:.3}),40)
    this.guns = []
  }

  // Flashes hang off each gun node, so they follow the aircraft.
  arm(airframe){
    for(const gun of this.guns){
      gun.node.remove(gun.flash)
      gun.node.position.x = gun.home
    }
    this.guns = airframe.guns.map((gun,i) => {
      const flash = new T.Group(), size = .3 + gun.caliber*.012
      for(const turn of [0,Math.PI/2]){
        const blade = new T.Mesh(this.square,this.tongue)
        blade.scale.set(size*2.3,size*.86,1)
        blade.position.x = -size*1.1
        blade.rotation.x = turn
        flash.add(blade)
      }
      const face = new T.Mesh(this.square,this.flare)
      face.scale.setScalar(size*1.15)
      face.rotation.y = Math.PI/2
      face.position.x = -.03
      flash.add(face)
      flash.visible = false
      gun.node.add(flash)
      return {...gun,flash,wait:i*.031,show:0,kick:0,shots:0}
    })
  }

  // Returns true while anything is still moving.
  update(dt,firing,floor,camera){
    let live = firing
    const at = new T.Vector3(), dir = new T.Vector3()
    for(const gun of this.guns){
      gun.wait -= dt
      if(firing && gun.wait<=0){
        gun.wait = Math.max(gun.wait,-.05) + 1/gun.rate
        gun.show = .038
        gun.kick = 1
        gun.flash.rotation.x = random(0,6.28)
        gun.flash.scale.setScalar(random(.78,1.2))
        gun.node.getWorldPosition(at)
        dir.set(-1,0,0).transformDirection(gun.node.matrixWorld)
        if(gun.shots++%2===0){
          const shot = this.tracers.spawn()
          shot.p.copy(at).addScaledVector(dir,1.4)
          shot.v.copy(dir).multiplyScalar(95)
          shot.q = gun.node.getWorldQuaternion(this.tracers.dummy.quaternion.clone())
          shot.life = .55
        }
        const shell = this.cases.spawn()
        shell.p.copy(at).addScaledVector(dir,-1.25)
        shell.p.y -= .22
        shell.v.set(random(.6,1.6),random(-1.2,-.2),random(-.7,.7))
        shell.spin = random(-16,16)
        shell.life = 1.5
        if(gun.shots%3===0){
          const cloud = this.smoke.spawn()
          cloud.p.copy(at).addScaledVector(dir,.25)
          cloud.v.copy(dir).multiplyScalar(random(.7,1.5))
          cloud.v.y += random(.15,.4)
          cloud.life = cloud.span = random(.6,.95)
        }
      }
      gun.show -= dt
      gun.flash.visible = gun.show>0
      gun.kick = Math.max(0,gun.kick-dt*14)
      gun.node.position.x = gun.home + .055*gun.kick
      if(gun.kick>0) live = true
    }
    live = this.tracers.update(dt,(shot,d) => {d.quaternion.copy(shot.q)}) || live
    live = this.cases.update(dt,(shell,d) => {
      shell.v.y -= 9.8*dt
      if(shell.p.y<floor+.02){
        shell.p.y = floor+.02
        shell.v.set(shell.v.x*.55,Math.abs(shell.v.y)*.34,shell.v.z*.55)
        shell.spin *= .5
      }
      d.rotation.set(1.2,0,shell.spin*shell.life)
      d.scale.setScalar(Math.min(1,shell.life*5))
    }) || live
    live = this.smoke.update(dt,(cloud,d) => {
      const age = 1-cloud.life/cloud.span
      d.quaternion.copy(camera.quaternion)
      d.scale.setScalar((.16+age*.6)*Math.min(1,(1-age)*2.2))
    }) || live
    return live
  }
}
