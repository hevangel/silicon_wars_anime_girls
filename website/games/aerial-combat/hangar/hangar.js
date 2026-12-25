import * as T from '../../cyber-circuit/garage/three.min.js'
import {Airframe} from './airframe.js'
import {Gunfire} from './gunfire.js'

const planes = [
  ['Intel','FX-01','Skyflow','V12 liquid-cooled · 2 × 20 mm wing cannon','#1177dc'],
  ['AMD','AX-02','Redstone','Twin-row radial · 6 × wing guns · Gull wing','#ed1735'],
  ['NVIDIA','NV-09','Blackwell','Twin turbo V12 · 6-gun nose battery','#86cb15']
]
const $ = selector => document.querySelector(selector)
const stage = $('#stage'), status = $('[role=status]'), blueprint = $('#blueprint')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const CLEARANCE = .95, GEAR_SECONDS = 3.4, FULL_POWER = 46
const ease = t => t*t*(3-2*t)
const approach = (from,to,rate) => Math.abs(to-from)<.0008 ? to : from+(to-from)*Math.min(1,rate)

$('#swap').onclick = () => {
  const large = $('.viewer').classList.toggle('sheet-main')
  $('#swap span').textContent = large ? 'View 3D model' : 'View blueprint'
}

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(28,1,.1,140)
const models = new Map()
let renderer, controls, fire, plane, current, floorMap, last = 0, running = false

// What the console asks for, and where the aircraft has got to.
const wanted = {gear:0,prop:0,pitch:0,roll:0,yaw:0,flaps:0,firing:false,check:0}
const now = {gear:0,rpm:0,pitch:0,roll:0,yaw:0,flaps:0,lift:0,clock:0}
const keys = new Set()

// ------------------------------------------------------------------ console
function pair(id,change){
  const buttons = [...$(id).querySelectorAll('button')]
  const set = value => {
    buttons.forEach((b,i) => b.setAttribute('aria-pressed',i===value))
    change(value)
    wake()
  }
  buttons.forEach((b,i) => b.onclick = () => set(i))
  return set
}
const setGear = pair('#gear',v => wanted.gear = v)
const setProp = pair('#prop',v => wanted.prop = v)
const sliders = Object.fromEntries([...document.querySelectorAll('.console input')].map(i => [i.name,i]))
function setSurface(name,value){
  wanted[name] = value
  sliders[name].value = Math.round(value*100)
}
function setCheck(on){
  wanted.check = on ? now.clock || .0001 : 0
  $('#check').setAttribute('aria-pressed',on)
  if(!on) for(const name in sliders) setSurface(name,0)
  wake()
}
for(const [name,input] of Object.entries(sliders)){
  input.oninput = () => {
    if(wanted.check){
      wanted.check = 0
      $('#check').setAttribute('aria-pressed',false)
    }
    wanted[name] = input.value/100
    wake()
  }
}
$('.console').onsubmit = event => event.preventDefault()
$('#check').onclick = () => setCheck(!wanted.check)
$('#center').onclick = () => setCheck(false)

const trigger = $('#fire')
function setFiring(on){
  if(on===wanted.firing) return
  wanted.firing = on
  trigger.setAttribute('aria-pressed',on)
  wake()
}
trigger.onpointerdown = event => {
  trigger.setPointerCapture(event.pointerId)
  setFiring(true)
}
trigger.onpointerup = trigger.onpointercancel = trigger.onlostpointercapture = () => setFiring(false)
trigger.oncontextmenu = event => event.preventDefault()
trigger.onblur = () => setFiring(false)

