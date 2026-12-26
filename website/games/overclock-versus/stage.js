// The four arenas: painted sky, ground, buildings that can fall, a skyline and the barrier around the field.
import * as T from './three.min.js'
import {COMMON, LIGHT} from './gl.js'
import {stageBlocks} from './config.js'

const TAU = Math.PI * 2
const lin = hex => new T.Color(hex)
/** Repeatable random numbers so a stage always looks the same. */
const dice = seed => () => { seed = seed * 16807 % 2147483647; return (seed & 0xfffffff) / 0x10000000 }

export const LOOKS = {
  citadel: {
    sun: [.42, .62, -.5], sunColor: [.94, .92, .9], shade: [.34, .45, .76], haze: '#b4d2ee', range: [170, 880],
    sky: ['#1d5fc4', '#7db8ee', '#e4f3ff'], cloud: [.95, .97, 1], clouds: .56, stars: 0, aurora: .5, ground: 0, wall: [.3, .8, 1.6], night: 0, dust: [.72, .84, 1],
  },
  foundry: {
    sun: [.72, .36, .42], sunColor: [1.38, .9, .56], shade: [.5, .34, .5], haze: '#e39a68', range: [150, 760],
    sky: ['#3a3277', '#d9604a', '#ffd38c'], cloud: [1.15, .52, .38], clouds: .5, stars: .12, aurora: 0, ground: 1, wall: [1.6, .5, .15], night: .35, dust: [.86, .55, .38],
  },
  datacenter: {
    sun: [-.42, .74, .36], sunColor: [.66, .86, .92], shade: [.15, .23, .3], haze: '#0f3436', range: [130, 640],
    sky: ['#02050c', '#072428', '#12504a'], cloud: [.05, .16, .16], clouds: .56, stars: 1, aurora: .35, ground: 2, wall: [.2, 1.7, .5], night: 1, dust: [.35, .5, .48],
  },
  fab: {
    sun: [-.6, .5, .42], sunColor: [1.25, 1.04, .8], shade: [.52, .52, .74], haze: '#f0d9ba', range: [190, 980],
    sky: ['#3f86d6', '#9fcaf0', '#ffe6bd'], cloud: [1.12, .98, .86], clouds: .48, stars: 0, aurora: 0, ground: 3, wall: [1.6, 1.1, .4], night: .12, dust: [.92, .86, .76],
  },
  hangar: {
    sun: [.5, .72, .48], sunColor: [1.12, 1.1, 1.12], shade: [.3, .36, .56], haze: '#101a33', range: [60, 240],
    sky: ['#04070f', '#0b1530', '#16284f'], cloud: [0, 0, 0], clouds: 0, stars: 0, aurora: 0, ground: 4, wall: [.4, .7, 1.6], night: 1, dust: [.5, .55, .7],
  },
}
// ------------------------------------------------------------------ geometry
/** Collects boxes and prisms into one mesh. Texture coordinates are metres so panels keep their size. */
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.f = []; this.i = [] }

  quad(a, b, c, d, color, kind, w, h, u0 = -w / 2, v0 = 0) {
    const s = this.p.length / 3
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]
    const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, l = Math.hypot(nx, ny, nz) || 1
    for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(nx / l, ny / l, nz / l); this.c.push(color.r, color.g, color.b) }
    this.u.push(u0, v0, u0 + w, v0, u0 + w, v0 + h, u0, v0 + h)
    for (let k = 0; k < 4; k++) this.f.push(kind, w, h, v0)
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }

  /** Upright prism from corner points of the floor and of the roof, both counter-clockwise seen from above. */
  hull(low, high, y0, y1, color, kind = 0, roof = color, roofKind = 0) {
    const n = low.length
    for (let k = 0; k < n; k++) {
      const a = low[k], b = low[(k + 1) % n], c = high[(k + 1) % n], d = high[k]
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], color, kind, Math.hypot(b[0] - a[0], b[1] - a[1]), y1 - y0, undefined, y0)
    }
    if (n === 4) {
      const [a, b, c, d] = high
      this.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], roof, roofKind, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]))
      return
    }
    const mx = high.reduce((s, p) => s + p[0], 0) / n, mz = high.reduce((s, p) => s + p[1], 0) / n
    for (let k = 0; k < n; k++) {
      const a = high[k], b = high[(k + 1) % n]
      this.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [mx, y1, mz], [mx, y1, mz], roof, roofKind + 20, 9, 9)
    }
  }

  box(x, y, z, w, h, d, color, kind = 0, {yaw = 0, top = 1, roof, roofKind} = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const ring = k => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const px = a * w / 2 * k, pz = b * d / 2 * k; return [x + px * c + pz * s, z + pz * c - px * s] })
    this.hull(ring(1), ring(top), y, y + h, color, kind, roof || color, roofKind || 0)
    return this
  }

  prism(x, y, z, r, h, sides, color, kind = 0, {top = r, yaw = 0, dx = 0, dz = 0, roof, roofKind} = {}) {
    const ring = (q, ox, oz) => Array.from({length: sides}, (_, k) => { const a = yaw - k / sides * TAU; return [x + ox + Math.sin(a) * q * -1, z + oz + Math.cos(a) * q * -1] }).reverse()
    this.hull(ring(r, 0, 0), ring(top, dx, dz), y, y + h, color, kind, roof || color, roofKind || 0)
    return this
  }

  mesh(material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3))
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2))
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3))
    g.setAttribute('aFace', new T.BufferAttribute(new Float32Array(this.f), 4))
    g.setIndex(this.i)
    return new T.Mesh(g, material)
  }
}

