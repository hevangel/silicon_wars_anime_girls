// Fire, smoke, sparks, spray, tracers and bullets: every one a quad in a single sorted draw call.
// Premultiplied output lets glowing and opaque sprites share the buffer.
import * as T from '../cyber-circuit/garage/three.min.js'
import {InstancedAttribute, canvasTexture, fbm, rnd, shader, tileFbm} from './gl.js'
import {AIR} from './terrain.js'

// Atlas cells. Fire and smoke cells hold light, heat and density. The rest hold core, tint and density.
export const CELL = {GLOW: 0, PUFF: 1, RING: 5, STREAK: 6, STAR: 7, SPLASH: 8, RIPPLE: 9, CHIP: 10, TRACER: 11, ORB: 12, BOLT: 13, SHELL: 14, SCORCH: 15}
const GRID = 4, SIZE = 256
const clamp01 = v => Math.min(1, Math.max(0, v))
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }

function atlas() {
  const cell = (index, shade) => ({index, shade})
  const puff = seed => {
    const blobs = Array.from({length: 13}, (_, i) => {
      const a = rnd(seed, i) * 6.28, d = i ? 0.12 + rnd(seed, i + 40) * 0.42 : 0
      return [Math.cos(a) * d, Math.sin(a) * d, 0.26 + rnd(seed, i + 80) * 0.24 - d * 0.18]
    })
    return (x, y, out) => {
      const wx = x + (fbm(x * 3 + seed * 9, y * 3) - 0.5) * 0.34, wy = y + (fbm(x * 3, y * 3 + seed * 7) - 0.5) * 0.34
      let h = 0, nx = 0, ny = 0
      for (const [bx, by, r] of blobs) {
        const dx = wx - bx, dy = wy - by, k = r * r - dx * dx - dy * dy
        if (k > 0 && Math.sqrt(k) > h) { h = Math.sqrt(k); nx = dx / r; ny = dy / r }
      }
      const fine = fbm(x * 7 + seed, y * 7), light = clamp01(0.5 - nx * 0.42 - ny * 0.62 + (fine - 0.5) * 0.7)
      const edge = Math.hypot(x, y)
      out[0] = light
      out[1] = clamp01(h * 2.1 + (fine - 0.5) * 1.3)
      out[3] = clamp01(h * 3.1 + (fine - 0.55) * 0.9) * smooth(0.97, 0.7, edge)
    }
  }
  const disc = (x, y) => Math.hypot(x, y)
  const cells = [
    cell(CELL.GLOW, (x, y, o) => { const d = disc(x, y); o[0] = 0; o[1] = 1; o[3] = clamp01(Math.exp(-d * d * 5.2) - 0.0055) }),
    ...[0, 1, 2, 3].map(i => cell(CELL.PUFF + i, puff(i + 3))),
    cell(CELL.RING, (x, y, o) => { const d = disc(x, y) + (fbm(x * 2 + 5, y * 2) - 0.5) * 0.02; o[0] = 0; o[1] = 1; o[3] = smooth(0.55, 0.88, d) ** 2.2 * smooth(0.95, 0.89, d) }),
    cell(CELL.STREAK, (x, y, o) => { const t = (y + 1) / 2, w = 0.12 + 0.5 * t; const a = Math.exp(-((x / w) ** 2) * 5) * t ** 1.5 * smooth(1, 0.86, y); o[0] = smooth(0.4, 0.9, a); o[1] = 1; o[3] = clamp01(a) }),
    cell(CELL.STAR, (x, y, o) => {
      const d = disc(x, y), a = Math.atan2(y, x), ray = Math.max(Math.cos(a * 2) ** 40, Math.cos(a * 2 + 1.57) ** 40, 0.55 * Math.cos(a * 4 + 0.9) ** 60, 0.4 * Math.cos(a * 5 + 2) ** 80)
      const v = clamp01(ray * Math.exp(-d * 3) * smooth(1, 0.4, d) + Math.exp(-d * d * 26)); o[0] = smooth(0.3, 0.9, v); o[1] = 1; o[3] = v
    }),
    cell(CELL.SPLASH, (x, y, o) => {
      // Column of spray, narrow at the foot, torn at the crown
      const t = (y + 1) / 2, n = fbm(x * 5 + 3, y * 3 - 2), w = 0.16 + 0.42 * t ** 0.8 * (0.6 + n * 0.8)
      const body = smooth(w, w * 0.35, Math.abs(x)), fringe = smooth(0.32 + t * 0.34, 0.62 + t * 0.3, fbm(x * 9 + 8, y * 5))
      o[0] = clamp01(0.45 + n * 0.8 - x * 0.35); o[1] = 1; o[3] = body * fringe * smooth(1, 0.72, t) * smooth(0, 0.07, t)
    }),
    cell(CELL.RIPPLE, (x, y, o) => {
      const d = disc(x, y), n = fbm(x * 6, y * 6 + 4); o[0] = 1; o[1] = 1
      o[3] = clamp01((smooth(0.5, 0.8, d) * smooth(0.96, 0.82, d) + 0.35 * smooth(0.18, 0.4, d) * smooth(0.6, 0.42, d)) * smooth(0.3, 0.6, n) * 1.5)
    }),
    cell(CELL.CHIP, (x, y, o) => { const a = Math.atan2(y, x), r = 0.62 + 0.24 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 5); const d = disc(x, y * 1.7); o[0] = clamp01(0.32 - y * 0.8) * 0.5; o[1] = 0.55 + 0.45 * smooth(0.1, -0.4, y); o[3] = smooth(r, r - 0.06, d) }),
    cell(CELL.TRACER, (x, y, o) => { const d = Math.hypot(x * 1.5, Math.max(0, Math.abs(y) - 0.62) * 2.4); const v = Math.exp(-d * d * 5.5) * smooth(1, 0.8, Math.abs(y)) * smooth(1, 0.7, Math.abs(x)) * (0.35 + 0.65 * smooth(-1, 0.7, y)); o[0] = smooth(0.5, 0.86, v); o[1] = 1; o[3] = v }),
    // Bullets need to read over any background: white heart, saturated ring, dark rim
    ...[[CELL.ORB, 1, 1], [CELL.BOLT, 1.9, 1]].map(([index, sx, sy]) => cell(index, (x, y, o) => {
      const d = Math.hypot(x * sx, y * sy); o[0] = smooth(0.52, 0.38, d); o[1] = d < 0.72 ? 1 : 0.16; o[1] = 0.12 + 0.88 * smooth(0.8, 0.72, d); o[3] = smooth(0.92, 0.86, d)
    })),
    cell(CELL.SHELL, (x, y, o) => { const d = disc(x, y), n = fbm(x * 4 + 2, y * 4); o[0] = smooth(0.36, 0.1, d + (n - 0.5) * 0.2); o[1] = 1; o[3] = smooth(0.85, 0.3, d + (n - 0.5) * 0.5) }),
    cell(CELL.SCORCH, (x, y, o) => { const d = disc(x, y), n = tileFbm(x * 3 + 9, y * 3 + 9, 32, 4, 2); o[0] = 0; o[1] = 0.4 + n * 0.3; o[3] = clamp01(smooth(0.9, 0.2, d + (n - 0.5) * 0.9) * 0.9) })
  ]
  return canvasTexture(SIZE * GRID, SIZE * GRID, c => {
    const out = [0, 0, 0, 0]
    for (const {index, shade} of cells) {
      const image = c.createImageData(SIZE, SIZE)
      for (let y = 0, k = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, k += 4) {
        const u = (x + 0.5) / SIZE * 2.06 - 1.03, v = 1.03 - (y + 0.5) / SIZE * 2.06
        if (Math.max(Math.abs(u), Math.abs(v)) >= 1) continue
        shade(u, v, out)
        // A canvas stores colour premultiplied, so density goes to blue and alpha stays solid
        image.data[k] = out[0] * 255
        image.data[k + 1] = out[1] * 255
        image.data[k + 2] = out[3] * 255
      }
      for (let k = 3; k < image.data.length; k += 4) image.data[k] = 255
      c.putImageData(image, (index % GRID) * SIZE, Math.floor(index / GRID) * SIZE)
    }
  }, {srgb: false})
}

