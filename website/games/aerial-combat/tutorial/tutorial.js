// How it's made: live stage diagrams, and the real game with its layers switched on one by one.
import {STAGES} from '../config.js'
import {AerialSim} from '../sim.js'
import {createWorld} from '../world.js'
import {clamp} from '../math.js'
import {autopilot, keepFlying} from './pilot.js'
import {Lab} from './lab.js'

const $ = s => document.querySelector(s)
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(\/\/.*)$/gm, '<i>$1</i>')
const shot = i => `--shot:url(${new URL(`../assets/stages/stage${i + 1}.webp`, import.meta.url)})`
const press = (button, on) => button.setAttribute('aria-pressed', on)

// ------------------------------------------------------------------ words: stages
const STOPS = ['Side view', 'From above', 'Diagonal', 'Behind the tail', 'Free flight']
const LESSONS = [
  {
    title: 'Stage 1: a side-scroller',
    facts: [
      ['Camera', 'It stands 104 metres to the side with a narrow lens. From far away through a narrow lens, near and far things look almost the same size, so the 3D world reads like a flat 2D game.'],
      ['Controls', 'The stick moves you up, down, forward and back. The third direction is locked, so you can never drift toward the camera or miss a target because it was "behind" you.'],
      ['The trick', 'Your plane hardly moves. The world slides toward it at 34 metres a second. Islands close to the camera pass faster than distant ones, which gives the picture depth for free.']
    ],
    file: 'sim.js', code: `p.pos.x = damp(p.pos.x, 0, 10, dt)                          // depth: always pulled back to 0
p.pos.z = clamp(p.pos.z + moveZ * spd * 1.05 * dt, -32, 28) // forward and back
p.pos.y = clamp(p.pos.y + moveY * spd * dt, 8, 60)          // up and down`
  },
  {
    title: 'Stage 2: a vertical shooter',
    facts: [
      ['Camera', 'It hangs 148 metres up and looks almost straight down. The world still slides the same way as in stage 1. Only the camera moved.'],
      ['Controls', 'Now height is the locked direction. Every plane and every shot flies at 34 metres, so what looks like a hit is a hit.'],
      ['The trick', 'Ships float 34 metres below you. Seen from above, they appear in a slightly different place from where they really are. The game tests your shots against where a ship appears. Your own hit area is much smaller than your wings, so you can squeeze through gaps.']
    ],
    file: 'sim.js', code: `// Where a ship appears at the player's height, seen from the camera
const k = (cam.y - LEVEL) / (cam.y - e.pos.y - 4)
return v3(cam.x + (e.pos.x - cam.x) * k, LEVEL, cam.z + (e.pos.z - cam.z) * k)`
  },
  {
    title: 'Stage 3: a diagonal view',
    facts: [
      ['Camera', 'It sits high to the right and behind, looking down across the river with the narrowest lens in the game.'],
      ['Controls', 'Left and right cross the river. Up and down change your height, and height decides what you can hit.'],
      ['The trick', 'From this angle nobody can judge height by eye. So the game shows it three ways: a shadow on the ground, a dashed line down to it, and a height bar. The yellow ring shows where a bomb will land, and the bomb is thrown so that it does.']
    ],
    file: 'sim.js', code: `const fallTime = Math.sqrt(2 * height / 68)            // simplified: how long the bomb falls
const speed = (reticle.z - plane.z) / fallTime         // so it must fly this fast to reach the ring`
  },
  {
    title: 'Stage 4: the chase',
    facts: [
      ['Camera', 'It flies 22 metres behind the tail with a wide lens. It copies only two thirds of your sideways movement, so the plane slides across the screen and a turn feels like a turn.'],
      ['Controls', 'You steer inside a window 80 metres wide. The canyon rushes at you at 178 metres a second, five times faster than stage 1.'],
      ['The trick', 'Speed is mostly illusion: a wide lens, a low flight path and streaks at the edge of the screen. Locking on is one short test. Any enemy close enough to the middle of your view gets a missile, up to four at once.']
    ],
    file: 'sim.js', code: `const ang = Math.hypot(dx, dy) / dz   // how far off centre, compared with how far away
// keep ang < 0.28, nearest to the centre first, four at most`
  },
  {
    title: 'Stage 5: free flight',
    facts: [
      ['Camera', 'It is tied to the plane itself, 23 metres behind. When you roll, it leans partly with you, so you feel the turn without losing the horizon.'],
      ['Controls', 'The window is gone. The stick turns the plane, and the plane flies wherever its nose points. The world stops sliding, and for the first time you really move through it.'],
      ['The trick', 'Quiet helpers keep it easy. Let go and the wings level out. Get close to an island and the nose lifts. Leave the bay and the plane turns back. Your guns lean toward the spot the enemy is about to reach.']
    ],
    file: 'sim.js', code: `const bankTurn = Math.sin(att.roll) * 1.38 * turnMul   // leaning over turns the plane
p.pos = v3AddScaled(p.pos, forward, p.speed * dt)      // then it flies where the nose points`
  }
]
const TRIP = {
  facts: [
    ['One long world', 'The stages lie one after another on a single strip of land. When a boss falls, the border of the next region is placed just ahead of you, and you fly over it. Nothing fades and nothing loads.'],
    ['The camera', 'Its position is measured from the plane, then blended from the old view to the new one. The plane stays in the picture the whole way.'],
    ['No bumps', 'The blend starts and ends at zero speed, and the ground speed matches on both sides. The light, haze and sky colours blend over the same few seconds.']
  ],
  file: 'math.js', code: `// "Smootherstep": 0 to 1 with no jolt at either end
t * t * t * (t * (t * 6 - 15) + 10)`
}