// Face kinds understood by the building shader
const PANEL = 0, WINDOWS = 1, LAMP = 2, ROCK = 3, ICE = 4, SERVER = 5, HAZARD = 6, GLASS = 7, WAFER = 8

/** Each look fills its box (centre 0, 0) up to the roof height, because mechs stand on it. */
const BUILDERS = {
  spire(b, w, d, h) {
    const ice = lin('#6fb4ff'), deep = lin('#2b62c9'), gold = lin('#d9a53f'), stone = lin('#dfe8f5')
    b.box(0, 0, 0, w + 7, 2.2, d + 7, stone).box(0, 2.2, 0, w + 3.5, 1.6, d + 3.5, gold)
    b.prism(0, 3.8, 0, w * .56, h * .5, 6, ice, ICE, {top: w * .66}).prism(0, 3.8 + h * .5, 0, w * .66, h * .5 - 3.8, 6, ice, ICE, {top: w * .3, roof: ice, roofKind: ICE})
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, r = w * .56; b.prism(Math.sin(a) * r, 2, Math.cos(a) * r, 2.6, h * (.3 + k % 2 * .16), 5, k % 2 ? deep : ice, ICE, {top: .4, dx: Math.sin(a) * 2.4, dz: Math.cos(a) * 2.4}) }
  },
  crystal(b, w, d, h) {
    const ice = lin('#7cc2ff'), deep = lin('#3a78e0'), snow = lin('#eef6ff')
    b.prism(0, 0, 0, w * .72, 2.4, 9, snow, PANEL, {top: w * .6})
    b.prism(0, 1, 0, w * .4, h * .62, 6, ice, ICE, {top: w * .5}).prism(0, 1 + h * .62, 0, w * .5, h * .38 - 1, 6, ice, ICE, {top: w * .2, roof: ice, roofKind: ICE})
    for (let k = 0; k < 5; k++) { const a = k * 1.35 + .4, r = w * .34; b.prism(Math.sin(a) * r, .5, Math.cos(a) * r, 2.1, h * (.34 + k % 3 * .13), 5, k % 2 ? ice : deep, ICE, {top: .3, dx: Math.sin(a) * 4, dz: Math.cos(a) * 4}) }
  },
  wall(b, w, d, h) {
    const stone = lin('#bccbe4'), trim = lin('#2f63c8'), gold = lin('#d9a53f'), long = w > d
    b.box(0, 0, 0, w + 2, 3, d + 2, lin('#9fb4d6')).box(0, 3, 0, w, h - 6, d, stone, PANEL).box(0, h - 3, 0, w + 1.6, 1, d + 1.6, gold).box(0, h - 2, 0, w + .8, 2, d + .8, stone)
    const n = Math.round((long ? w : d) / 11)
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const at = ((k + .5) / n - .5) * (long ? w : d), out = (long ? d : w) / 2 + .3
      b.box(long ? at : s * out, 3, long ? s * out : at, long ? 4.6 : .9, h - 7, long ? .9 : 4.6, trim, PANEL)
      b.box(long ? at : s * (out + .5), h * .48, long ? s * (out + .5) : at, long ? 1.8 : .3, 5.4, long ? .3 : 1.8, lin('#8fd0ff'), LAMP)
    }
  },
  tower(b, w, d, h) {
    const stone = lin('#d6e1f2'), trim = lin('#2857bd'), gold = lin('#d9a53f')
    b.box(0, 0, 0, w + 4, 5, d + 4, lin('#9fb4d6')).box(0, 5, 0, w, h - 15, d, stone, WINDOWS, {top: .92}).box(0, h - 10, 0, w + 2.5, 2, d + 2.5, gold).box(0, h - 8, 0, w + 1, 8, d + 1, trim, PANEL)
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.prism(x * w / 2, 0, z * d / 2, 3.4, h + 3, 8, stone, PANEL, {top: 2.9}); b.prism(x * w / 2, h + 3, z * d / 2, 4.1, 11, 8, trim, PANEL, {top: .1}) }
  },
  mesa(b, w, d, h, r) {
    const tones = ['#a4482f', '#c0593a', '#b24f34', '#d17048', '#8e3d2b'].map(lin), n = 11
    const shape = Array.from({length: n}, (_, k) => { const a = k / n * TAU, sx = Math.sin(a), cz = Math.cos(a), sq = 1 / Math.max(Math.abs(sx), Math.abs(cz)) ** .72; return [sx * sq * (.94 + r() * .1), cz * sq * (.94 + r() * .1)] })
    let y = 0
    for (let k = 0; k < 5; k++) {
      const t = k === 4 ? h - y : h * (.16 + r() * .08), wide = 1.13 - k * .035 + (r() - .5) * .05, up = wide - .03
      const ring = q => shape.map(([a, c]) => [a * w / 2 * q, c * d / 2 * q])
      b.hull(ring(wide), ring(up), y, y + t, tones[k], ROCK, lin('#d98458'), ROCK)
      y += t
    }
  },
  smelter(b, w, d, h) {
    const iron = lin('#4b4048'), rust = lin('#8c4a34'), hot = lin('#ff7a1c')
    b.box(0, 0, 0, w, h * .55, d, iron, PANEL).box(0, h * .55, 0, w * .92, 1.4, d * .92, lin('#e0a83a'), HAZARD).box(0, h * .55 + 1.4, 0, w * .8, h * .45 - 1.4, d * .8, rust, PANEL)
    for (const s of [-1, 1]) {
      b.box(s * w * .2, 4, d / 2 + .3, 5.4, 11, .7, hot, LAMP).box(s * w * .2, 4, -d / 2 - .3, 5.4, 11, .7, hot, LAMP).box(s * (w / 2 + .3), 6, 0, .7, 6, d * .6, hot, LAMP)
      b.prism(s * w * .26, h, 0, 4.4, 26, 12, iron, PANEL, {top: 3.4}).prism(s * w * .26, h + 20, 0, 4, 2.4, 12, hot, LAMP)
      b.prism(s * w * .5, 0, d * .5, 2.4, h * .8, 10, rust, PANEL)
    }
  },
  tank(b, w, d, h) {
    const shell = lin('#c9ccd2'), band = lin('#d8643a')
    b.prism(0, 0, 0, w * .56, 2, 16, lin('#6d6a72')).prism(0, 2, 0, w * .5, h - 4, 20, shell, PANEL).prism(0, h * .58, 0, w * .512, 3, 20, band, HAZARD).prism(0, h - 2, 0, w * .5, 2, 20, shell, PANEL, {top: w * .42})
    b.box(w * .5, 0, 0, 1.4, h - 1, 3, lin('#54525c'))
  },
  crates(b, w, d, h) {
    const paint = ['#c84a35', '#3a78b8', '#d8a63c', '#4f8f63'].map(lin), t = h / 3
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) if (k < 2 || s > 0) b.box(k === 2 ? 0 : s * w * .25, k * t, 0, w * (k === 2 ? .98 : .48), t - .15, d * (k === 1 ? .94 : 1), paint[(k * 2 + (s > 0 ? 1 : 0)) % 4], PANEL)
  },
  rack(b, w, d, h) {
    const black = lin('#1b2226'), steel = lin('#39464c'), glow = lin('#46ff7a')
    b.box(0, 0, 0, w + 2, 2, d + 2, steel).box(0, 2, 0, w, h - 4, d, black, SERVER).box(0, h - 2, 0, w + 1, 2, d + 1, steel)
    b.box(0, h - 2.7, 0, w + .5, .5, d + .5, glow, LAMP).box(0, 2, 0, w + .7, .5, d + .7, glow, LAMP)
  },
  core(b, w, d, h) {
    const black = lin('#12181c'), steel = lin('#3c4a50'), glow = lin('#46ff7a')
    b.prism(0, 0, 0, w * .72, 3, 8, steel).prism(0, 3, 0, w * .5, h - 11, 8, black, SERVER, {top: w * .44})
    for (let k = 0; k < 5; k++) b.prism(0, 12 + k * 11.5, 0, w * .54 - k * .16, 1.4, 8, k % 2 ? steel : glow, k % 2 ? PANEL : LAMP)
    b.prism(0, h - 8, 0, w * .56, 8, 8, steel, PANEL, {roof: steel}).prism(0, h, 0, 1.2, 20, 6, steel, PANEL, {top: .3}).prism(0, h + 14, 0, 2.6, 1, 8, glow, LAMP)
  },
  coil(b, w, d, h) {
    const steel = lin('#46545a'), glow = lin('#46ff7a')
    b.box(0, 0, 0, w, 3, d, steel).prism(0, 3, 0, w * .26, h - 6, 10, lin('#1d262b'), PANEL)
    for (let k = 0; k < 4; k++) b.prism(0, 5 + k * 3.4, 0, w * .4, 1.3, 14, k % 2 ? steel : glow, k % 2 ? PANEL : LAMP)
    b.prism(0, h - 3, 0, w * .42, 3, 12, steel)
  },
  fab(b, w, d, h) {
    const white = lin('#e9ecf0'), red = lin('#c23a32'), grey = lin('#8b93a0')
    b.box(0, 0, 0, w + 1.4, 3, d + 1.4, grey).box(0, 3, 0, w, h - 7, d, white, PANEL).box(0, h * .52, 0, w + .5, 3.4, d + .5, lin('#7fa9c9'), GLASS).box(0, h - 4, 0, w + 1, 1.6, d + 1, red).box(0, h - 2.4, 0, w + .4, 2.4, d + .4, white)
  },
  office(b, w, d, h) {
    const white = lin('#eef0f2'), glass = lin('#7fb2d6')
    b.box(0, 0, 0, w + 3, 4, d + 3, lin('#a7adb8')).box(0, 4, 0, w, h - 7, d, glass, GLASS)
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * w / 2, 0, z * d / 2, 3, h - 1, 3, white)
    b.box(0, h - 3, 0, w + 3, 3, d + 3, white).box(0, h * .5, 0, w + 1.2, 1.4, d + 1.2, lin('#c23a32'))
  },
  wafer(b, w, d, h) {
    const stone = lin('#d5d8de'), dark = lin('#5e6470'), n = 28, r = h * .42, y = h - r - 1
    b.box(0, 0, 0, w, 5, d, stone).box(0, 5, 0, w * .5, 3, d * .8, dark)
    const at = (a, q, z) => [Math.sin(a) * q, y + Math.cos(a) * q, z]
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, c = (k + 1) / n * TAU, t = 1.4
      b.quad(at(c, r, -t), at(a, r, -t), at(a, r, t), at(c, r, t), lin('#c9a24a'), PANEL, r * TAU / n, 2 * t)
      for (const s of [1, -1]) {
        const p = s > 0 ? [at(0, 0, t), at(c, r, t), at(a, r, t)] : [at(0, 0, -t), at(a, r, -t), at(c, r, -t)], i = b.p.length / 3
        for (const v of p) { b.p.push(...v); b.n.push(0, 0, s); b.c.push(.75, .78, .9); b.u.push(v[0], v[1] - y); b.f.push(WAFER, 99, 99, 0) }
        b.i.push(i, i + 1, i + 2)
      }
    }
  },
  bridge(b, w, d, h) {
    const white = lin('#e9ecf0'), glass = lin('#7fb2d6')
    for (const s of [-1, 0, 1]) b.box(s * w * .4, 0, 0, 6, h * .6, d * .8, lin('#a7adb8'))
    b.box(0, 0, 0, w * .98, h * .58, d * .5, lin('#c4c9d2'), PANEL).box(0, h * .58, 0, w, h * .34, d, glass, GLASS).box(0, h * .92, 0, w + 1, h * .08, d + 1, white)
  },
}