const stick = {w:['pitch',-1],s:['pitch',1],a:['roll',-1],d:['roll',1],q:['yaw',-1],e:['yaw',1]}
addEventListener('keydown',event => {
  if(event.ctrlKey || event.metaKey || event.altKey) return
  const key = event.key.toLowerCase()
  if(key===' '){
    // Leave Space alone on other focused controls.
    if(event.target!==trigger && event.target.closest('button,a,input')) return
    event.preventDefault()
    setFiring(true)
  }else if(stick[key]){
    if(wanted.check) setCheck(false)
    keys.add(key)
    steer(stick[key][0])
  }else if(event.repeat) return
  else if(key==='g') setGear(1-wanted.gear)
  else if(key==='p') setProp(1-wanted.prop)
  else if(key==='f'){
    if(wanted.check) setCheck(false)
    setSurface('flaps',wanted.flaps>.5 ? 0 : 1)
    wake()
  }
})
addEventListener('keyup',event => {
  const key = event.key.toLowerCase()
  if(key===' ') setFiring(false)
  if(keys.delete(key)) steer(stick[key][0])
})
addEventListener('blur',() => {
  setFiring(false)
  for(const key of [...keys]){
    keys.delete(key)
    steer(stick[key][0])
  }
})
function steer(name){
  setSurface(name,[...keys].reduce((sum,k) => sum+(stick[k][0]===name ? stick[k][1] : 0),0))
  wake()
}

// Full-travel test of each axis in turn, like a pilot before take-off.
function controlCheck(t){
  const sweep = (from,span) => t<from || t>from+span ? 0 : Math.sin((t-from)/span*2*Math.PI)
  t %= 10
  setSurface('pitch',sweep(0,2.4))
  setSurface('roll',sweep(2.4,2.4))
  setSurface('yaw',sweep(4.8,2.4))
  setSurface('flaps',t<7.2 ? 0 : Math.min(1,Math.sin((t-7.2)/2.8*Math.PI)*1.5))
}

