// Billboards of the three drivers, the arches over the start, checkpoints and finish, and the boost pads.
import * as T from './garage/three.min.js'
import {canvasTexture,shader} from '../aerial-combat/gl.js'
import {drivers,pads,split,length} from './race.js'
import {AIR,U,lamp,surface} from './materials.js'

const steel=()=>surface('frame',{color:0x2b2848,roughness:.5,metalness:.4})
function part(parent,material,w,h,d,x,y,z){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),material)
  m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
const everywhere=group=>group.traverse(o=>o.layers.enable(1))

// Crop the front view directly from each project's original turnaround sheet.
export function billboards(parent,base){
  const frame=steel()
  const signs=drivers.map((driver,i)=>{
    const panel=new T.Group(),glow=lamp(driver.color,3.2),art=new Image()
    art.onload=()=>{
      const map=canvasTexture(1152,576,c=>{
        const back=c.createLinearGradient(0,0,1152,576)
        back.addColorStop(0,driver.color)
        back.addColorStop(.42,'#14112e')
        back.addColorStop(1,'#0a0819')
        c.fillStyle=back
        c.fillRect(0,0,1152,576)
        c.globalAlpha=.16
        c.fillStyle=driver.color
        for(let x=460;x<1300;x+=74){c.beginPath();c.moveTo(x,0);c.lineTo(x+30,0);c.lineTo(x-170,576);c.lineTo(x-200,576);c.fill()}
        c.globalAlpha=1
        c.drawImage(art,[232,248,250][i],18,158,187,16,14,463,548)
        c.fillStyle='#fff'
        c.font='146px Race'
        c.fillText(driver.name.toUpperCase(),520,232,592)
        c.font='78px Bar'
        c.fillStyle=driver.color
        c.fillText(driver.code+'  /  '+driver.car.toUpperCase(),522,338,590)
        for(let n=0;n<17;n++)c.fillRect(524+n*33,432,20,56)
      })
      const board=new T.Mesh(new T.PlaneGeometry(9,4.5),lamp(0xffffff,1.12,{map}))
      board.position.z=.02
      board.layers.enable(1)
      panel.add(board)
    }
    art.src=base+driver.name.toLowerCase()+'/character_sheet.png'
    part(panel,frame,9.5,5,.28,0,0,-.16)
    for(const y of [-2.36,2.36])part(panel,glow,9.2,.07,.08,0,y,.03).castShadow=false
    for(const x of [-4.6,4.6])part(panel,glow,.07,4.7,.08,x,0,.03).castShadow=false
    for(const x of [-2.6,2.6])part(panel,frame,.3,5,.3,x,-4.6,-.2)
    everywhere(panel)
    parent.add(panel)
    return panel
  })
  return (at,d)=>signs.forEach((panel,i)=>{
    const first=79+180*i,cycle=Math.max(0,Math.ceil((d-first-8)/540)),mark=first+cycle*540
    panel.visible=mark<d+330&&mark<length
    if(!panel.visible)return
    const p=at(mark),side=(cycle+i)%2?1:-1
    panel.position.set(p.x+side*13.4,p.y+4.9,p.z)
    panel.rotation.y=-side*.40
  })
}