/** Scenery outside the barrier. Nobody can touch it. */
const SKYLINE = {
  citadel(b, r) {
    const stone = lin('#b9cbe6'), blue = lin('#3f6fc6'), snow = lin('#e8f2fd'), rock = lin('#7f99c4')
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU + r() * .1, q = 420 + r() * 190; b.prism(Math.sin(a) * q, -10, Math.cos(a) * q, 70 + r() * 70, 90 + r() * 170, 5, k % 3 ? rock : snow, ROCK, {top: 3, dx: r() * 30 - 15, dz: r() * 30 - 15, yaw: r() * 6}) }
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, q = 236, x = Math.sin(a) * q, z = Math.cos(a) * q; b.box(x, -2, z, 58, 24, 10, stone, PANEL, {yaw: a}); b.prism(x, 0, z, 8, 42 + (k % 3) * 9, 8, stone, WINDOWS); b.prism(x, 42 + (k % 3) * 9, z, 10, 22, 8, blue, PANEL, {top: .2}) }
    for (const [x, z, s] of [[0, 330, 1.5], [-62, 318, 1], [62, 318, 1], [-116, 300, .7], [116, 300, .7]]) { b.box(x, 0, z, 44 * s, 90 * s, 44 * s, stone, WINDOWS, {top: .86}); b.prism(x, 90 * s, z, 30 * s, 74 * s, 8, blue, PANEL, {top: .4}); b.prism(x, 163 * s, z, 1.2, 26 * s, 5, lin('#e8c060'), LAMP, {top: .1}) }
  },
  foundry(b, r) {
    const tones = ['#a4482f', '#b9573a', '#8f3f30', '#7a3a3a'].map(lin)
    for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, q = 250 + (k % 3) * 95 + r() * 50, h = 46 + r() * 110 + (k % 3) * 34, w = 34 + r() * 44; b.prism(Math.sin(a) * q, -6, Math.cos(a) * q, w * 1.2, h * .55, 9, tones[k % 4], ROCK, {top: w, yaw: r() * 3}); b.prism(Math.sin(a) * q, h * .55 - 6, Math.cos(a) * q, w * .92, h * .45, 9, tones[(k + 1) % 4], ROCK, {top: w * .8, yaw: r() * 3}) }
    for (let k = 0; k < 9; k++) { const a = 2.2 + k * .16, q = 226 + (k % 2) * 16, x = Math.sin(a) * q, z = Math.cos(a) * q; b.prism(x, 0, z, 6, 70 + r() * 40, 12, lin('#4d434b'), PANEL, {top: 4.4}); b.prism(x, 64, z, 5.6, 3, 12, lin('#ff7a1c'), LAMP); b.box(x, 0, z, 24, 26, 18, lin('#5d4a4c'), PANEL, {yaw: a}); b.box(x * .985, 6, z * .985, 14, 8, 17, lin('#ff7a1c'), LAMP, {yaw: a}) }
  },
  datacenter(b, r) {
    const dark = lin('#10181c'), steel = lin('#25313a'), glow = lin('#46ff7a')
    for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 38; k++) {
      const a = (k + ring * .5) / 38 * TAU, q = 224 + ring * 62 + r() * 26, h = 36 + r() * 60 + ring * 46, w = 18 + r() * 16, x = Math.sin(a) * q, z = Math.cos(a) * q
      b.box(x, 0, z, w, h, w * (.7 + r() * .5), r() < .5 ? dark : steel, r() < .55 ? SERVER : WINDOWS, {yaw: a})
      if (r() < .4) b.box(x, h, z, w * .6, 1.4, w * .5, glow, LAMP, {yaw: a})
      if (r() < .25) b.prism(x, h, z, .9, 26, 5, steel, PANEL, {top: .2})
    }
  },
  fab(b, r) {
    const white = lin('#e4e7ec'), grey = lin('#aab2be'), glass = lin('#86b4d4'), hill = lin('#6f9a78')
    for (let k = 0; k < 34; k++) { const a = k / 34 * TAU + r() * .1, q = 470 + r() * 120; b.prism(Math.sin(a) * q, -20, Math.cos(a) * q, 110 + r() * 60, 70 + r() * 90, 9, hill, ROCK, {top: 18, yaw: r() * 6}) }
    for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, q = 226 + (k % 3) * 44, x = Math.sin(a) * q, z = Math.cos(a) * q, h = 24 + r() * 26 + (k % 4 === 0 ? 46 : 0); b.box(x, 0, z, 34 + r() * 18, h, 22 + r() * 14, k % 4 === 0 ? glass : white, k % 4 === 0 ? GLASS : PANEL, {yaw: a}); b.box(x, h, z, 30, 2.4, 20, k % 3 ? grey : lin('#c23a32'), PANEL, {yaw: a}) }
    for (const [a, h] of [[.5, 96], [2.7, 110], [4.4, 88]]) { const x = Math.sin(a) * 236, z = Math.cos(a) * 236, y = lin('#e8a72c'); b.box(x, 0, z, 4, h, 4, y, HAZARD); b.box(x, h, z, 4, 4, 92, y, HAZARD, {yaw: a + .8}); b.box(x, h + 4, z, 3, 12, 3, y) }
  },
  hangar(b, r) {
    const dark = lin('#1c2740'), steel = lin('#33425f'), glow = lin('#3a6cb4')
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, q = 92, x = Math.sin(a) * q, z = Math.cos(a) * q; b.box(x, 0, z, 27, 58, 5, dark, PANEL, {yaw: a}); b.box(x * .965, 0, z * .965, 3.4, 60, 3.4, steel, PANEL, {yaw: a + .14}); b.box(x * .93, 6, z * .93, .8, 40, .8, glow, LAMP, {yaw: a}); b.box(x * .965, 17, z * .965, 26, 1.2, 5, steel, HAZARD, {yaw: a}) }
  },
}