// ------------------------------------------------------------------ words: layers, bottom to top
const LAYERS = [
  {name: 'Boxes', title: 'Start with boxes', facts: [
    ['What you get', 'The complete game: flying, shooting, waves and bosses. Only the art is missing.'],
    ['How it works', 'The rules live in one file that never draws anything. It moves numbers around, and the boxes sit where those numbers say. The boxes are also what your shots are tested against.'],
    ['Learn from it', 'Get the game fun while it is ugly. Better art will not rescue controls that feel wrong.']],
  from: 'sim.js runs the game, blocks.js draws the boxes'},
  {name: 'Land', title: 'Give the ground a shape', facts: [
    ['What it adds', 'Islands, river banks and canyon walls. The horizon stops being a straight line.'],
    ['How it works', 'A formula gives the height at any point: smooth random bumps, bent into the shape you want. Because it is a formula, the land never runs out and there is no map to load.'],
    ['What went wrong', 'Our first islands were spikes. Real ones have a flat beach, a steep side and a rounded top, so we shaped the bumps with that curve.', 1]],
  from: 'terrain.js: isles, valley, canyon, bay'},
  {name: 'Surface', title: 'Paint it by rule', facts: [
    ['What it adds', 'Sand, jungle, rock, fields, waves and surf. This one step covers most of the screen.'],
    ['How it works', 'Each dot on screen asks simple questions. Low? Sand. Steep? Rock. Under water? Blue, paler where it is shallow. The fields are a tilted grid that picks a random crop for every square.'],
    ['What went wrong', 'The sea looked like bathroom tiles because one ripple pattern repeated. Four patterns of different sizes, drifting different ways, hid the repeat.', 1]],
  from: 'terrain.js: jungle, farmland, mesa'},
  {name: 'Light', title: 'Add one sun and some air', facts: [
    ['What it adds', 'Mood and distance. Noon, a clear valley or a red sunset, all from the same land.'],
    ['How it works', 'One sun lights everything from one direction. The farther away something is, the more it takes the colour of the haze. Without haze, a mountain far away looks like a toy close by.'],
    ['Learn from it', 'Keep the light settings of each stage in one short list. Changing the time of day during a transition is then only a blend between two lists.']],
  from: 'config.js: air'},
  {name: 'Sky', title: 'Hang the sky', facts: [
    ['What it adds', 'A painted sky and drifting clouds. In stages 1, 4 and 5 it fills half the picture.'],
    ['How it works', 'Two paintings are wrapped around the world, one for day and one for dusk. Each cloud is a flat picture that turns to face you.'],
    ['What went wrong', 'Seen from above, those flat clouds cut into the sea like sheets of paper. In stage 2 they now lie level and fade when seen edge on.', 1]],
  from: 'sky.js'},
  {name: 'Models', title: 'Swap boxes for planes', facts: [
    ['What it adds', 'Three heroes, the enemy fleet and five bosses. Your eye goes to them first, so this is where detail pays.'],
    ['How it works', 'Each model stands exactly where its box stood, so the game plays the same. Moving parts carry a name such as "prop" or "turret", and the game turns whatever has that name.'],
    ['What went wrong', 'Fast propeller blades flicker on screen. While flying, the blades are hidden and a soft see-through disc spins in their place.', 1]],
  from: 'meshes.js and the models folder'},
  {name: 'Contact', title: 'Tie things to the world', facts: [
    ['What it adds', 'Shadows, ship wakes and wing trails. Things stop looking pasted on.'],
    ['How it works', 'Each shadow is the outline of its model, captured once from above and laid on the ground. It slides away from the plane as you climb, which tells you your height.'],
    ['Learn from it', 'This layer is cheap and easy to forget. Hold the button above in stage 3 to see how much it does.']],
  from: 'meshes.js: shade, createWake, Trail'},
  {name: 'Fire', title: 'Blow things up', facts: [
    ['What it adds', 'Explosions, smoke, splashes, sparks and glowing shots.'],
    ['How it works', 'A blast is a short story told in order: a white flash, a fireball, dark smoke, sparks, tumbling scraps and a ring. Each piece is a small soft picture. Heat colours it from white through orange to black as it cools.'],
    ['What went wrong', 'At first everything was so bright that it all turned white. Fire needs dark smoke beside it to look hot.', 1]],
  from: 'fx.js: explode'},
  {name: 'Lens', title: 'Finish with the lens', facts: [
    ['What it adds', 'Glow around bright things, a ripple through the air after a blast, blur at high speed and a shaking camera.'],
    ['How it works', 'The finished picture is treated like a photo. Bright parts are copied, blurred and added back for the glow. Around a blast the picture itself is bent.'],
    ['What went wrong', 'Too much glow hides the enemy shots you need to dodge. If a player cannot read the screen, turn it down.', 1]],
  from: 'post.js'}
]

