// Procedural Web Audio API synthesizer: 5-stage arcade soundtrack + dynamic aircraft & combat SFX.

const MIDI = n => 440 * 2 ** ((n - 69) / 12)

// Five distinctive original 16-step arcade musical motifs (lead + bass MIDI notes, 0 = rest).
const TRACKS = [
  // Stage 1: Carrier Air Wing — heroic CPS-1 rock brass
  {
    tempo: 138,
    leadWave: 'sawtooth',
    bass: [45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 45, 48, 50, 52],
    lead: [69, 0, 72, 74, 76, 0, 74, 72, 69, 0, 67, 69, 72, 74, 76, 0]
  },
  // Stage 2: Strikers 1945 — crisp high-tempo military arcade march
  {
    tempo: 148,
    leadWave: 'square',
    bass: [48, 48, 55, 48, 46, 46, 53, 46, 44, 44, 51, 44, 43, 46, 48, 55],
    lead: [72, 72, 75, 79, 77, 75, 72, 0, 70, 72, 74, 77, 79, 0, 84, 79]
  },
  // Stage 3: Blue Max — bright vintage arpeggiated flight motif
  {
    tempo: 132,
    leadWave: 'triangle',
    bass: [50, 57, 50, 57, 48, 55, 48, 55, 45, 52, 45, 52, 47, 50, 52, 57],
    lead: [74, 78, 81, 78, 72, 76, 79, 76, 69, 74, 76, 81, 79, 76, 74, 0]
  },
  // Stage 4: After Burner — driving synth-rock power bass & searing lead
  {
    tempo: 158,
    leadWave: 'sawtooth',
    bass: [40, 40, 40, 43, 45, 45, 43, 40, 38, 38, 40, 43, 45, 47, 45, 43],
    lead: [76, 0, 79, 76, 81, 0, 79, 76, 74, 76, 79, 83, 81, 79, 76, 0]
  },
  // Stage 5: Air Combat 22 — soaring uplifting Ace Combat sky anthem
  {
    tempo: 150,
    leadWave: 'sawtooth',
    bass: [45, 52, 57, 52, 41, 48, 53, 48, 48, 55, 60, 55, 43, 50, 55, 50],
    lead: [81, 0, 79, 81, 84, 0, 81, 79, 76, 79, 81, 84, 88, 86, 84, 79]
  },
  // The way home: slow, warm, no drums
  {
    tempo: 88,
    calm: true,
    leadWave: 'triangle',
    bass: [41, 0, 48, 0, 43, 0, 50, 0, 45, 0, 52, 0, 48, 0, 55, 0],
    lead: [77, 0, 76, 72, 74, 0, 79, 0, 76, 0, 72, 69, 72, 0, 0, 0]
  }
]

export class ArcadeAudio {
  constructor() {
    this.enabled = true
    this.ctx = null
    this.master = null
    this.noiseBuf = null
    this.engineOsc = null
    this.engineOsc2 = null
    this.engineGain = null
    this.engineFilter = null
    this.step = 0
    this.nextBeat = 0
    this.lastGunAt = 0
  }

