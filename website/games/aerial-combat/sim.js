// Headless 5-stage aerial combat simulation with seamless 3D camera transitions.
// Stages:
//   0: side        — Carrier Air Wing (side-scrolling + carrier catapult takeoff)
//   1: vertical    — Strikers 1945 (top-down vertical shmup + medals + bullet curtains)
//   2: isometric   — Blue Max (diagonal isometric + altitude + bombing bridges/depots)
//   3: afterburner — After Burner (behind-tail chase + multi-lock homing missiles + barrel roll)
//   4: free3d      — Air Combat 22 (true 360° 6-DOF arcade dogfighting + Sky Fortress)

import {
  PI, TAU, clamp, lerp, damp, smoothstep, smootherstep, rand,
  v3, v3Clone, v3Add, v3Sub, v3Scale, v3AddScaled, v3Dot, v3Cross, v3Len, v3Dist, v3Norm, v3Lerp,
  qId, qClone, qConj, qFromAxisAngle, qFromYXZ, qMul, qNorm, qSlerp, qRotateV3, qLookAt, basisFromQuat, attitudeFromQuat
} from './math.js'
import {Ending} from './ending.js'
import {ARENA, DIFFICULTIES, PILOTS, STAGES, TRANSITIONS, bayHeight, river} from './config.js'

let nextEntityId = 1
const uid = () => nextEntityId++

export const DECK = 11.9 // Height of the fighter's origin while it stands on the carrier
const CARRIER_SPEED = 9
const BANK = 2.3 // River bank height, matches the terrain
const LEVEL = 34 // Flight level of the vertical stage

// Hit volumes as [x, y, z, radius] in the unit's own frame, nose along -Z.
export const SHAPES = {
  bomber: [[0, 0, 0, 5.6], [-6.5, 0, -1, 3.4], [6.5, 0, -1, 3.4]],
  destroyer: [[0, 3.5, -11, 4.4], [0, 5.5, -2, 5.6], [0, 3.5, 9, 5]],
  bridge: [[0, 4, 0, 8.5], [-15, 4, 0, 8], [15, 4, 0, 8]],
  boss_albatross: [[0, 0, -8, 5.5], [0, 0, 1, 5], [0, 1, 11, 5.5], [-10, 0, 0, 5], [10, 0, 0, 5], [-19, 0, 2, 3.5], [19, 0, 2, 3.5]],
  boss_kronos: [-18, -6, 6, 18].flatMap(z => [[-9, 0, z, 8], [9, 0, z, 8]]),
  boss_zeppelin: [[0, 3, -22, 7.5], [0, 3, -11, 9.6], [0, 3, 2, 9.8], [0, 3, 15, 8], [0, -8, -8, 5]],
  boss_valkyrie: [[0, 0, -2, 8], [-11, 0, 2, 6], [11, 0, 2, 6], [-21, 1, 5, 5], [21, 1, 5, 5]],
  boss_overlord: [[0, 0, 0, 22], [0, 16, 0, 12], [-28, 0, -22, 11], [28, 0, -22, 11], [-28, 0, 22, 11], [28, 0, 22, 11]]
}
// Distance from the origin to the muzzles, forward and up.
const MUZZLE = {
  interceptor: [5, 0], jet: [6, 0], ace: [6, 0], bomber: [7, -1], chopper: [5, -1], destroyer: [11, 4.5], tank: [5, 3.4],
  radar: [0, 9], bridge: [4, 9], boss_albatross: [17, -2], boss_kronos: [14, 8], boss_zeppelin: [26, -8], boss_valkyrie: [-6, -2], boss_overlord: [0, 6]
}

// Canonical starting player pose for each stage (guaranteed continuous hand-off from transitions).
export function stageStartPlayer(stageIdx) {
  switch (stageIdx) {
    case 0: return {pos: v3(0, DECK, 34), quat: qId(), speed: 62}
    case 1: return {pos: v3(0, LEVEL, 14), quat: qId(), speed: 88}
    case 2: return {pos: v3(0, 26, 14), quat: qId(), speed: 78}
    case 3: return {pos: v3(0, 34, 0), quat: qId(), speed: 178}
    default: return {pos: v3(0, 92, 0), quat: qId(), speed: 122}
  }
}

// Compute ideal camera pose {pos, quat, fov} for any stage given player state.
export function computeStageCamera(stageIdx, player, boostFactor = 0) {
  const p = player.pos
  if (stageIdx === 0) {
    // Carrier Air Wing: side profile looking from +X toward -X; fighter nose (-Z) points screen-right.
    const yOff = (p.y - 33) * 0.52
    const eye = v3(104, 22 + yOff * 0.25, -3)
    const target = v3(0, 29.5 + yOff, -3)
    return {pos: eye, quat: qLookAt(eye, target, v3(0, 1, 0)), fov: 25.5}
  }
  if (stageIdx === 1) {
    // Strikers 1945: heroic overhead vertical shooter; fighter nose (-Z) points screen-up.
    const eye = v3(p.x * 0.3, 148, 20)
    const target = v3(p.x * 0.26, 26, -5)
    return {pos: eye, quat: qLookAt(eye, target, v3(0, 0, -1)), fov: 31}
  }
  if (stageIdx === 2) {
    // Blue Max: diagonal 45° isometric; fighter nose (-Z) flies bottom-left -> top-right.
    const eye = v3(p.x * 0.42 + 84, 78, 84)
    const target = v3(p.x * 0.36, 15, -13)
    return {pos: eye, quat: qLookAt(eye, target, v3(0, 1, 0)), fov: 25}
  }
  if (stageIdx === 3) {
    // After Burner: heroic behind-the-tail chase with fighter framed in lower-center third & sunset sky above!
    const eye = v3(p.x * 0.68, p.y * 0.86 + 8.6, p.z + 22.5)
    const target = v3(p.x * 0.4, p.y * 0.86 + 3.4, p.z - 165)
    const tilt = -player.bank * 0.34
    const up = v3(Math.sin(tilt), Math.cos(tilt), 0)
    return {pos: eye, quat: qLookAt(eye, target, up), fov: 60 + boostFactor * 11}
  }
  // Stage 4: Air Combat 22 — true 3D chase camera behind the aircraft's 3D basis.
  const {forward, up: pUp} = basisFromQuat(player.quat)
  const worldUp = v3(0, 1, 0)
  // Blend aircraft up with world up so inverted loops stay fluid and readable.
  const camUp = v3Norm(v3Lerp(worldUp, pUp, 0.55), worldUp)
  const eye = v3Add(v3AddScaled(p, forward, -23.5), v3Scale(camUp, 6.2))
  const target = v3AddScaled(p, forward, 130)
  return {pos: eye, quat: qLookAt(eye, target, camUp), fov: 58 + boostFactor * 12}
}

export class AerialSim {
  constructor(pilotIdx = 0, startStage = 0, options = {}) {
    this.pilotIdx = clamp(pilotIdx, 0, PILOTS.length - 1)
    this.pilot = PILOTS[this.pilotIdx]
    this.invertPitch = options.invertPitch ?? true
    this.difficulty = DIFFICULTIES.find(d => d.id === options.difficulty) || DIFFICULTIES[1]

    this.stageIdx = clamp(startStage, 0, STAGES.length - 1)
    this.stage = STAGES[this.stageIdx]
    this.phase = 'stage' // 'stage' | 'transition' | 'ending' | 'victory' | 'gameover'
    this.ending = null

    this.score = 0
    this.combo = 1
    this.comboTimer = 0
    this.kills = 0
    this.totalTime = 0
    this.stageTime = 0
    // Distance flown along the world strip, and where its regions begin
    this.scroll = 0
    this.scrollSpeed = this.stageIdx === 0 ? CARRIER_SPEED : this.stage.scroll
    this.edges = [0, 1, 2, 3].map(k => k >= this.stageIdx ? 1e7 : k === 3 ? -TRANSITIONS[3].behind : -1e6)
    this.bay = 0
    this.carrierZ = this.stageIdx === 0 ? 14 : null
    this.weaponLevel = 1
    this.events = [] // Drained each frame by game/world/audio

    // Player state
    const start = stageStartPlayer(this.stageIdx)
    this.player = {
      pos: v3Clone(start.pos),
      vel: v3(0, 0, 0),
      quat: qClone(start.quat),
      pitch: 0,
      roll: 0,
      yaw: 0,
      bank: 0,
      speed: start.speed,
      hp: this.pilot.maxHp,
      maxHp: this.pilot.maxHp,
      missiles: this.pilot.missileCap,
      maxMissiles: this.pilot.missileCap,
      missileRegen: 0,
      overdrive: 100, // Full bar ready for dramatic saves!
      overdriveFlash: 0,
      invuln: 2.0,
      gear: this.stageIdx === 0 ? 0 : 1,
      flaps: this.stageIdx === 0 ? 0.6 : 0,
      firing: false,
      fireCd: 0,
      missileCd: 0,
      boosting: false,
      barrelRoll: 0,
      barrelDir: 1,
      controls: {pitch: 0, roll: 0, yaw: 0, flaps: 0},
      propAngle: 0,
      reticle: v3(0, 0.5, -18),
      reticleLocked: false
    }

    // Active entities
    this.enemies = []
    this.bullets = [] // Player projectiles (cannon, missile, bomb)
    this.ebullets = [] // Enemy projectiles (plasma, flak, missile)
    this.pickups = [] // Powerups & Strikers medals
    this.wrecks = [] // Shot-down units still falling
    this.locks = [] // Locked target IDs (After Burner & Air Combat 22)
    this.primaryTargetId = null

    // Stage wave & boss pacing
    this.waveTimer = 1.6
    this.waveCount = 0
    this.boss = null
    this.bossSpawned = false
    this.bossDeathTimer = 0
    this.stage5Wave = 0
    this.missileAlert = 0
    this.screenShake = 0
    this.carrierLaunch = this.stageIdx === 0 ? -0.9 : 99 // Catapult fires at 0, wheels up by 3.2 s

    // Camera state (smoothly tracked)
    const initCam = computeStageCamera(this.stageIdx, this.player, 0)
    this.camera = {
      pos: v3Clone(initCam.pos),
      quat: qClone(initCam.quat),
      fov: initCam.fov
    }

    // Transition interpolation state
    this.transition = null
    this.envBlend = {from: this.stageIdx, to: this.stageIdx, t: 1}

    // Spawn initial Stage 5 wave immediately if starting directly on Stage 5
    if (this.stageIdx === 4) this._spawnStage5Aces()

    this.emit('stageStart', {stage: this.stage, pilot: this.pilot})
    this.emit('radio', {mood: 'focus', text: this.pilot.quotes.launch})
  }

