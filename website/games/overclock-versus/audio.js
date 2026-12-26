// All sound is made here, nothing is loaded: weapons, engines, impacts and four driving battle themes.

const NOTE = n => 440 * 2 ** ((n - 69) / 12)

/** Chords as root and shape, eight bars each, plus a lead line in scale steps. */
const SONGS = {
  title: {tempo: 122, root: 50, bars: [[0, 'm'], [0, 'm'], [-4, 'M'], [-4, 'M'], [3, 'M'], [3, 'M'], [-2, 'M'], [-2, 'M']], lead: '0...4..3 ....2... 0...4..6 ....4... 7...6..4 ....3... 2...3..4 ........', drums: 1, soft: true},
  citadel: {tempo: 148, root: 50, bars: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M'], [0, 'm'], [-4, 'M'], [-7, 'm'], [-5, 'M']], lead: '7..6..4. 2..3.4.. 6..4..2. 1...2... 7..8..9. 8..6.4.. 3..4..5. 4...2...', drums: 2},
  foundry: {tempo: 160, root: 45, bars: [[0, 'm'], [0, 'm'], [3, 'M'], [-2, 'M'], [0, 'm'], [0, 'm'], [-4, 'M'], [-5, 'M']], lead: '0.0.3.0. 4.3.0... 2.2.4.2. 1.0.-1... 0.0.3.4. 7.6.4... 5.5.4.3. 2...4...', drums: 3},
  datacenter: {tempo: 152, root: 48, bars: [[0, 'm'], [-2, 'M'], [-4, 'M'], [-5, 'm'], [0, 'm'], [-2, 'M'], [-4, 'M'], [-2, 'M']], lead: '4...7.4. 3...6.3. 2...5.2. 1.2.3... 4.7.9.7. 8.6.3... 7.5.4.2. 3...4...', drums: 2},
  fab: {tempo: 144, root: 52, bars: [[0, 'm'], [3, 'M'], [-2, 'M'], [-4, 'M'], [0, 'm'], [3, 'M'], [-7, 'm'], [-2, 'M']], lead: '4..4..6. 7...6... 8..7..6. 4...2... 4..4..6. 9...8... 7..6..4. 3...4...', drums: 2},
}
const MINOR = [0, 2, 3, 5, 7, 8, 10]
const step = n => MINOR[(n % 7 + 7) % 7] + 12 * Math.floor(n / 7)

export class Sound {
  constructor() {
    this.on = localStorage.getItem('overclock-versus-sound') !== 'off'
    this.last = {}
  }

  /** Browsers only allow sound after a press, so this runs from the first one. */
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const c = this.ctx = new AC()
    this.master = c.createGain()
    this.master.gain.value = this.on ? .8 : 0
    const press = c.createDynamicsCompressor()
    press.threshold.value = -14; press.ratio.value = 5; press.attack.value = .003; press.release.value = .16
    this.master.connect(press).connect(c.destination)
    this.sfx = c.createGain(); this.sfx.gain.value = .85; this.sfx.connect(this.master)
    this.music = c.createGain(); this.music.gain.value = .34; this.music.connect(this.master)
    const n = c.sampleRate * 2, buffer = this.noise = c.createBuffer(1, n, c.sampleRate), d = buffer.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    // A short room for the big hits
    const room = c.createBuffer(2, c.sampleRate * 1.4, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const r = room.getChannelData(ch); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3.2 }
    this.room = c.createConvolver(); this.room.buffer = room
    const wet = c.createGain(); wet.gain.value = .22
    this.room.connect(wet).connect(this.master)
    if (this.wanted) this.play(this.wanted)
  }

  toggle() {
    this.on = !this.on
    localStorage.setItem('overclock-versus-sound', this.on ? 'on' : 'off')
    if (this.ctx) this.master.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .03)
    return this.on
  }
  duck(low) { if (this.ctx) this.music.gain.setTargetAtTime(low ? .12 : .34, this.ctx.currentTime, .12) }
  pause(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume() }

  // ---- building blocks
  out(gain, pan = 0, far = 0) {
    const c = this.ctx, g = c.createGain(), p = c.createStereoPanner()
    g.gain.value = gain; p.pan.value = Math.max(-1, Math.min(1, pan))
    g.connect(p)
    if (far > .05) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 * (1 - far) ** 2 + 700; p.connect(f); f.connect(this.sfx); f.connect(this.room) } else { p.connect(this.sfx); p.connect(this.room) }
    return g
  }
  tone(to, type, from, end, length, gain, {at = 0, attack = .002, curve = 'exp'} = {}) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, t)
    curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(Math.max(end, 1), t + length) : o.frequency.linearRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length)
    o.connect(g).connect(to); o.start(t); o.stop(t + length + .02)
  }
  hiss(to, type, from, end, length, gain, {at = 0, q = 1, attack = .002} = {}) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; s.loop = true
    f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(end, 20), t + length)
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length)
    s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + length + .02)
  }

  /** One effect. `volume` fades with distance, `pan` follows the screen. */
  hit(name, volume = 1, pan = 0) {
    if (!this.ctx || !this.on || volume < .03) return
    const now = this.ctx.currentTime
    if (now - (this.last[name] || -1) < .035) return
    this.last[name] = now
    const o = this.out(Math.min(1, volume), pan, 1 - Math.min(1, volume))
    switch (name) {
      case 'beam': this.tone(o, 'sawtooth', 1900, 180, .24, .24); this.tone(o, 'square', 940, 90, .2, .13); this.hiss(o, 'bandpass', 5200, 700, .22, .32, {q: .8}); break
      case 'euv': this.tone(o, 'triangle', 3400, 420, .2, .32); this.tone(o, 'sawtooth', 2600, 300, .14, .12); this.hiss(o, 'highpass', 7000, 2600, .16, .22); break
      case 'heavy': this.tone(o, 'sawtooth', 900, 60, .38, .28); this.tone(o, 'sine', 160, 38, .4, .6); this.hiss(o, 'lowpass', 5200, 300, .36, .44); break
      case 'rail': this.tone(o, 'square', 620, 110, .09, .22); this.hiss(o, 'bandpass', 3800, 1300, .1, .5, {q: .7}); break
      case 'gatling': this.tone(o, 'square', 420, 120, .06, .15); this.hiss(o, 'bandpass', 3000, 1400, .07, .36); break
      case 'toss': this.hiss(o, 'bandpass', 900, 3600, .24, .4, {q: 2.4, attack: .05}); this.tone(o, 'triangle', 700, 1500, .2, .12); break
      case 'slash': this.hiss(o, 'bandpass', 5200, 900, .22, .55, {q: 1.6}); this.tone(o, 'sawtooth', 700, 130, .2, .13); break
      case 'hyper': this.tone(o, 'sawtooth', 70, 190, .95, .3, {attack: .05, curve: 'lin'}); this.tone(o, 'sawtooth', 108, 220, .95, .2, {attack: .05, curve: 'lin'}); this.hiss(o, 'bandpass', 700, 3400, .95, .5, {q: .6, attack: .04}); break
      case 'litho': this.tone(o, 'sine', 5200, 160, .5, .36); this.tone(o, 'sawtooth', 2400, 70, .42, .2); this.hiss(o, 'highpass', 8000, 900, .42, .4); break
      case 'deploy': for (let i = 0; i < 4; i++) this.tone(o, 'square', 720 + i * 210, 1100 + i * 260, .08, .1, {at: i * .055}); break
      case 'charge': this.tone(o, 'sawtooth', 120, 900, .5, .12, {attack: .3}); this.hiss(o, 'bandpass', 500, 4200, .5, .16, {q: 3, attack: .3}); break
      case 'swing': this.hiss(o, 'bandpass', 2800, 800, .17, .5, {q: 1.8, attack: .03}); break
      case 'saber': this.hiss(o, 'bandpass', 3400, 900, .2, .4, {q: 2, attack: .02}); this.tone(o, 'sawtooth', 210, 96, .22, .16); break
      case 'cut': this.hiss(o, 'highpass', 4200, 1200, .16, .6); this.tone(o, 'square', 300, 52, .2, .32); this.tone(o, 'triangle', 1900, 500, .12, .22); break
      case 'impact': this.tone(o, 'sine', 210, 44, .26, .62); this.hiss(o, 'lowpass', 4200, 340, .24, .5); break
      case 'crash': this.tone(o, 'sine', 130, 30, .6, .8); this.hiss(o, 'lowpass', 2600, 140, .6, .66); break
      case 'boom': this.tone(o, 'sine', 110, 24, 1.1, 1); this.hiss(o, 'lowpass', 3800, 90, 1.3, .85); this.hiss(o, 'bandpass', 900, 160, .7, .4, {at: .14}); this.tone(o, 'sine', 80, 24, .7, .6, {at: .2}); break
      case 'guard': this.tone(o, 'triangle', 1500, 900, .3, .36); this.tone(o, 'sine', 2260, 1900, .34, .22); this.hiss(o, 'highpass', 6000, 3000, .1, .3); break
      case 'clash': this.tone(o, 'triangle', 2400, 1700, .5, .34); this.tone(o, 'square', 1310, 1180, .4, .12); this.hiss(o, 'highpass', 6500, 2500, .3, .5); break
      case 'dash': this.hiss(o, 'bandpass', 420, 1900, .3, .62, {q: .8, attack: .015}); this.tone(o, 'sine', 130, 58, .26, .36); break
      case 'step': this.hiss(o, 'bandpass', 1500, 3600, .16, .4, {q: 1.3}); this.tone(o, 'sine', 520, 980, .1, .16); break
      case 'jump': this.hiss(o, 'bandpass', 500, 1100, .34, .34, {q: .8, attack: .04}); break
      case 'land': this.tone(o, 'sine', 96, 36, .22, .62); this.hiss(o, 'lowpass', 1200, 200, .16, .32); break
      case 'overheat': for (let i = 0; i < 3; i++) this.tone(o, 'square', 330, 300, .08, .2, {at: i * .12}); this.hiss(o, 'highpass', 3000, 6000, .5, .2); break
      case 'empty': this.tone(o, 'square', 190, 150, .06, .2); break
      case 'lock': this.tone(o, 'square', 1250, 1250, .05, .14); this.tone(o, 'square', 1700, 1700, .06, .14, {at: .06}); break
      case 'alert': this.tone(o, 'square', 990, 990, .06, .13); this.tone(o, 'square', 990, 990, .06, .13, {at: .1}); break
      case 'burst': this.tone(o, 'sawtooth', 90, 760, .5, .3, {attack: .02}); this.tone(o, 'sine', 60, 34, .8, .9, {at: .1}); this.hiss(o, 'bandpass', 400, 6000, .6, .5, {q: .8, attack: .05}); for (const [i, n] of [62, 69, 74, 81].entries()) this.tone(o, 'square', NOTE(n), NOTE(n), .4, .09, {at: .08 + i * .04}); break
      case 'ready': this.tone(o, 'square', NOTE(74), NOTE(74), .09, .14); this.tone(o, 'square', NOTE(81), NOTE(81), .2, .14, {at: .1}); break
      case 'move': this.tone(o, 'square', 880, 880, .035, .12); break
      case 'pick': this.tone(o, 'square', NOTE(76), NOTE(76), .06, .16); this.tone(o, 'square', NOTE(83), NOTE(83), .14, .16, {at: .06}); break
      case 'go': for (const n of [50, 57, 62, 69]) this.tone(o, 'sawtooth', NOTE(n), NOTE(n), .7, .16); this.hiss(o, 'highpass', 3000, 7000, .6, .3); break
      case 'count': this.tone(o, 'square', NOTE(69), NOTE(69), .12, .2); break
      case 'win': for (const [i, n] of [62, 66, 69, 74, 78, 81].entries()) { this.tone(o, 'sawtooth', NOTE(n), NOTE(n), .5, .13, {at: i * .09}); this.tone(o, 'square', NOTE(n + 12), NOTE(n + 12), .3, .05, {at: i * .09}) } break
      case 'lose': for (const [i, n] of [62, 60, 57, 53].entries()) this.tone(o, 'triangle', NOTE(n), NOTE(n) * .98, .6, .24, {at: i * .22}); break
    }
  }

  // ---- music: a small sequencer that stays a little ahead of the clock
  play(name) {
    this.wanted = name
    if (!this.ctx) return
    clearInterval(this.timer)
    if (!name) return
    const s = SONGS[name], lead = s.lead.split(' ').flatMap(bar => bar.match(/-?\d|\./g))
    this.song = {...s, lead, beat: 60 / s.tempo / 4, i: 0, at: this.ctx.currentTime + .08}
    this.timer = setInterval(() => this.ahead(), 40)
  }

  ahead() {
    const s = this.song, now = this.ctx.currentTime
    if (s.at < now - .4) s.at = now + .05                       // The tab was asleep: carry on, do not catch up
    while (s.at < now + .16) { this.sixteenth(s, s.i, s.at); s.i++; s.at += s.beat }
  }

  sixteenth(s, i, t) {
    const pos = i % 16, bar = (i >> 4) % 8, round = Math.floor(i / 128), [shift, shape] = s.bars[bar], root = s.root + shift, at = t - this.ctx.currentTime, m = this.music
    const third = shape === 'm' ? 3 : 4, chord = [0, third, 7, 12]
    // Drums
    const kick = {1: [0, 8], 2: [0, 6, 8, 14], 3: [0, 3, 6, 8, 11, 14]}[s.drums], fill = bar === 7 && pos > 11
    if (kick.includes(pos)) { this.tone(m, 'sine', 150, 42, .17, .95, {at}); this.hiss(m, 'lowpass', 2200, 300, .03, .3, {at}) }
    if (pos % 8 === 4 || fill) { this.hiss(m, 'bandpass', 2300, 1500, .15, s.soft ? .3 : .62, {at, q: .6}); this.tone(m, 'triangle', 240, 130, .1, .34, {at}) }
    if (pos % 2 === 0 || s.drums > 1) this.hiss(m, 'highpass', 8200, 8200, pos % 4 === 2 ? .09 : .035, pos % 4 === 2 ? .2 : .11, {at})
    if (i % 64 === 0) this.hiss(m, 'highpass', 5200, 7800, 1.1, .3, {at})
    // Bass
    const line = s.soft ? [0, 8] : [0, 2, 3, 6, 8, 10, 11, 14]
    if (line.includes(pos)) this.pluck(NOTE(root - 12 + (pos === 6 || pos === 14 ? 12 : 0)), s.beat * (s.soft ? 6 : 1.7), .5, at, 'sawtooth', 620)
    // Arpeggio and pad
    if (!s.soft || pos % 2 === 0) this.pluck(NOTE(root + 12 + chord[[0, 2, 1, 3, 2, 1, 3, 2][(i >> (s.soft ? 1 : 0)) % 8]]), s.beat * 1.6, .11, at, 'square', 2600)
    if (pos === 0) for (const n of [0, third, 7]) this.swell(NOTE(root + 12 + n), s.beat * 16, .05, at)
    // The tune enters after one round and rests every fourth
    const n = s.lead[(i >> 1) % s.lead.length]
    if (i % 2 === 0 && n !== '.' && (round % 4 === 1 || round % 4 === 2 || s.soft && round % 2)) {
      let long = 1; while (long < 6 && s.lead[((i >> 1) + long) % s.lead.length] === '.') long++
      const f = NOTE(s.root + 24 + step(+n))
      this.pluck(f, s.beat * 2 * long * .95, .17, at, 'sawtooth', 3600); this.pluck(f * 1.006, s.beat * 2 * long * .95, .13, at, 'square', 3000)
    }
  }

  pluck(f, length, gain, at, type, cut) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain()
    o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.Q.value = 3
    l.frequency.setValueAtTime(cut * 1.6, t); l.frequency.exponentialRampToValueAtTime(cut * .4, t + length)
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.linearRampToValueAtTime(gain * .75, t + length * .5); g.gain.exponentialRampToValueAtTime(.0001, t + length)
    o.connect(l).connect(g).connect(this.music); o.start(t); o.stop(t + length + .02)
  }
  swell(f, length, gain, at) {
    const c = this.ctx, t = c.currentTime + at, g = c.createGain()
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + length * .3); g.gain.linearRampToValueAtTime(.0001, t + length * 1.05)
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(t); o.stop(t + length * 1.1) }
    const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; g.connect(l).connect(this.music)
  }
}
