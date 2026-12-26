// Main game controller: ties together AerialSim, Three.js World, ArcadeAudio,
// keyboard/mouse/touch controls, pilot expression portraits and dialogs.

import {DIFFICULTIES, PILOTS, STAGES} from './config.js'
import {ArcadeAudio} from './audio.js'
import {AerialSim} from './sim.js'
import {createWorld} from './world.js'
import {lerp} from './math.js'
import {showHelp} from './help.js'

const $ = s => document.querySelector(s)
const body = document.body
const dialog = $('dialog')

const audio = new ArcadeAudio()
let world = null
let sim = null
let autopilot = null
let state = 'menu' // 'menu' | 'play' | 'paused' | 'results'
let selectedPilot = 0
let startStage = 0
let difficulty = DIFFICULTIES[1]
let characterBase = '../../characters/'
let lastTime = performance.now()
let bannerTimer = 0
let toastTimer = 0
let radioTimer = 0
let slowMotion = 0
let currentMood = 'focus'

const isTouch = matchMedia('(pointer:coarse), (max-width:780px)').matches
if (isTouch) body.classList.add('touch')

// Populate stage selector
const stageSelect = $('#stageSelect')
STAGES.forEach((st, i) => {
  stageSelect.add(new Option(`${st.code} · ${st.name} (${st.style.split('·')[0].trim()})`, i))
})

// Difficulty: a row of three on the menu, remembered between visits
for (const d of DIFFICULTIES) {
  const label = document.createElement('label')
  label.title = d.about
  label.innerHTML = `<input type="radio" name="difficulty" value="${d.id}"><span>${d.name}</span>`
  label.firstChild.onchange = () => chooseDifficulty(d.id)
  $('#difficulty').append(label)
}
function chooseDifficulty(id) {
  difficulty = DIFFICULTIES.find(d => d.id === id) || DIFFICULTIES[1]
  $(`#difficulty [value=${difficulty.id}]`).checked = true
  $('#difficultyAbout').textContent = difficulty.about
  try { localStorage.setItem('aerial-combat-difficulty', difficulty.id) } catch {}
}
let saved = null
try { saved = localStorage.getItem('aerial-combat-difficulty') } catch {}
chooseDifficulty(saved)
// Scores saved before there were levels were flown on what is now Normal
const bestKey = d => 'aerial-combat-best' + (d.id === 'normal' ? '' : '-' + d.id)

const autoFireEl = $('#autoFire')
const invertPitchEl = $('#invertPitch')
autoFireEl.checked = isTouch

// Input state
const keys = new Set()
let mouseFire = false
let mouseMissile = false
let pendingMissile = false
let pendingSpecial = false
let coveredAt = 0 // When the hero picture hides the scene

// Touch stick & button state
const touchState = {id: null, x0: 0, y0: 0, dx: 0, dy: 0, fire: false, missile: false}

function setFace(el, pilotIdx, mood = 'normal') {
  const name = PILOTS[pilotIdx].name.toLowerCase()
  el.style.setProperty('--face', `url("${characterBase}${name}/expressions.png")`)
  el.style.backgroundPosition = ({
    normal: '39.6% 6.6%',
    hit: '40% 36.6%',
    good: '66.5% 95.8%',
    focus: '92% 67.2%'
  })[mood] || '39.6% 6.6%'
}

function choosePilot(idx) {
  selectedPilot = (idx + PILOTS.length) % PILOTS.length
  const p = PILOTS[selectedPilot]
  body.style.setProperty('--team', p.color)
  document.querySelectorAll('nav button').forEach((b, i) => b.setAttribute('aria-pressed', i === selectedPilot))
  $('#spec').innerHTML = `<strong>${p.code} ${p.plane}</strong><small>${p.spec} &nbsp; / &nbsp; ${p.overdriveName}</small>`
  if (world) world.selectPilot(selectedPilot)
}