const factsHtml = facts => `<div class="facts">${facts.map(([h, p, wrong]) => `<div${wrong ? ' class="wrong"' : ''}><h4>${h}</h4><p>${p}</p></div>`).join('')}</div>`

// ------------------------------------------------------------------ part 1: the diagrams
const lab = new Lab({seen: $('#seen'), outside: $('#outside'), onChange: c => { $('#scrub').value = c.t * 1000; tellTrip() }})
let labPaused = false

for (let i = 0; i < 5; i++) {
  if (i) {
    const trip = document.createElement('button')
    trip.className = 'trip'
    trip.textContent = '→'
    trip.dataset.trip = i - 1
    trip.setAttribute('aria-label', `Watch the change from stage ${i} to stage ${i + 1}`)
    trip.onclick = () => openTrip(i - 1)
    $('#route').append(trip)
  }
  const stop = document.createElement('button')
  stop.className = 'stop'
  stop.dataset.stop = i
  stop.style = shot(i)
  stop.innerHTML = `<b>${i + 1}</b><span>${STOPS[i]}</span>`
  stop.setAttribute('aria-label', `Stage ${i + 1}: ${STOPS[i]}`)
  stop.onclick = () => openStage(i)
  $('#route').append(stop)
}

function mark(stop, trip) {
  for (const b of document.querySelectorAll('.stop')) press(b, +b.dataset.stop === stop)
  for (const b of document.querySelectorAll('.trip')) press(b, +b.dataset.trip === trip)
  $('#lensRow').hidden = $('#fly').hidden = stop < 0
  $('#scrubRow').hidden = stop >= 0
}
function openStage(i) {
  setFlying(false)
  setLabPaused(false)
  lab.go(i)
  mark(i, -1)
  const {title, facts, file, code} = LESSONS[i]
  $('#lesson').innerHTML = `<h3>${title}</h3>${factsHtml(facts)}<pre>${escape(code)}</pre><span class="from">From ${file}</span>`
  $('#lens').value = Math.round(lab.sim.camera.fov)
  tellLens(true)
}
function openTrip(i) {
  setFlying(false)
  setLabPaused(false)
  lab.watch(i)
  mark(-1, i)
  $('#lesson').innerHTML = `<h3>From stage ${i + 1} to stage ${i + 2}</h3>${factsHtml(TRIP.facts)}<pre>${escape(TRIP.code)}</pre><span class="from">From ${TRIP.file}</span>`
  $('#scrub').value = 0
  tellTrip()
}
function tellTrip() {
  const {t, from} = lab.change
  $('#scrubOut').textContent = Math.round(t * 100) + '%'
  $('#labNote').textContent = t >= 1 ? `Arrived. Drag the slider to go back, or pick stage ${from + 2} to fly it.` : `The camera swings from "${STOPS[from].toLowerCase()}" to "${STOPS[from + 1].toLowerCase()}" while the plane keeps flying. The dotted line is the path of the camera.`
}
function tellLens(original) {
  const v = original ? +lab.sim.camera.fov.toFixed(1) : +$('#lens').value
  $('#lensOut').textContent = v + '°'
  $('#labNote').textContent = original
    ? `The game uses ${v}° here. Move the slider: the plane stays the same size, and everything around it changes.`
    : v < 35 ? 'Narrow lens, far away: near and far look the same size. It feels flat, like a 2D game.' : v < 62 ? 'Medium lens: some depth, still calm.' : 'Wide lens, close up: near things loom and rush past. It feels fast and deep.'
}
$('#lens').oninput = () => { lab.lens = +$('#lens').value; tellLens(false) }
$('#scrub').oninput = () => { setLabPaused(true); lab.change.playing = false; lab.change.t = $('#scrub').value / 1000; tellTrip() }

