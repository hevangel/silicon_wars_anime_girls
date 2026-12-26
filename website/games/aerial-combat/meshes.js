// Everything solid in the sky: enemy GLBs with their moving parts, ordnance, pickups, contrails,
// ship wakes and the silhouettes that fall on the ground.
import * as T from '../cyber-circuit/garage/three.min.js'
import {canvasTexture, shader} from './gl.js'
import {AIR} from './terrain.js'

const FILES = {
  interceptor: 'kx07', jet: 'mej7', ace: 'mej7', tank: 'pzk44', destroyer: 'ddg58', bomber: 'bomber', chopper: 'chopper',
  bridge: 'bridge', depot: 'depot', radar: 'radar', carrier: 'carrier',
  boss_albatross: 'boss_albatross', boss_kronos: 'boss_kronos', boss_zeppelin: 'boss_zeppelin', boss_valkyrie: 'boss_valkyrie', boss_overlord: 'boss_overlord'
}
const YAW = -Math.PI / 2 // Models point along -X, the game flies along -Z
const tau = Math.PI * 2

const blurMaps = new Map()
/** A spinning propeller seen as a disc, with a tinted tip ring. */
export function propDisc({radius, blades = 3, tip = '#ffd566'}, faint = 1) {
  const key = `${blades}${tip}`
  if (!blurMaps.has(key)) blurMaps.set(key, canvasTexture(256, 256, (c, w) => {
    c.translate(w / 2, w / 2)
    const steps = blades * 24
    for (let i = 0; i < steps; i++) {
      const a = i / steps * tau, k = 0.5 + 0.5 * Math.cos(a * blades)
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, w * 0.47, a, a + tau / steps + 0.015)
      c.fillStyle = `rgba(38,44,52,${0.10 + 0.2 * k ** 3})`
      c.fill()
    }
    c.lineWidth = w * 0.04
    c.globalAlpha = 0.6
    c.strokeStyle = tip
    c.beginPath()
    c.arc(0, 0, w * 0.47, 0, tau)
    c.stroke()
    c.globalCompositeOperation = 'destination-out'
    c.globalAlpha = 1
    const hub = c.createRadialGradient(0, 0, w * 0.06, 0, 0, w * 0.18)
    hub.addColorStop(0, '#000')
    hub.addColorStop(1, '#0000')
    c.fillStyle = hub
    c.fillRect(-w / 2, -w / 2, w, w)
  }))
  const mesh = new T.Mesh(new T.PlaneGeometry(radius * 2.15, radius * 2.15), new T.MeshBasicMaterial({map: blurMaps.get(key), transparent: true, depthWrite: false, side: T.DoubleSide, opacity: faint}))
  mesh.rotation.y = Math.PI / 2
  return mesh
}

const flashed = new Map()
function flash(material) {
  if (!flashed.has(material)) {
    const hot = material.clone()
    if (hot.emissive) { hot.emissive.set(0xff9a6a); hot.emissiveMap = null; hot.emissiveIntensity = 0.42 }
    flashed.set(material, hot)
  }
  return flashed.get(material)
}

/** One enemy in the scene. */
class Unit {
  constructor(kind, source, shadow) {
    this.kind = kind
    this.root = new T.Group()
    const body = source.clone(true)
    body.rotation.y = YAW
    this.root.add(body)
    this.meshes = []
    this.spinners = []
    this.turrets = []
    this.radars = []
    body.traverse(node => {
      if (node.isMesh) this.meshes.push([node, node.material])
      const {role, spin = 1, facing} = node.userData
      if (role === 'prop' || role === 'rotor') this.spinners.push([node, 'x', spin * (role === 'rotor' ? 26 : 38)])
      if (role === 'fan') this.spinners.push([node, 'y', spin * 9])
      if (role === 'radar') this.radars.push(node)
      if (role === 'turret') this.turrets.push({node, facing: facing ?? -1, angle: 0})
    })
    for (const [node, axis] of this.spinners) {
      if (axis !== 'x') continue
      for (const child of node.children) if (child.userData.role === 'blades') child.visible = false
      node.add(propDisc(node.userData))
    }
    this.shadow = shadow
    this.hot = false
    this.local = new T.Vector3()
  }

  pose({pos, quat}) {
    this.root.position.set(pos.x, pos.y, pos.z)
    this.root.quaternion.set(quat.x, quat.y, quat.z, quat.w)
  }

