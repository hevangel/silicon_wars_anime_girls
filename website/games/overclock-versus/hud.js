// Everything flat on top of the battle: gauges, lock-on, radio, cut-ins.
import {PILOTS, TEAM_COST, DOWN_LIMIT} from './config.js'
import {clamp} from './sim.js'

const $ = (s, root = document) => root.querySelector(s)
export const FACE = {neutral: 0, smile: 1, closed: 2, angry: 3, cry: 4, shock: 5, smug: 6, fluster: 7, serious: 8, blush: 9, joy: 10, dark: 11}
const MOODS = {
  intel: {start: 'serious', hit: 'angry', kill: 'smug', down: 'shock', burst: 'angry', super: 'dark', win: 'smile', lose: 'cry', low: 'serious', help: 'neutral', vs: 'smug'},
  amd: {start: 'joy', hit: 'angry', kill: 'joy', down: 'shock', burst: 'angry', super: 'joy', win: 'joy', lose: 'cry', low: 'fluster', help: 'smile', vs: 'smug'},
  nvidia: {start: 'smug', hit: 'angry', kill: 'smile', down: 'shock', burst: 'dark', super: 'smug', win: 'smile', lose: 'angry', low: 'serious', help: 'smug', vs: 'smug'},
  tsmc: {start: 'neutral', hit: 'serious', kill: 'closed', down: 'shock', burst: 'serious', super: 'dark', win: 'smile', lose: 'closed', low: 'serious', help: 'neutral', vs: 'serious'},
}

/** Show one of the twelve expressions of a pilot. */
export function face(el, pilot, mood, base = '') {
  const i = FACE[MOODS[pilot][mood] ?? mood] ?? 0, key = pilot + i
  if (el.dataset.key === key) return el
  el.dataset.key = key
  el.style.backgroundImage = `url(${base}assets/${pilot}.webp)`
  el.style.backgroundPosition = `${(i % 3) * 50}% ${Math.floor(i / 3) * 100 / 3}%`
  return el
}

export const LABELS = {
  keys: {main: 'J', sub: 'U', shot: 'I', rush: 'O', melee: 'K', burst: 'E'},
  pad: {main: 'X', sub: 'RB', shot: 'RT', rush: 'LB', melee: 'Y', burst: 'R3'},
  touch: {main: '', sub: '', shot: '', rush: '', melee: '', burst: ''},
}

export class Hud {
  constructor(sound) {
    this.sound = sound
    this.root = $('#hud')
    this.cache = new Map()
    this.timers = {}
    const g = s => $(s, this.root)
    this.el = {
      cost: [g('.cost.ally'), g('.cost.foe')], clock: g('.clock'), boss: g('.boss'), radio: g('.radio'), mate: g('.mate'), self: g('.self'), boost: g('.boost'),
      ammo: g('.ammo'), lock: g('.lock'), locked: g('.locked'), tags: g('.tags'), combo: g('.combo'), cutin: g('.cutin'), banner: g('.banner'),
    }
  }

  /** Write to the page only when something changed. */
  set(el, key, value) {
    let c = this.cache.get(el)
    if (!c) this.cache.set(el, c = {})
    if (c[key] === value) return
    c[key] = value
    if (key === 'text') el.textContent = value
    else if (key === 'fill') el.style.transform = `scaleX(${value})`
    else if (key === 'class') el.className = value
    else if (key === 'at') el.style.transform = value
    else if (key === 'show') el.style.opacity = value ? 1 : 0
    else el.style.setProperty(key, value)
  }

