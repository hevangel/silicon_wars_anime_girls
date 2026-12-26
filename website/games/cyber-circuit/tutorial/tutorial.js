// How it's made: live drawings of the race, and the real game with its layers switched on one by one.
import {Race,clamp,courses} from '../race.js'
import {createWorld} from '../world.js'
import {drive} from './pilot.js'
import {Lab} from './lab.js'

const $=s=>document.querySelector(s)
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/(\/\/.*)$/gm,'<i>$1</i>')
const press=(button,on)=>button.setAttribute('aria-pressed',on)
const icon=body=>`<svg viewBox="0 0 48 48" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

// ------------------------------------------------------------------ words: the race
const TOPICS=[
  {
    name:'The road',icon:icon('<path d="M16 46C4 30 34 26 20 4M32 46C20 30 46 24 30 4" stroke="#efff4d"/><path d="M24 42c-6-10 8-16 4-26" stroke="#fff" stroke-width="3" stroke-dasharray="5 7"/>'),
    title:'The road is a formula',
    facts:[
      ['The idea','No one modelled this road. One formula says how far left or right it is at any distance, and another says how high. The road, the palms and your rivals all ask the same formula, so they always line up.'],
      ['How it works','Three waves are added together. Each has its own size and length, so the bends feel natural and the same corner hardly ever comes back.'],
      ['The trick','Your car never moves forward. It stays in place while the course slides toward it. Only about 450 metres of road exist at once: strips that pass behind you are used again in front.']
    ],
    file:'race.js',code:`x: d => 47*Math.sin(d/135) + 24*Math.sin(d/86) + 12*Math.cos(d/59),  // left and right
