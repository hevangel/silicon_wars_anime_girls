import * as T from './three.min.js'

import {aeroRig} from './aero.js'

const cars = [
  ['Intel','FX-01','Arcflow','1,200 PS · Hybrid Turbo V6','#1177dc'],
  ['AMD','AX-02','Redstone','1,250 PS · Twin-Turbo V6','#ed1735'],
  ['NVIDIA','NV-09','Blackwell','1,400 PS · V6 + eGPU Boost','#86cb15']
]
const $ = selector => document.querySelector(selector)
const stage = $('#stage'), status = $('[role=status]')
const blueprint = $('#blueprint')
$('#swap').onclick = () => {
  const large = $('.viewer').classList.toggle('sheet-main')
  $('#swap span').textContent = large ? 'View 3D model' : 'View blueprint'
}
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(30,1,.05,80)
const loader = new T.GLTFLoader()
const models = new Map()
let renderer, controls, active, current, deploy
const aero=$('#aero')
function setAero(enabled){
  deploy?.(enabled?1:0)
  aero.setAttribute('aria-pressed',enabled)
  renderer?.render(scene,camera)
}
aero.onclick=()=>setAero(aero.getAttribute('aria-pressed')!=='true')

function reset(){
  controls.target.set(0,.45,0)
  camera.position.set(-.79,.30,.86).normalize().multiplyScalar(7.95).add(controls.target)
  controls.update()
}

function setup(){
  renderer = new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  controls = new T.OrbitControls(camera,renderer.domElement)
  controls.enablePan = false
  controls.maxPolarAngle = Math.PI/2
  controls.minDistance = 3
  controls.maxDistance = 40
  controls.autoRotateSpeed = 2.8
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(),.04).texture
  const sun = new T.DirectionalLight(0xffffff,2.1)
  sun.position.set(-4,7,3)
  scene.add(sun,new T.HemisphereLight(0xf1f7ff,0xc6cad0,1.1))
  const map = document.createElement('canvas')
  map.width = map.height = 256
  const ctx = map.getContext('2d')
  const gradient = ctx.createRadialGradient(128,128,0,128,128,128)
  gradient.addColorStop(0,'#0a0f17de')
  gradient.addColorStop(.58,'#0a0f1770')
  gradient.addColorStop(1,'#0a0f1700')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,256,256)
  const shadow = new T.Mesh(new T.PlaneGeometry(7.5,3.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false}))
  shadow.rotation.x = -Math.PI/2
  scene.add(shadow)
  const render = () => renderer.render(scene,camera)
  controls.addEventListener('change',render)
  new ResizeObserver(()=>{
    camera.aspect = stage.clientWidth/stage.clientHeight
    // Fit the same view in the inset without resetting the user's orbit or zoom.
    camera.zoom = Math.min(1.22,camera.aspect*.7)
    camera.updateProjectionMatrix()
    renderer.setSize(stage.clientWidth,stage.clientHeight,false)
    render()
  }).observe(stage)
  reset()
  $("#reset").onclick = () => {
    if(controls.autoRotate) $("#rotate").click()
    reset()
  }
  $('#rotate').onclick = event => {
    controls.autoRotate = !controls.autoRotate
    event.currentTarget.setAttribute('aria-pressed',controls.autoRotate)
    renderer.setAnimationLoop(controls.autoRotate ? ()=>controls.update() : null)
  }
}

async function show(car){
  const [team,code,name,power,color] = car
  const id = code.toLowerCase().replace('-','')
  current = car
  aero.hidden=true
  document.body.style.setProperty('--accent',color)
  $('#team').textContent = team+' Racing Team  /  '+code
  $('h1').textContent = name
  $('#spec').textContent = power
  $('#sheet').href = '../../../artwork/key-art/cyber-circuit-'+team.toLowerCase()+'-'+id+'.webp'
  blueprint.alt = team+' '+code+' '+name+' machine setting sheet'
  blueprint.src = $('#sheet').href
  $('#file').href = id+'.glb'
  document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',cars[i]===car))
  if(!renderer) return
  if(active) scene.remove(active)
  renderer.clear()
  status.textContent = 'Loading '+code+'…'
  try{
    if(!models.has(id)) models.set(id,loader.loadAsync(id+'.glb'))
    const model = await models.get(id)
    if(current!==car) return
    active = model.scene
    deploy = aeroRig(active,model.animations)
    aero.hidden = !deploy
    setAero(false)
    scene.add(active)
    renderer.render(scene,camera)
    status.textContent = ''
  }catch(error){
    models.delete(id)
    if(current===car) status.textContent = 'Model unavailable. Select the car to retry.'
    console.error(error)
  }
}

for(const car of cars){
  const button = document.createElement('button')
  button.style.setProperty('--color',car[4])
  button.innerHTML = '<b>'+car[1]+'</b> '+car[2]
  button.onclick = ()=>show(car)
  $('nav').append(button)
}
try{ setup() }catch(error){
  renderer = null
  status.textContent = 'WebGL 2 is unavailable. Open a blueprint or download the GLB below.'
  $('#rotate').disabled = $('#reset').disabled = true
  console.error(error)
}
show(cars[0])