  start(world, slot) {
    this.world = world
    this.me = world.fighters[slot]
    this.cache.clear()
    for (const t of Object.values(this.timers)) clearTimeout(t)
    const {el, me} = this, mate = world.mate(me)
    this.queue = []; this.quiet = 0; this.said = {}; this.combo = 0; this.lag = me.hp; this.ready = false; this.lockedOn = false; this.alarm = 0
    for (const n of ['radio', 'cutin', 'banner', 'combo']) el[n].classList.remove('on')
    this.root.style.setProperty('--me', me.unit.color)
    $('small', el.self).innerHTML = `${me.unit.code} <b>${me.unit.name}</b> <i>${me.unit.cost}</i>`
    el.mate.hidden = !mate
    if (mate) { this.mateFrame = mate; $('b', el.mate).textContent = mate.unit.name; el.mate.style.setProperty('--c', mate.unit.color) }
    this.boss = world.fighters.find(f => f.boss)
    el.boss.hidden = !this.boss
    if (this.boss) $('span', el.boss).textContent = `Colossus ${this.boss.unit.code} ${this.boss.unit.name}`
    el.ammo.innerHTML = ['main', 'sub', 'shot'].map(k => `<div data-k="${k}"><kbd></kbd><span>${me.unit[k].name}</span><i><s></s></i><b></b></div>`).join('') + `<div class="free"><kbd data-l="melee"></kbd><span>Melee chain</span></div><div class="free"><kbd data-l="rush"></kbd><span>${me.unit.rush.name}</span></div>`
    this.rows = Object.fromEntries([...el.ammo.querySelectorAll('[data-k]')].map(r => [r.dataset.k, {row: r, key: $('kbd', r), bar: $('s', r), n: $('b', r)}]))
    el.tags.innerHTML = ''
    this.tags = new Map(world.fighters.filter(f => f !== me).map(f => {
      const d = document.createElement('div')
      d.className = 'tag'
      d.innerHTML = `<em></em><b>${f.unit.code}</b><i><s></s></i>`
      d.style.setProperty('--c', f.team === me.team ? 'var(--ally)' : 'var(--foe)')
      el.tags.append(d)
      return [f, {d, arrow: $('em', d), bar: $('s', d)}]
    }))
    this.labels()
  }

  labels() {
    const l = LABELS[document.body.dataset.device] || LABELS.keys
    if (!this.rows) return
    for (const k in this.rows) this.rows[k].key.textContent = l[k]
    for (const k of this.el.ammo.querySelectorAll('[data-l]')) k.textContent = l[k.dataset.l]
  }

  // ---------------------------------------------------------------- pop-ups
  pop(name, ms, fill) {
    const el = this.el[name]
    clearTimeout(this.timers[name])
    el.classList.remove('on')
    fill(el)
    void el.offsetWidth                                                     // Restart the animation
    el.classList.add('on')
    if (ms) this.timers[name] = setTimeout(() => el.classList.remove('on'), ms)
  }
  banner(text, small = '', kind = '', ms = 1500) { this.pop('banner', ms, el => { el.className = 'banner ' + kind; $('b', el).textContent = text; $('small', el).textContent = small }) }
  cutin(f, small, big, mood) {
    this.pop('cutin', 1250, el => {
      el.className = 'cutin ' + (f.team === this.me.team ? 'ally' : 'foe')
      el.style.setProperty('--c', f.unit.color)
      face($('.face', el), f.unit.pilot, mood)
      $('small', el).textContent = small; $('b', el).textContent = big
    })
  }

  /** A radio line. Important ones interrupt, the rest wait for silence. */
  say(f, kind, weight = 1, text) {
    const now = this.world.clock, pilot = f.unit.pilot, line = text || PILOTS[pilot].lines[kind]
    if (!line || now < this.quiet && weight < 2 || now - (this.said[f.slot + kind] ?? -99) < 9) return
    this.said[f.slot + kind] = now
    this.quiet = now + 2.7
    this.pop('radio', 2600, el => {
      el.classList.toggle('foe', f.team !== this.me.team)
      el.style.setProperty('--c', f.unit.color)
      face($('.face', el), pilot, kind)
      $('b', el).textContent = PILOTS[pilot].name; $('span', el).textContent = line
    })
  }

