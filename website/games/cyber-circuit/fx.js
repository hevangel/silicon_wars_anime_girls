// Flames, sparks, smoke, spray, snow and streaks. Every one is a small soft picture that turns to
// face the camera, and all of them go to the GPU in a single draw call.
import * as T from './garage/three.min.js'
import {InstancedAttribute,canvasTexture,fbm,rnd,shader} from '../aerial-combat/gl.js'
import {AIR,U} from './materials.js'

export const CELL={GLOW:0,STREAK:1,STAR:2,DOT:3,PUFF:4}
const SIZE=128,MAX=1500,tau=Math.PI*2
const clamp01=v=>Math.min(1,Math.max(0,v)),smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)}
const random=(a,b)=>a+Math.random()*(b-a)

function atlas(){
  const puff=seed=>(x,y)=>{
    let h=0,light=.5
    for(let i=0;i<9;i++){
      const a=rnd(seed,i)*tau,d=i?.1+rnd(seed,i+30)*.42:0,r=.3+rnd(seed,i+60)*.2-d*.15,dx=x+(fbm(x*3+seed*9,y*3)-.5)*.35-Math.cos(a)*d,dy=y+(fbm(x*3,y*3+seed*7)-.5)*.35-Math.sin(a)*d,k=r*r-dx*dx-dy*dy
      if(k>h){h=k;light=clamp01(.5+dy/r*.45+(fbm(x*7+seed,y*7)-.5)*.6)}
    }
    return [light,clamp01(Math.sqrt(h)*2.6)*smooth(.98,.6,Math.hypot(x,y))]
  }
  const cells=[
    (x,y)=>[1,clamp01(Math.exp(-(x*x+y*y)*5.2)-.0055)],
    (x,y)=>[1,Math.exp(-((x/.34)**2)*3)*smooth(1,.1,Math.abs(y))],
    (x,y)=>{const d=Math.hypot(x,y);return [1,clamp01(Math.exp(-d*d*34)+(Math.exp(-Math.abs(y)*46)+Math.exp(-Math.abs(x)*46)*.6)*Math.exp(-d*3.4)*smooth(1,.5,d)-.004)]},
    (x,y)=>[1,smooth(.9,.35,Math.hypot(x,y)+(fbm(x*3,y*3)-.5)*.3)],
    puff(3),puff(4),puff(5),puff(6)
  ]
  return canvasTexture(SIZE*4,SIZE*2,c=>{
    cells.forEach((shade,n)=>{
      const image=c.createImageData(SIZE,SIZE)
      for(let y=0,k=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,k+=4){
        const [light,density]=shade((x+.5)/SIZE*2-1,1-(y+.5)/SIZE*2)
        image.data[k]=light*255
        image.data[k+1]=density*255
        image.data[k+3]=255
      }
      c.putImageData(image,(n%4)*SIZE,Math.floor(n/4)*SIZE)
    })
  },{srgb:false})
}

const VERTEX=/* glsl */`
attribute vec4 iPos,iColor,iMisc,iAxis;varying vec2 vUv;varying vec4 vColor;varying vec3 vWorld;varying float vGlow;
void main(){
  vec2 q=position.xy;float cell=iMisc.x,c=cos(iMisc.y),s=sin(iMisc.y);vec2 r=mat2(c,s,-s,c)*q;
  vUv=(vec2(mod(cell,4.),1.-floor(cell/4.))+q*.98+.5)/vec2(4.,2.);vColor=iColor;vGlow=iMisc.z;
  vec3 w=iPos.xyz,look=cameraPosition-w;
  if(iAxis.w>0.){vec3 side=cross(iAxis.xyz,look);side/=max(length(side),1e-4);w+=iAxis.xyz*q.y*iAxis.w+side*q.x*iPos.w;}
  else w+=(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*r.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*r.y)*iPos.w;
  vWorld=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`
const FRAGMENT=AIR+/* glsl */`
uniform sampler2D uAtlas;varying vec2 vUv;varying vec4 vColor;varying vec3 vWorld;varying float vGlow;
void main(){
  vec2 t=texture2D(uAtlas,vUv).rg;float a=t.g*vColor.a;if(a<.004)discard;
  vec3 v=vWorld-cameraPosition;float d=length(v),k=mist(d);
  vec3 c=vColor.rgb*mix(.45+.55*t.r,1.,vGlow);c=mix(c,rim(v/d),k*(1.-vGlow));
  a*=1.-k*vGlow;gl_FragColor=vec4(c*a,a*(1.-vGlow));}`