y: d => 6*Math.sin(d/156) + 2.8*Math.sin(d/87),                      // up and down`,
    dial:{name:'Size of the bends',min:0,max:220,step:5,value:100,show:v=>v+'%',say:v=>v<25?'Almost straight. There is nothing left to steer for.':v<150?'This is close to the game: you steer all the time, but you can stay on the road.':'Wild. You steer against the bend all the time, and there is little left for dodging traffic.'},
    intro:'Look at the yellow line at the bottom right. That curve is the road, and the red dot is you.'
  },
  {
    name:'The car',icon:icon('<path d="M17 40V14l4-8h6l4 8v26z" fill="#ff3d5e" stroke="#ff3d5e"/><path d="M12 24H3m4-5-5 5 5 5" stroke="#5ae8ff"/><path d="M36 24h9m-4-5 5 5-5 5" stroke="#ff9d42"/>'),
    title:'The car slides sideways',
    facts:[
      ['The idea','The game does not simulate tyres, springs or an engine. The car has two speeds: forward and sideways. That is enough for an arcade racer.'],
      ['How it works','Two pushes fight. The blue arrow is your steering. The orange arrow is the bend, pushing you outward. It grows with the square of your speed: twice as fast means four times the push.'],
      ['The trick','The car does not take its new sideways speed at once. It closes part of the gap at every step. That short delay is what makes it feel heavy.']
    ],
    file:'race.js',code:`const steer = input.turn * Math.min(1, this.v/23) * 12 * driver.grip
const drift = clamp(bend * this.v * this.v * .077, -7, 7) / driver.grip
this.side += (steer - drift - this.side) * (1 - Math.exp(-dt*6.8))   // close part of the gap
this.x += this.side * dt`,
    dial:{name:'Grip',min:35,max:200,step:1,value:100,show:v=>(v/100).toFixed(2),say:v=>v<65?'Too little grip. The bend wins, and the car slides into the rail.':v<90?'Slippery. You have to steer early and brake for bends.':v<=130?'The three cars sit in this range: NVIDIA .94, AMD 1 and Intel 1.23.':'Glued to the road. Easy, but there is no fight left in the bends.'},
    intro:'Watch the two arrows. When the orange one is longer than the blue one, the car slides out of the bend.'
  },
  {
    name:'The boost',icon:icon('<path d="m12 22 12-12 12 12M12 34l12-12 12 12M12 46l12-12 12 12" stroke="#5ae8ff"/>'),
    title:'Boost is a trade',
    facts:[
      ['The idea','Boost adds 97 km/h, but a full tank is empty in less than four seconds. You always have to ask: now, or later?'],
      ['How it refills','By itself, very slowly. Each set of blue arrows gives 40 percent at once, so there is a reason to leave the safe line.'],
      ['The trick','There are 17 sets on a course, about 300 metres apart, each in another lane. The next goal is always just a few seconds away.']
    ],
    file:'race.js',code:`const target = driver.top/3.6 + (this.boosting ? 27 : 0)          // 27 m/s is 97 km/h
this.boost += dt * (this.boosting ? -26 : input.boost ? 0 : 1.8)  // percent a second
if (d < pad.d && this.d >= pad.d && Math.abs(pad.x-this.x) < 1.95) this.boost += 40`,
    dial:{name:'Extra speed',min:0,max:115,step:1,value:97,show:v=>v+' km/h',say:v=>v<30?'You barely notice it, so nobody would go out of their way for blue arrows.':v<70?'A gentle push. It helps, but it is not exciting yet.':v<=100?'Strong enough to pass both rivals, short enough that you must choose the moment.':'Great fun, but the traffic now comes at you faster than you can react.'},
    intro:'Follow the graph at the bottom right. Each blue climb empties the tank under the speed.'
  },
  {
    name:'The rivals',icon:icon('<path d="M8 42V22l3-6h6l3 6v20zM28 28V8l3-6h6l3 6v20z" fill="#36a9ff" stroke="#36a9ff"/><path d="M34 45V34" stroke="#efff4d"/>'),
    title:'Rivals and traffic follow simple rules',
    facts:[
      ['Rivals','They are not clever. Each keeps its own speed and looks 45 metres ahead, shown in yellow. If a slow car is in the way, it changes lane. They never brake and never crash.'],
      ['Traffic','26 slow cars are spread over the course, 132 metres apart, in a repeating pattern of lanes. They never react to you. Their job is to make you pick a lane.'],
      ['Crashes','The red box is the whole test: less than 4.6 metres ahead and 1.92 metres to the side counts as a hit. You lose speed, but you are never out of the race.']
    ],
    file:'race.js',code:`if (!car.lane && this.vehicles.some(o => o.id<0 && o.d>car.d && o.d-car.d<45 && Math.abs(o.x-car.x)<2)) {
  car.lane = car.x > 1 ? -4 : 4                      // move to the other side
}
if (car.lane) car.x += clamp(car.lane-car.x, -dt*7, dt*7)`,
    dial:{name:'Speed of the rivals',min:180,max:430,step:1,value:288,show:v=>v+' km/h',say:v=>v<250?'You pass them in seconds and never see them again.':v<=310?'A little slower than you. They make no mistakes, though, so every crash of yours lets them catch up.':v<=345?'Hard. You need boost and a clean run.':'Nobody can beat this. A race you cannot win is as dull as one you cannot lose.'},
    intro:'Wait for a yellow strip to touch a slow car. It turns orange, and the rival changes lane.'
  },
  {
    name:'The camera',icon:icon('<path d="M5 15h25v20H5zM30 22l13-7v20l-13-7" stroke="#5ae8ff"/>'),
    title:'The camera sells the speed',
    facts:[
      ['The idea','It flies 7.5 metres behind you and 3 metres up. It looks at a point ahead of the car, so you see the road and not the bumper.'],
      ['How it works','When you move sideways, the camera follows only 83 percent of the way. The car shifts a little on the screen, and you feel your steering.'],
      ['The trick','The faster you go, the wider the lens opens. Boost adds 9 degrees more. The edges of the picture stretch and rush past, so the same speed feels much faster.']
    ],
    file:'world.js',code:`camera.fov = 54 + Math.min(6, speed*.062) + kick*9             // kick: 0 to 1 while boosting
eye = {x: x*.83, y: 3.05 - kick*.42, z: 7.48 - kick*.55}
aim = {x: x*.84 + lean*.030, y: .98, z: -9}                    // a point ahead of the car`,
    dial:{name:'Camera lens',min:22,max:105,step:1,value:59,show:v=>v+'°',say:v=>v<40?'Narrow lens, far away. The race looks like television: clear, but slow.':v<52?'A little calm. You see the road well, but the speed is missing.':v<72?'The game lives here: about 59 degrees, and up to 69 with boost.':'Wide lens, very close. The road rushes past, but far cars are tiny and the edges bend.'},
    intro:'The lens opens by itself when the car boosts. Watch the blue frame in the drawing on the right.'
  }
]