  unlock() {
    if (!this.enabled || typeof window === 'undefined' || !window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.55
      this.master.connect(this.ctx.destination)

      // Reusable 1-second noise buffer for explosions, gunfire bursts, missile trails.
      const len = this.ctx.sampleRate
      this.noiseBuf = this.ctx.createBuffer(1, len, len)
      const ch = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1

      // Continuous aircraft prop/turbo engine hum.
      this.engineOsc = this.ctx.createOscillator()
      this.engineOsc.type = 'sawtooth'
      this.engineOsc2 = this.ctx.createOscillator()
      this.engineOsc2.type = 'triangle'
      this.engineFilter = this.ctx.createBiquadFilter()
      this.engineFilter.type = 'lowpass'
      this.engineFilter.frequency.value = 260
      this.engineGain = this.ctx.createGain()
      this.engineGain.gain.value = 0
      this.engineOsc.connect(this.engineFilter)
      this.engineOsc2.connect(this.engineFilter)
      this.engineFilter.connect(this.engineGain)
      this.engineGain.connect(this.master)
      this.engineOsc.start()
      this.engineOsc2.start()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }

  setEnabled(on) {
    this.enabled = !!on
    if (this.enabled) this.unlock()
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.03)
    }
  }

  setEngine(active, speedNorm = 0.5, boosting = false) {
    if (!this.ctx || !this.engineGain) return
    const now = this.ctx.currentTime
    const targetVol = active && this.enabled ? (boosting ? 0.068 : 0.042) : 0
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06)
    if (active && this.enabled) {
      const baseFreq = 52 + speedNorm * 46 + (boosting ? 32 : 0)
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05)
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05)
      this.engineFilter.frequency.setTargetAtTime(boosting ? 620 : 280 + speedNorm * 160, now, 0.06)
    }
  }

  tone(freq, dur, vol = 0.08, type = 'triangle', bendTo = freq, delay = 0) {
    if (!this.enabled || !this.ctx) return
    const t0 = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(Math.max(20, freq), t0)
    if (bendTo !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, bendTo), t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g).connect(this.master)
    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  }

  noise(dur, vol = 0.14, cutoff = 1200, filterType = 'lowpass', delay = 0) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return
    const t0 = this.ctx.currentTime + delay
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const filter = this.ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(cutoff, t0)
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.2), t0 + dur)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(filter).connect(g).connect(this.master)
    src.start(t0)
    src.stop(t0 + dur + 0.01)
  }

  cannon(pilotIdx = 0) {
    if (!this.enabled || !this.ctx) return
    const now = this.ctx.currentTime
    if (now - this.lastGunAt < 0.055) return
    this.lastGunAt = now
    const pitch = [190, 250, 155][pilotIdx] || 200
    this.tone(pitch, 0.055, 0.075, 'square', pitch * 0.35)
    this.noise(0.045, 0.08, 2200, 'bandpass')
  }

  missile() {
    this.tone(360, 0.22, 0.07, 'sawtooth', 920)
    this.noise(0.28, 0.12, 2600, 'bandpass')
  }

  bomb() {
    this.tone(940, 0.55, 0.06, 'sine', 240)
  }

  lockOn(count = 1) {
    const f = 980 + Math.min(4, count) * 160
    this.tone(f, 0.06, 0.09, 'square', f)
    this.tone(f * 1.26, 0.08, 0.09, 'square', f * 1.26, 0.055)
  }

  hit() {
    this.tone(240, 0.06, 0.07, 'triangle', 110)
  }

  playerHit() {
    this.tone(175, 0.24, 0.14, 'sawtooth', 58)
    this.noise(0.22, 0.16, 900, 'lowpass')
  }

  explode(big = false) {
    const dur = big ? 0.85 : 0.34
    this.tone(big ? 110 : 145, dur, big ? 0.22 : 0.13, 'sine', 26)
    this.noise(dur, big ? 0.28 : 0.16, big ? 1300 : 1800, 'lowpass')
    if (big) {
      this.noise(0.55, 0.18, 700, 'lowpass', 0.14)
    }
  }

  pickup() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.11, 0.08, 'triangle', f, i * 0.055))
  }

  medal() {
    this.tone(1174, 0.07, 0.07, 'sine', 1568)
    this.tone(1568, 0.1, 0.06, 'sine', 2093, 0.045)
  }

  overdrive() {
    [220, 330, 440, 660, 880].forEach((f, i) => this.tone(f, 0.52, 0.08, 'sawtooth', f * 1.5, i * 0.04))
    this.noise(0.65, 0.22, 2400, 'lowpass', 0.08)
  }

  warning() {
    this.tone(840, 0.1, 0.09, 'square', 840)
    this.tone(620, 0.12, 0.09, 'square', 620, 0.12)
  }

  transition() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5]
    chord.forEach((f, i) => this.tone(f, 0.42, 0.075, 'sawtooth', f, i * 0.075))
  }

  touchdown() {
    this.noise(0.3, 0.2, 3400, 'bandpass')
    this.noise(1.5, 0.12, 700, 'lowpass', 0.1)
    this.tone(130, 0.3, 0.2, 'sine', 40)
    this.tone(1250, 0.5, 0.035, 'sawtooth', 340, 0.16)
  }

  victory() {
    const notes = [523, 659, 784, 1046, 987, 1046, 1318]
    notes.forEach((f, i) => this.tone(f, i === 6 ? 0.65 : 0.16, 0.09, 'triangle', f, i * 0.12))
  }

  updateMusic(active, stageIdx, inTransition, bossActive) {
    if (!this.enabled || !this.ctx || !active) return
    const now = this.ctx.currentTime
    if (this.nextBeat < now) this.nextBeat = now
    const track = TRACKS[stageIdx % TRACKS.length]
    const bpm = track.tempo * (bossActive ? 1.07 : 1)
    const stepDur = 60 / bpm / 2 // eighth-note arcade pulse

    while (this.nextBeat < now + 0.14) {
      const idx = this.step % 16
      const barShift = Math.floor(this.step / 32) % 2 === 1 ? 2 : 0
      const t = this.nextBeat
      const bNote = track.bass[idx]
      const lNote = track.lead[idx]

      if (!inTransition) {
        if (bNote) this._sched(MIDI(bNote + barShift), t, stepDur * 0.85, 0.046, 'triangle')
        if (lNote) this._sched(MIDI(lNote + barShift), t, stepDur * 1.15, 0.025, track.leadWave)
        if (track.calm) {
          // A held chord under the tune, new every two beats
          if (idx % 4 === 0) for (const up of [12, 19, 24]) this._sched(MIDI(track.bass[idx] + barShift + up), t, stepDur * 4.2, 0.016, 'triangle')
        }
        // Driving arcade percussion pulse
        else if (idx % 4 === 0) this._sched(145, t, 0.11, 0.065, 'sine', 38)
        else if (idx % 4 === 2) this._schedNoise(t, 0.045, 0.026, 3800)
        else if (idx % 2 === 1) this._schedNoise(t, 0.024, 0.012, 6200)
      } else {
        // Uplifting shimmering transition arpeggio
        const arp = [60, 64, 67, 72, 76, 79, 84, 79]
        this._sched(MIDI(arp[idx % arp.length]), t, stepDur * 1.3, 0.032, 'triangle')
      }

      this.nextBeat += stepDur
      this.step++
    }
  }

  _sched(freq, start, dur, vol, type, bendTo = freq) {
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    if (bendTo !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, bendTo), start + dur)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(vol, start + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    osc.connect(g).connect(this.master)
    osc.start(start)
    osc.stop(start + dur + 0.01)
  }

  _schedNoise(start, dur, vol, cutoff) {
    if (!this.noiseBuf) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = cutoff
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, start)
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    src.connect(filter).connect(g).connect(this.master)
    src.start(start)
    src.stop(start + dur + 0.01)
  }
}
