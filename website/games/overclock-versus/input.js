// Keyboard, mouse, gamepad and touch, turned into one control record per simulation step.
import {IDLE} from './sim.js'

export const KEYS = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'main', KeyK: 'melee', KeyU: 'sub', KeyF: 'sub', KeyI: 'shot', KeyR: 'shot', KeyO: 'rush', KeyC: 'rush',
  KeyL: 'swap', Tab: 'swap', KeyQ: 'guard', KeyE: 'burst',
}
const MOUSE = ['main', 'swap', 'melee']
const PAD = {0: 'jump', 1: 'swap', 2: 'main', 3: 'melee', 4: 'rush', 5: 'sub', 6: 'guard', 7: 'shot', 10: 'dash', 11: 'burst', 8: 'burst'}
const SIDES = {up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0]}
const TWICE = 270                                       // Two taps within this many milliseconds are one gesture

export class Input {
  constructor(surface, pads) {
    this.held = new Set()
    this.edge = {}
    this.taps = {}
    this.stick = {x: 0, y: 0}
    this.pad = {buttons: [], x: 0, y: 0, out: false}
    this.active = false                                 // True only while a battle takes input
    this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
    this.menu = () => {}                                // Gets 'up', 'down', 'left', 'right', 'ok', 'back', 'pause'

    addEventListener('keydown', e => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.active) e.preventDefault()             // Or the browser closes the pause window with the key press that opened it
        if (!e.repeat) this.menu(e.code === 'Escape' ? 'back' : 'pause')
        return
      }
      const name = KEYS[e.code]
      if (!this.active) {
        if (e.code.startsWith('Arrow') && !e.target.closest?.('select,input')) { e.preventDefault(); this.menu(name) }
        return
      }
      if (!name || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      this.setDevice('keys')
      if (!e.repeat) this.press(name)
    })
    addEventListener('keyup', e => { const name = KEYS[e.code]; if (name) this.release(name) })
    addEventListener('blur', () => this.reset())
    surface.addEventListener('pointerdown', e => {
      if (!this.active || e.pointerType === 'touch') return
      e.preventDefault()
      this.setDevice('keys')
      this.press(MOUSE[e.button])
    })
    addEventListener('pointerup', e => { if (e.pointerType !== 'touch' && MOUSE[e.button]) this.release(MOUSE[e.button]) })
    surface.addEventListener('contextmenu', e => e.preventDefault())
    this.touch(pads)
  }

  setDevice(name) { if (this.device !== name) { this.device = name; document.body.dataset.device = name } }

  press(name) {
    if (!name) return
    this.held.add(name)
    const now = performance.now(), again = now - (this.taps[name] || -1e9) < TWICE
    this.taps[name] = again ? -1e9 : now
    if (SIDES[name]) { if (again) this.edge.step = {x: SIDES[name][0], y: SIDES[name][1]}; return }
    if (name === 'jump') { if (again) this.edge.dash = true; return }
    this.edge[name] = true
  }
  release(name) { this.held.delete(name) }
  /** Drops all input. Gamepad buttons that are down stay known, so holding one doesn't press it again on the next screen. */
  reset() { this.held.clear(); this.edge = {}; this.stick.x = this.stick.y = 0; this.knob?.style.removeProperty('transform') }

  /** Poll the gamepad once per frame. */
  poll() {
    const g = [...navigator.getGamepads?.() || []].find(Boolean)
    if (!g) return
    const p = this.pad
    let x = g.axes[0] || 0, y = -(g.axes[1] || 0)
    if (Math.hypot(x, y) < .22) x = y = 0
    if (g.buttons[14]?.pressed) x = -1; if (g.buttons[15]?.pressed) x = 1; if (g.buttons[12]?.pressed) y = 1; if (g.buttons[13]?.pressed) y = -1
    const out = Math.hypot(x, y) > .75
    if (out && !p.out) {
      const now = performance.now(), side = Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'up' : 'down'
      if (!this.active) this.menu(side)
      else if (p.side === side && now - p.at < 300) { this.edge.step = {x: SIDES[side][0], y: SIDES[side][1]}; p.at = 0 } else { p.side = side; p.at = now }
      this.setDevice('pad')
    }
    p.out = out; p.x = x; p.y = y
    g.buttons.forEach((b, i) => {
      const was = p.buttons[i]
      p.buttons[i] = b.pressed
      if (b.pressed === !!was) return
      if (b.pressed) this.setDevice('pad')
      if (i === 9) { if (b.pressed) this.menu('pause'); return }
      if (!this.active) { if (b.pressed && i < 2) this.menu(i ? 'back' : 'ok'); return }
      if (PAD[i]) b.pressed ? this.press(PAD[i]) : this.release(PAD[i])
    })
  }

  touch(root) {
    const base = root.querySelector('.stick'), knob = this.knob = base.querySelector('i')
    let id = null, home = null, flick = {side: null, at: 0}, out = false
    const move = e => {
      const r = base.clientWidth * .42, dx = e.clientX - home.x, dy = e.clientY - home.y, l = Math.hypot(dx, dy), k = Math.min(1, l / r)
      this.stick.x = l ? dx / l * k : 0; this.stick.y = l ? -dy / l * k : 0
      knob.style.transform = `translate(${this.stick.x * r}px,${-this.stick.y * r}px)`
      if (k > .8 && !out) {
        const side = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy < 0 ? 'up' : 'down', now = performance.now()
        if (flick.side === side && now - flick.at < 380) { this.edge.step = {x: SIDES[side][0], y: SIDES[side][1]}; flick.at = 0 } else flick = {side, at: now}
        out = true
      } else if (k < .5) out = false
    }
    base.addEventListener('pointerdown', e => { id = e.pointerId; base.setPointerCapture(id); const b = base.getBoundingClientRect(); home = {x: b.x + b.width / 2, y: b.y + b.height / 2}; out = false; this.setDevice('touch'); move(e) })
    base.addEventListener('pointermove', e => { if (e.pointerId === id) move(e) })
    const end = e => { if (e.pointerId !== id) return; id = null; out = false; this.stick.x = this.stick.y = 0; knob.style.removeProperty('transform') }
    base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end)
    for (const b of root.querySelectorAll('[data-do]')) {
      const name = b.dataset.do
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); this.setDevice('touch'); this.press(name) })
      for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, () => { b.classList.remove('on'); this.release(name) })
      b.addEventListener('contextmenu', e => e.preventDefault())
    }
  }

  /** Controls for one step. Button presses are used up, held buttons stay. */
  read(view) {
    const h = this.held, e = this.edge
    this.edge = {}
    let x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), y = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0)
    if (!x && !y) { x = this.stick.x || this.pad.x; y = this.stick.y || this.pad.y }
    return {...IDLE, x, y, jump: h.has('jump'), guard: h.has('guard'), dash: !!e.dash, step: e.step || null, main: !!e.main, melee: !!e.melee, sub: !!e.sub, shot: !!e.shot, rush: !!e.rush, burst: !!e.burst, swap: !!e.swap, view}
  }
}
