// Plays the moves of the game on the spot. Each entry sets the stand-in fighter for one moment of its loop.
import {BEAM} from '../fx.js'

export const MOTIONS = {stand: 'Stand', walk: 'Walk', dash: 'Dash', jump: 'Boost', guard: 'Guard', win: 'Victory'}
export const ARMS = {main: 'Shoot', sub: 'Sub', shot: 'Special', melee: 'Melee', rush: 'Rush', burst: 'Finisher'}

const swing = (move, spec, t) => ({phase: 'swing', t, spec, move})
const rest = f => { f.state = 'free'; f.gun = f.act = null }

/** Steps through a list of [seconds, action] and starts again. Each action gets the time since it began. */
function play(steps, clock) {
  let t = clock % steps.reduce((n, s) => n + s[0], 0)
  for (const [long, act] of steps) { if (t < long) return act(t); t -= long }
}

export function drive(name, f, clock, dt, fx) {
  const u = f.unit
  Object.assign(f, {vel: {x: 0, y: 0, z: 0}, grounded: true, bursting: false, gun: null, act: null, t: clock})
  f.pos.y = 0
  if (name === 'stand') rest(f)
  else if (name === 'walk') { rest(f); f.vel.z = u.walk }
  else if (name === 'dash') play([[1.7, t => { f.state = 'dash'; f.t = t; f.vel.z = u.dash; f.grounded = false; f.pos.y = 2.2 * Math.min(1, t * 4) }], [1, () => rest(f)]], clock)
  else if (name === 'jump') play([[1.1, t => { rest(f); f.grounded = false; f.vel.y = 30; f.pos.y = 5 * Math.sin(t / 1.1 * Math.PI / 2) }], [.45, t => { rest(f); f.grounded = false; f.vel.y = -20; f.pos.y = 5 * (1 - (t / .45) ** 2) }], [.45, t => { f.state = 'land'; f.t = t; f.lag = .4 }], [.9, () => rest(f)]], clock)
  else if (name === 'guard') f.state = 'guard'
  else if (name === 'win') f.state = 'win'
  else if (name === 'melee') play([...u.melee.neutral.map(s => [s.end, t => { f.state = 'act_melee'; f.act = swing(u.melee, s, t) }]), [.9, () => rest(f)]], clock)
  else if (name === 'rush') {
    const m = {hits: u.rush.hits}, first = {charge: 'rush', quake: 'leap', counter: 'counter'}[u.rush.kind]
    play([[.7, t => { f.state = 'act_melee'; f.act = {phase: first, t, move: m, guard: u.rush.guard} }],
      ...m.hits.map(s => [Math.max(s.end, .2), t => { f.state = 'act_melee'; f.act = u.rush.kind === 'quake' ? {phase: 'after', t, move: m} : swing(m, s, t) }]), [1, () => rest(f)]], clock)
  } else if (name === 'burst' && u.burst.kind === 'flurry') {
    const hits = ['cutR', 'cutL', 'cross', 'cutR', 'cutL', 'rising'].map(pose => ({pose, at: .08}))
    play([...hits.map(s => [.2, t => { f.state = 'act_melee'; f.bursting = true; f.act = swing({hits}, s, t) }]), [1.1, () => rest(f)]], clock)
  } else if (name === 'burst') {
    const long = u.burst.wind + u.burst.time
    play([[long, t => { f.state = 'act'; f.bursting = true; f.act = {phase: 'super', super: u.burst, t}; if (t > u.burst.wind && u.burst.pose !== 'raise') shots(f, u.burst.pose === 'cannon' ? ['muzzleR', 'muzzleL'] : ['rifleTip'], fx, 1, BEAM.laser, 2.4) }], [1.2, () => rest(f)]], clock)
  } else {
    const w = u[name], fire = w.time || .12
    play([[w.wind + fire + w.recover + .25, t => {
      f.state = 'free'; f.gun = {w, t}
      const since = t - w.wind
      if (since >= 0 && since < dt * 1.01) for (const m of w.muzzle || []) fx.muzzle(f.muzzles[m], {x: 0, y: 0, z: 1}, u.beam, .9)
      if (since >= 0 && since < fire && w.muzzle && !['chip', 'disc', 'crescent'].includes(w.kind)) shots(f, w.muzzle, fx, 1 - since / fire * .7, w.type === 'laser' ? BEAM.laser : BEAM.tracer, w.type === 'laser' ? 2.6 : 1.1)
    }], [.8, () => rest(f)]], clock)
  }
}

function shots(f, tips, fx, alpha, type, width) {
  for (const m of tips) { const a = f.muzzles[m]; fx.beams.add(a, {x: a.x, y: a.y, z: a.z + 80}, width, f.unit.beam, type, alpha, 1) }
}