// ------------------------------------------------------------------ shaders
const SOLID_VERTEX = /* glsl */`attribute vec3 color;attribute vec4 aFace;varying vec3 vN,vP,vC;varying vec2 vUv;varying vec4 vF;varying float vD;
void main(){vUv=uv;vC=color;vF=aFace;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}`

const NOISE = /* glsl */`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}
float rule(float x,float w){float d=abs(fract(x+.5)-.5),e=fwidth(x);return 1.-smoothstep(w,w+max(e*1.2,1e-4),d)*1.;}
`

const SOLID_FRAGMENT = LIGHT + NOISE + /* glsl */`
uniform float uTime,uNight,uGhost,uHeat;uniform vec3 uSky;varying vec3 vN,vP,vC;varying vec2 vUv;varying vec4 vF;varying float vD;
void main(){
  if(uGhost>0.){vec2 g=floor(mod(gl_FragCoord.xy,4.));float b=fract(dot(g,vec2(.25,.0625))+.03125+mod(g.x+g.y,2.)*.5);if(b<uGhost)discard;}
  float kind=vF.x;bool cap=kind>15.;if(cap)kind-=20.;
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP),base=vC,glow=vec3(0.);vec2 m=vUv;float far=smoothstep(520.,120.,vD);
  if(kind<.5){float a=max(rule(m.x/5.,.012),rule(m.y/4.,.014))*far;base*=1.-.30*a;base*=.93+.13*hash(floor(vec2(m.x/5.+.5,m.y/4.+.5)));base*=.97+.06*fbm(m*.7);
    float bolt=smoothstep(.22,.14,length((fract(m/vec2(5.,4.)+.5)-.5)*vec2(5.,4.)-vec2(2.1,1.6)));base*=1.-.3*bolt*far;}
  else if(kind<1.5){vec2 c=m/vec2(3.4,4.2),f=fract(c);float w=step(.24,f.x)*step(f.x,.76)*step(.2,f.y)*step(f.y,.78)*step(3.,m.y);
    float on=step(.62,hash(floor(c)+floor(vP.xz*.02)));vec3 g=mix(uSky*.45,uSky*.9,f.y);base=mix(base,g,w*.9);glow=vec3(1.5,1.15,.6)*w*on*uNight;}
  else if(kind<2.5){glow=vC*(2.1+.35*sin(uTime*2.2+vP.x*.1+vP.z*.13));base=vC;}
  else if(kind<3.5){float s=fbm(vec2(vP.y*.16+fbm(vP.xz*.03)*2.4,1.));float t=fbm(vec2(dot(vP.xz,vec2(.09,.07)),vP.y*.12));base*=.72+.34*step(.48,s)+.22*step(.55,t);if(N.y>.6)base*=1.08;}
  else if(kind<4.5){float f=pow(1.-max(dot(N,V),0.),2.),s=fbm(vec2(dot(vP.xz,vec2(.24,-.2))+vP.y*.13,vP.y*.06));base=mix(base*.72,vec3(.86,.96,1.),step(.55,s)*.55);glow=mix(vC*.18,vec3(.55,.9,1.4),f)*.75+vC*.16*smoothstep(26.,0.,vP.y);}
  else if(kind<5.5){vec2 c=vec2(m.x/3.2,m.y/1.5),i=floor(c),f=fract(c);float bay=step(.05,f.x)*step(f.x,.95)*step(.12,f.y)*step(f.y,.88);base*=mix(.45,1.15,bay);
    vec2 l=vec2(f.x*9.,f.y);float slot=floor(l.x);float lamp=step(.28,fract(l.x))*step(fract(l.x),.74)*step(.34,l.y)*step(l.y,.62)*step(1.,slot)*step(slot,5.);
    float h=hash(i*7.3+slot+floor(vP.xz*.03)),blink=step(.35,h)*(.35+.65*step(.4,fract(h*9.+uTime*(.3+h*1.6))));glow=mix(vec3(.18,1.5,.42),vec3(.25,.9,1.5),step(.93,h))*lamp*blink*bay*mix(.25,1.,far);}
  else if(kind<6.5){float s=step(.5,fract((m.x+m.y)/4.));base=mix(base,vec3(.045,.04,.05),s);}
  else if(kind<7.5){vec2 c=m/vec2(3.6,3.9);float fr=max(rule(c.x,.035),rule(c.y,.04));vec3 R=reflect(-V,N);float sky=smoothstep(-.2,.7,R.y+.12*sin(floor(c.x)*2.+floor(c.y)));
    base=mix(base*.32,uSky*1.05,sky*.8);base=mix(base,vec3(.80,.83,.87),fr*.85);float on=step(.72,hash(floor(c)));glow=vec3(1.2,.95,.6)*on*(1.-fr)*uNight*.7;}
  else {float r=length(m);vec2 c=m/2.3;float g=max(rule(c.x,.03),rule(c.y,.03));vec3 V2=V;float h=fract(dot(m,vec2(.021,.034))+dot(V2,vec3(.9,.7,.5))*1.4+hash(floor(c+.5))*.09);
    base=mix(vec3(.38,.42,.55),.5+.5*cos(6.283*(h+vec3(0.,.33,.67))),.55);base*=1.-.55*g;base=mix(base,vec3(.62,.64,.70),smoothstep(17.,17.4,r));glow=base*.22;}
  // Ink along the edges of every face
  if(!cap&&vF.y<90.){vec2 e=min(vec2(m.x+vF.y*.5,m.y-vF.w),vec2(vF.y*.5-m.x,vF.w+vF.z-m.y));float d=min(e.x,e.y),w=max(.17,vD*.0011);base*=mix(.22,1.,smoothstep(w,w+max(fwidth(d),.001)*1.4,d))*1.;}
  float l=dot(N,uSun),s=sunlit(vP,N),lit=smoothstep(-.02,.08,l)*s;
  vec3 c=base*mix(uShade,uSunColor,lit);c*=mix(.80,1.,smoothstep(0.,16.,vP.y));
  c+=glow;if(uHeat>0.){float n=fbm(m*.34+vP.y*.05+3.),q=n+uHeat*.46;c*=mix(1.,.30,smoothstep(.62,.70,q));c+=vec3(2.2,.62,.12)*smoothstep(.035,.0,abs(q-.72))*uHeat*1.6;}
  gl_FragColor=vec4(haze(c,vD),1.);}`

