// Painted sky dome and cumulus billboards.
import * as T from '../cyber-circuit/garage/three.min.js'
import {InstancedAttribute, canvasTexture, fbm, rnd, shader} from './gl.js'
import {AIR} from './terrain.js'
import {ARENA, TRANSITIONS, bayHeight} from './config.js'

const clamp01 = v => Math.min(1, Math.max(0, v))
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }

export class Sky {
  constructor(scene, air, day, dusk) {
    this.mix = {value: 0}
    this.day = {value: {x: 4, y: 0}}
    this.dusk = {value: {x: 2, y: 0.308}}
    this.uniforms = {...air, uDay: {value: day}, uDusk: {value: dusk}, uMix: this.mix, uDayMap: this.day, uDuskMap: this.dusk}
    this.mesh = new T.Mesh(new T.BoxGeometry(400, 400, 400), shader('sky', {
      uniforms: this.uniforms, side: 1, depthTest: false, depthWrite: false,
      vertex: /* glsl */`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragment: AIR + /* glsl */`
uniform sampler2D uDay,uDusk;uniform float uMix;uniform vec2 uDayMap,uDuskMap;varying vec3 vDir;
// Both paintings are 2048x800 mirrored strips. map.x is how often the strip repeats round the horizon.
vec3 paint(sampler2D map,vec2 at,float horizon,vec2 dir){
  float top=6.2832*.295/at.x,e=dir.y/top;
  vec3 c=textureLod(map,vec2(dir.x/6.2832*at.x+at.y,1.-horizon*(1.-clamp(e,-.02,1.))),0.).rgb;
  return mix(c,uZenith,smoothstep(.62,1.,e));}
void main(){
  vec3 d=normalize(vDir);vec2 dir=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  if(uLayer<4.){
    vec3 plain=uLayer<3.?vec3(.42,.61,.72):mix(rim(d),uZenith,smoothstep(0.,.5,dir.y))+uSunColor*pow(max(dot(d,uSunDir),0.),700.);
    gl_FragColor=linearToOutputTexel(vec4(plain,1.));return;}
  vec3 c=vec3(0.);
  if(uMix<1.)c+=paint(uDay,uDayMap,.752,dir)*(1.-uMix);
  if(uMix>0.)c+=paint(uDusk,uDuskMap,.73,dir)*uMix;
  c=mix(c,rim(d),smoothstep(.075,-.004,dir.y));
  float s=max(dot(d,uSunDir),0.);
  c+=uSunColor*(smoothstep(.9990,.9993,s)*4.6*(.25+uMix*.75)+pow(s,700.)*1.1+pow(s,48.)*.19*(.35+uMix));
  gl_FragColor=linearToOutputTexel(vec4(c,1.));}`
    }))
    this.mesh.renderOrder = -20
    this.mesh.frustumCulled = false
    scene.add(this.mesh)
  }
}

// ------------------------------------------------------------------ clouds
const W = 384, COLS = 4, ROWS = 2
/** Six towering cumulus seen from the side, two seen from above. R light, G density. */
function cloudAtlas() {
  return canvasTexture(W * COLS, W * ROWS, c => {
    for (let n = 0; n < COLS * ROWS; n++) {
      const above = n >= 6, balls = []
      for (let i = 0; i < 44; i++) {
        const a = rnd(n * 97 + i, 1), b = rnd(n * 97 + i, 2), d = rnd(n * 97 + i, 3)
        if (above) {
          const t = a * 6.28, r = Math.sqrt(b) * 0.55
          balls.push([Math.cos(t) * r, Math.sin(t) * r * 0.8, d * 0.25, 0.15 + (1 - r) * 0.2 * d + 0.05])
        } else {
          // Broad base, one or two towers
          const u = a * 2 - 1, tower = Math.exp(-((u - (rnd(n, 9) - 0.5) * 0.9) ** 2) * 7) * 0.95 + Math.exp(-((u - (rnd(n, 11) - 0.5) * 1.5) ** 2) * 14) * 0.5
          const h = b * (0.14 + tower * (0.56 + 0.34 * rnd(n, 13)))
          balls.push([u * 0.74 * (1 - h * 0.45), -0.52 + h, d * 0.3, 0.1 + 0.15 * d + 0.07 * (1 - Math.abs(u))])
        }
      }
      const image = c.createImageData(W, W), height = new Float32Array(W * W)
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const u0 = (x + 0.5) / W * 2 - 1, v0 = 1 - (y + 0.5) / W * 2
        const u = u0 + (fbm(u0 * 3.2 + n * 7, v0 * 3.2) - 0.5) * 0.2 + (fbm(u0 * 11, v0 * 11 + n * 5) - 0.5) * 0.05
        const v = v0 + (fbm(u0 * 3.2, v0 * 3.2 + n * 9) - 0.5) * 0.2 + (fbm(u0 * 11 + n, v0 * 11) - 0.5) * 0.05
        let h = 0
        for (const [bx, by, bz, r] of balls) {
          const k = r * r - (u - bx) * (u - bx) - (v - by) * (v - by)
          if (k > 0) h = Math.max(h, bz + Math.sqrt(k))
        }
        height[y * W + x] = h
      }
      for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k += 4) {
        const h = height[y * W + x], v = 1 - (y + 0.5) / W * 2
        const dx = (height[y * W + Math.min(W - 1, x + 2)] - height[y * W + Math.max(0, x - 2)]) * W / 8
        const dy = (height[Math.max(0, y - 2) * W + x] - height[Math.min(W - 1, y + 2) * W + x]) * W / 8
        const inv = 1 / Math.hypot(dx, dy, 1), light = (-dx * -0.42 - dy * 0.72 + 0.55) * inv
        if (above) {
          // Seen from overhead a cloud is a torn sheet, thin at the rim
          const u = (x + 0.5) / W * 2 - 1, wx = u + (fbm(u * 2 + n, v * 2) - 0.5) * 0.7, wy = v + (fbm(u * 2, v * 2 + n * 3) - 0.5) * 0.7
          const body = fbm(u * 2.6 + n * 5, v * 2.6), fine = fbm(u * 8 + n, v * 8), d = Math.hypot(wx, wy * 1.25)
          const lift = fbm(u * 2.6 + n * 5 - 0.16, v * 2.6 + 0.2) - body
          image.data[k] = clamp01(0.74 - lift * 1.6 + (fine - 0.5) * 0.45) * 255
          image.data[k + 1] = clamp01((smooth(0.86, 0.12, d) + (body - 0.5) * 1.3 + (fine - 0.5) * 0.55) * 0.9) * smooth(1, 0.7, Math.max(Math.abs(u), Math.abs(v))) * 255
          image.data[k + 3] = 255
          continue
        }
        const base = smooth(-0.62, 0.25, v)
        image.data[k] = clamp01(0.16 + light * 0.62 + base * 0.34) * 255
        image.data[k + 1] = clamp01(h * 7) * smooth(-0.66, -0.36, v + (fbm(x * 0.03, n * 3) - 0.5) * 0.12) * smooth(1, 0.88, Math.abs(v)) * smooth(1, 0.9, Math.abs((x + 0.5) / W * 2 - 1)) * 255
        image.data[k + 3] = 255
      }
      c.putImageData(image, (n % COLS) * W, Math.floor(n / COLS) * W)
    }
  }, {srgb: false})
}

const r = (a, b) => a + Math.random() * (b - a)
// Where each stage wants its clouds: position in scene space and size
const LAYOUT = [
  () => Math.random() < 0.34 ? {x: r(-330, -110), y: r(56, 96), size: r(38, 72), a: 0.95, rare: true} : {x: r(-900, -480), y: r(58, 150), size: r(110, 210), a: 0.95, rare: true},
  () => { const edge = Math.random() < 0.5; return {x: (Math.random() < 0.5 ? -1 : 1) * r(edge ? 34 : 4, 92), y: edge ? r(48, 62) : r(8, 17), size: r(40, 84), a: edge ? 0.26 : 0.46, above: true, rare: true} },
  () => ({x: r(-260, 40), y: r(5, 11) + 46, size: r(24, 44), a: 0.42, above: true, rare: true}),
  () => ({x: (Math.random() < 0.5 ? -1 : 1) * r(90, 620), y: r(170, 330), size: r(130, 260), a: 0.8}),
  () => null
]
const SPAN = 1150

export class Clouds {
  constructor(scene, air, look, count = 74) {
    this.count = count
    const g = new T.PlaneGeometry(1, 1)
    g.isInstancedBufferGeometry = true
    this.pos = new InstancedAttribute(new Float32Array(count * 4), 4)
    this.misc = new InstancedAttribute(new Float32Array(count * 4), 4)
    g.setAttribute('iPos', this.pos)
    g.setAttribute('iMisc', this.misc)
    this.geometry = g
    this.mesh = new T.Mesh(g, shader('clouds', {
      uniforms: {...air, ...look, uClouds: {value: cloudAtlas()}}, transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide,
      vertex: /* glsl */`
attribute vec4 iPos,iMisc;varying vec2 vUv;varying vec3 vWorld;varying float vAlpha;
void main(){
  vec2 q=position.xy;vUv=(vec2(mod(iMisc.x,4.),1.-floor(iMisc.x/4.))+vec2(q.x*iMisc.z,q.y)+.5)/vec2(4.,2.);
  vec3 to=normalize(cameraPosition-iPos.xyz),view=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 up=normalize(mix(vec3(0.,1.,0.),view,smoothstep(.6,.9,abs(to.y)))),right=normalize(cross(up,to));up=cross(to,right);
  // Overhead sheets lie level: tilted toward the camera they would slice into the water
  if(iMisc.x>5.5){right=vec3(1.,0.,0.);up=vec3(0.,0.,-1.);}
  vWorld=iPos.xyz+(right*q.x+up*q.y)*iPos.w;
  float d=length(cameraPosition-vWorld);
  // and they fade out when seen edge on
  vAlpha=iMisc.y*smoothstep(14.,70.,d)*(iMisc.x>5.5?smoothstep(.35,.7,abs(to.y)):1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
      fragment: AIR + /* glsl */`
uniform sampler2D uClouds;uniform vec3 uCloudLit,uCloudShade;varying vec2 vUv;varying vec3 vWorld;varying float vAlpha;
void main(){
  vec2 t=texture2D(uClouds,vUv).rg;float a=smoothstep(.04,.62,t.g)*vAlpha,k=mist(length(vWorld-cameraPosition));
  vec3 v=normalize(vWorld-cameraPosition);
  vec3 c=mix(uCloudShade,uCloudLit,smoothstep(.22,1.02,t.r));
  c+=uSunColor*pow(max(dot(v,uSunDir),0.),9.)*(1.-smoothstep(.1,.9,t.g))*.8;
  a*=1.-smoothstep(.55,1.,k);
  c=mix(c,rim(v),k*.85);
  gl_FragColor=linearToOutputTexel(vec4(c*a,a));}`
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
    scene.add(this.mesh)
    this.items = Array.from({length: count}, (_, i) => ({cell: i % 6, flip: i % 2 ? 1 : -1}))
    this.stage = -1
  }

  place(c, i, stage, scroll, s) {
    const at = LAYOUT[stage]?.()
    c.on = !!at && !(at.rare && i % 5 > 1)
    if (c.on) Object.assign(c, at)
    c.cell = at?.above ? 6 + i % 2 : i % 6
    c.s = s
  }

  /** The bay keeps a fixed cloudscape to fly through. */
  bay(c, i, origin) {
    const a = i * 2.4, d = ARENA.radius * (0.25 + 1.1 * Math.sqrt((i + 0.5) / this.count))
    const x = Math.cos(a) * d, z = ARENA.z + Math.sin(a) * d, high = i % 3
    Object.assign(c, {on: true, x, s: origin - z, y: Math.max(bayHeight(x, z) + 60, [118, 205, 300][high] + rnd(i, 5) * 50), size: 95 + rnd(i, 6) * 130, a: 0.96, cell: i % 6})
  }

  gap(c, eye, to) {
    const dx = to.x - eye.x, dy = to.y - eye.y, dz = to.z - eye.z, l = dx * dx + dy * dy + dz * dz || 1
    const k = clamp01(((c.x - eye.x) * dx + (c.y - eye.y) * dy + (c.z - eye.z) * dz) / l)
    return smooth(0.25, 0.75, Math.hypot(c.x - eye.x - dx * k, c.y - eye.y - dy * k, c.z - eye.z - dz * k) / c.size)
  }

  /** open: a point that must stay in view. Clouds between it and the eye thin out. */
  update(scroll, stage, bay, eye, facing, open = null) {
    if (this.stage < 0 || Math.abs(scroll - this.last) > 400) {
      this.items.forEach((c, i) => stage === 4 ? this.bay(c, i, bay) : this.place(c, i, stage, scroll, scroll - 220 + (i + Math.random()) / this.count * SPAN))
    }
    // A new region brings its own sky. Swap whatever is still beyond the coming border.
    if (this.stage >= 0 && this.stage !== stage && TRANSITIONS[stage - 1]) {
      const beyond = scroll + TRANSITIONS[stage - 1].ahead + 90
      this.items.forEach((c, i) => {
        if (c.s < beyond) return
        if (stage === 4) { this.bay(c, i, bay); c.fixed = bay } else this.place(c, i, stage, scroll, c.s)
      })
    }
    this.stage = stage
    this.last = scroll
    for (const [i, c] of this.items.entries()) {
      const z = scroll - c.s
      if (stage === 4 ? c.fixed !== bay && z > 240 : z > 240) {
        if (stage === 4) { this.bay(c, i, bay); c.fixed = bay } else { this.place(c, i, stage, scroll, c.s + SPAN); c.fixed = null }
      }
      c.z = scroll - c.s
      c.depth = (c.x - eye.x) * facing.x + (c.y - eye.y) * facing.y + (c.z - eye.z) * facing.z
    }
    let n = 0
    for (const c of [...this.items].sort((a, b) => b.depth - a.depth)) {
      if (!c.on || c.depth < 0) continue
      this.pos.array.set([c.x, c.y, c.z, c.size], n)
      this.misc.array.set([c.cell, open ? c.a * this.gap(c, eye, open) : c.a, c.flip, 0], n)
      n += 4
    }
    this.pos.needsUpdate = this.misc.needsUpdate = true
    this.geometry.instanceCount = n / 4
    this.mesh.visible = n > 0
  }
}
