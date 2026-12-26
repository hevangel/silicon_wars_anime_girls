import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {World, IDLE, STEP, ARENA, wrap} from '../games/overclock-versus/sim.js'
import {UNITS, UNIT_IDS, LEVELS, TEAM_COST, arcade, STAGES, PILOTS, stageBlocks} from '../games/overclock-versus/config.js'

const run = (w, seconds, ctl = {}) => { for (let i = 0; i < seconds / STEP; i++) w.step(typeof ctl === 'function' ? ctl(i) : ctl) }
const duel = (a = 'in01', b = 'am07', more = {}) => new World({fighters: [{unit: a, team: 0, human: true}, {unit: b, team: 1, human: true}], ...more})
const hold = keys => ({...IDLE, ...keys})
/** Press a button on the first frame, then let go. */
const tap = keys => i => ({0: hold(i ? {} : keys)})

test('every unit has a full move list, a pilot and a place on the arcade route', () => {
  for (const id of UNIT_IDS) {
    const u = UNITS[id]
    for (const k of ['main', 'sub', 'shot', 'rush', 'burst']) assert.ok(u[k].name, `${id} ${k}`)
    for (const k of ['neutral', 'side', 'front']) assert.ok(u.melee[k].length)
    assert.ok(PILOTS[u.pilot].lines.vs)
    const route = arcade(id)
    assert.equal(route.at(-1).boss, true)
    for (const r of route) { assert.ok(STAGES[r.stage]); for (const f of r.foes) assert.ok(UNITS[f]) }
  }
})

test('dash is faster than walking, burns boost, and overheating makes the landing slow', () => {
  const walk = duel(), dash = duel()
  run(walk, .5, {0: hold({y: 1})})
  run(dash, .5, i => ({0: hold({y: 1, dash: !i})}))
  const moved = w => w.fighters[0].pos.z + 78
  assert.ok(moved(dash) > moved(walk) * 2)
  assert.ok(dash.fighters[0].boost < 85)
  const lag = seconds => {
    const w = duel(); const f = w.fighters[0]
    run(w, seconds, {0: hold({jump: true})})
    for (let i = 0; i < 900 && f.state !== 'land'; i++) w.step()
    assert.equal(f.state, 'land')
    return f.lag
  }
  assert.ok(lag(6) > .7)
  assert.ok(lag(.3) < .3)
})

test('a locked rifle shot homes in, and a side step shakes it off', () => {
  const fire = step => {
    const w = duel('ts03', 'in01'), [a, b] = w.fighters
    b.pos.x = 20
    run(w, 1.4, i => ({0: hold({main: !i}), 1: hold({step: step && i === 26 ? {x: 1, y: 0} : null})}))
    return b.maxHp - b.hp
  }
  assert.equal(fire(false), UNITS.ts03.main.dmg)
  assert.equal(fire(true), 0)
})

test('ammo runs out and comes back', () => {
  const w = duel(), f = w.fighters[0]
  w.fighters[1].pos.x = 150
  for (let n = 0; n < UNITS.in01.main.ammo; n++) run(w, .6, tap({main: true}))
  assert.ok(f.ammo.main.n <= 2)
  run(w, 20)
  assert.equal(f.ammo.main.n, UNITS.in01.main.ammo)
})

test('melee closes the gap and a full combo floors the target, who then cannot be hit', () => {
  for (const id of UNIT_IDS) {
    const w = duel(id, 'in01'), [a, b] = w.fighters
    a.pos.z = -30; b.pos.z = 10
    let floored = false
    for (let i = 0; i < 200; i++) {
      w.step({0: hold({melee: i % 6 === 0 && (a.state === 'act_melee' || i < 2)})})
      if (w.events.some(e => e.type === 'floored' || (e.type === 'hit' && e.react === 'blast'))) { floored = true; break }
      w.events.length = 0
    }
    assert.ok(floored, `${id} finishes the combo`)
    assert.ok(b.maxHp - b.hp > 120, `${id} dealt ${b.maxHp - b.hp}`)
    assert.ok(b.maxHp - b.hp < 330)
  }
})