const GROUND_FRAGMENT = LIGHT + NOISE + /* glsl */`
uniform float uTime,uStyle,uField;uniform vec3 uWall,uSky;uniform vec4 uScar[8];varying vec3 vP;varying float vD;
void main(){
  vec2 p=vP.xz;float r=length(p),a=atan(p.x,p.y),far=smoothstep(420.,60.,vD);vec3 c,glow=vec3(0.),N=vec3(0,1,0),V=normalize(cameraPosition-vP);
  if(uStyle<.5){                                                     // Frozen flagstones with the royal ring
    vec2 q=p/9.;q.x+=mod(floor(q.y+.5),2.)*.5;float j=max(rule(q.x,.014),rule(q.y,.014));float t=hash(floor(q+.5));
    c=mix(vec3(.30,.42,.64),vec3(.38,.50,.72),t);c=mix(c,vec3(.62,.74,.90),smoothstep(.46,.62,fbm(p*.035))*.8);c*=1.-.32*j*far;
    float ring=step(abs(r-44.),1.4)+step(abs(r-50.),.5)+step(abs(r-128.),1.6);float star=step(r,42.)*step(.86,cos(a*4.)*.5+.5+(20.-r)*.012);c=mix(c,vec3(.16,.32,.72),clamp(ring+star,0.,1.)*.8);
    float f=pow(1.-max(V.y,0.),4.);c=mix(c,uSky*.95,f*.55*smoothstep(.62,.46,fbm(p*.035)));}
  else if(uStyle<1.5){                                               // Red sand, cracked where the metal runs
    float n=fbm(p*.045),k=fbm(p*.22);c=mix(vec3(.46,.185,.11),vec3(.66,.31,.18),step(.5,n)*.6+k*.4);c*=.86+.2*step(.56,fbm(p*.09+vec2(8.,3.)));
    float w=abs(p.y+sin(p.x*.031)*24.+26.*sign(p.x*.0)-8.-(noise(p*.05)-.5)*16.);w=min(w,abs(p.x-sin(p.y*.034)*18.+2.*noise(p*.06)-126.));
    float melt=smoothstep(3.4,2.6,w),bank=smoothstep(6.4,3.4,w);c=mix(c,vec3(.09,.05,.055),bank);
    float flow=fbm(vec2(p.x*.16-uTime*.5,p.y*.16+uTime*.16));glow+=melt*mix(vec3(1.5,.22,.02),vec3(3.,1.35,.28),smoothstep(.36,.62,flow));glow+=vec3(.7,.16,.03)*smoothstep(15.,3.,w)*.32;}
  else if(uStyle<2.5){                                               // Dark plates over running data
    vec2 q=p/12.;vec2 i=floor(q+.5);float j=max(rule(q.x,.012),rule(q.y,.012));c=vec3(.052,.070,.078)*(.8+.45*hash(i));c*=1.-.5*j;
    vec2 t=p/6.;float lx=rule(t.x+.5,.012)*step(.62,hash(vec2(floor(t.x+1.),floor(p.y/48.)))),lz=rule(t.y+.5,.012)*step(.62,hash(vec2(floor(p.x/48.)+40.,floor(t.y+1.))));
    float px=pow(fract(p.y*.012-uTime*.35+hash(vec2(floor(t.x+1.),3.))),14.),pz=pow(fract(p.x*.012+uTime*.3+hash(vec2(floor(t.y+1.),9.))),14.);
    glow+=vec3(.12,1.1,.36)*(lx*(.10+2.*px)+lz*(.10+2.*pz))*far;float ring=step(abs(r-38.),.7)+step(abs(r-41.),.25);glow+=vec3(.14,1.2,.4)*ring*.75;
    float f=pow(1.-max(V.y,0.),3.);c+=vec3(.05,.24,.20)*f*(.6+.5*noise(p*.06));}
  else if(uStyle<3.5){                                               // Campus concrete, lawns and lanes
    vec2 q=p/14.;float j=max(rule(q.x,.007),rule(q.y,.007));c=mix(vec3(.62,.60,.57),vec3(.70,.68,.64),hash(floor(q+.5)));c*=.95+.09*fbm(p*.4);c*=1.-.25*j*far;
    float lawn=step(.0,sin(p.x*.0355+1.2)*sin(p.y*.0302+.6)-.62);c=mix(c,mix(vec3(.24,.42,.17),vec3(.33,.52,.21),step(.5,fbm(p*.5))),lawn);
    float lane=step(abs(abs(p.x)-19.),.45)*step(.35,fract(p.y/11.))+step(abs(r-56.),.55)+step(abs(r-150.),.7);c=mix(c,vec3(.92,.68,.18),clamp(lane,0.,1.)*.9*(1.-lawn));
    float pad=step(r,30.)*step(.5,fract((p.x+p.y)/7.))*step(28.4,r);c=mix(c,vec3(.72,.16,.14),pad);}
  else {                                                             // Hangar deck and lift ring
    vec2 q=p/6.;float j=max(rule(q.x,.012),rule(q.y,.012));c=vec3(.085,.105,.16)*(.86+.3*hash(floor(q+.5)));c*=1.-.45*j;float ring=step(abs(r-14.),.32)+step(abs(r-15.2),.12);
    float seg=step(.5,fract(a*8./6.2832+uTime*.03));glow+=vec3(.35,.75,1.7)*(ring*(.35+.5*seg));float haz=step(abs(r-17.4),1.)*step(.5,fract(a*30./6.2832));c=mix(c,vec3(.62,.44,.08),haz*.75);
    float f=pow(1.-max(V.y,0.),3.);c+=vec3(.05,.09,.2)*f;}
  for(int i=0;i<8;i++)if(uScar[i].z>0.){vec2 d=p-uScar[i].xy;float q=length(d)/uScar[i].z+(noise(d*.9)-.5)*.4;c*=mix(.28,1.,smoothstep(.35,1.,q));glow+=vec3(2.,.55,.1)*smoothstep(.62,.2,q)*uScar[i].w*step(.5,noise(d*1.6));}
  float s=sunlit(vP,N),lit=smoothstep(0.,.1,uSun.y)*s;c*=mix(uShade,uSunColor,lit);c+=glow;
  if(uField>.5){float e=abs(r-187.);c+=uWall*(smoothstep(2.2,0.,e)*.8+smoothstep(20.,0.,e)*.10);}
  gl_FragColor=vec4(haze(c,vD),1.);}`

