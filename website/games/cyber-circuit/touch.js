import {clamp} from './race.js'

function axis(value,deadZone,limit){
  if(Math.abs(value)<=deadZone)return 0
  return Math.sign(value)*Math.min(1,(Math.abs(value)-deadZone)/(limit-deadZone))
}

// Project gravity onto the current screen axes before calibrating. Unlike
// subtracting Euler angles directly, this survives a landscape gamma wrap.
export function screenTilt(beta,gamma,angle){
  const rad=Math.PI/180
  const x=Math.cos(beta*rad)*Math.sin(gamma*rad)
  const y=Math.sin(beta*rad)
  const z=Math.cos(beta*rad)*Math.cos(gamma*rad)
  const c=Math.cos(angle*rad),s=Math.sin(angle*rad)
  return {
    roll:Math.asin(clamp(x*c+y*s,-1,1))/rad,
    pitch:Math.atan2(y*c-x*s,z)/rad
  }
}

export class TiltControls {
  reset(){
    this.center=this.sample=null
  }
  update(beta,gamma,angle){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma))return
    this.sample=screenTilt(beta,gamma,angle)
    this.center??=this.sample
  }
  read(){
    if(!this.center)return {turn:0,gas:0,brake:0}
    const turn=axis(this.sample.roll-this.center.roll,2,21)
    const pitch=(this.center.pitch-this.sample.pitch+540)%360-180
    const pedal=axis(pitch,3,14)
    return {turn,gas:Math.max(0,pedal),brake:Math.max(0,-pedal)}
  }
}

export class TouchControls {
  pointers=new Map()
  start(id,x,y){
    this.pointers.set(id,{x,y,x0:x,y0:y})
  }
  move(id,x,y){
    const p=this.pointers.get(id)
    if(p)Object.assign(p,{x,y})
  }
  end(id){this.pointers.delete(id)}
  clear(){this.pointers.clear()}

  read(mode,width,height){
    const first=this.pointers.values().next().value
    if(!first)return {turn:0,boost:false,brake:false}
    const range=clamp(Math.min(width,height)*.21,58,100)
    if(mode==='classic'){
      let left=false,right=false,brake=false
      for(const p of this.pointers.values()){
        if(p.y-p.y0>range*.58)brake=true
        else if(p.x<width/2)left=true
        else right=true
      }
      return {turn:Number(right)-Number(left),boost:left && right && !brake,brake}
    }
    const turn=axis(first.x-first.x0,8,range)
    const dy=first.y-first.y0
    return {turn,boost:dy < -range*.62,brake:dy > range*.55}
  }
}
