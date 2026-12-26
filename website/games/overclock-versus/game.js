// Menus, the match flow and the main loop.
import {View} from './view.js'
import {World, STEP, IDLE} from './sim.js'
import {UNITS, UNIT_IDS, DRIVES, LEVELS, STAGES, PILOTS, arcade, stageBlocks} from './config.js'
import {Hud, face} from './hud.js'
import {Input} from './input.js'
import {Sound} from './audio.js'
import {help} from './help.js'

const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)]
const body = document.body, SAVE = 'overclock-versus'
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches
const any = list => list[Math.floor(Math.random() * list.length)]
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const canvas = $('#game'), box = $('#box')
const sound = new Sound(), hud = new Hud(sound), input = new Input(canvas, $('#pads'))
let view, world = null, match = null, screen = 'load', last = 0, spare = 0, paused = false

let saved = {}
try { saved = JSON.parse(localStorage.getItem(SAVE)) || {} } catch { /* Private windows start fresh */ }
const pick = {mode: 'arcade', unit: 'in01', mate: 'ts03', drive: 'blade', level: 'normal', foe1: 'am07', foe2: 'nv09', stage: 'citadel', dummy: 'stand', ...saved.pick}
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify({pick, best: saved.best})) } catch { /* Nothing is kept then */ } }

body.dataset.device = input.device

// ------------------------------------------------------------------ screens
function go(name) {
  screen = name
  body.dataset.screen = name
  input.active = name === 'battle'
  input.reset()
  const first = {title: `[data-mode="${pick.mode}"]`, select: '.roster [aria-checked="true"]', result: '.result .go'}[name]
  if (first && !touch) $(first)?.focus({preventScroll: true})
}

function title() {
  world = null
  sound.play('title')
  view.show('citadel', [
    {id: 'nv09', pos: {x: -31, y: 0, z: -106}, yaw: .16}, {id: 'in01', pos: {x: -10, y: 0, z: -96}, yaw: .05},
    {id: 'am07', pos: {x: 11, y: 0, z: -96}, yaw: -.08, state: 'win'}, {id: 'ts03', pos: {x: 31, y: 0, z: -106}, yaw: -.18},
  ], {yaw: .06, sway: .28, spin: .22, r: 70, h: 5, look: 18, x: 0, z: -100, side: 0, tall: 1, wide: 62})
  go('title')
}

/** The unit on the lift. */
function platform() {
  view.show('hangar', [{id: pick.unit}], {yaw: .5, spin: .2, r: 44, h: 8.5, look: 9.8, side: -.03, tall: 1.95, drop: .055})
}

const names = ids => ids.map(id => [id, UNITS[id].name, `${UNITS[id].cost}`])
const OPTIONS = {
  mate: {label: 'Partner', list: () => [...names(UNIT_IDS), ...(pick.mode === 'free' ? [['none', 'Nobody', '1 on 1']] : [])]},
  drive: {label: 'Overclock type', list: () => Object.entries(DRIVES).map(([id, d]) => [id, d.name, d.text])},
  level: {label: 'Difficulty', list: () => Object.entries(LEVELS).map(([id, l]) => [id, l.name, ''])},
  foe1: {label: () => pick.mode === 'training' ? 'Target' : 'Opponent 1', list: () => names(UNIT_IDS)},
  foe2: {label: 'Opponent 2', list: () => names(UNIT_IDS)},
  stage: {label: 'Stage', list: () => Object.entries(STAGES).map(([id, s]) => [id, s.name, s.place])},
  dummy: {label: 'Target behaviour', list: () => [['stand', 'Stands still', ''], ['guard', 'Holds the shield', ''], ['dodge', 'Side steps', ''], ['fight', 'Fights back', '']]},
}
const rows = () => pick.mode === 'arcade' ? ['mate', 'drive', 'level'] : pick.mode === 'training' ? ['foe1', 'dummy', 'drive', 'stage'] : ['mate', 'foe1', ...(pick.mate === 'none' ? [] : ['foe2']), 'drive', 'level', 'stage']

function select(mode) {
  pick.mode = mode
  if (mode !== 'free' && pick.mate === 'none') pick.mate = 'ts03'
  $('.roster').innerHTML = UNIT_IDS.map(id => { const u = UNITS[id]; return `<button role="radio" data-unit="${id}" style="--c:${u.color}"><span class="face"></span><p><small>${u.code} · ${u.brand}</small><b>${u.name}</b></p><strong>${u.cost}</strong></button>` }).join('')
  for (const b of $$('.roster button')) face($('.face', b), UNITS[b.dataset.unit].pilot, 'neutral')
  fill()
  platform()
  go('select')
}

