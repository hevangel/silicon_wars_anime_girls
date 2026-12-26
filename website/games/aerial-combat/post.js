// HDR frame, bloom, shock-wave refraction, speed blur and the final grade.
import * as T from '../cyber-circuit/garage/three.min.js'
import {shader} from './gl.js'

const HALF_FLOAT = 1016, LEVELS = 5
const VERTEX = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'

export class Post {
  /** Target is Three's render target class, handed in because the bundle does not export it. */
  constructor(renderer, Target, samples = 4) {
    this.renderer = renderer
    this.ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
    if (!this.ok) return
    this.frame = new Target(4, 4, {type: HALF_FLOAT, samples})
    this.levels = Array.from({length: LEVELS}, () => new Target(4, 4, {type: HALF_FLOAT, depthBuffer: false}))
    const uniform = value => ({value})
    this.u = {
      uMap: uniform(null), uTexel: uniform({x: 0, y: 0}), uFirst: uniform(1), uScene: uniform(null), uBloom: uniform(null),
      uShock: uniform(new Float32Array(16)), uAspect: uniform(1), uRush: uniform(0), uFlash: uniform(0), uTime: uniform(0), uHurt: uniform(0), uPlain: uniform(0)
    }
    const pass = (name, fragment, options) => shader(name, {uniforms: this.u, vertex: VERTEX, fragment, depthTest: false, depthWrite: false, ...options})
    this.down = pass('down', /* glsl */`
uniform sampler2D uMap;uniform vec2 uTexel;uniform float uFirst;varying vec2 vUv;
vec3 tap(vec2 o){vec3 c=min(texture2D(uMap,vUv+o*uTexel).rgb,vec3(24.));
  if(uFirst>.5){float l=max(max(c.r,c.g),c.b);c*=smoothstep(.98,1.7,l);c/=1.+l*.16;}return c;}
void main(){gl_FragColor=vec4((tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.25,1.);}`)
    this.up = pass('up', /* glsl */`
uniform sampler2D uMap;uniform vec2 uTexel;varying vec2 vUv;
void main(){vec3 c=texture2D(uMap,vUv).rgb*4.;
  c+=(texture2D(uMap,vUv+vec2(uTexel.x,0.)).rgb+texture2D(uMap,vUv-vec2(uTexel.x,0.)).rgb+texture2D(uMap,vUv+vec2(0.,uTexel.y)).rgb+texture2D(uMap,vUv-vec2(0.,uTexel.y)).rgb)*2.;
  c+=texture2D(uMap,vUv+uTexel).rgb+texture2D(uMap,vUv-uTexel).rgb+texture2D(uMap,vUv+vec2(uTexel.x,-uTexel.y)).rgb+texture2D(uMap,vUv+vec2(-uTexel.x,uTexel.y)).rgb;
  gl_FragColor=vec4(c/16.*.82,1.);}`, {blending: T.AdditiveBlending, transparent: true})
    this.finish = pass('finish', /* glsl */`
uniform sampler2D uScene,uBloom;uniform vec4 uShock[4];uniform float uAspect,uRush,uFlash,uTime,uHurt,uPlain;varying vec2 vUv;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 encode(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
  if(uPlain>.5){gl_FragColor=vec4(encode(min(texture2D(uScene,vUv).rgb,1.)),1.);return;}
  vec2 uv=vUv,bend=vec2(0.);
  for(int i=0;i<4;i++)if(uShock[i].w>0.){
    vec2 d=(uv-uShock[i].xy)*vec2(uAspect,1.);float l=length(d),x=(l-uShock[i].z)/.045;
    bend-=d/max(l,1e-3)*exp(-x*x)*uShock[i].w/vec2(uAspect,1.);}
  uv+=bend;
  vec2 out2=uv-vec2(.5,.52);float edge=smoothstep(.16,.62,length(out2*vec2(1.,.8)));
  vec3 c=texture2D(uScene,uv).rgb;
  if(uRush>.01){
    float j=grain(gl_FragCoord.xy+uTime);
    for(int i=1;i<8;i++)c+=texture2D(uScene,uv-out2*edge*uRush*.13*(float(i)-j)/7.).rgb;c/=8.;}
  float split=length(bend)*.2;
  if(split>.0004){c.r=texture2D(uScene,uv+vec2(split,0.)).r;c.b=texture2D(uScene,uv-vec2(split,0.)).b;}
  c+=texture2D(uBloom,uv).rgb*.55;
  c+=vec3(1.,.93,.8)*uFlash;
  float l=max(max(c.r,c.g),c.b);
  c+=max(l-1.,0.)*.16;                                      // Hot colours burn toward white
  c=mix(c,.78+.22*(1.-exp(-(c-.78)/.22)),step(.78,c));      // Soft shoulder, everything below stays as painted
  float grey=dot(c,vec3(.2126,.7152,.0722));
  c=max(mix(vec3(grey),c,1.10),0.);
  c*=1.-.30*smoothstep(.45,1.02,length((vUv-.5)*vec2(1.15,1.25)));
  c=mix(c,vec3(.62,.02,.03),uHurt*smoothstep(.28,.85,length(vUv-.5)));
  gl_FragColor=vec4(encode(c)+(grain(gl_FragCoord.xy+fract(uTime)*91.)-.5)/200.,1.);}`)
    this.scene = new T.Scene()
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.down)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.camera = new T.PerspectiveCamera()
    this.shocks = []
  }

  resize(width, height) {
    if (!this.ok) return
    this.width = width
    this.height = height
    this.frame.setSize(width, height)
    this.levels.forEach((t, i) => t.setSize(Math.max(2, width >> i + 1), Math.max(2, height >> i + 1)))
    this.u.uAspect.value = width / height
  }

  shock(x, y, reach) {
    this.shocks.push({x, y, reach, age: 0})
    if (this.shocks.length > 4) this.shocks.shift()
  }

  blit(material, map, target, clear = true) {
    if (map) {
      this.u.uMap.value = map.texture
      this.u.uTexel.value.x = 1 / map.width
      this.u.uTexel.value.y = 1 / map.height
    }
    this.quad.material = material
    this.renderer.autoClear = clear
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.scene, this.camera)
    this.renderer.autoClear = true
  }

  render(scene, camera, dt, {rush = 0, flash = 0, hurt = 0, plain = false} = {}) {
    if (!this.ok) return this.renderer.render(scene, camera)
    const {u, frame, levels} = this
    this.renderer.setRenderTarget(frame)
    this.renderer.render(scene, camera)
    levels.forEach((level, i) => {
      u.uFirst.value = i ? 0 : 1
      this.blit(this.down, i ? levels[i - 1] : frame, level)
    })
    for (let i = LEVELS - 1; i > 0; i--) this.blit(this.up, levels[i], levels[i - 1], false)
    this.shocks = this.shocks.filter(s => (s.age += dt) < 0.5)
    for (let i = 0; i < 4; i++) {
      const s = this.shocks[i], t = s ? s.age / 0.5 : 1
      u.uShock.value.set(s ? [s.x, s.y, s.reach * (0.15 + t), 0.03 * (1 - t) * Math.min(1, s.reach * 3)] : [0, 0, 0, 0], i * 4)
    }
    u.uScene.value = frame.texture
    u.uBloom.value = levels[0].texture
    u.uRush.value = rush
    u.uFlash.value = flash
    u.uHurt.value = hurt
    u.uPlain.value = plain ? 1 : 0
    u.uTime.value = (u.uTime.value + dt) % 100
    this.blit(this.finish, null, null)
  }
}
