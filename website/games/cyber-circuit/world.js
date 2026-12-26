// Puts the race on screen: loads the cars, sets the light of each course, moves the camera and
// connects what happens in the race to the effects. The rules of the race live in race.js.
import * as T from './garage/three.min.js'
import {aeroRig,aeroTracks} from './garage/aero.js'
import {Post} from '../aerial-combat/post.js'
import {shader} from '../aerial-combat/gl.js'
import {traffic} from './traffic.js'
import {drivers,courses,length} from './race.js'
import {LAYERS,LOOKS} from './looks.js'
import {AIR,U,patch,prepare,surface} from './materials.js'
import {Sky} from './sky.js'
import {Land} from './land.js'
import {Props} from './props.js'
import {billboards,boosters,gates} from './signs.js'
import {CELL,Fx} from './fx.js'

const TOP=LAYERS.length-1
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*t*(t*(t*6-15)+10)
const random=(a,b)=>a+Math.random()*(b-a)
const rgb=(hex,power=1)=>{const c=new T.Color(hex);return [c.r*power,c.g*power,c.b*power]}

// Lamps in the three car models, and how much brighter than white they burn
const LIT={LED:3.4,Light_core:4,Stop:5,'Rain light':5,Display:2.4,Telemetry:3}
const both=o=>{o.layers.enable(1);o.castShadow=o.receiveShadow=!!o.isMesh}

// Axles of each car, front to back: distance along the car, radius, and the inner and outer side of the tyre
const AXLES={
  'FX-01':[[-1.33,.341,.749,1.039,true],[1.657,.358,.723,1.039]],
  'AX-02':[[-1.4,.345,.674,1.024,true],[1.805,.345,.622,1.024]],
  'NV-09':[[-1.562,.288,.694,.995,true],[-.946,.288,.694,.995,true],[1.823,.367,.627,1.066]]
}
/** Cuts the wheels out of a mesh. Front wheels come out one by one so they can steer. */
function carve(g,axles){
  const p=g.attributes.position,owner=[]
  for(let i=0;i<p.count;i+=3){
    let home=-1
    axles.forEach(([x,r,inner,outer,steers],a)=>{
      for(const side of [-1,1])if([0,1,2].every(k=>Math.hypot(p.getX(i+k)-x,p.getY(i+k)-r)<r+.012&&p.getZ(i+k)*side>inner-.012&&p.getZ(i+k)*side<outer+.05))home=a*2+(steers&&side>0?1:0)
    })
    owner.push(home)
  }
  const parts=new Map()
  for(const id of new Set(owner)){
    const picked=owner.flatMap((o,i)=>o===id?[i*3,i*3+1,i*3+2]:[]),cut=new T.BufferGeometry()
    for(const [name,a] of Object.entries(g.attributes)){
      const out=new Float32Array(picked.length*a.itemSize)
      picked.forEach((i,k)=>{for(let c=0;c<a.itemSize;c++)out[k*a.itemSize+c]=a.getComponent(i,c)})
      cut.setAttribute(name,new T.BufferAttribute(out,a.itemSize))
    }
    parts.set(id,cut)
  }
  return parts
}
// A wheel is one mesh: colour, roughness, metal and glow of its parts are kept in its points
const wheelFinish=()=>surface('wheel',{vertexColors:true},{vary:'attribute vec3 finish;varying vec3 vFinish;',vertex:'vFinish=finish;',
  rough:'roughnessFactor=vFinish.x;',glow:'metalnessFactor=vFinish.y;totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;'})
function bake(g,m){
  const n=g.attributes.position.count,lit=m.emissive.r+m.emissive.g+m.emissive.b>.2,c=lit?m.emissive:m.color,color=new Float32Array(n*3),finish=new Float32Array(n*3)
  for(let i=0;i<n;i++){color.set([c.r,c.g,c.b],i*3);finish.set([m.roughness,m.metalness,lit?2.4:0],i*3)}
  g.deleteAttribute('uv')
  g.setAttribute('color',new T.BufferAttribute(color,3))
  g.setAttribute('finish',new T.BufferAttribute(finish,3))
  return g
}