const SKY_FRAGMENT = NOISE + /* glsl */`
uniform vec3 uSun,uSunColor,uHaze,uTop,uMid,uLow,uCloud;uniform float uTime,uClouds,uStars,uAurora;varying vec3 vP;
void main(){vec3 d=normalize(vP);float y=d.y;vec3 c=mix(uLow,uMid,smoothstep(.0,.26,y));c=mix(c,uTop,smoothstep(.18,.85,y));
  c=mix(uHaze,c,smoothstep(-.02,.10,y));float s=max(dot(d,uSun),0.);
  c+=uSunColor*(smoothstep(.9985,.9992,s)*3.2+pow(s,90.)*.45+pow(s,9.)*.16)*step(.0,y);
  if(uStars>0.&&y>.02){vec2 q=vec2(atan(d.x,d.z)*70.,y*110.);float h=hash(floor(q));vec2 f=fract(q)-.5;c+=vec3(.8,.95,1.)*uStars*step(.965,h)*smoothstep(.22,.02,length(f))*(.55+.45*sin(uTime*(1.+h*3.)+h*80.))*smoothstep(.03,.3,y);}
  if(uAurora>0.&&y>.05){float x=atan(d.x,d.z)*3.;float w=fbm(vec2(x+uTime*.02,uTime*.03));float b=smoothstep(.10,.0,abs(y-.34-.24*(w-.5)))+.7*smoothstep(.07,0.,abs(y-.52-.2*(fbm(vec2(x*1.3+9.,uTime*.025))-.5)));
    c+=mix(vec3(.12,.9,.6),vec3(.3,.5,1.2),smoothstep(.3,.6,y))*b*uAurora*(.45+.55*noise(vec2(x*22.,1.)))*.7;}
  if(uClouds>0.&&y>.015){vec2 q=d.xz/(y+.13)*1.05+uTime*vec2(.006,.003);float n=fbm(q)+.22*fbm(q*3.1);float k=smoothstep(uClouds,uClouds+.035,n),t=smoothstep(uClouds+.05,uClouds+.12,fbm(q+uSun.xz*.10)+.22*fbm(q*3.1));
    vec3 w=mix(uCloud*1.12,mix(uCloud,uMid,.5)*.80,t);c=mix(c,w,k*smoothstep(.015,.14,y)*.92);}
  gl_FragColor=vec4(c,1.);}`