  animate(dt, aim, hot) {
    for (const [node, axis, rate] of this.spinners) node.rotation[axis] += rate * dt
    for (const node of this.radars) node.rotation.y += dt * 1.4
    if (aim && this.turrets.length) {
      this.root.updateMatrixWorld(true)
      for (const t of this.turrets) {
        this.local.set(aim.x, aim.y, aim.z)
        t.node.parent.worldToLocal(this.local).sub(t.node.position)
        const want = t.facing < 0 ? Math.atan2(this.local.z, -this.local.x) : Math.atan2(-this.local.z, this.local.x)
        const turn = ((want - t.angle + Math.PI) % tau + tau) % tau - Math.PI
        // Traverse is limited to 130 degrees either side
        t.angle = Math.max(-2.3, Math.min(2.3, t.angle + Math.max(-2 * dt, Math.min(2 * dt, turn))))
        t.node.rotation.y = t.angle
      }
    }
    if (hot !== this.hot) {
      this.hot = hot
      for (const [mesh, material] of this.meshes) mesh.material = hot ? flash(material) : material
    }
  }
}

export class Fleet {
  constructor(renderer, Target, air) {
    this.renderer = renderer
    this.Target = Target
    this.air = air
    this.sources = new Map()
    this.shadows = new Map()
  }

  async load(loader, base, progress) {
    await Promise.all([...new Set(Object.values(FILES))].map(async file => {
      const gltf = await loader.loadAsync(`${base}${file}.glb`)
      gltf.scene.traverse(n => { if (n.isMesh && n.material.map) n.material.map.anisotropy = 8 })
      this.sources.set(file, gltf.scene)
      progress()
    }))
  }

  make(kind) {
    const file = FILES[kind]
    return new Unit(kind, this.sources.get(file), this.shadow(file, this.sources.get(file)))
  }

  /** Top-down silhouette, rendered once per model. */
  shadow(key, model) {
    if (!this.shadows.has(key)) {
      const scene = new T.Scene(), copy = model.clone(true)
      copy.rotation.set(0, YAW, 0)
      copy.position.set(0, 0, 0)
      scene.add(copy)
      scene.updateMatrixWorld(true)
      scene.overrideMaterial = new T.MeshBasicMaterial({color: 0, side: T.DoubleSide})
      let reach = 0
      const p = new T.Vector3()
      copy.traverse(n => {
        if (!n.isMesh) return
        if (!n.geometry.boundingSphere) n.geometry.computeBoundingSphere()
        const {center, radius} = n.geometry.boundingSphere
        p.copy(center).applyMatrix4(n.matrixWorld)
        reach = Math.max(reach, Math.hypot(p.x, p.z) + radius * n.matrixWorld.getMaxScaleOnAxis())
      })
      reach = Math.min(reach, 75) * 1.06
      const camera = new T.PerspectiveCamera()
      camera.position.set(0, 200, 0)
      camera.up.set(0, 0, -1)
      camera.lookAt(0, 0, 0)
      camera.projectionMatrix.set(1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 200, -1, 0, 0, 0, 1)
      const target = new this.Target(128, 128, {depthBuffer: false})
      this.renderer.setRenderTarget(target)
      this.renderer.setClearColor(0, 0)
      this.renderer.render(scene, camera)
      this.renderer.setRenderTarget(null)
      this.shadows.set(key, {map: target.texture, reach})
    }
    return this.shadows.get(key)
  }

  /** A quad that darkens the ground. Drawn between the terrain and everything solid. */
  shade({map, reach}) {
    const dark = {value: 0.5}
    const mesh = new T.Mesh(new T.PlaneGeometry(reach * 2, reach * 2).rotateX(-Math.PI / 2), shader('shadow', {
      uniforms: {...this.air, uShape: {value: map}, uDark: dark}, blending: 5, blendSrc: 200, blendDst: 205, depthTest: false, depthWrite: false,
      vertex: 'varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}',
      fragment: AIR + `uniform sampler2D uShape;uniform float uDark;varying vec2 vUv;varying vec3 vWorld;
void main(){float a=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)a+=texture2D(uShape,vUv+vec2(float(i),float(j))*.006).a;
gl_FragColor=vec4(0.,0.,0.,a/9.*uDark*(1.-mist(length(vWorld-cameraPosition))));}`
    }))
    mesh.renderOrder = -2
    mesh.dark = dark
    return mesh
  }
}

// ------------------------------------------------------------------ ordnance
const paint = (g, color) => {
  const c = new T.Color(color), n = g.attributes.position.count, out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new T.BufferAttribute(out, 3))
  g.deleteAttribute('uv')
  return g.index ? g.toNonIndexed() : g
}
const tube = (r0, r1, len, z, color) => paint(new T.CylinderGeometry(r0, r1, len, 12).rotateX(-Math.PI / 2).translate(0, 0, z), color)
const fin = (w, l, z, angle, color) => paint(new T.BoxGeometry(w, 0.05, l).translate(w / 2, 0, z).rotateZ(angle), color)
const fins = (w, l, z, color) => [0, 1, 2, 3].map(i => fin(w, l, z, i * Math.PI / 2 + Math.PI / 4, color))

