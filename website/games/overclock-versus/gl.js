// Shared shading: cel light, sun shadows, haze and ink outlines.
import * as T from './three.min.js'

export const COMMON = {
  uSun: {value: new T.Vector3(.45, .8, .35).normalize()},
  uSunColor: {value: new T.Color(1, 1, 1)},
  uShade: {value: new T.Color(.55, .6, .78)},
  uHaze: {value: new T.Color(.6, .7, .85)},
  uHazeRange: {value: new T.Vector2(180, 900)},
  uShadowMap: {value: null},
  uShadowMatrix: {value: new T.Matrix4()},
  uShadowOn: {value: 0},
  uShadowBias: {value: new T.Vector2(.35, .0009)},       // Offset along the normal in metres, then in depth
  uTime: {value: 0},
  uPixel: {value: new T.Vector2(1 / 1280, 1 / 720)},
}

export const LIGHT = /* glsl */`
uniform vec3 uSun,uSunColor,uShade,uHaze;uniform vec2 uHazeRange;
uniform highp sampler2D uShadowMap;uniform mat4 uShadowMatrix;uniform float uShadowOn;uniform vec2 uShadowBias;
float sunlit(vec3 p,vec3 n){
  if(uShadowOn<.5)return 1.;
  vec4 s=uShadowMatrix*vec4(p+n*uShadowBias.x,1.);vec3 c=s.xyz/s.w*.5+.5;
  if(c.x<.01||c.y<.01||c.x>.99||c.y>.99||c.z>1.)return 1.;
  float t=0.;vec2 px=1./vec2(textureSize(uShadowMap,0));
  for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;t+=step(c.z-uShadowBias.y,textureLod(uShadowMap,c.xy+o*px*.8,0.).r);}
  vec2 e=min(c.xy,1.-c.xy);return mix(1.,t*.25,smoothstep(.01,.08,min(e.x,e.y)));}
vec3 haze(vec3 c,float d){float k=smoothstep(uHazeRange.x,uHazeRange.y,d);return mix(c,uHaze,k*k*.96);}
`

const PLAIN = {uniforms: {}, vertex: 'vec3 place(vec3 p){return p;}', hide: '', fragment: '', coat: '', finish: '', ink: ''}

const mechVertex = kit => /* glsl */`
varying vec3 vN,vP;varying vec2 vUv;varying float vD;${kit.vertex}
void main(){vUv=uv;vec4 w=modelMatrix*vec4(place(position),1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);
  vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;${kit.hide}}`

const mechFragment = kit => LIGHT + /* glsl */`
uniform sampler2D uMap;uniform vec3 uAura;uniform float uGlow,uFlash,uBurst,uAlt,uGhost,uWorn,uTime,uPower;
varying vec3 vN,vP;varying vec2 vUv;varying float vD;${kit.fragment}
void main(){
  if(uGhost>0.){vec2 g=floor(mod(gl_FragCoord.xy,4.));float b=fract(dot(g,vec2(.25,.0625))+.03125+mod(g.x+g.y,2.)*.5);if(b<uGhost)discard;}
  vec4 paint=texture2D(uMap,vUv);vec3 base=paint.rgb;
  float lamp=smoothstep(.1,.9,(1.-paint.a)*2.)*uPower;               // The paint sheet marks lamps in its alpha
  ${kit.coat}
  if(uAlt>.5){float l=dot(base,vec3(.3,.59,.11));vec3 dark=mix(vec3(.10,.07,.16),vec3(.78,.70,.95),l);base=mix(dark,base.brg*vec3(.9,.7,1.),.42);}
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
  float l=dot(N,uSun),s=sunlit(vP,N);
  float lit=smoothstep(-.02,.10,l)*s;
  vec3 c=base*mix(uShade,uSunColor*mix(.84,1.,smoothstep(.40,.48,l)),lit);      // Sun, half tone and shade
  c*=mix(.82,1.,smoothstep(-.6,.5,N.y));                         // Undersides stay darker
  vec3 H=normalize(uSun+V);c+=uSunColor*smoothstep(.945,.99,dot(N,H))*lit*.14*(.3+base);
  float rim=pow(1.-max(dot(N,V),0.),3.);
  c+=mix(uShade*.5,uSunColor,lit)*rim*.32*(.25+base);
  c*=1.-uWorn*.45*smoothstep(.45,.8,fract(sin(dot(floor(vUv*190.),vec2(12.99,78.23)))*43758.5));
  c=mix(c,(base*1.05+pow(base,vec3(.6))*.12)*(1.+uGlow*.25),lamp);
  c+=uAura*uBurst*(rim*1.1+.035+.035*sin(uTime*18.+vP.y*1.4));
  c=mix(c,base*1.2+uSunColor*.55+uAura*.12,uFlash);
  ${kit.finish}
  gl_FragColor=vec4(haze(c,vD),1.);}`