async function prototype(driver,garage){
  const file=driver.code.toLowerCase().replace('-','')
  const {scene,animations}=await new T.GLTFLoader().loadAsync(garage+file+'.glb')
  // Batch the small suspension and wheel parts into a draw per finish.
  scene.updateMatrixWorld()
  const group=new T.Group()
  const batches=new Map(),wheels=new Map(),axles=AXLES[driver.code]
  // Preserve animated sections while batching static bodywork by material.
  const moving=new Set(aeroTracks(animations).map(track=>track.name.split('.')[0]))
  scene.traverse(o=>{
    if(!o.isMesh)return
    const section=moving.has(o.parent.name)?o.parent.name:'Chassis'
    if(!batches.has(section))batches.set(section,new Map())
    const finishes=batches.get(section)
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    // Redstone's embedded livery needs its original texture coordinates.
    if(!o.material.map)g.deleteAttribute('uv')
    g.applyMatrix4(o.matrixWorld)
    if(!finishes.has(o.material))finishes.set(o.material,[])
    for(const [id,part] of carve(g,axles)){
      if(id<0)finishes.get(o.material).push(part)
      else{
        if(!wheels.has(id))wheels.set(id,{plain:[],printed:new Map()})
        const wheel=wheels.get(id)
        if(!o.material.map)wheel.plain.push(bake(part,o.material))
        else wheel.printed.set(o.material,[...wheel.printed.get(o.material)||[],part])
      }
    }
  })
  for(const [name,finishes] of batches){
    const part=new T.Group()
    part.name=name
    for(const [material,geoms] of finishes){
      if(!geoms.length)continue
      if(material.map)material.map.anisotropy=8
      if(LIT[material.name])material.emissiveIntensity=LIT[material.name]
      part.add(new T.Mesh(T.mergeGeometries(geoms),patch(material,'car')))
    }
    group.add(part)
  }
  const rubber=wheelFinish()
  group.userData.wheels=[...wheels].map(([id,{plain,printed}])=>{
    const [x,r,inner,outer,steers]=axles[id>>1],z=steers?(id%2?1:-1)*(inner+outer)/2:0,hub=new T.Group()
    hub.position.set(x,r,z)
    hub.rotation.order='YZX'
    for(const [material,geoms] of [[rubber,plain],...printed])if(geoms.length)hub.add(new T.Mesh(T.mergeGeometries(geoms).translate(-x,-r,-z),material===rubber?rubber:patch(material,'car')))
    group.add(hub)
    return {hub,steers}
  })
  group.traverse(both)
  group.userData.deploy=aeroRig(group,animations)
  group.add(underglow(driver.color,6.2,3),contact(6,2.7))
  return group
}
const FLAT='varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
/** The dark patch where a car meets the road. The sun's shadow alone leaves it floating. */
function contact(l,w){
  const m=new T.Mesh(new T.PlaneGeometry(l,w),shader('contact',{transparent:true,premultipliedAlpha:true,depthWrite:false,uniforms:U,
    vertex:FLAT,fragment:AIR+'varying vec2 vUv;varying vec3 vWorld;void main(){vec2 q=abs(vUv);float a=smoothstep(1.,.45,q.x)*smoothstep(1.,.40,q.y)*.82*step(3.,uLayer);gl_FragColor=vec4(0.,0.,0.,a*(1.-mist(length(vWorld-cameraPosition))));}'}))
  m.rotation.x=-Math.PI/2
  m.position.y=.012
  m.renderOrder=1
  return m
}
function underglow(color,l,w){
  const m=new T.Mesh(new T.PlaneGeometry(l,w),shader('underglow'+color,{transparent:true,premultipliedAlpha:true,depthWrite:false,uniforms:{...U,uColor:{value:new T.Color(color)}},
    vertex:FLAT,fragment:AIR+'varying vec2 vUv;varying vec3 vWorld;uniform vec3 uColor;void main(){float r=length(vUv*vec2(1.,1.05)),a=smoothstep(1.,.35,r)*(uLevel>.5&&uLevel<1.5?.10:.34)*step(6.,uLayer);gl_FragColor=vec4(uColor*a*(1.-mist(length(vWorld-cameraPosition))),0.);}'}))
  m.rotation.x=-Math.PI/2
  m.position.y=.02
  m.renderOrder=2
  return m
}