  emit(type, data = {}) {
    this.events.push({type, ...data})
  }

  drainEvents() {
    const out = this.events
    this.events = []
    return out
  }

  // Allow jumping straight into the next smooth transition (e.g., from pause menu showcase).
  triggerNextTransition() {
    if (this.phase !== 'stage' || this.stageIdx >= STAGES.length - 1) return false
    this.enemies = []
    this.boss = null
    this.bossDeathTimer = 0
    this._startTransition(this.stageIdx + 1)
    return true
  }

  step(dt, input = {}) {
    dt = clamp(dt, 0, 0.05)
    if (this.phase === 'ending' || this.phase === 'victory' || this.phase === 'gameover') {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.8)
      this._stepWrecks(dt)
      this.ending?.step(dt)
      if (this.phase === 'ending' && this.ending.done) this._finish()
      return
    }

    this.totalTime += dt
    this.player.propAngle += dt * (this.player.boosting ? 56 : 44)
    this.screenShake = Math.max(0, this.screenShake - dt * 2.8)
    this.missileAlert = Math.max(0, this.missileAlert - dt)
    this.player.overdriveFlash = Math.max(0, this.player.overdriveFlash - dt)
    this.player.invuln = Math.max(0, this.player.invuln - dt)
    if (this.comboTimer > 0) {
      this.comboTimer -= dt
      if (this.comboTimer <= 0) this.combo = 1
    }

    // Passive missile reload so you always have tactical specials.
    if (this.player.missiles < this.player.maxMissiles) {
      this.player.missileRegen += dt
      const interval = this.stageIdx === 3 ? 2.4 : 4.2
      if (this.player.missileRegen >= interval) {
        this.player.missileRegen = 0
        this.player.missiles++
      }
    }
    this.player.overdrive = Math.min(100, this.player.overdrive + dt * 3.8)

    if (this.phase === 'transition') {
      this._stepTransition(dt)
      this._stepPickups(dt)
      this._stepWrecks(dt)
      return
    }

    this.stageTime += dt
    if (this.stageIdx === 4) this.scrollSpeed = 0
    else {
      const cruise = this.carrierLaunch < 0.9 ? CARRIER_SPEED : this.stage.scroll * (this.player.boosting ? 1.35 : 1)
      this.scrollSpeed = damp(this.scrollSpeed, cruise, this.stageIdx === 0 ? 1.1 : 2.2, dt)
    }
    this.scroll += this.scrollSpeed * dt
    if (this.carrierZ !== null) {
      this.carrierZ += (this.scrollSpeed - CARRIER_SPEED) * dt
      if (this.carrierZ > 420) this.carrierZ = null
    }
    const before = v3Clone(this.player.pos)

    // Handle Overdrive / Special Bomb / Barrel-Roll trigger
    if (input.special) this._triggerSpecial(input)

    // Stage-specific player movement & camera
    if (this.stageIdx === 0) this._stepPlayerSide(dt, input)
    else if (this.stageIdx === 1) this._stepPlayerVertical(dt, input)
    else if (this.stageIdx === 2) this._stepPlayerIsometric(dt, input)
    else if (this.stageIdx === 3) this._stepPlayerAfterBurner(dt, input)
    else this._stepPlayerFree3D(dt, input)
    if (dt > 0) this.player.vel = v3Scale(v3Sub(this.player.pos, before), 1 / dt)

    // Weapons
    this._stepWeapons(dt, input)

    // Enemy spawning & boss logic
    this._stepStageDirector(dt)

    // Update entities
    this._stepEnemies(dt)
    this._stepBullets(dt)
    this._stepEnemyBullets(dt)
    this._stepPickups(dt)
    this._stepWrecks(dt)

    // Target locking (After Burner multi-lock & Air Combat 22 primary lock)
    this._stepTargetLocking()

