// HDR frame, bloom, impact ripple, rush blur and the final grade.
import * as T from './three.min.js'

const LEVELS = 5
const VERTEX = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'

export class Post {
  constructor(renderer, samples = 4) {
    this.renderer = renderer
    this.frame = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples})
    this.levels = Array.from({length: LEVELS}, () => new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, depthBuffer: false}))
    const uniform = value => ({value})
    this.u = {
      uMap: uniform(null), uTexel: uniform(new T.Vector2()), uFirst: uniform(1), uScene: uniform(null), uBloom: uniform(null),
      uShock: uniform(Array.from({length: 4}, () => new T.Vector4())), uAspect: uniform(1), uRush: uniform(0), uFlash: uniform(0),
      uHurt: uniform(0), uBurst: uniform(new T.Vector4(0, 0, 0, 0)), uTime: uniform(0), uGrey: uniform(0),
    }
    const pass = (fragmentShader, extra) => new T.ShaderMaterial({uniforms: this.u, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, ...extra})
    this.down = pass(/* glsl */`uniform sampler2D uMap;uniform vec2 uTexel;uniform float uFirst;varying vec2 vUv;
vec3 tap(vec2 o){vec3 c=min(texture2D(uMap,vUv+o*uTexel).rgb,vec3(20.));if(uFirst>.5){float l=max(max(c.r,c.g),c.b);c*=smoothstep(1.02,1.9,l);c/=1.+l*.18;}return c;}
void main(){gl_FragColor=vec4((tap(vec2(-1,-1))+tap(vec2(1,-1))+tap(vec2(-1,1))+tap(vec2(1,1)))*.25,1.);}`)
    this.up = pass(/* glsl */`uniform sampler2D uMap;uniform vec2 uTexel;varying vec2 vUv;
void main(){vec3 c=texture2D(uMap,vUv).rgb*4.;vec2 t=uTexel;
c+=(texture2D(uMap,vUv+vec2(t.x,0.)).rgb+texture2D(uMap,vUv-vec2(t.x,0.)).rgb+texture2D(uMap,vUv+vec2(0.,t.y)).rgb+texture2D(uMap,vUv-vec2(0.,t.y)).rgb)*2.;
c+=texture2D(uMap,vUv+t).rgb+texture2D(uMap,vUv-t).rgb+texture2D(uMap,vUv+vec2(t.x,-t.y)).rgb+texture2D(uMap,vUv+vec2(-t.x,t.y)).rgb;
gl_FragColor=vec4(c/16.*.85,1.);}`, {blending: T.AdditiveBlending, transparent: true})
    this.finish = pass(/* glsl */`uniform sampler2D uScene,uBloom;uniform vec4 uShock[4],uBurst;uniform float uAspect,uRush,uFlash,uTime,uHurt,uGrey;varying vec2 vUv;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 encode(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec2 uv=vUv,bend=vec2(0.);
for(int i=0;i<4;i++)if(uShock[i].w>0.){vec2 d=(uv-uShock[i].xy)*vec2(uAspect,1.);float l=length(d),x=(l-uShock[i].z)/.05;bend-=d/max(l,1e-3)*exp(-x*x)*uShock[i].w/vec2(uAspect,1.);}
uv+=bend;vec2 o=uv-.5;float edge=smoothstep(.18,.62,length(o));
vec3 c=texture2D(uScene,uv).rgb;
if(uRush>.01){float j=grain(gl_FragCoord.xy+uTime);for(int i=1;i<8;i++)c+=texture2D(uScene,uv-o*edge*uRush*.16*(float(i)-j)/7.).rgb;c/=8.;}
float split=length(bend)*.25+uHurt*.004*edge;
if(split>.0004){c.r=texture2D(uScene,uv+vec2(split,0.)).r;c.b=texture2D(uScene,uv-vec2(split,0.)).b;}
c+=texture2D(uBloom,uv).rgb*.6;
if(uBurst.a>.01){float a=atan(o.y,o.x*uAspect),r=length(o*vec2(uAspect,1.));                      // Speed lines while overclocked
  float n=grain(vec2(floor(a*46.),floor(uTime*14.)));float ray=smoothstep(.72,1.,n)*smoothstep(.42,.95,r+n*.12);c+=uBurst.rgb*(ray*.55+edge*.10)*uBurst.a;}
float l=max(max(c.r,c.g),c.b);c+=max(l-1.,0.)*.18;
c=mix(c,.8+.2*(1.-exp(-(c-.8)/.2)),step(.8,c));
float grey=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(grey),c,mix(1.1,.1,uGrey)),0.);
c*=1.-.26*smoothstep(.45,1.05,length((vUv-.5)*vec2(1.1,1.2)));
c=mix(c,vec3(.75,.03,.05),uHurt*.6*smoothstep(.3,.85,length(vUv-.5)));
c=mix(c,vec3(1.),uFlash);
gl_FragColor=vec4(encode(c)+(grain(gl_FragCoord.xy+fract(uTime)*91.)-.5)/220.,1.);}`)
    this.scene = new T.Scene()
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.down)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.camera = new T.PerspectiveCamera()
    this.shocks = []
  }

  resize(width, height) {
    this.width = width
    this.height = height
    this.frame.setSize(width, height)
    this.levels.forEach((t, i) => t.setSize(Math.max(2, width >> i + 1), Math.max(2, height >> i + 1)))
    this.u.uAspect.value = width / height
  }

  /** Ripple centred on a point of the screen, 0 to 1. */
  shock(x, y, power = 1) {
    this.shocks.push({x, y, power, age: 0})
    if (this.shocks.length > 4) this.shocks.shift()
  }

  draw(material, target) {
    this.quad.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.scene, this.camera)
  }

  render(scene, camera, dt, time) {
    const {renderer, u, levels} = this
    renderer.autoClear = true
    renderer.setRenderTarget(this.frame)
    renderer.render(scene, camera)
    let from = this.frame
    levels.forEach((level, i) => {
      u.uMap.value = from.texture
      u.uTexel.value.set(.5 / from.width, .5 / from.height)
      u.uFirst.value = i ? 0 : 1
      this.draw(this.down, level)
      from = level
    })
    renderer.autoClear = false
    for (let i = LEVELS - 1; i > 0; i--) {
      u.uMap.value = levels[i].texture
      u.uTexel.value.set(1 / levels[i].width, 1 / levels[i].height)
      this.draw(this.up, levels[i - 1])
    }
    this.shocks = this.shocks.filter(s => (s.age += dt) < .55)
    for (let i = 0; i < 4; i++) {
      const s = this.shocks[i]
      if (s) u.uShock.value[i].set(s.x, s.y, s.age * 1.1, .035 * s.power * (1 - s.age / .55))
      else u.uShock.value[i].set(0, 0, 0, 0)
    }
    u.uTime.value = time % 100
    u.uScene.value = this.frame.texture
    u.uBloom.value = levels[0].texture
    this.draw(this.finish, null)
    renderer.autoClear = true
  }
}
