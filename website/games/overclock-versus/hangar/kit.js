// Takes a mech apart on the graphics card. Every vertex knows its part, its place in the build and which way the part leaves the body.
import * as T from '../three.min.js'

const value = value => ({value})

export const KIT = {
  uBuild: value(2),                                     // 0 to 1.04: parts fly on in build order
  uSpread: value(0),                                    // Exploded view
  uPaint: value(99),                                    // Everything below this height in metres is painted
  uShell: value(0),                                     // 1 hides the armour, so that only the frame is left
  uCel: value(1), uLamp: value(1),                      // Finish: cel shading and glowing lamps
  uHover: value(-1), uPick: value(-1),                  // Part numbers
}

const VERTEX = /* glsl */`
attribute vec4 _kit;attribute vec2 _part;uniform float uBuild,uSpread;varying float vArm;flat varying float vPart;
vec3 place(vec3 p){float k=1.-clamp((uBuild-_kit.w)/.035,0.,1.);vArm=step(.32,_kit.w);vPart=_part.x;return p+_kit.xyz*8.*(uSpread+k*k*2.4);}`
const HIDE = 'if(uBuild<=_kit.w)gl_Position=vec4(2.,2.,2.,1.);'

export const kit = {
  uniforms: KIT,
  vertex: VERTEX,
  hide: HIDE,
  fragment: /* glsl */`
uniform float uPaint,uShell,uCel,uLamp,uHover,uPick;varying float vArm;flat varying float vPart;
bool peeled(){if(vArm<.5||uShell<=0.)return false;vec2 g=floor(mod(gl_FragCoord.xy,4.));return fract(dot(g,vec2(.25,.0625))+.03125+mod(g.x+g.y,2.)*.5)<uShell;}`,
  coat: /* glsl */`if(peeled())discard;
  float wet=smoothstep(0.,.03,uPaint-vP.y);base=mix(mix(vec3(.16,.18,.23),vec3(.44,.46,.50),vArm),base,wet);lamp*=wet*uLamp;`,
  finish: /* glsl */`if(uCel<1.){vec3 h=normalize(uSun+V);float soft=.22+.86*max(l,0.)*s;vec3 plain=base*(mix(uShade,uSunColor,soft))*mix(.6,1.,smoothstep(-1.,.6,N.y))+uSunColor*pow(max(dot(N,h),0.),26.)*.22*s+vec3(.5,.7,1.)*rim*.22;c=mix(plain,c,uCel);}
  c+=uAura*smoothstep(.35,0.,abs(uPaint-vP.y))*1.4;
  if(uPick>-.5)c*=abs(vPart-uPick)<.5?1.25:.42;
  if(abs(vPart-uHover)<.5||abs(vPart-uPick)<.5)c+=vec3(1.,.66,.16)*(.10+rim*.9);`,
  ink: 'if(peeled())discard;',
}

const shader = (uniforms, main, fragment, more, hide = HIDE) => new T.ShaderMaterial({uniforms: {...KIT, ...uniforms}, vertexShader: `${VERTEX}
varying vec3 vN,vP;void main(){vec4 w=modelMatrix*vec4(${hide ? 'place(position)' : 'position+_kit.xyz*8.*uSpread'},1.);vArm=step(.32,_kit.w);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;${main}${hide}}`, fragmentShader: `uniform float uShell;varying vec3 vN,vP;varying float vArm;flat varying float vPart;${fragment}`, ...more})

/** Casts the shadow of the mech as it is now, exploded or half built. */
export const shade = shader({}, '', 'void main(){if(vArm>.5&&uShell>.5)discard;gl_FragColor=vec4(1.);}', {side: T.DoubleSide, colorWrite: false})

/** Writes part numbers, to find out what the pointer is on. */
export const finder = shader({}, '', 'void main(){if(vArm>.5&&uShell>.5)discard;gl_FragColor=vec4(mod(vPart,256.)/255.,floor(vPart/256.)/255.,1.,1.);}', {transparent: false})

/** Glass armour around the frame. It shows the outer shape before a single plate is there, so it ignores the build order. */
export const glass = shader({uTint: value(new T.Color()), uGlass: value(0)}, '', `uniform vec3 uTint;uniform float uGlass;
void main(){if(vArm<.5||uGlass<.01)discard;float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP)));gl_FragColor=vec4(uTint*(.008+f*f*f*f*.24)*uGlass,1.);}`, {transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide}, '')

/** The triangles the mech is made of. */
export const wires = shader({uTint: value(new T.Color())}, 'gl_Position.z-=.0006*gl_Position.w;', 'uniform vec3 uTint;void main(){if(vArm>.5&&uShell>.5)discard;gl_FragColor=vec4(uTint,.42);}', {wireframe: true, transparent: true, depthWrite: false})
