// The hangar page: look a robot over, or watch it being built from joints to paint.
import {Bay, KIT, SHOTS, glass} from './bay.js'
import {MOTIONS, ARMS, drive} from './motions.js'
import {Sheet} from './sheet.js'
import {LIMITS, jointName} from './skeleton.js'
import {UNITS, UNIT_IDS} from '../config.js'
import {face} from '../hud.js'
import {Euler} from '../three.min.js'

const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)]
const body = document.body, SAVE = 'overclock-versus', END = 6
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const part = (x, a, b) => clamp((x - a) / (b - a)), soft = k => k * k * (3 - 2 * k)
const saved = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {} } catch { return {} } }

const canvas = $('#bay'), panel = $('.panel'), footer = $('footer'), tip = $('.tip')
const sheet = new Sheet(document.createElement('canvas'))
let bay, ready = false, last = 0

const query = new URLSearchParams(location.search)
const state = {
  unit: [query.get('unit'), saved().pick?.unit].find(id => UNITS[id]) || 'in01',
  tab: query.get('view') === 'build' ? 'build' : 'inspect',
  view: {inspect: 'full', build: 'xray'}, motion: 'stand', spread: 0, wire: false, names: true,
  t: 0, playing: true, speed: 1, hover: -1, pick: -1, clock: 0, manual: null, joint: 'armR',
  finish: {cel: true, ink: true, lamp: true}, chosen: false,
}