export function missileGeometry(body, accent) {
  return T.mergeGeometries([
    tube(0.3, 0.3, 2.7, 0, body), tube(0.02, 0.3, 0.85, -1.77, accent), tube(0.31, 0.31, 0.22, -0.7, accent), tube(0.31, 0.31, 0.16, 0.7, 0x2b3038), tube(0.3, 0.2, 0.24, 1.46, 0x23272d),
    ...fins(0.75, 0.62, 1.0, accent), ...fins(0.55, 0.4, -0.35, body)
  ])
}
export function bombGeometry() {
  return T.mergeGeometries([
    tube(0.42, 0.46, 1.0, -0.2, 0x3d4a3c), tube(0.04, 0.42, 0.72, -1.05, 0x3d4a3c), tube(0.47, 0.47, 0.14, -0.58, 0xf0b52c), tube(0.46, 0.16, 1.0, 0.8, 0x35413a),
    ...fins(0.55, 0.62, 1.15, 0x7a828a)
  ])
}

// ------------------------------------------------------------------ pickups
export const ICONS = {weapon: ['W', '#1390ff', '#8fe6ff'], repair: ['+', '#0fae4a', '#a4ffbe'], missile: ['M', '#f0600d', '#ffd08a'], medal: ['★', '#e39a06', '#fff3a8']}
const coins = new Map()
export function createPickup(kind) {
  const [icon, base, light] = ICONS[kind] || ICONS.medal
  if (!coins.has(kind)) {
    const face = canvasTexture(256, 256, (c, w) => {
      const g = c.createRadialGradient(w * 0.4, w * 0.36, 10, w / 2, w / 2, w * 0.55)
      g.addColorStop(0, light)
      g.addColorStop(0.55, base)
      g.addColorStop(1, '#10131c')
      c.fillStyle = g
      c.fillRect(0, 0, w, w)
      c.lineWidth = 16
      c.strokeStyle = light
      c.beginPath()
      c.arc(w / 2, w / 2, w * 0.41, 0, tau)
      c.stroke()
      c.font = `900 ${kind === 'medal' ? 140 : 150}px Race, Arial Black, sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineWidth = 14
      c.strokeStyle = '#0b1020'
      c.strokeText(icon, w / 2, w * 0.54)
      c.fillStyle = '#fff'
      c.fillText(icon, w / 2, w * 0.54)
    })
    const cap = new T.MeshStandardMaterial({map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.38, roughness: 0.35, metalness: 0.1})
    const rim = new T.MeshStandardMaterial({color: light, metalness: 0.9, roughness: 0.25, emissive: base, emissiveIntensity: 0.3})
    // Cap UVs come out turned a quarter, so lay the coin flat facing +Z here once
    const g = new T.CylinderGeometry(2.3, 2.3, 0.7, 36).rotateY(Math.PI / 2).rotateX(Math.PI / 2)
    coins.set(kind, {g, m: [rim, cap, cap], glow: new T.Color(light)})
  }
  const {g, m, glow} = coins.get(kind), mesh = new T.Mesh(g, m)
  mesh.glow = [glow.r * 1.6, glow.g * 1.6, glow.b * 1.6]
  return mesh
}

// ------------------------------------------------------------------ contrails
const POINTS = 40
export class Trail {
  constructor(scene, air, {color = 0xffffff, width = 0.3, life = 0.9} = {}) {
    this.points = []
    this.life = life
    this.position = new Float32Array(POINTS * 6)
    this.along = new Float32Array(POINTS * 8)
    const index = []
    for (let i = 0; i < POINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    const g = this.geometry = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(this.position, 3))
    g.setAttribute('aAlong', new T.BufferAttribute(this.along, 4))
    g.setIndex(index)
    this.tint = {value: new T.Color(color)}
    this.width = {value: width}
    this.mesh = new T.Mesh(g, shader('trail', {
      uniforms: {...air, uTint: this.tint, uWidth: this.width}, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertex: `attribute vec4 aAlong;uniform float uWidth;varying float vFade,vSide;varying vec3 vWorld;
void main(){vec3 to=cameraPosition-position,side=cross(aAlong.xyz,to);side/=max(length(side),1e-4);
vFade=abs(aAlong.w)-1.;vSide=sign(aAlong.w);vWorld=position+side*vSide*max(uWidth*(1.+(1.-vFade)*1.6),length(to)*.0009);
gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
      fragment: AIR + `uniform vec3 uTint;varying float vFade,vSide;varying vec3 vWorld;
void main(){float k=mist(length(vWorld-cameraPosition));gl_FragColor=linearToOutputTexel(vec4(uTint,vFade*vFade*(1.-vSide*vSide*.75)*.8*(1.-k)));}`
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 6
    scene.add(this.mesh)
  }

  /** wind carries laid points along +Z. strength fades new points in and out. */
  update(dt, tip, wind, strength) {
    const pts = this.points
    for (const p of pts) { p.z += wind * dt; p.age += dt }
    pts.unshift({x: tip.x, y: tip.y, z: tip.z, age: 0, k: strength})
    while (pts.length > POINTS || (pts.length && pts[pts.length - 1].age > this.life)) pts.pop()
    this.mesh.visible = pts.length > 2 && pts.some(p => p.k > 0.02)
    if (!this.mesh.visible) return
    for (let i = 0; i < POINTS; i++) {
      const p = pts[Math.min(i, pts.length - 1)], a = pts[Math.max(0, Math.min(i, pts.length - 1) - 1)], b = pts[Math.min(i + 1, pts.length - 1)]
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1
      const fade = 1 + p.k * Math.max(0, 1 - p.age / this.life) * Math.min(1, i / 2)
      this.position.set([p.x, p.y, p.z, p.x, p.y, p.z], i * 6)
      this.along.set([dx / l, dy / l, dz / l, fade, dx / l, dy / l, dz / l, -fade], i * 8)
    }
    this.geometry.attributes.position.needsUpdate = this.geometry.attributes.aAlong.needsUpdate = true
  }

  dispose(scene) {
    scene.remove(this.mesh)
    this.geometry.dispose()
  }
}

// ------------------------------------------------------------------ foam behind ships
export function createWake(air, time, length, beam) {
  const width = beam * 5
  const mesh = new T.Mesh(new T.PlaneGeometry(width, length * 3.4).rotateX(-Math.PI / 2).translate(0, 0.35, length * 1.05), shader('wake', {
    uniforms: {...air, uTime: time, uDetail: createWake.detail, uShape: {value: {x: beam / width, y: 1 / 3.4}}, uSize: {value: {x: width, y: length * 3.4}}}, transparent: true, depthWrite: false,
    vertex: 'varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}',
    fragment: AIR + `uniform sampler2D uDetail;uniform float uTime;uniform vec2 uShape,uSize;uniform vec3 uAmbient;varying vec2 vUv;varying vec3 vWorld;
void main(){
  float along=(1.-vUv.y)/uShape.y,x=abs(vUv.x-.5)/uShape.x;  // 0 at the bow, 1 at the stern
  vec2 at=vUv*uSize;  // metres, so foam keeps its grain on any hull
  float n=texture2D(uDetail,at/vec2(26.,34.)+vec2(0.,uTime*.32)).r,m=texture2D(uDetail,at/vec2(9.,12.)+vec2(.3,uTime*.7)).r;
  float hull=.52*smoothstep(-.02,.22,along)*(1.-smoothstep(.75,1.05,along)*.35),bow=.46+along*.62;
  float wave=exp(-pow((x-bow)*(7.-along*1.1),2.))*smoothstep(.02,.14,along)*exp(-along*.75);
  float collar=smoothstep(hull+.24,hull,x)*step(along,1.02)*smoothstep(0.,.06,along);
  float churn=smoothstep(.62+along*.12,.12,x)*smoothstep(.92,1.04,along)*exp(-(along-1.)*1.05);
  float foam=(wave*1.25+collar*.8+churn*1.2)*smoothstep(.26,.68,n*.6+m*.55);
  foam*=smoothstep(2.7,1.3,along)*smoothstep(2.5,1.7,x);
  float k=mist(length(vWorld-cameraPosition));
  gl_FragColor=linearToOutputTexel(vec4(uAmbient*1.05+uSunColor*.5,clamp(foam*1.35,0.,.95)*(1.-k)));}`
  }))
  mesh.renderOrder = -1
  return mesh
}
createWake.detail = {value: null}

/** Unit sphere, for the shield. */
export function sphere(columns = 24, rows = 14) {
  const g = new T.PlaneGeometry(1, 1, columns, rows), p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) + 0.5) * tau, b = (p.getY(i) + 0.5) * Math.PI
    p.setXYZ(i, Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a))
    n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i))
  }
  return g
}