const VERTEX = /* glsl */`
attribute vec4 iPos,iColor,iMisc,iAxis;
varying vec2 vUv;varying vec4 vColor;varying vec3 vWorld;varying vec2 vMisc;
void main(){
  vec2 q=position.xy;float cell=iMisc.x;
  vUv=(vec2(mod(cell,4.),3.-floor(cell/4.))+q+.5)/4.;
  vColor=iColor;vMisc=iMisc.zw;
  vec3 w=iPos.xyz,look=cameraPosition-w;float size=iPos.w;
  float c=cos(iMisc.y),s=sin(iMisc.y);vec2 r=mat2(c,s,-s,c)*q;
  if(iAxis.w>0.){
    vec3 side=cross(iAxis.xyz,look);side/=max(length(side),1e-4);
    w+=iAxis.xyz*q.y*iAxis.w+side*q.x*size;
  }else if(iAxis.w<0.)w+=vec3(r.x,0.,r.y)*size;
  else{
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    w+=(right*r.x+up*r.y)*size+normalize(look)*min(size*.3,length(look)*.3);
  }
  vWorld=w;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`
const FRAGMENT = AIR + /* glsl */`
uniform sampler2D uAtlas;uniform vec3 uAmbient;
varying vec2 vUv;varying vec4 vColor;varying vec3 vWorld;varying vec2 vMisc;
vec3 burn(float t){return vec3(1.95,.78,.16)*smoothstep(.06,.52,t)*vec3(1.,smoothstep(.14,.78,t),smoothstep(.4,1.,t))+vec3(.55,1.15,.72)*smoothstep(.66,1.3,t);}
void main(){
  vec3 t=texture2D(uAtlas,vUv).rgb;float heat=vMisc.x,glow=vMisc.y,a;vec3 color;
  if(heat>=0.){
    // The last of a puff is eaten away from its thin edge inwards
    float gone=1.-vColor.a;
    a=smoothstep(gone*.9,gone*.9+mix(.62,.26,smoothstep(.1,.5,heat)),t.b)*min(1.,vColor.a*2.2);
    color=vColor.rgb*(uAmbient*(.80+.2*t.r)+uSunColor*(.22+.42*t.r));
    float h=heat*(.42+.95*t.g);
    color=mix(color,burn(h),smoothstep(.10,.30,h));
    glow*=smoothstep(.2,.6,h);
  }else{
    a=t.b*vColor.a;
    color=mix(vColor.rgb*t.g,vec3(min(max(max(vColor.r,vColor.g),vColor.b),1.7)),t.r);
  }
  if(a<.004)discard;
  float k=mist(length(vWorld-cameraPosition));
  color=mix(color,rim(normalize(vWorld-cameraPosition)),k*(1.-glow));
  gl_FragColor=linearToOutputTexel(vec4(color*a*(1.-k*glow),a*(1.-glow)));
}`