const VIEWS = {full: 'Full armour', xray: 'X-ray', frame: 'Inner frame', bones: 'Skeleton'}
const STEPS = [
  {name: 'Skeleton', time: 6, title: 'Skeleton', text: 'It starts with joints. Each one can turn and carries everything below it: turn a shoulder and the elbow, wrist and fingers follow.'},
  {name: 'Inner frame', time: 6, title: 'Inner frame', text: 'Metal bones, pistons, hinges and hands are fixed to the joints. This is what shows in the gaps when a knee bends.'},
  {name: 'Armour', time: 12, title: 'Armour plates', text: 'Every plate is measured from the model sheet, given thickness and bevelled edges, then fixed to the joint it moves with.'},
  {name: 'Texture', time: 8, title: 'Texture', text: 'All faces are unfolded onto one flat sheet. Colours, panel lines, shadows in the corners and markings are painted there, then wrapped back around the robot.'},
  {name: 'Finish', time: 7, title: 'Finish', text: 'The same plates, drawn like the artwork: light in clean steps, an ink line around each shape and lamps that glow.'},
  {name: 'Motion', time: 16, title: 'Motion', text: 'A move is a list of joint angles. The skeleton takes the pose and the frame and armour go along with it.'},
]
const u = () => UNITS[state.unit]
const step = () => Math.min(5, Math.floor(state.t))
const plural = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`
const sideOf = p => ({R: 'right', L: 'left'})[/([RL])$/.exec(p.bone)?.[1]] || ''
const title = p => p.name + (sideOf(p) ? `, ${sideOf(p)}` : '')
const chips = (list, on, attr) => Object.entries(list).map(([id, name]) => `<button data-${attr}="${id}" aria-pressed="${id === on}">${name}</button>`).join('')

// ------------------------------------------------------------------ panels
function stats() {
  const a = u()
  return `<small>${a.code}, ${a.role.toLowerCase()}</small><h2>${a.name}</h2><p>${a.blurb}</p>
    <div class="stats">${Object.entries(a.stats).map(([k, v]) => `<span>${k}</span><i style="--v:${v}" role="img" aria-label="${v} of 5"></i>`).join('')}</div>
    <h3>See its weapons in use</h3><div class="arms">${Object.entries(ARMS).map(([id, label]) => `<button data-motion="${id}" aria-pressed="${state.motion === id}"><span>${label}</span><b>${{main: a.main.name, sub: a.sub.name, shot: a.shot.name, melee: `${a.melee.neutral.length}-hit chain`, rush: a.rush.name, burst: a.burst.name}[id]}</b></button>`).join('')}</div>
    <p class="hint">${touch ? 'Tap' : 'Click'} any part of the robot to see what it is.</p>`
}

function card(p) {
  const size = p.size.map(x => x.toFixed(1)).join(' × '), on = jointName(p.bone) || 'Body'
  return `<button class="close" data-do="drop" aria-label="Close part">×</button><small>${p.layer === 'frame' ? 'Inner frame' : 'Armour and gear'}</small><h2>${title(p)}</h2>
    <dl><dt>Moves with</dt><dd>${on}</dd><dt>Size</dt><dd>${size} m</dd><dt>Triangles</dt><dd>${p.triangles}</dd><dt>Build order</dt><dd>${p.number + 1} of ${bay.parts.length}</dd></dl>
    <h3>Where it is painted</h3><canvas class="paint" aria-label="Paint sheet with this part marked"></canvas>`
}

function lesson() {
  const k = step(), s = STEPS[k], {parts, facts} = bay, frame = parts.filter(p => p.layer === 'frame').length, joints = bay.skeleton.items.length
  const toggle = (id, label, on) => `<label class="tick"><input type="checkbox" data-tick="${id}"${on ? ' checked' : ''}>${label}</label>`
  const more = [
    `<p class="count"><b>${joints}</b> joints</p>${toggle('names', 'Joint names', state.names)}`,
    `<p class="count"><b data-live="n"></b> of ${frame} frame parts</p><p class="now" data-live="now"></p>${toggle('wire', 'Show triangles', state.wire)}`,
    `<p class="count"><b data-live="n"></b> of ${parts.length - frame} plates and gear</p><p class="now" data-live="now"></p>${toggle('wire', 'Show triangles', state.wire)}`,
    `<canvas class="paint" aria-label="Paint sheet"></canvas><p class="hint">Point at the sheet or the robot to see which patch is which part. <a href="../models/${state.unit}.webp" target="_blank">Open the full sheet</a></p>`,
    `${toggle('cel', 'Cel shading', state.finish.cel)}${toggle('ink', 'Ink lines', state.finish.ink)}${toggle('lamp', 'Glowing lamps', state.finish.lamp)}<p class="count"><b>${facts.triangles.toLocaleString('en')}</b> triangles in all</p>`,
    motion(),
  ][k]
  return `<small>Step ${k + 1} of 6</small><h2>${s.title}</h2><p>${s.text}</p>${more}`
}

function motion() {
  const limits = LIMITS[state.joint], angles = state.manual?.[state.joint] || [0, 0, 0], joints = Object.keys(LIMITS).filter(n => bay.unit.mech.bones[n])
  return `<div class="seg" role="group" aria-label="Show">${chips(VIEWS, state.view.build, 'view')}</div>
    <h3>Moves</h3><div class="moves">${chips({...MOTIONS, main: 'Shoot', melee: 'Melee', burst: 'Finisher'}, state.manual ? '' : state.motion, 'motion')}</div>
    <label class="slide"><span>Speed</span><input type="range" data-range="speed" min="0" max="1.5" step=".05" value="${state.speed}"><output>${state.speed.toFixed(2)}×</output></label>
    <h3>Move a joint yourself</h3><div class="joint"><select aria-label="Joint">${joints.map(n => `<option value="${n}"${n === state.joint ? ' selected' : ''}>${jointName(n)}</option>`).join('')}</select><button data-do="reset"${state.manual ? '' : ' disabled'}>Reset pose</button></div>
    ${['Swing', 'Turn', 'Tilt'].map((label, i) => limits[i][0] === limits[i][1] ? '' : `<label class="slide"><span>${label}</span><input type="range" data-axis="${i}" min="${limits[i][0]}" max="${limits[i][1]}" value="${Math.round(angles[i])}"><output>${Math.round(angles[i])}°</output></label>`).join('')}`
}

function fillPanel() {
  const card_ = state.pick >= 0 && !(state.tab === 'build' && step() === 3)
  panel.style.setProperty('--c', u().color)
  panel.innerHTML = card_ ? card(bay.parts[state.pick]) : state.tab === 'inspect' ? stats() : lesson()
  panel.dataset.step = state.tab === 'build' && !card_ ? step() : ''
  panel.scrollTop = 0
  const c = $('.paint', panel)
  if (c) sheet.use(c)
  measure()
}

function fillFooter() {
  footer.innerHTML = state.tab === 'inspect'
    ? `<div class="group"><small id="g1">Move</small><div class="seg" role="group" aria-labelledby="g1">${chips(MOTIONS, state.motion, 'motion')}</div></div>
      <div class="group"><small id="g2">Show</small><div class="seg" role="group" aria-labelledby="g2">${chips(VIEWS, state.view.inspect, 'view')}</div></div>
      <div class="group pull"><small><label for="spread">Pull apart</label></small><input id="spread" type="range" data-range="spread" min="0" max="1" step=".01" value="${state.spread}"></div>
      <div class="group lift"><small>Lift</small><div class="seg"><button data-do="turn" aria-pressed="${bay.turning}">Turn</button></div></div>`
    : `<button class="play" data-do="play"></button><div class="line"><ol>${STEPS.map((s, i) => `<li><button data-step="${i}"><i></i><span>${i + 1}</span> ${s.name}</button></li>`).join('')}</ol><input type="range" data-range="t" min="0" max="${END}" step=".01" value="${state.t}" aria-label="Build progress"></div>
      <div class="group lift"><small>Lift</small><div class="seg"><button data-do="turn" aria-pressed="${bay.turning}">Turn</button></div></div>`
  measure()
}

/** Tell the camera which part of the window is free. */
function measure() {
  const w = innerWidth, h = innerHeight, p = panel.getBoundingClientRect(), l = $('.side-l').getBoundingClientRect(), f = footer.getBoundingClientRect(), tall = w < h
  bay.inset = tall ? {left: 0, right: 0, top: l.bottom, bottom: h - Math.min(p.top, f.top)} : {left: l.right, right: w - p.left, top: $('header').getBoundingClientRect().bottom, bottom: h - f.top}
  bay.frameUp()
}

function fillUnits() {
  for (const b of $$('.units button')) { const on = b.dataset.unit === state.unit; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; face($('.face', b), UNITS[b.dataset.unit].pilot, on ? 'smug' : 'neutral', '../') }
  for (const b of $$('.shots button')) b.setAttribute('aria-pressed', b.dataset.shot === bay.closeup)
}

function choose(id) {
  state.unit = id
  state.hover = state.pick = -1
  state.manual = null
  if (!LIMITS[state.joint] || state.joint.startsWith('cannon') || state.joint.startsWith('wing') || state.joint.startsWith('tail')) state.joint = 'armR'
  bay.put(id)
  sheet.load(`../models/${id}.webp`, bay.parts)
  if (state.tab === 'build') { state.t = 0; state.playing = true }
  labels()
  fillUnits(); fillPanel(); fillFooter()
  history.replaceState(null, '', `?unit=${id}${state.tab === 'build' ? '&view=build' : ''}`)
}

function open(tab) {
  state.tab = body.dataset.tab = tab
  state.pick = state.hover = -1
  state.manual = null
  state.motion = 'stand'
  state.speed = 1
  state.spread = 0
  if (tab === 'build') { if (state.t >= END) state.t = 0; state.playing = true; state.chosen = false; if (bay.closeup !== 'full') bay.aim('full') }
  for (const b of $$('.tabs button')) b.setAttribute('aria-pressed', b.dataset.tab === tab)
  fillUnits(); fillPanel(); fillFooter()
  history.replaceState(null, '', `?unit=${state.unit}${tab === 'build' ? '&view=build' : ''}`)
}

function seek(t, playing = state.playing) {
  const was = step()
  state.t = clamp(t, 0, END)
  state.playing = playing && state.t < END
  if (step() !== was) { state.manual = null; state.chosen = false; state.hover = state.pick = -1; state.finish = {cel: true, ink: true, lamp: true}; if (step() === 5) state.motion = 'walk'; fillPanel() }
}

function setMotion(name) {
  state.motion = name
  state.manual = null
  state.clock = 0
  state.chosen = true
  if (name === 'melee' || name === 'rush' || name === 'burst') { if (bay.closeup !== 'full') { bay.aim('full'); fillUnits() } }
  if (state.tab === 'build') { state.playing = false; fillPanel() } else for (const b of $$('[data-motion]')) b.setAttribute('aria-pressed', b.dataset.motion === name)
}

function pickPart(n) {
  state.pick = n === state.pick ? -1 : n
  state.hover = -1
  if (state.pick >= 0 && state.tab === 'build') state.playing = false
  fillPanel()
}

// ------------------------------------------------------------------ joint names beside the skeleton
let tags = []
function labels() {
  const box = $('.labels')
  box.innerHTML = ''
  tags = bay.skeleton.items.map(i => { const el = document.createElement('span'); el.textContent = i.label; if (i.main) el.className = 'main'; box.append(el); return {i, el} })
}
function placeLabels(on) {
  $('.labels').hidden = !on
  $('.leads').style.display = on ? '' : 'none'
  if (!on) return
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), {left, right, top, bottom} = bay.inset, tall = innerWidth < innerHeight, gap = rem * 1.5
  const from = top + rem * 1.2, to = innerHeight - bottom - rem * 1.4, room = Math.floor((to - from) / gap), mid = bay.project({x: bay.look.x, y: 9, z: bay.look.z}).x
  const list = tags.filter(({i, el}) => { const show = i.grown > .6; el.style.opacity = show ? 1 : 0; return show }).map(t => ({...t, p: bay.project(t.i.at)}))
  const span = Math.min((innerWidth - left - right) * .5 - rem * (tall ? .6 : 1.2), rem * 23)
  let path = ''
  for (const side of [-1, 1]) {
    let row = list.filter(t => (t.p.x < mid ? -1 : 1) === side)
    if (row.length > room) { for (const t of row) if (!t.i.main) t.el.style.opacity = 0; row = row.filter(t => t.i.main).slice(0, room) }
    row.sort((a, b) => a.p.y - b.p.y)
    let y = from - gap
    for (const t of row) t.y = y = Math.max(y + gap, t.p.y)
    let floor = to
    for (let k = row.length - 1; k >= 0; k--) { row[k].y = Math.min(row[k].y, floor); floor = row[k].y - gap }
    for (const t of row) {
      const x = mid + side * span
      t.el.style.transform = `translate(${x}px,${t.y}px) translate(${side < 0 ? '0' : '-100%'},-50%)`
      const edge = x - side * (t.el.offsetWidth + rem * .35)
      if ((t.p.x - edge) * side < 0) path += `M${edge.toFixed(1)} ${t.y.toFixed(1)}L${(edge - side * rem * .9).toFixed(1)} ${t.y.toFixed(1)}L${t.p.x.toFixed(1)} ${t.p.y.toFixed(1)}`
    }
  }
  $('.leads path').setAttribute('d', path)
}

// ------------------------------------------------------------------ every picture
let shell = 0, glow = 0, bones = 0
const turn = new Euler()
function compose(dt) {
  const {tab, t} = state, building = tab === 'build', k = step(), view = building ? k === 5 ? state.view.build : 'full' : state.view.inspect, ease = 1 - Math.exp(-9 * dt)
  if (building && state.playing) seek(t + dt / STEPS[k].time)
  const moving = !building || k === 5
  if (moving) state.clock += dt * state.speed
  // With nobody at the controls the last step shows a few moves in turn
  if (building && k === 5 && state.playing && !state.chosen) { const want = ['walk', 'melee', 'dash', 'stand'][Math.min(3, Math.floor((t - 5) * 4))]; if (want !== state.motion) { state.motion = want; state.clock = 0; for (const b of $$('[data-motion]')) b.setAttribute('aria-pressed', b.dataset.motion === want) } }
  const f = bay.fighter
  f.pose = null
  if (state.manual) { Object.assign(f, {state: 'sheet', pose: state.manual, gun: null, act: null, bursting: false, grounded: true, vel: {x: 0, y: 0, z: 0}}); f.pos.y = 0 }
  else if (moving) drive(state.motion, f, state.clock, dt * state.speed, bay.fx)
  else { Object.assign(f, {state: 'sheet', pose: bay.stance, gun: null, act: null, bursting: false, grounded: true, vel: {x: 0, y: 0, z: 0}}); f.pos.y = 0 }

  f.pos.y += KIT.uSpread.value * 1.6

  const has = (from, n) => !building || t >= from + n
  let build = building ? t < 1 ? -1 : t < 2 ? part(t, 1, 2) * .336 : t < 3 ? .336 + part(t, 2, 2.96) * .71 : 2 : 2
  if (view === 'bones') build = -1
  KIT.uBuild.value = build
  KIT.uPaint.value = building && t < 4 ? t < 3 ? -9 : -1 + soft(part(t, 3, 3.92)) * 27 : 99
  KIT.uCel.value = !building || k === 5 ? 1 : k === 4 && state.finish.cel ? part(t, 4.12, 4.2) : 0
  KIT.uLamp.value = !building || k === 5 || k === 3 ? 1 : k === 4 ? state.finish.lamp ? has(4, .7) ? 1 : .35 : 0 : 0
  bay.unit.mech.outline = build > 0 && (!building || k === 5 || k === 4 && state.finish.ink && t > 4.42)
  KIT.uSpread.value += ((building ? 0 : state.spread) - KIT.uSpread.value) * (calm ? 1 : ease * 1.2 > 1 ? 1 : ease * 1.2)
  const want = {full: [0, 0, 0], xray: [1, 1, .85], frame: [1, 0, 0], bones: [1, .5, 1]}[view]
  const first = building && k === 0, second = building && k === 1
  shell += (want[0] - shell) * ease; if (Math.abs(shell - want[0]) < .01) shell = want[0]
  glow += ((first ? part(t, .35, .8) * .8 : second ? .8 * (1 - part(t, 1.5, 2)) : want[1]) - glow) * ease
  bones = first ? 1 : second ? 1 - part(t, 1.1, 1.8) : building && k < 5 ? 0 : bones + (want[2] - bones) * ease
  KIT.uShell.value = shell
  glass.uniforms.uGlass.value = glow
  bay.bones.fade = bones
  bay.bones.grown = first ? part(t, 0, .8) : 1
  bay.bones.picked = building && k === 5 && state.manual ? state.joint : ''
  for (const w of bay.wire) w.visible = building && state.wire && (k === 1 || k === 2)
  KIT.uHover.value = state.hover
  KIT.uPick.value = state.pick
}

function live() {
  const {t} = state, k = step()
  if (state.tab === 'build') {
    footer.classList.toggle('playing', state.playing)
    const play = $('.play', footer), word = state.playing ? 'Pause' : state.t >= END ? 'Watch again' : 'Play'
    if (play && play.textContent !== word) play.textContent = word
    $$('ol button', footer).forEach((b, i) => { b.firstChild.style.transform = `scaleX(${part(t, i, i + 1)})`; b.toggleAttribute('aria-current', i === k) })
    const bar = $('[data-range=t]', footer)
    if (bar && document.activeElement !== bar) bar.value = t
    if (state.pick < 0 && (k === 1 || k === 2)) {
      const list = bay.parts.filter(p => p.layer === (k === 1 ? 'frame' : 'armour')), n = Math.min(list.length, Math.ceil(k === 1 ? part(t, 1, 1.9) * list.length : part(t, 2, 2.92) * list.length))
      $('[data-live=n]', panel).textContent = n
      $('[data-live=now]', panel).textContent = n ? title(list[n - 1]) : ''
    }
  }
  // The sliders follow the move, so the joint angles can be read while it runs
  if (state.tab === 'build' && k === 5 && !state.manual) {
    turn.copy(bay.unit.mech.bones[state.joint].rotation).reorder('YXZ')
    for (const s of $$('[data-axis]', panel)) { const a = Math.round([turn.x, turn.y, turn.z][s.dataset.axis] * 180 / Math.PI); s.value = a; s.nextElementSibling.textContent = `${a}°` }
  }
  if ($('.paint', panel)) sheet.draw(state.tab === 'build' && k === 3 && state.pick < 0 ? soft(part(t, 3, 3.9)) : 1, state.pick >= 0 ? state.pick : state.hover)
  placeLabels(state.tab === 'build' && k === 0 && state.names && state.pick < 0)
}

function frame(now) {
  requestAnimationFrame(frame)
  const ms = now - last, dt = Math.min(.05, ms / 1000)
  last = now
  if (document.hidden || !ready) return
  compose(dt)
  bay.frame(dt)
  live()
  if (pointer && !fingers.size && ++beat % 8 === 0) hover(pointer.x, pointer.y)       // The robot moves under a still pointer
  if (ms < 200) bay.watch(ms)
}

// ------------------------------------------------------------------ hands
const fingers = new Map()
let drag = 0, spread = 0, asking = false
const free = () => { if (bay.turning) { bay.turning = false; $('[data-do=turn]')?.setAttribute('aria-pressed', false) } }
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, {x: e.clientX, y: e.clientY, button: e.button}); drag = fingers.size > 1 ? 99 : 0; spread = 0; tip.hidden = true })
canvas.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId)
  if (!p) { if (e.pointerType !== 'touch') hover(e.clientX, e.clientY); return }
  const dx = e.clientX - p.x, dy = e.clientY - p.y
  p.x = e.clientX; p.y = e.clientY
  drag += Math.abs(dx) + Math.abs(dy)
  if (drag < 5) return
  free()
  if (fingers.size > 1) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y)
    if (spread) bay.zoomBy(spread / d)
    spread = d
    bay.pan(dx / 2, dy / 2)
  } else if (p.button === 2 || e.shiftKey) bay.pan(dx, dy)
  else bay.orbit(dx, dy)
})
const lift = async e => {
  const p = fingers.get(e.pointerId)
  fingers.delete(e.pointerId); spread = 0
  if (!p || e.type === 'pointercancel' || drag >= 5 || p.button) return
  const n = visible(await bay.find(e.clientX, e.clientY))
  if (n >= 0) pickPart(n)
  else if (state.pick >= 0) pickPart(-1)
}
const visible = n => n >= 0 && n < bay.parts.length ? n : -1
canvas.addEventListener('pointerup', lift)
canvas.addEventListener('pointercancel', lift)
canvas.addEventListener('pointerleave', () => { pointer = null; state.hover = -1; tip.hidden = true })
canvas.addEventListener('contextmenu', e => e.preventDefault())
canvas.addEventListener('wheel', e => { e.preventDefault(); bay.zoomBy(Math.exp(e.deltaY * (e.deltaMode ? .03 : .0011))) }, {passive: false})

let pointer = null, beat = 0
async function hover(x, y) {
  pointer = {x, y}
  if (asking) return
  asking = true
  const n = visible(await bay.find(x, y))
  asking = false
  if (fingers.size || !pointer) return
  state.hover = n
  tip.hidden = n < 0
  if (n < 0) return
  tip.textContent = title(bay.parts[n])
  tip.style.transform = `translate(${Math.min(x + 16, innerWidth - tip.offsetWidth - 8)}px,${Math.max(8, y - 34)}px)`
}
panel.addEventListener('pointermove', e => {
  if (!e.target.matches('.paint')) return
  const r = e.target.getBoundingClientRect()
  if (state.pick < 0) state.hover = sheet.find((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  tip.hidden = state.hover < 0
  if (state.hover >= 0) { tip.textContent = title(bay.parts[state.hover]); tip.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)}px,${e.clientY - 34}px)` }
})
panel.addEventListener('pointerout', e => { if (e.target.matches('.paint')) { state.hover = -1; tip.hidden = true } })