const inkVertex = kit => /* glsl */`
attribute vec3 _smooth;uniform vec2 uPixel;uniform float uInk;varying vec2 vUv;varying float vD;${kit.vertex}
void main(){vUv=uv;vec4 v=modelViewMatrix*vec4(place(position),1.);vD=-v.z;
  vec4 p=projectionMatrix*v;vec3 n=normalize(normalMatrix*_smooth);
  vec2 d=normalize((projectionMatrix*vec4(n,0.)).xy+1e-5);
  float w=min(uInk,220./max(vD,1.));p.xy+=d*uPixel*w*2.*p.w;p.z+=.0004*p.w;gl_Position=p;${kit.hide}}`

const inkFragment = kit => LIGHT + /* glsl */`
uniform sampler2D uMap;uniform vec3 uAura;uniform float uBurst,uGhost,uFlash;varying vec2 vUv;varying float vD;${kit.fragment}
void main(){${kit.ink}if(uGhost>.02)discard;vec3 c=texture2D(uMap,vUv).rgb*.10;c=mix(c,uAura*1.2,uBurst*.7);gl_FragColor=vec4(haze(c,vD),1.);}`

/**
 * Armour and outline materials of one mech. Uniforms are its own, light and shadow are shared.
 * `kit` adds shader code: the hangar uses it to take a mech apart (see hangar/kit.js).
 */
export function armour(map, aura, kit = PLAIN) {
  const own = {
    uMap: {value: map}, uAura: {value: new T.Color(...aura)}, uGlow: {value: .9}, uFlash: {value: 0},
    uBurst: {value: 0}, uAlt: {value: 0}, uGhost: {value: 0}, uWorn: {value: 0}, uInk: {value: 1.5}, uPower: {value: 1},
  }
  const uniforms = {...COMMON, ...own, ...kit.uniforms}
  return {
    own,
    body: new T.ShaderMaterial({uniforms, vertexShader: mechVertex(kit), fragmentShader: mechFragment(kit)}),
    ink: new T.ShaderMaterial({uniforms, vertexShader: inkVertex(kit), fragmentShader: inkFragment(kit), side: T.BackSide}),
  }
}

/** One sun shadow map that follows the action. */
export class Shadow {
  constructor(size = 2048, reach = 95) {
    this.reach = reach
    this.target = new T.WebGLRenderTarget(size, size, {depthTexture: new T.DepthTexture(size, size), minFilter: T.NearestFilter, magFilter: T.NearestFilter})
    this.camera = new T.OrthographicCamera(-reach, reach, reach, -reach, 1, 700)
    this.camera.layers.set(1)
    this.material = new T.MeshBasicMaterial({colorWrite: false, side: T.DoubleSide})
    this.up = new T.Vector3(0, 1, 0)
  }

  render(renderer, scene, focus) {
    const cam = this.camera, texel = 2 * this.reach / this.target.width
    cam.position.copy(focus).addScaledVector(COMMON.uSun.value, 320)
    cam.lookAt(focus)
    cam.updateMatrixWorld()
    // Snap to whole texels so edges do not crawl while the camera moves
    const p = new T.Vector3().copy(cam.position).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).setPosition(0, 0, 0).invert())
    const dx = p.x - Math.round(p.x / texel) * texel, dy = p.y - Math.round(p.y / texel) * texel
    cam.translateX(-dx); cam.translateY(-dy)
    cam.updateMatrixWorld()
    COMMON.uShadowMap.value = null
    scene.overrideMaterial = this.material
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(scene, cam)
    scene.overrideMaterial = null
    renderer.setRenderTarget(null)
    COMMON.uShadowMap.value = this.target.depthTexture
    COMMON.uShadowMatrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    COMMON.uShadowOn.value = 1
  }
}