const MAX = 2600, random = (a, b) => a + Math.random() * (b - a)
const lin = hex => { const c = new T.Color(hex); return [c.r, c.g, c.b] }
const SOOT = lin(0x3a3430), GREY = lin(0x8b8781), WHITE = [1, 1, 1], DUST = lin(0xc79a63), SPRAY = lin(0xeefaff), EMBER = [6, 2.3, 0.6]

export class Fx {
  constructor(scene, air) {
    const g = new T.PlaneGeometry(1, 1)
    g.isInstancedBufferGeometry = true
    this.buffers = ['iPos', 'iColor', 'iMisc', 'iAxis'].map(name => {
      const a = new InstancedAttribute(new Float32Array(MAX * 4), 4)
      a.setUsage(35048)
      g.setAttribute(name, a)
      return a
    })
    this.geometry = g
    this.mesh = new T.Mesh(g, shader('fx', {
      vertex: VERTEX, fragment: FRAGMENT, uniforms: {...air, uAtlas: {value: atlas()}},
      transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 10
    scene.add(this.mesh)
    this.live = []
    this.now = [] // Sprites asked for this frame only
    this.nowCount = 0
    this.fires = []
    this.wind = 0
    this.floor = 0
    this.onLight = null
    this.onShock = null
  }

  emit(o) {
    if (this.live.length > MAX - 420) return
    this.live.push({
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: -(o.delay || 0), life: 1, s0: 1, s1: 1, c: WHITE, a: 1, cell: 0, rot: random(0, 6.28), spin: 0,
      heat: -1, cool: 1, glow: 0, drag: 0, fall: 0, len: 0, flat: false, trail: 0, ...o
    })
  }

  /** One frame of a sprite. axis stretches it `len` metres along a direction. */
  sprite(x, y, z, size, cell, c, a = 1, glow = 1, rot = 0, axis = null, len = 0) {
    const s = this.now[this.nowCount++] ??= {}
    s.x = x; s.y = y; s.z = z; s.size = size; s.cell = cell; s.c = c; s.a = a; s.glow = glow; s.rot = rot; s.heat = -1
    if (axis) { s.ax = axis.x; s.ay = axis.y; s.az = axis.z; s.len = len } else s.len = 0
  }

  clear() {
    this.live.length = this.fires.length = this.nowCount = 0
  }

  update(dt) {
    let n = 0
    for (const f of this.fires) {
      f.life -= dt
      f.z += this.wind * dt
      f.next -= dt
      if (f.next <= 0) {
        f.next = 0.05
        this.smoke(f.x + random(-1, 1) * f.size, f.y, f.z + random(-1, 1) * f.size, f.size, {heat: random(0.5, 1.1), rise: 9, life: random(1.2, 2.2), a: Math.min(0.85, f.life * 0.5)})
      }
    }
    this.fires = this.fires.filter(f => f.life > 0)
    for (const p of this.live) {
      p.age += dt
      if (p.age >= p.life) continue
      if (p.age >= 0) {
        // Smoke hangs in the air mass, which slides past at scroll speed
        const k = p.drag ? 1 - Math.exp(-p.drag * dt) : 0
        p.vx -= p.vx * k
        p.vy -= p.vy * k + p.fall * dt
        p.vz += (this.wind - p.vz) * k
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
        p.rot += p.spin * dt
        if (p.trail && (p.trailed = (p.trailed || 0) - dt) <= 0) {
          p.trailed = 0.02
          this.smoke(p.x, p.y, p.z, p.trail, {heat: 1.2 * (1 - p.age / p.life), life: 0.8, a: 0.5})
        }
        if (p.fall && p.y < this.floor) {
          if (p.cell === CELL.CHIP && this.floor < 1) this.splash(p.x, this.floor, p.z, 1.6, 2)
          continue
        }
      }
      this.live[n++] = p
    }
    this.live.length = n
  }

  draw(eye, facing) {
    const list = this.order ??= []
    list.length = 0
    for (const p of this.live) if (p.age >= 0) list.push(p)
    for (let i = 0; i < this.nowCount && list.length < MAX; i++) list.push(this.now[i])
    for (const p of list) p.depth = (p.x - eye.x) * facing.x + (p.y - eye.y) * facing.y + (p.z - eye.z) * facing.z
    list.sort((a, b) => b.depth - a.depth)
    const [pos, col, misc, axis] = this.buffers.map(b => b.array)
    let i = 0
    for (const p of list) {
      if (p.depth < 0.5) continue
      const t = p.size ? 0 : p.age / p.life, size = p.size || p.s0 + (p.s1 - p.s0) * (1 - (1 - t) ** 2.4)
      const a = p.size ? p.a : p.a * (p.heat >= 0 ? 1 - t ** 1.6 : p.fade === 'late' ? 1 - t ** 4 : 1 - t)
      pos[i] = p.x; pos[i + 1] = p.y; pos[i + 2] = p.z; pos[i + 3] = size
      col[i] = p.c[0]; col[i + 1] = p.c[1]; col[i + 2] = p.c[2]; col[i + 3] = a
      misc[i] = p.cell; misc[i + 1] = p.rot; misc[i + 2] = p.heat >= 0 ? Math.max(0, p.heat * (1 - t / p.cool)) : -1; misc[i + 3] = p.glow
      if (p.size) { axis[i] = p.ax; axis[i + 1] = p.ay; axis[i + 2] = p.az; axis[i + 3] = p.len } else if (p.len) {
        const v = Math.hypot(p.vx, p.vy, p.vz) || 1
        axis[i] = p.vx / v; axis[i + 1] = p.vy / v; axis[i + 2] = p.vz / v; axis[i + 3] = p.len * (0.35 + v * 0.02) * (1 - t * 0.6)
      } else axis[i + 3] = p.flat ? -1 : p.upright ? (axis[i] = 0, axis[i + 1] = 1, axis[i + 2] = 0, size * p.upright) : 0
      i += 4
    }
    for (const b of this.buffers) {
      b.clearUpdateRanges()
      b.addUpdateRange(0, i)
      b.needsUpdate = true
    }
    this.geometry.instanceCount = i / 4
    this.mesh.visible = i > 0
    this.nowCount = 0
  }

  smoke(x, y, z, size, {heat = 0, life = 1.1, a = 0.7, rise = 2, c = SOOT, vx = 0, vy = 0, vz = this.wind, delay = 0} = {}) {
    this.emit({x, y, z, vx: vx + random(-2, 2), vy: vy + rise + random(-1, 1), vz: vz + random(-2, 2), life, delay, s0: size * 0.7, s1: size * 2.3, c, a, cell: CELL.PUFF + Math.floor(random(0, 4)), spin: random(-0.8, 0.8), heat, cool: 0.45, drag: 1.6, glow: 0.35})
  }

  /** Column of spray with a ripple at its foot. */
  splash(x, y, z, size, count = 4) {
    for (let i = 0; i < count; i++) {
      const k = i / count, h = size * random(0.8, 1.5) * (1 - k * 0.4)
      this.emit({x: x + random(-0.3, 0.3) * size, y: y + h * 0.35, z: z + random(-0.3, 0.3) * size, vx: random(-1, 1) * size * 0.5, vy: h * 1.7, vz: this.wind, fall: h * 3.2, life: random(0.5, 0.85), delay: k * 0.1, s0: size * 0.5, s1: size * 1.3, c: SPRAY, a: 0.95, cell: CELL.SPLASH, rot: 0, upright: 1.7, fade: 'late'})
    }
    this.emit({x, y: y + 0.25, z, vz: this.wind, life: 1.5, s0: size * 0.8, s1: size * 3, c: SPRAY, a: 0.55, cell: CELL.RIPPLE, flat: true})
  }

  spark(x, y, z, count, speed, {vx = 0, vy = 0, vz = 0, c = EMBER, size = 0.32, life = 0.45, spread = 1, fall = 26} = {}) {
    for (let i = 0; i < count; i++) {
      const a = random(0, 6.28), u = random(-1, 1), r = Math.sqrt(1 - u * u), v = speed * random(0.35, 1)
      this.emit({x, y, z, vx: vx + Math.cos(a) * r * v * spread, vy: vy + u * v * spread, vz: vz + Math.sin(a) * r * v * spread, life: life * random(0.5, 1.3), s0: size, s1: size * 0.5, len: 2.4, c, glow: 1, cell: CELL.STREAK, drag: 1.4, fall, rot: 0})
    }
  }

  /** Flash, fireball, rolling smoke, embers, burning debris and a shock ring. size is the fireball radius. */
  explode(x, y, z, size, {surface = 'air', vel = {x: 0, y: 0, z: 0}, burn = false, finale = false} = {}) {
    const S = size, v = {vx: vel.x * 0.5, vy: vel.y * 0.4, vz: vel.z * 0.5}, dense = this.live.length > 1300 ? 0.5 : 1
    this.onLight?.(x, y + S * 0.4, z, 0xff8a3c, Math.min(2.6, 0.7 + S * 0.08))
    if (S > 4) this.onShock?.(x, y, z, S)
    this.emit({x, y, z, ...v, life: 0.13, s0: S * 5.6, s1: S * 3.6, c: [2.6, 1.5, 0.6], a: 0.75, glow: 1, cell: CELL.GLOW})
    this.emit({x, y, z, ...v, life: 0.12, s0: S * 3.6, s1: S * 6, c: [3.4, 2.5, 1.4], glow: 1, cell: CELL.STAR})
    this.emit({x, y, z, ...v, life: 0.5, s0: S * 1.5, s1: S * 3.4, c: [1.1, 0.36, 0.08], a: 0.6, glow: 1, cell: CELL.GLOW, drag: 2})
    const count = Math.round(Math.min(26, 9 + S * 1.1) * dense)
    for (let i = 0; i < count; i++) {
      const a = random(0, 6.28), u = random(-0.8, 1), r = Math.sqrt(1 - u * u), d = Math.cbrt(Math.random()) * S * 0.55, out = S * random(0.7, 2.6)
      this.emit({
        x: x + Math.cos(a) * r * d, y: y + u * d, z: z + Math.sin(a) * r * d, vx: v.vx + Math.cos(a) * r * out, vy: v.vy + u * out + S * 0.4, vz: v.vz + Math.sin(a) * r * out,
        life: random(0.55, 1.05) * (0.75 + S * 0.03), delay: random(0, 0.09), s0: S * random(0.55, 0.9), s1: S * random(1.3, 1.9), c: SOOT, a: 1, cell: CELL.PUFF + i % 4,
        spin: random(-1.6, 1.6), heat: random(1.05, 1.5), cool: random(0.6, 0.85), glow: 0.22, drag: 2.6
      })
    }
    for (let i = 0; i < count * 0.6; i++) {
      this.smoke(x + random(-0.6, 0.6) * S, y + random(-0.3, 0.7) * S, z + random(-0.6, 0.6) * S, S * random(0.7, 1), {
        delay: random(0.12, 0.35), life: random(1.1, 2.2) * (0.8 + S * 0.03), a: 0.72, rise: S * 0.7, c: i % 3 ? SOOT : GREY, heat: 0.5, ...v
      })
    }
    this.spark(x, y, z, Math.round((14 + S * 1.6) * dense), 26 + S * 5, {...v, size: 0.22 + S * 0.022, life: 0.6 + S * 0.02})
    for (let i = 0; i < Math.min(12, 2 + S * 0.7) * dense; i++) {
      const a = random(0, 6.28), out = 10 + S * random(1.5, 4)
      this.emit({x, y, z, vx: v.vx + Math.cos(a) * out, vy: v.vy + random(0.1, 1) * out, vz: v.vz + Math.sin(a) * out, life: random(0.8, 1.7), s0: S * random(0.08, 0.2), s1: S * 0.1, c: lin(0x4c5157), cell: CELL.CHIP, spin: random(-14, 14), fall: 34, fade: 'late', trail: i < 3 && S > 4 ? S * 0.12 + 0.7 : 0})
    }
    // Low blasts throw their ring along the surface, so the quad never cuts into it
    const low = y - this.floor < S * 2.6
    this.emit({x, y: low ? this.floor + 0.6 : y, z, ...v, life: 0.42, s0: S * 0.8, s1: S * 5, c: [1.5, 1.15, 0.8], a: 0.42, glow: 0.9, cell: CELL.RING, flat: low})
    if (surface === 'water') {
      this.splash(x, this.floor, z, S * 1.3, 7)
      for (let i = 0; i < 8; i++) { const a = i * 0.785; this.splash(x + Math.cos(a) * S, this.floor, z + Math.sin(a) * S, S * 0.6, 1) }
    }
    if (surface === 'ground') {
      this.emit({x, y: this.floor + 0.4, z, vz: this.wind, life: 9, s0: S * 2.8, s1: S * 2.9, c: lin(0x2a211b), a: 0.8, cell: CELL.SCORCH, flat: true, fade: 'late'})
      for (let i = 0; i < 12; i++) {
        const a = i * 0.52 + random(-0.2, 0.2), out = S * random(1.6, 3)
        this.smoke(x + Math.cos(a) * S * 0.6, this.floor + S * 0.3, z + Math.sin(a) * S * 0.6, S * 0.6, {vx: Math.cos(a) * out, vz: this.wind + Math.sin(a) * out, rise: S * 0.25, life: random(0.8, 1.4), a: 0.6, c: DUST})
      }
    }
    if (burn) this.fires.push({x, y: this.floor + 1, z, size: S * 0.3, life: 7, next: 0})
    if (finale) {
      for (let i = 0; i < 3; i++) this.emit({x, y, z, ...v, delay: i * 0.12, life: 0.8, s0: S, s1: S * (6 + i * 3), c: [3, 2, 1.2], a: 0.7, glow: 1, cell: CELL.RING})
      this.spark(x, y, z, 90, 120, {...v, size: 0.8, life: 1.4})
    }
  }
}