function fill() {
  const u = UNITS[pick.unit]
  for (const b of $$('.roster button')) { const on = b.dataset.unit === pick.unit; b.setAttribute('aria-checked', on); face($('.face', b), UNITS[b.dataset.unit].pilot, on ? 'smug' : 'neutral') }
  const chain = m => m.hits ? m.hits.length : m.length
  $('.sheet').style.setProperty('--c', u.color)
  $('.sheet').innerHTML = `<small>${u.role}</small><h2>${u.name}</h2><p>${u.blurb}</p>
    <div class="stats">${Object.entries(u.stats).map(([k, v]) => `<span>${k}</span><i style="--v:${v}" aria-label="${v} of 5"></i>`).join('')}</div>
    <dl><dt>Shoot</dt><dd>${u.main.name}<small>×${u.main.ammo}</small></dd><dt>Sub</dt><dd>${u.sub.name}<small>×${u.sub.ammo}</small></dd><dt>Special</dt><dd>${u.shot.name}<small>×${u.shot.ammo}</small></dd>
    <dt>Melee</dt><dd>${chain(u.melee.neutral)}-hit chain<small>side ${chain(u.melee.side)}</small></dd><dt>Rush</dt><dd>${u.rush.name}</dd><dt>Finisher</dt><dd class="fin">${u.burst.name}</dd></dl><a href="hangar/?unit=${u.id}">Look it over in the hangar</a>`
  $('.opts').innerHTML = rows().map(k => {
    const o = OPTIONS[k], list = o.list(), now = list.find(([id]) => id === pick[k]) || list[0], label = typeof o.label === 'function' ? o.label() : o.label
    pick[k] = now[0]
    return `<div class="opt" data-k="${k}"><small id="l-${k}">${label}</small><button type="button" data-step="-1" aria-label="Previous ${label.toLowerCase()}">‹</button><output aria-labelledby="l-${k}"><b>${now[1]}</b></output><button type="button" data-step="1" aria-label="Next ${label.toLowerCase()}">›</button></div>`
  }).join('')
  const note = {arcade: 'Start arcade', free: 'Launch', training: 'Start training'}[pick.mode]
  $('.launch b').textContent = note
  store()
}

// ------------------------------------------------------------------ match
function launch() {
  const order = Object.keys(LEVELS), base = order.indexOf(pick.level)
  if (pick.mode === 'arcade') {
    const rounds = arcade(pick.unit)
    match = {mode: 'arcade', round: 0, rounds: rounds.map(r => ({...r, level: order[Math.max(0, Math.min(2, r.level + base - 1))]})), total: {dmg: 0, kills: 0, deaths: 0, time: 0}, retries: 0}
  } else if (pick.mode === 'free') match = {mode: 'free', round: 0, rounds: [{stage: pick.stage, foes: pick.mate === 'none' ? [pick.foe1] : [pick.foe1, pick.foe2], level: pick.level}]}
  else match = {mode: 'training', round: 0, rounds: [{stage: pick.stage, foes: [pick.foe1], level: 'normal'}]}
  match.mode === 'training' ? battle() : versus()
}

function versus() {
  const r = match.rounds[match.round], me = UNITS[pick.unit], solo = match.mode === 'free' && pick.mate === 'none'
  const card = (id, talk) => { const u = UNITS[id], p = PILOTS[u.pilot]; return `<article style="--c:${u.color}"><div class="face" data-p="${u.pilot}" data-m="vs"></div><p><small>${p.title}</small><b>${u.name}</b>${talk ? `<q>${talk}</q>` : ''}</p></article>` }
  const foe = UNITS[r.foes[0]]
  $('.versus .ally').innerHTML = card(me.id, PILOTS[me.pilot].lines.vs[foe.pilot]) + (solo ? '' : card(pick.mate))
  $('.versus .foe').innerHTML = card(foe.id, PILOTS[foe.pilot].lines.vs[me.pilot]) + r.foes.slice(1).map(id => card(id)).join('')
  for (const f of $$('.versus .face')) face(f, f.dataset.p, f.dataset.m)
  $('.versus .where').innerHTML = `<small>${match.mode === 'arcade' ? r.boss ? 'Final round · Colossus' : `Round ${match.round + 1} of ${match.rounds.length}` : 'Free battle'}</small><b>${STAGES[r.stage].name}</b><span>${STAGES[r.stage].place}</span>`
  go('versus')
  sound.play(null)
  sound.hit('go', .8)
  clearTimeout(match.wait)
  match.wait = setTimeout(() => { if (screen === 'versus') battle() }, 4600)
}

