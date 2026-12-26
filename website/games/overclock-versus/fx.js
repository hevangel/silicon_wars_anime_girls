// Everything that glows, burns or flies: beams, sparks, smoke, blades, trails, discs and the dragon.
import * as T from './three.min.js'
import {COMMON, LIGHT} from './gl.js'

const rand = (a, b) => a + (b - a) * Math.random()
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), quat = new T.Quaternion(), matrix = new T.Matrix4(), one = new T.Vector3(1, 1, 1)
const FORWARD = new T.Vector3(0, 0, 1)
const glowing = {transparent: true, premultipliedAlpha: true, depthWrite: false}       // Alpha 0 adds light, alpha 1 covers

const NOISE = /* glsl */`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`

// ------------------------------------------------------------------ particles
export const KIND = {glow: 0, spark: 1, smoke: 2, ring: 3, star: 4, wave: 5, chunk: 6, slash: 7}
const MAX = 2600

/** Particles that live on the graphics card: only their birth is uploaded. */
class Particles {
  constructor(scene) {
    const g = this.geometry = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const make = (name, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * size), size); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a }
    this.a = {pos: make('iPos', 3), vel: make('iVel', 3), color: make('iColor', 4), data: make('iData', 4), more: make('iMore', 4)}
    this.a.data.array.fill(-99)
    g.instanceCount = MAX
    this.next = 0
    this.low = MAX; this.high = -1
    const mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: COMMON, ...glowing, side: T.DoubleSide,
      vertexShader: /* glsl */`attribute vec3 iPos,iVel;attribute vec4 iColor,iData,iMore;uniform float uTime;varying vec2 vUv;varying vec4 vC;varying float vK,vType,vSeed,vD;
void main(){float age=uTime-iData.x,k=age/iData.y;vK=k;vType=iMore.x;vSeed=iMore.w;vC=iColor;vUv=position.xy;vD=1.;
  if(k<0.||k>=1.){gl_Position=vec4(0,0,-9,1);return;}
  float drag=iMore.y;vec3 p=iPos+iVel*(drag>0.?(1.-exp(-drag*age))/drag:age);p.y+=iMore.z*age*age*.5;vec3 vel=iVel*exp(-drag*age)+vec3(0.,iMore.z*age,0.);if(iMore.z<0.&&p.y<.25)p.y=.25;
  float s=mix(iData.z,iData.w,vType==2.||vType==3.||vType==5.?1.-(1.-k)*(1.-k):k);
  if(vType==5.){vec4 v=viewMatrix*vec4(p+vec3(position.x,0.,-position.y)*s,1.);vD=-v.z;gl_Position=projectionMatrix*v;return;}
  vec4 v=viewMatrix*vec4(p,1.);
  if(vType==1.||vType==7.){vec3 d=(viewMatrix*vec4(vel,0.)).xyz;float l=length(d);vec2 u=length(d.xy)>1e-3?normalize(d.xy):vec2(0,1);float len=vType==7.?s*9.:s+min(l*.035,s*26.);v.xyz+=vec3(u*position.y*len+vec2(u.y,-u.x)*position.x*s,0.);}
  else {float a=vSeed*6.283+(vType==6.?age*(vSeed*16.-8.):vType==2.?age*(vSeed-.5)*.8:0.);if(vType==4.)a=vSeed*.5;float c=cos(a),z=sin(a);vec2 q=position.xy*s;if(vType==6.)q.y*=abs(cos(age*9.*vSeed+vSeed*7.))*.8+.2;v.xy+=vec2(q.x*c-q.y*z,q.x*z+q.y*c);}
  vD=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: LIGHT + NOISE + /* glsl */`varying vec2 vUv;varying vec4 vC;varying float vK,vType,vSeed,vD;