test('a shield stops shots and swords from the front only', () => {
  const w = duel('in01', 'in01'), [a, b] = w.fighters
  b.pos.z = -20
  run(w, 2, i => ({0: hold({main: i === 20}), 1: hold({guard: b.boost > 20})}))
  assert.equal(b.hp, b.maxHp)
  b.yaw = a.yaw
  b.enter('guard'); b.t = 1
  assert.equal(w.shields(b, a.pos.x, a.pos.z), false)
})

test('the riposte turns an attack around', () => {
  const w = duel('am07', 'ts03'), [a, b] = w.fighters
  b.pos.z = -40
  run(w, 1.2, i => ({0: hold({melee: !i}), 1: hold({rush: i === 8})}))
  assert.equal(b.hp, b.maxHp)
  assert.ok(a.hp < a.maxHp)
})

test('every special, sub and overclock attack can hurt someone', () => {
  for (const id of UNIT_IDS) for (const key of ['sub', 'shot', 'rush', 'super']) {
    if (UNITS[id].rush.kind === 'counter' && key === 'rush') continue
    const w = duel(id, 'nv09'), [a, b] = w.fighters
    a.pos.z = -25; b.pos.z = 25; b.maxHp = b.hp = 5000
    if (key === 'super') { a.ex = 100; w.tryBurst(a) }
    run(w, 4, i => ({0: hold(key === 'super' ? {burst: i === 2} : {[key]: !i})}))
    assert.ok(b.hp < b.maxHp, `${id} ${key}`)
  }
})

test('losing a unit costs the team, and an unaffordable one returns damaged', () => {
  const w = duel('am07', 'in01'), [a, b] = w.fighters
  w.destroy(a, b)
  assert.equal(w.cost[0], TEAM_COST - 3000)
  run(w, 5)
  assert.equal(a.hp, a.maxHp)
  w.destroy(b, a); run(w, 5); w.destroy(b, a); run(w, 5)
  assert.equal(w.cost[1], 1000)
  assert.ok(b.hp < b.maxHp * .45)
  w.destroy(b, a)
  assert.equal(w.over.winner, 0)
})

test('a floored mech always gets back up', () => {
  for (let k = 0; k < 40; k++) {
    const w = duel(), [a, b] = w.fighters
    a.pos.y = k * .37
    w.hit(a, b, {dmg: 20, down: 5, scale: .1, react: k % 2 ? 'blast' : 'launch'}, {x: 0, y: 9, z: -78}, {x: 0, z: -1}, 'shot')
    assert.equal(a.state, 'down')
    run(w, 5)
    assert.equal(a.state, 'free', `from height ${a.pos.y}`)
  }
})

test('overclock breaks a combo at half the time', () => {
  const w = duel(), [a, b] = w.fighters
  a.ex = 100
  w.hit(a, b, UNITS.am07.main, {x: 0, y: 9, z: -78}, {x: 0, z: -1}, 'shot')
  assert.equal(a.state, 'stagger')
  run(w, .2)
  w.step({0: hold({burst: true})})
  assert.ok(a.bursting && a.burst < 8 && a.state === 'free')
})

test('buildings stop shots, can fall, and nobody ends up inside one', () => {
  const block = {x: 0, z: 0, w: 30, d: 20, h: 40, hp: 100}
  const w = duel('ts03', 'in01', {blocks: [block]}), [a, b] = w.fighters
  run(w, 1.5, tap({main: true}))
  assert.equal(b.hp, b.maxHp)
  run(w, 1.5, tap({main: true}))
  assert.equal(w.blocks[0].alive, false)
})