function battle() {
  clearTimeout(match.wait)
  const r = match.rounds[match.round], training = match.mode === 'training'
  const solo = training || match.mode === 'free' && pick.mate === 'none'
  const fighters = [{unit: pick.unit, team: 0, human: true, drive: pick.drive}]
  if (!solo) fighters.push({unit: pick.mate, team: 0, level: LEVELS[pick.level === 'easy' ? 'normal' : pick.level], drive: any(Object.keys(DRIVES))})
  for (const id of r.foes) fighters.push({unit: id, team: 1, level: LEVELS[r.level], drive: any(Object.keys(DRIVES)), boss: r.boss, human: training && pick.dummy !== 'fight'})
  world = new World({fighters, blocks: stageBlocks(r.stage), seed: Math.random() * 1e9 | 0, time: r.boss ? 270 : undefined, training})
  view.battle(r.stage, world, 0)
  hud.start(world, 0)
  match.intro = training ? .4 : 2.3
  match.ending = 0
  match.sky = world.fighters[0].yaw
  spare = 0
  drill(training)
  sound.play(r.stage)
  go('battle')
  if (!training) { hud.banner('Stand by', STAGES[r.stage].name, '', 1500); hud.say(world.fighters[0], 'start', 3) }
}

/** Training shows what to try next and ticks it off. */
const DRILLS = [
  ['dash', 'Boost dash', {keys: 'Shift, or Space twice', pad: 'A twice', touch: 'Jump twice'}],
  ['step', 'Side step out of a homing shot', {keys: 'Tap A or D twice', pad: 'Flick the stick twice', touch: 'Flick the stick twice'}],
  ['fire', 'Shoot while the lock is red', {keys: 'J or left click', pad: 'X', touch: 'Shoot'}],
  ['swing', 'Run a melee chain', {keys: 'K or right click, again on each hit', pad: 'Y on each hit', touch: 'Melee on each hit'}],
  ['guard', 'Block with the shield', {keys: 'Hold Q', pad: 'Hold LT', touch: 'Guard'}],
  ['burst', 'Overclock', {keys: 'E', pad: 'R3', touch: 'Overclock'}],
  ['super', 'Finisher while overclocked', {keys: 'E again', pad: 'R3 again', touch: 'Overclock again'}],
]
function drill(on, done) {
  const el = $('.drill')
  if (done) {
    const row = $(`[data-d="${done}"]`, el)
    if (row && !row.classList.contains('ok')) { row.classList.add('ok'); sound.hit('ready', .5); if (!$('li:not(.ok)', el)) hud.banner('Certified', 'You know every tool. Try Arcade.', 'good', 2600) }
    return
  }
  el.hidden = !on
  if (on) el.innerHTML = `<b>Pilot check</b><ul>${DRILLS.map(([d, text, keys]) => `<li data-d="${d}">${text}<small>${keys[input.device]}</small></li>`).join('')}</ul>`
}

function handle(e) {
  view.event(e)
  hud.event(e)
  const me = world.fighters[0], f = e.f
  if (match.mode === 'training' && (f === me && DRILLS.some(([d]) => d === e.type)) && (e.type !== 'fire' || me.locked())) drill(true, e.type === 'guard' ? 'guard' : e.type)
  // Sound comes from where it happens
  const at = e.at || e.from || f?.pos || e.block || e.v || me.pos
  const near = f === me || e.by === me ? 1 : Math.max(.1, 1 - Math.hypot(at.x - me.pos.x, at.z - me.pos.z) / 210)
  const s = view.project({x: at.x, y: at.y ?? 8, z: at.z}), pan = s.front ? (s.x / view.width - .5) * 1.4 : 0
  const play = (name, k = 1) => sound.hit(name, near * k, pan)
  switch (e.type) {
    case 'fire': play(e.w.sound === 'deploy' ? 'beam' : e.w.sound); break
    case 'aim': if (e.w.wind > .4) play('charge', .8); break
    case 'laser': play('hyper'); break
    case 'dragon': play('hyper'); play('boom', .6); break
    case 'strike': play('litho', .7); play('impact', .6); break
    case 'quake': case 'collapse': play('crash'); break
    case 'hit': play(e.source === 'melee' ? 'cut' : e.dmg > 60 ? 'impact' : 'rail', e.source === 'melee' ? 1 : .9); break
    case 'destroy': play('boom'); break
    case 'swing': play(['in01', 'ts03'].includes(f.unit.id) ? 'saber' : 'swing', .8); break
    case 'rush': play('dash', .9); break
    case 'arrive': play('crash', .7); break
    case 'super': play('charge'); play('burst', .8); break
    case 'overheat': case 'empty': case 'swap': if (f === me) sound.hit(e.type === 'swap' ? 'lock' : e.type, .8); break
    case 'land': play('land', Math.min(1, e.speed / 40)); break
    case 'dash': case 'step': case 'jump': case 'guard': case 'clash': case 'burst': case 'deploy': play(e.type); break
    case 'riposte': play('clash'); break
    case 'over': finish(); break
  }
}