function chooseStage(idx) {
  startStage = Math.max(0, Math.min(STAGES.length - 1, idx))
  const st = STAGES[startStage]
  $('#stagePreview').textContent = `${st.code} · ${st.style}`
}

stageSelect.onchange = () => chooseStage(stageSelect.selectedIndex)

function setMode(next) {
  state = body.dataset.state = next
  cinema(false)
  if (next !== 'play') {
    body.classList.remove('boosting', 'od-ready')
    audio.setEngine(false)
  }
}

function showDialog(html, dismissible = true) {
  $('#close').hidden = !dismissible
  $('#content').innerHTML = html
  if (!dialog.open) dialog.showModal()
}

function dismissDialog() {
  if (state === 'results') return
  dialog.close()
  if (state === 'paused') {
    setMode('play')
    lastTime = performance.now()
  }
}

$('#close').onclick = dismissDialog
dialog.addEventListener('cancel', e => { e.preventDefault(); dismissDialog() })

$('#sound').onclick = () => {
  audio.setEnabled(!audio.enabled)
  $('#sound').setAttribute('aria-pressed', audio.enabled)
  if (audio.enabled) audio.pickup()
}

$('#help').onclick = () => {
  showDialog('')
  showHelp($('#content'), {stage: startStage, touch: isTouch, inverted: invertPitchEl.checked})
}

$('#profile').onclick = () => {
  const p = PILOTS[selectedPilot]
  showDialog(`<h2>${p.name} • ${p.title}</h2><img alt="${p.name} character sheet" src="${characterBase}${p.name.toLowerCase()}/character_sheet.png">`)
}

function showBanner(sub, main, styleText, duration = 2.9, kind = '') {
  $('#banner').className = kind
  $('#bannerSub').textContent = sub
  $('#bannerMain').textContent = main
  $('#bannerStyle').textContent = styleText
  $('#banner').hidden = false
  bannerTimer = duration
}

function showToast(text, duration = 1.5) {
  $('#toast').textContent = text
  toastTimer = duration
}

function setRadio(mood, text, duration = 4.2) {
  currentMood = mood
  setFace($('#hudFace'), sim.pilotIdx, mood)
  $('#radioText').textContent = text
  radioTimer = duration
}

function startSortie(stageIndex = startStage) {
  audio.unlock()
  dialog.close()
  keys.clear()
  mouseFire = mouseMissile = pendingMissile = pendingSpecial = false

  sim = new AerialSim(selectedPilot, stageIndex, {invertPitch: invertPitchEl.checked, difficulty: difficulty.id})
  world.reset()
  slowMotion = 0
  $('#pilotName').textContent = `${sim.pilot.name} · ${sim.pilot.code}`
  setFace($('#hudFace'), sim.pilotIdx, 'focus')
  setMode('play')
  lastTime = performance.now()
  processSimEvents()
  syncHUD()
}

