// Renders the simulation: one scrolling world, the fighters and fleet, effects and the final grade.
import * as T from '../cyber-circuit/garage/three.min.js'
import {Airframe} from './hangar/airframe.js'
import {Gunfire} from './hangar/gunfire.js'
import {EVENING, PILOTS, STAGES, bayHeight} from './config.js'
import {basisFromQuat, clamp, damp, lerp, smoothstep} from './math.js'
import {shader} from './gl.js'
import {AIR, Terrain} from './terrain.js'
import {Clouds, Sky} from './sky.js'
import {CELL, Fx} from './fx.js'
import {Post} from './post.js'
import {Fleet, ICONS, Trail, bombGeometry, createPickup, createWake, missileGeometry, propDisc, sphere} from './meshes.js'
import {createHud} from './hud.js'
import {DECK} from './sim.js'
import {Blocks} from './blocks.js'

const random = (a, b) => a + Math.random() * (b - a)
const rgb = (hex, power = 1) => { const c = new T.Color(hex); return [c.r * power, c.g * power, c.b * power] }
const HOT = [3, 1.6, 0.55], PINK = [1.25, 0.1, 0.34], AMBER = [1.5, 0.42, 0.04], CYAN = [0.4, 1.1, 2.2], PALE = rgb(0xe6e9ec)

// What the picture is made of, bottom to top. The game shows them all. setLayer(n) stops after n.
export const LAYERS = ['boxes', 'land', 'surface', 'light', 'sky', 'models', 'contact', 'fire', 'lens']
const ALL = LAYERS.length - 1

// Narrowest picture, as width over height, that still shows each stage's playfield
const WIDTH = [1.42, 1.12, 1.15, 0.95, 0.95]