document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b || !ready) return
  const d = b.dataset
  if (d.tab) open(d.tab)
  else if (d.unit) choose(d.unit)
  else if (d.shot) { free(); bay.aim(d.shot); fillUnits() }
  else if (d.motion) setMotion(d.motion)
  else if (d.view) { state.view[state.tab] = d.view; for (const o of $$('[data-view]')) o.setAttribute('aria-pressed', o === b) }
  else if (d.step) { seek(+d.step + .001, true); if (+d.step === 5) { state.motion = 'walk'; fillPanel() } }
  else if (d.do === 'turn') { bay.turning = !bay.turning; b.setAttribute('aria-pressed', bay.turning) }
  else if (d.do === 'play') state.t >= END ? seek(0, true) : state.playing = !state.playing
  else if (d.do === 'drop') pickPart(-1)
  else if (d.do === 'reset') { state.manual = null; state.motion = 'stand'; fillPanel() }
  else if (b.id === 'fight') {
    const s = saved()
    try { localStorage.setItem(SAVE, JSON.stringify({...s, pick: {...s.pick, unit: state.unit}})) } catch { /* The game then opens with its usual robot */ }
    location.href = '../?select'
  }
})
document.addEventListener('input', e => {
  const {range, axis, tick} = e.target.dataset, value = +e.target.value
  if (range === 't') seek(value, false)
  else if (range === 'spread') { state.spread = value; if (value > 0 && bay.closeup === 'full') bay.want.dist = bay.fit([21.5 + value * 5, 15 + value * 7]) }
  else if (range === 'speed') { state.speed = value; e.target.nextElementSibling.textContent = `${value.toFixed(2)}×` }
  else if (axis) {
    state.manual ||= hold()
    state.playing = false
    const now = [...(state.manual[state.joint] || [0, 0, 0])]
    now[axis] = value
    state.manual = {...state.manual, [state.joint]: now}
    e.target.nextElementSibling.textContent = `${value}°`
    $('[data-do=reset]').disabled = false
    for (const b of $$('.moves button')) b.setAttribute('aria-pressed', false)
  } else if (tick === 'names' || tick === 'wire') state[tick] = e.target.checked
  else if (tick) { state.finish[tick] = e.target.checked; if (state.t < 4.95) seek(4.95, false); state.playing = false }
  else if (e.target.matches('.joint select')) { state.joint = e.target.value; state.manual ||= hold(); state.playing = false; fillPanel(); $('.joint select').focus() }
})
/** The pose the robot is in right now, as angles to start from. */
function hold() {
  const out = {}, {bones} = bay.unit.mech, e = {}
  for (const n of Object.keys(LIMITS)) if (bones[n]) { const r = bones[n].rotation.clone().reorder('YXZ'); out[n] = [r.x, r.y, r.z].map((a, i) => clamp(Math.round(a * 180 / Math.PI), ...LIMITS[n][i])) }
  return out
}

