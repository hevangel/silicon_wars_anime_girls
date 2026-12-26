import {TouchControls,TiltControls} from './touch.js'
import {createWorld} from './world.js'
import {Race,drivers,courses,length} from './race.js'
import {showHelp} from './help.js'

const $=s=>document.querySelector(s)
const dialog=$('dialog'), body=document.body
const keys=new Set()
const touch=matchMedia('(pointer:coarse), (max-width:700px)')
const gestures=new TouchControls()
const hud=$('#hud')
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
let touchThrottle=false
let world, selected=1, state='menu', race, countdown, last, toastTime, characterBase
let audio,engine,gain,enabled=true, pendingFrame
const tilt=new TiltControls()
const controls=$('#controls')
const level=$('#level')
const hints={
  drag:'Drag anywhere to steer<br>Slide up to boost · Down to brake',
  classic:'Hold left or right to steer<br>Hold both for boost · Slide down to brake',
  tilt:'Tilt left or right to steer · Hold to boost<br>Tip away to accelerate · Back to brake'
}
for(const [index,course] of courses.entries())level.add(new Option(course.name,index))
try{
  const saved=localStorage.getItem('cyber-input')
  if(Object.hasOwn(hints,saved))controls.value=saved
}catch{}
controls.onchange=()=>{
  try{localStorage.setItem('cyber-input',controls.value)}catch{}
}
level.onchange=()=>{
  $('#courseName').textContent=courses[level.selectedIndex].name
  if(world)choose(selected)
}

const screenAngle=()=>screen.orientation?.angle ?? window.orientation ?? 0
function motion(e){
  tilt.update(e.beta,e.gamma,screenAngle())
}
function stopMotion(){
  window.removeEventListener('deviceorientation',motion)
  tilt.reset()
}

async function enableMotion(){
  const sensor=window.DeviceOrientationEvent
  if(!sensor || !window.isSecureContext)throw Error('Tilt needs a motion sensor and a secure browser connection.')
  if(sensor.requestPermission && await sensor.requestPermission()!=='granted'){
    throw Error('Motion access was denied. You can change it in your browser settings.')
  }
  stopMotion()
  window.addEventListener('deviceorientation',motion)
  for(let i=0;i<24;i++){
    await new Promise(resolve=>setTimeout(resolve,100))
    if(tilt.sample)return
  }
  throw Error('This browser did not provide a motion reading.')
}

function rotateScreen(){
  gestures.clear()
  showGesture()
  if(state==='race' && controls.value==='tilt')pause()
}
if(screen.orientation?.addEventListener)screen.orientation.addEventListener('change',rotateScreen)
else window.addEventListener('orientationchange',rotateScreen)

function readControls(){
  if(controls.value==='tilt')return {...tilt.read(),boost:gestures.pointers.size>0}
  return {...gestures.read(controls.value,innerWidth,innerHeight),gas:touchThrottle}
}
function scheduleFrame(){
  cancelAnimationFrame(pendingFrame)
  pendingFrame=window.requestAnimationFrame(frame)
}

