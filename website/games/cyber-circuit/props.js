// Everything that stands beside the road. Each kind is one mesh drawn many times, and plan() decides
// once per course where the copies go. Every frame only the ones ahead of the car are sent to the GPU.
import * as T from './garage/three.min.js'
import {canvasTexture,fbm,rnd} from '../aerial-combat/gl.js'
import {split,length} from './race.js'
import {POOLS,surface} from './materials.js'
import {STRATA,ground,nearSign,sea,settle,smooth} from './land.js'

const tau=Math.PI*2, tint=new T.Color()
const rgb=color=>{tint.set(color);return [tint.r,tint.g,tint.b]}

// ------------------------------------------------------------------ building shapes
/** Paints a shape one colour, or by a function of position and normal. glow makes it light up. */
function piece(geometry,color,{at=[0,0,0],rot=[0,0,0],size=1,glow=0}={}){
  const g=geometry.index?geometry.toNonIndexed():geometry
  if(typeof size==='number')size=[size,size,size]
  g.scale(...size)
  g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...at)
  const {position:p,normal:n}=g.attributes,c=new Float32Array(p.count*3),l=new Float32Array(p.count).fill(glow)
  const flat=typeof color==='function'?null:rgb(color)
  for(let i=0;i<p.count;i++)c.set(flat??color(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)),i*3)
  for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name)
  g.setAttribute('color',new T.BufferAttribute(c,3))
  g.setAttribute('glow',new T.BufferAttribute(l,1))
  return g
}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
const tube=(r0,r1,h,n=8)=>new T.CylinderGeometry(r1,r0,h,n)
/** A shape turned on a lathe. rows: [height, radius]. bend(x,y,z,angle) may push points about. */
function lathe(rows,n=10,bend){
  const position=[],index=[]
  rows.forEach(([y,r],j)=>{
    for(let i=0;i<=n;i++){
      const a=(i%n)/n*tau
      let p=[Math.cos(a)*r,y,Math.sin(a)*r]
      if(bend)p=bend(...p,a,j)
      position.push(...p)
      if(j&&i<n){const k=j*(n+1)+i,b=k-n-1;index.push(b,k,b+1,b+1,k,k+1)}
    }
  })
  return solid(position,index)
}
/** A tapered tube through points [x, y, z, radius]. */
function limb(path,n=8,ribs=0){
  const position=[],index=[]
  path.forEach(([x,y,z,r],j)=>{
    const a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)]
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=new T.Vector3(.03,.02,1).cross(d).normalize(),v=d.clone().cross(u)
    for(let i=0;i<=n;i++){
      const t=(i%n)/n*tau,k=r*(ribs?(i%2?1:.80):1)
      position.push(x+(u.x*Math.cos(t)+v.x*Math.sin(t))*k,y+(u.y*Math.cos(t)+v.y*Math.sin(t))*k,z+(u.z*Math.cos(t)+v.z*Math.sin(t))*k)
      if(j&&i<n){const c=j*(n+1)+i,e=c-n-1;index.push(e,e+1,c,e+1,c+1,c)}
    }
  })
  return solid(position,index)
}
function solid(position,index){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
const join=parts=>T.mergeGeometries(parts)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function palm(){
  const parts=[],top=[1.7,9.2,0]
  const trunk=Array.from({length:12},(_,i)=>{const t=i/11;return [1.7*t*t,9.2*t,0,.30-.14*t+(i%2?.025:0)]})
  parts.push(piece(limb(trunk,8),(x,y)=>mix(rgb('#6a4a44'),rgb('#a98268'),.5+.5*Math.sin(y*9))))
  for(let i=0;i<3;i++)parts.push(piece(lathe([[-.2,.02],[-.12,.15],[.05,.17],[.2,.02]],6),'#6d3f2b',{at:[1.7+Math.cos(i*2.1)*.3,8.9,Math.sin(i*2.1)*.3]}))
  const dark=rgb('#12463f'),light=rgb('#5c9a55'),position=[],color=[]
  for(let f=0;f<17;f++){
    const a=f*2.399,lift=f<6?.95:f<12?.45:.05,reach=3.9-.5*(f%3)*.6,spine=[]
    for(let i=0;i<=15;i++){const t=i/15;spine.push([top[0]+Math.cos(a)*reach*Math.sin(t*1.45)*1.02,top[1]+lift*2.1*t-(2.1+f*.10)*t*t*1.5,Math.sin(a)*reach*Math.sin(t*1.45)*1.02])}
    const side=[-Math.sin(a),0,Math.cos(a)]
    for(let i=0;i<15;i++){
      const p=spine[i],q=spine[i+1],t=i/15,l=(.35+1.15*Math.sin(Math.PI*Math.min(1,t*.86+.12)))*.95,droop=-.45*l
      for(const s of [-1,1]){
        const tip=[(p[0]+q[0])/2+side[0]*s*l+(q[0]-p[0])*2,(p[1]+q[1])/2+droop+(q[1]-p[1])*1.4,(p[2]+q[2])/2+side[2]*s*l+(q[2]-p[2])*2]
        position.push(...p,...q,...tip)
        const shade=mix(dark,light,.15+.5*t+.2*(f%2)),end=mix(dark,light,.55+.4*t)
        color.push(...shade,...shade,...end)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.computeVertexNormals()
  // Leaves are thin: shade them as if they mostly face up
  const n=g.attributes.normal
  for(let i=0;i<n.count;i++){const s=n.getY(i)<0?-1:1,x=n.getX(i)*s*.6,y=n.getY(i)*s*.6+.6,z=n.getZ(i)*s*.6,l=Math.hypot(x,y,z);n.setXYZ(i,x/l,y/l,z/l)}
  let k=0
  parts.push(piece(g,()=>color.slice(k++*3,k*3)))
  return join(parts)
}
function pine(){
  const parts=[piece(tube(.24,.16,2,6),'#3b2c35',{at:[0,.9,0]})],green=rgb('#1b5650'),deep=rgb('#123440'),snow=rgb('#eaf6ff')
  for(let i=0;i<6;i++){
    const y=1.1+i*1.28,r=(2.35-i*.36)
    const skirt=lathe([[1.9,.03],[.95,r*.42],[.12,r],[.05,r*.80],[.42,.12]],14,(x,h,z,a,j)=>{const k=j===2||j===3?(.80+.28*rnd(Math.round(a*7),i)+(Math.round(a/tau*14)%2?.13:-.06)):1;return [x*k,h-(j===2?.32*(k-.7):0),z*k]})
    parts.push(piece(skirt,(x,h,z,nx,ny)=>{const a=Math.hypot(x,z)/r;return ny<.12?deep:mix(green,snow,Math.min(1,Math.max(0,(ny-.12)*1.7+.42-a*.30+(rnd(Math.round(x*9),Math.round(z*9)+i)-.5)*.7)))},{at:[0,y,0]}))
  }
  return join(parts)
}
function saguaro(){
  const green=(x,y,z,nx)=>mix(rgb('#2f6b48'),rgb('#7ea65a'),.42+.25*Math.sin(Math.atan2(z,x)*12)+.12*nx)
  const parts=[piece(limb([[0,-.3,0,.42],[0,1,0,.46],[0,3,0,.47],[0,4.7,0,.42],[0,5.3,0,.30],[0,5.55,0,.05]],16,1),green)]
  const arm=(s,y,out,up,r)=>parts.push(piece(limb([[0,y,0,r],[s*out*.6,y+.03,0,r],[s*out*.93,y+.22,0,r],[s*out,y+.6,0,r],[s*out,y+up,0,r*.95],[s*out,y+up+.3,0,r*.55],[s*out,y+up+.42,0,.03]],12,1),green))
  arm(1,2.1,1.25,1.9,.30)
  arm(-1,2.8,1.05,1.5,.27)
  for(const [x,y] of [[0,5.6],[1.25,4.42],[-1.05,4.7]])for(let i=0;i<4;i++)parts.push(piece(lathe([[0,.05],[.1,.11],[.2,.02]],5),'#ff8fb0',{at:[x+Math.cos(i*1.6)*.12,y-.08,Math.sin(i*1.6)*.12]}))
  return join(parts)
}
function shrub(a,b){
  const parts=[]
  for(let i=0;i<26;i++){
    const t=i*2.399,r=.25+.75*rnd(i,5),h=.6+.75*rnd(i,8),w=.09
    const g=new T.BufferGeometry(),tip=[Math.cos(t)*r,h,Math.sin(t)*r],s=[-Math.sin(t)*w,0,Math.cos(t)*w]
    g.setAttribute('position',new T.Float32BufferAttribute([s[0],0,s[2],-s[0],0,-s[2],...tip],3))
    g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3))
    parts.push(piece(g,(x,y)=>mix(rgb(a),rgb(b),Math.min(1,y))))
  }
  return join(parts)
}
const stone=(seed,rows=9,n=14)=>lathe(Array.from({length:rows},(_,i)=>{const t=i/(rows-1);return [t,Math.sqrt(Math.max(0,1-(t*1.02-.05)**2*.98))]}),n,(x,y,z,a,j)=>{
  const k=.70+.62*fbm(Math.cos(a)*1.5+seed*7,Math.sin(a)*1.5+y*2.4+seed);return [x*k,y*(.75+.5*fbm(Math.cos(a)*.8+seed*3,Math.sin(a)*.8)),z*k]})
/** Flat-topped tower of rock with stepped sides. */
const butte=()=>lathe([[-.05,1.25],[.1,1.08],[.24,.94],[.27,.80],[.52,.75],[.55,.66],[.80,.62],[.84,.54],[.97,.52],[1,.42],[1.01,0]],20,(x,y,z,a)=>{
  const k=.72+.6*fbm(Math.cos(a)*2.1+4,Math.sin(a)*2.1+y*.7);return [x*k,y*(.93+.14*fbm(Math.cos(a)*1.4,Math.sin(a)*1.4)),z*k]})
/** A natural bridge over the road. */
function arch(){
  const path=[]
  for(let i=0;i<=22;i++){const t=i/22*Math.PI,k=fbm(i*.41,3)-.5;path.push([-Math.cos(t)*18.5,Math.sin(t)**.8*15.5-2+k*1.6,k*3,3.4+2.6*Math.abs(Math.cos(t))**2+1.8*(fbm(i*.6,9)-.35)])}
  return limb(path,14).toNonIndexed()
}
function crystal(){
  const parts=[]
  for(let i=0;i<7;i++){
    const h=i?1.1+2.1*rnd(i,3):4.2,r=i?.22+.22*rnd(i,4):.62,a=i*2.4,lean=i?.30+.4*rnd(i,6):.05
    parts.push(piece(lathe([[-.3,r*.7],[h*.72,r],[h,.01]],6).toNonIndexed(),'#fff',{rot:[Math.sin(a)*lean,0,-Math.cos(a)*lean],at:[Math.cos(a)*(i?.65:0),0,Math.sin(a)*(i?.65:0)]}))
  }
  const g=join(parts)
  g.computeVertexNormals()
  return g
}
/** One rib of the ice gallery: two leaning pillars and a keystone, hung with icicles. */
function rib(){
  const position=(s)=>[[s*10.6,-1,0,1.7],[s*10.4,3,0,1.25],[s*9.3,7,0,1.05],[s*6.8,10,0,.9],[s*3.4,11.7,0,.85],[0,12.3,0,1]]
  const parts=[-1,1].map(s=>piece(limb(position(s),6).toNonIndexed(),'#fff'))
  for(let i=0;i<16;i++){const x=(i/15*2-1)*7.6,y=12-Math.abs(x)**2*.052,l=.6+1.5*rnd(i,12);parts.push(piece(tube(.01,.16,l,5).toNonIndexed(),'#fff',{at:[x,y-l/2-.5,(rnd(i,4)-.5)*.8]}))}
  const g=join(parts)
  g.computeVertexNormals()
  return g
}
function lampPost(arm,color){ // The head hangs over the road, on the -x side
  const parts=[piece(tube(.11,.07,7.6,8),'#2a2744',{at:[0,3.8,0]}),piece(tube(.24,.18,.5,8),'#3a3660',{at:[0,.25,0]})]
  parts.push(piece(limb([[0,7.4,0,.07],[-.3,7.95,0,.06],[-1,8.2,0,.06],[-arm,8.2,0,.05]],6),'#2a2744'))
  parts.push(piece(box(1.3,.13,.34),'#34305a',{at:[-arm+.2,8.2,0]}),piece(box(1.15,.05,.26),color,{at:[-arm+.2,8.11,0],glow:5}))
  parts.push(piece(box(.06,1.7,.06),color,{at:[-.12,2.6,0],glow:2.2}))
  return join(parts)
}
function gantry(){
  const parts=[]
  for(const s of [-1,1]){
    for(const z of [-.45,.45])parts.push(piece(box(.18,8,.18),'#25223f',{at:[s*9.4,4,z]}))
    for(let y=1;y<8;y+=1.4)parts.push(piece(box(.08,1.6,.08),'#3b3764',{at:[s*9.4,y,0],rot:[.75*(y%2.8<1.4?1:-1),0,0]}))
  }
  for(const [y,z] of [[8,-.45],[8,.45],[9,-.45],[9,.45]])parts.push(piece(box(19,.14,.14),'#25223f',{at:[0,y,z]}))
  for(let x=-9;x<9;x+=1.5)parts.push(piece(box(.08,1.4,.08),'#3b3764',{at:[x+.7,8.5,.45],rot:[0,0,x%3?.78:-.78]}))
  parts.push(piece(box(18.4,.10,.08),'#35d6ff',{at:[0,7.86,.5],glow:4}))
  for(const x of [-4,0,4]){
    parts.push(piece(box(2.7,1.5,.2),'#14122a',{at:[x,8.5,.62]}))
    for(const [dx,r] of [[-.36,.72],[.36,-.72]])parts.push(piece(box(.2,1,.06),x?'#4dffb0':'#ffd23c',{at:[x+dx*.9,8.5,.75],rot:[0,0,r],glow:3.2}))
  }
  return join(parts)
}
function skybridge(){
  const parts=[piece(box(46,.5,5),'#2c2850',{at:[0,-1.9,0]}),piece(box(46,.4,5),'#2c2850',{at:[0,1.9,0]}),piece(box(46,3.4,4.4),'#ffb887',{glow:.85})]
  for(let x=-22;x<=22;x+=2.2)for(const z of [-2.35,2.35])parts.push(piece(box(.22,3.6,.12),'#1d1a38',{at:[x,0,z]}))
  for(const z of [-2.55,2.55])parts.push(piece(box(46,.12,.1),'#ff3d8b',{at:[0,-1.7,z],glow:4}))
  return join(parts)
}
function pylon(){
  const parts=[]
  for(const s of [-1,1]){
    parts.push(piece(limb([[s*11.4,-26,0,1.9],[s*11,0,0,1.5],[s*9.9,24,0,1.15],[s*9.7,43,0,1]],4),'#3a3266'))
    parts.push(piece(box(.16,38,.16),'#ff4d8d',{at:[s*9.35,23,1.2],rot:[0,0,s*.034],glow:3.4}))
    parts.push(piece(lathe([[0,.3],[.3,.42],[.6,.02]],8),'#ff2a4a',{at:[s*9.7,43.2,0],glow:7}))
  }
  for(const [y,h] of [[13,1.5],[27,1.5],[41,2.2]]){parts.push(piece(box(20,h,1.7),'#463d78',{at:[0,y,0]}),piece(box(18,.14,.1),'#ffb25a',{at:[0,y-h/2-.06,.86],glow:3.4}))}
  return join(parts)
}
function turbine(){
  return join([piece(lathe([[-3,.95],[0,.85],[20,.55],[34,.38]],12),'#eef0ee'),piece(box(1.25,1.35,3.2),'#e3e6e6',{at:[0,34.4,-.2]}),piece(lathe([[0,.62],[.6,.5],[1.1,.02]],10),'#f3f4f2',{at:[0,34.4,1.4],rot:[Math.PI/2,0,0]}),
    piece(lathe([[0,.12],[.16,.02]],6),'#ff2a2a',{at:[0,35.1,-1],glow:6})])
}
function rotor(){
  const blade=i=>piece(limb([[0,0,0,.30],[0,2.2,0,.62],[0,8,0,.40],[0,14.5,0,.08]],6),(x,y)=>y>12?rgb('#ff6a3a'):rgb('#f6f6f2'),{size:[1,1,.22],rot:[0,0,i*tau/3]})
  return join([0,1,2].map(blade))
}
function pole(){
  const parts=[piece(tube(.19,.13,9,7),'#5a3a2b',{at:[0,4.2,0]})]
  for(const y of [7.4,8.2]){parts.push(piece(box(2.8,.16,.16),'#6b4632',{at:[0,y,0]}));for(const x of [-1.2,-.5,.5,1.2])parts.push(piece(tube(.05,.05,.22,5),'#8fd0c8',{at:[x,y+.18,0]}))}
  // The wires sag to the next pole, 40 metres on
  for(const x of [-1.2,1.2])for(let i=0;i<8;i++){const t=i/8,u=(i+1)/8,y=v=>8.42-4.6*v*(1-v);parts.push(piece(box(.035,.035,5.05),'#2a1a18',{at:[x,(y(t)+y(u))/2,-20*(t+u)],rot:[Math.atan2(y(u)-y(t),5),0,0]}))}
  return join(parts)
}
function cabin(){
  const wood=(x,y)=>mix(rgb('#3f2a2c'),rgb('#7a4f3c'),.5+.5*Math.sin(y*14)),parts=[piece(box(7,3.1,5.4),'#5e3e35',{at:[0,1.4,0]})]
  for(let y=.1;y<3;y+=.42)parts.push(piece(box(7.25,.30,5.65),wood,{at:[0,y,0]}))
  for(const s of [-1,1])parts.push(piece(box(8.6,.24,4.2),'#4b332e',{at:[0,4.2,s*1.72],rot:[s*.68,0,0]}),piece(box(8.9,.48,4.5),(x,y,z,nx,ny)=>ny<0?rgb('#9db9d8'):rgb('#f1f8ff'),{at:[0,4.52,s*1.76],rot:[s*.68,0,0]}))
  parts.push(piece(solid([-3.5,2.9,-2.7,-3.5,2.9,2.7,-3.5,5.1,0,3.5,2.9,2.7,3.5,2.9,-2.7,3.5,5.1,0],[0,1,2,3,4,5]),'#6a4639'))
  for(const [x,z,w] of [[-1.7,2.86,1.3],[1.7,2.86,1.3]])parts.push(piece(box(w,1.15,.08),'#ffb04d',{at:[x,1.75,z],glow:3}),piece(box(.09,1.2,.12),'#3a2522',{at:[x,1.75,z+.02]}),piece(box(w,.09,.12),'#3a2522',{at:[x,1.75,z+.02]}))
  for(const s of [-1,1])parts.push(piece(box(.08,1.1,1.5),'#ffb04d',{at:[s*3.68,1.75,0],glow:3}))
  parts.push(piece(box(1,2.1,.1),'#7c2f2a',{at:[0,1.1,2.86]}),piece(box(.9,2.4,.9),'#6d6f80',{at:[2.1,5.3,-.8]}),piece(box(1.1,.25,1.1),'#f1f8ff',{at:[2.1,6.6,-.8]}))
  return join(parts)
}
function hut(){
  const parts=[piece(box(4.4,2.6,3),'#f2e7da',{at:[0,1.5,0]}),piece(box(4.5,.7,3.1),'#1fb5b0',{at:[0,.55,0]})]
  parts.push(piece(box(3.5,1.05,.1),'#ffcf7a',{at:[0,1.95,1.52],glow:2.2}),piece(box(3.8,.12,.8),'#7a4d3a',{at:[0,1.36,1.8]}))
  for(let i=0;i<8;i++)parts.push(piece(box(.55,.08,1.5),i%2?'#ff4f7d':'#fff4e4',{at:[-1.93+i*.55,2.86,2],rot:[.32,0,0]}))
  parts.push(piece(lathe([[2.8,3.3],[3.2,2.7],[4.6,.25],[4.7,0]],12,(x,y,z,a,j)=>[x,y-(j?0:.16*(Math.round(a*2)%2)),z]),(x,y)=>mix(rgb('#8a5c3c'),rgb('#d5a665'),(y-2.7)/2)))
  parts.push(piece(box(2.9,.10,.06),'#ff3d9a',{at:[0,3.05,2.75],glow:4.5}))
  return join(parts)
}
function parasol(){
  const parts=[piece(tube(.04,.04,2.4,5),'#f4ead8',{at:[0,1.2,0]})]
  parts.push(piece(lathe([[2.05,1.5],[2.35,1],[2.6,.02]],10).toNonIndexed(),(x,y,z)=>Math.floor((Math.atan2(z,x)/tau+1)*10+.001)%2?rgb('#ff5f86'):rgb('#fff3e0')))
  for(const x of [-1.1,1.1])parts.push(piece(box(.6,.12,1.7),x<0?'#30c4c0':'#ffc14d',{at:[x,.35,0]}),piece(box(.6,.12,.8),x<0?'#30c4c0':'#ffc14d',{at:[x,.6,-1.05],rot:[.7,0,0]}))
  return join(parts)
}
function yacht(){
  const hull=lathe([[0,.35],[.5,.8],[1.3,1]],16,(x,y,z)=>[x*1.6,y,z*5.4*(z<0?1.25:1)])
  const parts=[piece(hull,(x,y)=>y>1?rgb('#fff6ee'):rgb('#d9d2e6')),piece(box(2.7,.14,10),'#c99a6a',{at:[0,1.28,-.5]}),piece(box(2.3,1.2,5),'#fffaf2',{at:[0,1.95,.3]}),piece(box(2.36,.45,4.6),'#ffbe78',{at:[0,2.05,.3],glow:1.8}),piece(box(1.8,1,2.8),'#fffaf2',{at:[0,3,.6]}),piece(box(1.86,.4,2.4),'#ffbe78',{at:[0,3.1,.6],glow:1.8}),piece(tube(.05,.03,3,5),'#ddd',{at:[0,4.8,.7]}),piece(lathe([[0,.1],[.2,.02]],6),'#ff4a5a',{at:[0,6.2,.7],glow:7})]
  return join(parts)
}
function mast(){
  return join([piece(tube(.16,.05,9,5),'#2b2750',{at:[0,4.5,0]}),piece(box(1.8,1.2,1.8),'#2b2750',{at:[.8,.5,.4]}),piece(lathe([[0,.2],[.25,.28],[.5,.02]],6),'#ff2c4a',{at:[0,9,0],glow:9})])
}

// ------------------------------------------------------------------ neon signs
const WORDS=['WAFER','2 NM','ARCADE','HOTEL','CHIPLET','FAB 88','RAMEN','GPU','OVERCLOCK','CLUB HBM','DIE SHOT','CORE BAR','TURBO','x86','SILICON','NODE 3']
const NEON=['#ff4f9a','#36d9ff','#ffd24a','#9dff4f','#ff6a3d','#b58bff']
function signAtlas(){
  return canvasTexture(2048,1024,c=>{
    c.fillStyle='#0b0820'
    c.fillRect(0,0,2048,1024)
    WORDS.forEach((word,i)=>{
      const x=(i%8)*256,y=Math.floor(i/8)*512,color=NEON[i%6]
      c.save()
      c.translate(x,y)
      c.strokeStyle=color
      c.lineWidth=7
      c.shadowColor=color
      c.shadowBlur=22
      c.strokeRect(16,14,224,484)
      c.textAlign='center'
      c.textBaseline='middle'
      const letters=[...word.replace(' ','')],step=Math.min(112,440/letters.length)
      c.font=`${Math.min(118,step*1.12)}px Race, sans-serif`
      letters.forEach((l,k)=>{
        const at=256+(k-(letters.length-1)/2)*step
        c.fillStyle=color
        c.fillText(l,128,at)
        c.shadowBlur=0
        c.fillStyle='#ffffffb0'
        c.fillText(l,128,at)
        c.shadowBlur=22
      })
      c.restore()
    })
  })
}

// ------------------------------------------------------------------ surfaces
const PAINTED={vary:'attribute float glow;varying float vGlow;',vertex:'vGlow=glow;',glow:'totalEmissiveRadiance+=diffuseColor.rgb*vGlow;',pars:POOLS,light:'outgoingLight+=diffuseColor.rgb*pools(vWorld,vec2(9.,vWorld.z*-1.+uDist))*.55;'}
// Object position in metres and the seed kept in the instance colour
const SIZED={vary:'varying vec3 vAt,vFace,vSeed;',vertex:`vFace=normal;vSeed=vec3(1.);
#ifdef USE_INSTANCING
vAt=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#ifdef USE_INSTANCING_COLOR
vSeed=instanceColor;
#endif
#endif`}
const TOWER=/* glsl */`
// vSeed: x random, y style, z neon colour
bool side=abs(vFace.x)>.5,roof=vFace.y>.5;float half1=side?.5:.5,w=side?vAt.z:vAt.x,y=vAt.y,reach=length(vWorld-cameraPosition);
int seed=int(vSeed.x*4096.)+(side?37:0);float pane=vSeed.y<.34?2.6:vSeed.y<.67?1.7:3.4,floorH=vSeed.y<.34?3.4:vSeed.y<.67?3.8:3.1;
vec2 g=vec2(w/pane+50.,y/floorH);ivec2 id=ivec2(floor(g))+ivec2(seed,seed*3);vec2 f=fract(g);
float blur=clamp(max(fwidth(g.x),fwidth(g.y))*1.4,0.,1.);
vec2 lo=vSeed.y<.34?vec2(.16,.24):vSeed.y<.67?vec2(.05,.36):vec2(.30,.08),hi=vSeed.y<.34?vec2(.84,.84):vSeed.y<.67?vec2(.95,.88):vec2(.70,.94);
vec2 s=smoothstep(lo-.03-blur*.5,lo+.03+blur*.5,f)*smoothstep(hi+.03+blur*.5,hi-.03-blur*.5,f);float glass=roof?0.:s.x*s.y;
float floorOn=rnd(ivec2(id.y,seed)),on=step(.50-.22*floorOn,rnd(id)),tone=rnd(id+91);
vec3 wall=mix(mix(hex(0x2a2450),hex(0x4a3c78),vSeed.x),hex(0x7a4a7c),step(.7,vSeed.z)*.6)*(.8+.35*detail(vec2(w,y)*.11));
if(vSeed.y>2.){wall=mix(hex(0xf0b8a0),hex(0x8fd0d0),step(.5,vSeed.x))*(.8+.3*detail(vec2(w,y)*.2));}
vec3 lightc=(tone<.55?hex(0xffb070):tone<.78?hex(0xffe2b8):tone<.9?hex(0x72d8ff):hex(0xff72b4));
float curtain=.55+.45*step(.35,fract(tone*7.+f.y*.8)),inside=(.35+.85*f.y)*curtain*(.4+.9*rnd(id+17));
vec3 em=lightc*glass*on*inside*mix(1.35,.95,blur);
// Shops at street level, a lit crown and neon up the corners
if(!roof&&y<4.4&&vSeed.y<2.){float shop=floor(w/5.+20.),hue=rnd(ivec2(int(shop),seed));vec2 q=vec2(fract(w/5.+20.),y/4.4);
  float win=smoothstep(.05,.08,q.x)*smoothstep(.95,.92,q.x)*smoothstep(.08,.1,q.y)*smoothstep(.70,.68,q.y),sig=smoothstep(.1,.13,q.x)*smoothstep(.9,.87,q.x)*smoothstep(.76,.78,q.y)*smoothstep(.93,.91,q.y);
  vec3 h=hue<.3?hex(0xff4f9a):hue<.55?hex(0x36d9ff):hue<.8?hex(0xffc04a):hex(0x8dff6a);
  // A counter, shelves and passers-by in front of a warm room
  float shelf=step(.45,fract(q.y*7.))*step(.30,q.y),goods=rnd(ivec2(floor(q*vec2(22.,7.)))+int(shop)*7),who=smoothstep(.055,.045,abs(q.x-.2-.6*rnd(ivec2(int(shop),seed+5))))*step(q.y,.44);
  em=mix(hex(0xff9d5a),h,.45)*win*(.22+.40*q.y+.45*shelf*goods)*(1.-.75*who)+h*sig*1.9;glass=win;wall*=.7;}
vec3 neon=vSeed.z<.3?vec3(1.,.12,.42):vSeed.z<.6?vec3(.08,.72,1.):vec3(1.,.56,.14);
float rim1=smoothstep(.16,.05,abs(abs(w)-(side?vHalf.z:vHalf.x)+.28))*step(.52,fract(vSeed.x*7.)),crown=smoothstep(.35,.12,abs(y-vHalf.y+.9))*step(.35,fract(vSeed.x*13.));
if(!roof)em+=neon*max(rim1,crown)*3.;
diffuseColor.rgb=mix(wall,vec3(.05,.06,.12),glass*.9);`

/** Every kind of roadside thing: its shape, its surface, how many may show at once and what it does. */
function kinds(){
  const painted=surface('painted',{vertexColors:true,roughness:.72,metalness:.05},PAINTED)
  const leaves=surface('leaves',{vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide},{...PAINTED,
    light:PAINTED.light+'if(uLayer>2.){vec3 v=normalize(vWorld-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunColor*pow(max(dot(v,uSunDir),0.),6.)*.30;}'})
  const rock=surface('rock',{roughness:.95,metalness:0},{...SIZED,pars:STRATA,color:'diffuseColor.rgb=strata(vAt.y+vSeed.x*31.,vAt.xz+vSeed.x*90.,1.05);if(uLevel>1.5)diffuseColor.rgb=mix(hex(0x3c5378),hex(0xf2f8ff),smoothstep(.25,.6,vFace.y+(detail(vAt.xz*.3)-.5)*.5));',
    normal:'vec2 b=slope(vec2(vAt.y*.13,(vAt.x+vAt.z)*.07)+vSeed.x)*1.9;normal=normalize(normal+(viewMatrix*vec4(b.x,b.y,b.x,0.)).xyz);'})
  const ice=surface('ice',{roughness:.16,metalness:.05},{...SIZED,color:'float k=detail(vAt.xz*.13+vAt.y*.09+vSeed.x);diffuseColor.rgb=mix(hex(0x3d86c0),hex(0xd8f3ff),k*k);',
    glow:/* glsl */`vec3 v=normalize(cameraPosition-vWorld);float rimd=pow(clamp(1.-abs(dot(normalize(normal),normalize((viewMatrix*vec4(v,0.)).xyz))),0.,1.),2.);
vec3 tone=vSeed.y<.5?vec3(.05,.62,1.):vSeed.y<.8?vec3(.10,1.,.62):vec3(.52,.22,1.);totalEmissiveRadiance=tone*(vSeed.z*(.25+.9*k*k)*(.85+.15*sin(uTime*1.7+vSeed.x*40.))+rimd*.55);`})
  const tower=surface('tower',{roughness:.6,metalness:.1},{...SIZED,vary:SIZED.vary+'varying vec3 vHalf;',vertex:SIZED.vertex+'\n#ifdef USE_INSTANCING\nvHalf=vec3(length(instanceMatrix[0].xyz)*.5,length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)*.5);\n#endif',
    color:TOWER,rough:'roughnessFactor=mix(.75,.12,glass);',glow:'totalEmissiveRadiance=em;'})
  const signs={value:signAtlas()}
  const neon=surface('neon',{roughness:.4},{...SIZED,uniforms:{uSigns:signs},pars:'uniform sampler2D uSigns;',
    color:/* glsl */`vec2 q=vec2(abs(vFace.z)>.5?vAt.x*sign(vFace.z)/1.7+.5:.02,vAt.y/6.6+.5);float cell=floor(vSeed.x*16.);
vec3 sign1=texture2D(uSigns,vec2((mod(cell,8.)+q.x)/8.,1.-(floor(cell/8.)+1.-q.y)/2.)).rgb;diffuseColor.rgb=vec3(.02,.02,.05);
float flick=step(.985,rnd(ivec2(int(uTime*14.),int(vSeed.x*999.))))*step(.7,vSeed.y);`,
    glow:'totalEmissiveRadiance=sign1*sign1*3.4*(1.-flick*.8);'})
  const unit=new T.BoxGeometry(1,1,1).translate(0,.5,0)
  return {
    palm:[palm(),leaves,150],shrub:[shrub('#3d5a35','#a9a35a'),leaves,220],bush:[shrub('#1f4a38','#7fae58'),leaves,160],tuft:[shrub('#7d5a34','#d6b06a'),leaves,220],
    pine:[pine(),painted,620],saguaro:[saguaro(),painted,120],stone:[stone(1),rock,200],butte:[butte(),rock,40],arch:[arch(),rock,4],
    crystal:[crystal(),ice,120],rib:[rib(),ice,26],tower:[unit,tower,240],sign:[box(1.7,6.6,.35),neon,70,{shadow:false}],
    lamp:[lampPost(2.4,'#ffcf96'),painted,30],lantern:[lampPost(2.4,'#ffb45e'),painted,30],gantry:[gantry(),painted,5],skybridge:[skybridge(),painted,4],
    pylon:[pylon(),painted,5],hanger:[box(.07,1,.07),surface('cable',{color:'#8d86bd',roughness:.5},PAINTED),90,{shadow:false}],
    turbine:[turbine(),painted,14],rotor:[rotor(),painted,14,{turn:true}],pole:[pole(),painted,16],cabin:[cabin(),painted,16],
    hut:[hut(),painted,20],parasol:[parasol(),painted,50],yacht:[yacht(),painted,20,{shadow:false}],mast:[mast(),painted,60,{shadow:false}]
  }
}

// ------------------------------------------------------------------ where things stand
/** Lists every prop of a course: kind, distance, metres from the centre, size, turn and three seeds. */
export function plan(level){
  const items=[]
  let n=0
  const r=(a=0,b=1)=>a+(b-a)*rnd(++n,level*97+13)
  function add(kind,d,x,{size=1,turn=0,y=0,seed=[r(),r(),r()],float=false}={}){
    if(typeof size==='number')size=[size,size,size]
    items.push({kind,d,x,y:(float?0:ground(level,d,x))+y,size,turn,seed,phase:r(0,tau)})
  }
  const both=(from,to,step,place)=>{for(let d=from;d<to;d+=step)for(const s of [-1,1])place(d,s)}
  const last=length+430
  if(level===0){
    // Palm Bay: beach on the left, hotels and gardens on the right
    both(-20,1690,15,(d,s)=>{if(nearSign(d)<.1)add('palm',d+r(-3,3),s*r(10.4,11.4),{size:r(.92,1.22),turn:r(0,tau)})})
    for(let d=-20;d<1700;d+=19){
      add('palm',d+r(-5,5),-r(17,25),{size:r(.8,1.25),turn:r(0,tau),y:-.1})
      if(r()>.35)add('parasol',d+r(-6,6),-r(17,24),{turn:r(-.5,.5)})
      add('palm',d+r(-5,5),r(17,38),{size:r(.8,1.2),turn:r(0,tau)})
      for(let i=0;i<3;i++)add('bush',d+r(0,19),r(15.5,20),{size:r(1.1,2)})
    }
    for(let d=60;d<1660;d+=132)add('hut',d,-r(16.4,17.6),{turn:r(.7,1.1),y:.05})
    for(let d=10;d<1660;d+=46){const h=r(9,24);add('tower',d,r(29,33),{size:[r(12,16),h,r(17,24)],seed:[r(),2.2+r(0,.5),r()]});if(r()>.5)add('tower',d+r(-9,9),r(52,70),{size:[16,h+r(8,30),18]})}
    for(let d=40;d<1700;d+=150)add('sign',d,r(20.5,22),{y:r(7,9),turn:-.2,seed:[r(),.2,0]})
    for(let d=0;d<1700;d+=170)add('yacht',d,-r(62,150),{float:true,y:sea(0,d),size:r(1.2,2.2),turn:r(-1,1)})
    // Neon Heights
    both(1740,3520,24,(d,s)=>{
      const sign=nearSign(d)>.1,w=r(13,18),h=r(16,46),x=s*(r(20,22)+w/2-6+(sign?7:0))
      add('tower',d,x,{size:[w,h,r(16,21)]})
      if(r()>.45)add('tower',d,x+s*1.5,{size:[w*.66,h+r(8,24),12]})
      if(r()>.55)add('mast',d,x,{y:h,size:r(.7,1.2)})
      if(!sign&&r()>.30)add('sign',d+8,s*r(12.2,13),{y:r(6.6,10.5),turn:-s*.12})
      const far=r(46,92);add('tower',d+r(-9,9),s*far,{size:[r(18,26),r(50,130),r(18,26)]});if(r()>.5)add('mast',d,s*far,{y:0,size:[1,15,1]})
    })
    both(1760,3500,30,(d,s)=>{if(nearSign(d)<.1)add('palm',d,s*r(10.4,11),{size:.8,turn:r(0,tau)})})
    for(let d=1870;d<3520;d+=236)add('gantry',d,0,{float:true})
    for(let d=2010;d<3500;d+=430)add('skybridge',d,0,{float:true,y:r(15,21)})
    // Sunset Bridge
    for(let d=3720;d<last;d+=240)add('pylon',d,0,{float:true})
    both(3732,last,12,(d,s)=>{const y=cable(d);if(y>2)add('hanger',d,s*9.55,{float:true,size:[1,y,1],y:y/2,seed:[1,1,1]})})
    both(3640,last,74,(d,s)=>{if(r()>.4)add('yacht',d+r(-20,20),s*r(46,170),{float:true,y:sea(0,d),size:r(1.2,2.8),turn:r(0,tau)})})
    both(-20,last,40,(d,s)=>add('lamp',d,s*8.9,{turn:s>0?0:Math.PI,float:true}))
  }else if(level===1){
    both(-20,1760,13,(d,s)=>{
      if(nearSign(d)<.1&&r()>.42)add('saguaro',d+r(-4,4),s*r(10.6,16),{size:r(.65,1.25),turn:r(0,tau)})
      if(r()>.35)add('saguaro',d+r(-6,6),s*r(18,60),{size:r(.6,1.5),turn:r(0,tau)})
      for(let i=0;i<3;i++)add(r()>.5?'shrub':'tuft',d+r(0,13),s*r(9.6,30),{size:r(.6,1.5)})
      if(r()>.55)add('stone',d+r(0,13),s*r(11,40),{size:[r(.6,2.6),r(.5,1.7),r(.6,2.6)],turn:r(0,tau)})
    })
    for(let d=-20;d<1700;d+=40)add('pole',d,-17.5)
    for(let d=120;d<1700;d+=145)add('butte',d,(r()>.5?1:-1)*r(74,150),{size:[r(16,34),r(26,58),r(16,30)],turn:r(0,tau),y:-2})
    both(1780,3560,17,(d,s)=>{
      if(r()>.3)add('stone',d+r(-6,6),s*r(10.6,14.5),{size:[r(.7,2.4),r(.6,1.8),r(.7,2.2)],turn:r(0,tau)})
      add('tuft',d+r(0,17),s*r(9.7,13.5),{size:r(.6,1.3)})
      if(r()>.7&&nearSign(d)<.1)add('saguaro',d,s*r(10.8,12.6),{size:r(.6,.95),turn:r(0,tau)})
    })
    for(const d of [1960,2350,2690,3080,3420])add('arch',d,0,{float:true,size:[r(.98,1.12),r(.95,1.15),r(1.1,1.7)]})
    both(3600,last,13,(d,s)=>{
      for(let i=0;i<3;i++)add(r()>.4?'tuft':'shrub',d+r(0,13),s*r(9.7,34),{size:r(.6,1.5)})
      if(r()>.7)add('saguaro',d,s*r(11,22),{size:r(.6,1.1),turn:r(0,tau)})
      if(r()>.6)add('stone',d,s*r(11,38),{size:[r(.6,2.8),r(.5,2),r(.6,2.6)],turn:r(0,tau)})
    })
    both(3660,last,86,(d,s)=>{const x=s*r(26,64),at=d+(s>0?43:0),size=r(.62,1.05);add('turbine',at,x,{size,turn:0});items.push({...items.at(-1),kind:'rotor',y:items.at(-1).y+34.4*size})})
    for(let d=3650;d<last;d+=230)add('butte',d,(r()>.5?1:-1)*r(130,210),{size:[r(20,40),r(50,90),r(20,36)],turn:r(0,tau),y:-10})
  }else{
    const forest=(from,to,step,near,far)=>both(from,to,step,(d,s)=>{
      if(nearSign(d)<.1)add('pine',d+r(-3,3),s*r(near,near+3.5),{size:r(.6,1.05),turn:r(0,tau),y:-.2})
      for(let i=0;i<3;i++){const x=r(near+4,far);add('pine',d+r(-step,step),s*x,{size:r(.75,1.6),turn:r(0,tau),y:-.3})}
    })
    forest(-20,1720,9,11.4,74)
    for(let d=150;d<1700;d+=205)add('cabin',d,(d%410<205?1:-1)*r(18.5,21),{turn:(d%410<205?-1:1)*r(.35,.75),y:-.2})
    both(-20,1720,47,(d,s)=>{if(r()>.5)add('stone',d,s*r(11,18),{size:[r(.8,2),r(.6,1.4),r(.8,2)]})})
    for(let d=1790;d<3560;d+=26)add('rib',d,0,{float:true,size:[1,r(.94,1.1),r(.8,1.5)],seed:[r(),Math.floor(d/300)%3*.4,.34]})
    both(1770,3570,15,(d,s)=>{if(nearSign(d)<.1)add('crystal',d+r(-5,5),s*r(11,15),{size:r(.45,1.35),turn:r(0,tau),seed:[r(),r(),r(.6,1.3)]});add('pine',d,s*r(34,70),{size:r(.8,1.5),y:-.4})})
    both(3600,last,34,(d,s)=>{if(nearSign(d)<.1&&r()>.35)add('crystal',d+r(-9,9),s*r(12,34),{size:r(.5,1.9),turn:r(0,tau),seed:[r(),r(),r(.5,1.1)]});if(r()>.5)add('stone',d+r(-9,9),s*r(14,60),{size:[r(1,4),r(.4,1),r(1,4)]})})
    both(3620,last,8,(d,s)=>add('pine',d+r(-4,4),s*r(205,300),{size:r(1.6,2.6),y:-1}))
    both(3600,last,58,(d,s)=>{if(nearSign(d)<.1)for(let i=0;i<4;i++)add('pine',d+r(-7,7),s*r(11.5,17),{size:r(.5,.95),turn:r(0,tau),y:-.3})})
    both(-20,last,40,(d,s)=>add('lantern',d,s*9.5,{turn:s>0?0:Math.PI,float:true}))
  }
  return items.sort((a,b)=>a.d-b.d)
}
/** Height of the bridge's main cable. It hangs between towers 240 metres apart. */
export function cable(d){
  const t=Math.abs(((d-3720)%240+240)%240-120)/120
  return smooth(3600,3720,d)*(3.4+38*t*t)
}

const REACH=425
export class Props{
  constructor(parent){
    this.kinds={}
    for(const [name,[geometry,material,max,{shadow=true,turn=false}={}]] of Object.entries(kinds())){
      const mesh=new T.InstancedMesh(geometry,material,max)
      mesh.frustumCulled=false
      mesh.castShadow=shadow
      mesh.receiveShadow=true
      mesh.layers.enable(1)
      mesh.instanceMatrix.setUsage(35048)
      if(!geometry.attributes.color)mesh.setColorAt(0,tint.set(1,1,1))
      parent.add(mesh)
      this.kinds[name]={mesh,max,turn}
    }
    this.plans=[]
  }
  use(level){
    this.level=level
    if(this.plans[level])return
    const place=new T.Object3D()
    this.plans[level]=plan(level).map(item=>{
      place.rotation.set(0,item.turn,0)
      place.scale.set(...item.size)
      place.updateMatrix()
      return {...item,matrix:place.matrix.clone(),calm:settle(Math.abs(item.x))}
    })
  }
  update(at,d,time,layer){
    const items=this.plans[this.level]
    for(const {mesh} of Object.values(this.kinds))mesh.count=0
    let lo=0,hi=items.length
    while(lo<hi){const mid=lo+hi>>1;if(items[mid].d<d-26)lo=mid+1;else hi=mid}
    if(layer>0)for(let i=lo;i<items.length&&items[i].d<d+REACH;i++){
      const item=items[i],{mesh,max,turn}=this.kinds[item.kind]
      if(mesh.count>=max)continue
      const p=at(item.d),out=mesh.instanceMatrix.array,k=mesh.count*16
      item.matrix.toArray(out,k)
      if(turn){
        const a=time*1.5+item.phase,c=Math.cos(a)*item.size[0],s=Math.sin(a)*item.size[0]
        out[k]=c;out[k+1]=s;out[k+4]=-s;out[k+5]=c
      }
      out[k+12]=p.x+item.x
      out[k+13]=p.y*item.calm+item.y
      out[k+14]=p.z+(turn?1.9*item.size[0]:0)
      if(mesh.instanceColor)mesh.instanceColor.array.set(item.seed,mesh.count*3)
      mesh.count++
    }
    for(const {mesh} of Object.values(this.kinds)){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor])if(attribute){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }
}
