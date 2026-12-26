import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader, Object3D, Vector3} from '../games/cyber-circuit/garage/three.min.js'
import {Airframe} from '../games/aerial-combat/hangar/airframe.js'
import {AerialSim, DECK, computeStageCamera} from '../games/aerial-combat/sim.js'
import {BAY, DIFFICULTIES, STAGES, PILOTS, TRANSITIONS, bayHeight, river} from '../games/aerial-combat/config.js'
import {qFromYXZ, qLookAt, v3, v3Dist} from '../games/aerial-combat/math.js'

const step = 1 / 60

test('qLookAt matches Three.js Object3D.lookAt camera basis', () => {
  const cases = [
    [v3(118, 35, -6), v3(0, 33, -6), v3(0, 1, 0)],
    [v3(0, 148, 22), v3(0, 26, -6), v3(0, 0, -1)],
    [v3(88, 76, 86), v3(0, 16, -12), v3(0, 1, 0)],
    [v3(10, 28, 24), v3(4, 15, -165), v3(0.2, 0.98, 0)]
  ]
  for (const [eye, target, up] of cases) {
    const q = qLookAt(eye, target, up)
    const obj = new Object3D()
    obj.position.set(eye.x, eye.y, eye.z)
    obj.up.set(up.x, up.y, up.z)
    obj.lookAt(new Vector3(target.x, target.y, target.z))
    // Three.js camera looks along -Z, while Object3D.lookAt points +Z for non-camera objects.
    // Verify via a camera-convention transform: look opposite target (2*eye - target).
    const camObj = new Object3D()
    camObj.position.set(eye.x, eye.y, eye.z)
    camObj.up.set(up.x, up.y, up.z)
    camObj.lookAt(new Vector3(2 * eye.x - target.x, 2 * eye.y - target.y, 2 * eye.z - target.z))
    const dot = Math.abs(
      q.x * camObj.quaternion.x + q.y * camObj.quaternion.y +
      q.z * camObj.quaternion.z + q.w * camObj.quaternion.w
    )
    assert.ok(dot > 0.9999, `Quaternion mismatch: dot=${dot}`)
  }
})

test('Stage 1 catapult takeoff rolls off Carrier 88 and retracts landing gear', () => {
  const sim = new AerialSim(0, 0)
  assert.equal(sim.player.gear, 0)
  const startZ = sim.player.pos.z
  for (let i = 0; i < 60 * 4.6; i++) sim.step(step, {})
  assert.ok(sim.player.pos.z < startZ - 20, 'Fighter should launch forward off deck')
  assert.equal(sim.player.gear, 1, 'Landing gear should retract after liftoff')
})

test('all 4 level transitions preserve smooth continuous 3D camera pos, quat, and FOV', () => {
  for (let fromStage = 0; fromStage < 4; fromStage++) {
    const sim = new AerialSim(fromStage % PILOTS.length, fromStage)
    // Fly for 2 seconds in the current stage
    for (let i = 0; i < 120; i++) sim.step(step, {x: 0.2, y: 0.1, fire: true})

    const triggered = sim.triggerNextTransition()
    assert.equal(triggered, true)
    assert.equal(sim.phase, 'transition')

    let prevPos = {...sim.camera.pos}
    let prevQuat = {...sim.camera.quat}
    let prevFov = sim.camera.fov
    let maxStepDist = 0
    let minQuatDot = 1
    let maxFovStep = 0

    // Step through entire transition + 10 frames into next stage
    const landing = sim.scroll + TRANSITIONS[fromStage].ahead + TRANSITIONS[fromStage].behind
    let prevPace = sim.scrollSpeed, maxPaceStep = 0, arrival = null
    for (let i = 0; i < 60 * (TRANSITIONS[fromStage].time + 0.4); i++) {
      sim.step(step, {})
      if (sim.phase === 'transition') {
        maxPaceStep = Math.max(maxPaceStep, Math.abs(sim.scrollSpeed - prevPace))
        prevPace = sim.scrollSpeed
      } else arrival ??= sim.scroll
      const d = v3Dist(prevPos, sim.camera.pos)
      const qDot = Math.abs(
        prevQuat.x * sim.camera.quat.x + prevQuat.y * sim.camera.quat.y +
        prevQuat.z * sim.camera.quat.z + prevQuat.w * sim.camera.quat.w
      )
      const df = Math.abs(prevFov - sim.camera.fov)
      if (d > maxStepDist) maxStepDist = d
      if (qDot < minQuatDot) minQuatDot = qDot
      if (df > maxFovStep) maxFovStep = df
      prevPos = {...sim.camera.pos}
      prevQuat = {...sim.camera.quat}
      prevFov = sim.camera.fov
    }

    assert.equal(sim.phase, 'stage', `Transition ${fromStage}->${fromStage + 1} should complete`)
    assert.equal(sim.stageIdx, fromStage + 1)
    assert.ok(Math.abs(arrival - landing) < 4, `Border ${fromStage} should end up ${TRANSITIONS[fromStage].behind} m behind (off by ${(arrival - landing).toFixed(1)} m)`)
    assert.ok(maxPaceStep < 6, `Ground speed jumped (${maxPaceStep.toFixed(1)} m/s per frame) in transition ${fromStage}->${fromStage + 1}`)
    assert.ok(maxStepDist < 4.5, `Camera position jumped (${maxStepDist.toFixed(2)}m) in transition ${fromStage}->${fromStage + 1}`)
    assert.ok(minQuatDot > 0.995, `Camera orientation snapped (dot=${minQuatDot.toFixed(4)}) in transition ${fromStage}->${fromStage + 1}`)
    assert.ok(maxFovStep < 1.2, `Camera FOV jumped (${maxFovStep.toFixed(2)} deg) in transition ${fromStage}->${fromStage + 1}`)
  }
})