function pauseSortie() {
  if (state !== 'play' || !sim) return
  keys.clear()
  mouseFire = mouseMissile = false
  setMode('paused')
  const canSkip = sim.phase === 'stage' && sim.stageIdx < STAGES.length - 1
  showDialog(`
    <h2>Paused</h2>
    <p>${sim.stage.code} · ${sim.stage.name} (${sim.stage.style})<br>Difficulty: ${sim.difficulty.name}</p>
    <div class="btnStack">
      <button class="primary" id="resumeBtn">Resume flight</button>
      ${canSkip ? '<button class="secondary" id="skipStageBtn">Preview next stage transition →</button>' : ''}
      <button class="secondary" id="toggleAutoBtn">Auto-fire: ${autoFireEl.checked ? 'ON' : 'OFF'}</button>
      <button class="secondary" id="toggleInvertBtn">Invert Y (Stages 4–5): ${invertPitchEl.checked ? 'ON' : 'OFF'}</button>
      <button class="secondary" id="restartBtn">Restart stage</button>
      <button class="secondary" id="menuBtn">Pilot select</button>
    </div>
  `)
  $('#resumeBtn').onclick = dismissDialog
  const skipBtn = $('#skipStageBtn')
  if (skipBtn) {
    skipBtn.onclick = () => {
      sim.triggerNextTransition()
      dismissDialog()
    }
  }
  $('#toggleAutoBtn').onclick = () => {
    autoFireEl.checked = !autoFireEl.checked
    $('#toggleAutoBtn').textContent = 'Auto-fire: ' + (autoFireEl.checked ? 'ON' : 'OFF')
  }
  $('#toggleInvertBtn').onclick = () => {
    invertPitchEl.checked = !invertPitchEl.checked
    if (sim) sim.invertPitch = invertPitchEl.checked
    $('#toggleInvertBtn').textContent = 'Invert Y (Stages 4–5): ' + (invertPitchEl.checked ? 'ON' : 'OFF')
  }
  $('#restartBtn').onclick = () => startSortie(sim.stageIdx)
  $('#menuBtn').onclick = () => {
    dialog.close()
    sim = null
    setMode('menu')
    choosePilot(selectedPilot)
  }
}

$('#pause').onclick = pauseSortie
$('#start').onclick = () => startSortie(startStage)

function showResults(won) {
  setMode('results')
  let best = 0
  try {
    best = Math.max(Number(localStorage.getItem(bestKey(sim.difficulty)) || 0), sim.score)
    localStorage.setItem(bestKey(sim.difficulty), String(best))
  } catch {}

  const rank = !won ? 'B' : sim.score > 28000 ? 'S' : sim.score > 16000 ? 'A' : 'B'
  if (won) return showHero(rank, best)
  showDialog(`
    <div class="face" id="resFace"></div>
    <div class="rankBadge">RANK ${rank}</div>
    <h2>AIRCRAFT DOWN</h2>
    <p>${sim.pilot.code} ${sim.pilot.plane} · Reached ${sim.stage.code} (${sim.stage.name}) · ${sim.difficulty.name}</p>
    <p><b>Score ${sim.score.toLocaleString()}</b> &nbsp; · &nbsp; Hostiles downed ${sim.kills}<br>
    Flight time ${sim.totalTime.toFixed(1)}s${best ? ` &nbsp; · &nbsp; Best on ${sim.difficulty.name} ${best.toLocaleString()}` : ''}</p>
    <div class="btnStack">
      <button class="primary" id="againBtn">Retry stage</button>
      <button class="secondary" id="levelBtn">Difficulty: ${difficulty.name}</button>
      <button class="secondary" id="toMenuBtn">Pilot select</button>
    </div>
  `, false)
  setFace($('#resFace'), sim.pilotIdx, 'hit')
  wireResults(sim.stageIdx)
}

/** The last picture: the pilot on deck with her two rivals, and the score under it. */
function showHero(rank, best) {
  const {pilot, difficulty: level} = sim, others = PILOTS.filter(p => p !== pilot).map(p => p.name)
  showDialog(`
    <div class="finale">
      <img src="${heroPicture(sim.pilotIdx)}" alt="${pilot.name} on the deck of Carrier 88 at sunset. ${others.join(' and ')} congratulate her.">
      <div class="finaleText">
        <div>
          <h2>All skies conquered!</h2>
          <blockquote>${pilot.quotes.home}</blockquote>
          <p><b>${sim.score.toLocaleString()}</b> points &nbsp;·&nbsp; Rank <b>${rank}</b> &nbsp;·&nbsp; ${sim.kills} shot down &nbsp;·&nbsp; ${level.name}${best > sim.score ? ` &nbsp;·&nbsp; Best ${best.toLocaleString()}` : sim.score ? ' &nbsp;·&nbsp; New best' : ''}</p>
        </div>
        <div class="btnStack">
          <button class="primary" id="againBtn">Fly again</button>
          <button class="secondary" id="levelBtn">Difficulty: ${difficulty.name}</button>
          <button class="secondary" id="toMenuBtn">Pilot select</button>
        </div>
      </div>
    </div>`, false)
  wireResults(0)
  coveredAt = performance.now() + 1600
}

