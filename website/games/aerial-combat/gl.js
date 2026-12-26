// Small WebGL toolkit on top of the shared Three.js bundle, which exports no ShaderMaterial,
// render target or instanced attribute. All three are reachable from what it does export.
import * as T from '../cyber-circuit/garage/three.min.js'

export const InstancedAttribute = new T.InstancedMesh(new T.BufferGeometry(), undefined, 1).instanceMatrix.constructor

/** A material whose whole program is ours. Uniform objects are shared by reference. */
export function shader(name, {uniforms = {}, vertex, fragment, ...options}) {
  const material = new T.MeshBasicMaterial(options)
  material.fog = false
  material.toneMapped = false
  material.onBeforeCompile = program => {
    Object.assign(program.uniforms, uniforms)
    program.vertexShader = vertex
    program.fragmentShader = fragment
  }
  material.customProgramCacheKey = () => name
  material.own = uniforms
  return material
}

// ------------------------------------------------------------------ noise, identical on CPU and GPU
export const NOISE = /* glsl */`
uint hash2(ivec2 p){uint n=uint(p.x)*1597334677u^uint(p.y)*3812015801u;n=(n^(n>>15))*2654435761u;return n^(n>>13);}
float rnd(ivec2 p){return float(hash2(p)&0xffffffu)/16777215.;}
float vnoise(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(rnd(i),rnd(i+ivec2(1,0)),f.x),mix(rnd(i+ivec2(0,1)),rnd(i+ivec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return v/.9375;}
`
export function rnd(x, y) {
  let n = (Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801)) >>> 0
  n = Math.imul(n ^ (n >>> 15), 2654435761) >>> 0
  return ((n ^ (n >>> 13)) & 0xffffff) / 16777215
}
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  let u = x - i, v = y - j
  u = u * u * u * (u * (u * 6 - 15) + 10)
  v = v * v * v * (v * (v * 6 - 15) + 10)
  const a = rnd(i, j), b = rnd(i + 1, j), c = rnd(i, j + 1), d = rnd(i + 1, j + 1)
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v
}
export function fbm(x, y) {
  let a = 0.5, v = 0
  for (let i = 0; i < 4; i++) {
    v += a * vnoise(x, y)
    const nx = 1.6 * x - 1.2 * y + 17.3
    y = 1.2 * x + 1.6 * y + 17.3
    x = nx
    a *= 0.5
  }
  return v / 0.9375
}

/** Tiling noise that wraps every `period` cells. */
export function tile(x, y, period, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y)
  let u = x - i, v = y - j
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const at = (a, b) => rnd(((a % period) + period) % period + seed * 131, ((b % period) + period) % period + seed * 57)
  const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1)
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v
}
export function tileFbm(x, y, period, octaves = 5, seed = 0) {
  let v = 0, a = 0.5, sum = 0
  for (let k = 0; k < octaves; k++) {
    v += a * tile(x, y, period, seed + k)
    sum += a
    x *= 2; y *= 2; period *= 2; a *= 0.5
  }
  return v / sum
}

export function canvasTexture(width, height, draw, {srgb = true, repeat = false, mips = true} = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d', {willReadFrequently: true}), width, height)
  const map = new T.CanvasTexture(canvas)
  if (srgb) map.colorSpace = T.SRGBColorSpace
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  if (!mips) {
    map.generateMipmaps = false
    map.minFilter = 1006
  }
  map.anisotropy = 8
  return map
}

export function pixels(width, height, shade, options) {
  return canvasTexture(width, height, c => {
    const image = c.createImageData(width, height), out = [0, 0, 0, 0]
    for (let y = 0, k = 0; y < height; y++) {
      for (let x = 0; x < width; x++, k += 4) {
        shade((x + 0.5) / width, (y + 0.5) / height, out)
        for (let i = 0; i < 4; i++) image.data[k + i] = Math.max(0, Math.min(255, out[i] * 255))
      }
    }
    c.putImageData(image, 0, 0)
  }, {srgb: false, ...options})
}

/** Tiling detail map. R fractal noise, G and B its slope, for ground tint and waves. */
export function detailTexture(size = 256) {
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = tileFbm(x / size * 8, y / size * 8, 8, 5, 3)
  let lo = 1, hi = 0
  for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
  const at = (x, y) => (h[((y + size) % size) * size + (x + size) % size] - lo) / (hi - lo)
  return pixels(size, size, (u, v, out) => {
    const x = Math.floor(u * size), y = Math.floor(v * size)
    out[0] = at(x, y)
    out[1] = 0.5 + (at(x + 1, y) - at(x - 1, y)) * 4
    out[2] = 0.5 + (at(x, y + 1) - at(x, y - 1)) * 4
    out[3] = 1
  }, {repeat: true})
}