const WALL_FRAGMENT = /* glsl */`uniform vec3 uWall,uFocus;uniform float uTime;varying vec3 vP;
float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){float r=187.,a=atan(vP.x,vP.z);vec2 p=vec2(a*r,vP.y)/6.4;float e=smoothstep(.12,.02,hex(p));float d=distance(vP,uFocus);
  float near=smoothstep(62.,10.,d),low=exp(-vP.y*.16)*.24;float w=e*(.55+.45*sin(vP.y*.3-uTime*3.))+.12;
  gl_FragColor=vec4(uWall*(near*w*1.1+low*(.35+e*.5)),0.);}`

// ------------------------------------------------------------------ stage
export class Stage {
  constructor(id, scene) {
    const look = this.look = LOOKS[id], random = dice(id.length * 7919 + 11)
    this.id = id
    this.group = new T.Group()
    this.falling = []
    this.scars = Array.from({length: 8}, () => new T.Vector4(0, 0, 0, 0))
    this.scar = 0
    COMMON.uSun.value.set(...look.sun).normalize()
    COMMON.uSunColor.value.setRGB(...look.sunColor)
    COMMON.uShade.value.setRGB(...look.shade)
    COMMON.uHaze.value.copy(lin(look.haze))
    COMMON.uHazeRange.value.set(...look.range)
    const sky = look.sky.map(lin), uniform = value => ({value})
    this.focus = new T.Vector3()
    this.solid = {...COMMON, uNight: uniform(look.night), uSky: uniform(sky[1]), uHeat: uniform(0), uGhost: uniform(0)}
    const solid = more => new T.ShaderMaterial({uniforms: {...this.solid, ...more}, vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT})

    const dome = new T.Mesh(new T.SphereGeometry(1500, 48, 24), new T.ShaderMaterial({
      uniforms: {...COMMON, uTop: uniform(sky[0]), uMid: uniform(sky[1]), uLow: uniform(sky[2]), uCloud: uniform(new T.Color(...look.cloud)), uClouds: uniform(look.clouds), uStars: uniform(look.stars), uAurora: uniform(look.aurora)},
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}', fragmentShader: SKY_FRAGMENT, side: T.BackSide, depthWrite: false,
    }))
    dome.renderOrder = -10
    dome.frustumCulled = false
    this.group.add(dome)