function wireResults(stage) {
  $('#levelBtn').onclick = () => {
    chooseDifficulty(DIFFICULTIES[(DIFFICULTIES.indexOf(difficulty) + 1) % DIFFICULTIES.length].id)
    $('#levelBtn').textContent = 'Difficulty: ' + difficulty.name
  }
  $('#againBtn').onclick = () => startSortie(stage)
  $('#toMenuBtn').onclick = () => {
    dialog.close()
    sim = null
    setMode('menu')
    choosePilot(selectedPilot)
  }
}

function readInput() {
  const kx = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'))
  const ky = Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'))
  const x = Math.abs(kx) > 0.01 ? kx : touchState.dx
  const y = Math.abs(ky) > 0.01 ? ky : -touchState.dy

  const fire = keys.has('Space') || keys.has('KeyZ') || keys.has('KeyJ') || mouseFire || touchState.fire || autoFireEl.checked
  const missile = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyX') || keys.has('KeyK') || mouseMissile || touchState.missile || pendingMissile
  const special = pendingSpecial
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyF')
  const brake = keys.has('KeyQ')

  pendingMissile = false
  pendingSpecial = false
  return {x, y, fire, missile, special, boost, brake}
}

function processSimEvents() {
  if (!sim) return
  for (const ev of sim.drainEvents()) {
    world.event(ev, sim)
    if (ev.type === 'sfx') {
      if (ev.name === 'cannon') audio.cannon(ev.pilotIdx)
      else if (ev.name === 'missile') audio.missile()
      else if (ev.name === 'bomb') audio.bomb()
      else if (ev.name === 'lockOn') audio.lockOn(ev.count)
      else if (ev.name === 'hit') audio.hit()
      else if (ev.name === 'playerHit') audio.playerHit()
      else if (ev.name === 'explode') audio.explode(ev.big)
      else if (ev.name === 'pickup') audio.pickup()
      else if (ev.name === 'medal') audio.medal()
      else if (ev.name === 'overdrive') audio.overdrive()
      else if (ev.name === 'warning') audio.warning()
      else if (ev.name === 'transition') audio.transition()
      else if (ev.name === 'touchdown') audio.touchdown()
      else if (ev.name === 'victory') audio.victory()
    } else if (ev.type === 'stageStart') {
      // Coming out of a transition the title is already on screen
      if ($('#banner').hidden) showBanner(ev.stage.subtitle, ev.stage.name, ev.stage.code + ' · ' + ev.stage.style.split('·')[0].trim(), 3.1)
    } else if (ev.type === 'transitionStart') {
      showBanner(ev.label, ev.toStage.name, ev.toStage.code + ' · ' + ev.toStage.style.split('·')[0].trim(), ev.time - 0.8, 'low')
    } else if (ev.type === 'bossDown') {
      slowMotion = 1.1
    } else if (ev.type === 'boss') {
      showBanner(ev.title, ev.name, 'WARNING · HOSTILE FLAGSHIP', 2.7, 'warning')
    } else if (ev.type === 'radio') {
      setRadio(ev.mood, ev.text)
    } else if (ev.type === 'toast') {
      showToast(ev.text)
    } else if (ev.type === 'ending') {
      cinema(true)
      say(`"${sim.pilot.quotes.victory}"`, 5.2)
    } else if (ev.type === 'cut') {
      say(`Carrier 88 to ${sim.pilot.plane}. The deck is clear. Welcome home.`, 5)
    } else if (ev.type === 'victory') {
      showResults(true)
    } else if (ev.type === 'gameover') {
      showResults(false)
    }
  }
}