// ------------------------------------------------------------------ words: the layers
const LAYERS=[
  {name:'Boxes',title:'Start with boxes',facts:[
    ['What it adds','Every car is a box of the right size, on a road in the right shape.'],
    ['How it works','Everything the rules need is already here: the bends, the lanes, the rivals and the clock. Play it like this first. If it is no fun now, better pictures will not save it.'],
    ['Learn from it','Give the boxes different colours. You can read the race at a glance, and a mistake in the rules has nowhere to hide.']],
   from:'race.js, and the boxes in world.js'},
  {name:'Shapes',title:'Give everything a shape',facts:[
    ['What it adds','Cars, rails, trees, buildings and cliffs, all in plain clay. A good outline already tells you where you are.'],
    ['How it works','The cars are models. Everything beside the road is built by small recipes: a palm is a bent tube with leaves around the top. Another list says what stands where.'],
    ['What went wrong','The wheels were stuck to the bodies and could not turn. Now the game finds the points that belong to each wheel and cuts them out while loading.',1]],
   from:'props.js, land.js and the models in garage/'},
  {name:'Colour',title:'Paint the surfaces',facts:[
    ['What it adds','Asphalt, sand, snow, striped cliffs, lit windows and the paint of the cars.'],
    ['How it works','The ground has no photo on it. For each dot on screen, a formula asks simple questions. Between the lanes? White line. Steep? Rock. Far from the middle? Sand has blown over the road.'],
    ['Learn from it','Real things are never one flat colour. Add worn paint, old cracks and tyre marks. Fade the finest detail out in the distance, or it will shimmer.']],
   from:'land.js: ROAD and GROUND'},
  {name:'Light',title:'Decide where the sun is',facts:[
    ['What it adds','Shadows and a time of day. Evening, noon and moonlight can use the same objects.'],
    ['How it works','One strong light has a direction and a colour. A soft light from the sky fills the shadows, so they are blue or purple and never black. Lamps and headlights paint pools of light on the road.'],
    ['Learn from it','Keep all the light settings of a course in one short list. You can then change the whole mood in a minute. Try it in part 3.']],
   from:'looks.js: LOOKS'},
  {name:'Sky',title:'Add the sky and the haze',facts:[
    ['What it adds','A sky that covers half the picture, and air that makes far things look far.'],
    ['How it works','The sky is painted by a formula once, when the course loads, and then used as a picture. The farther away something is, the more of the sky\'s colour it takes. That also hides the end of the road.'],
    ['What went wrong','We forgot to add haze to the traffic. Distant cars stood out as hard dark dots on a soft horizon. Everything has to share the same air.',1]],
   from:'sky.js, and mist in materials.js'},
  {name:'Mirror',title:'Make the road wet',facts:[
    ['What it adds','Neon lights and sunset in the puddles, and the aurora on the ice. One of the cheapest ways to make a road look rich.'],
    ['How it works','The scene is drawn a second time, seen from below the road, and blurred. The road shows that picture where it is wet. In the dry canyon, the same layer adds a shimmer on the hot road far ahead.'],
    ['What went wrong','The first puddles were small and everywhere, so the road looked spotty. A few large, soft ones look wetter.',1]],
   from:'land.js: puddle, and mirror in materials.js'},
  {name:'Glow',title:'Let the lamps glow',facts:[
    ['What it adds','Neon, tail lights and the sun now look bright, not just light in colour.'],
    ['How it works','Lamps are painted several times brighter than white. The finished picture is then copied, blurred and added back on top, so the light spills over the edges.'],
    ['What went wrong','Black dashes flashed in the distance. One formula took a power of a number just below zero, which has no answer, and the blur spread that hole. Always check what goes into your formulas.',1]],
   from:'post.js, shared with Aerial Combat'},
  {name:'Particles',title:'Fill the air',facts:[
    ['What it adds','Boost flames, sparks from the rail, spray, dust, snow and flying cars over the city.'],
    ['How it works','Each one is a small soft picture that turns to face you. Hundreds are sent to the graphics card in one go. Dust and spray share one recipe with different colours.'],
    ['Learn from it','Snow does not have to fill the whole world. A few hundred flakes travel in a box around the camera. A flake that leaves at the back comes in again at the front.']],
   from:'fx.js, and weatherParticles in world.js'},
  {name:'Speed',title:'Make it feel fast',facts:[
    ['What it adds','Blur at the edges, a lens that opens, a lower camera and a small shake while you boost.'],
    ['How it works','Nothing in the race changes. Only the picture does. The middle stays sharp because that is where you look for the next car.'],
    ['What went wrong','The first version was blurred all the time, and the road became hard to read. Now it stays faint until you boost, so the boost feels special.',1]],
   from:'world.js: render, and post.js'}
]
const factsHtml=facts=>`<div class="facts">${facts.map(([h,p,wrong])=>`<div${wrong?' class="wrong"':''}><h4>${h}</h4><p>${p}</p></div>`).join('')}</div>`