    const ground = new T.Mesh(new T.CircleGeometry(id === 'hangar' ? 130 : 1100, 72), new T.ShaderMaterial({
      uniforms: {...COMMON, uStyle: uniform(look.ground), uWall: uniform(new T.Color(...look.wall)), uSky: uniform(sky[2]), uField: uniform(id === 'hangar' ? 0 : 1), uScar: uniform(this.scars)},
      vertexShader: 'varying vec3 vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: GROUND_FRAGMENT,
    }))
    ground.rotation.x = -Math.PI / 2
    this.group.add(ground)

    const far = new Build()
    SKYLINE[id](far, random)
    this.group.add(far.mesh(solid()))

    this.blocks = id === 'hangar' ? [] : stageBlocks(id).map(b => {
      const build = new Build()
      BUILDERS[b.look](build, b.w, b.d, b.h, random)
      const own = {uGhost: uniform(0), uHeat: uniform(0)}, mesh = build.mesh(solid(own))
      mesh.position.set(b.x, 0, b.z)
      mesh.layers.enable(1)
      this.group.add(mesh)
      return {...b, mesh, own}
    })

    if (id !== 'hangar') {
      this.wall = new T.Mesh(new T.CylinderGeometry(187, 187, 90, 96, 1, true), new T.ShaderMaterial({
        uniforms: {...COMMON, uWall: uniform(new T.Color(...look.wall)), uFocus: uniform(this.focus)}, vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: WALL_FRAGMENT, transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide,
      }))
      this.wall.position.y = 45
      this.group.add(this.wall)
    }
    scene.add(this.group)
  }

  /** Scorch the ground. */
  burn(x, z, radius) { this.scars[this.scar++ % 8].set(x, z, radius, 1) }

  /** Heat the walls of a damaged building, or start its fall. */
  damage(index, share) { this.blocks[index].own.uHeat.value = 1 - share }
  collapse(index) { this.falling.push({block: this.blocks[index], t: 0}) }

  /** See through whatever stands between the camera and the point it looks at. */
  clear(eye, point, dt) {
    for (const b of this.blocks) {
      if (!b.mesh.visible) continue
      let hidden = 0
      for (let k = 0; k <= 1; k += .125) {
        const x = eye.x + (point.x - eye.x) * k, y = eye.y + (point.y - eye.y) * k, z = eye.z + (point.z - eye.z) * k
        if (y < b.h + 2 && Math.abs(x - b.x) < b.w / 2 + 3.5 && Math.abs(z - b.z) < b.d / 2 + 3.5) { hidden = k < .2 ? 1.02 : .9; break }      // Gone when the camera is in it, a faint screen further on
      }
      const g = b.own.uGhost
      g.value += (hidden - g.value) * Math.min(1, dt * 9)
      if (g.value < .02) g.value = 0
    }
  }

  update(dt) {
    for (const f of this.falling) {
      f.t += dt
      const m = f.block.mesh, k = f.t / 1.5
      m.position.y = -f.block.h * 1.15 * k * k
      m.rotation.z = Math.sin(f.t * 30) * .012 + k * k * .09
      m.rotation.x = k * k * .06
      if (k > 1) { m.visible = false; f.done = true }
    }
    this.falling = this.falling.filter(f => !f.done)
    for (const s of this.scars) s.w = Math.max(0, s.w - dt * .5)
  }

  dispose() {
    this.group.removeFromParent()
    this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } })
  }
}