function setLabPaused(on) { labPaused = on; press($('#labPause'), on); $('#labPause').textContent = on ? 'Play' : 'Pause' }
$('#labPause').onclick = () => {
  setLabPaused(!labPaused)
  if (lab.change) {
    if (lab.change.t >= 1) lab.change.t = 0
    lab.change.playing = !labPaused
  }
}

// Flying by hand: keys, or drag on the left drawing
const held = new Set(), KEYS = {ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]}
let drag = null
function setFlying(on) {
  lab.input = on ? {x: 0, y: 0} : null
  held.clear()
  drag = null
  document.querySelector('.lab').classList.toggle('flying', on)
  press($('#fly'), on)
  $('#fly').textContent = on ? 'Let it fly itself' : 'Fly it yourself'
  if (on) {
    setLabPaused(false)
    $('#labNote').textContent = matchMedia('(pointer:coarse)').matches ? 'Drag on the left drawing to fly.' : 'Use the arrow keys or WASD, or drag on the left drawing. Watch the yellow frame on the right: it is as far as you can go.'
    if (lab.stage === 4) $('#labNote').textContent = $('#labNote').textContent.split('Watch')[0] + ' There is no frame in this stage. You can go anywhere.'
  } else if (!lab.change) tellLens(lab.lens === null)
}
$('#fly').onclick = () => setFlying(!lab.input)
function steer() {
  if (!lab.input) return
  let [x, y] = drag || [0, 0]
  for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1] }
  lab.input = {x: clamp(x, -1, 1), y: clamp(y, -1, 1)}
}
addEventListener('keydown', e => {
  if (!lab.input || !KEYS[e.code] || e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return
  e.preventDefault()
  held.add(e.code)
  steer()
})
addEventListener('keyup', e => { held.delete(e.code); steer() })
addEventListener('blur', () => { held.clear(); steer() })

function dragging(canvas, move, end = () => {}) {
  let from = null
  canvas.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId) })
  canvas.addEventListener('pointermove', e => { if (from) from = move(e.clientX - from[0], e.clientY - from[1], e.pointerType) ? [e.clientX, e.clientY] : from })
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { from = null; end() })
}
dragging($('#seen'), (dx, dy) => { if (lab.input) { drag = [dx / 60, -dy / 60]; steer() } return false }, () => { drag = null; steer() })
dragging($('#outside'), (dx, dy, type) => { lab.orbit.yaw -= dx * 0.008; if (type !== 'touch') lab.orbit.pitch += dy * 0.006; return true })

// ------------------------------------------------------------------ part 2: the layers
let world = null, sim = null, layer = 0, scene = 0, peeking = false, worldPaused = false, loading = false
const TOP = LAYERS.length - 1