// ------------------------------------------------------------------ part 1: the drawings
const lab=new Lab({seen:$('#seen'),outside:$('#outside')}),dial=$('#dial')
let labPaused=false
TOPICS.forEach(({name,icon},i)=>{
  const b=document.createElement('button')
  b.innerHTML=icon+`<span>${name}</span>`
  b.onclick=()=>openTopic(i)
  $('#topics').append(b)
})
function openTopic(i){
  setDriving(false)
  setLabPaused(false)
  lab.go(i)
  ;[...$('#topics').children].forEach((b,k)=>press(b,k===i))
  const {title,facts,file,code,dial:d}=TOPICS[i]
  $('#lesson').innerHTML=`<h3>${title}</h3>${factsHtml(facts)}<pre>${escape(code)}</pre><span class="from">From ${file}, shortened a little</span>`
  $('#dialName').textContent=d.name
  Object.assign(dial,{min:d.min,max:d.max,step:d.step})
  resetDial()
}
function resetDial(){
  const {dial:d,intro}=TOPICS[lab.topic]
  dial.value=d.value
  lab.value=null
  $('#dialOut').textContent=d.show(d.value)
  $('#dialReset').disabled=true
  $('#labNote').textContent=intro
}
dial.oninput=()=>{
  const {dial:d}=TOPICS[lab.topic],v=+dial.value
  lab.value=v
  $('#dialOut').textContent=d.show(v)
  $('#dialReset').disabled=false
  $('#labNote').textContent=d.say(v)
}
$('#dialReset').onclick=resetDial
function setLabPaused(on){labPaused=on;press($('#labPause'),on);$('#labPause').textContent=on?'Play':'Pause'}
$('#labPause').onclick=()=>setLabPaused(!labPaused)

// Driving by hand: keys, or drag on the left drawing
const held=new Set(),KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'boost',ArrowUp:'gas',KeyW:'gas'}
let drag=null
function setDriving(on){
  held.clear()
  drag=null
  lab.input=on?{gas:true,turn:0}:null
  document.querySelector('.lab').classList.toggle('flying',on)
  press($('#drive'),on)
  $('#drive').textContent=on?'Let it drive itself':'Drive it yourself'
  if(!on)return
  setLabPaused(false)
  $('#seen').focus({preventScroll:true})
  $('#labNote').textContent=matchMedia('(pointer:coarse)').matches?'Drag sideways on the left drawing to steer. Slide up to boost, down to brake.':'Steer with the left and right arrow keys, boost with Space and brake with the down arrow. The car accelerates by itself.'
}
$('#drive').onclick=()=>setDriving(!lab.input)
function steer(){
  if(!lab.input)return
  const is=name=>[...held].some(k=>KEYS[k]===name),[dx,dy]=drag||[0,0]
  lab.input={gas:true,turn:clamp((is('right')?1:0)-(is('left')?1:0)+dx/70,-1,1),boost:is('boost')||dy<-34,brake:is('brake')||dy>34}
}
addEventListener('keydown',e=>{
  if(!lab.input||!KEYS[e.code]||e.target.matches?.('input,button,a')||e.ctrlKey||e.metaKey||e.altKey)return
  e.preventDefault()
  held.add(e.code)
  steer()
})
addEventListener('keyup',e=>{held.delete(e.code);steer()})
addEventListener('blur',()=>{held.clear();steer()})
function dragging(canvas,move,end=()=>{}){
  let from=null
  canvas.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)})
  canvas.addEventListener('pointermove',e=>{if(from&&move(e.clientX-from[0],e.clientY-from[1],e.pointerType))from=[e.clientX,e.clientY]})
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,()=>{from=null;end()})
}
dragging($('#seen'),(dx,dy)=>{if(lab.input){drag=[dx,dy];steer()}return false},()=>{drag=null;steer()})
dragging($('#outside'),(dx,dy,type)=>{lab.orbit.yaw-=dx*.008;if(type!=='touch')lab.orbit.pitch+=dy*.006;return true})