void main(){float r=length(vUv),f=1.-vK;vec3 c=vC.rgb;if(vType!=2.&&vType!=6.)c*=.62;
  if(vType<.5){float a=pow(max(1.-r,0.),2.)*f*vC.a;gl_FragColor=vec4(c*a,0.);}
  else if(vType<1.5){float a=max(1.-abs(vUv.x),0.)*smoothstep(1.,.2,abs(vUv.y))*f*vC.a;gl_FragColor=vec4((c+a*a*.8)*a,0.);}
  else if(vType<2.5){float n=noise(vUv*1.7+vSeed*40.)*.65+noise(vUv*4.3+vSeed*17.+vK)*.35;float e=1.-r-.42*n-vK*vK*.45;if(e<0.)discard;
    vec3 L=normalize(uSun+vec3(0.,.3,0.));vec2 l=normalize((viewMatrix*vec4(L,0.)).xy+1e-4);float lit=step(.05,dot(vUv,l)+(n-.5)*1.1);vec3 s=c*mix(uShade*.82,uSunColor,lit);
    float hot=vC.a;s=mix(s,mix(vec3(2.6,1.3,.35),vec3(1.5,.35,.06),smoothstep(.0,.35,vK)),hot*smoothstep(.45,.0,vK)*step(.18,e+hot*.2));
    float a=smoothstep(0.,.03,e)*smoothstep(1.,.6,vK)*.94;gl_FragColor=vec4(haze(s,vD)*a,a);}
  else if(vType<3.5||vType>4.5&&vType<5.5){float w=.10+.12*f;float a=smoothstep(w,0.,abs(r-.86))*f*vC.a+smoothstep(.86,.2,r)*0.;a+=smoothstep(.5,.86,r)*step(r,.86)*.22*f*vC.a;gl_FragColor=vec4(c*a,0.);}
  else if(vType<4.5){vec2 q=abs(vUv);float a=max(0.,1.-r*1.6)+.055/(q.x*q.y*9.+.05)*max(0.,1.-r);a*=f*vC.a;gl_FragColor=vec4((c+a*.5)*min(a,3.),0.);}
  else if(vType<6.5){vec2 q=abs(vUv);if(q.x+q.y*.6>.9)discard;vec3 s=c*mix(uShade,uSunColor,step(0.,vUv.y+vUv.x*.4));s=mix(s,vec3(2.6,.9,.2),vC.a*smoothstep(.55,0.,vK));gl_FragColor=vec4(haze(s,vD),1.)*step(vK,.96);}
  else {float a=smoothstep(1.,0.,abs(vUv.x))*pow(max(1.-abs(vUv.y),0.),.6);a*=f*f*vC.a;gl_FragColor=vec4((c+a)*a,0.);}}`,
    }))
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    scene.add(mesh)
  }

  add(kind, p, vel, color, alpha, life, from, to, drag = 0, gravity = 0) {
    const i = this.next, a = this.a
    this.next = (i + 1) % MAX
    this.low = Math.min(this.low, i); this.high = Math.max(this.high, i)
    a.pos.array.set([p.x, p.y, p.z], i * 3)
    a.vel.array.set(vel, i * 3)
    a.color.array.set([color[0], color[1], color[2], alpha], i * 4)
    a.data.array.set([COMMON.uTime.value, life, from, to], i * 4)
    a.more.array.set([kind, drag, gravity, Math.random()], i * 4)
  }

  upload() {
    if (this.high < 0) return
    for (const key in this.a) { const a = this.a[key]; a.clearUpdateRanges(); a.addUpdateRange(this.low * a.itemSize, (this.high - this.low + 1) * a.itemSize); a.needsUpdate = true }
    this.low = MAX; this.high = -1
  }
}

// ------------------------------------------------------------------ beams
const BEAMS = 360
export const BEAM = {bolt: 0, laser: 1, blade: 2, flame: 3, tracer: 4, arc: 5}

/** Camera-facing capsules between two points, listed afresh every frame. */
class Beams {
  constructor(scene) {
    const g = this.geometry = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const make = (name, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(BEAMS * size), size); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a }
    this.a = {from: make('iFrom', 3), to: make('iTo', 3), color: make('iColor', 4), data: make('iData', 3)}
    this.n = 0
    const mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: COMMON, ...glowing, side: T.DoubleSide,
      vertexShader: /* glsl */`attribute vec3 iFrom,iTo,iData;attribute vec4 iColor;varying vec2 vUv;varying vec4 vC;varying float vL,vType,vSeed;
void main(){vec3 a=(viewMatrix*vec4(iFrom,1.)).xyz,b=(viewMatrix*vec4(iTo,1.)).xyz;float w=iData.x;
  if(a.z>-.6&&b.z>-.6){gl_Position=vec4(0,0,-9,1);return;}
  if(a.z>-.6)a=mix(a,b,(a.z+.6)/(a.z-b.z));if(b.z>-.6)b=mix(b,a,(b.z+.6)/(b.z-a.z));
  vec3 d=b-a;float l=length(d);d=l>1e-4?d/l:vec3(0,1,0);vec3 m=mix(a,b,position.y);vec3 s=cross(d,normalize(m));float q=length(s);s=q>1e-3?s/q:vec3(1,0,0);
  m+=s*position.x*w+d*(position.y*2.-1.)*w;vUv=vec2(position.x*w,position.y*(l+2.*w)-w);vL=l;vC=vec4(iColor.rgb,iColor.a);vType=iData.y;vSeed=iData.z;vUv/=w;vL/=w;gl_Position=projectionMatrix*vec4(m,1.);}`,
      fragmentShader: NOISE + /* glsl */`uniform float uTime;varying vec2 vUv;varying vec4 vC;varying float vL,vType,vSeed;