// Each pairing is its own test so they can run side by side
for (const [n, teams] of [['in01', 'nv09', 'am07', 'ts03'], ['am07', 'am07', 'nv09', 'nv09'], ['ts03', 'in01', 'ts03', 'nv09']].entries()) {
  test(`computer pilots finish a match: ${teams.join(' ')}`, {concurrency: true}, () => {
    const blocks = [{x: 40, z: 10, w: 24, d: 24, h: 34, hp: 400}, {x: -50, z: -20, w: 30, d: 18, h: 22}]
    const w = new World({fighters: teams.map((unit, i) => ({unit, team: i >> 1, level: LEVELS.hard, drive: ['blade', 'cache', 'cool'][i % 3]})), blocks, seed: 7 + n})
    let hits = 0, melee = 0
    for (let i = 0; i < 220 / STEP && !w.over; i++) {
      w.step()
      for (const e of w.events) if (e.type === 'hit') { hits++; if (e.source === 'melee') melee++ }
      w.events.length = 0
      for (const f of w.fighters) {
        assert.ok(Number.isFinite(f.pos.x + f.pos.y + f.pos.z + f.yaw + f.boost), 'numbers stay finite')
        assert.ok(Math.hypot(f.pos.x, f.pos.z) < ARENA + 1 && f.pos.y > -1 && f.boost >= 0 && f.hp >= 0)
      }
    }
    assert.ok(w.over)
    assert.ok(hits > 40 && melee > 3, `${hits} hits, ${melee} melee`)
    console.log(`  ${teams}: ${JSON.stringify(w.over)} cost ${w.cost} hits ${hits} melee ${melee} kills ${w.fighters.map(f => f.score.kills)} dmg ${w.fighters.map(f => f.score.dmg)}`)
  })
}

test('a boss shrugs off hits and ends the round when it falls', () => {
  const w = new World({fighters: [{unit: 'in01', team: 0, human: true}, {unit: 'am07', team: 0}, {unit: 'nv09', team: 1, boss: true}]})
  const boss = w.fighters[2]
  w.hit(boss, w.fighters[0], UNITS.in01.main, {x: 0, y: 9, z: 78}, {x: 0, z: 1}, 'shot')
  assert.equal(boss.state, 'free')
  w.destroy(boss, w.fighters[0])
  assert.equal(w.over.winner, 0)
})

test('a press during a hit pause or a stagger is kept for a moment', () => {
  const w = duel(), [a] = w.fighters
  a.freeze = .1
  w.step({0: hold({dash: true})})
  assert.equal(a.state, 'free')
  run(w, .15)
  assert.equal(a.state, 'dash')
  a.enter('stagger', {stun: .1})
  w.step({0: hold({main: true})})
  run(w, .15)
  assert.equal(a.gun?.slot, 'main')
  // One press is one shot
  run(w, 1.2)
  assert.equal(a.ammo.main.n, UNITS.in01.main.ammo - 1)
})

test('launch lanes are clear of buildings on every stage', () => {
  for (const id in STAGES) for (const seats of [1, 2]) {
    const fighters = [0, 1].flatMap(team => Array.from({length: seats}, () => ({unit: 'in01', team, human: true})))
    const w = new World({fighters, blocks: stageBlocks(id)}), was = w.fighters.map(f => f.pos.x + f.pos.z)
    w.step()
    for (const [i, f] of w.fighters.entries()) { assert.ok(Math.abs(f.pos.x + f.pos.z - was[i]) < .5, `${id} seat ${i}`); assert.equal(f.pos.y, 0) }
  }
})

test('the models carry every joint, weapon and muzzle the game asks for', () => {
  const limbs = ['thigh', 'shin', 'foot', 'arm', 'fore', 'hand', 'pad', 'flapF', 'flapS', 'flapB', 'jet', 'legjet'].flatMap(n => [n + 'R', n + 'L'])
  const own = {in01: ['rifle', 'rifleTip', 'blade', 'bladeTip', 'wingUR', 'wingLL'], am07: ['rifle', 'rifleTip', 'blade', 'blade2', 'bladeTip', 'blade2Tip', 'sheath', 'tail1', 'tail4'], nv09: ['blade', 'bladeTip', 'cannonR', 'cannonL'], ts03: ['rifle', 'rifleTip', 'blade', 'bladeTip', 'disc']}
  for (const id of UNIT_IDS) {
    const file = readFileSync(new URL(`../games/overclock-versus/models/${id}.glb`, import.meta.url))
    assert.equal(file.toString('latin1', 0, 4), 'glTF')
    const names = new Set(JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))).nodes.map(n => n.name))
    const u = UNITS[id], tips = ['main', 'sub', 'shot'].flatMap(k => u[k].muzzle || [])
    for (const n of ['hips', 'torso', 'head', ...limbs, ...own[id], ...tips]) assert.ok(names.has(n), `${id} has ${n}`)
  }
})