LAYERS.forEach(({name}, i) => {
  const li = document.createElement('li')
  li.innerHTML = `<button aria-label="${name}"><b>${i ? i : '0'}</b><span>${name}</span></button>`
  li.firstChild.onclick = () => showLayer(i)
  $('#steps').append(li)
})
STAGES.forEach((s, i) => {
  const b = document.createElement('button')
  b.textContent = i + 1
  b.style = shot(i)
  b.setAttribute('aria-label', `Stage ${i + 1}: ${s.name}`)
  b.onclick = () => showScene(i)
  $('#shots').append(b)
})
function showLayer(i) {
  layer = clamp(i, 0, TOP)
  world?.setLayer(layer)
  document.querySelectorAll('#steps button').forEach((b, k) => {
    b.classList.toggle('on', k < layer)
    if (k === layer) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  })
  $('#less').disabled = $('#peek').disabled = layer === 0
  $('#more').disabled = layer === TOP
  $('#more').textContent = layer === TOP ? 'That is the finished game' : `Add ${LAYERS[layer + 1].name.toLowerCase()} →`
  const {title, facts, from} = LAYERS[layer]
  $('#layer').innerHTML = `<h3>${title}</h3>${factsHtml(facts)}<span class="from">In the code: ${from}</span>`
}
function showScene(i) {
  scene = i
  ;[...$('#shots').children].forEach((b, k) => press(b, k === i))
  sim = new AerialSim(i, i, {invertPitch: false})
  for (let k = 0; k < 60 * [9, 9, 8, 6, 1][i]; k++) { keepFlying(sim); sim.step(1 / 60, autopilot(sim)) }
  sim.drainEvents()
  world?.reset()
  if (worldPaused) drawWorld(1 / 60)
}
$('#less').onclick = () => showLayer(layer - 1)
$('#more').onclick = () => showLayer(layer + 1)
$('#worldPause').onclick = () => { worldPaused = !worldPaused; press($('#worldPause'), worldPaused); $('#worldPause').textContent = worldPaused ? 'Play' : 'Pause' }
function peek(on) { peeking = on; world?.setLayer(on ? layer - 1 : layer) }
$('#peek').addEventListener('pointerdown', () => peek(true))
for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) $('#peek').addEventListener(type, () => peeking && peek(false))
$('#peek').addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) peek(true) } })
$('#peek').addEventListener('keyup', () => peek(false))
$('#peek').addEventListener('contextmenu', e => e.preventDefault())

function drawWorld(dt) {
  if (!world || !sim) return
  if (dt > 0) {
    keepFlying(sim)
    sim.step(dt, autopilot(sim))
  }
  for (const ev of sim.drainEvents()) world.event(ev, sim)
  world.render(sim, dt)
}
async function openWorld() {
  if (loading) return
  loading = true
  try {
    world = await createWorld($('#world'), $('#worldHud'), {
      base: '../', touch: matchMedia('(pointer:coarse), (max-width:780px)').matches,
      progress: done => { $('#loading').textContent = `Loading the game… ${Math.round(done * 100)}%` }
    })
    world.setLayer(layer)
    showScene(scene)
    $('#loading').hidden = true
  } catch (e) {
    console.error(e)
    $('#loading').textContent = 'This demo needs WebGL 2. The explanations below still apply.'
  }
}

// ------------------------------------------------------------------ run whatever is on screen
const visible = {lab: false, world: false}
new IntersectionObserver(es => { for (const e of es) visible.lab = e.isIntersecting }).observe(document.querySelector('.lab'))
new IntersectionObserver(es => { for (const e of es) visible.world = e.isIntersecting }).observe(document.querySelector('.screen'))
const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); openWorld() } }, {rootMargin: '700px'})
near.observe(document.querySelector('.screen'))

let last = performance.now()
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (visible.lab) labPaused ? lab.draw() : lab.update(dt)
  if (visible.world) drawWorld(worldPaused ? 0 : dt)
  requestAnimationFrame(frame)
}
openStage(0)
showLayer(0)
if (calm) { setLabPaused(true); $('#worldPause').click() }
requestAnimationFrame(frame)
window.__tutorial = {lab, get world() { return world }, get sim() { return sim }, showLayer, showScene, openStage, openTrip}
