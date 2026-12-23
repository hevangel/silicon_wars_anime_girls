import {createWorld} from './world.js'
import {Race,drivers,sectors,length} from './race.js'

const $=s=>document.querySelector(s)
const dialog=$('dialog'), body=document.body
const keys=new Set()
const touch=matchMedia('(pointer:coarse), (max-width:700px)')
let world, selected=1, state='menu', race, countdown, last, toastTime, characterBase
let audio,engine,gain,enabled=true, pendingFrame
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
  if(next!=='race')body.classList.remove('boosting')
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
  world.select(selected,true)
}
function showDialog(html,dismiss=true){
  $('#close').hidden=!dismiss
  $('#content').innerHTML=html
  if(!dialog.open)dialog.showModal()
}
function dismiss(){
  if(state==='results')return
  dialog.close()
  if(state==='paused'){
    last=performance.now()
    mode('race')
    scheduleFrame()
  }
}
$('#close').onclick=dismiss
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
$('#help').onclick=()=>showDialog(`
  <h2>How to play</h2>
  <p>Beat both rivals to the line before time runs out. Cross each checkpoint for 24 extra seconds.</p>
  <p>↑ / W &nbsp; Accelerate &nbsp; · &nbsp; ↓ / S &nbsp; Brake<br>
  ← → / A D &nbsp; Steer &nbsp; · &nbsp; Space &nbsp; Boost<br>Esc / P &nbsp; Pause</p>
  <p>On touch screens the throttle is automatic. Hold the arrow buttons to steer.</p>
  <p>Drive over cyan arrows to refill boost. Avoid traffic and guardrails to keep your speed.</p>`)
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
  keys.clear()
  let best
  const record='cyber-circuit-1-'+race.driver.code
  try{
    best=Number(localStorage.getItem(record)) || Infinity
    if(race.finished && race.time<best){
      best=race.time
      localStorage.setItem(record,best)
    }
  }catch{}
  const title=race.finished?['Victory','2nd place','3rd place'][race.place-1]:'Time up'
  showDialog(`<div class="face"></div><h2>${title}</h2>
    ${race.driver.name} / ${race.driver.car}
    <p>${race.finished?'Finish time '+race.time.toFixed(2)+' s':'Distance '+(race.d/1000).toFixed(2)+' / 5.40 km'}
    ${Number.isFinite(best)?'<br>Car record '+best.toFixed(2)+' s':''}</p>
    <button id="again" class="primary">Race again</button><button id="menu">Select driver</button>`,false)
  face($('#content .face'),selected,race.finished?'good':'hit')
  $('#again').onclick=start
  $('#menu').onclick=menu
  beep(race.finished?880:165,.7)
}
function notify(text,duration,mood){
  $('#toast').textContent=text
  toastTime=duration
  face($('#driver .face'),selected,mood)
  beep(mood==='hit'?115:780)
}
function updateHUD(){
  $('#place').textContent=['1st','2nd','3rd'][race.place-1]
  $('#sector').textContent='0'+(race.sector+1)+' / '+sectors[race.sector]
  $('#clock b').textContent=Math.max(0,race.left).toFixed(1)
  $('#clock b').style.color=race.left<6?'#ff4d62':''
  $('#progress s').style.width=Math.min(100,race.d/length*100)+'%'
  body.classList.toggle('boosting',!!race.boosting)
  $('#speed').textContent=String(Math.round(race.v*3.6)).padStart(3,'0')
  $('.meter b').style.width=race.boost+'%'
  $('#energy').textContent=Math.ceil(race.boost)+'%'
}
function frame(now){
  if(state!=='race')return
  let dt=Math.max(0,Math.min(.25,(now-last)/1000))
  last=now
  world.adapt(dt)
  if(countdown>0){
    const prev=Math.ceil(countdown)
    countdown-=dt
    if(countdown<=0)notify('Go!',.7,'good')
    else if(prev!==Math.ceil(countdown)){
      beep(400)
      $('#toast').textContent=Math.ceil(countdown)
    }
  }else{
    const input={
      gas:touch.matches || keys.has('ArrowUp') || keys.has('KeyW'),
      brake:keys.has('ArrowDown') || keys.has('KeyS'),
      boost:keys.has('Space'),
      turn:Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
    }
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
  world.render(race)
  if(race.over)showResult()
  else scheduleFrame()
}
function start(){
  if(!world)return
  dialog.close()
  keys.clear()
  soundOn()
  race=new Race(selected)
  beat=0
  countdown=3
  mode('race')
  $('#toast').textContent='3'
  $('#driver b').textContent=race.driver.name
  face($('#driver .face'),selected,'focus')
  world.select(selected,false)
  updateHUD()
  world.render(race)
  beep(400)
  last=performance.now()
  scheduleFrame()
}
$('#start').onclick=start
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
for(const button of document.querySelectorAll('#touch button')){
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId)
    keys.add(button.dataset.key)
  }
  button.onlostpointercapture=()=>keys.delete(button.dataset.key)
  button.oncontextmenu=e=>e.preventDefault()
}
async function load(){
  const data=await fetch('../../data/site.json').then(r=>r.json())
  characterBase=new URL('../../'+data.paths.assetBase+'characters/',location.href).href
  await Promise.all([document.fonts.load('30px Race'),document.fonts.load('20px Bar')])
  world=await createWorld(characterBase)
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