function finish() {
  match.ending = .001
  const won = world.over.winner === 0
  const r = match.rounds[match.round], last = match.mode === 'arcade' && match.round === match.rounds.length - 1
  hud.banner(won ? 'Victory' : world.over.winner < 0 ? 'Draw' : 'Defeat', world.over.reason === 'time' ? 'Time up' : won ? r.boss ? 'Colossus destroyed' : 'Enemy team cost spent' : 'Team cost spent', (won ? 'good' : 'bad') + ' big', 2900)
  sound.play(null)
  match.won = won
  match.cleared = won && last
}

function results() {
  const f = world.fighters, won = match.won, team = won ? 0 : world.over.winner === 1 ? 1 : 0
  const star = won ? f[0] : f.filter(o => o.team === team).sort((a, b) => b.score.dmg - a.score.dmg)[0]
  for (const o of f) if (o !== star && Math.hypot(o.pos.x - star.pos.x, o.pos.z - star.pos.z) < 40) o.state = 'dead'
  view.celebrate(star, view.camera.aspect > 1.2 ? -.26 : 0)
  sound.hit(won ? 'win' : 'lose', .9)
  sound.play('title')
  const s = f[0].score, spent = world.clock
  if (match.mode === 'arcade' && won) { const t = match.total; t.dmg += s.dmg; t.kills += s.kills; t.deaths += s.deaths; t.time += spent }
  const points = s.dmg * 1.1 + s.kills * 260 - s.deaths * 330 + (won ? 700 : 0) + Math.max(0, 120 - spent) * 4
  const grade = points > 2300 ? 'S' : points > 1700 ? 'A' : points > 1000 ? 'B' : 'C'
  const all = match.total, pilot = PILOTS[star.unit.pilot]
  let head = won ? 'Victory' : world.over.winner < 0 ? 'Draw' : 'Defeat', extra = ''
  if (match.cleared) {
    head = 'Arcade clear'
    const best = saved.best?.[pick.level], record = !best || all.time < best.time
    if (record) { saved.best = {...saved.best, [pick.level]: {time: all.time, unit: pick.unit}}; store() }
    extra = `<div class="clear"><span>Total time <b>${time(all.time)}</b></span><span>Frames destroyed <b>${all.kills}</b></span><span>Frames lost <b>${all.deaths}</b></span><span>Continues <b>${match.retries}</b></span><em>${record ? `New best time on ${LEVELS[pick.level].name}` : `Best time on ${LEVELS[pick.level].name} ${time(best.time)}`}</em></div>`
  }
  const next = match.mode === 'arcade' && won && !match.cleared
  $('.score').style.setProperty('--c', star.unit.color)
  $('.score').innerHTML = `<small>${match.mode === 'arcade' ? `Round ${match.round + 1} of ${match.rounds.length}` : 'Free battle'} · ${time(spent)}</small><h2>${head}</h2>
    <blockquote><div class="face"></div><p><b>${pilot.name}</b>${pilot.lines.win}</p></blockquote>
    <div class="grade"><b>${grade}</b><span>Your grade</span></div>
    <table><thead><tr><th scope="col">Frame</th><th scope="col">Damage</th><th scope="col">Destroyed</th><th scope="col">Lost</th></tr></thead><tbody>${f.map((o, i) => `<tr class="${o.team ? 'foe' : 'ally'}"><th scope="row">${o.unit.name}${i ? '' : ' <i>you</i>'}</th><td>${o.score.dmg}</td><td>${o.score.kills}</td><td>${o.score.deaths}</td></tr>`).join('')}</tbody></table>${extra}
    <div class="buttons">${next ? '<button class="go" data-next="next"><b>Next battle</b></button>' : match.cleared ? '<button class="go" data-next="title"><b>Finish</b></button>' : `<button class="go" data-next="again"><b>${match.mode === 'arcade' ? 'Continue' : 'Rematch'}</b></button>`}<button data-next="select">Change frame</button><button data-next="title">Main menu</button></div>`
  face($('.score .face'), star.unit.pilot, 'win')
  match.ending = 0
  go('result')
}