test('Stage 3 Blue Max bombing drops parabolic bombs onto ground bridges and depots', () => {
  const sim = new AerialSim(1, 2)
  // Place a bridge directly under the bomb reticle
  sim.step(step, {})
  const target = sim._makeEnemy('bridge', {x: sim.player.reticle.x, y: 2.0, z: sim.player.reticle.z}, {
    hp: 80, score: 650, ground: true, radius: 12, vel: v3(0, 0, 0), fireCd: 99
  })
  sim.enemies = [target]
  sim.step(step, {})
  assert.equal(sim.player.reticleLocked, true, 'Ground bomb reticle should lock onto bridge')

  sim.step(step, {missile: true})
  assert.ok(sim.bullets.some(b => b.kind === 'bomb'), 'Bomb should spawn')
  for (let i = 0; i < 90; i++) sim.step(step, {})
  assert.equal(sim.enemies.length, 0, 'Parabolic bomb should destroy the ground bridge')
  assert.ok(sim.score >= 650)
})

test('Stage 4 After Burner locks multiple targets and launches homing salvo + barrel roll', () => {
  const sim = new AerialSim(2, 3)
  sim.enemies = [
    sim._makeEnemy('jet', v3(-6, 34, -95), {hp: 30, vel: v3(0, 0, 20), fireCd: 99}),
    sim._makeEnemy('jet', v3(6, 34, -110), {hp: 30, vel: v3(0, 0, 20), fireCd: 99})
  ]
  sim.step(step, {})
  assert.equal(sim.locks.length, 2, 'Should auto-lock both incoming jets')
  const startMissiles = sim.player.missiles
  sim.step(step, {missile: true})
  assert.equal(sim.player.missiles, startMissiles - 2, 'Should fire 2 missiles at 2 locked targets')
  for (let i = 0; i < 90; i++) sim.step(step, {})
  assert.equal(sim.enemies.length, 0, 'Homing missiles should destroy locked bandits')

  // Default Y-invert on Stage 4: pressing down/back (y = -1) climbs UP, pressing up/forward (y = +1) dives DOWN
  assert.equal(sim.invertPitch, true)
  const y0 = sim.player.pos.y
  for (let i = 0; i < 15; i++) sim.step(step, {y: -1})
  assert.ok(sim.player.pos.y > y0 + 5, 'Stage 4 default Y-invert: pulling back (y=-1) should climb')
  const yPeak = sim.player.pos.y
  for (let i = 0; i < 15; i++) sim.step(step, {y: 1})
  assert.ok(sim.player.pos.y < yPeak - 5, 'Stage 4 default Y-invert: pushing forward (y=+1) should dive')

  // Barrel roll when overdrive < 100
  sim.player.overdrive = 40
  sim.step(step, {special: true, x: 1})
  assert.ok(sim.player.barrelRoll > 0.5 && sim.player.invuln > 0)
})