export function gates(parent){
  const frame=steel(),names=['CYBER CIRCUIT','CHECKPOINT  01','CHECKPOINT  02','FINISH']
  const arches=[31,split,split*2,length].map((d,i)=>{
    const group=new T.Group(),color=i===3?0xffd23c:i?0x35e0ff:0xeeff44,glow=lamp(color,3.4)
    const map=canvasTexture(2048,256,c=>{
      c.fillStyle='#0d0a22'
      c.fillRect(0,0,2048,256)
      const ink='#'+color.toString(16).padStart(6,'0')
      c.fillStyle=ink
      for(const x of [0,1792])for(let a=0;a<8;a++)for(let b=0;b<8;b++)if((a+b)%2)c.fillRect(x+a*32,b*32,32,32)
      c.font='150px Race, sans-serif'
      c.textAlign='center'
      c.fillText(names[i],1024,180)
    })
    const sign=new T.Mesh(new T.PlaneGeometry(17.6,2.2),lamp(0xffffff,1.9,{map}))
    sign.position.set(0,7.5,.52)
    group.add(sign)
    part(group,frame,18.6,2.5,.9,0,7.5,0)
    part(group,glow,18.2,.09,.1,0,6.2,.5)
    part(group,glow,18.2,.09,.1,0,8.8,.5)
    for(const s of [-1,1]){
      part(group,frame,1,8.8,1.3,s*9.2,4.4,0)
      part(group,frame,1.7,.8,2.2,s*9.3,.4,0)
      part(group,glow,.10,6.4,.12,s*8.66,3.4,.56)
      part(group,glow,.10,6.4,.12,s*9.5,3.4,.68)
    }
    everywhere(group)
    parent.add(group)
    return {group,d}
  })
  return (at,d)=>arches.forEach(({group,d:mark})=>{
    group.visible=mark>d-6&&mark<d+420
    if(!group.visible)return
    const p=at(mark)
    group.position.set(p.x,p.y,p.z)
  })
}

/** Running chevrons on the road with a curtain of light above them. */
export function boosters(parent){
  const vertex='varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
  const options={uniforms:U,vertex,transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide}
  const floor=shader('pad floor',{...options,fragment:AIR+/* glsl */`varying vec2 vUv;varying vec3 vWorld;void main(){
  vec2 q=vec2(abs(vUv.x-.5)*2.,vUv.y);float v=fract(q.y*3.-q.x*.55-uTime*1.9),arrow=smoothstep(.0,.06,v)*smoothstep(.46,.36,v)*smoothstep(.94,.88,q.x);
  float edge=smoothstep(.93,.96,q.x)*smoothstep(1.,.98,q.x),power=uLayer<6.?.8:3.1;
  float a=max(arrow*(.45+.55*q.y),edge)*smoothstep(0.,.05,q.y)*smoothstep(1.,.95,q.y);
  gl_FragColor=vec4(vec3(.10,.86,1.)*power*a+vec3(.0,.05,.08)*.6,.55+.4*a)*(1.-mist(length(vWorld-cameraPosition)));}`})
  const curtain=shader('pad curtain',{...options,fragment:AIR+/* glsl */`varying vec2 vUv;varying vec3 vWorld;void main(){
  float a=pow(clamp(1.-vUv.y,0.,1.),2.2)*(.55+.45*detail(vec2(vUv.x*.6-uTime*.4,uTime*.13)))*smoothstep(0.,.1,vUv.x)*smoothstep(1.,.9,vUv.x)*(uLayer<6.?.35:1.);
  gl_FragColor=vec4(vec3(.12,.9,1.)*a*1.15,0.)*(1.-mist(length(vWorld-cameraPosition)));}`})
  const items=[0,1,2].map(()=>{
    const group=new T.Group()
    group.rotation.order='YXZ'
    const base=new T.Mesh(new T.PlaneGeometry(3.7,6.6),floor)
    base.rotation.x=-Math.PI/2
    base.renderOrder=2
    group.add(base)
    for(const s of [-1,1]){
      const wall=new T.Mesh(new T.PlaneGeometry(6.4,1.5),curtain)
      wall.position.set(s*1.82,.75,0)
      wall.rotation.y=Math.PI/2
      wall.renderOrder=3
      group.add(wall)
    }
    everywhere(group)
    base.layers.set(0)
    parent.add(group)
    return group
  })
  return (at,d)=>{
    const next=pads.filter(p=>p.d>d-7&&p.d<d+420)
    items.forEach((group,i)=>{
      const pad=next[i]
      group.visible=!!pad
      if(!pad)return
      const p=at(pad.d),q=at(pad.d+1)
      group.position.set(p.x+pad.x,p.y+.045,p.z)
      group.rotation.y=-Math.atan(q.x-p.x)
      group.rotation.x=Math.atan(q.y-p.y)
    })
  }
}