    // Smoothly track ideal stage camera
    const desired = computeStageCamera(this.stageIdx, this.player, this.player.boosting ? 1 : 0)
    const camLambda = this.stageIdx === 4 ? 6.5 : 10
    // Ride along with a free-flying fighter, so speed alone never opens a gap
    if (this.stageIdx === 4) this.camera.pos = v3Add(this.camera.pos, v3Sub(this.player.pos, before))
    this.camera.pos = {
      x: damp(this.camera.pos.x, desired.pos.x, camLambda, dt),
      y: damp(this.camera.pos.y, desired.pos.y, camLambda, dt),
      z: damp(this.camera.pos.z, desired.pos.z, camLambda, dt)
    }
    this.camera.quat = qSlerp(this.camera.quat, desired.quat, 1 - Math.exp(-camLambda * dt))
    this.camera.fov = damp(this.camera.fov, desired.fov, 7, dt)
  }

  // ------------------------------------------------------- Stage 1: Side-Scroll
  _stepPlayerSide(dt, input) {
    const p = this.player
    const spd = 46 * this.pilot.speed
    if (this.carrierLaunch < 3.2) {
      this.carrierLaunch += dt
      if (this.carrierLaunch < 1.55) {
        // Catapult stroke down the deck, then rotate
        const t = clamp(this.carrierLaunch / 1.55, 0, 1)
        const run = t * t * (1.6 - 0.6 * t)
        p.pos.x = 0
        p.pos.z = lerp(34, -14, run)
        p.pos.y = DECK + Math.max(0, t - 0.74) ** 2 * 42
        p.gear = 0
        p.flaps = 0.65
        p.pitch = smoothstep((t - 0.62) / 0.38) * 0.2
        p.quat = qFromYXZ(0, p.pitch, 0)
        p.controls = {pitch: p.pitch * 3, roll: 0, yaw: 0, flaps: p.flaps}
        p.speed = lerp(4, 74, run)
        return
      }
      const gt = clamp((this.carrierLaunch - 1.55) / 1.55, 0, 1)
      p.gear = smootherstep(gt)
      p.flaps = lerp(0.65, 0, gt)
      if (!input.y) {
        p.pos.y = damp(p.pos.y, 34, 1.9 * smoothstep(gt * 3), dt)
        p.pitch = damp(p.pitch, 0.2 * (1 - gt), 4, dt)
      }
    } else {
      p.gear = 1
      p.flaps = damp(p.flaps, 0, 5, dt)
    }

    const moveZ = -(input.x || 0) // Right (+input.x) moves toward -Z (screen right)
    const moveY = (input.y || 0)
    p.pos.x = damp(p.pos.x, 0, 10, dt)
    p.pos.z = clamp(p.pos.z + moveZ * spd * 1.05 * dt, -32, 28)
    p.pos.y = clamp(p.pos.y + moveY * spd * dt, 8, 60)

    const targetPitch = clamp(moveY * 0.34, -0.38, 0.38)
    const targetRoll = clamp(-moveY * 0.36 + (input.x || 0) * 0.14, -0.45, 0.45)
    if (this.carrierLaunch >= 3.2 || input.y) p.pitch = damp(p.pitch, targetPitch, 11, dt)
    p.roll = damp(p.roll, targetRoll, 10, dt)
    p.bank = p.roll
    p.quat = qFromYXZ(0, p.pitch, -p.roll)
    p.controls = {pitch: moveY, roll: -moveY * 0.6, yaw: 0, flaps: p.flaps}
    p.speed = 68 + (input.x || 0) * 18
    p.boosting = !!(input.boost && p.overdrive > 5)
  }

  // ------------------------------------------------------- Stage 2: Vertical
  _stepPlayerVertical(dt, input) {
    const p = this.player
    const spd = 62 * this.pilot.speed
    const mx = input.x || 0
    const my = input.y || 0 // Up (+1) moves toward -Z (top of screen)
    p.pos.x = clamp(p.pos.x + mx * spd * dt, -48, 48)
    p.pos.z = clamp(p.pos.z - my * spd * 0.88 * dt, -34, 30)
    p.pos.y = damp(p.pos.y, LEVEL, 8, dt)
    p.gear = 1

    const targetRoll = clamp(mx * 0.78, -0.82, 0.82)
    const targetPitch = clamp(my * 0.16, -0.2, 0.2)
    p.roll = damp(p.roll, targetRoll, 13, dt)
    p.pitch = damp(p.pitch, targetPitch, 10, dt)
    p.bank = p.roll
    p.quat = qFromYXZ(0, p.pitch, -p.roll)
    p.controls = {pitch: my * 0.4, roll: mx, yaw: mx * 0.4, flaps: 0}
    p.speed = 96 + my * 18
    p.boosting = false
  }

  // ------------------------------------------------------- Stage 3: Isometric (Blue Max)
  _stepPlayerIsometric(dt, input) {
    const p = this.player
    const spd = 46 * this.pilot.speed
    const mx = input.x || 0 // Lateral across the river valley
    const my = input.y || 0 // Climb / Dive altitude!
    p.pos.x = clamp(p.pos.x + mx * spd * dt, -44, 44)
    p.pos.y = clamp(p.pos.y + my * spd * 0.78 * dt, 9, 48)
    p.pos.z = damp(p.pos.z, 14, 7, dt)
    p.gear = 1

    const targetRoll = clamp(mx * 0.62, -0.68, 0.68)
    const targetPitch = clamp(my * 0.34, -0.38, 0.38)
    p.roll = damp(p.roll, targetRoll, 11, dt)
    p.pitch = damp(p.pitch, targetPitch, 11, dt)
    p.bank = p.roll
    p.quat = qFromYXZ(-mx * 0.14, p.pitch, -p.roll)
    p.controls = {pitch: my, roll: mx, yaw: mx * 0.5, flaps: p.pos.y < 15 ? 0.35 : 0}
    p.speed = 82
    p.boosting = false

    // Ground bomb sight reticle directly ahead on river/valley floor
    const leadZ = 18 + p.pos.y * 0.74
    p.reticle = v3(p.pos.x, BANK, p.pos.z - leadZ)
    p.reticleLocked = this.enemies.some(e =>
      e.ground && Math.hypot(e.pos.x - p.reticle.x, e.pos.z - p.reticle.z) < e.radius + 9
    )
  }

  // ------------------------------------------------------- Stage 4: After Burner
  _stepPlayerAfterBurner(dt, input) {
    const p = this.player
    const spd = 68 * this.pilot.speed
    const mx = input.x || 0
    const rawY = input.y || 0
    const my = this.invertPitch ? -rawY : rawY

    p.pos.x = clamp(p.pos.x + mx * spd * dt, -40, 40)
    p.pos.y = clamp(p.pos.y + my * spd * 0.8 * dt, 13, 56)
    p.pos.z = damp(p.pos.z, 0, 8, dt)
    p.gear = 1

    // Evasive barrel roll spin
    let spinRoll = 0
    if (p.barrelRoll > 0) {
      p.barrelRoll = Math.max(0, p.barrelRoll - dt * 1.95)
      spinRoll = p.barrelDir * (1 - p.barrelRoll) * TAU
      p.invuln = Math.max(p.invuln, 0.12)
    }

    const targetBank = clamp(mx * 0.88, -0.92, 0.92)
    const targetPitch = clamp(my * 0.42, -0.46, 0.46)
    p.bank = damp(p.bank, targetBank, 11, dt)
    p.pitch = damp(p.pitch, targetPitch, 11, dt)
    p.roll = p.bank + spinRoll
    p.quat = qFromYXZ(-mx * 0.22, p.pitch, -p.roll)
    p.controls = {pitch: my, roll: mx, yaw: mx * 0.5, flaps: 0}
    p.boosting = !!(input.boost)
    p.speed = this.scrollSpeed
  }

  // ------------------------------------------------------- Stage 5: Air Combat 22 (True 3D)
  _stepPlayerFree3D(dt, input) {
    const p = this.player
    p.gear = 1
    const mx = input.x || 0
    const rawY = input.y || 0
    const my = this.invertPitch ? -rawY : rawY

    p.boosting = !!input.boost
    const airbrake = !!input.brake
    const targetSpd = p.boosting ? 182 * this.pilot.speed : airbrake ? 72 : 122 * this.pilot.speed
    p.speed = damp(p.speed, targetSpd, 4.5, dt)
    p.flaps = damp(p.flaps, airbrake ? 0.7 : 0, 6, dt)

    // True 3D quaternion flight with arcade-accessible coordinated turns + gentle auto-leveling!
    const turnMul = airbrake ? 1.32 : 1.0
    const rollRate = 2.35 * turnMul
    const pitchRate = 1.65 * turnMul

    // Local body-axis roll & pitch
    if (Math.abs(mx) > 0.01) {
      p.quat = qNorm(qMul(p.quat, qFromAxisAngle(0, 0, 1, -mx * rollRate * dt)))
    }
    if (Math.abs(my) > 0.01) {
      p.quat = qNorm(qMul(p.quat, qFromAxisAngle(1, 0, 0, my * pitchRate * dt)))
    }

    const att = attitudeFromQuat(p.quat)
    // Bank-to-turn world yaw (like Ace Combat / Air Combat 22!):
    // Rolling right (mx > 0) gives att.roll < 0; negative Y-yaw turns nose (-Z) toward +X (right)!
    const bankTurn = Math.sin(att.roll) * 1.38 * turnMul
    const directYaw = -mx * 0.55
    const yawStep = (bankTurn + directYaw) * dt
    if (Math.abs(yawStep) > 1e-5) {
      p.quat = qNorm(qMul(qFromAxisAngle(0, 1, 0, yawStep), p.quat))
    }

    // Gentle auto-leveling only when player releases roll stick and isn't upside-down mid-loop
    if (Math.abs(mx) < 0.04 && Math.abs(att.pitch) < 1.15 && Math.abs(att.roll) < 1.35) {
      const levelStep = -att.roll * Math.min(1, dt * 2.2)
      p.quat = qNorm(qMul(p.quat, qFromAxisAngle(0, 0, 1, levelStep)))
    }

    const {forward} = basisFromQuat(p.quat)
    p.vel = v3Scale(forward, p.speed)
    p.pos = v3AddScaled(p.pos, forward, p.speed * dt)

    // Sea, island slopes and ceiling push the nose away before contact
    const ahead = v3AddScaled(p.pos, forward, p.speed * 0.55)
    const floor = Math.max(bayHeight(p.pos.x, p.pos.z), bayHeight(ahead.x, ahead.z)) + 14
    if (p.pos.y < floor + 26 && forward.y < 0.25) {
      const urgency = clamp(1 - (p.pos.y - floor) / 26, 0, 1)
      p.quat = qSlerp(p.quat, qLookAt(v3(), v3(forward.x, 0.45, forward.z), basisFromQuat(p.quat).up), clamp(urgency * dt * 4.2, 0, 0.3))
    }
    p.pos.y = clamp(p.pos.y, bayHeight(p.pos.x, p.pos.z) + 7, 420)
    if (p.pos.y > 380 && forward.y > 0) p.quat = qSlerp(p.quat, qLookAt(v3(), v3(forward.x, -0.2, forward.z)), clamp(dt * 2, 0, 0.2))

    // The bay is a round arena. Outside it the fighter is eased back toward the middle.
    const horizDist = Math.hypot(p.pos.x, p.pos.z - ARENA.z)
    if (horizDist > ARENA.radius) {
      const targetQ = qLookAt(p.pos, v3(0, 110, ARENA.z), v3(0, 1, 0))
      p.quat = qSlerp(p.quat, targetQ, clamp((horizDist - ARENA.radius) / 140 * dt * 2.4, 0, 0.2))
    }

    const finalAtt = attitudeFromQuat(p.quat)
    p.pitch = finalAtt.pitch
    p.roll = finalAtt.roll
    p.bank = finalAtt.roll
    p.yaw = finalAtt.heading
    p.controls = {pitch: my, roll: mx, yaw: mx * 0.4, flaps: p.flaps}
  }

  // ------------------------------------------------------- Special / Overdrive
  _triggerSpecial(input) {
    const p = this.player
    // In Stage 4 (After Burner), quick tap performs a barrel roll if overdrive < 100, or unleashes overdrive if full!
    if (this.stageIdx === 3 && p.overdrive < 100) {
      if (p.barrelRoll <= 0) {
        p.barrelRoll = 1.0
        p.barrelDir = (input.x || 0) < 0 ? -1 : 1
        this.emit('sfx', {name: 'missile'})
      }
      return
    }
    if (p.overdrive < 100) return

    p.overdrive = 0
    p.overdriveFlash = 1.2
    p.invuln = Math.max(p.invuln, 2.4)
    this.screenShake = Math.max(this.screenShake, 0.75)

    // Clear all enemy bullets & slam all visible enemies with faction-colored shockwave!
    const cleared = this.ebullets.length
    this.ebullets = []
    this.score += cleared * 25
    for (const e of [...this.enemies]) {
      this._damageEnemy(e, e.isBoss ? e.maxHp * 0.12 : 120 * this.difficulty.health)
    }
    this.emit('overdrive', {pos: v3Clone(p.pos), color: this.pilot.color})
    this.emit('sfx', {name: 'overdrive'})
    this.emit('radio', {mood: 'good', text: this.pilot.quotes.overdrive})
  }

  // ------------------------------------------------------- Weapons
  _stepWeapons(dt, input) {
    const p = this.player
    p.fireCd = Math.max(0, p.fireCd - dt)
    p.missileCd = Math.max(0, p.missileCd - dt)
    const canShoot = !(this.stageIdx === 0 && this.carrierLaunch < 1.35)
    p.firing = !!(input.fire && canShoot)

    if (p.firing && p.fireCd <= 0) {
      p.fireCd = 0.11 / this.pilot.fireRate
      this._fireCannons()
    }

    if (input.missile && canShoot && p.missileCd <= 0) {
      if (this.stageIdx === 2) {
        // Stage 3 Blue Max: unlimited whistling bombs on a crisp cadence!
        p.missileCd = 0.42
        this._dropBomb()
      } else if (p.missiles > 0) {
        p.missileCd = this.stageIdx === 3 ? 0.34 : 0.45
        this._fireMissiles()
      }
    }
  }

  _fireCannons() {
    const p = this.player
    const {forward, right, up} = basisFromQuat(p.quat)
    const speed = this.stageIdx === 4 ? 520 : this.stageIdx === 3 ? 420 : 270
    const dmg = this.pilot.gunDamage * (1 + (this.weaponLevel - 1) * 0.18)
    const offsets = this.weaponLevel >= 3 ? [-2.6, 0, 2.6] : [-1.9, 1.9]

    // Smart aim direction in stages 0-3 keeps shooting super crisp & satisfying
    let baseDir = this.stageIdx === 4 ? forward : v3(0, 0, -1)
    if (this.stageIdx === 0) {
      // Side scroll shoots straight right (-Z) with subtle pitch follow
      baseDir = v3Norm(v3(0, Math.sin(p.pitch) * 0.25, -1))
    } else if (this.stageIdx === 2) {
      // Blue Max: shoot forward; when diving low, angle slightly downward to strafe ground targets
      baseDir = v3Norm(v3(0, p.pos.y < 24 ? -0.2 : 0, -1))
    } else if (this.stageIdx === 3) {
      // After Burner: gentle aim assist toward locked target in forward cone
      const target = this._findBestConeTarget(0.9, 420)
      if (target) baseDir = v3Norm(v3Sub(target.pos, p.pos))
    } else if (this.stageIdx === 4) {
      // Air Combat 22: slight lead magnet inside HUD gun pipper
      const target = this._findBestConeTarget(0.955, 520)
      if (target) {
        const dist = v3Dist(target.pos, p.pos)
        const leadPos = v3AddScaled(target.pos, target.vel || v3(), dist / speed * 0.75)
        baseDir = v3Norm(v3Sub(leadPos, p.pos))
      }
    }

    for (const off of offsets) {
      const spreadYaw = this.stageIdx === 1 && this.weaponLevel >= 2 ? off * 0.032 : 0
      const spreadPitch = this.stageIdx === 0 && this.weaponLevel >= 3 ? off * 0.025 : 0
      let dir = v3Clone(baseDir)
      if (spreadYaw) dir = v3Norm(v3(dir.x + Math.sin(spreadYaw), dir.y, dir.z))
      if (spreadPitch) dir = v3Norm(v3(dir.x, dir.y + Math.sin(spreadPitch), dir.z))

      const spawn = this.stageIdx === 0
        ? v3Add(p.pos, v3(0, off * 0.35, -5.2))
        : v3Add(v3AddScaled(p.pos, forward, 5.2), v3Scale(right, off))

      this.bullets.push({
        id: uid(),
        kind: 'cannon',
        pos: spawn,
        vel: v3Scale(dir, speed),
        dmg,
        life: this.stageIdx >= 3 ? 1.4 : 0.8,
        radius: this.stageIdx === 4 ? 3.2 : 2.2,
        color: this.pilot.tracerColor
      })
    }
    this.emit('sfx', {name: 'cannon', pilotIdx: this.pilotIdx})
  }

  _fireMissiles() {
    const p = this.player
    const {forward, right} = basisFromQuat(p.quat)

    // Stage 4 After Burner launches up to 4 simultaneous missiles at all locked targets!
    const targets = this.stageIdx === 3 && this.locks.length > 0
      ? this.locks.slice(0, Math.min(4, p.missiles))
      : [this.primaryTargetId || this._nearestEnemy()?.id || null]

    const count = targets.length
    p.missiles = Math.max(0, p.missiles - count)

    targets.forEach((tid, i) => {
      const side = (i % 2 === 0 ? -1 : 1) * (2.6 + Math.floor(i / 2) * 1.4)
      const dir = this.stageIdx === 4 ? forward : v3(0, 0, -1)
      const spawn = v3Add(v3AddScaled(p.pos, dir, 3), v3Scale(right, side))
      this.bullets.push({
        id: uid(),
        kind: 'missile',
        pos: spawn,
        vel: v3Add(v3Scale(dir, this.stageIdx === 4 ? 190 : 90), this.stageIdx === 0 ? v3(0, side * 9, 0) : v3Add(v3Scale(right, side * 12), v3(0, i % 2 ? 10 : -6, 0))),
        targetId: tid,
        dmg: 62,
        life: 3.4,
        age: 0,
        radius: 3.6,
        speed: this.stageIdx === 4 ? 330 : this.stageIdx === 3 ? 340 : 190
      })
    })
    this.emit('sfx', {name: 'missile'})
  }

  _dropBomb() {
    const p = this.player
    // Exact parabolic velocity so the bomb lands right on p.reticle!
    const fallTime = Math.sqrt(Math.max(0.25, 2 * Math.max(4, p.pos.y) / 68))
    const dz = (p.reticle.z - p.pos.z) / fallTime
    this.bullets.push({
      id: uid(),
      kind: 'bomb',
      pos: v3(p.pos.x, p.pos.y - 2.2, p.pos.z - 1.5),
      vel: v3(0, -4, dz),
      dmg: 95,
      life: 3.0,
      radius: 13.5,
      gravity: 68
    })
    this.emit('sfx', {name: 'bomb'})
  }

  // ------------------------------------------------------- Stage Director
  _stepStageDirector(dt) {
    // Handle boss death celebration -> smooth transition!
    if (this.bossDeathTimer > 0) {
      this.bossDeathTimer -= dt
      if (this.bossDeathTimer <= 0) {
        this.boss = null
        if (this.stageIdx < STAGES.length - 1) {
          this._startTransition(this.stageIdx + 1)
        } else {
          this._startEnding()
        }
      }
      return
    }

    // Stage 5 (Air Combat 22) is objective-based: Wave 1 Aces -> Wave 2 Overlord-22 Fortress Boss!
    if (this.stageIdx === 4) {
      if (this.stage5Wave === 0 && this.enemies.length === 0) {
        this.stage5Wave = 1
        this._spawnBoss(4)
      }
      return
    }

    // Stages 0-3: wave pacing -> Boss arrival!
    if (!this.bossSpawned && this.stageTime >= this.stage.duration) {
      this._spawnBoss(this.stageIdx)
      return
    }

    if (!this.bossSpawned) {
      this.waveTimer -= dt
      if (this.waveTimer <= 0) {
        this.waveCount++
        this._spawnWave(this.stageIdx, this.waveCount)
        this.waveTimer = (this.stageIdx === 3 ? 2.5 : this.stageIdx === 1 ? 2.6 : 3.0) * this.difficulty.wave
      }
    }
  }

  _spawnWave(stageIdx, n) {
    const add = (kind, pos, extra) => this.enemies.push(this._makeEnemy(kind, pos, extra))
    if (stageIdx === 0) {
      // Stage 1: Carrier Air Wing — sine-wave interceptors, choppers, naval gunboats
      const pattern = n % 3
      if (pattern === 1) {
        const baseY = rand(24, 48)
        for (let i = 0; i < 4; i++) {
          add('interceptor', v3(0, baseY + (i % 2 ? 5 : -5), -66 - i * 15), {
            hp: 26, score: 150, vel: v3(0, 0, 36), pattern: 'sineY', phase: i * 0.7, amp: 8, fireCd: rand(0.9, 1.8)
          })
        }
      } else if (pattern === 2) {
        add('destroyer', v3(-9, 0, -84), {hp: 95, score: 450, ground: true, sail: 19, radius: 11, fireCd: 1.4})
        for (let i = 0; i < 2; i++) {
          add('chopper', v3(0, 28 + i * 16, -66 - i * 16), {
            hp: 42, score: 240, vel: v3(0, 0, 26), pattern: 'hoverSide', fireCd: 1.1
          })
        }
      } else {
        add('bomber', v3(0, rand(30, 46), -74), {hp: 105, score: 500, vel: v3(0, 0, 20), radius: 8.5, fireCd: 0.9})
        for (const dy of [-13, 13]) {
          add('interceptor', v3(0, 36 + dy, -62), {hp: 26, score: 160, vel: v3(0, 0, 34), fireCd: 1.3})
        }
      }
    } else if (stageIdx === 1) {
      // Stage 2: Strikers 1945 — V-formations, bullet-ring bombers, AA cruisers
      const pattern = n % 3
      if (pattern === 1) {
        const cx = rand(-22, 22)
        for (let i = -2; i <= 2; i++) {
          add('interceptor', v3(cx + i * 13, LEVEL, -58 - Math.abs(i) * 9), {
            hp: 28, score: 180, vel: v3(0, 0, 38), pattern: 'swoopX', phase: i * 0.5, fireCd: 0.85 + Math.abs(i) * 0.25
          })
        }
      } else if (pattern === 2) {
        const side = rand() < 0.5 ? -1 : 1
        add('destroyer', v3(side * rand(16, 38), 0, -88), {hp: 115, score: 520, ground: true, sail: 18, radius: 11, fireCd: 0.85})
        add('bomber', v3(-side * rand(6, 28), LEVEL, -60), {
          hp: 120, score: 600, vel: v3(0, 0, 19), radius: 8.5, pattern: 'ringFire', fireCd: 0.95
        })
      } else {
        for (let i = 0; i < 4; i++) {
          const sx = i % 2 === 0 ? -46 : 46
          add('interceptor', v3(sx, LEVEL, -52 - i * 11), {hp: 30, score: 200, vel: v3(-Math.sign(sx) * 22, 0, 32), fireCd: 0.9})
        }
      }
    } else if (stageIdx === 2) {
      // Stage 3: Blue Max — targets stand on the river, its road and its railway
      const pattern = n % 3, at = z => river(this.scroll - z)
      if (pattern === 1) {
        add('bridge', v3(at(-190), 0, -190), {hp: 90, score: 650, ground: true, radius: 13, fireCd: 3.4})
        add('tank', v3(at(-214) + 39.5, BANK, -214), {hp: 60, score: 320, ground: true, sail: -5, lane: 39.5, radius: 7, fireCd: 3})
        add('interceptor', v3(rand(-24, 24), rand(24, 40), -128), {hp: 34, score: 220, vel: v3(0, 0, 40), fireCd: 1.1})
      } else if (pattern === 2) {
        const side = n % 2 === 0 ? -34 : 33
        add('depot', v3(at(-186) + side, BANK, -186), {hp: 65, score: 420, ground: true, radius: 10, dropsRepair: true, fireCd: 99})
        add('tank', v3(at(-170) + 39.5, BANK, -170), {hp: 60, score: 380, ground: true, sail: 6, lane: 39.5, radius: 7, fireCd: 2.4})
        add('destroyer', v3(at(-236), 0, -236), {hp: 85, score: 460, ground: true, sail: 8, lane: 0, radius: 10, fireCd: 3.6})
      } else {
        const side = rand() < 0.5 ? -33 : 32
        add('radar', v3(at(-184) + side, BANK, -184), {hp: 75, score: 450, ground: true, radius: 8.5, fireCd: 2.6})
        for (const alt of [18, 38]) {
          add('interceptor', v3(rand(-24, 24), alt, -132), {
            hp: 34, score: 240, vel: v3(0, 0, 42), pattern: 'sineX', amp: 14, fireCd: 1.0
          })
        }
      }
    } else if (stageIdx === 3) {
      // Stage 4: After Burner — formations rushing out of the low sun, others overtaking from behind
      const count = n % 2 === 0 ? 4 : 3
      const cx = rand(-22, 22), cy = rand(24, 46)
      if (n % 3 === 0) {
        for (const side of [-1, 1]) {
          add('jet', v3(side * 30, cy + side * 4, 46), {
            hp: 32, score: 360, vel: v3(0, 0, -74), radius: 7.5, pattern: 'overtake', phase: side, fireCd: 2.6
          })
        }
      }
      for (let i = 0; i < count; i++) {
        add('jet', v3(cx + (i - (count - 1) / 2) * 15, clamp(cy + (i % 2 ? -4 : 4), 18, 52), -560 - i * 30), {
          hp: 32, score: 320, vel: v3(0, 0, 150), radius: 7.5, pattern: 'afterburnerWeave', phase: i * 1.1, fireCd: rand(1.6, 2.4)
        })
      }
    }
  }

  _spawnStage5Aces() {
    const ring = this.difficulty.aces
    for (let i = 0; i < ring; i++) {
      const ang = (i / ring) * TAU
      const r = 230 + (i % 2) * 90
      this.enemies.push(this._makeEnemy('ace', v3(Math.sin(ang) * r, 120 + (i % 3) * 30, ARENA.z - 90 - Math.cos(ang) * r * 0.7), {
        hp: 74, score: 850, radius: 8,
        speed: 94 + i * 4,
        quat: qFromYXZ(ang + PI, 0, 0),
        vel: v3(0, 0, 0),
        aiSeed: i * 1.7,
        fireCd: 2.4 + i * 0.4
      }))
    }
  }

  _spawnBoss(stageIdx) {
    this.bossSpawned = true
    const cfg = STAGES[stageIdx]
    const bossTypes = ['boss_albatross', 'boss_kronos', 'boss_zeppelin', 'boss_valkyrie', 'boss_overlord']
    const pos = [v3(0, 35, -92), v3(0, 0, -110), v3(-20, 30, -170), v3(0, 60, 70), v3(0, 460, ARENA.z - 240)][stageIdx]
    const boss = this._makeEnemy(bossTypes[stageIdx], pos, {
      hp: cfg.bossHp,
      maxHp: cfg.bossHp,
      score: 3500 + stageIdx * 1000,
      radius: stageIdx === 4 ? 32 : 18,
      isBoss: true,
      ground: stageIdx === 1,
      sail: this.stage.scroll,
      name: cfg.bossName,
      title: cfg.bossTitle,
      fireCd: 2.4,
      orbitAngle: 0,
      quat: qFromYXZ(stageIdx === 1 || stageIdx === 3 ? 0 : PI, 0, 0),
      vel: v3(0, 0, 0)
    })
    this.boss = boss
    this.enemies.push(boss)

    // The Overlord brings two aces along
    if (stageIdx === 4) {
      for (const side of [-1, 1]) {
        this.enemies.push(this._makeEnemy('ace', v3(side * 130, 250, ARENA.z - 200), {
          hp: 85, score: 900, radius: 8, speed: 102, quat: qId(), vel: v3(), aiSeed: side * 3.1, fireCd: 2
        }))
      }
    }

    this.emit('boss', {name: cfg.bossName, title: cfg.bossTitle})
    this.emit('sfx', {name: 'warning'})
    this.emit('radio', {mood: 'focus', text: this.pilot.quotes.boss})
  }

  _makeEnemy(kind, pos, extra = {}) {
    const {health, boss, reload} = this.difficulty, tough = extra.isBoss ? boss : health
    const e = {
      id: uid(),
      kind,
      pos: v3Clone(pos),
      vel: extra.vel ? v3Clone(extra.vel) : v3(0, 0, 0),
      quat: extra.quat ? qClone(extra.quat) : qFromYXZ(PI, 0, 0),
      hp: extra.hp ?? 35,
      maxHp: extra.maxHp ?? (extra.hp ?? 35),
      score: extra.score ?? 200,
      radius: extra.radius ?? 6.2,
      ground: !!extra.ground,
      isBoss: !!extra.isBoss,
      age: 0,
      hitFlash: 0,
      phase: extra.phase ?? rand(0, TAU),
      amp: extra.amp ?? 10,
      pattern: extra.pattern ?? 'straight',
      fireCd: extra.fireCd ?? 1.2,
      ...extra
    }
    e.hp *= tough
    e.maxHp *= tough
    e.fireCd *= reload
    return e
  }

  // ------------------------------------------------------- Enemies AI
  _stepEnemies(dt) {
    const p = this.player
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      e.age += dt
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5)

      if (e.isBoss) {
        this._stepBoss(e, dt)
        continue
      }

      if (this.stageIdx === 4) {
        // Air Combat 22: True 3D dogfight AI!
        this._stepAce3D(e, dt)
        continue
      }

      // Stages 0-3 movement patterns
      if (e.pattern === 'sineY') {
        e.vel.y = Math.cos(e.age * 2.6 + e.phase) * e.amp * 2.1
      } else if (e.pattern === 'sineX') {
        e.vel.x = Math.cos(e.age * 2.2 + e.phase) * e.amp * 1.8
      } else if (e.pattern === 'hoverSide') {
        if (e.pos.z > -30) e.vel.z = damp(e.vel.z, 6, 3, dt)
        e.vel.y = Math.sin(e.age * 2.4 + e.phase) * 9
      } else if (e.pattern === 'swoopX') {
        e.vel.x = Math.sin(e.age * 2.5 + e.phase) * 26
      } else if (e.pattern === 'afterburnerWeave') {
        e.vel.x = Math.sin(e.age * 2.0 + e.phase) * 26
        e.vel.y = Math.cos(e.age * 1.7 + e.phase) * 13
        // Brake into gun range, then break past the player
        e.vel.z = damp(e.vel.z, e.pos.z > -170 && e.age < 6.5 ? 34 : 150, 2.2, dt)
      } else if (e.pattern === 'overtake') {
        e.vel.x = damp(e.vel.x, e.age > 1.2 ? -e.phase * 16 * Math.cos(e.age * 1.3) : 0, 3, dt)
        e.vel.z = damp(e.vel.z, e.pos.z < -120 ? 30 : -74, 1.4, dt)
      }

      // Ground units belong to the scenery, so the scroll carries them
      if (e.ground) e.vel.z = this.scrollSpeed - (e.sail || 0)
      e.pos = v3AddScaled(e.pos, e.vel, dt)
      let course = 0
      if (e.lane !== undefined) {
        const s = this.scroll - e.pos.z
        e.pos.x = river(s) + e.lane
        course = -Math.atan((river(s + 3) - river(s - 3)) / 6)
      }

      // Orient non-ground aircraft cleanly toward their travel direction
      if (!e.ground) {
        const bank = clamp(-e.vel.x * 0.022, -0.75, 0.75)
        const pitch = clamp(e.vel.y * 0.014, -0.35, 0.35)
        const away = e.pattern === 'overtake'
        e.quat = qFromYXZ(away ? 0 : PI, away ? -pitch : pitch, away ? -bank : bank)
      } else {
        e.quat = qFromYXZ((e.kind === 'depot' || e.kind === 'radar' ? 0.5 : (e.sail || 0) < 0 ? PI : 0) + course, 0, 0)
      }

      // Enemy firing
      e.fireCd -= dt
      const range = this.stageIdx === 3 ? -330 : this.stageIdx === 2 ? -120 : -60
      if (e.fireCd <= 0 && e.pos.z < p.pos.z - 8 && e.pos.z > range) {
        this._enemyFire(e)
        e.fireCd *= this.difficulty.reload
      }

      // Collision with player (only same-layer airborne or low-altitude ground!)
      if (!(e.ground && this.stageIdx === 1) && this._touches(e, p.pos, 2.6)) {
        this._damagePlayer(18)
        this._damageEnemy(e, 60)
      }

      // Cull passed enemies
      if (e.pos.z > 96 || Math.abs(e.pos.x) > 130) {
        this.enemies.splice(i, 1)
      }
    }
  }

  _stepAce3D(e, dt) {
    const p = this.player
    const toPlayer = v3Sub(p.pos, e.pos)
    const dist = v3Len(toPlayer)

    // Smooth dogfight loop: chase player, then peel away to swoop back around
    let goalDir
    if (dist > 140) {
      goalDir = v3Norm(v3Add(toPlayer, v3(Math.sin(e.age * 0.8 + e.aiSeed) * 60, Math.cos(e.age * 0.7 + e.aiSeed) * 35, Math.cos(e.age * 0.9 + e.aiSeed) * 60)))
    } else {
      // Peel off horizontally & climb so dogfights feel dynamic like Air Combat 22!
      const tangent = v3Cross(v3Norm(toPlayer), v3(0, 1, 0))
      goalDir = v3Norm(v3Add(v3Scale(tangent, 1.2), v3(0, 0.35, 0)))
    }
    const nose = v3AddScaled(e.pos, basisFromQuat(e.quat).forward, 70)
    if (e.pos.y < Math.max(bayHeight(e.pos.x, e.pos.z), bayHeight(nose.x, nose.z)) + 34) goalDir = v3Norm(v3(goalDir.x, 0.7, goalDir.z))
    if (e.pos.y > 260) goalDir = v3Norm(v3(goalDir.x, -0.45, goalDir.z))

    const desiredQ = qLookAt(e.pos, v3Add(e.pos, goalDir), v3(0, 1, 0))
    // Lean into the turn before the nose follows
    const flat = basisFromQuat(e.quat)
    const lean = clamp(v3Dot(goalDir, flat.right) * 1.6, -1.25, 1.25)
    e.quat = qSlerp(e.quat, qMul(desiredQ, qFromAxisAngle(0, 0, 1, -lean)), clamp(dt * 1.9, 0, 0.25))
    const {forward} = basisFromQuat(e.quat)
    e.vel = v3Scale(forward, e.speed)
    e.pos = v3AddScaled(e.pos, forward, e.speed * dt)

    e.fireCd -= dt
    if (e.fireCd <= 0 && dist < 340 && v3Dot(forward, v3Norm(toPlayer)) > 0.78) {
      e.fireCd = 2.2 * this.difficulty.reload
      this._spawnEnemyBullet(v3AddScaled(e.pos, forward, 6), v3Scale(v3Norm(toPlayer), 230), 'plasma', 12)
    }
  }

  _stepBoss(b, dt) {
    const p = this.player
    const t = b.age
    if (this.stageIdx === 0) {
      b.pos.z = damp(b.pos.z, -24 + Math.sin(t * 0.9) * 5, 1.6, dt)
      b.pos.y = damp(b.pos.y, 35 + Math.sin(t * 1.25) * 13, 2.2, dt)
      b.quat = qFromYXZ(PI, Math.cos(t * 1.25) * 0.1, Math.sin(t * 0.7) * 0.09)
    } else if (this.stageIdx === 1) {
      // Kronos steams ahead of the squadron and swings across the sea lane
      const z = b.pos.z, x = b.pos.x
      b.pos.z = damp(b.pos.z, -34 + Math.sin(t * 0.7) * 5, 1.1, dt)
      b.pos.x = damp(b.pos.x, Math.sin(t * 0.55) * 24, 1.4, dt)
      b.sail = this.scrollSpeed - (b.pos.z - z) / Math.max(dt, 1e-4)
      b.quat = qFromYXZ(clamp(-(b.pos.x - x) / Math.max(dt, 1e-4) * 0.014, -0.3, 0.3), 0, 0)
    } else if (this.stageIdx === 2) {
      b.pos.z = damp(b.pos.z, -34, 1.3, dt)
      b.pos.x = damp(b.pos.x, Math.sin(t * 0.7) * 17 - 7, 1.6, dt)
      b.pos.y = damp(b.pos.y, 24 + Math.sin(t * 1.1) * 7, 2, dt)
      b.quat = qFromYXZ(PI + 0.12 + Math.cos(t * 0.7) * 0.14, Math.cos(t * 1.1) * 0.05, 0)
    } else if (this.stageIdx === 3) {
      // Valkyrie roars in from behind and leads the chase down the canyon
      b.pos.z = damp(b.pos.z, -66 + Math.sin(t * 0.7) * 12, 1.3, dt)
      b.pos.x = damp(b.pos.x, Math.sin(t * 0.95) * 21, 2.2, dt)
      b.pos.y = damp(b.pos.y, 37 + Math.cos(t * 0.8) * 11, 1.5, dt)
      b.quat = qFromYXZ(-Math.cos(t * 0.95) * 0.12, -Math.sin(t * 0.8) * 0.07, -Math.cos(t * 0.95) * 0.34)
    } else {
      // The fortress sinks out of the clouds, then circles the bay
      b.orbitAngle += dt * 0.13
      const from = v3Clone(b.pos), r = 240
      b.pos = v3(Math.sin(b.orbitAngle) * r, 150 + Math.sin(t * 0.5) * 16 + 310 * Math.exp(-t * 0.55), ARENA.z - Math.cos(b.orbitAngle) * r)
      b.vel = v3Scale(v3Sub(b.pos, from), 1 / Math.max(dt, 0.001))
      b.quat = qFromYXZ(t * 0.12, 0, 0.05)
    }

    // Boss attack patterns (exciting & readable!)
    b.fireCd -= dt
    if (b.fireCd <= 0) {
      const enraged = b.hp < b.maxHp * this.difficulty.rage
      if (this.stageIdx === 0) {
        b.fireCd = enraged ? 0.95 : 1.35
        const from = this._muzzle(b), aim = v3Norm(v3Sub(p.pos, from))
        for (const spread of enraged ? [-0.57, -0.19, 0.19, 0.57] : [-0.36, 0, 0.36]) {
          this._spawnEnemyBullet(from, v3Scale(v3Norm(v3(0, aim.y + spread, aim.z)), 64), 'plasma', 12)
        }
      } else if (this.stageIdx === 1) {
        // Strikers 1945 spiral bullet curtain!
        b.fireCd = enraged ? 0.72 : 1.0
        const spokes = enraged ? 14 : 10, from = this._aimPoint(b)
        for (let k = 0; k < spokes; k++) {
          const a = (k / spokes) * TAU + t * 1.3
          this._spawnEnemyBullet(v3(from.x, LEVEL, from.z), v3(Math.cos(a) * 50, 0, Math.sin(a) * 50), k % 2 ? 'orb' : 'plasma', 12)
        }
      } else if (this.stageIdx === 2) {
        b.fireCd = enraged ? 1.05 : 1.4
        const from = this._muzzle(b), aim = v3Norm(v3Sub(p.pos, from))
        for (const s of enraged ? [-0.56, -0.28, 0, 0.28, 0.56] : [-0.3, 0, 0.3]) {
          this._spawnEnemyBullet(from, v3Scale(v3Norm(v3(aim.x + s, aim.y, aim.z)), 66), 'flak', 12)
        }
      } else if (this.stageIdx === 3) {
        // After Burner incoming missiles + plasma spreads!
        b.fireCd = enraged ? 1.15 : 1.55
        for (const side of enraged ? [-1, 0, 1] : [-1, 1]) {
          const from = v3Add(b.pos, v3(side * 11, -2, 7))
          this._spawnEnemyBullet(from, v3Add(v3Scale(v3Norm(v3Sub(p.pos, from)), 78), v3(side * 16, 6, 0)), 'emissile', 15)
        }
        this.missileAlert = 1.6
        this.emit('sfx', {name: 'warning'})
      } else {
        // Air Combat 22 Overlord-22 fortress flak + missile defense!
        const dist = v3Dist(b.pos, p.pos)
        b.fireCd = enraged ? 1.35 : 1.8
        if (dist < 460) {
          const from = v3Add(b.pos, v3(0, 10, 0))
          this._spawnEnemyBullet(from, v3Scale(v3Norm(v3Sub(p.pos, from)), 175), 'emissile', 14)
          for (const s of [-0.12, 0.12]) this._spawnEnemyBullet(from, v3Scale(v3Norm(v3Add(v3Norm(v3Sub(p.pos, from)), v3(s, s * 0.5, s))), 190), 'flak', 10)
          this.missileAlert = 1.4
        }
      }
      b.fireCd *= this.difficulty.reload
    }
  }

  _muzzle(e) {
    const [ahead, up] = MUZZLE[e.kind] || [5, 0], {forward} = basisFromQuat(e.quat)
    return v3Add(v3AddScaled(e.pos, forward, ahead), v3(0, up, 0))
  }

  /** Where a unit appears on the player's level. The overhead camera looks past it at the sea. */
  _aimPoint(e) {
    if (this.stageIdx !== 1 || !e.ground) return e.pos
    const cam = this.camera.pos, k = (cam.y - LEVEL) / (cam.y - e.pos.y - 4)
    return v3(cam.x + (e.pos.x - cam.x) * k, LEVEL, cam.z + (e.pos.z - cam.z) * k)
  }

  _touches(e, point, reach) {
    const shape = SHAPES[e.kind]
    if (!shape) return v3Dist(this._aimPoint(e), point) < e.radius + reach
    const flat = this.stageIdx === 1 && e.ground
    const local = qRotateV3(qConj(e.quat), v3Sub(point, this._aimPoint(e)))
    return shape.some(([x, y, z, r]) => Math.hypot(local.x - x, flat ? 0 : local.y - y, local.z - z) < r + reach)
  }

  _enemyFire(e) {
    const p = this.player
    const from = this._muzzle(e)
    const aim = v3Norm(v3Sub(p.pos, from))
    if (this.stageIdx === 0) {
      e.fireCd = e.kind === 'bomber' ? 1.25 : 1.65
      this._spawnEnemyBullet(v3(0, from.y, from.z), v3Scale(v3Norm(v3(0, aim.y, aim.z)), 66), 'plasma', 10)
    } else if (this.stageIdx === 1) {
      const at = this._aimPoint(e)
      if (e.pattern === 'ringFire') {
        e.fireCd = 1.35
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU + e.age
          this._spawnEnemyBullet(at, v3(Math.cos(a) * 46, 0, Math.sin(a) * 46), 'orb', 10)
        }
      } else {
        e.fireCd = 1.5
        const to = v3Sub(p.pos, at)
        this._spawnEnemyBullet(at, v3Scale(v3Norm(v3(to.x, 0, Math.max(6, to.z))), 56), e.ground ? 'orb' : 'plasma', 10)
      }
    } else if (this.stageIdx === 2) {
      e.fireCd = 1.65
      this._spawnEnemyBullet(from, v3Scale(aim, 62), e.ground ? 'flak' : 'plasma', 10)
    } else if (this.stageIdx === 3) {
      e.fireCd = 1.9
      if (e.pattern === 'overtake') return
      this._spawnEnemyBullet(from, v3Scale(aim, 150), 'emissile', 13)
      this.missileAlert = Math.max(this.missileAlert, 1.3)
    }
  }

  _spawnEnemyBullet(pos, vel, kind = 'plasma', dmg = 10) {
    this.ebullets.push({
      id: uid(),
      kind,
      pos: v3Clone(pos),
      vel: v3Scale(vel, this.difficulty.shot),
      dmg,
      life: 4.5,
      radius: kind === 'emissile' ? 2.4 : 1.6
    })
    this.emit('muzzle', {pos: v3Clone(pos), kind})
  }

  // ------------------------------------------------------- Projectiles
  _stepBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      b.life -= dt
      if (b.life <= 0) {
        this.bullets.splice(i, 1)
        continue
      }

      if (b.kind === 'missile') {
        const target = this.enemies.find(e => e.id === b.targetId) || this._nearestEnemy(b.pos)
        if (target) {
          const desired = v3Scale(v3Norm(v3Sub(this._aimPoint(target), b.pos)), b.speed)
          b.vel = v3Lerp(b.vel, desired, clamp(dt * lerp(1.5, 9, smoothstep(b.age * 2)), 0, 0.55))
        }
        b.age += dt
      } else if (b.kind === 'bomb') {
        b.vel.y -= b.gravity * dt
      }

      b.pos = v3AddScaled(b.pos, b.vel, dt)

      // Bomb hits river/valley floor -> big splash damage to all nearby ground targets!
      const afloat = Math.abs(b.pos.x - river(this.scroll - b.pos.z)) < 19
      if (b.kind === 'bomb' && b.pos.y <= BANK) {
        this._blast(b.pos, 8, afloat ? 'water' : 'ground')
        this.emit('sfx', {name: 'explode', big: false})
        this.screenShake = Math.max(this.screenShake, 0.25)
        for (const e of [...this.enemies]) {
          if (e.ground && Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < e.radius + b.radius) {
            this._damageEnemy(e, b.dmg)
          }
        }
        this.bullets.splice(i, 1)
        continue
      }

      // Direct hit check against enemies
      let hit = false
      for (const e of [...this.enemies]) {
        if (!this._touches(e, b.pos, b.radius)) continue
        // Bosses shrug off tracers, so missiles and bombs count for more against them
        this._damageEnemy(e, b.dmg * (e.isBoss && b.kind !== 'cannon' ? 3 : 1))
        if (b.kind === 'missile') {
          this._blast(b.pos, 5)
          this.emit('sfx', {name: 'explode', big: false})
        } else if (b.kind === 'cannon') this.emit('spark', {pos: v3Clone(b.pos), vel: v3Clone(b.vel)})
        hit = true
        break
      }
      // Tracers that reach the surface kick up spray or dust
      if (!hit && b.kind === 'cannon' && b.pos.y < (this.stageIdx === 2 ? BANK : 0)) {
        this.emit('ricochet', {pos: v3Clone(b.pos), surface: this.stageIdx === 2 && !afloat ? 'ground' : 'water'})
        hit = true
      }
      if (hit) this.bullets.splice(i, 1)
    }
  }

  _stepEnemyBullets(dt) {
    const p = this.player
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i]
      b.life -= dt
      // Mild homing for enemy missiles in After Burner / Air Combat 22 (dodgeable with banking or barrel roll!)
      if (b.kind === 'emissile' && b.pos.z < p.pos.z - 12 && this.stageIdx >= 3) {
        const toP = v3Norm(v3Sub(p.pos, b.pos))
        const spd = v3Len(b.vel)
        b.vel = v3Scale(v3Norm(v3Lerp(v3Norm(b.vel), toP, clamp(dt * 1.15, 0, 0.2))), spd)
      }
      b.pos = v3AddScaled(b.pos, b.vel, dt)

      // Fair, crisp arcade hitbox (smaller than visual wingspan so dodging feels heroic!)
      const hitR = this.stageIdx === 1 ? 1.4 : 2.6
      if (v3Dist(b.pos, p.pos) < hitR + b.radius) {
        this.ebullets.splice(i, 1)
        this._damagePlayer(b.dmg)
        continue
      }
      if (b.life <= 0 || (this.stageIdx < 4 && b.pos.z > 85)) {
        this.ebullets.splice(i, 1)
      }
    }
  }

  _damageEnemy(e, dmg) {
    e.hp -= dmg
    e.hitFlash = 1
    if (e.hp > 0) {
      this.emit('sfx', {name: 'hit'})
      if (e.isBoss && !e.enraged && e.hp < e.maxHp * this.difficulty.rage) {
        e.enraged = true
        this._blast(e.pos, 13)
        this.screenShake = Math.max(this.screenShake, 0.6)
        this.emit('sfx', {name: 'explode', big: true})
        // Halfway help for a long fight
        if (this.stageIdx < 4) this._drop('repair', e)
      }
      return
    }
    const idx = this.enemies.indexOf(e)
    if (idx !== -1) this.enemies.splice(idx, 1)

    this.kills++
    this.combo = Math.min(8, this.combo + 1)
    this.comboTimer = 4.5
    this.score += Math.round(e.score * this.combo)
    this.player.overdrive = Math.min(100, this.player.overdrive + (e.isBoss ? 40 : 9))
    this._down(e)
    this.screenShake = Math.max(this.screenShake, e.isBoss ? 0.9 : 0.28)
    this.emit('sfx', {name: 'explode', big: e.isBoss || e.radius > 9})

    // Drop power-ups or Strikers gold medals!
    if (!e.isBoss && this.stageIdx < 4) {
      if (e.dropsRepair || Math.random() < this.difficulty.drops) {
        const dropKind = e.dropsRepair ? 'repair' : (Math.random() < 0.45 ? 'weapon' : Math.random() < 0.65 ? 'missile' : 'medal')
        this._drop(dropKind, e)
      }
    }

    if (e.isBoss) {
      // Clear remaining enemy bullets & minions dramatically!
      this.ebullets = []
      for (const other of this.enemies) this._down(other)
      this.enemies = []
      this.bossDeathTimer = 2.7
      this.emit('bossDown')
      this.emit('radio', {mood: 'good', text: this.pilot.quotes.clear})
    }
  }

  _drop(kind, e) {
    const at = this._aimPoint(e)
    const y = this.stageIdx === 1 ? LEVEL : this.stageIdx === 2 ? Math.max(18, this.player.pos.y) : clamp(e.pos.y, 16, 50)
    this.pickups.push({id: uid(), kind, pos: v3(this.stageIdx === 0 ? 0 : at.x, y, at.z), vel: v3(0, 0, this.stageIdx === 3 ? 65 : 22), life: 10, age: 0})
  }

  _blast(pos, size, surface = 'air', extra = {}) {
    this.emit('blast', {pos: v3Clone(pos), size, surface, ...extra})
  }

  _surface(e) {
    if (!e.ground) return 'air'
    return this.stageIdx === 2 && e.kind !== 'destroyer' && e.kind !== 'bridge' ? 'ground' : 'water'
  }

  /** Take a unit out of play. Aircraft burn and fall, ships settle, buildings blow up on the spot. */
  _down(e) {
    const surface = this._surface(e)
    const size = e.isBoss ? 15 : e.radius * (e.ground ? 1.05 : 0.95)
    const vel = e.ground ? v3(0, 0, e.vel.z) : v3Clone(e.vel)
    this._blast(e.ground ? v3Add(e.pos, v3(0, 3, 0)) : e.pos, size, surface, {vel, burn: e.ground && !e.isBoss})
    const falls = e.isBoss || e.kind === 'destroyer' || (!e.ground && (e.kind === 'bomber' || Math.random() < 0.55))
    if (!falls) return
    const life = e.isBoss ? 2.5 : e.ground ? 2.6 : rand(0.6, 1.15)
    this.wrecks.push({
      id: e.id, kind: e.kind, pos: v3Clone(e.pos), vel, quat: qClone(e.quat), ground: e.ground, sail: e.sail || 0,
      isBoss: e.isBoss, size, age: 0, life, pop: 0,
      spin: e.isBoss || e.ground ? v3(rand(-0.05, 0.05), 0, rand() < 0.5 ? -0.14 : 0.14) : v3(-rand(0.3, 0.9), 0, rand(-4, 4))
    })
  }

  _stepWrecks(dt) {
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i]
      w.age += dt
      if (w.ground) {
        w.vel = v3(0, -1.1 - w.age * (w.isBoss ? 1.2 : 0.9), this.scrollSpeed - w.sail * Math.exp(-w.age))
      } else {
        w.vel.y -= (w.isBoss ? 9 : 34) * dt
        w.vel.z = damp(w.vel.z, this.scrollSpeed * 0.4, 0.8, dt)
      }
      w.pos = v3AddScaled(w.pos, w.vel, dt)
      w.quat = qNorm(qMul(w.quat, qFromYXZ(0, w.spin.x * dt, w.spin.z * dt)))
      if (w.isBoss) {
        w.pop -= dt
        if (w.pop <= 0) {
          w.pop = 0.16
          const [x, y, z] = (SHAPES[w.kind] || [[0, 0, 0]])[Math.floor(Math.random() * (SHAPES[w.kind]?.length || 1))]
          this._blast(v3Add(w.pos, qRotateV3(w.quat, v3(x + rand(-3, 3), y + rand(0, 4), z + rand(-3, 3)))), rand(4, 9), 'air', {vel: w.vel})
          this.screenShake = Math.max(this.screenShake, 0.35)
          this.emit('sfx', {name: 'explode', big: false})
        }
      }
      const floor = this.stageIdx === 2 ? BANK : this.stageIdx === 4 ? bayHeight(w.pos.x, w.pos.z) : 0
      if (w.age < w.life && (w.ground || w.pos.y > floor + 1)) continue
      this.wrecks.splice(i, 1)
      if (w.ground && !w.isBoss) continue
      const touched = w.pos.y <= floor + 2
      this._blast(w.pos, w.isBoss ? 26 : w.size * 0.9, touched ? (this.stageIdx === 2 ? 'ground' : 'water') : 'air', {vel: touched ? v3(0, 0, this.scrollSpeed) : w.vel, finale: w.isBoss})
      this.emit('sfx', {name: 'explode', big: w.isBoss || w.size > 7})
      if (w.isBoss) this.screenShake = 1.2
    }
  }

  _damagePlayer(dmg) {
    const p = this.player
    if (p.invuln > 0) return
    p.hp = Math.max(0, p.hp - Math.round(dmg * this.difficulty.hurt))
    p.invuln = 1.15
    this.combo = 1
    this.screenShake = Math.max(this.screenShake, 0.55)
    this.emit('sfx', {name: 'playerHit'})
    this.emit('radio', {mood: 'hit', text: this.pilot.quotes.hit})
    if (p.hp <= 0) {
      this.phase = 'gameover'
      this._blast(p.pos, 11, 'air', {vel: p.vel})
      this.player.down = true
      this.emit('sfx', {name: 'explode', big: true})
      this.emit('gameover', {score: this.score, kills: this.kills, stageIdx: this.stageIdx})
    }
  }

  _stepPickups(dt) {
    const p = this.player
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const u = this.pickups[i]
      u.age += dt
      u.life -= dt
      u.pos = v3AddScaled(u.pos, u.vel, dt)

      // Gentle magnetic pull when close so collecting pickups feels great!
      const dist = v3Dist(u.pos, p.pos)
      if (dist < 22 || this.phase === 'transition') {
        u.pos = v3Lerp(u.pos, p.pos, clamp(dt * 8, 0, 0.6))
      }
      if (dist < 8.5) {
        if (u.kind === 'weapon') {
          this.weaponLevel = Math.min(3, this.weaponLevel + 1)
          this.score += 500
          this.emit('toast', {text: 'WEAPON UP · LV ' + this.weaponLevel})
          this.emit('sfx', {name: 'pickup'})
        } else if (u.kind === 'repair') {
          p.hp = Math.min(p.maxHp, p.hp + 30)
          this.emit('toast', {text: 'HULL REPAIRED +30'})
          this.emit('sfx', {name: 'pickup'})
        } else if (u.kind === 'missile') {
          p.missiles = Math.min(p.maxMissiles, p.missiles + 3)
          this.emit('toast', {text: 'MISSILES +3'})
          this.emit('sfx', {name: 'pickup'})
        } else {
          this.score += 1000
          this.emit('toast', {text: 'GOLD MEDAL +1000'})
          this.emit('sfx', {name: 'medal'})
        }
        this.emit('collect', {pos: v3Clone(u.pos), kind: u.kind})
        this.pickups.splice(i, 1)
        continue
      }
      if (u.life <= 0 || u.pos.z > 75) this.pickups.splice(i, 1)
    }
  }

  // ------------------------------------------------------- Target Locking
  _stepTargetLocking() {
    const prevLocks = new Set(this.locks)
    const nextLocks = []

    if (this.stageIdx === 3) {
      // After Burner: auto multi-lock up to 4 enemies inside the forward view corridor!
      const p = this.player
      const candidates = this.enemies
        .filter(e => e.pos.z < p.pos.z - 12 && e.pos.z > -420)
        .map(e => {
          const dx = Math.abs(e.pos.x - p.pos.x)
          const dy = Math.abs(e.pos.y - p.pos.y)
          const dz = Math.max(20, p.pos.z - e.pos.z)
          return {e, ang: Math.hypot(dx, dy) / dz}
        })
        .filter(c => c.ang < 0.28)
        .sort((a, b) => a.ang - b.ang)
        .slice(0, 4)

      for (const c of candidates) nextLocks.push(c.e.id)
      const newlyLocked = nextLocks.filter(id => !prevLocks.has(id))
      if (newlyLocked.length > 0) this.emit('sfx', {name: 'lockOn', count: nextLocks.length})
      this.locks = nextLocks
      this.primaryTargetId = nextLocks[0] ?? null
    } else if (this.stageIdx === 4) {
      // Air Combat 22: lock onto nearest enemy inside the 3D forward HUD cone!
      const best = this._findBestConeTarget(0.84, 720)
      const newId = best ? best.id : null
      if (newId && newId !== this.primaryTargetId) {
        this.emit('sfx', {name: 'lockOn', count: 2})
      }
      this.primaryTargetId = newId
      this.locks = newId ? [newId] : []
    } else {
      this.locks = []
      this.primaryTargetId = this._nearestEnemy()?.id ?? null
    }
  }

  _findBestConeTarget(minDot, maxDist) {
    const p = this.player
    const {forward} = basisFromQuat(this.stageIdx === 4 ? p.quat : qId())
    let best = null, bestScore = Infinity
    for (const e of this.enemies) {
      const toE = v3Sub(e.pos, p.pos)
      const dist = v3Len(toE)
      if (dist > maxDist || dist < 6) continue
      const dot = v3Dot(forward, v3Scale(toE, 1 / dist))
      if (dot < minDot) continue
      const metric = (1 - dot) * 400 + dist * 0.25
      if (metric < bestScore) {
        bestScore = metric
        best = e
      }
    }
    return best
  }

  _nearestEnemy(from = this.player.pos) {
    let best = null, bestD = Infinity
    for (const e of this.enemies) {
      const d = v3Dist(from, this._aimPoint(e))
      if (d < bestD) { bestD = d; best = e }
    }
    return best
  }

  // ------------------------------------------------------- The way home
  _startEnding() {
    this.phase = 'ending'
    this.bullets = []
    this.ebullets = []
    this.pickups = []
    this.locks = []
    this.primaryTargetId = null
    this.player.firing = false
    this.ending = new Ending(this, player => computeStageCamera(4, player, 1))
    this.emit('radio', {mood: 'good', text: this.pilot.quotes.victory})
    this.emit('ending')
  }

  skipEnding() {
    if (this.phase !== 'ending') return
    this.ending.skip()
    this._finish()
  }

  _finish() {
    this.phase = 'victory'
    this.emit('sfx', {name: 'victory'})
    this.emit('victory', {score: this.score, kills: this.kills, time: this.totalTime})
  }

  // ------------------------------------------------------- Seamless 3D Transitions!
  _startTransition(toStageIdx) {
    const fromStageIdx = this.stageIdx
    const toStart = stageStartPlayer(toStageIdx)
    const endPlayerMock = {
      pos: v3Clone(toStart.pos),
      quat: qClone(toStart.quat),
      bank: 0
    }
    const camTo = computeStageCamera(toStageIdx, endPlayerMock, 0)

    this.phase = 'transition'
    this.bullets = []
    this.ebullets = []
    this.locks = []
    this.primaryTargetId = null

    // Express camera offset in camera-local view space at start & end so slerping camera
    // orientation keeps the fighter smoothly framed on screen at every millisecond!
    const localOffFrom = qRotateV3(qConj(this.camera.quat), v3Sub(this.camera.pos, this.player.pos))
    const localOffTo = qRotateV3(qConj(camTo.quat), v3Sub(camTo.pos, toStart.pos))

    // Fly exactly as far as the coming border needs, with the surge spread over the whole turn
    const plan = TRANSITIONS[fromStageIdx], v0 = this.scrollSpeed
    const v1 = toStageIdx === 4 ? toStart.speed * this.pilot.speed : STAGES[toStageIdx].scroll
    const surge = 2 * ((plan.ahead + plan.behind) / plan.time - (v0 + v1) / 2)
    this.edges[fromStageIdx] = this.scroll + plan.ahead
    const arrival = this.scroll + plan.ahead + plan.behind
    if (toStageIdx === 4) this.bay = arrival

    this.transition = {
      fromStage: fromStageIdx,
      plan, v0, v1, surge,
      scrollFrom: this.scroll,
      drift: v3Clone(this.player.vel),
      toStage: toStageIdx,
      elapsed: 0,
      duration: plan.time,
      pFromPos: v3Clone(this.player.pos),
      pFromQuat: qClone(this.player.quat),
      pToPos: v3Clone(toStart.pos),
      pToQuat: qClone(toStart.quat),
      pToSpeed: v1,
      camLocalFrom: localOffFrom,
      camLocalTo: localOffTo,
      camToPos: v3Clone(camTo.pos),
      camFromQuat: qClone(this.camera.quat),
      camToQuat: qClone(camTo.quat),
      camFromFov: this.camera.fov,
      camToFov: camTo.fov
    }
    this.envBlend = {from: fromStageIdx, to: toStageIdx, t: 0}

    // Small armor & missile top-up between stages so player enters fresh & excited!
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.difficulty.repair)
    this.player.missiles = this.player.maxMissiles
    this.player.invuln = plan.time + 1.4

    this.emit('transitionStart', {
      fromStage: STAGES[fromStageIdx],
      toStage: STAGES[toStageIdx],
      label: STAGES[fromStageIdx].transitionLabel,
      time: plan.time
    })
    this.emit('sfx', {name: 'transition'})
  }

  _stepTransition(dt) {
    const tr = this.transition
    tr.elapsed = Math.min(tr.duration, tr.elapsed + dt)
    const rawT = tr.elapsed / tr.duration
    const s = smootherstep(rawT) // C2-continuous zero-jerk easing!

    // Distance flown, integrated in closed form so the border lands where it was planned
    const eased = rawT ** 6 - 3 * rawT ** 5 + 2.5 * rawT ** 4
    const wave = rawT / 2 - Math.sin(rawT * TAU) / (2 * TAU)
    this.scroll = tr.scrollFrom + tr.duration * (tr.v0 * (rawT - eased) + tr.v1 * eased + tr.surge * wave)
    this.scrollSpeed = lerp(tr.v0, tr.v1, s) + tr.surge * Math.sin(rawT * PI) ** 2
    if (this.carrierZ !== null) this.carrierZ += (this.scrollSpeed - CARRIER_SPEED) * dt

    // Coast out of the last manoeuvre, climb over the top and roll into the next entry pose
    const bell = Math.sin(rawT * PI) ** 2
    const coast = 0.35 * (1 - Math.exp(-tr.elapsed / 0.35))
    const basePos = v3Lerp(v3AddScaled(tr.pFromPos, tr.drift, tr.fromStage === 4 ? 0 : coast), tr.pToPos, s)
    basePos.y += bell * tr.plan.lift
    this.player.pos = basePos

    const full = Math.abs(tr.plan.roll) > 3
    const rollAngle = tr.plan.roll * (full ? smootherstep((rawT - 0.12) / 0.6) : bell)
    const pitchArc = Math.sin(rawT * TAU) * 0.2 * Math.sin(rawT * PI)
    const baseQ = qSlerp(tr.pFromQuat, tr.pToQuat, s)
    this.player.quat = qNorm(qMul(baseQ, qFromYXZ(0, pitchArc, -rollAngle)))
    this.player.bank = 0
    this.player.pitch = pitchArc
    this.player.roll = rollAngle
    this.player.gear = 1
    this.player.flaps = 0
    this.player.firing = false
    this.player.boosting = tr.toStage >= 3 && rawT > 0.2 && rawT < 0.92
    this.player.speed = this.scrollSpeed
    this.player.controls = {pitch: pitchArc * 2, roll: clamp(Math.sin(rawT * TAU) * tr.plan.roll, -0.8, 0.8), yaw: 0, flaps: 0}

    // Continuous 3D camera-local orbit locked to slerped camera quaternion:
    // keeps the fighter heroically framed across every millisecond of the camera morph!
    const camQ = qSlerp(tr.camFromQuat, tr.camToQuat, s)
    const localOff = v3Lerp(tr.camLocalFrom, tr.camLocalTo, s)
    this.camera.quat = camQ
    this.camera.pos = v3Add(this.player.pos, qRotateV3(camQ, localOff))
    this.camera.fov = lerp(tr.camFromFov, tr.camToFov, s)
    this.envBlend = {from: tr.fromStage, to: tr.toStage, t: s}

    if (tr.elapsed >= tr.duration) {
      // Hand off cleanly into the new stage at EXACT pose continuity!
      this.stageIdx = tr.toStage
      this.stage = STAGES[this.stageIdx]
      this.phase = 'stage'
      this.stageTime = 0
      this.waveTimer = 0.9
      this.waveCount = 0
      this.boss = null
      this.bossSpawned = false
      this.bossDeathTimer = 0
      this.stage5Wave = 0
      if (this.stageIdx === 4) this.scrollSpeed = 0
      this.player.pos = v3Clone(tr.pToPos)
      this.player.quat = qClone(tr.pToQuat)
      this.player.pitch = 0
      this.player.roll = 0
      this.player.bank = 0
      this.player.speed = tr.pToSpeed
      this.player.boosting = false
      this.camera.pos = v3Clone(tr.camToPos)
      this.camera.quat = qClone(tr.camToQuat)
      this.camera.fov = tr.camToFov
      this.envBlend = {from: this.stageIdx, to: this.stageIdx, t: 1}
      this.transition = null

      if (this.stageIdx === 4) this._spawnStage5Aces()

      this.emit('stageStart', {stage: this.stage, pilot: this.pilot})
    }
  }
}