test('the hangar can take every model apart', async () => {
  const {jointName, LIMITS} = await import('../games/overclock-versus/hangar/skeleton.js')
  for (const id of UNIT_IDS) {
    const file = readFileSync(new URL(`../games/overclock-versus/models/${id}.glb`, import.meta.url)), size = file.readUInt32LE(12), doc = JSON.parse(file.toString('utf8', 20, 20 + size)), blob = file.subarray(28 + size)
    const {parts, triangles} = doc.scenes[0].extras, bones = new Map(doc.nodes.map(n => [n.name, n]))
    assert.ok(parts.length > 200 && parts.some(p => p.layer === 'frame') && parts.some(p => p.layer === 'armour'), `${id} has a frame and armour`)
    const seen = new Set()
    let faces = 0
    for (const n of doc.nodes) {
      if (n.mesh == null) continue
      const {attributes: a, indices} = doc.meshes[n.mesh].primitives[0]
      for (const k of ['POSITION', 'NORMAL', 'TEXCOORD_0', '_SMOOTH', '_KIT', '_PART']) assert.ok(k in a, `${id} ${n.name} has ${k}`)
      faces += doc.accessors[indices].count / 3
      const {count, bufferView} = doc.accessors[a._PART], v = doc.bufferViews[bufferView]
      for (let i = 0; i < count; i++) { const p = blob.readUInt16LE((v.byteOffset || 0) + i * (v.byteStride || 4)); assert.equal(parts[p]?.bone, n.name, `${id}: part ${p} moves with ${n.name}`); seen.add(p) }
    }
    assert.equal(seen.size, parts.length, `${id}: every listed part has a shape`)
    assert.equal(faces, triangles)
    for (const n of ['hips', 'torso', 'armR', 'shinL']) assert.ok(jointName(n) && bones.get(n).extras.stance.length === 4)
    assert.ok(existsSync(new URL(`../games/overclock-versus/models/${id}.webp`, import.meta.url)))
  }
  for (const [n, axes] of Object.entries(LIMITS)) { assert.ok(jointName(n), n); for (const [low, high] of axes) assert.ok(low <= 0 && high >= 0, n) }
})

test('hangar demonstrations run for every unit', async () => {
  const {MOTIONS, ARMS, drive} = await import('../games/overclock-versus/hangar/motions.js')
  const {pose} = await import('../games/overclock-versus/poses.js')
  const muzzles = new Proxy({}, {get: () => ({x: 0, y: 9, z: 2})})
  for (const id of UNIT_IDS) for (const name of [...Object.keys(MOTIONS), ...Object.keys(ARMS)]) {
    let fired = 0
    const fx = {muzzle: () => fired++, beams: {add: () => fired++}}, f = {unit: UNITS[id], state: 'free', yaw: 0, stepDir: 0, stun: 1, lag: 1, pos: {x: 0, y: 0, z: 0}, muzzles}
    for (let t = 0; t < 12; t += 1 / 60) {
      drive(name, f, t, 1 / 60, fx)
      for (const [bone, a] of Object.entries(pose(f, t))) assert.ok([a].flat().every(Number.isFinite), `${id} ${name} ${bone}`)
    }
    if (name === 'main') assert.ok(fired > 0, `${id} fires`)
  }
})

test('every file the page refers to exists', () => {
  const home = new URL('../games/overclock-versus/', import.meta.url), read = f => readFileSync(new URL(f, home), 'utf8')
  const files = [...read('index.html').matchAll(/(?:src|href)="([^"#]+)"/g), ...read('style.css').matchAll(/url\(([^)]+)\)/g)].map(m => m[1])
  for (const f of new Set([...files, ...Object.keys(PILOTS).map(p => `assets/${p}.webp`)])) assert.ok(existsSync(new URL(f, home)), f)
  const bay = new URL('hangar/', home)
  for (const [, f] of read('hangar/index.html').matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(existsSync(new URL(f, bay)), `hangar: ${f}`)
})