export async function createWorld(canvas, hudCanvas, {touch = false, base = '', progress = () => {}} = {}) {
  const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'})
  const scene = new T.Scene()
  scene.fog = new T.Fog(0xffffff, 200, 1200)
  const camera = new T.PerspectiveCamera(34, 1, 0.5, 2700)
  const studio = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(), 0.04)
  scene.environment = studio.texture
  const RenderTarget = studio.constructor
  const post = new Post(renderer, RenderTarget, touch ? 2 : 4)
  const hud = createHud(hudCanvas, camera, new T.Vector3())
  const sun = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xffffff, 0x446688, 1)
  scene.add(sun, sun.target, hemi)

  // ----------------------------------------------------------- shared air: sun, fog and fill light
  const color = () => ({value: new T.Color()})
  const air = {uSunDir: {value: new T.Vector3(0, 1, 0)}, uSunColor: color(), uFogColor: color(), uHaze: color(), uZenith: color(), uFog: {value: {x: 200, y: 1200}}, uAmbient: color(), uLayer: {value: ALL}}
  const look = {uCloudLit: color(), uCloudShade: color()}
  const swatch = new T.Color(), aim = new T.Vector3()
  const blend = (into, a, b, t, power = 1) => into.set(a).lerp(swatch.set(b), t).multiplyScalar(power)
  const skies = [...STAGES.map(s => s.air), EVENING], DUSK = STAGES.length
  function weather(from, to, t) {
    const a = skies[from], b = skies[to], mix = key => lerp(a[key], b[key], t)
    aim.set(...a.sun).normalize()
    air.uSunDir.value.set(...b.sun).normalize().multiplyScalar(t).addScaledVector(aim, 1 - t).normalize()
    blend(air.uSunColor.value, a.light, b.light, t, mix('power'))
    blend(air.uFogColor.value, a.fog, b.fog, t)
    blend(air.uHaze.value, a.haze, b.haze, t)
    blend(air.uZenith.value, a.zenith, b.zenith, t)
    blend(air.uAmbient.value, a.fill, b.fill, t, mix('lift'))
    blend(look.uCloudLit.value, a.lit, b.lit, t, 0.95)
    blend(look.uCloudShade.value, a.shade, b.shade, t)
    Object.assign(air.uFog.value, {x: mix('near'), y: mix('far')})
    scene.fog.color.copy(air.uFogColor.value)
    scene.fog.near = mix('near')
    scene.fog.far = mix('far')
    blend(sun.color, a.light, b.light, t)
    sun.intensity = mix('power') * (to === DUSK ? 3.4 : 2.6)
    blend(hemi.color, a.fill, b.fill, t)
    blend(hemi.groundColor, a.fog, b.fog, t)
    hemi.intensity = to === DUSK ? 2.3 : 1.5
    scene.environmentIntensity = 0.66
    const painted = i => i === 3 || i === DUSK ? 1 : 0
    sky.mix.value = lerp(painted(from), painted(to), t)
    // The painted sun sits at u = 0.308. Keep it under the real one.
    sky.dusk.value.y = 0.308 - Math.atan2(STAGES[3].air.sun[0], -STAGES[3].air.sun[2]) / Math.PI
    Object.assign(sky.day.value, from === 0 ? {x: 4, y: 1.235} : {x: 2, y: 0.2})
    if (air.uLayer.value < 3) {
      // Before the light layer everything sits under the same flat white lamp
      air.uSunDir.value.set(0.35, 0.85, 0.4).normalize()
      for (const [c, v] of [[air.uSunColor, 0.75], [air.uAmbient, 0.45], [air.uFogColor, 0.6], [air.uHaze, 0.6], [air.uZenith, 0.5]]) c.value.setRGB(v, v, v)
      sun.color.set(0xffffff)
      hemi.color.set(0xffffff)
      hemi.groundColor.set(0xaaaaaa)
      sun.intensity = 2
      scene.fog.near = 1e5
      scene.fog.far = 2e5
    }
  }

  // ----------------------------------------------------------- loading
  const textures = new T.TextureLoader(), models = new T.GLTFLoader()
  const total = 2 + PILOTS.length + 15
  let done = 0
  const step = v => { progress(++done / total); return v }
  const painting = url => textures.loadAsync(url).then(map => {
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = T.RepeatWrapping
    map.generateMipmaps = false
    map.minFilter = 1006
    return step(map)
  })
  const fleet = new Fleet(renderer, RenderTarget, air)
  const [day, dusk, crafts] = await Promise.all([
    painting(base + 'assets/sky-pacific.webp'), painting(base + 'assets/sky-sunset.webp'),
    Promise.all(PILOTS.map(async p => step(await models.loadAsync(`${base}hangar/${p.id}.glb`)))),
    fleet.load(models, base + 'models/', step)
  ])

  const sky = new Sky(scene, air, day, dusk)
  const terrain = new Terrain(scene, air, {fine: touch ? 2 : 1})
  const clouds = new Clouds(scene, air, look, touch ? 46 : 74)
  const fx = new Fx(scene, air)
  createWake.detail = terrain.detail

  // ----------------------------------------------------------- player aircraft
  const planes = crafts.map((gltf, i) => {
    const frame = new Airframe(gltf)
    frame.root.traverse(n => {
      if (!n.isMesh) return
      if (n.material.map) n.material.map.anisotropy = 8
      n.material.envMapIntensity = 1
    })
    frame.root.rotation.y = -Math.PI / 2
    frame.setGear(1)
    frame.shadow = fleet.shade(fleet.shadow(PILOTS[i].id, frame.root))
    const discs = frame.parts.prop.map(hub => { const disc = propDisc(hub.userData); hub.add(disc); return disc })
    // A fast propeller is a soft disc, a slow one shows its blades
    frame.spin = (rate, dt) => {
      const blades = rate < 0.42
      if (frame.blades !== blades) for (const node of frame.parts.blades) node.visible = blades
      frame.blades = blades
      for (const disc of discs) { disc.visible = rate > 0.02; disc.material.opacity = smoothstep(rate / 0.6) }
      frame.spinProps(44 * (rate < 0.42 ? rate * 0.55 : rate) * dt)
    }
    frame.discs = discs
    frame.spin(1, 0)
    frame.tips = [-1, 1].map(side => [side * frame.spec.span * 0.485, 0.35, 0.9])
    return frame
  })
  const mount = new T.Group()
  scene.add(mount)
  const gunfire = new Gunfire(scene)
  // The hangar's own tracers and cases are made for a parked aircraft
  const hush = () => { for (const pool of [gunfire.tracers, gunfire.cases, gunfire.smoke]) pool.mesh.visible = false }
  let pilot = -1, plane = null
  function selectPilot(i) {
    if (i === pilot) return
    if (plane) { mount.remove(plane.root); scene.remove(plane.shadow) }
    pilot = i
    plane = planes[i]
    mount.add(plane.root)
    scene.add(plane.shadow)
    gunfire.arm(plane)
    for (const t of trails) t.points.length = 0
  }
  const trails = [0, 1].map(() => new Trail(scene, air, {width: 0.16, life: 0.75}))
  selectPilot(0)

  const shield = new T.Mesh(sphere(), shader('shield', {
    uniforms: {uTint: {value: new T.Color()}, uPower: {value: 0}, uClock: terrain.time}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertex: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragment: `uniform vec3 uTint;uniform float uPower,uClock;varying vec3 vN,vV,vP;
void main(){float f=pow(1.-abs(dot(vN,vV)),2.4);vec3 g=abs(fract(vP*3.2+uClock*.4)-.5);float grid=smoothstep(.44,.5,max(g.x,max(g.y,g.z)));
gl_FragColor=linearToOutputTexel(vec4(uTint*2.4,(f*.8+grid*.12)*uPower));}`
  }))
  shield.scale.setScalar(6.9)
  shield.visible = false
  mount.add(shield)

  // Bomb sight, painted on the ground
  const sight = new T.Mesh(new T.PlaneGeometry(18, 18).rotateX(-Math.PI / 2), shader('sight', {
    uniforms: {uTint: {value: new T.Color()}, uClock: terrain.time, uLock: {value: 0}}, transparent: true, depthWrite: false, depthTest: false,
    vertex: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragment: `uniform vec3 uTint;uniform float uClock,uLock;varying vec2 vUv;
void main(){float d=length(vUv),a=atan(vUv.y,vUv.x)+uClock*(1.+uLock*3.);float w=fwidth(d)*1.2;
float ring=smoothstep(.055+w,.055,abs(d-.78))*step(.32,fract(a*4./6.2832)),dot_=smoothstep(.09+w,.09,d),inner=smoothstep(.02+w,.02,abs(d-.42))*.8;
float cross_=smoothstep(.022+w,.022,min(abs(vUv.x),abs(vUv.y)))*step(.86,d)*step(d,1.);
gl_FragColor=linearToOutputTexel(vec4(uTint*1.5,max(max(ring,dot_),max(inner,cross_))));}`
  }))
  sight.renderOrder = 3
  scene.add(sight)

  // ----------------------------------------------------------- instanced ordnance
  const dummy = new T.Object3D(), spot = new T.Vector3()
  const paint = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.42, metalness: 0.25})
  function magazine(geometry, count) {
    const mesh = new T.InstancedMesh(geometry, paint, count)
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    return {
      add(pos, vel, size = 1) {
        if (mesh.count >= count) return
        dummy.position.set(pos.x, pos.y, pos.z)
        dummy.lookAt(pos.x - vel.x, pos.y - vel.y, pos.z - vel.z)
        dummy.scale.setScalar(size)
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count++, dummy.matrix)
      },
      begin() { mesh.count = 0 },
      end() { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true }
    }
  }
  const missiles = magazine(missileGeometry(0xf2f5f8, 0x2f7fe0), 32)
  const hostiles = magazine(missileGeometry(0x8b9299, 0xd83324), 32)
  const bombs = magazine(bombGeometry(), 16)
  const magazines = [missiles, hostiles, bombs]

  // ----------------------------------------------------------- units
  const units = new Map(), coins = new Map()
  const carrier = fleet.make('carrier')
  scene.add(carrier.root)
  // A low sun on polished steel burns out the picture, so the ship is weathered paint
  carrier.root.traverse(n => { if (n.isMesh && n.material.roughness > 0.3) { n.material = n.material.clone(); n.material.roughness = 1; n.material.metalness *= 0.4 } })
  /** Shadows normally lie on the ground, under everything. On deck they are drawn after the ship. */
  const deckShade = (shade, on) => { shade.renderOrder = on ? 1 : -2; shade.material.depthTest = on }
  carrier.root.add(createWake(air, terrain.time, 128, 31))
  // For the landing: the two other fighters wait on deck, and a wire stops the third
  const berths = [[5.4, -37, 0.42], [-5.2, -52, -0.34]].map(([x, z, yaw]) => {
    const berth = new T.Group()
    berth.position.set(x, 10, z)
    berth.rotation.y = yaw
    carrier.root.add(berth)
    return berth
  })
  const wires = [-1, 1].map(side => {
    const wire = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 1).translate(0, 0, 0.5), new T.MeshStandardMaterial({color: 0x2b2f34, roughness: 0.5, metalness: 0.6}))
    wire.position.set(side * 9, 10.12, 48)
    carrier.root.add(wire)
    return wire
  })
  function dressDeck(act) {
    const landing = !!act?.evening
    for (const wire of wires) {
      wire.visible = landing
      // Slack across the deck until the hook takes it along
      const reach = landing && act.wire !== null ? Math.min(0, act.wire - 48) : 0, side = Math.sign(wire.position.x)
      wire.rotation.set(0, Math.atan2(-side * 9, reach || 1e-3), 0)
      wire.scale.z = Math.hypot(9, reach)
    }
    let n = 0
    planes.forEach((other, i) => {
      if (i === pilot) return
      const berth = berths[n++]
      berth.visible = landing
      if (!landing || other.root.parent === berth) return
      berth.add(other.root)
      other.root.position.y = other.spec.ground.height
      other.root.rotation.z = -other.spec.ground.pitch * Math.PI / 180
      other.setGear(0)
      other.setControls({})
      other.spin(0, 0)
      berth.add(other.shadow)
      deckShade(other.shadow, true)
      other.shadow.visible = true
      other.shadow.position.set(0, 0.08, -0.8)
      other.shadow.rotation.y = 0
      other.shadow.dark.value = 0.5
    })
  }
  const WAKES = {destroyer: [34, 6.4], boss_kronos: [50, 33]}
  function unit(e) {
    let u = units.get(e.id)
    if (!u) {
      u = fleet.make(e.kind)
      if (WAKES[e.kind]) u.root.add(u.wake = createWake(air, terrain.time, ...WAKES[e.kind]))
      if (!e.ground) scene.add(u.shade = fleet.shade(u.shadow))
      if (e.kind === 'ace') u.trails = [-1, 1].map(side => [side * 6.2, new Trail(scene, air, {width: 0.2, life: 0.8, color: 0xfff1e4})])
      scene.add(u.root)
      units.set(e.id, u)
    }
    u.seen = true
    return u
  }
  function dropUnit(id, u) {
    scene.remove(u.root)
    if (u.shade) scene.remove(u.shade)
    for (const [, t] of u.trails || []) t.dispose(scene)
    units.delete(id)
  }

  // ----------------------------------------------------------- size and quality
  let scale = 1, slow = 0, frames = 0
  const api = {adaptive: true}
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = devicePixelRatio || 1
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // Aim for at most 3.2 million shaded pixels, fewer on phones
    const ratio = Math.min(dpr, 2, Math.sqrt((touch ? 1.4e6 : 3.2e6) / (w * h))) * scale
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    post.resize(Math.floor(w * ratio), Math.floor(h * ratio))
    hud.resize(Math.min(dpr, 2), w, h)
  }
  addEventListener('resize', resize)
  new ResizeObserver(resize).observe(canvas)
  resize()
  function pace(dt) {
    if (!api.adaptive || dt <= 0 || document.hidden) return
    frames++
    slow = lerp(slow, dt, 0.04)
    if (frames > 90 && slow > 1 / 44 && scale > 0.55) {
      scale *= 0.86
      frames = 0
      slow = 1 / 60
      resize()
    }
  }

  // ----------------------------------------------------------- effects wiring
  const state = {flash: 0, hurt: 0, rush: 0, shake: 0, clock: 0}
  fx.onLight = (...a) => terrain.light(...a)
  fx.onShock = (x, y, z, size) => {
    spot.set(x, y, z)
    const far = spot.distanceTo(camera.position)
    spot.project(camera)
    if (spot.z < 1 && Math.abs(spot.x) < 1.3 && Math.abs(spot.y) < 1.3) post.shock(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5, Math.min(0.75, size * 5.5 / (far * Math.tan(camera.fov * Math.PI / 360) * 2)))
  }
  api.event = (ev, sim) => {
    const p = ev.pos
    if (ev.type === 'blast') {
      fx.explode(p.x, p.y, p.z, ev.size, ev)
      if (ev.finale) state.flash = 1.3
      else state.flash = Math.max(state.flash, clamp((ev.size - 9) * 0.03, 0, 0.3))
    } else if (ev.type === 'spark') {
      fx.emit({x: p.x, y: p.y, z: p.z, life: 0.09, s0: 2.4, s1: 4.6, c: [2.4, 1.4, 0.6], glow: 1, cell: CELL.STAR})
      fx.spark(p.x, p.y, p.z, 5, 34, {vx: -ev.vel.x * 0.12, vy: -ev.vel.y * 0.12, vz: -ev.vel.z * 0.12, size: 0.22, life: 0.28})
      fx.smoke(p.x, p.y, p.z, 0.9, {heat: 0.7, life: 0.35, a: 0.5})
    } else if (ev.type === 'ricochet') {
      if (ev.surface === 'water') fx.splash(p.x, fx.floor, p.z, 1.7, 2)
      else { fx.smoke(p.x, fx.floor + 0.5, p.z, 1.4, {c: rgb(0xc9a675), life: 0.6, a: 0.7, rise: 6}); fx.spark(p.x, fx.floor + 0.5, p.z, 4, 24) }
    } else if (ev.type === 'muzzle') {
      fx.emit({x: p.x, y: p.y, z: p.z, life: 0.12, s0: 5, s1: 2.5, c: ev.kind === 'orb' ? [4, 1, 1.8] : HOT, glow: 1, cell: CELL.STAR})
    } else if (ev.type === 'collect') {
      const c = ev.kind === 'medal' ? [4, 3, 0.9] : ev.kind === 'repair' ? [0.8, 4, 1.4] : [0.8, 2.6, 5]
      fx.spark(p.x, p.y, p.z, 26, 34, {c, size: 0.4, life: 0.6, fall: 6, vz: fx.wind * 0.4})
      fx.emit({x: p.x, y: p.y, z: p.z, life: 0.35, s0: 3, s1: 12, c: c.map(v => v * 0.5), a: 0.7, glow: 1, cell: CELL.RING})
    } else if (ev.type === 'overdrive') {
      // Keep the rings in the pilot's colour: bright enough to bloom, not so bright they bleach
      const c = rgb(ev.color, 2.2), pale = rgb(ev.color, 3.4), side = sim.stage.mode === 'side', overhead = sim.stageIdx === 1 || sim.stageIdx === 2
      for (let i = 0; i < 3; i++) fx.emit({x: p.x, y: p.y, z: p.z, delay: i * 0.13, life: 0.95, s0: 5, s1: 210 - i * 55, c, a: 0.62 - i * 0.12, glow: 0.9, cell: CELL.RING, flat: overhead || !side && i === 1})
      for (let i = 0; i < 28; i++) {
        const a = i / 28 * 6.283, w = random(0.75, 1.15), dx = Math.cos(a) * 120 * w, d2 = Math.sin(a) * 120 * w
        fx.emit({x: p.x, y: p.y, z: p.z, delay: random(0, 0.08), life: random(0.5, 0.8), vx: side ? 0 : dx, vy: side ? dx : 0, vz: d2, s0: random(2.4, 4.4), s1: 1, c: pale, a: 0.9, glow: 1, cell: CELL.STAR, spin: 3})
      }
      fx.spark(p.x, p.y, p.z, 110, 170, {c: pale, size: 0.7, life: 0.9, fall: 0})
      fx.emit({x: p.x, y: p.y, z: p.z, life: 0.35, s0: 34, s1: 12, c, a: 0.6, glow: 1, cell: CELL.GLOW})
      post.shock(0.5, 0.5, 0.95)
      state.flash = 0.22
    } else if (ev.type === 'cut') {
      // Open on a flash of evening sun
      api.reset()
      state.flash = 0.95
    } else if (ev.type === 'touchdown') {
      const q = basisFromQuat(sim.player.quat)
      for (const side of [-1, 1]) for (let i = 0; i < 16; i++) {
        fx.smoke(p.x + q.right.x * side * 1.9 - q.forward.x * i * 0.5, 10.5, p.z + q.right.z * side * 1.9 - q.forward.z * i * 0.5, random(0.6, 1.5), {c: PALE, life: random(0.9, 2), a: 0.42, rise: 2.5, vx: -q.forward.x * 7, vz: -q.forward.z * 7})
      }
      fx.spark(p.x - q.forward.x * 4.4, 10.3, p.z - q.forward.z * 4.4, 46, 26, {vx: q.forward.x * 16, vz: q.forward.z * 16, vy: 5, size: 0.16, life: 0.55})
    } else if (ev.type === 'sfx' && ev.name === 'playerHit') {
      state.hurt = 1
      const {x, y, z} = sim.player.pos
      fx.explode(x, y, z, 2.4, {vel: {x: 0, y: 0, z: 0}})
    }
  }

  // ----------------------------------------------------------- the moving picture
  const wind = {x: 0, y: 0, z: 0}
  const streaks = Array.from({length: 34}, () => ({x: 0, y: 0, z: 1e6, l: 1}))
  function speedLines(dt, velocity, rush, eye, forward) {
    if (rush < 0.03) return
    const v = Math.hypot(velocity.x, velocity.y, velocity.z) || 1, axis = {x: velocity.x / v, y: velocity.y / v, z: velocity.z / v}
    for (const s of streaks) {
      s.x += velocity.x * dt * 1.3; s.y += velocity.y * dt * 1.3; s.z += velocity.z * dt * 1.3
      if ((s.x - eye.x) * forward.x + (s.y - eye.y) * forward.y + (s.z - eye.z) * forward.z < 0 || Math.abs(s.z) > 1e5) {
        const a = random(0, 6.28), d = random(13, 60), ahead = random(60, 260)
        const rx = Math.cos(a) * d, ry = Math.sin(a) * d
        // Any two axes across the flight path will do
        const sx = -forward.z, sz = forward.x, n = Math.hypot(sx, sz) || 1
        s.x = eye.x + forward.x * ahead + sx / n * rx; s.y = eye.y + forward.y * ahead + ry; s.z = eye.z + forward.z * ahead + sz / n * rx
        s.l = random(8, 26)
      }
      fx.sprite(s.x, s.y, s.z, 0.13, CELL.TRACER, [1, 1, 1], rush * 0.32, 0.7, 0, axis, s.l * (0.4 + rush))
    }
  }

  function flyScenery(dt, {scroll, edges, bay, stage, wind: w, open}) {
    camera.updateMatrixWorld()
    const e = camera.matrixWorld.elements, eye = camera.position, forward = {x: -e[8], y: -e[9], z: -e[10]}
    fx.wind = w
    terrain.update(dt, {scroll, edges, bay, focus: {x: eye.x + forward.x * 220, z: eye.z + forward.z * 220}})
    clouds.update(scroll, stage, bay, eye, forward, open)
    sky.mesh.position.copy(eye)
    sun.target.position.set(eye.x + forward.x * 60, eye.y + forward.y * 60, eye.z + forward.z * 60)
    sun.position.copy(sun.target.position).addScaledVector(air.uSunDir.value, 100)
    sun.target.updateMatrixWorld()
    return forward
  }

  function castShadow(shade, x, y, z, yaw, floor, strength) {
    const h = Math.max(0, y - floor), d = air.uSunDir.value, slant = 0.42 / Math.max(d.y, 0.35)
    shade.visible = strength > 0.02
    shade.position.set(x - d.x * h * slant, floor + 0.3, z - d.z * h * slant)
    shade.rotation.y = yaw
    shade.dark.value = strength * clamp(1.12 - h * 0.008, 0.3, 1)
  }

  function ordnance(sim, dt) {
    for (const m of magazines) m.begin()
    const tint = rgb(sim.pilot.tracerColor, 2.6), vertical = sim.stageIdx === 1, free = sim.stageIdx >= 3
    for (const b of sim.bullets) {
      const v = Math.hypot(b.vel.x, b.vel.y, b.vel.z) || 1, axis = {x: b.vel.x / v, y: b.vel.y / v, z: b.vel.z / v}
      if (b.kind === 'cannon') {
        const len = free ? 13 : vertical ? 7.5 : 8.5, wide = vertical ? 1.7 : 1.15
        fx.sprite(b.pos.x, b.pos.y, b.pos.z, wide * 2.2, CELL.TRACER, tint, 0.45, 1, 0, axis, len * 1.3)
        fx.sprite(b.pos.x, b.pos.y, b.pos.z, wide, CELL.TRACER, tint, 1, 1, 0, axis, len)
      } else if (b.kind === 'missile') {
        missiles.add(b.pos, b.vel, 1.15)
        plume(b, axis, dt, 0.85)
      } else {
        bombs.add(b.pos, b.vel, 1.25)
        if (Math.random() < 0.5) fx.smoke(b.pos.x, b.pos.y, b.pos.z, 0.35, {life: 0.5, a: 0.35, c: rgb(0xdfe6ea)})
      }
    }
    const beat = 1 + Math.sin(state.clock * 26) * 0.09
    for (const b of sim.ebullets) {
      const v = Math.hypot(b.vel.x, b.vel.y, b.vel.z) || 1, axis = {x: b.vel.x / v, y: b.vel.y / v, z: b.vel.z / v}, {x, y, z} = b.pos
      const near = free ? 1.25 : 1
      if (b.kind === 'emissile') {
        hostiles.add(b.pos, b.vel, 1.25)
        plume(b, axis, dt, 0.9)
      } else if (b.kind === 'flak') {
        fx.sprite(x, y, z, 8 * near, CELL.GLOW, AMBER, 0.5, 1)
        fx.sprite(x, y, z, 3.5 * near * beat, CELL.ORB, AMBER, 1, 0)
        b.puff = (b.puff || 0) - dt
        if (b.puff <= 0) { b.puff = 0.04; fx.smoke(x, y, z, 0.6, {heat: 0.9, life: 0.5, a: 0.5}) }
      } else {
        const c = b.kind === 'orb' ? PINK : AMBER
        fx.sprite(x, y, z, 7.5 * near, CELL.GLOW, c, 0.5, 1)
        if (b.kind === 'orb') fx.sprite(x, y, z, 3.3 * near * beat, CELL.ORB, c, 1, 0)
        else fx.sprite(x, y, z, 2.6 * near, CELL.ORB, c, 1, 0, 0, axis, 5.6 * near * beat)
      }
    }
    for (const m of magazines) m.end()
  }

  function plume(b, axis, dt, size) {
    const {x, y, z} = b.pos, tail = 2.1 * size
    fx.sprite(x - axis.x * (tail + 1.6), y - axis.y * (tail + 1.6), z - axis.z * (tail + 1.6), 1.25 * size, CELL.STREAK, HOT, 1, 1, 0, axis, random(3.6, 5.2) * size)
    fx.sprite(x - axis.x * tail, y - axis.y * tail, z - axis.z * tail, 5 * size, CELL.GLOW, HOT, 0.6, 1)
    const from = b.last || b.pos, d = Math.hypot(x - from.x, y - from.y, z - from.z)
    const n = Math.min(6, Math.ceil(d / 2.2))
    for (let i = 0; i < n; i++) {
      const t = i / n
      fx.emit({x: lerp(from.x, x, t) - axis.x * tail, y: lerp(from.y, y, t) - axis.y * tail, z: lerp(from.z, z, t) - axis.z * tail, vz: fx.wind, vx: random(-1, 1), vy: random(-1, 1), life: random(0.7, 1.05), s0: 1.5 * size, s1: 4.6 * size, c: PALE, a: 0.46, cell: CELL.PUFF + Math.floor(random(0, 4)), heat: 0.85, cool: 0.16, spin: random(-1, 1), drag: 1})
    }
    b.last = {x, y, z}
  }

  function render(sim, dt) {
    pace(dt)
    selectPilot(sim.pilotIdx)
    const p = sim.player, moving = sim.phase === 'transition', {forward, right, up} = basisFromQuat(p.quat)
    const act = sim.ending, home = !!act?.evening
    state.clock += dt
    fx.floor = sim.stageIdx === 2 && !moving ? 2.3 : 0

    // Camera, with a rotational shake that keeps the horizon readable
    const c = sim.camera
    camera.position.set(c.pos.x, c.pos.y, c.pos.z)
    camera.quaternion.set(c.quat.x, c.quat.y, c.quat.z, c.quat.w)
    const shake = Math.min(1, sim.screenShake) ** 2
    if (shake > 0.001 && air.uLayer.value === ALL) {
      const t = state.clock * 31, k = shake * camera.fov * 0.0011
      camera.rotateX(k * (Math.sin(t) + Math.sin(t * 1.7 + 1)))
      camera.rotateY(k * (Math.sin(t * 1.3 + 2) + Math.sin(t * 2.1)))
      camera.rotateZ(k * Math.sin(t * 0.9 + 4) * 1.2)
    }
    // Narrow screens widen the lens so the playfield still fits
    camera.fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.max(1, (home ? 1.05 : lerp(WIDTH[sim.envBlend.from], WIDTH[sim.envBlend.to], sim.envBlend.t)) / camera.aspect)) * 180 / Math.PI
    camera.updateProjectionMatrix()

    if (home) weather(DUSK, DUSK, 1)
    else weather(sim.envBlend.from, sim.envBlend.to, sim.envBlend.t)
    const facing = flyScenery(dt, {scroll: sim.scroll, edges: sim.edges, bay: sim.bay, stage: sim.envBlend.to, wind: sim.scrollSpeed, open: act && !home ? p.pos : null})

    // Player
    mount.visible = !p.down
    mount.position.set(p.pos.x, p.pos.y, p.pos.z)
    mount.quaternion.set(p.quat.x, p.quat.y, p.quat.z, p.quat.w)
    const deck = home ? act.deck : sim.stageIdx === 0 && sim.carrierLaunch < 3 ? 1 - smoothstep((p.pos.y - DECK) / 2.5) : 0
    plane.root.position.y = deck * (10 + plane.spec.ground.height - DECK)
    plane.root.rotation.z = -deck * plane.spec.ground.pitch * Math.PI / 180
    plane.setGear(p.gear)
    plane.setControls(p.controls)
    plane.spin((p.boosting ? 1.27 : 1) * (home ? act.prop : 1), dt)
    // Seen this close the painted tip ring would look like a hoop
    if (home) for (const disc of plane.discs) disc.material.opacity *= 0.5
    mount.updateMatrixWorld(true)
    gunfire.update(dt, p.firing && !p.down, -100, camera)
    hush()
    if (!p.down) for (const gun of gunfire.guns) {
      if (!gun.flash.visible) continue
      gun.node.getWorldPosition(spot)
      fx.sprite(spot.x + forward.x * 1.2, spot.y + forward.y * 1.2, spot.z + forward.z * 1.2, random(1.6, 2.4), CELL.GLOW, HOT, 0.32, 1)
    }

    const wounded = p.invuln > 0 && sim.phase === 'stage' && sim.stageTime > 2 && p.overdriveFlash <= 0
    shield.visible = wounded
    if (wounded) {
      shield.material.own.uTint.value.set(sim.pilot.color)
      shield.material.own.uPower.value = (0.5 + 0.35 * Math.sin(state.clock * 22)) * (sim.stageIdx >= 3 ? 0.4 : 1)
    }
    const overSea = sim.stageIdx === 2 || moving ? 0 : 1
    const floor = home ? Math.abs(act.local.x) < 13 && act.local.z < 62 ? 10 : 0 : sim.stageIdx === 2 ? 2.3 : sim.stageIdx === 4 ? bayHeight(p.pos.x, p.pos.z) : deck > 0.01 || (sim.carrierZ !== null && Math.abs(p.pos.z - sim.carrierZ) < 60 && sim.stageIdx === 0) ? 10 : 0
    const heading = Math.atan2(-forward.x, -forward.z), lowSun = home ? 0.9 : clamp((air.uSunDir.value.y - 0.2) * 3, 0, 1)
    castShadow(plane.shadow, p.pos.x, p.pos.y, p.pos.z, heading, floor, p.down ? 0 : (sim.stageIdx === 3 ? 0.3 : 0.52) * lowSun)
    if (floor === 10) plane.shadow.position.set(p.pos.x + (home ? forward.x : 1), 10.08, p.pos.z + (home ? forward.z : -0.6))
    deckShade(plane.shadow, floor === 10)
    if (home) {
      // Landing light: a star in the distance, gone once the wheels are down
      const far = Math.hypot(p.pos.x - camera.position.x, p.pos.y - camera.position.y, p.pos.z - camera.position.z), facingUs = clamp(((camera.position.x - p.pos.x) * forward.x + (camera.position.z - p.pos.z) * forward.z) / far * 2 - 0.6, 0, 1)
      const glare = facingUs * (1 - act.deck) * clamp(far / 160 - 0.6, 0, 1) * Math.tan(camera.fov * Math.PI / 360) * far
      if (glare > 0.05) for (const side of [-1, 1]) {
        const x = p.pos.x + right.x * side * 2.2 + forward.x * 2, y = p.pos.y - 0.5, z = p.pos.z + right.z * side * 2.2 + forward.z * 2
        fx.sprite(x, y, z, glare * 0.1, CELL.STAR, [5, 4.4, 3.2], 1, 1, 0.4)
        fx.sprite(x, y, z, glare * 0.05, CELL.GLOW, [4, 3.6, 2.8], 0.9, 1)
      }
    }

    // Contrails
    const pull = Math.min(1, Math.abs(p.bank) * 1.2 + (p.boosting ? 0.7 : 0) + (moving ? 0.8 : 0) + (sim.stageIdx >= 3 && !home ? 0.35 : 0))
    trails.forEach((t, i) => {
      spot.set(...plane.tips[i]).applyQuaternion(mount.quaternion).add(mount.position)
      t.update(dt, spot, sim.scrollSpeed, p.down || deck > 0 ? 0 : pull * 0.75)
    })
    // Boost flames under the wing roots
    if (p.boosting && !p.down) for (const side of [-1, 1]) {
      const at = k => ({x: p.pos.x + right.x * side * 1.5 - forward.x * k - up.x * 0.35, y: p.pos.y + right.y * side * 1.5 - forward.y * k - up.y * 0.35, z: p.pos.z + right.z * side * 1.5 - forward.z * k - up.z * 0.35})
      const len = random(5, 7), a = at(1.8 + len / 2), b = at(2.4)
      fx.sprite(a.x, a.y, a.z, 1.2, CELL.STREAK, CYAN, 1, 1, 0, forward, len)
      fx.sprite(b.x, b.y, b.z, 2.6, CELL.GLOW, CYAN, 0.5, 1)
    }
    if (act && !home) climbOut(act, p, forward)
    // Rubber keeps smoking for a moment after the wheels bite
    if (home && act.deck > 0 && act.deck < 0.75 && Math.random() < dt * 60) fx.smoke(p.pos.x + right.x * random(-2, 2), 10.4, p.pos.z + right.z * random(-2, 2), 0.7, {c: PALE, life: 0.9, a: 0.4, rise: 2})
    // Hull damage and low flight
    if (!act && p.hp < p.maxHp * 0.35 && !p.down && Math.random() < dt * 26) fx.smoke(p.pos.x, p.pos.y, p.pos.z, 0.8, {heat: 0.9, life: 0.9, a: 0.6})
    if (!p.down && overSea && p.pos.y < 14 && deck === 0 && floor < 1 && Math.random() < dt * 34) {
      const k = random(3, 9)
      fx.splash(p.pos.x - forward.x * k + random(-3, 3), 0, p.pos.z - forward.z * k, 1.9, 1)
    }

    // Carrier: launch platform at the start, friendly deck in the final bay
    const inBay = sim.edges[3] < 1e6
    carrier.root.visible = sim.carrierZ !== null || inBay
    dressDeck(act)
    if (home) {
      carrier.root.position.set(act.ship.pos.x, 0, act.ship.pos.z)
      carrier.root.rotation.y = act.ship.yaw
    } else if (sim.carrierZ !== null) {
      carrier.root.position.set(0, 0, sim.carrierZ)
      carrier.root.rotation.y = 0
      if (sim.carrierLaunch > -0.4 && sim.carrierLaunch < 2.4 && Math.random() < dt * 70) {
        fx.smoke(random(-0.6, 0.6), 10.8, random(p.pos.z + 3, 38), 2, {c: rgb(0xdfe8ee), life: 1.5, a: 0.34, rise: 4, vx: 3, vz: sim.scrollSpeed - 9})
      }
    } else if (inBay) {
      carrier.root.position.set(150, 0, sim.scroll - sim.bay - 120)
      carrier.root.rotation.y = -0.35
    }
    if (carrier.root.visible) carrier.animate(dt, null, false)

    // Enemies and wrecks
    for (const u of units.values()) u.seen = false
    for (const e of sim.enemies) {
      const u = unit(e)
      u.pose(e)
      u.animate(dt, p.pos, e.hitFlash > 0.55 && Math.floor(state.clock * 30) % 2 === 0)
      const flat = basisFromQuat(e.quat)
      if (u.shade) castShadow(u.shade, e.pos.x, e.pos.y, e.pos.z, Math.atan2(-flat.forward.x, -flat.forward.z), sim.stageIdx === 2 ? 2.3 : sim.stageIdx === 4 ? bayHeight(e.pos.x, e.pos.z) : 0, (sim.stageIdx === 3 ? 0.25 : 0.45) * lowSun)
      for (const [side, trail] of u.trails || []) trail.update(dt, {x: e.pos.x + flat.right.x * side, y: e.pos.y + flat.right.y * side, z: e.pos.z + flat.right.z * side}, sim.scrollSpeed, 0.6)
      if (e.kind === 'boss_valkyrie') for (const side of [-1, 1]) {
        const at = {x: e.pos.x + flat.right.x * side * 5.6 - flat.forward.x * 15, y: e.pos.y + 2.6 + flat.right.y * side * 5.6, z: e.pos.z + 15}
        fx.sprite(at.x, at.y, at.z, 3.2, CELL.STREAK, HOT, 0.9, 1, 0, flat.forward, random(11, 15))
        fx.sprite(at.x, at.y, at.z - 5, 8, CELL.GLOW, HOT, 0.35, 1)
      }
      // Hurt units smoke, badly hurt ones burn
      const health = e.hp / e.maxHp
      if (health < 0.6 && Math.random() < dt * (e.isBoss ? 34 : 20)) {
        const spread = e.isBoss ? 13 : 2.5, s = e.isBoss ? 2.6 : 1.2
        fx.smoke(e.pos.x + random(-1, 1) * spread, e.pos.y + (e.ground ? 6 : 1), e.pos.z + random(-1, 1) * spread, s, {heat: health < 0.3 ? 1.5 : 0.8, life: 1.3, rise: 5, vx: (e.vel.x || 0) * 0.5, vz: lerp(e.vel.z || 0, sim.scrollSpeed, 0.4)})
      }
    }
    for (const w of sim.wrecks) {
      const u = unit(w)
      u.pose(w)
      u.animate(dt, null, false)
      if (u.shade) u.shade.visible = false
      if (u.wake) u.wake.visible = w.age < 0.6
      if (!w.ground && !w.isBoss) {
        // Lay fire along the path flown, so the trail stays whole at any frame rate
        const from = w.last || w.pos, d = Math.hypot(w.pos.x - from.x, w.pos.y - from.y, w.pos.z - from.z), n = clamp(Math.ceil(d / 1.6), 1, 6)
        for (let i = 0; i < n; i++) {
          const k = i / n
          fx.smoke(lerp(from.x, w.pos.x, k), lerp(from.y, w.pos.y, k), lerp(from.z, w.pos.z, k), random(1.3, 2), {heat: random(1.2, 1.8), life: random(0.9, 1.4), a: 0.8, vx: w.vel.x * 0.25, vy: w.vel.y * 0.25, vz: lerp(sim.scrollSpeed, w.vel.z, 0.3)})
        }
        w.last = {...w.pos}
        fx.sprite(w.pos.x, w.pos.y, w.pos.z, 11, CELL.GLOW, HOT, 0.4, 1)
      } else if (Math.random() < dt * 40) fx.smoke(w.pos.x + random(-9, 9), w.pos.y + 5, w.pos.z + random(-13, 13), 3, {heat: 1.6, life: 1.6, rise: 9, vz: w.vel.z})
    }
    for (const [id, u] of units) if (!u.seen) dropUnit(id, u)

    // Pickups
    for (const u of coins.values()) u.seen = false
    for (const u of sim.pickups) {
      let mesh = coins.get(u.id)
      if (!mesh) { scene.add(mesh = createPickup(u.kind)); coins.set(u.id, mesh) }
      mesh.seen = true
      mesh.position.set(u.pos.x, u.pos.y + Math.sin(u.age * 5) * 0.8, u.pos.z)
      mesh.quaternion.copy(camera.quaternion)
      mesh.rotateY(Math.sin(u.age * 3) * 0.9)
      fx.sprite(u.pos.x, mesh.position.y, u.pos.z, 13 + Math.sin(u.age * 8), CELL.GLOW, mesh.glow, 0.22, 1)
      if (Math.random() < dt * 7) fx.emit({x: u.pos.x + random(-3, 3), y: u.pos.y + random(-3, 3), z: u.pos.z + 1, vz: u.vel.z, vy: 3, life: 0.5, s0: 0.4, s1: 2.6, c: mesh.glow.map(v => v * 2), glow: 1, cell: CELL.STAR, rot: 0})
    }
    for (const [id, mesh] of coins) if (!mesh.seen) { scene.remove(mesh); coins.delete(id) }

    sight.visible = sim.stageIdx === 2 && sim.phase === 'stage'
    if (sight.visible) {
      sight.position.set(p.reticle.x, p.reticle.y + 0.4, p.reticle.z)
      sight.material.own.uTint.value.set(p.reticleLocked ? 0xff3a2c : 0xffe45a)
      sight.material.own.uLock.value = p.reticleLocked ? 1 : 0
      sight.scale.setScalar(p.reticleLocked ? 1.1 + Math.sin(state.clock * 16) * 0.08 : 1)
    }
    ordnance(sim, dt)

    // Speed
    const pace_ = home ? 0 : sim.stageIdx === 4 && !moving ? p.speed * 0.72 : sim.scrollSpeed
    const behind = moving ? (sim.transition.toStage >= 3 ? smoothstep(sim.envBlend.t * 1.6 - 0.4) : 0.25) : sim.stageIdx >= 3 ? 1 : 0
    state.rush = damp(state.rush, clamp((pace_ - 105) / 150, 0, 1) * behind, 4, dt)
    if (sim.stageIdx === 4 && !moving) Object.assign(wind, {x: -forward.x * p.speed * 0.02, y: -forward.y * p.speed * 0.02, z: -forward.z * p.speed * 0.02})
    else Object.assign(wind, {x: 0, y: 0, z: sim.scrollSpeed})
    speedLines(dt, wind, state.rush, camera.position, facing)
    if (air.uLayer.value < ALL || stripped) strip(sim)

    finish(dt, facing, state.rush * (p.boosting ? 0.85 : 0.45))
    hud.draw(sim)
  }

  /** A chalk line across the sky, and a last glint before the cut. */
  function climbOut(act, p, forward) {
    const from = act.trail || p.pos, d = Math.hypot(p.pos.x - from.x, p.pos.y - from.y, p.pos.z - from.z)
    if (!act.trail || d > 5) {
      const n = act.trail ? Math.min(8, Math.floor(d / 5)) : 0
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n
        fx.emit({x: lerp(from.x, p.pos.x, k) - forward.x * 5, y: lerp(from.y, p.pos.y, k) - forward.y * 5, z: lerp(from.z, p.pos.z, k) - forward.z * 5, life: 7, s0: 2.6, s1: 9, c: [1.25, 1.25, 1.25], a: 0.95, cell: CELL.PUFF + Math.floor(random(0, 4)), heat: 0, spin: random(-0.3, 0.3), drag: 1})
      }
      act.trail = {...p.pos}
    }
    const k = clamp((act.time - 5.75) / 0.6, 0, 1), far = Math.hypot(p.pos.x - camera.position.x, p.pos.y - camera.position.y, p.pos.z - camera.position.z)
    if (k > 0) {
      const s = Math.sin(k * Math.PI) * far
      fx.sprite(p.pos.x, p.pos.y, p.pos.z, s * 0.24, CELL.STAR, [5, 4.6, 3.6], 1, 1, k * 0.7)
      fx.sprite(p.pos.x, p.pos.y, p.pos.z, s * 0.12, CELL.GLOW, [3, 2.8, 2.2], 0.8, 1)
    }
  }

  function finish(dt, facing, rush) {
    state.flash = Math.max(0, state.flash - dt * 2.4)
    state.hurt = Math.max(0, state.hurt - dt * 1.8)
    fx.update(dt)
    fx.draw(camera.position, facing)
    post.render(scene, camera, dt, {rush, flash: state.flash ** 2, hurt: state.hurt * 0.75, plain: air.uLayer.value < ALL})
  }

  // ----------------------------------------------------------- fewer layers, for the tutorial page
  let blocks = null, stripped = false
  function strip(sim) {
    const n = air.uLayer.value
    stripped = n < ALL
    blocks ??= new Blocks(scene)
    blocks.draw(sim, {units: n < 5, shots: n < 7})
    for (const mesh of terrain.props.values()) mesh.visible = mesh.count > 0 && n >= 2
    if (n < 4) clouds.mesh.visible = false
    if (n < 5) mount.visible = carrier.root.visible = shield.visible = false
    if (n < 6) plane.shadow.visible = false
    if (n < 6) for (const t of trails) t.mesh.visible = false
    if (n < 7) { fx.clear(); shield.visible = false }
    for (const m of magazines) if (n < 7) { m.begin(); m.end() }
    for (const u of units.values()) {
      u.root.visible = n >= 5
      if (u.shade && n < 6) u.shade.visible = false
      if (u.wake) u.wake.visible = n >= 6
      if (n < 6) for (const [, t] of u.trails || []) t.mesh.visible = false
    }
  }

  // ----------------------------------------------------------- title screen
  const menu = {clock: 0, stage: -1, from: 0, t: 1, scroll: 0}
  const HEIGHT = [44, 62, 50, 58, 178], PACE = [38, 40, 44, 90, 0]
  function renderMenu(dt, pilotIdx, stage) {
    pace(dt)
    selectPilot(pilotIdx)
    menu.clock += dt
    if (stage !== menu.stage) {
      if (menu.stage < 0) menu.from = stage
      else menu.from = menu.stage
      menu.stage = stage
      menu.t = menu.from === stage ? 1 : 0
      menu.scroll = 0
      clouds.stage = -1
      fx.clear()
    }
    menu.t = Math.min(1, menu.t + dt * 1.6)
    menu.scroll += PACE[stage] * dt
    for (const [id, u] of units) dropUnit(id, u)
    for (const [id, m] of coins) { scene.remove(m); coins.delete(id) }
    for (const m of magazines) { m.begin(); m.end() }
    carrier.root.visible = sight.visible = shield.visible = plane.shadow.visible = false

    const t = menu.clock, y = HEIGHT[stage] + Math.sin(t * 1.4) * 0.7
    mount.visible = true
    mount.position.set(0, y, 0)
    mount.rotation.set(Math.sin(t * 0.9) * 0.05 + 0.03, Math.sin(t * 0.42) * 0.14 - 0.12, Math.cos(t * 1.1) * 0.12 - 0.16)
    plane.setGear(1)
    plane.setControls({pitch: Math.sin(t * 1.2) * 0.25, roll: Math.cos(t * 1.1) * 0.35, yaw: 0, flaps: 0})
    plane.spin(1, dt)
    dressDeck(null)
    plane.root.position.y = plane.root.rotation.z = 0
    mount.updateMatrixWorld(true)
    gunfire.update(dt, false, -100, camera)
    trails.forEach((trail, i) => {
      spot.set(...plane.tips[i]).applyQuaternion(mount.quaternion).add(mount.position)
      trail.update(dt, spot, 60, 0.5)
    })

    // Three-quarter view from ahead, on the sunny side, nose toward the open half of the screen
    const tall = innerWidth < innerHeight
    camera.fov = tall ? 50 : 34
    camera.position.set(11.5 + Math.sin(t * 0.35) * 1.6, y + 1.1, -17.5)
    camera.lookAt(tall ? 0 : 3.7, y + (tall ? 1.6 : 0.9), tall ? 0 : 2.4)
    camera.updateProjectionMatrix()
    weather(menu.from, stage, smoothstep(menu.t))
    const edges = [0, 1, 2, 3].map(k => k >= stage ? 1e7 : k === 3 ? -560 : -1e6)
    const facing = flyScenery(dt, {scroll: menu.scroll, edges, bay: 0, stage, wind: PACE[stage]})
    finish(dt, facing, 0)
    hud.clear()
  }

  // Compile every program and upload every model before the first real frame
  weather(0, 0, 1)
  const parade = ['interceptor', 'jet', 'tank', 'destroyer', 'bomber', 'chopper', 'bridge', 'depot', 'radar', 'boss_albatross', 'boss_kronos', 'boss_zeppelin', 'boss_valkyrie', 'boss_overlord'].map(k => fleet.make(k))
    .map(u => u.root)
  // Whatever a sortie only creates later: pickups, shadows, wakes, ordnance, the shield
  parade.push(...Object.keys(ICONS).map(createPickup), createWake(air, terrain.time, 34, 6.4), fleet.shade(fleet.make('interceptor').shadow))
  parade.forEach((o, i) => { o.position.set((i % 7 - 3) * 24, 30 + Math.floor(i / 7) * 14, -200); scene.add(o) })
  for (const m of magazines) { m.begin(); m.add({x: 0, y: 40, z: -120}, {x: 0, y: 0, z: -1}); m.end() }
  shield.visible = true
  const culled = []
  scene.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false } })
  camera.position.set(0, 40, 0)
  camera.updateMatrixWorld()
  fx.explode(0, 40, -120, 4)
  fx.update(0.2)
  finish(0, flyScenery(0, {scroll: 0, edges: [1e7, 1e7, 1e7, 1e7], bay: 0, stage: 0, wind: 0}), 0)
  for (const o of culled) o.frustumCulled = true
  for (const o of parade) scene.remove(o)
  for (const m of magazines) { m.begin(); m.end() }
  shield.visible = false
  fx.clear()
  clouds.stage = -1

  return Object.assign(api, {
    render, renderMenu, selectPilot,
    /** Stop after layer n of LAYERS. */
    setLayer(n) { air.uLayer.value = clamp(n, 0, ALL) },
    /** Forget everything from the last sortie. */
    reset() {
      fx.clear()
      clouds.stage = -1
      for (const [id, u] of units) dropUnit(id, u)
      for (const t of trails) t.points.length = 0
      Object.assign(state, {flash: 0, hurt: 0, rush: 0})
    },
    get quality() { return scale }
  })
}
