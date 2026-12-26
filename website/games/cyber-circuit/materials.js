// Shared light and air for everything in the scene. Three's own lit material does the lighting and
// the shadows. Each surface only adds its colour, bumps and glow.
import * as T from './garage/three.min.js'
import {NOISE,detailTexture} from '../aerial-combat/gl.js'
import {LAYERS} from './looks.js'

const value=v=>({value:v})
/** Uniforms every surface shares. world.js sets them once a frame. */
export const U={
  uSunDir:value(new T.Vector3(0,1,0)),uSunColor:value(new T.Color()),uFogColor:value(new T.Color()),uHaze:value(new T.Color()),
  uFog:value({x:40,y:240}),uLayer:value(LAYERS.length-1),uLevel:value(0),uDist:value(0),uTime:value(0),
  uSky:value(null),uYaw:value(0),uDetail:value(null),uWet:value(0),
  uMirror:value(null),uMirrorMat:value(new T.Matrix4()),uMirrorOn:value(1),
  uCar:value({x:0,y:0,z:0}),uHead:value(0),uLamp:value(new T.Color()),uFlame:value({x:0,y:0,z:0,w:0}),uFlameColor:value(new T.Color())
}
export function prepare(){U.uDetail.value=detailTexture()}

// The painted sky covers 100 degrees either side of straight ahead and is folded behind.
export const SKY_SPAN=1.75, SKY_TOP=1.25
export const AIR=/* glsl */`
uniform vec3 uSunDir,uSunColor,uFogColor,uHaze;uniform vec2 uFog;uniform float uLayer,uLevel,uDist,uTime,uYaw;
uniform sampler2D uSky,uDetail;
vec3 rim(vec3 v){return mix(uFogColor,uHaze,pow(max(dot(v,uSunDir),0.),4.)*.85);}
float mist(float d){return uLayer<4.?0.:max(1.-exp(-pow(max(d-uFog.x,0.)/uFog.y,1.5)),smoothstep(340.,425.,d));}
vec4 skyAt(vec3 v,float blur){
  float az=abs(atan(v.x,-v.z)+uYaw+${SKY_SPAN});az=az>${(2*SKY_SPAN).toFixed(2)}?${(4*SKY_SPAN).toFixed(2)}-az:az;
  return textureLod(uSky,vec2(az/${(2*SKY_SPAN).toFixed(2)},sqrt(clamp(asin(clamp(v.y,-1.,1.))/${SKY_TOP},0.,.98))),blur);}
vec3 hex(int c){return pow(vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.,vec3(2.2));}
float detail(vec2 p){return texture2D(uDetail,p).r;}
vec2 slope(vec2 p){return texture2D(uDetail,p).gb-.5;}
`
// Pools of light on the ground: headlights, street lamps and the boost flame.
export const POOLS=/* glsl */`
uniform vec3 uCar,uLamp,uFlameColor;uniform vec4 uFlame;uniform float uHead;
vec3 pools(vec3 w,vec2 place){
  float dz=uCar.z-w.z-2.,dx=w.x-uCar.x,wide=.75+dz*.15;
  float beam=dz>0.?(exp(-pow((dx-.55)/wide,2.))+exp(-pow((dx+.55)/wide,2.)))*smoothstep(0.,7.,dz)/(1.+dz*dz*.0016):0.;
  vec3 c=vec3(.86,.94,1.)*beam*uHead;
  float s=mod(place.y+20.,40.)-20.;
  c+=uLamp*exp(-(pow(abs(place.x)-6.4,2.)*.06+s*s*.022));
  vec3 f=w-uFlame.xyz;c+=uFlameColor*uFlame.w/(1.+dot(f,f)*.55);
  return c*step(3.,uLayer);}
`
// What the wet road and the ice show: the scene drawn upside down, blurred by roughness.
export const MIRROR=/* glsl */`
uniform sampler2D uMirror;uniform mat4 uMirrorMat;uniform float uMirrorOn,uWet;
vec3 mirror(vec3 w,vec2 bump,float rough){
  vec3 v=normalize(w-cameraPosition),r=normalize(vec3(v.x+bump.x,abs(v.y)+.015,v.z+bump.y));
  if(uMirrorOn<.5)return skyAt(r,rough*5.).rgb;
  vec4 q=uMirrorMat*vec4(w,1.);vec2 uv=q.xy/q.w+bump*vec2(.35,.5);
  float stretch=rough*.05;vec3 c=vec3(0.);
  for(int i=-1;i<2;i++)c+=textureLod(uMirror,uv+vec2(0.,float(i)*stretch),rough*5.5).rgb;
  return c/3.;}
`

/** Adds our colour, bumps, glow and air to one of Three's materials. plain: its colour in the first two layers. */
export function patch(material,name,{vary='',vertex='',pars='',color='',rough='',normal='',glow='',light='',plain='vec3(.58)',uniforms={}}={}){
  material.onBeforeCompile=p=>{
    Object.assign(p.uniforms,U,uniforms)
    p.vertexShader=p.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWorld;\n'+vary)
      .replace('#include <project_vertex>',vertex+`
#include <project_vertex>
vec4 at=vec4(transformed,1.);
#ifdef USE_INSTANCING
at=instanceMatrix*at;
#endif
vWorld=(modelMatrix*at).xyz;`)
    p.fragmentShader=p.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWorld;\n'+NOISE+AIR+vary.replace(/attribute[^;]+;/g,'')+pars)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+color+`\nif(uLayer<2.)diffuseColor.rgb=${plain};`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(normal?'if(uLayer>1.){'+normal+'}':''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(glow?'if(uLayer>1.){'+glow+'}':'')+'\nif(uLayer<6.)totalEmissiveRadiance=min(totalEmissiveRadiance,vec3(.9));')
      .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>',`{vec3 v=vWorld-cameraPosition;float d=length(v);gl_FragColor.rgb=mix(gl_FragColor.rgb,rim(v/d),mist(d));}`)
  }
  material.customProgramCacheKey=()=>name
  return material
}
export const surface=(name,options,parts)=>patch(new T.MeshStandardMaterial(options),name,parts)
/** Unlit colour that can be brighter than white, for lamps and screens. */
export function lamp(color,power=1,options={}){
  const m=patch(new T.MeshBasicMaterial(options),'lamp'+(options.map?'map':''),{uniforms:{uPower:value(power)},pars:'uniform float uPower;',light:'outgoingLight*=uLayer<6.?min(uPower,1.):uPower;'})
  m.color.set(color)
  return m
}