function next(what) {
  if (what === 'next') { match.round++; versus() }
  else if (what === 'again') { if (match.mode === 'arcade') match.retries++; versus() }
  else if (what === 'select') { sound.play('title'); select(pick.mode) }
  else title()
}

// ------------------------------------------------------------------ dialogs
function show(html, kind = '') {
  $('.content', box).innerHTML = html
  box.className = kind
  if (!box.open) box.showModal()
  input.reset()
  input.active = false
}
function pause() {
  if (screen !== 'battle' || paused || match.ending) return
  paused = true
  sound.duck(true)
  show(`<h2>Paused</h2><div class="menu"><button class="go" data-pause="resume"><b>Resume</b></button><button data-pause="help">How to play</button><button data-pause="restart">Restart battle</button><button data-pause="select">Change frame</button><button data-pause="title">Main menu</button></div>`, 'small')
  $('[data-pause=resume]', box).focus()
}
function closed() {
  sound.duck(false)
  if (screen === 'battle') { paused = false; input.reset(); input.active = true; last = performance.now() }
}

box.addEventListener('close', closed)
$('.close', box).onclick = () => box.close()
box.addEventListener('click', e => {
  if (e.target === box) return box.close()
  const what = e.target.closest('[data-pause]')?.dataset.pause
  if (!what) return
  sound.hit('pick', .7)
  if (what === 'help') return show(help(input.device, UNITS[pick.unit]), 'wide')
  box.close()
  if (what === 'restart') battle()
  else if (what !== 'resume') { sound.play('title'); what === 'select' ? select(pick.mode) : title() }
})
$('#help').onclick = () => { if (screen === 'battle') pause(); show(help(input.device, UNITS[pick.unit]), 'wide') }
$('#pause').onclick = pause
const loud = () => { $('#sound').setAttribute('aria-pressed', sound.on); $('#sound').setAttribute('aria-label', sound.on ? 'Sound on' : 'Sound off') }
$('#sound').onclick = () => { sound.start(); sound.toggle(); loud() }
loud()

$('.title nav').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) { sound.hit('pick'); select(b.dataset.mode) } }
$('.roster').onclick = e => { const b = e.target.closest('[data-unit]'); if (b && b.dataset.unit !== pick.unit) { if (pick.mate === b.dataset.unit) pick.mate = pick.unit; pick.unit = b.dataset.unit; sound.hit('pick', .7); fill(); platform() } }
$('.setup').onsubmit = e => e.preventDefault()
$('.setup').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.classList.contains('back')) { sound.hit('move'); title() }
  else if (b.classList.contains('launch')) { sound.hit('go', .8); launch() }
  else {
    const k = b.closest('.opt').dataset.k, list = OPTIONS[k].list().map(o => o[0]), dir = +b.dataset.step
    pick[k] = list[(list.indexOf(pick[k]) + dir + list.length) % list.length]
    sound.hit('move')
    fill()
    $(`.opt[data-k="${k}"] [data-step="${dir}"]`)?.focus()
  }
}
$('.versus').onclick = () => { if (screen === 'versus') battle() }
$('.result').onclick = e => { const b = e.target.closest('[data-next]'); if (b) { sound.hit('pick', .7); next(b.dataset.next) } }
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.start(), {capture: true})
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.pause(true) } else sound.pause(false) })
addEventListener('resize', () => view?.resize())
new MutationObserver(() => { hud.labels(); if (match?.mode === 'training' && screen === 'battle') for (const [d, , keys] of DRILLS) { const s = $(`[data-d="${d}"] small`); if (s) s.textContent = keys[input.device] } }).observe(body, {attributes: true, attributeFilter: ['data-device']})