  event(e) {
    const {me, world} = this, f = e.f, mine = f === me, friend = f && f.team === me.team
    switch (e.type) {
      case 'hit':
        if (e.by === me) { this.combo = world.clock; const c = me.combo; this.pop('combo', 1700, el => { $('b', el).textContent = c.hits; $('span', el).textContent = `${c.hits > 1 ? 'hits' : 'hit'} · ${c.dmg} damage` }) }
        if (mine && e.dmg > 60) this.say(me, 'hit')
        break
      case 'low': if (friend) this.say(f, 'low', 2); break
      case 'destroy':
        if (e.by === me) { this.say(me, 'kill', 2); if (!world.over) this.banner('Target down', `Enemy team −${f.cost}`, 'good', 1300) }
        else if (mine) { this.say(me, 'down', 3); if (!world.over) this.banner('Frame lost', `Your team −${f.cost}`, 'bad', 1900) }
        else this.say(friend ? f : e.by, friend ? 'down' : 'kill', 2)
        break
      case 'burst':
        this.cutin(f, f.drive.name, 'Overclock', 'burst')
        this.say(f, 'burst', 2)
        break
      case 'super': this.cutin(f, f.unit.name, e.burst.name, 'super'); this.say(f, 'super', 3); break
      case 'riposte': if (friend) this.banner('Riposte', '', 'good', 800); break
    }
  }

  // ---------------------------------------------------------------- every frame
  frame(view, dt) {
    const {world: w, me, el} = this, u = me.unit
    // Team cost, with the next loss marked
    for (const team of [0, 1]) {
      const box = el.cost[team], value = w.cost[team ^ me.team], next = Math.max(0, ...w.fighters.filter(f => f.team === (team ^ me.team)).map(f => f.cost))
      this.set($('b', box), 'text', value)
      this.set($('s', box), 'fill', (value / TEAM_COST).toFixed(3))
      this.set($('u', box), '--at', `${(1 - next / Math.max(value, 1)) * value / TEAM_COST * 100}%`)
      this.set(box, 'class', `cost ${team ? 'foe' : 'ally'}${value <= next ? ' last' : ''}`)
    }
    this.set(el.clock, 'text', w.training ? '∞' : Math.ceil(w.time))
    this.set(el.clock, 'class', !w.training && w.time < 30 ? 'clock hurry' : 'clock')
    if (this.boss) this.set($('s', el.boss), 'fill', (this.boss.hp / this.boss.maxHp).toFixed(3))

    // Own frame
    const share = me.hp / me.maxHp
    this.lag += (me.hp - this.lag) * Math.min(1, dt * (this.lag > me.hp ? 3 : 20))
    this.set($('strong', el.self), 'text', me.hp)
    this.set(el.self, 'class', `self${share < .25 ? ' low' : share < .5 ? ' half' : ''}`)
    this.set($('.hp s', el.self), 'fill', share.toFixed(3))
    this.set($('.hp u', el.self), 'fill', (this.lag / me.maxHp).toFixed(3))
    this.set($('.ex s', el.self), 'fill', (me.ex / 100).toFixed(3))
    const key = (LABELS[document.body.dataset.device] || LABELS.keys).burst, state = me.bursting ? me.burstUsed ? 'on used' : 'on' : me.ex >= 100 ? 'full' : me.ex >= 50 ? 'half' : ''
    this.set($('.ex', el.self), 'class', 'ex ' + state)
    this.set($('.ex b', el.self), 'text', me.bursting ? me.burstUsed ? 'Overclocked' : `${key ? key + ' · ' : ''}Finisher ready` : me.ex >= 50 ? `${key ? key + ' · ' : ''}Overclock ${me.ex >= 100 ? 'max' : 'ready'}` : 'Overclock')
    if (me.ex >= 50 && !this.ready) { this.ready = true; this.sound.hit('ready', .6) } else if (me.ex < 50) this.ready = false
    face($('.face', el.self), u.pilot, me.state === 'dead' ? 'lose' : ['stagger', 'down'].includes(me.state) ? 'hit' : me.bursting ? 'burst' : share < .25 ? 'low' : 'neutral')
    const m = this.mateFrame && !el.mate.hidden ? this.mateFrame : null
    if (m) {
      this.set($('strong', el.mate), 'text', m.state === 'dead' ? '…' : m.hp)
      this.set($('s', el.mate), 'fill', (m.hp / m.maxHp).toFixed(3))
      face($('.face', el.mate), m.unit.pilot, m.state === 'dead' ? 'lose' : ['stagger', 'down'].includes(m.state) ? 'hit' : 'neutral')
    }

    // Boost and ammunition
    this.set($('s', el.boost), 'fill', (me.boost / 100).toFixed(3))
    this.set(el.boost, 'class', `boost${me.over ? ' over' : me.boost < 25 ? ' low' : ''}`)
    this.set($('b', el.boost), 'text', me.over ? 'OVERHEAT' : 'BOOST')
    for (const k in this.rows) {
      const r = this.rows[k], a = me.ammo[k], spec = u[k]
      this.set(r.n, 'text', a.n)
      this.set(r.bar, 'fill', a.n >= spec.ammo ? 1 : (a.t / spec.reload).toFixed(2))
      this.set(r.row, 'class', a.n ? a.n >= spec.ammo ? 'full' : '' : 'none')
    }

    this.lock(view)
    for (const [f, t] of this.tags) this.tag(view, f, t)
  }