void main(){float y=vUv.y,x=vUv.x,r=length(vec2(x,y-clamp(y,0.,vL)));vec3 c=vC.rgb;float k=clamp(y/max(vL,1e-3),0.,1.);
  if(vType<.5){float core=smoothstep(.40,.26,r),halo=pow(max(1.-r,0.),2.2);gl_FragColor=vec4((c*halo*1.5+(c*.35+vec3(1.25))*core)*vC.a,core*.6*vC.a);}
  else if(vType<1.5){float n=noise(vec2(y*.55-uTime*30.,x*3.+vSeed));float core=smoothstep(.52,.36,r+n*.12),halo=pow(max(1.-r,0.),1.7);gl_FragColor=vec4((c*halo*(1.3+.7*n)+(c*.55+vec3(.85))*core)*vC.a,core*.85*vC.a);}
  else if(vType<2.5){float t=1.-smoothstep(.72,1.,k)*.75;float core=smoothstep(.34*t,.20*t,r),halo=pow(max(1.-r/t,0.),2.);gl_FragColor=vec4((c*halo*1.25+(c*.3+vec3(1.3))*core)*vC.a,core*.8*vC.a);}
  else if(vType<3.5){float t=mix(1.,.12,pow(k,.8));float n=noise(vec2(x*2.6+vSeed*9.,y*1.4-uTime*26.));float e=abs(x)/t+n*.35*k;float a=smoothstep(1.,.25,e)*smoothstep(0.,.05,k+.05)*(1.-k*k)*step(0.,y+1.);float core=smoothstep(.55,.15,e)*smoothstep(.75,.1,k);gl_FragColor=vec4((c*a+(c*.3+vec3(.9))*core)*vC.a,0.);}
  else if(vType<4.5){float a=smoothstep(1.,0.,abs(x))*smoothstep(0.,.25,k)*smoothstep(1.4,1.,length(vec2(x,max(y-vL,0.))));float t=smoothstep(.45,.15,abs(x))*k;gl_FragColor=vec4((c*a*k*1.2+(c*.4+vec3(1.8))*t*a)*vC.a,0.);}
  else {float f=floor(uTime*24.)+vSeed*31.;float o=(noise(vec2(y*.8,f))-.5)*1.5+(noise(vec2(y*2.6,f+7.))-.5)*.6;o*=smoothstep(0.,1.2,y)*smoothstep(vL,vL-1.2,y);float d=abs(x-o);gl_FragColor=vec4((c*pow(max(1.-d*1.1,0.),3.)+vec3(1.6)*smoothstep(.10,.03,d))*vC.a,0.);}}`,
    }))
    mesh.frustumCulled = false
    mesh.renderOrder = 6
    scene.add(mesh)
  }

  add(from, to, width, color, type = 0, alpha = 1, seed = 0) {
    if (this.n >= BEAMS) return
    const i = this.n++, a = this.a
    a.from.array[i * 3] = from.x; a.from.array[i * 3 + 1] = from.y; a.from.array[i * 3 + 2] = from.z
    a.to.array[i * 3] = to.x; a.to.array[i * 3 + 1] = to.y; a.to.array[i * 3 + 2] = to.z
    a.color.array.set([color[0], color[1], color[2], alpha], i * 4)
    a.data.array.set([width, type, seed], i * 3)
  }

  upload() {
    this.geometry.instanceCount = this.n
    if (this.n) for (const key in this.a) { const a = this.a[key]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true }
    this.n = 0
  }
}

// ------------------------------------------------------------------ blade trails
const LENGTH = 16

/** The bright sheet a blade leaves in the air. */
export class Trail {
  constructor(scene, color) {
    this.scene = scene
    this.points = []
    const g = this.geometry = new T.BufferGeometry()
    this.position = new T.BufferAttribute(new Float32Array(LENGTH * 6), 3).setUsage(T.DynamicDrawUsage)
    this.fade = new T.BufferAttribute(new Float32Array(LENGTH * 4), 2).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position', this.position)
    g.setAttribute('aFade', this.fade)
    const index = []
    for (let i = 0; i < LENGTH - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    g.setIndex(index)
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: {uColor: {value: new T.Color(...color)}}, ...glowing, side: T.DoubleSide,
      vertexShader: 'attribute vec2 aFade;varying vec2 vF;void main(){vF=aFade;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 uColor;varying vec2 vF;void main(){float a=vF.x*vF.x*smoothstep(0.,.35,vF.y);float e=smoothstep(.72,1.,vF.y);gl_FragColor=vec4((uColor*(.55+e*1.2)+vec3(1.4)*e*vF.x)*a,a*.18);}',
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
    scene.add(this.mesh)
  }

  /** `on` while the blade cuts. Old points fade out by themselves. */
  update(base, tip, on, dt) {
    for (const p of this.points) p.age += dt
    this.points = this.points.filter(p => p.age < .16)
    if (on) this.points.unshift({a: base.clone(), b: tip.clone(), age: 0})
    this.points.length = Math.min(this.points.length, LENGTH)
    const n = this.points.length
    this.mesh.visible = n > 1
    if (n < 2) return
    for (let i = 0; i < LENGTH; i++) {
      const p = this.points[Math.min(i, n - 1)], k = 1 - p.age / .16
      this.position.setXYZ(i * 2, p.a.x, p.a.y, p.a.z); this.position.setXYZ(i * 2 + 1, p.b.x, p.b.y, p.b.z)
      this.fade.setXY(i * 2, k, 0); this.fade.setXY(i * 2 + 1, k, 1)
    }
    this.position.needsUpdate = this.fade.needsUpdate = true
  }

  dispose() { this.scene.remove(this.mesh); this.geometry.dispose(); this.mesh.material.dispose() }
}

// ------------------------------------------------------------------ solid things in flight
function prop(color, glow) {
  return new T.ShaderMaterial({
    uniforms: {...COMMON, uColor: {value: new T.Color(...color)}, uGlowColor: {value: new T.Color(...glow)}}, side: T.DoubleSide,
    vertexShader: 'varying vec3 vN,vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: LIGHT + 'uniform vec3 uColor,uGlowColor;varying vec3 vN,vP;varying float vD;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float l=smoothstep(-.02,.1,dot(N,uSun));float f=pow(1.-abs(dot(N,V)),2.);vec3 c=uColor*mix(uShade,uSunColor,l)+uGlowColor*(.18+f*1.2);gl_FragColor=vec4(haze(c,vD),1.);}',
  })
}

/** A thin crescent, bright on the outside, for cuts that leave the blade. */
function crescentMaterial(color) {
  return new T.ShaderMaterial({
    uniforms: {uColor: {value: new T.Color(...color)}, uTime: COMMON.uTime}, ...glowing, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + 'uniform vec3 uColor;uniform float uTime;varying vec3 vP;void main(){float r=length(vP.xy),a=abs(atan(vP.x,vP.y))/1.25,t=1.-a*a;float inner=1.-.42*t;float k=smoothstep(inner,1.,r)*step(inner,r)*step(0.,t);float e=smoothstep(.90,1.,r)*t;float n=noise(vec2(a*9.,r*8.-uTime*20.));gl_FragColor=vec4((uColor*k*(1.+n)+vec3(1.8)*e)*step(a,1.),k*.4);}',
  })
}

function dragonHead() {
  const parts = []
  const add = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    parts.push(g.applyMatrix4(matrix.compose(v1.set(x, y, z), quat.setFromEuler(new T.Euler(rx, ry, rz)), v2.set(sx, sy, sz))))
  }
  add(new T.ConeGeometry(3.4, 9, 6), 0, .9, 4.4, Math.PI / 2, 0, 0, 1, 1, .62)
  add(new T.ConeGeometry(2.7, 7.4, 6), 0, -2.3, 3, Math.PI / 2 + .36, 0, 0, 1, 1, .42)
  add(new T.IcosahedronGeometry(3.5, 0), 0, .4, -.6, 0, .4, 0, 1, .9, 1.1)
  for (const s of [-1, 1]) {
    add(new T.ConeGeometry(.7, 7.6, 5), s * 2.1, 3.6, -3.6, -1.1, 0, s * -.36)
    add(new T.ConeGeometry(.5, 4.6, 5), s * 3, 1.2, -3, -1.3, 0, s * -1.0)
    for (let k = 0; k < 3; k++) add(new T.ConeGeometry(.26, 1.5, 4), s * (1.5 - k * .36), -.6, 3.4 + k * 1.7, Math.PI, 0, 0)
  }
  const g = T.mergeGeometries(parts)
  g.computeVertexNormals()
  return g
}

// ------------------------------------------------------------------ the effect box
export class Fx {
  constructor(scene, look) {
    this.scene = scene
    this.dust = look.dust
    this.particles = new Particles(scene)
    this.beams = new Beams(scene)
    this.models = new Map()
    this.later = []
    this.meshes = {
      disc: () => { const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(2.3, 2.3, .16, 28), prop([.75, .78, .92], [1.4, 1, .4])), new T.Mesh(new T.TorusGeometry(2.4, .13, 6, 32).rotateX(Math.PI / 2), prop([1, .8, .3], [2.4, 1.6, .5]))); return g },
      chip: () => { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(2.5, .5, 2.5), prop([.10, .09, .10], [1.6, .3, .1])), new T.Mesh(new T.BoxGeometry(1.4, .7, 1.4), prop([.9, .3, .2], [2.6, .6, .2]))); return g },
      crescent: () => new T.Mesh(new T.RingGeometry(.5, 1, 48, 6, Math.PI / 2 - 1.3, 2.6), crescentMaterial([2.4, .55, .18])),
      dragon: () => { const g = new T.Group(); g.add(new T.Mesh(dragonHead(), prop([.05, .20, .08], [.35, 2.4, .5]))); g.scale.setScalar(1.25); return g },
      bit: () => { const g = new T.Group(); g.add(new T.Mesh(new T.ConeGeometry(.85, 5.6, 4).rotateX(Math.PI / 2).scale(1.5, .5, 1), prop([.85, .89, .97], [.25, .6, 1.2])), new T.Mesh(new T.ConeGeometry(.6, 2.6, 4).rotateX(-Math.PI / 2).translate(0, 0, -3.6), prop([.12, .3, .8], [.3, .8, 1.8]))); return g },
    }
  }

  at(delay, run) { this.later.push({t: delay, run}) }

  // ---- bursts of particles
  spray(kind, at, n, color, {speed = [10, 40], life = [.2, .5], size = [.3, .1], drag = 2, gravity = 0, alpha = 1, dir = null, cone = .6, spread = 0} = {}) {
    for (let i = 0; i < n; i++) {
      const s = rand(...speed)
      v1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize()
      if (dir) v1.multiplyScalar(cone).add(dir).normalize()
      this.particles.add(kind, spread ? {x: at.x + rand(-spread, spread), y: at.y + rand(-spread, spread), z: at.z + rand(-spread, spread)} : at, [v1.x * s, v1.y * s, v1.z * s], color, alpha, rand(...life), size[0] * rand(.8, 1.2), size[1], drag, gravity)
    }
  }
  one(kind, at, color, alpha, life, from, to) { this.particles.add(kind, at, [0, 0, 0], color, alpha, life, from, to) }

  muzzle(at, dir, color, big = 1) {
    this.one(KIND.star, at, color, 1.1, .11, 5 * big, 7.5 * big)
    this.one(KIND.glow, at, color, .9, .15, 7 * big, 3 * big)
    this.spray(KIND.spark, at, 5 * big | 0, color, {speed: [30, 90], life: [.1, .22], size: [.28 * big, .05], dir, cone: .35, drag: 4})
  }

  hit(at, color, power = 1, dir = null) {
    this.one(KIND.star, at, color, 1.3, .18, 8 * power, 15 * power)
    this.one(KIND.glow, at, color, 1, .22, 12 * power, 4)
    this.one(KIND.ring, at, color, .9, .26, 2, 13 * power)
    this.spray(KIND.spark, at, 15 * power | 0, color, {speed: [30, 95], life: [.2, .5], size: [.42, .08], drag: 3.2, gravity: -40, dir, cone: 1.3})
    this.spray(KIND.smoke, at, 3 * power | 0, [.34, .32, .36], {speed: [4, 14], life: [.4, .8], size: [2, 6 * power], drag: 3, alpha: .8})
    this.spray(KIND.chunk, at, 4 * power | 0, [.3, .31, .36], {speed: [18, 44], life: [.6, 1.1], size: [.55, .4], drag: .5, gravity: -70, alpha: .7})
  }

  slash(at, dir, color, power = 1) {
    this.one(KIND.star, at, color, 1.4, .16, 9 * power, 17 * power)
    this.particles.add(KIND.slash, at, [dir.x * 30, dir.y * 30, dir.z * 30], color, 1.7, .2, 1.5 * power, .2)
    this.spray(KIND.spark, at, 20 * power | 0, color, {speed: [36, 115], life: [.16, .46], size: [.4, .06], drag: 3.4, gravity: -50, dir: v3.set(dir.x, dir.y, dir.z).clone(), cone: .9})
    this.one(KIND.ring, at, color, .7, .2, 2, 10 * power)
  }

  guard(at, color) {
    this.one(KIND.ring, at, color, 1.6, .3, 3, 13)
    this.one(KIND.ring, at, [1.6, 1.8, 2.2], 1.2, .2, 2, 8)
    this.one(KIND.star, at, [1.4, 1.7, 2.2], 1.2, .16, 8, 13)
    this.spray(KIND.spark, at, 14, [1.2, 1.6, 2.4], {speed: [30, 90], life: [.15, .35], size: [.34, .05], drag: 4})
  }

  splash(at, color, size = 1) {
    this.one(KIND.glow, at, color, .8, .2, 7 * size, 3)
    this.spray(KIND.spark, at, 8, color, {speed: [18, 55], life: [.16, .4], size: [.3, .06], drag: 3, gravity: -40})
    if (at.y < 3) { this.one(KIND.wave, {x: at.x, y: .3, z: at.z}, this.dust, .5, .4, 1, 9 * size); this.spray(KIND.smoke, at, 3, this.dust, {speed: [4, 12], life: [.4, .8], size: [1.6, 4.6], drag: 2.4, alpha: 0}) }
    else this.spray(KIND.smoke, at, 2, [.5, .5, .55], {speed: [3, 9], life: [.4, .7], size: [1.4, 4], drag: 2.4, alpha: .5})
  }

  explode(at, color, size = 1) {
    this.one(KIND.star, at, [2.4, 1.7, .9], .8, .18, 14 * size, 30 * size)
    this.one(KIND.glow, at, [2.2, .9, .25], .38, .34, 26 * size, 12)
    this.one(KIND.ring, at, [2, 1.2, .5], 1, .45, 4, 34 * size)
    this.one(KIND.wave, {x: at.x, y: .4, z: at.z}, this.dust, .9, .7, 4, 44 * size)
    this.spray(KIND.smoke, at, 16, [.30, .27, .30], {speed: [16, 52], life: [.9, 1.8], size: [4 * size, 11 * size], drag: 2.8, gravity: 6, alpha: 1})
    this.spray(KIND.smoke, at, 9, [.36, .30, .30], {speed: [4, 16], life: [.6, 1.1], size: [7 * size, 14 * size], drag: 2.6, gravity: 4, alpha: 1})
    this.spray(KIND.spark, at, 40, [2.4, 1.2, .35], {speed: [40, 140], life: [.3, .9], size: [.55, .06], drag: 2, gravity: -46})
    this.spray(KIND.chunk, at, 18, [.28, .29, .34], {speed: [24, 78], life: [1, 2], size: [1.1, .8], drag: .4, gravity: -74, alpha: 1})
    this.spray(KIND.spark, at, 12, color, {speed: [60, 120], life: [.3, .6], size: [.7, .1], drag: 3})
  }

  puff(at, n, {speed = [6, 20], size = [1.4, 4.6], flat = 1, up = 0, color = this.dust} = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.283), s = rand(...speed)
      this.particles.add(KIND.smoke, at, [Math.sin(a) * s * flat, rand(1, 5) + up, Math.cos(a) * s * flat], color, 0, rand(.4, .85), size[0], size[1] * rand(.8, 1.2), 3, 2)
    }
  }

  burst(at, color) {
    this.one(KIND.star, at, color, 1.6, .4, 20, 44)
    for (const [t, r] of [[.5, 34], [.36, 22]]) this.one(KIND.ring, at, color, 1.6, t, 3, r)
    this.one(KIND.wave, {x: at.x, y: at.y - 9, z: at.z}, color, 1.6, .55, 3, 42)
    this.spray(KIND.spark, at, 44, color, {speed: [40, 130], life: [.25, .7], size: [.6, .08], drag: 3})
  }

  collapse(b) {
    for (let k = 0; k < 26; k++) this.at(k * .045, () => this.particles.add(KIND.smoke, {x: b.x + rand(-.6, .6) * b.w, y: rand(0, 5), z: b.z + rand(-.6, .6) * b.d}, [rand(-16, 16), rand(3, 16), rand(-16, 16)], this.dust, 0, rand(1, 2), 4, rand(10, 17), 1.8, 2))
    this.spray(KIND.chunk, {x: b.x, y: b.h * .5, z: b.z}, 30, this.dust, {speed: [14, 50], life: [1, 2], size: [1.3, 1], drag: .3, gravity: -66, alpha: 0, spread: b.w * .4})
  }

  // ---- things the simulation keeps a list of
  /** Meshes that follow list entries by id. */
  follow(id, kind, place) {
    let m = this.models.get(id)
    if (!m) { m = {mesh: this.meshes[kind](), kind}; this.scene.add(m.mesh); this.models.set(id, m) }
    m.seen = true
    place(m.mesh, m)
  }

  draw(world, k, dt) {
    const time = COMMON.uTime.value
    for (const s of world.shots) {
      const p = {x: s.px + (s.x - s.px) * k, y: s.py + (s.y - s.py) * k, z: s.pz + (s.z - s.pz) * k}
      const color = s.owner.unit.beam, big = s.owner.boss ? 1.6 : 1
      const tail = len => ({x: p.x - s.dir.x * len, y: p.y - s.dir.y * len, z: p.z - s.dir.z * len})
      if (s.kind === 'beam') this.beams.add(tail(Math.min(15 * big, s.t * s.speed + 1)), p, s.radius * 1.55, color, BEAM.bolt)
      else if (s.kind === 'shell') this.beams.add(tail(Math.min(13 * big, s.t * s.speed + 1)), p, s.radius * 1.1, color, BEAM.tracer)
      else if (s.kind === 'lance') this.beams.add(tail(Math.min(150, s.t * s.speed + 1)), p, s.radius * 1.5, color, BEAM.laser)
      else if (s.kind === 'disc') {
        this.follow(s.id, 'disc', m => { m.position.set(p.x, p.y, p.z); m.rotation.set(.25, time * 22, Math.sin(time * 5 + s.id) * .3); m.scale.setScalar(big) })
        this.beams.add(tail(9), p, 1.5, color, BEAM.tracer, .7)
      } else if (s.kind === 'chip') {
        this.follow(s.id, 'chip', m => { m.position.set(p.x, p.y, p.z); m.rotation.set(time * 9 + s.id, time * 13, 0); m.scale.setScalar(big) })
        this.beams.add(tail(8), p, 1.2, color, BEAM.tracer, .9)
      } else if (s.kind === 'crescent') {
        this.follow(s.id, 'crescent', m => { m.position.set(p.x, p.y, p.z); quat.setFromUnitVectors(FORWARD, v1.set(s.dir.x, s.dir.y, s.dir.z)); m.quaternion.copy(quat); m.rotateX(Math.PI / 2); m.rotateY(.5); m.scale.setScalar(7.4 * big * Math.min(1, .3 + s.t * 5)) })
        if (Math.random() < .6) this.spray(KIND.spark, p, 1, color, {speed: [4, 18], life: [.2, .4], size: [.4, .05], spread: 3})
      } else if (s.kind === 'dragon') this.dragon(s, p, time)
    }
    for (const l of world.lasers) {
      if (!l.out) continue
      const fade = Math.min(1, l.t / .1, Math.max(0, (l.w.time - l.t) / .16)), color = l.f.unit.beam
      const width = l.w.radius * (l.f.boss ? 1.7 : 1.15) * fade * (1 + .07 * Math.sin(time * 70))
      const end = {x: l.x + l.out.x * l.length, y: l.y + l.out.y * l.length, z: l.z + l.out.z * l.length}
      for (const name of l.fan ? [l.tips[0]] : l.tips) this.beams.add(world.muzzle(l.f, name), end, width, color, BEAM.laser, 1, l.id)
      if (dt && l.length < 318) { this.spray(KIND.spark, end, 3, color, {speed: [20, 80], life: [.15, .4], size: [.5, .08], drag: 2}); if (Math.random() < .5) this.spray(KIND.smoke, end, 1, [.4, .38, .4], {speed: [5, 16], life: [.5, 1], size: [3, 8], alpha: 1}) }
      if (dt) this.one(KIND.glow, l, color, .5, .08, 9 * fade, 9)
    }
    for (const b of world.bits) this.follow('b' + b.id, 'bit', m => {
      m.position.set(b.x, b.y, b.z)
      m.quaternion.slerp(quat.setFromUnitVectors(FORWARD, v1.set(b.aim.x, b.aim.y, b.aim.z)), .4)
      v1.set(0, 0, -4.4).applyQuaternion(m.quaternion).add(m.position)
      v2.set(0, 0, -7.4).applyQuaternion(m.quaternion).add(m.position)
      this.beams.add(v1, v2, .55, b.f.unit.aura, BEAM.flame, 1, b.i)
    })
    for (const v of world.waves) {
      if (v.tall && v.delay > 0) {                                      // Aiming line, then the light column
        const a = 1 - v.delay / .45
        this.beams.add({x: v.x, y: 0, z: v.z}, {x: v.x, y: 170, z: v.z}, .5, v.f.unit.beam, BEAM.tracer, .35 + a * .6)
      } else if (v.tall) {
        const f = 1 - v.t / v.time
        this.beams.add({x: v.x, y: 220, z: v.z}, {x: v.x, y: 0, z: v.z}, v.radius * (.32 + f * .36), v.f.unit.beam, BEAM.laser, f, v.id)
      }
    }
    for (const [id, m] of this.models) {
      if (!m.seen) { for (const p of m.body || []) { this.scene.remove(p); p.geometry.dispose() } this.scene.remove(m.mesh); m.mesh.traverse?.(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } }); this.models.delete(id) }
      m.seen = false
    }
  }

  dragon(s, p, time) {
    this.follow(s.id, 'dragon', (m, own) => {
      m.position.set(p.x, p.y, p.z)
      m.quaternion.slerp(quat.setFromUnitVectors(FORWARD, v1.set(s.dir.x, s.dir.y, s.dir.z)), .3)
      own.path ||= []
      const last = own.path[0]
      if (!last || Math.hypot(last.x - p.x, last.y - p.y, last.z - p.z) > 2) own.path.unshift({...p})
      own.path.length = Math.min(own.path.length, 38)
      const color = s.owner.unit.beam, path = own.path
      own.body ||= Array.from({length: 15}, (_, i) => { const p = new T.Mesh(new T.ConeGeometry(2.9 - i * .13, 7.4, 6).rotateX(Math.PI / 2), m.children[0].material); this.scene.add(p); return p })
      own.body.forEach((plate, i) => {                                        // Overlapping scales along the way it came
        const n = i * 2 + 1, a = path[n], b = path[Math.min(n + 1, path.length - 1)]
        plate.visible = !!a && a !== b
        if (!plate.visible) return
        plate.position.set(a.x, a.y + Math.sin(n * .5 - time * 9) * Math.min(2.4, n * .3), a.z)
        plate.quaternion.setFromUnitVectors(FORWARD, v1.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize())
      })
      for (let i = 0; i + 1 < path.length; i++) {
        const wave = Math.sin(i * .5 - time * 9) * Math.min(2.4, i * .3), k = 1 - i / 40
        const a = path[i], b = path[i + 1]
        this.beams.add({x: a.x, y: a.y + wave, z: a.z}, {x: b.x, y: b.y + Math.sin((i + 1) * .5 - time * 9) * Math.min(2.4, (i + 1) * .3), z: b.z}, 4.4 * k + .5, color, BEAM.tracer, .34 * k + .06)
        if (i % 3 === 1) this.beams.add({x: a.x, y: a.y + wave + 1, z: a.z}, {x: a.x, y: a.y + wave + 4.6 * k + 1.4, z: a.z}, .8 * k, color, BEAM.blade, k)
      }
    })
    if (Math.random() < .7) this.spray(KIND.spark, p, 2, s.owner.unit.beam, {speed: [8, 36], life: [.2, .6], size: [.5, .06], spread: 3})
  }

  update(dt) {
    for (const l of this.later) { l.t -= dt; if (l.t <= 0) { l.run(); l.done = true } }
    this.later = this.later.filter(l => !l.done)
  }

  upload() { this.particles.upload(); this.beams.upload() }

  clear() {
    for (const m of this.models.values()) for (const o of [m.mesh, ...m.body || []]) this.scene.remove(o)
    this.models.clear()
    this.later = []
    this.particles.a.data.array.fill(-99)
    this.particles.low = 0; this.particles.high = MAX - 1
  }
}