/** Arrow keys and the gamepad walk to the nearest button in that direction. */
input.menu = act => {
  sound.start()
  if (act === 'pause' || act === 'back') {
    if (box.open) return act === 'back' && input.device !== 'pad' ? undefined : box.close()     // Escape closes dialogs by itself
    if (screen === 'battle') return pause()
    if (act === 'back' && screen === 'select') return title()
    return
  }
  const now = document.activeElement
  if (act === 'ok') { if (screen === 'versus') return battle(); return now && now !== body ? now.click() : null }
  const room = box.open ? box : $(`main.${screen}`)
  if (!room) return
  const all = $$('button,summary,a', room).filter(b => b.offsetParent && b !== now), from = now && room.contains(now) ? now.getBoundingClientRect() : null
  if (!from) return all[0]?.focus()
  const [dx, dy] = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[act], cx = from.x + from.width / 2, cy = from.y + from.height / 2
  let best = null
  for (const b of all) {
    const r = b.getBoundingClientRect(), x = r.x + r.width / 2 - cx, y = r.y + r.height / 2 - cy, along = x * dx + y * dy, across = Math.abs(x * dy) + Math.abs(y * dx)
    if (along > 4 && (!best || along + across * 2.2 < best.d)) best = {b, d: along + across * 2.2}
  }
  if (best) { best.b.focus(); sound.hit('move', .6) }
}

// ------------------------------------------------------------------ loop
function dummy(i) {
  if (match.mode !== 'training' || pick.dummy === 'fight') return {}
  const f = world.fighters[1]
  f.boost = Math.max(f.boost, 40)
  if (pick.dummy === 'guard') return {1: {...IDLE, guard: true}}
  if (pick.dummy === 'dodge' && i % 80 === 0) return {1: {...IDLE, step: {x: i % 160 ? 1 : -1, y: 0}}}
  return {}
}

let ticks = 0
function tick() {
  const me = world.fighters[0]
  view.before()
  if (match.mode === 'training' && !me.bursting) me.ex = Math.max(me.ex, Math.min(100, me.ex + STEP * 25))
  world.step({...dummy(ticks++), 0: match.ending ? IDLE : input.read(view.yaw)})
  for (const e of world.events) handle(e)
  world.events.length = 0
}

function frame(now) {
  requestAnimationFrame(frame)
  const ms = now - last
  last = now
  const dt = Math.min(.05, ms / 1000)
  input.poll()
  if (document.hidden || paused) return
  let shown = dt, k = 1
  if (screen === 'battle' && world) {
    if (match.intro > 0) {
      match.intro -= dt
      view.finale ||= {x: world.fighters[0].pos.x, y: 0, z: world.fighters[0].pos.z, yaw: match.sky + .35, r: 32, h: 6, look: 10.5, t: 0}
      input.edge = {}
      if (match.intro <= 0) { view.finale = null; view.snap = true; if (match.mode !== 'training') { hud.banner('Engage', '', 'good', 900); sound.hit('go') } }
    } else {
      // The final blow plays in slow motion
      const speed = match.ending ? match.ending < 1.5 ? .22 : .8 : view.me.f.freeze > .2 ? .5 : 1
      shown = dt * speed
      spare += shown
      while (spare >= STEP) { tick(); spare -= STEP }
      k = spare / STEP
      if (match.ending) { match.ending += dt; if (match.ending > 3.2) results() }
    }
    body.classList.toggle('intro', match.intro > 0)
    if (screen === 'battle') hud.frame(view, dt)
  }
  view.frame(shown, k)
  if (ms < 200) view.watch(ms)
}

async function boot() {
  try { view = new View(canvas, {touch, calm}) } catch (error) {
    console.error(error)
    $('.load').innerHTML = '<b>This game needs WebGL 2. Please try a current browser with graphics acceleration switched on.</b>'
    return
  }
  view.resize()
  const bar = $('.load s')
  let n = 0
  await Promise.all(UNIT_IDS.map(async id => { await view.load([id]); bar.style.transform = `scaleX(${++n / UNIT_IDS.length})` }))
  for (const p of Object.keys(PILOTS)) new Image().src = `assets/${p}.webp`
  if (new URLSearchParams(location.search).has('select')) select(pick.mode); else title()        // From the hangar straight to the frame it showed
  last = performance.now()
  requestAnimationFrame(frame)
}
boot().catch(error => { console.error(error); $('.load').innerHTML = '<b>The frames could not be loaded. Please reload the page.</b>' })

// A handle for tests and for the curious
globalThis.overclock = {get view() { return view }, get world() { return world }, get match() { return match }, get screen() { return screen }, pick, input, sound, launch, battle, select, title, results, finish}