document.addEventListener('keydown', e => {
  if (!ready || e.ctrlKey || e.metaKey || e.altKey) return
  const field = e.target.matches('input,select'), radio = e.target.closest?.('.units')
  if (radio && e.key.startsWith('Arrow')) {
    e.preventDefault()
    const n = UNIT_IDS.length, next = UNIT_IDS[(UNIT_IDS.indexOf(state.unit) + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : n - 1)) % n]
    choose(next); $(`[data-unit=${next}]`).focus()
  } else if (e.key === 'Escape' && state.pick >= 0) pickPart(-1)
  else if (field) return
  else if (e.target === canvas || e.target === body) {
    const move = {ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, 22], ArrowDown: [0, -22]}[e.key]
    if (move) { e.preventDefault(); free(); bay.orbit(...move) }
    else if (e.key === '+' || e.key === '=') bay.zoomBy(.88)
    else if (e.key === '-') bay.zoomBy(1.14)
    else if (e.key === ' ' && state.tab === 'build') { e.preventDefault(); $('.play').click() }
  }
})
addEventListener('resize', () => { if (ready) { bay.resize(); measure() } })

async function boot() {
  try { bay = new Bay(canvas, {touch, calm}) } catch (error) {
    console.error(error)
    $('.load').innerHTML = '<b>The hangar needs WebGL 2. Please try a current browser with graphics acceleration switched on.</b>'
    return
  }
  $('.units').innerHTML = UNIT_IDS.map(id => `<button role="radio" data-unit="${id}" style="--c:${UNITS[id].color}"><span class="face"></span><span><small>${UNITS[id].code}</small><b>${UNITS[id].name}</b></span></button>`).join('')
  $('.shots').innerHTML = Object.entries(SHOTS).map(([id, s]) => `<button data-shot="${id}" aria-pressed="${id === 'full'}">${s.name}</button>`).join('')
  bay.resize()
  let n = 0
  await Promise.all(UNIT_IDS.map(async id => { await bay.load(id); $('.load s').style.transform = `scaleX(${++n / UNIT_IDS.length})` }))
  body.dataset.screen = 'hangar'
  bay.put(state.unit)
  const tab = state.tab
  choose(state.unit)
  open(tab)
  bay.aim('full', true)
  ready = true
  last = performance.now()
  requestAnimationFrame(frame)
}
boot().catch(error => { console.error(error); $('.load').innerHTML = '<b>The robots could not be loaded. Please reload the page.</b>' })

// A handle for tests
globalThis.hangar = {get bay() { return bay }, get ready() { return ready }, state, seek, choose, open, setMotion, pickPart, KIT}