export class Fx{
  constructor(scene){
    const g=this.geometry=new T.PlaneGeometry(1,1)
    g.isInstancedBufferGeometry=true
    this.buffers=['iPos','iColor','iMisc','iAxis'].map(name=>{
      const a=new InstancedAttribute(new Float32Array(MAX*4),4)
      a.setUsage(35048)
      g.setAttribute(name,a)
      return a
    })
    this.mesh=new T.Mesh(g,shader('particles',{uniforms:{...U,uAtlas:{value:atlas()}},vertex:VERTEX,fragment:FRAGMENT,transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide}))
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=10
    this.mesh.layers.enable(1)
    scene.add(this.mesh)
    this.live=[]
    this.now=[]
    this.count=0
  }
  clear(){this.live.length=this.count=0}
  /** A particle with a life of its own. Speeds are in metres a second, seen from the moving car. */
  emit(p){
    if(this.live.length<MAX-500)this.live.push({x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:1,from:1,to:1,c:[1,1,1],a:1,glow:0,cell:0,rot:Math.random()*tau,spin:0,drag:0,fall:0,len:0,...p})
  }
  /** A picture for this frame only. */
  sprite(x,y,z,size,cell,c,a=1,glow=1,rot=0,axis=null,len=0){
    const s=this.now[this.count++]??={}
    s.x=x;s.y=y;s.z=z;s.size=size;s.cell=cell;s.c=c;s.a=a;s.glow=glow;s.rot=rot;s.axis=axis;s.len=len
  }
  /** wind: how fast the road slides back past the car. */
  update(dt,wind){
    let n=0
    for(const p of this.live){
      if((p.age+=dt)>=p.life)continue
      const k=p.drag?1-Math.exp(-p.drag*dt):0
      p.vx-=p.vx*k
      p.vy-=p.vy*k+p.fall*dt
      p.vz+=(wind-p.vz)*k
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      p.z+=p.vz*dt
      p.rot+=p.spin*dt
      if(p.fall&&p.y<.04){p.y=.04;p.vy*=-.42}
      this.live[n++]=p
    }
    this.live.length=n
  }
  draw(eye,ahead){
    const list=this.order??=[]
    list.length=0
    for(const p of this.live)list.push(p)
    for(let i=0;i<this.count&&list.length<MAX;i++)list.push(this.now[i])
    for(const p of list)p.depth=(p.x-eye.x)*ahead.x+(p.y-eye.y)*ahead.y+(p.z-eye.z)*ahead.z
    list.sort((a,b)=>b.depth-a.depth)
    const [pos,color,misc,axis]=this.buffers.map(b=>b.array)
    let i=0
    for(const p of list){
      if(p.depth<.4)continue
      const t=p.size?0:p.age/p.life
      pos[i]=p.x;pos[i+1]=p.y;pos[i+2]=p.z;pos[i+3]=p.size||p.from+(p.to-p.from)*(1-(1-t)**2)
      color[i]=p.c[0];color[i+1]=p.c[1];color[i+2]=p.c[2];color[i+3]=p.size?p.a:p.a*(1-t)*Math.min(1,t*12)
      misc[i]=p.cell;misc[i+1]=p.rot;misc[i+2]=p.glow
      axis[i+3]=0
      if(p.size&&p.axis){axis[i]=p.axis[0];axis[i+1]=p.axis[1];axis[i+2]=p.axis[2];axis[i+3]=p.len}
      else if(!p.size&&p.len){const v=Math.hypot(p.vx,p.vy,p.vz)||1;axis[i]=p.vx/v;axis[i+1]=p.vy/v;axis[i+2]=p.vz/v;axis[i+3]=p.len*(.3+v*.03)}
      i+=4
    }
    for(const b of this.buffers){b.clearUpdateRanges();b.addUpdateRange(0,i);b.needsUpdate=true}
    this.geometry.instanceCount=i/4
    this.mesh.visible=i>0
    this.count=0
  }

  /** Orange sparks that bounce on the road. */
  sparks(x,y,z,count,speed,wind,side=0,c=[7,2.6,.6]){
    for(let i=0;i<count;i++){
      const a=random(0,tau),v=speed*random(.3,1)
      this.emit({x,y,z,vx:Math.cos(a)*v*.6+side*speed*.6,vy:Math.abs(Math.sin(a))*v*.8+1,vz:wind*random(.25,.8)+Math.sin(a)*v*.4,life:random(.25,.75),from:.055,to:.02,len:1,c,glow:1,cell:CELL.STREAK,fall:19,drag:.5})
    }
  }
  puff(x,y,z,size,c,a,life,{vx=0,vy=1,vz=0,drag=1.5,grow=3}={}){
    this.emit({x,y,z,vx:vx+random(-.7,.7),vy:vy*random(.6,1.3),vz:vz+random(-1,1),life:life*random(.7,1.3),from:size,to:size*grow,c,a,cell:CELL.PUFF+Math.floor(random(0,4)),spin:random(-1.3,1.3),drag})
  }
  /** A flame out of a nozzle, pointing back along +z. */
  flame(x,y,z,size,c,time,power=1){
    const beat=1+.13*Math.sin(time*71)+.09*Math.sin(time*113+x*9),l=power*beat
    this.sprite(x,y,z+.15,size*9*l,CELL.GLOW,c,.30)
    this.sprite(x,y,z+1.25*l*size*6,size*2.6,CELL.STREAK,c,.95,1,0,[0,-.02,1],size*24*l)
    this.sprite(x,y,z+.75*l*size*6,size*1.25,CELL.STREAK,[5,5,5],.95,1,0,[0,-.02,1],size*15*l)
    for(let i=0;i<4;i++)this.sprite(x,y,z+size*(1.6+i*3.1)*l,size*(2.1-i*.36),CELL.GLOW,[c[0]*.6+2,c[1]*.6+2,c[2]*.6+2],.8-i*.16)
  }
}