  lock(view) {
    const {me, el} = this, o = me.target, on = o && o.alive && me.state !== 'dead' && !this.world.over
    this.set(el.lock, 'show', on); this.set(el.locked, 'show', on)
    if (!on) { this.lockedOn = false; return }
    const unit = view.unit(o), p = view.project({x: unit.pos.x, y: unit.pos.y + o.height * .55, z: unit.pos.z})
    const red = me.locked(), yellow = o.invulnerable || o.down >= DOWN_LIMIT
    if (red && !this.lockedOn) this.sound.hit('lock', .5)
    this.lockedOn = red
    const size = clamp(52 / Math.max(p.depth, 20) * o.scale * view.height / 720, .42, 2.4), x = p.front ? clamp(p.x, 30, view.width - 30) : view.width / 2, y = p.front ? clamp(p.y, 60, view.height - 60) : 60
    el.lock.setAttribute('class', `lock ${yellow ? 'down' : red ? 'red' : 'green'}`)
    this.spot = {x, y}
    el.lock.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${size.toFixed(3)})`
    el.locked.style.transform = `translate(${x}px,${Math.max(view.height * .16, y - 62 * size)}px) translate(-50%,-100%)`
    this.set($('b', el.locked), 'text', o.boss ? '' : o.unit.name)
    this.set($('s', el.locked), 'fill', (o.hp / o.maxHp).toFixed(3))
    this.set($('small', el.locked), 'text', `${o.hp} · ${Math.round(me.distance(o))} m`)
  }

  tag(view, f, t) {
    const {me} = this, unit = view.unit(f), show = f.alive && f !== me.target && !this.world.over
    const p = view.project({x: unit.pos.x, y: unit.pos.y + f.height + 3, z: unit.pos.z})
    const crowded = this.spot && Math.abs(p.x - this.spot.x) < 90 && Math.abs(p.y - this.spot.y + 40) < 50        // Keep the target's own label readable
    const attack = f.team !== me.team && f.target === me && (f.gun || f.act?.phase === 'rush')
    const inside = p.front && p.x > 40 && p.x < view.width - 40 && p.y > 50 && p.y < view.height - 40
    // Warn about attacks from outside the picture
    if (attack && !inside && f.alive && this.world.clock > this.alarm) { this.alarm = this.world.clock + .9; this.sound.hit('alert', .7) }
    this.set(t.d, 'show', show && !crowded)
    if (!show || crowded) return
    this.set(t.bar, 'fill', (f.hp / f.maxHp).toFixed(3))
    this.set(t.d, 'class', `tag${inside ? '' : ' out'}${attack ? ' danger' : ''}`)
    if (inside) { t.d.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; return }
    let dx = p.x - view.width / 2, dy = p.y - view.height / 2
    if (!p.front) { dx = -dx; dy = Math.abs(dy) }
    const l = Math.hypot(dx, dy) || 1, k = Math.min((view.width / 2 - 62) / Math.abs(dx / l || 1e-6), (view.height / 2 - 96) / Math.abs(dy / l || 1e-6))
    t.d.style.transform = `translate(${view.width / 2 + dx / l * k}px,${view.height / 2 + dy / l * k}px) translate(-50%,-50%)`
    t.arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`
  }
}