// -------------------------------------------------------------------- scene
function canvasMap(width,height,draw){
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'),width,height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Drafting-grid floor with a painted parking stand, fading into the page.
function paintFloor(code,color){
  floorMap?.dispose()
  floorMap = canvasMap(2048,2048,(c,w) => {
    const m = w/36, mid = w/2
    c.fillStyle = '#e9edf0'
    c.fillRect(0,0,w,w)
    for(let i=0;i<=36;i++){
      c.strokeStyle = i%6 ? '#c9d2d9' : '#b3bfc8'
      c.lineWidth = i%6 ? 1.5 : 2.5
      c.beginPath()
      c.moveTo(i*m,0);c.lineTo(i*m,w);c.moveTo(0,i*m);c.lineTo(w,i*m)
      c.stroke()
    }
    c.strokeStyle = color
    c.lineWidth = .1*m
    c.beginPath();c.arc(mid,mid,8.7*m,0,7);c.stroke()
    c.setLineDash([.9*m,.5*m])
    c.beginPath();c.moveTo(0,mid);c.lineTo(mid-9.2*m,mid);c.stroke()
    c.fillStyle = color
    c.font = `italic 900 ${1.15*m}px Arial`
    c.textAlign = 'center'
    c.save();c.translate(mid-1.5*m,mid+7.75*m);c.fillText(code,0,0);c.restore()
    const fade = c.createRadialGradient(mid,mid,w*.23,mid,mid,w*.5)
    fade.addColorStop(0,'#000')
    fade.addColorStop(1,'#0000')
    c.globalCompositeOperation = 'destination-in'
    c.fillStyle = fade
    c.fillRect(0,0,w,w)
  })
  floorMap.anisotropy = 8
  return floorMap
}

// The disc a turning propeller leaves: smeared blades and a ring of tip paint.
function blurDisc(blades,tip){
  return canvasMap(512,512,(c,w) => {
    c.translate(w/2,w/2)
    for(let i=0;i<blades*28;i++){
      const a = i/(blades*28)*2*Math.PI, k = .5+.5*Math.cos(a*blades)
      c.beginPath();c.moveTo(0,0);c.arc(0,0,w*.47,a,a+2*Math.PI/(blades*28)+.012);c.closePath()
      c.fillStyle = `rgba(42,46,52,${.10+.17*k**3})`
      c.fill()
    }
    c.lineWidth = w*.042
    c.globalAlpha = .55
    c.strokeStyle = tip
    c.beginPath();c.arc(0,0,w*.473,0,7);c.stroke()
    c.globalCompositeOperation = 'destination-out'
    c.globalAlpha = 1
    const hub = c.createRadialGradient(0,0,w*.06,0,0,w*.17)
    hub.addColorStop(0,'#000');hub.addColorStop(1,'#0000')
    c.fillStyle = hub
    c.fillRect(-w/2,-w/2,w,w)
  })
}

const view = {target:new T.Vector3(),from:new T.Vector3(-.74,.33,.80).normalize()}
function reset(){
  if(!plane) return
  const {span,length,ground} = plane.spec
  view.target.set((length-9.6)*.12+.55,ground.height+now.lift*CLEARANCE-.12,0)
  controls.target.copy(view.target)
  camera.position.copy(view.from).multiplyScalar(Math.hypot(span,length)*1.46).add(controls.target)
  controls.update()
}

function setup(){
  renderer = new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = 2                        // PCFSoftShadowMap
  controls = new T.OrbitControls(camera,renderer.domElement)
  controls.enablePan = false
  controls.maxPolarAngle = Math.PI*.62               // look up into the wheel wells
  controls.minDistance = 4
  controls.maxDistance = 60
  controls.autoRotateSpeed = 2.2
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(),.04).texture
  scene.environmentIntensity = .62
  const sun = new T.DirectionalLight(0xfff8ee,2)
  sun.position.set(-7,14,8)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096,4096)
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40})
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .02
  scene.add(sun,new T.HemisphereLight(0xf1f7ff,0xc6cad0,.55))
  // One-sided, so the camera can look up through it.
  const floor = new T.Mesh(new T.PlaneGeometry(36,36),new T.MeshStandardMaterial({transparent:true,roughness:1,metalness:0,envMapIntensity:.9,depthWrite:false}))
  floor.rotation.x = -Math.PI/2
  floor.receiveShadow = true
  floor.renderOrder = -1
  scene.floor = floor
  scene.add(floor)
  fire = new Gunfire(scene)
  controls.addEventListener('change',wake)
  new ResizeObserver(() => {
    camera.aspect = stage.clientWidth/stage.clientHeight
    camera.zoom = Math.min(1.12,camera.aspect*.68)
    camera.updateProjectionMatrix()
    renderer.setSize(stage.clientWidth,stage.clientHeight,false)
    renderer.render(scene,camera)
  }).observe(stage)
  $('#reset').onclick = () => {
    if(controls.autoRotate) $('#rotate').click()
    reset()
    wake()
  }
  $('#rotate').onclick = event => {
    controls.autoRotate = !controls.autoRotate
    event.currentTarget.setAttribute('aria-pressed',controls.autoRotate)
    wake()
  }
}

// ------------------------------------------------------------------ animation
function wake(){
  if(running || !renderer) return
  running = true
  last = performance.now()
  renderer.setAnimationLoop(tick)
}

function advance(dt){
  now.clock += dt
  let busy = controls.autoRotate
  if(wanted.check) controlCheck(now.clock-wanted.check)
  const step = dt/GEAR_SECONDS, gear = now.gear + Math.max(-step,Math.min(step,wanted.gear-now.gear))
  // Lift clear before the wheels fold, and settle only once they are locked.
  const lift = ease(Math.min(1,gear/.22))
  busy ||= gear!==now.gear || !!wanted.check
  now.gear = gear
  const float = lift && now.rpm>1 && !calm.matches ? Math.sin(now.clock*1.3)*.035*lift : 0
  const height = lift + float/CLEARANCE, rise = (height-now.lift)*CLEARANCE
  now.lift = height
  camera.position.y += rise
  controls.target.y += rise
  const power = wanted.prop*FULL_POWER
  now.rpm = Math.abs(power-now.rpm)<.15 ? power : now.rpm+(power-now.rpm)*Math.min(1,dt*(wanted.prop ? 1.15 : .85))
  busy ||= now.rpm>0
  for(const name in sliders){
    const value = approach(now[name],wanted[name],dt*9)
    busy ||= value!==now[name]
    now[name] = value
  }
  if(plane){
    plane.setGear(now.gear)
    plane.pose(now.lift,CLEARANCE)
    plane.setControls(now)
    plane.spinProps(now.rpm*dt)
    const blur = ease(Math.min(1,Math.max(0,(now.rpm-9)/20)))
    for(const disc of plane.discs){
      disc.visible = blur>0
      disc.material.opacity = blur
    }
    for(const material of plane.blades) material.opacity = 1-blur*.86
    plane.root.updateMatrixWorld(true)
    busy = fire.update(dt,wanted.firing,0,camera) || busy
  }
  return busy
}