// Where each car's jets sit. Coordinates are relative to the chassis, with positive X pointing aft.
const JETS={
  // lamps: how far the tail lights stand from the middle, and how high
  'FX-01':{lamps:[[-.80,.46],[.80,.46]],part:'Rear_turbine',x:2.37,y:.421,offsets:[0],radius:.136,color:rgb(0x29deff,4.5)},
  'AX-02':{lamps:[[0,.30]],x:2.33,y:.513,offsets:[0],radius:.10,color:rgb(0x3fd2ff,4.5)},
  'NV-09':{lamps:[[0,.32]],part:'Jet_nozzles',x:2.107,y:.719,offsets:[-.351,.351],radius:.111,color:rgb(0x4dff46,4.5)}
}

/** canvas: where to draw. base: folder of the character art. garage: folder of the car models. */
export async function createWorld(canvas,base,{garage='./garage/',touch=false,size=()=>[innerWidth,innerHeight]}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.2,1500),under=new T.PerspectiveCamera(45,1,.2,1500)
  under.layers.set(1)
  prepare()
  const Target=new T.PMREMGenerator(renderer).fromScene(new T.Scene()).constructor
  const post=new Post(renderer,Target,touch?2:4)
  const mirror=new Target(4,4,{type:1016,generateMipmaps:true,minFilter:1008})
  U.uMirror.value=mirror.texture
  const sky=new Sky(renderer,scene,Target,touch)
  sky.dome.layers.enable(1)

  // ----------------------------------------------------------- light
  const key=new T.DirectionalLight(0xffffff,3),fill=new T.DirectionalLight(0xffffff,1),hemi=new T.HemisphereLight(0xffffff,0xffffff,1)
  for(const light of [key,fill,hemi])light.layers.enable(1)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=2
  renderer.shadowMap.autoUpdate=false
  key.castShadow=true
  key.shadow.mapSize.set(touch?1024:2560,touch?1024:2560)
  Object.assign(key.shadow.camera,{left:-62,right:62,top:70,bottom:-70,near:1,far:330})
  key.shadow.bias=-.0004
  key.shadow.normalBias=.06
  fill.position.set(-5,7,9)
  scene.add(key,key.target,fill,hemi)

  // ----------------------------------------------------------- things
  const cars=await Promise.all(drivers.map(d=>prototype(d,garage)))
  const course=new T.Group()
  scene.add(course,...cars)
  const land=new Land(course),props=new Props(course),fx=new Fx(scene)
  const signs=[billboards(course,base),gates(course),boosters(course)]
  const models=Array.from({length:6},(_,i)=>{const m=traffic(i);m.traverse(both);m.add(contact(2.7,5.6));m.children.at(-1).rotation.z=0;return m})
  const trafficCars=[]
  function makeTraffic(i){
    const car=models[i%models.length].clone()
    car.visible=false
    course.add(car)
    return car
  }
  const mounts=cars.map((car,i)=>{
    const {part,x,y,offsets}=JETS[drivers[i].code],holder=(part&&car.getObjectByName(part))||car
    return offsets.map(z=>{const o=new T.Object3D();o.position.set(x,y,z);holder.add(o);return o})
  })
  // The first layer of the tutorial: the race as plain boxes
  const blocks=Array.from({length:12},(_,i)=>{
    const m=new T.Mesh(new T.BoxGeometry(1.9,1.1,4.6),new T.MeshStandardMaterial({color:i<3?drivers[i].color:0xffa040,roughness:.8}))
    m.visible=false
    scene.add(m)
    return m
  })

  // ----------------------------------------------------------- state
  let current=0,level=-1,showroom=true,scale=1,slow=0,view=null,size1=[0,0]
  let boost=0,speed=0,lean=0,squat=0,lastV=0,shake=0,intro=1,clock=0,dust=0,brake=0
  const eye={x:0,y:3,z:7.5},aim={x:0,y:1,z:-9},look={x:0,y:0,z:-1},spot=new T.Vector3(),calm=matchMedia('(prefers-reduced-motion:reduce)').matches
  const layer=()=>U.uLayer.value

  function weather(){
    const L=LOOKS[level],n=layer(),lit=n>2
    key.color.set(lit?L.light:0xffffff)
    key.intensity=lit?L.power:2
    key.shadow.intensity=lit?1:0
    fill.color.set(lit?L.fill:0xffffff)
    fill.intensity=lit?L.fillPower:.6
    hemi.color.set(lit?L.above:0xffffff)
    hemi.groundColor.set(lit?L.below:0x9a9aa2)
    hemi.intensity=lit?L.lift:1.5
    U.uSunColor.value.set(L.light).multiplyScalar(L.power*.55)
    U.uFogColor.value.set(L.fog)
    U.uHaze.value.set(L.haze)
    Object.assign(U.uFog.value,{x:L.near,y:L.reach})
    U.uLevel.value=level
    U.uWet.value=L.wet
    U.uHead.value=L.headlights
    U.uLamp.value.set(L.lamp).multiplyScalar(L.lampPower)
    scene.environment=sky.use(level)
    scene.environmentIntensity=n<5?.32*L.shine:L.shine
    post.u&&(post.u.uPlain.value=0)
  }
  function resize(){
    const [w,h]=size()
    if(!w||!h)return
    size1=[w,h]
    const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt((touch?1500000:3700000)/(w*h)))*scale
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    const W=Math.max(2,Math.round(w*ratio)),H=Math.max(2,Math.round(h*ratio))
    post.resize(W,H)
    const small=touch?3:2
    mirror.setSize(Math.max(2,Math.round(W/small)),Math.max(2,Math.round(H/small)))
    U.uMirrorOn.value=scale>.6?1:0
    camera.aspect=w/h
    camera.clearViewOffset()
    if(showroom){
      const narrow=h>w,compact=!narrow&&h<=550
      camera.setViewOffset(w,h,-w*(narrow?0:.17),h*(narrow?.06:compact?.10:.055),w,h)
      camera.fov=31
    }
    camera.updateProjectionMatrix()
  }
  /** sweep: begin with the camera swinging round the car on the grid. */
  function select(index,menu,next,sweep=!calm){
    if(level!==next){
      level=next
      land.use(level)
      props.use(level)
      weather()
      fx.clear()
    }
    current=index
    showroom=menu
    intro=menu||!sweep?1:0
    boost=lean=squat=lastV=shake=0
    if(!menu)fx.clear()
    cars.forEach((car,i)=>{
      car.userData.deploy?.(0)
      car.visible=menu?i===index:true
    })
    resize()
  }

  /** Everything that depends only on the place along the course. */
  function scenery(d,time,camYaw){
    const {x:roadX,y:roadY}=courses[level],x0=roadX(d),y0=roadY(d),sx=(roadX(d+1)-roadX(d-1))/2,sy=(roadY(d+1)-roadY(d-1))/2
    const at=m=>({x:roadX(m)-x0-(m-d)*sx,y:roadY(m)-y0-(m-d)*sy,z:d-m})
    U.uDist.value=d
    U.uTime.value=clock%1000
    // The sky swings as the road turns, a little less than it really would, so the sun stays in view
    U.uYaw.value=Math.atan(sx)*.42+camYaw
    const L=LOOKS[level],n=layer(),lit=n>2,[az,el]=lit?L.cast:[-.6,.9],a=az-U.uYaw.value+camYaw
    key.position.set(Math.sin(a)*Math.cos(el),Math.sin(el),-Math.cos(a)*Math.cos(el)).multiplyScalar(170)
    key.target.position.set(0,0,showroom?-22:-46)
    key.position.x+=key.target.position.x
    key.position.z+=key.target.position.z
    const s=L.sun[0]-U.uYaw.value+camYaw
    U.uSunDir.value.set(Math.sin(s)*Math.cos(L.sun[1]),Math.sin(L.sun[1]),-Math.cos(s)*Math.cos(L.sun[1]))
    land.update(at,d,n)
    props.update(at,d,time,n)
    for(const update of signs)update(at,d)
    course.children.forEach(o=>{if(o.isGroup&&n<1)o.visible=false})
    return at
  }

  // ----------------------------------------------------------- particles
  const flakes=Array.from({length:touch?150:300},()=>[Math.random(),Math.random(),Math.random(),Math.random()])
  function weatherParticles(d,v,time){
    const L=LOOKS[level],c=rgb(L.particles)
    if(level===2){
      for(const [a,b,e,s] of flakes){
        const z=((e*60+d+time*1.2)%60+60)%60-52+eye.z,y=((b*13-time*(1.1+s))%13+13)%13,x=(a-.5)*46+Math.sin(time*(.5+s)+e*9)*.8+eye.x
        if(v>12)fx.sprite(x,y,z,.045+.035*s,CELL.STREAK,c,.62,.35,0,[0,0,1],.12+v*.012*(.6+s))
        else fx.sprite(x,y,z,.07+.06*s,CELL.DOT,c,.8,.25)
      }
    }else if(level===1){
      for(let i=0;i<46;i++){const [a,b,e,s]=flakes[i],z=((e*60+d)%60+60)%60-54+eye.z;fx.sprite((a-.5)*34+eye.x,.2+b*4,z,.05+.05*s,CELL.DOT,c,.35,.2)}
    }else for(let i=0;i<40;i++){
      const [a,b,e,s]=flakes[i],z=((e*70+d)%70+70)%70-64+eye.z,k=.5+.5*Math.sin(time*(1+s*2)+a*40)
      fx.sprite((a-.5)*44+eye.x,.6+b*8,z,.10,CELL.GLOW,i%3?[2.4,.5,1.2]:[.4,1.7,2.4],k*.8)
    }
    if(boost>.05&&layer()>7)for(let i=0;i<26;i++){
      // Streaks of air. They leave the middle of the screen clear
      const [a,b,e,s]=flakes[i+20],angle=a*6.283,r=5.5+b*7,z=((e*80+d*1.7)%80+80)%80-70+eye.z
      fx.sprite(eye.x+Math.cos(angle)*r,eye.y+.2+Math.abs(Math.sin(angle))*r*.7,z,.035+.03*s,CELL.STREAK,[1.1,1.7,2.1],boost*.55,1,0,[0,0,1],7+s*8)
    }
  }
  function skyTraffic(d,time){
    // Flying cars between the towers of Neon Heights
    if(level||d<1500||d>3560)return
    for(let i=0;i<34;i++){
      const [a,b,e]=flakes[i+60],way=i%2?1:-1,span=360,along=((e*span+way*time*(22+a*20)-d*.0)%span+span)%span-300,y=17+Math.floor(b*4)*7,x=way*(5+Math.floor(a*3)*4)
      fx.sprite(x,y,along,.9,CELL.GLOW,way>0?[4,.5,.5]:[3,3.4,4],.9)
      fx.sprite(x,y,along+way*-1.4,.16,CELL.STREAK,way>0?[4,.4,.5]:[2.4,3,4],.8,1,0,[0,0,1],5)
    }
  }
  /** Light from the lamps of a car that is somewhere ahead. */
  function tailLights(x,y,z,lamps,power=1){
    for(const [side,high] of lamps)fx.sprite(x+side,y+high,z+2.4,.62*power,CELL.GLOW,[3.4,.12,.20],.40)
  }
  /** Turns the wheels. Real speed would make the spokes flicker, so they stop getting faster. */
  function roll(car,v,steer,dt){
    for(const {hub,steers} of car.userData.wheels){
      hub.rotation.z+=dt*27*(1-Math.exp(-v/14))
      if(steers)hub.rotation.y=steer
    }
  }
  const nozzle=(i,car)=>mounts[i].map(o=>{car.updateMatrixWorld();return spot.setFromMatrixPosition(o.matrixWorld).clone()})

  // ----------------------------------------------------------- one frame
  function show(dt,{rush=0,flash=0}={}){
    const n=layer()
    look.x=aim.x-eye.x;look.y=aim.y-eye.y;look.z=aim.z-eye.z
    const l=Math.hypot(look.x,look.y,look.z)
    look.x/=l;look.y/=l;look.z/=l
    camera.position.set(eye.x,eye.y,eye.z)
    camera.up.set(n>7?-lean*.0045:0,1,0)
    camera.lookAt(aim.x,aim.y,aim.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if(n<7)fx.count=fx.live.length=0
    fx.draw(eye,look)
    if(U.uMirrorOn.value&&n>4&&LOOKS[level].wet>0){
      // The same scene seen from below the road is what the wet road shows
      under.fov=camera.fov
      under.aspect=camera.aspect
      under.view=camera.view
      under.position.set(eye.x,-eye.y,eye.z)
      under.up.set(0,-1,0)
      under.lookAt(aim.x,-aim.y,aim.z)
      under.updateProjectionMatrix()
      under.updateMatrixWorld()
      U.uMirrorMat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse)
      renderer.setRenderTarget(mirror)
      renderer.render(scene,under)
    }
    renderer.shadowMap.needsUpdate=n>2
    post.render(scene,camera,dt,{rush:n>7?rush:0,flash:n>7?flash:0,plain:n<6})
  }

  function boxes(list){
    blocks.forEach((m,i)=>{
      const b=layer()<1?list[i]:null
      m.visible=!!b
      if(!b)return
      m.position.set(b.x,b.y+.6,b.z)
      m.material.color.set(b.color)
      m.scale.set(...b.size||[1,1,1])
    })
  }

  /** The race, dt seconds after the last frame. victory: seconds since the finish, for the lap of honour. */
  function render(r,dt=0,{victory=0}={}){
    if(showroom)return
    clock+=dt
    const {d,x,v}=r,n=layer(),wind=v,running=dt>0
    const chase=k=>1-Math.exp(-dt*k)
    boost+=((r.boosting?1:0)-boost)*chase(r.boosting?7:3.4)
    speed+=(v-speed)*chase(5)
    lean+=(r.side-lean)*chase(7)
    if(running)squat+=(clamp((v-lastV)/dt/60,-1,1)-squat)*chase(6)
    brake+=((v<lastV-.02?1:0)-brake)*chase(9)
    lastV=v
    shake*=Math.exp(-dt*5)
    intro=Math.min(1,intro+dt/2.7)
    const at=scenery(d,clock,0)

    const car=cars[current],bump=n>7?(Math.sin(d*1.7)+Math.sin(d*2.9+1))*.0045*Math.min(1,v/50):0
    car.position.set(x,.043+bump,0)
    car.rotation.set(lean*.0052+bump*.6,-Math.PI/2-lean*.022,-squat*.020+bump*.5,'YXZ')
    car.userData.deploy?.(r.deployment)
    roll(car,v,-lean*.026,dt)
    const list=[{x,y:0,z:0,color:drivers[current].color}]
    let slot=0
    trafficCars.forEach(o=>o.visible=false)
    for(const o of r.vehicles){
      const near=o.d>d-9&&o.d<d+345,index=o.id<0?slot++:o.id
      if(o.id>=0)cars[o.id].visible=near&&n>0
      if(!near)continue
      const obj=o.id<0?(trafficCars[index]??=makeTraffic(index)):cars[index]
      obj.visible=n>0
      const p=at(o.d),q=at(o.d+1)
      obj.position.set(p.x+o.x,p.y+.04,p.z)
      obj.rotation.set(Math.atan(q.y-p.y),-Math.atan(q.x-p.x)-(o.lane?Math.sign(o.lane-o.x)*.07:0),0,'XYZ')
      if(o.id>=0){obj.rotateY(-Math.PI/2);roll(obj,o.speed,o.lane?-Math.sign(o.lane-o.x)*.12:0,dt)}
      list.push({x:p.x+o.x,y:p.y,z:p.z,color:o.id<0?'#c9c4d8':drivers[o.id].color})
      if(p.z<2)tailLights(p.x+o.x,p.y,p.z,o.id<0?[[-.55,.63],[.55,.63]]:JETS[drivers[o.id].code].lamps)
    }
    car.visible=n>0
    if(n<1){
      for(const [i,mark] of [31,1800,3600,length].entries())if(mark>d-6&&mark<d+400){const p=at(mark);list.push({x:p.x,y:p.y+6,z:p.z,color:i===3?'#ffd23c':'#efff4d',size:[9.4,1.6,.2]})}
    }
    boxes(list)

    // Flames, tyre smoke, dust and spray
    const jets=nozzle(current,car),{color,radius}=JETS[drivers[current].code]
    if(boost>.02)for(const p of jets)fx.flame(p.x,p.y,p.z,radius,color,clock,boost)
    else for(const p of jets)fx.sprite(p.x,p.y,p.z+.12,radius*3,CELL.GLOW,[2,.7,.25],.12*Math.min(1,v/40))
    Object.assign(U.uFlame.value,{x:jets.reduce((a,p)=>a+p.x,0)/jets.length,y:.4,z:jets[0].z+1.3,w:n>6?boost*(1+.2*Math.sin(clock*60)):0})
    U.uFlameColor.value.setRGB(...color).multiplyScalar(.75)
    Object.assign(U.uCar.value,{x,y:0,z:0})
    tailLights(x,.04,0,JETS[drivers[current].code].lamps,1+.7*brake)
    if(running&&v>15&&n>6){
      dust+=dt*v*(level===1?.9:.75)
      const edge=clamp((Math.abs(x)-4.4)/1.8,0,1)
      while(dust>1){
        dust--
        const s=Math.random()<.5?-1:1
        if(level===1&&Math.random()<.35+edge)fx.puff(x+s*.85,.16,2,random(.18,.34),rgb(0xd9a066),.13+.24*edge,.8,{vz:v*.45,vy:1.1,vx:s*.8,grow:5})
        else if(level===2)fx.puff(x+s*.85,.14,2,random(.14,.30),rgb(0xe8f4ff),.16+.26*edge,.7,{vz:v*.45,vy:1.6,vx:s*.9,grow:4.5})
        else if(level===0)fx.puff(x+s*.85,.12,2.1,random(.14,.28),rgb(0xc79ac8),.10,.5,{vz:v*.5,vy:1.5,vx:s*.7,grow:4})
      }
      const slide=Math.abs(lean)-7.6
      if(slide>0&&Math.random()<slide*.5)fx.puff(x+random(-.8,.8),.15,1.9,.35,rgb(0xb9b4c4),.26,.8,{vz:v*.4,vy:.9,grow:5})
      if(Math.abs(x)>6.38)fx.sparks(Math.sign(x)*7.3,.45,random(-1.5,1.5),3,7,v,-Math.sign(x)*.5)
    }
    weatherParticles(d,v,clock)
    skyTraffic(d,clock)
    if(victory>0&&r.place===1)shower(x,victory)
    fx.update(dt,wind)

    // Camera. It trails a little, drops back under boost and shakes on impact
    const [w,h]=size1,portrait=Math.max(0,1-w/h),kick=n>7?boost:0,jolt=calm||n<8?0:shake*.16+boost*.010+Math.max(0,speed-70)*.00012
    const wob=f=>Math.sin(clock*f)*jolt+Math.sin(clock*f*1.7+2)*jolt*.6
    camera.fov=54+portrait*24+(n>7?Math.min(6,speed*.062):3)+kick*9
    Object.assign(eye,{x:x*.83+wob(41),y:3.05+portrait-kick*.42+wob(53),z:7.48+portrait*3-kick*.55})
    Object.assign(aim,{x:x*.84+lean*(n>7?.030:0),y:.98,z:-9})
    if(intro<1){
      // Swing round the car on the grid before the start
      const t=ease(intro),a=lerp(-2.35,0,t),r0=lerp(5.6,eye.z,t)
      Object.assign(eye,{x:lerp(x,x*.83,t)+Math.sin(a)*r0,y:lerp(.75,eye.y,t),z:Math.cos(a)*r0})
      Object.assign(aim,{x:lerp(x,aim.x,t),y:lerp(.55,aim.y,t),z:lerp(0,aim.z,t**2)})
      camera.fov=lerp(40,camera.fov,t)
    }
    if(victory>0){
      const t=ease(Math.min(1,.12+victory/3.4))-ease(.12)*Math.max(0,1-victory),a=2.5*t+Math.max(0,victory-3)*.10,r0=lerp(eye.z,7.2+portrait*6,t)
      Object.assign(eye,{x:x+Math.sin(a)*r0,y:lerp(eye.y,1.15+portrait,t),z:Math.cos(a)*r0})
      Object.assign(aim,{x:lerp(aim.x,x,t),y:lerp(aim.y,.75+portrait*.5,t),z:lerp(aim.z,0,Math.min(1,t*3)**.6)})
      camera.fov=lerp(camera.fov,46+portrait*20,t)
    }
    show(dt,{rush:victory?0:Math.max(0,(speed-70)/60)*.14+boost*.44,flash:0})
  }

  /** The driver screen: the chosen car parked on the chosen course. */
  function idle(dt=0){
    if(!showroom||level<0)return
    clock+=dt
    const [d,turn]=LOOKS[level].menu,[w,h]=size1,narrow=h>w,compact=!narrow&&h<=550,n=layer()
    const sway=calm?0:Math.sin(clock*.21)*.09
    scenery(d,clock,0)
    trafficCars.forEach(o=>o.visible=false)
    const car=cars[current]
    cars.forEach((o,i)=>o.visible=i===current)
    roll(car,0,.32,0)
    car.position.set(0,.043,0)
    car.rotation.set(0,turn+.70+sway,0,'YXZ')
    boxes([])
    Object.assign(U.uCar.value,{x:0,y:0,z:-400})
    U.uFlame.value.w=0
    const distance=Math.max(compact?8.6:8.1,(narrow?10.6:15.6)*h/w)
    Object.assign(eye,{x:Math.sin(turn)*distance,y:.92,z:Math.cos(turn)*distance})
    Object.assign(aim,{x:0,y:1.05,z:0})
    camera.fov=31
    weatherParticles(d,0,clock)
    skyTraffic(d,clock)
    fx.update(dt,0)
    show(dt)
  }
  /** Something happened in the race. mood: hit or good. */
  function event(text,mood,r){
    if(mood==='hit'){
      shake=1
      const wall=text==='Guardrail',s=Math.sign(r.x)||1
      fx.sparks(wall?s*7.4:r.x,.55,wall?-.6:-2.3,wall?34:44,9,r.v,wall?-s*.6:0)
      if(!wall)for(let i=0;i<5;i++)fx.puff(r.x+random(-.8,.8),.6,-2.2,.4,rgb(0xa8a4b4),.4,.7,{vz:r.v*.5,grow:4})
    }else if(text.startsWith('Boost'))fx.sparks(r.x,.3,.5,30,6,r.v*.6,0,[.6,4,6])
    else if(text.startsWith('Check'))confetti(90,r.x)
  }
  const PARTY=[0xff3d7f,0x35d6ff,0xefff4d,0x9dff4f,0xffffff].map(c=>rgb(c,1.4))
  function confetti(count,x){
    for(let i=0;i<count;i++)fx.emit({x:x+random(-9,9),y:random(4,9),z:random(-34,-6),vx:random(-3,3),vy:random(-1,5),vz:random(4,14),life:random(1.2,2.8),from:random(.10,.2),to:.1,c:PARTY[i%5],glow:.6,cell:CELL.DOT,spin:random(-9,9),drag:.7,fall:4})
  }

  /** Paper coming down around the winner. Each piece tumbles, so it is wide, then thin, then wide again. */
  function shower(x,since){
    for(const [i,[a,b,e,s]] of flakes.entries()){
      const fall=since*(1.7+s*1.4)-b*2.4
      if(i>=220||fall<0)continue
      const y=7.2-fall%7.4,turn=clock*(3+s*5)+a*40,wide=Math.abs(Math.cos(turn))
      fx.sprite(x+(a-.5)*17+Math.sin(clock*1.7+e*30)*.5,y,(e-.5)*17,.04+.17*wide,CELL.DOT,PARTY[i%5],1,.5,0,[Math.sin(turn*.6)*.5,1,Math.cos(turn*.6)*.5],.21)
    }
  }

  window.addEventListener('resize',()=>{resize();if(showroom)idle(0)})
  // Reduce fill rate on software WebGL and lower-powered phones.
  function adapt(delta){
    if(scale<=.5||!api.adaptive)return
    slow=delta>.034?slow+1:Math.max(0,slow-1)
    if(slow>=14){
      slow=0
      scale*=.78
      resize()
    }
  }
  /** Build every shader of the game while the page still says Loading. */
  async function warm(){
    for(let i=LOOKS.length-1;i>=0;i--){select(1,true,i);cars.forEach(c=>c.visible=true);await renderer.compileAsync(scene,camera)}
  }
  const api={select,render,idle,adapt,event,resize,adaptive:true,renderer,
    setLayer(n){U.uLayer.value=clamp(n,0,TOP);if(level>=0)weather()}
  }
  await warm()
  return api
}