// ------------------------------------------------------------------ part 2: the layers
let world=null,race=null,layer=0,scene=0,worldPaused=false,peeking=false,loading=false
const TOP=LAYERS.length-1,SCENES=[{from:330,driver:1,shot:'race'},{from:330,driver:0,shot:'canyon'},{from:330,driver:2,shot:'aurora'}]
LAYERS.forEach(({name},i)=>{
  const li=document.createElement('li')
  li.innerHTML=`<button aria-label="${name}"><b>${i}</b><span>${name}</span></button>`
  li.firstChild.onclick=()=>showLayer(i)
  $('#steps').append(li)
})
SCENES.forEach(({shot},i)=>{
  const b=document.createElement('button')
  b.style=`--shot:url(${new URL(`../${shot}.jpg`,import.meta.url)})`
  b.setAttribute('aria-label',courses[i].name)
  b.title=courses[i].name
  b.onclick=()=>showScene(i)
  $('#shots').append(b)
})
function showLayer(i){
  layer=clamp(i,0,TOP)
  world?.setLayer(layer)
  document.querySelectorAll('#steps button').forEach((b,k)=>{
    b.classList.toggle('on',k<layer)
    if(k===layer)b.setAttribute('aria-current','step')
    else b.removeAttribute('aria-current')
  })
  $('#less').disabled=$('#peek').disabled=layer===0
  $('#more').disabled=layer===TOP
  $('#more').textContent=layer===TOP?'That is the finished game':`Add ${LAYERS[layer+1].name.toLowerCase()} →`
  const {title,facts,from}=LAYERS[layer]
  $('#layer').innerHTML=`<h3>${title}</h3>${factsHtml(facts)}<span class="from">In the code: ${from}</span>`
}
function showScene(i){
  scene=i
  ;[...$('#shots').children].forEach((b,k)=>press(b,k===i))
  const {from,driver}=SCENES[i]
  race=new Race(driver,i)
  race.d=from
  race.v=80
  race.left=1e9
  race.vehicles.forEach((c,k)=>{if(c.id>=0){c.d=from+16+k*13;c.speed=c.target}else c.d+=from-330})
  if(!world)return
  world.select(driver,false,i,false)
  if(worldPaused)drawWorld(1/60)
}
$('#less').onclick=()=>showLayer(layer-1)
$('#more').onclick=()=>showLayer(layer+1)
$('#worldPause').onclick=()=>{worldPaused=!worldPaused;press($('#worldPause'),worldPaused);$('#worldPause').textContent=worldPaused?'Play':'Pause'}
function peek(on){peeking=on;world?.setLayer(on?layer-1:layer)}
$('#peek').addEventListener('pointerdown',()=>peek(true))
for(const type of ['pointerup','pointerleave','pointercancel','blur'])$('#peek').addEventListener(type,()=>peeking&&peek(false))
$('#peek').addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)peek(true)}})
$('#peek').addEventListener('keyup',()=>peek(false))
$('#peek').addEventListener('contextmenu',e=>e.preventDefault())

function drawWorld(dt){
  if(!world||!race)return
  for(let left=dt;left>0;left-=1/90)race.step(Math.min(left,1/90),drive(race),(text,seconds,mood)=>world.event(text,mood,race))
  // Rivals stay in the picture, and the course starts again before the finish
  for(const c of race.vehicles)if(c.id>=0&&(c.d<race.d-60||c.d>race.d+240))c.d=race.d+(c.d<race.d?150:-30)
  if(race.d>5250)showScene(scene)
  world.render(race,dt)
}
async function openWorld(){
  if(loading)return
  loading=true
  try{
    const {paths}=await fetch('../../../data/site.json').then(r=>r.json()),canvas=$('#world')
    world=await createWorld(canvas,new URL('../../../'+paths.assetBase+'characters/',location.href).href,{
      garage:'../garage/',touch:matchMedia('(pointer:coarse), (max-width:780px)').matches,size:()=>[canvas.clientWidth,canvas.clientHeight]
    })
    world.setLayer(layer)
    showScene(scene)
    $('#loading').hidden=true
  }catch(e){
    console.error(e)
    $('#loading').textContent='This demo needs WebGL 2. The explanations below still apply.'
  }
}

// ------------------------------------------------------------------ run whatever is on screen
const visible={lab:false,world:false}
new IntersectionObserver(es=>{for(const e of es)visible.lab=e.isIntersecting}).observe(document.querySelector('.lab'))
new IntersectionObserver(es=>{for(const e of es)visible.world=e.isIntersecting}).observe(document.querySelector('.screen'))
const near=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){near.disconnect();openWorld()}},{rootMargin:'700px'})
near.observe(document.querySelector('.screen'))
let last=performance.now()
function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(visible.lab)labPaused?lab.draw():lab.update(dt)
  if(visible.world){
    if(!worldPaused)world?.adapt(dt)
    drawWorld(worldPaused?0:dt)
  }
  requestAnimationFrame(frame)
}
openTopic(0)
showLayer(0)
showScene(0)
if(calm){setLabPaused(true);$('#worldPause').click()}
requestAnimationFrame(frame)
window.__tutorial={lab,get world(){return world},get race(){return race},openTopic,showLayer,showScene}