function soundOn(){
  if(!enabled || audio || !window.AudioContext)return
  audio=new AudioContext()
  engine=audio.createOscillator()
  engine.type='sawtooth'
  const filter=audio.createBiquadFilter()
  filter.frequency.value=350
  gain=audio.createGain()
  gain.gain.value=0
  engine.connect(filter).connect(gain).connect(audio.destination)
  engine.start()
}
function beep(frequency,duration=.13){
  if(!enabled || !audio)return
  const note=audio.createOscillator(),volume=audio.createGain()
  note.frequency.value=frequency
  volume.gain.value=.08
  volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration)
  note.connect(volume).connect(audio.destination)
  note.start()
  note.stop(audio.currentTime+duration)
}
// Original eight-bar pattern, scheduled with Web Audio's clock so the tempo
// remains even when a busy frame drops. Sound is only started by user input.
let beat=0,nextBeat=0
function synth(){
  if(!audio || !enabled || state!=='race' || countdown>0)return
  function play(freq,start,seconds,level,type='triangle',bend=1){
    const voice=audio.createOscillator(),env=audio.createGain()
    voice.type=type
    voice.frequency.setValueAtTime(freq,start)
    voice.frequency.exponentialRampToValueAtTime(freq*bend,start+seconds)
    env.gain.setValueAtTime(.0001,start)
    env.gain.linearRampToValueAtTime(level,start+.009)
    env.gain.exponentialRampToValueAtTime(.0001,start+seconds)
    voice.connect(env).connect(audio.destination)
    voice.start(start)
    voice.stop(start+seconds)
  }
  nextBeat=Math.max(nextBeat,audio.currentTime)
  while(nextBeat<audio.currentTime+.14){
    const root=[55,55,43.65,49,55,65.41,43.65,49][Math.floor(beat/8)%8]
    const notes=[0,7,12,19,12,7,15,12]
    play(root*(beat%2?2:1),nextBeat,.23,.055)
    play(root*4*2**(notes[beat%8]/12),nextBeat,.32,.022)
    if(beat%2===0)play(146,nextBeat,.15,.09,'sine',.27)
    else play(5600,nextBeat,.045,.008,'triangle',.7)
    nextBeat+=.25
    beat++
  }
}
function motor(){
  if(!audio)return
  const running=state==='race' && enabled && countdown<=0
  gain.gain.setTargetAtTime(running?.038:0,audio.currentTime,.035)
  if(running)engine.frequency.setTargetAtTime(44+race.v*.8+race.v%22*2+(race.boosting?26:0),audio.currentTime,.05)
}
$('#sound').onclick=()=>{
  enabled=!enabled
  $('#sound').setAttribute('aria-pressed',enabled)
  soundOn()
  motor()
  beep(540)
}
function mode(next){
  state=body.dataset.state=next
  if(next!=='race'){
    body.classList.remove('boosting')
    gestures.clear()
    $('#stick').hidden=true
    if(next!=='paused')stopMotion()
    hud.removeAttribute('data-steer')
    $('#gesture').textContent=''
  }
  motor()
}
function face(el,index,mood='normal'){
  const source=characterBase+drivers[index].name.toLowerCase()+'/expressions.png'
  el.style.setProperty('--face','url("'+source+'")')
  // The sheets share a three-column, four-row expression grid.
  el.style.backgroundPosition=({normal:'39.6% 5.3%',hit:'40% 35%',good:'66.5% 94.6%',focus:'92% 65.8%'})[mood]
}
function choose(index){
  selected=(index+3)%3
  const driver=drivers[selected]
  body.style.setProperty('--team',driver.color)
  $('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
  $('#spec').innerHTML='<strong>'+driver.code+' '+driver.car+'</strong><small>'+driver.top+' km/h &nbsp; / &nbsp; '+['Precision grip','Quick launch','Top speed'][selected]+'</small>'
  world.select(selected,true,level.selectedIndex)
  world.idle()
  last=performance.now()
  if(!calm)scheduleFrame()
}
function showDialog(html,dismiss=true){
  $('#close').hidden=!dismiss
  $('#content').innerHTML=html
  if(!dialog.open)dialog.showModal()
}
function dismiss(){
  if(state==='results' || starting)return
  dialog.close()
  if(state==='paused'){
    if(controls.value==='tilt')tilt.center=tilt.sample
    last=performance.now()
    mode('race')
    scheduleFrame()
  }
}
$('#close').onclick=dismiss
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
$('#help').onclick=()=>{
  showDialog('')
  showHelp($('#content'),{touch:touch.matches,mode:controls.value})
}
$('#profile').onclick=()=>{
  const d=drivers[selected]
  showDialog('<h2>'+d.name+' • '+d.title+'</h2><img alt="'+d.name+' character sheet" src="'+characterBase+d.name.toLowerCase()+'/character_sheet.png">')
}
function pause(){
  if(state!=='race')return
  cancelAnimationFrame(pendingFrame)
  keys.clear()
  mode('paused')
  showDialog('<h2>Paused</h2><button class="primary" id="resume">Resume</button><button id="menu">Select driver</button>')
  if(controls.value==='tilt'){
    $('#resume').insertAdjacentHTML('beforebegin','<p>Hold your device steady. Resume to recenter tilt.</p>')
    $('#resume').insertAdjacentHTML('afterend','<p><button id="switchDrag">Switch to Analog Drag</button></p>')
    $('#switchDrag').onclick=()=>{
      stopMotion()
      controls.value='drag'
      controls.onchange()
      touchThrottle=true
      $('#touchHint').innerHTML=hints.drag
      dismiss()
    }
  }
  $('#resume').onclick=dismiss
  $('#menu').onclick=menu
}
$('#pause').onclick=pause
function menu(){
  dialog.close()
  mode('menu')
  choose(selected)
}
function showResult(){
  mode('results')
  $('#toast').textContent=''
  keys.clear()
  let best
  const record='cyber-circuit-'+(race.level+1)+'-'+race.driver.code
  try{
    best=Number(localStorage.getItem(record)) || Infinity
    if(race.finished && race.time<best){
      best=race.time
      localStorage.setItem(record,best)
    }
  }catch{}
  const title=race.finished?['Victory','2nd place','3rd place'][race.place-1]:'Time up'
  showDialog(`<div class="face"></div><h2>${title}</h2>
    ${race.course.name} · ${race.driver.car}
    <p>${race.finished?'Finish time '+race.time.toFixed(2)+' s':'Distance '+(race.d/1000).toFixed(2)+' / 5.40 km'}
    ${Number.isFinite(best)?'<br>Car record '+best.toFixed(2)+' s':''}</p>
    <button id="again" class="primary">Race again</button><button id="menu">Select driver</button>`,false)
  face($('#content .face'),selected,race.finished?'good':'hit')
  if(race.finished && race.level+1<courses.length){
    $('#again').insertAdjacentHTML('beforebegin','<button class="primary" id="next">Next course</button>')
    $('#next').onclick=()=>{
      level.selectedIndex=race.level+1
      $('#courseName').textContent=courses[level.selectedIndex].name
      start()
    }
  }
  $('#again').onclick=start
  $('#menu').onclick=menu
  if(!race.finished || calm)beep(race.finished?880:165,.7)
}
function notify(text,duration,mood){
  $('#toast').textContent=text
  toastTime=duration
  face($('#driver .face'),selected,mood)
  beep(mood==='hit'?115:780)
  world.event(text,mood,race)
}
function updateHUD(){
  $('#place').textContent=['1st','2nd','3rd'][race.place-1]
  $('#sector').textContent='0'+(race.sector+1)+' / '+race.course.sectors[race.sector]
  $('#clock b').textContent=Math.max(0,race.left).toFixed(1)
  $('#clock b').style.color=race.left<6?'#ff4d62':''
  $('#progress s').style.width=Math.min(100,race.d/length*100)+'%'
  body.classList.toggle('boosting',!!race.boosting)
  $('#speed').textContent=String(Math.round(race.v*3.6)).padStart(3,'0')
  $('.meter b').style.width=race.boost+'%'
  $('#energy').textContent=Math.ceil(race.boost)+'%'
}
function frame(now){
  let dt=Math.max(0,Math.min(.25,(now-last)/1000))
  last=now
  if(state==='menu' && !document.hidden){
    // The parked car stands in the real course, so the sea, the lamps and the aurora keep moving
    world.adapt(dt)
    world.idle(dt)
    scheduleFrame()
  }
  if((state==='finish' || state==='results') && race.finished){
    // The car rolls on past the line while the camera circles it
    honour+=dt
    race.v=Math.max(11,race.v-26*dt)
    if(race.d<length+300)race.d+=race.v*dt
    race.boosting=false
    for(const car of race.vehicles)car.d+=Math.min(car.speed,race.v*.9)*dt
    world.render(race,dt,{victory:honour})
    if(state==='finish' && honour>2.6)showResult()
    scheduleFrame()
  }
  if(state!=='race')return
  const passed=dt
  world.adapt(dt)
  if(countdown>0){
    const prev=Math.ceil(countdown)
    countdown-=dt
    if(countdown<=0){
      $('#touchHint').hidden=true
      $('#toast').classList.remove('count')
      notify('Go!',.7,'good')
    }
    else if(prev!==Math.ceil(countdown)){
      beep(400)
      $('#toast').textContent=Math.ceil(countdown)
    }
  }else{
    const input=readControls()
    if(controls.value==='tilt')showGesture()
    const keyboardTurn=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
    input.turn=keyboardTurn || input.turn
    if(keys.has('ArrowUp') || keys.has('KeyW'))input.gas=true
    if(keys.has('ArrowDown') || keys.has('KeyS'))input.brake=true
    input.boost ||= keys.has('Space')
    toastTime-=dt
    if(toastTime<=0 && $('#toast').textContent){
      $('#toast').textContent=''
      face($('#driver .face'),selected,'focus')
    }
    while(dt>0){
      const step=Math.min(dt,1/90)
      race.step(step,input,notify)
      dt-=step
    }
    motor()
    synth()
  }
  updateHUD()
  world.render(race,passed)
  if(race.over && race.finished && !calm){
    honour=0
    mode('finish')
    $('#toast').textContent=['Victory!','2nd place','3rd place'][race.place-1]
    world.event('Finish','good',race)
    beep(880,.7)
  }else if(race.over)showResult()
  if(state==='race' || state==='finish')scheduleFrame()
}
let starting=false,honour=0
async function start(){
  if(!world || starting)return
  starting=true
  soundOn()
  if(controls.value==='tilt'){
    showDialog('<h2>Calibrating tilt</h2><p>Hold your device still in a comfortable driving position.</p>',false)
    try{
      await enableMotion()
    }catch(error){
      starting=false
      stopMotion()
      menu()
      showDialog('<h2>Tilt unavailable</h2><p></p><button id="fallback" class="primary">Use Analog Drag</button>')
      $('#content p').textContent=error.message
      $('#fallback').onclick=()=>{
        controls.value='drag'
        controls.onchange()
        start()
      }
      return
    }
  }
  starting=false
  dialog.close()
  keys.clear()
  race=new Race(selected,level.selectedIndex)
  beat=0
  touchThrottle=touch.matches
  $('#touchHint').innerHTML=hints[controls.value]
  $('#touchHint').hidden=!touchThrottle && controls.value!=='tilt'
  countdown=3
  mode('race')
  $('#toast').textContent='3'
  $('#toast').classList.add('count')
  $('#driver b').textContent=race.driver.name
  face($('#driver .face'),selected,'focus')
  world.select(selected,false,level.selectedIndex)
  updateHUD()
  world.render(race)
  beep(400)
  last=performance.now()
  scheduleFrame()
}
$('#start').onclick=start
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey || (state==='menu' && e.target.matches('select')))return
  if(dialog.open){
    if(e.code==='KeyP' && state==='paused')dismiss()
    return
  }
  if(state==='menu' && world){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      choose(selected+(e.code==='ArrowLeft'?-1:1))
      $('nav button[aria-pressed=true]').focus()
    }
    if(e.code==='Enter' && !e.repeat && !e.target.closest('.actions,a,#profile')){
      e.preventDefault()
      start()
    }
  }else if(state==='race'){
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause()}
    else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyS','KeyA','KeyD'].includes(e.code)){
      e.preventDefault()
      keys.add(e.code)
    }
  }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pause()
  else if(state==='menu' && world && !calm)scheduleFrame()
})
function showGesture(){
  const {turn,brake,boost,gas}=readControls()
  const stick=$('#stick')
  const p=gestures.pointers.values().next().value
  stick.hidden=controls.value!=='drag'||!p
  if(!stick.hidden){
    stick.style.left=p.x0+'px'
    stick.style.top=p.y0+'px'
    const dy=Math.max(-32,Math.min(32,(p.y-p.y0)*.6))
    stick.firstChild.style.transform='translate('+turn*32+'px,'+dy+'px)'
  }
  hud.dataset.steer=turn<0?'left':turn>0?'right':''
  $('#gesture').textContent=brake?'Brake':boost?'Boost':controls.value==='tilt'?(gas?'Gas':'Coast'):''
}
hud.addEventListener('pointerdown',e=>{
  if(state!=='race' || e.button!==0)return
  hud.setPointerCapture(e.pointerId)
  touchThrottle=true
  gestures.start(e.pointerId,e.clientX,e.clientY)
  showGesture()
})
hud.addEventListener('pointermove',e=>{
  if(!hud.hasPointerCapture(e.pointerId))return
  gestures.move(e.pointerId,e.clientX,e.clientY)
  showGesture()
})
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  hud.addEventListener(event,e=>{
    gestures.end(e.pointerId)
    showGesture()
  })
}
hud.addEventListener('contextmenu',e=>e.preventDefault())
async function load(){
  const data=await fetch('../../data/site.json').then(r=>r.json())
  characterBase=new URL('../../'+data.paths.assetBase+'characters/',location.href).href
  await Promise.all([document.fonts.load('30px Race'),document.fonts.load('20px Bar')])
  world=await createWorld($('#game'),characterBase,{touch:touch.matches})
  drivers.forEach((driver,i)=>{
    const button=document.createElement('button')
    button.style.setProperty('--color',driver.color)
    button.innerHTML='<div class="face"></div><b><small>'+driver.code+'</small>'+driver.name+'</b>'
    face(button.firstChild,i)
    button.onclick=()=>choose(i)
    $('nav').append(button)
  })
  choose(selected)
  $('#start').textContent='Start race'
  $('#start').disabled=false
}
load().catch(e=>{
  console.error(e)
  showDialog('<h2>Unable to load</h2><p>Check your connection and enable WebGL 2 in your browser.</p><button onclick="location.reload()">Try again</button>',false)
})