// The ending plays without instruments: black bars, a line of speech and a way to skip it
let sayTimer = 0
function say(text, time) {
  $('#caption').textContent = text
  sayTimer = time
}
function cinema(on) {
  body.classList.toggle('cinema', on)
  if (!on) return say('', 0)
  keys.clear()
  mouseFire = mouseMissile = touchState.fire = touchState.missile = false
  $('#banner').hidden = true
  new Image().src = heroPicture(sim.pilotIdx)
}
const heroPicture = i => `assets/endings/${PILOTS[i].id}.webp`
$('#skip').onclick = () => { if (sim?.phase === 'ending') { sim.skipEnding(); processSimEvents() } }

/** After the sortie only the picture still needs events. */
function processScene() {
  for (const ev of sim.drainEvents()) world.event(ev, sim)
}

function syncHUD() {
  if (!sim) return
  const st = sim.stage
  const p = sim.player
  $('#stagePill').textContent = sim.phase === 'transition'
    ? `TRANSITION → ${STAGES[sim.transition.toStage].code}`
    : `${st.code} · ${st.style}`

  $('#score').textContent = String(sim.score).padStart(6, '0')
  const comboEl = $('#combo')
  comboEl.hidden = sim.combo <= 1
  if (!comboEl.hidden) comboEl.textContent = `×${sim.combo} COMBO`

  // Progress vs Boss HP
  const boss = sim.boss && sim.boss.hp > 0 ? sim.boss : null
  $('#bossBar').hidden = !boss
  $('#stageProgress').hidden = !!boss
  if (boss) {
    $('#bossName').textContent = boss.name
    $('#bossTitle').textContent = boss.title
    $('#bossFill').style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`
  } else if (sim.stageIdx === 4) {
    const remaining = sim.enemies.length
    const pct = sim.stage5Wave === 0 ? (1 - remaining / sim.difficulty.aces) * 100 : 100
    $('#stageBar').style.width = `${Math.min(100, Math.max(8, pct))}%`
  } else {
    $('#stageBar').style.width = `${Math.min(100, sim.stageTime / st.duration * 100)}%`
  }

  $('#alert').hidden = sim.missileAlert <= 0

  const hpPct = Math.round((p.hp / p.maxHp) * 100)
  $('#hpText').textContent = hpPct + '%'
  $('#hpBar').style.width = hpPct + '%'
  $('#hpBar').style.background = hpPct < 30 ? '#ff3455' : hpPct < 60 ? '#ffbc36' : '#47ff88'

  $('#weaponLv').textContent = 'WPN LV' + sim.weaponLevel
  if (sim.stageIdx === 2) {
    $('#missileLabel').innerHTML = p.reticleLocked ? '<b>BOMB LOCK!</b>' : 'BOMBS <b>∞</b>'
  } else {
    $('#missileLabel').innerHTML = `MSL <b>${p.missiles}</b>`
  }
  $('#speedVal').textContent = String(Math.round(p.speed * 4.4))

  const odPct = Math.round(p.overdrive)
  $('#odBar').style.width = odPct + '%'
  const odReady = odPct >= 100
  body.classList.toggle('od-ready', odReady)
  $('#odLabel').textContent = odReady
    ? (isTouch ? 'OVERDRIVE READY' : 'OVERDRIVE READY [E]')
    : (sim.stageIdx === 3 ? (isTouch ? 'ROLL · OD' : 'ROLL [E] · OD') : 'OVERDRIVE')
  $('#controlHint').textContent = st.hint
  body.classList.toggle('boosting', p.boosting || sim.phase === 'transition')
}

// Keyboard listeners
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (dialog.open) {
    if ((e.code === 'KeyP' || e.code === 'Escape') && state === 'paused') {
      e.preventDefault()
      dismissDialog()
    }
    return
  }
  if (state === 'menu') {
    if (e.target.matches('select,input') && e.code !== 'Enter') return
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') choosePilot(selectedPilot - 1)
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') choosePilot(selectedPilot + 1)
    else if (e.code === 'Enter' && !e.repeat && !$('#start').disabled) {
      e.preventDefault()
      startSortie(startStage)
    }
    return
  }
  if (state === 'play' && sim.phase === 'ending') {
    if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); $('#skip').click() }
    // The trigger finger may still be on Space, so that key does nothing here
    else if (e.code === 'Space') e.preventDefault()
    return
  }
  if (state === 'play') {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault()
      pauseSortie()
      return
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault()
    }
    if ((e.code === 'KeyE' || e.code === 'KeyC') && !e.repeat) pendingSpecial = true
    if ((e.code === 'KeyX' || e.code === 'KeyK') && !e.repeat) pendingMissile = true
    keys.add(e.code)
  }
})
addEventListener('keyup', e => {
  keys.delete(e.code)
  if (e.code === 'Space' && sim?.phase === 'ending') e.preventDefault()
})
addEventListener('blur', () => { keys.clear(); mouseFire = mouseMissile = false })

// Optional Mouse Firing (Left-Click guns, Right-Click missiles/bombs)
addEventListener('mousedown', e => {
  if (state !== 'play' || e.target.closest('button,a,dialog')) return
  audio.unlock()
  if (e.button === 0) mouseFire = true
  else if (e.button === 2) { mouseMissile = true; pendingMissile = true }
})
addEventListener('mouseup', e => {
  if (e.button === 0) mouseFire = false
  else if (e.button === 2) mouseMissile = false
})
addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault() })

// Mobile Touch Floating Stick & Action Buttons
const touchLayer = $('#touchLayer')
const stickEl = $('#stick')
touchLayer.addEventListener('pointerdown', e => {
  if (state !== 'play' || e.target.closest('#touchBtns')) return
  audio.unlock()
  if (touchState.id !== null) return
  touchState.id = e.pointerId
  touchState.x0 = e.clientX
  touchState.y0 = e.clientY
  touchState.dx = touchState.dy = 0
  stickEl.hidden = false
  stickEl.style.left = e.clientX + 'px'
  stickEl.style.top = e.clientY + 'px'
  stickEl.firstChild.style.transform = 'translate(0,0)'
  touchLayer.setPointerCapture(e.pointerId)
})
touchLayer.addEventListener('pointermove', e => {
  if (e.pointerId !== touchState.id) return
  const maxR = 46
  const rx = e.clientX - touchState.x0
  const ry = e.clientY - touchState.y0
  const len = Math.hypot(rx, ry) || 1
  const cl = Math.min(len, maxR)
  const nx = (rx / len) * (cl / maxR)
  const ny = (ry / len) * (cl / maxR)
  touchState.dx = Math.abs(nx) < 0.08 ? 0 : nx
  touchState.dy = Math.abs(ny) < 0.08 ? 0 : ny
  stickEl.firstChild.style.transform = `translate(${nx * 32}px,${ny * 32}px)`
})
for (const evName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  touchLayer.addEventListener(evName, e => {
    if (e.pointerId !== touchState.id) return
    touchState.id = null
    touchState.dx = touchState.dy = 0
    stickEl.hidden = true
  })
}
function bindTouchBtn(sel, onDown, onUp) {
  const el = $(sel)
  el.addEventListener('pointerdown', e => { e.stopPropagation(); audio.unlock(); onDown() })
  el.addEventListener('pointerup', e => { e.stopPropagation(); onUp?.() })
  el.addEventListener('pointercancel', e => { e.stopPropagation(); onUp?.() })
}
bindTouchBtn('#btnFire', () => { touchState.fire = true }, () => { touchState.fire = false })
bindTouchBtn('#btnMissile', () => { touchState.missile = true; pendingMissile = true }, () => { touchState.missile = false })
bindTouchBtn('#btnOverdrive', () => { pendingSpecial = true })

// Main Animation Loop
function frame(now) {
  let dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
  lastTime = now

  if (world) {
    if (state === 'menu') {
      world.renderMenu(dt, selectedPilot, startStage)
    } else if (state === 'play' && sim) {
      // Hold the moment a flagship breaks up
      if (slowMotion > 0) {
        slowMotion -= dt
        dt *= slowMotion > 0.3 ? 0.35 : lerp(1, 0.35, Math.max(0, slowMotion) / 0.3)
      }
      const input = autopilot ? autopilot(sim, dt) : readInput()
      sim.step(dt, input)
      processSimEvents()
      if (state === 'play') {
        syncHUD()
        audio.setEngine(!sim.ending || sim.ending.prop > 0.05, Math.min(1, sim.player.speed / 190) * (sim.ending?.prop ?? 1), sim.player.boosting || sim.phase === 'transition')
        audio.updateMusic(true, sim.ending ? 5 : sim.stageIdx, sim.phase === 'transition', !!(sim.boss && sim.boss.hp > 0))
      }
      world.render(sim, dt)
    } else if (sim && !(state === 'results' && sim.phase === 'victory' && now > coveredAt)) {
      // The hero picture soon covers the scene, and then there is nothing left to draw
      if (state === 'results') sim.step(dt, {})
      processScene()
      world.render(sim, state === 'results' ? dt : 0)
    }
  }

  if (sayTimer > 0) {
    sayTimer -= dt
    if (sayTimer <= 0) $('#caption').textContent = ''
  }
  if (bannerTimer > 0) {
    bannerTimer -= dt
    if (bannerTimer <= 0) $('#banner').hidden = true
  }
  if (toastTimer > 0) {
    toastTimer -= dt
    if (toastTimer <= 0) $('#toast').textContent = ''
  }
  if (radioTimer > 0) {
    radioTimer -= dt
    if (radioTimer <= 0 && sim && currentMood !== 'focus') {
      currentMood = 'focus'
      setFace($('#hudFace'), sim.pilotIdx, 'focus')
    }
  }

  requestAnimationFrame(frame)
}

// Boot & load assets
async function init() {
  try {
    const site = await fetch('../../data/site.json').then(r => r.json())
    characterBase = new URL('../../' + site.paths.assetBase + 'characters/', location.href).href
  } catch {}

  await Promise.allSettled([document.fonts.load('30px Race'), document.fonts.load('20px Bar')])

  const nav = $('nav')
  PILOTS.forEach((p, i) => {
    const btn = document.createElement('button')
    btn.style.setProperty('--color', p.color)
    btn.innerHTML = `<div class="face"></div><b><small>${p.code}</small>${p.name}</b>`
    setFace(btn.firstChild, i, 'normal')
    btn.onclick = () => choosePilot(i)
    nav.append(btn)
  })
  choosePilot(0)
  chooseStage(0)

  world = await createWorld($('#game'), $('#hudCanvas'), {
    touch: isTouch,
    progress: done => { $('#start').textContent = `Loading ${Math.round(done * 100)}%` }
  })
  world.selectPilot(selectedPilot)
  $('#start').textContent = 'Launch sortie'
  $('#start').disabled = false

  lastTime = performance.now()
  requestAnimationFrame(frame)

  // ?ending=nvidia goes straight to that pilot's ending
  const preview = new URLSearchParams(location.search).get('ending')
  if (preview !== null) {
    choosePilot(Math.max(0, PILOTS.findIndex(p => [p.id, p.name.toLowerCase()].includes(preview.toLowerCase()))))
    startSortie(4)
    sim.enemies = []
    sim._startEnding()
  }
}

window.__aerial = {
  get sim() { return sim },
  get state() { return state },
  get world() { return world },
  audio,
  setAutopilot(fn) { autopilot = fn }
}

init().catch(err => {
  console.error(err)
  showDialog('<h2>Unable to launch</h2><p>WebGL 2 is required to play Aerial Combat. Check your browser settings and reload.</p><button class="primary" onclick="location.reload()">Try again</button>', false)
})
