// A pilot for the demos: chases whatever is closest, with nudges so it never sits still.
import {clamp, qConj, qRotateV3, v3Dist, v3Len, v3Sub} from '../math.js'

export function autopilot(sim) {
  const p = sim.player, mode = sim.stageIdx, t = sim.totalTime
  let target = null, best = 1e9
  for (const e of sim.enemies) {
    const d = mode === 4 ? v3Dist(e.pos, p.pos) : e.pos.z < p.pos.z ? Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) : 1e9
    if (d < best) { best = d; target = e.pos }
  }
  const pull = (v, reach) => clamp(v / reach, -1, 1), climb = mode === 3 && sim.invertPitch ? -1 : 1
  let x = 0, y = 0
  if (mode === 0) { x = Math.sin(t * 0.7) * 0.7; y = target ? pull(target.y - p.pos.y, 8) : 0 }
  if (mode === 1) { x = target ? pull(target.x - p.pos.x, 8) : 0; y = Math.sin(t * 0.8) * 0.6 }
  if (mode === 2) { x = target ? pull(target.x - p.pos.x, 8) : 0; y = pull(26 + Math.sin(t * 0.6) * 16 - p.pos.y, 6) }
  if (mode === 3) { x = target ? pull(target.x - p.pos.x, 12) : pull(Math.sin(t) * 25 - p.pos.x, 10); y = climb * (target ? pull(target.y - p.pos.y, 12) : 0) }
  if (mode === 4 && target) {
    const to = qRotateV3(qConj(p.quat), v3Sub(target, p.pos)), n = v3Len(to) || 1
    x = clamp(to.x / n * 3 + (to.z > 0 ? Math.sign(to.x || 1) : 0), -1, 1)
    y = clamp(to.y / n * 3, -1, 1) * (sim.invertPitch ? -1 : 1)
  }
  return {x, y, fire: true, missile: Math.floor(t * 60) % 80 === 0}
}

/** Keep a demo flying for ever: full armour, no boss, and new aces when they run out. */
export function keepFlying(sim) {
  sim.player.hp = sim.player.maxHp
  sim.stageTime = Math.min(sim.stageTime, sim.stage.duration - 4)
  if (sim.stageIdx === 4 && sim.phase === 'stage' && sim.enemies.length < 2) sim._spawnStage5Aces()
}