test('Stage 5 Air Combat 22 supports free 3D turning, Ace wave -> Overlord-22 boss -> Victory', () => {
  const sim = new AerialSim(0, 4)
  assert.equal(sim.enemies.length, 5, 'Stage 5 starts with 5 Ace fighters')
  const startPos = {...sim.player.pos}
  // Stage 5 default Y-invert: pulling back (y = -1) climbs UP (+Y)
  assert.equal(sim.invertPitch, true)
  for (let i = 0; i < 20; i++) sim.step(step, {x: 0, y: -1})
  assert.ok(sim.player.pos.y > startPos.y + 4, 'Stage 5 default Y-invert: pulling back (y=-1) should climb')
  const midPos = {...sim.player.pos}
  // Bank right (x = +1) for ~0.4s should carve toward +X and auto-level cleanly when released!
  for (let i = 0; i < 25; i++) sim.step(step, {x: 1, y: 0})
  assert.ok(v3Dist(midPos, sim.player.pos) > 30, 'Aircraft flies freely through 3D space')
  assert.ok(sim.player.pos.x > 6, `Banking right should turn toward +X (got x=${sim.player.pos.x.toFixed(1)})`)
  const bankedRoll = Math.abs(sim.player.roll)
  for (let i = 0; i < 45; i++) sim.step(step, {x: 0, y: 0})
  assert.ok(Math.abs(sim.player.roll) < bankedRoll * 0.7, 'Releasing stick should smoothly auto-level wings')

  // Clear Ace wave -> Overlord-22 Sky Fortress spawns
  for (const e of [...sim.enemies]) sim._damageEnemy(e, 999)
  sim.step(step, {})
  assert.ok(sim.boss && sim.boss.kind === 'boss_overlord', 'Overlord-22 Sky Fortress should arrive')

  // Destroy Overlord-22 -> Victory!
  sim._damageEnemy(sim.boss, 9999)
  assert.ok(sim.wrecks.some(w => w.isBoss), 'The fortress should break up before the sortie ends')
  for (let i = 0; i < 60 * 3; i++) sim.step(step, {})
  assert.equal(sim.phase, 'ending', 'The way home should follow')
  sim.skipEnding()
  assert.equal(sim.phase, 'victory')
  assert.equal(sim.wrecks.length, 0)
})

test('the ending climbs away, cuts to the carrier and lands on deck without a jolt', () => {
  for (const [x, y, z, yaw, pitch, roll] of [[0, 92, 0, 0, 0, 0], [-60, 45, -620, 2.4, -0.6, 1.2], [420, 260, -120, -1.5, 0.9, -2.8]]) {
    const sim = new AerialSim(0, 4)
    sim.player.pos = v3(x, y, z)
    sim.player.quat = qFromYXZ(yaw, pitch, roll)
    sim.enemies = []
    for (const k of ['pos', 'quat', 'fov']) sim.camera[k] = computeStageCamera(4, sim.player, 0)[k]
    sim._startEnding()
    const shots = [sim.ending.shot], events = []
    let was = {...sim.player.pos}, eye = {...sim.camera.pos}, shot = 'climb', time = 0, top = 0
    while (sim.phase === 'ending' && time < 40) {
      sim.step(step, {})
      time += step
      events.push(...sim.drainEvents().map(e => e.name || e.type))
      const {ending, player, camera} = sim
      for (const v of [...Object.values(player.pos), ...Object.values(camera.pos), ...Object.values(camera.quat), camera.fov]) assert.ok(Number.isFinite(v))
      if (ending.shot !== shot) shots.push(shot = ending.shot)
      else {
        const near = shot === 'climb' ? 4.6 : 1.6
        assert.ok(v3Dist(was, player.pos) < near, `The fighter jumped ${v3Dist(was, player.pos).toFixed(1)} m in "${shot}"`)
        assert.ok(v3Dist(eye, camera.pos) < near + 1.4, `The camera jumped ${v3Dist(eye, camera.pos).toFixed(1)} m in "${shot}"`)
      }
      if (shot === 'climb') {
        top = Math.max(top, player.pos.y)
        assert.ok(camera.pos.y > bayHeight(camera.pos.x, camera.pos.z) + 4, 'The camera must stay out of the islands')
      }
      was = {...player.pos}
      eye = {...camera.pos}
    }
    assert.equal(sim.phase, 'victory')
    assert.ok(time > 18 && time < 26, `The ending took ${time.toFixed(1)} s`)
    assert.deepEqual(shots, ['climb', 'watch', 'glide', 'touch', 'crane'])
    assert.ok(top > y + 350, 'The fighter should climb high before the cut')
    assert.equal(events.filter(e => e === 'touchdown').length, 2, 'One touchdown, as an event and as a sound')
    assert.equal(events.filter(e => e === 'victory').length, 2)
    // Parked on the ship, wheels down, engine off
    const {local, deck, prop} = sim.ending
    assert.ok(Math.abs(local.x) < 0.1 && Math.abs(local.y - DECK) < 0.1 && Math.abs(local.z) < 6, `Parked at ${local.x}, ${local.y}, ${local.z}`)
    assert.ok(deck > 0.99 && prop < 0.01 && sim.player.gear < 0.01)
  }
  // Skipping lands on the same last picture
  const sim = new AerialSim(1, 4)
  sim.enemies = []
  sim._startEnding()
  for (let i = 0; i < 90; i++) sim.step(step, {})
  sim.skipEnding()
  assert.equal(sim.phase, 'victory')
  assert.equal(sim.ending.shot, 'crane')
  assert.ok(sim.ending.deck > 0.99)
})