function tick(time){
  const dt = Math.min(.05,Math.max(0,time-last)/1000)
  last = time
  const busy = advance(dt)
  controls.update()
  scene.floor.visible = camera.position.y>.05
  renderer.render(scene,camera)
  if(!busy){
    renderer.setAnimationLoop(null)
    running = false
  }
}

// -------------------------------------------------------------------- aircraft
async function load(id){
  const gltf = await new T.GLTFLoader().loadAsync(id+'.glb')
  const model = new Airframe(gltf)
  model.discs = []
  model.blades = new Set()
  model.root.traverse(node => {
    if(!node.isMesh) return
    node.castShadow = node.receiveShadow = !node.material.transparent
    if(node.material.map) node.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    let above = node
    while(above && above.userData.role!=='blades') above = above.parent
    if(above){
      // Blades fade into the disc, so they need materials of their own.
      const own = [...model.blades].find(m => m.name===node.material.name) ?? node.material.clone()
      own.transparent = true
      node.material = own
      model.blades.add(own)
    }
  })
  for(const hub of model.parts.prop){
    const {radius,blades,tip} = hub.userData
    const disc = new T.Mesh(new T.PlaneGeometry(radius*2.12,radius*2.12),
      new T.MeshBasicMaterial({map:blurDisc(blades,tip),transparent:true,depthWrite:false,side:T.DoubleSide}))
    disc.rotation.y = Math.PI/2
    disc.visible = false
    hub.add(disc)
    model.discs.push(disc)
  }
  return model
}

async function show(entry){
  const [team,code,name,power,color] = entry
  const id = code.toLowerCase().replace('-','')
  current = entry
  document.body.style.setProperty('--accent',color)
  $('#team').textContent = team+' Air Squadron  /  '+code
  $('h1').textContent = name
  $('#spec').textContent = power
  $('#sheet').href = id+'-sheet.webp'
  blueprint.alt = team+' '+code+' '+name+' fighter setting sheet'
  blueprint.src = $('#sheet').href
  $('#file').href = id+'.glb'
  document.querySelectorAll('nav button').forEach((b,i) => b.setAttribute('aria-pressed',planes[i]===entry))
  if(!renderer) return
  if(plane) scene.remove(plane.root)
  plane = null
  scene.floor.material.map = paintFloor(code,color)
  scene.floor.material.needsUpdate = true
  status.textContent = 'Loading '+code+'…'
  wake()
  try{
    if(!models.has(id)) models.set(id,load(id))
    const model = await models.get(id)
    if(current!==entry) return
    plane = model
    scene.add(plane.root)
    fire.arm(plane)
    advance(0)
    reset()
    status.textContent = ''
    wake()
  }catch(error){
    models.delete(id)
    if(current===entry) status.textContent = 'Model unavailable. Select the aircraft to retry.'
    console.error(error)
  }
}

for(const entry of planes){
  const button = document.createElement('button')
  button.style.setProperty('--color',entry[4])
  button.innerHTML = '<b>'+entry[1]+'</b> '+entry[2]
  button.onclick = () => show(entry)
  $('nav').append(button)
}
try{ setup() }catch(error){
  renderer = null
  status.textContent = 'WebGL 2 is unavailable. Open a blueprint or download the GLB below.'
  document.querySelectorAll('.console button,.console input,#rotate,#reset').forEach(e => e.disabled = true)
  console.error(error)
}
show(planes[0])