test('difficulty levels scale enemies, damage, fire and repairs in order', () => {
  assert.deepEqual(DIFFICULTIES.map(d => d.id), ['easy', 'normal', 'hard'])
  assert.equal(new AerialSim(0, 0).difficulty.id, 'normal')
  assert.equal(new AerialSim(0, 0, {difficulty: 'nonsense'}).difficulty.id, 'normal')
  const measured = DIFFICULTIES.map(({id}) => {
    const sim = new AerialSim(0, 1, {difficulty: id})
    const enemy = sim._makeEnemy('jet', v3(0, 34, -60), {hp: 100, fireCd: 99})
    const boss = sim._makeEnemy('boss_kronos', v3(0, 0, -60), {hp: 1000, isBoss: true, fireCd: 99})
    sim._spawnEnemyBullet(v3(0, 34, -60), v3(0, 0, 100))
    sim.player.hp = sim.player.maxHp
    sim.player.invuln = 0
    sim._damagePlayer(20)
    const lost = sim.player.maxHp - sim.player.hp
    const patched = new AerialSim(0, 1, {difficulty: id})
    patched.player.hp = 20
    patched.triggerNextTransition()
    for (let i = 0; i < 60 * (TRANSITIONS[1].time + 0.4); i++) patched.step(step, {})
    assert.equal(patched.stageIdx, 2)
    return {
      health: enemy.maxHp, boss: boss.maxHp, shot: sim.ebullets.at(-1).vel.z, lost,
      repair: -patched.player.hp, aces: new AerialSim(0, 4, {difficulty: id}).enemies.length
    }
  })
  const [easy, normal, hard] = measured
  for (const key of Object.keys(easy)) {
    assert.ok(easy[key] < normal[key] && normal[key] < hard[key], `${key} should rise with the level: ${measured.map(m => m[key])}`)
  }
  assert.equal(normal.health, 100, 'Normal plays the numbers as written')
  assert.equal(normal.lost, 20)
})

test('free flight never enters an island', () => {
  const sim = new AerialSim(0, 4)
  sim.enemies = [sim._makeEnemy('ace', v3(0, 300, -2000), {hp: 1e9, speed: 0, quat: sim.player.quat, aiSeed: 0, fireCd: 1e9})]
  for (const [x, z, , peak] of BAY) {
    // Aim level at every summit from 330 m out and hold the stick neutral
    sim.player.pos = v3(x, peak * 0.4 + 20, z + 330)
    sim.player.quat = qLookAt(sim.player.pos, v3(x, peak * 0.4 + 20, z))
    for (let i = 0; i < 60 * 5; i++) {
      sim.step(step, {})
      const {pos} = sim.player
      assert.ok(pos.y > bayHeight(pos.x, pos.z) + 5, `Flew into the island at ${x}, ${z}`)
    }
  }
})

test('ground targets stand on the river line and move with the scenery', () => {
  const sim = new AerialSim(0, 2)
  sim._spawnWave(2, 1)
  const bridge = sim.enemies.find(e => e.kind === 'bridge')
  const at = sim.scroll - bridge.pos.z
  for (let i = 0; i < 90; i++) sim.step(step, {})
  assert.ok(Math.abs(sim.scroll - bridge.pos.z - at) < 1.5, 'The bridge must not slide over the ground')
  assert.ok(Math.abs(bridge.pos.x - river(at)) < 0.1, 'The bridge must span the river')
})

test('overhead shots hit ships where the camera shows them', () => {
  const sim = new AerialSim(0, 1)
  const ship = sim._makeEnemy('destroyer', v3(40, 0, -30), {hp: 50, ground: true, sail: 36, radius: 11, fireCd: 99})
  const seen = sim._aimPoint(ship)
  assert.ok(seen.x < 36 && seen.x > 24, 'A ship far below appears nearer the middle of the screen')
  assert.ok(sim._touches(ship, v3(seen.x, 34, seen.z), 1))
  assert.ok(!sim._touches(ship, v3(seen.x + 16, 34, seen.z), 1))
})

test('all three fighter GLB manifests expose Airframe roles and Gear animation', async () => {
  for (const pilot of PILOTS) {
    const data = await readFile(new URL(`../games/aerial-combat/hangar/${pilot.id}.glb`, import.meta.url))
    const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    const spec = gltf.scenes[0].extras
    assert.equal(spec.code, pilot.code)
    assert.ok(spec.span > 10 && spec.length > 9)
    const roles = new Set(gltf.nodes.map(n => n.extras?.role).filter(Boolean))
    for (const req of ['prop', 'gun', 'aileron', 'elevator', 'rudder', 'flap', 'gear']) {
      assert.ok(roles.has(req), `${pilot.code} missing role "${req}"`)
    }
    assert.ok(gltf.animations.some(a => a.name === 'Gear'), `${pilot.code} missing Gear clip`)
  }
})
