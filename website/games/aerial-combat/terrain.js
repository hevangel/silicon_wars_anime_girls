// One continuous world. Every stage flies over the same surface, sampled at (x, s), where s grows
// as the squadron flies on. Borders between regions lie across the route and scroll past, so a
// change of stage is a coastline or a canyon mouth, never a cross-fade.
//
//   open sea | islands | river valley | canyon | bay with volcanoes
//            0         1              2        3        <- borders
import * as T from '../cyber-circuit/garage/three.min.js'
import {NOISE, detailTexture, fbm, rnd, shader, vnoise} from './gl.js'
import {BAY, river} from './config.js'

const LAND = NOISE + /* glsl */`
uniform float uEdge[4],uLayer;
uniform vec4 uIsle[${BAY.length}];
float border(int k,vec2 p,float soft){return smoothstep(-soft,soft,p.y-uEdge[k]+(vnoise(p*.011+float(k)*9.)-.5)*110.);}
float river(float s){return 11.*sin(s*.0085)+6.*sin(s*.0213+1.3);}
float isles(vec2 p,float open){
  ivec2 c=ivec2(floor(p/170.));float best=-1.;
  for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ivec2 q=c+ivec2(i,j);
    if(rnd(q*3+5)<.2)continue;
    vec2 m=(vec2(q)+.25+.5*vec2(rnd(q),rnd(q+77)))*170.;
    best=max(best,1.-length((p-m)*vec2(1.,.8+.5*rnd(q+41)))/(36.+46.*rnd(q+19))-2.*(1.-max(open,step(m.x,-205.))));}
  float t=best+(fbm(p*.028)-.5)*.62;
  return t<0.?t*30.:t*9.+smoothstep(.04,.72,t)*mix(13.,66.,smoothstep(70.,280.,abs(p.x)))*(.30+1.15*fbm(p*.021+40.));}
float valley(vec2 p){
  float d=abs(p.x-river(p.y)),bed=smoothstep(15.,27.,d+(vnoise(p*.07)-.5)*6.);
  float n=fbm(p*.0125),hill=smoothstep(54.,190.,-p.x)*78.*n+smoothstep(74.,300.,p.x)*44.*n;
  return mix(-5.,2.2,bed)+hill+(fbm(p*.045)-.5)*3.*smoothstep(44.,62.,abs(p.x));}
float canyon(vec2 p){
  float c=river(p.y),d=abs(p.x-c),bed=smoothstep(8.,17.,d+(vnoise(p*.07)-.5)*5.);
  float q=abs(p.x-c*.7)+(fbm(p*.0125)-.5)*78.,cut=smoothstep(.30,.56,fbm(p*vec2(.006,.0095)+7.));
  float wall=38.*smoothstep(60.,76.,q)+30.*smoothstep(98.,110.,q+(vnoise(p*.03)-.5)*24.)*cut+42.*smoothstep(150.,166.,q)*cut+26.*smoothstep(230.,250.,q);
  return mix(-3.,2.4,bed)+wall*(.45+.55*cut)+(fbm(p*.05)-.5)*5.*smoothstep(18.,40.,d);}
float bay(vec2 p){
  float h=-24.;
  for(int i=0;i<${BAY.length};i++){vec4 v=uIsle[i];float r=length(p-v.xy);
    if(r<v.z*1.5){float a=atan(p.y-v.y,p.x-v.x),t=1.-r/v.z+(fbm(p*.017+float(i))-.5)*.42;
      float ridge=.86+.14*sin(a*7.+fbm(p*.02)*6.);
      float top=v.w*pow(t,1.6)*ridge*1.12,rimTop=v.w*.80;h=max(h,t<0.?t*40.:t*10.+(top>rimTop?rimTop-(top-rimTop)*.9:top));}}
  return h;}
float land(vec2 p,out vec4 w){
  w=vec4(border(0,p,60.),border(1,p,58.),border(2,p,120.),border(3,p,80.));
  float h=w.y<1.?isles(p,w.x):0.;
  if(w.y>0.&&w.z<1.)h=mix(h,valley(p),w.y);
  if(w.z>0.&&w.w<1.)h=mix(h,canyon(p),w.z);
  if(w.w>0.)h=mix(h,bay(p),w.w);
  return h;}
`

// ------------------------------------------------------------------ the same land on the CPU, for props
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const border = (edge, k, x, s, soft) => smooth(-soft, soft, s - edge[k] + (vnoise(x * 0.011 + k * 9, s * 0.011 + k * 9) - 0.5) * 110)
function isles(x, s, open) {
  const ci = Math.floor(x / 170), cj = Math.floor(s / 170)
  let best = -1
  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      const a = ci + i, b = cj + j
      if (rnd(a * 3 + 5, b * 3 + 5) < 0.2) continue
      const mx = (a + 0.25 + 0.5 * rnd(a, b)) * 170, my = (b + 0.25 + 0.5 * rnd(a + 77, b + 77)) * 170
      best = Math.max(best, 1 - Math.hypot(x - mx, (s - my) * (0.8 + 0.5 * rnd(a + 41, b + 41))) / (36 + 46 * rnd(a + 19, b + 19)) - 2 * (1 - Math.max(open, mx < -205 ? 1 : 0)))
    }
  }
  const t = best + (fbm(x * 0.028, s * 0.028) - 0.5) * 0.62
  return t < 0 ? t * 30 : t * 9 + smooth(0.04, 0.72, t) * (13 + 53 * smooth(70, 280, Math.abs(x))) * (0.3 + 1.15 * fbm(x * 0.021 + 40, s * 0.021 + 40))
}
function valley(x, s) {
  const d = Math.abs(x - river(s)), bed = smooth(15, 27, d + (vnoise(x * 0.07, s * 0.07) - 0.5) * 6), n = fbm(x * 0.0125, s * 0.0125)
  return -5 + 7.2 * bed + smooth(54, 190, -x) * 78 * n + smooth(74, 300, x) * 44 * n + (fbm(x * 0.045, s * 0.045) - 0.5) * 3 * smooth(44, 62, Math.abs(x))
}
/** Height and region weights for the first three regions, where props stand. */
function plot(edge, x, s) {
  const w1 = border(edge, 1, x, s, 58)
  let h = w1 < 1 ? isles(x, s, border(edge, 0, x, s, 60)) : 0
  if (w1 > 0) h += (valley(x, s) - h) * w1
  return {h, valley: w1, canyon: border(edge, 2, x, s, 120), bay: border(edge, 3, x, s, 80)}
}

const VERTEX = LAND + /* glsl */`
uniform vec2 uOrigin;uniform float uCell;
varying vec3 vWorld,vNormal2;varying vec2 vPlace;varying float vLand;varying vec4 vRegion;
void main(){
  vPlace=vec2(position.x+uOrigin.x,uOrigin.y-position.z);
  vec4 w;float h=land(vPlace,vRegion),e=uCell*.75;
  float hx=land(vPlace+vec2(e,0.),w),hs=land(vPlace+vec2(0.,e),w);
  vNormal2=vec3(h-hx,e,hs-h);
  vLand=h;
  vec4 world=modelMatrix*vec4(position.x,max(h,0.)*step(.5,uLayer)+position.y,position.z,1.);
  vWorld=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`

export const AIR = /* glsl */`
uniform vec3 uSunDir,uSunColor,uFogColor,uHaze,uZenith;uniform vec2 uFog;uniform float uLayer; // uLayer: see LAYERS in world.js
vec3 rim(vec3 v){return mix(uFogColor,uHaze,pow(max(dot(v,uSunDir),0.),6.)*.75);}
float mist(float d){return uLayer<3.?0.:smoothstep(uFog.x,uFog.y,d);}
vec3 air(vec3 color,vec3 world){
  vec3 v=world-cameraPosition;float d=length(v);
  return mix(color,rim(v/d),mist(d));}
`

const FRAGMENT = NOISE + AIR + /* glsl */`
uniform sampler2D uDetail;uniform float uTime;uniform vec4 uFlash[6];uniform vec3 uFlashColor[6];uniform vec3 uAmbient;
varying vec3 vWorld,vNormal2;varying vec2 vPlace;varying float vLand;varying vec4 vRegion;
vec3 hex(int c){return pow(vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.,vec3(2.2));}
float detail(vec2 p){return texture2D(uDetail,p).r;}
vec2 slope(vec2 p){return texture2D(uDetail,p).gb-.5;}

vec3 jungle(vec2 p,float h,float steep,float peak){
  float n=detail(p*.05),m=detail(p*.013+.3),fine=detail(p*.21);
  vec3 c=mix(hex(0x2c6b33),hex(0x74a83c),smoothstep(.35,.7,m));
  c=mix(c,hex(0x1d4f2c),smoothstep(.46,.68,n)*.85)*(.72+.56*fine);
  c=mix(c,mix(hex(0x6a5d4d),hex(0x9c8f76),n)*(.7+.5*fine),smoothstep(.46,.72,steep+(n-.5)*.42));
  c=mix(c,mix(hex(0x4a4644),hex(0x6f6862),n),smoothstep(peak*.66,peak*.95,h+(n-.5)*26.));
  vec3 sand=mix(hex(0xe9d6a4),hex(0xfaedc6),fine);
  return mix(sand,c,smoothstep(1.7,3.1,h+(n-.5)*2.2));}

vec3 farmland(vec2 p,float h,float steep){
  float n=detail(p*.043),fine=detail(p*.19),big=detail(p*.006+.4);
  mat2 r=mat2(.94,.342,-.342,.94);vec2 q=r*p/vec2(31.,23.);q.x+=floor(q.y)*.37;
  ivec2 id=ivec2(floor(q));vec2 f=fract(q);float pick=rnd(id),tone=rnd(id+91);
  vec3 c=pick<.30?hex(0x76994a):pick<.52?hex(0x567f42):pick<.68?hex(0xc9b066):pick<.84?hex(0x97aa5a):hex(0x94734f);
  c*=.86+.28*tone;
  vec2 along=tone<.5?vec2(1.,0.):vec2(0.,1.);
  float reach=length(vWorld-cameraPosition),rows=sin(dot(r*p,along)*(pick>.52&&pick<.7?2.4:3.4));
  c*=1.+.13*rows*smoothstep(260.,90.,reach);
  c*=.86+.28*fine;
  float hedge=min(min(f.x,1.-f.x)*31.,min(f.y,1.-f.y)*23.);
  c=mix(hex(0x2d5a2c)*(.7+.6*fine),c,smoothstep(.5,1.5,hedge+(n-.5)*1.6));
  vec3 wood=mix(hex(0x265728),hex(0x3f7a35),detail(p*.09))*(.62+.75*fine);
  c=mix(c,wood,smoothstep(.53,.59,big+smoothstep(6.,30.,h)*.22+(n-.5)*.12));
  c=mix(c,mix(hex(0x7d7467),hex(0xa29880),n),smoothstep(.40,.66,steep));
  // River road on one bank, railway on the other
  float c0=11.*sin(p.y*.0085)+6.*sin(p.y*.0213+1.3),road=abs(p.x-c0-40.),rail=abs(p.x-c0+39.);
  float dash=step(fract(p.y*.12),.5);
  c=mix(c,hex(0xb8ab8c),smoothstep(4.6,3.9,road)*(1.-smoothstep(3.,8.,h)));
  c=mix(c,mix(hex(0x5e6266),hex(0xe9e4cc),smoothstep(.34,.2,road)*dash),smoothstep(3.3,2.9,road)*(1.-smoothstep(3.,8.,h)));
  float bed=smoothstep(2.6,2.1,rail)*(1.-smoothstep(3.,8.,h));
  c=mix(c,mix(hex(0x8b8478),hex(0x5b4433),step(fract(p.y*.9),.42)*step(rail,1.5)),bed);
  c=mix(c,hex(0xc4c8ca),smoothstep(.22,.1,abs(rail-.85))*bed);
  vec3 bank=mix(hex(0xcdb98a),hex(0x9c9164),n)*(.8+.4*fine);
  return mix(bank,c,smoothstep(1.35,2.05,h+(fine-.5)*.7));}

vec3 mesa(vec2 p,float h,float steep){
  float n=detail(p*.03),fine=detail(p*.17),y=h+(detail(p*.0045)-.5)*11.;
  float band=detail(vec2(y*.031,.37)),thin=detail(vec2(y*.11,.71));
  vec3 c=mix(hex(0x9c4a30),hex(0xdb8248),smoothstep(.3,.68,band));
  c=mix(c,hex(0xefb684),smoothstep(.56,.74,thin)*.55);
  c=mix(c,hex(0x6d3027),smoothstep(.42,.28,thin)*.45);
  c*=.7+.6*detail(vec2(dot(p,vec2(.043,.051)),y*.013));
  vec3 top=mix(hex(0xc07a4c),hex(0xe6b07a),n)*(.78+.44*fine);
  top=mix(top,hex(0x7c7a3e),smoothstep(.60,.70,detail(p*.075))*.8);
  c=mix(top,c,smoothstep(.32,.62,steep));
  vec3 bank=mix(hex(0xe2b27a),hex(0xb87e4e),fine);
  return mix(bank,c,smoothstep(1.2,2.2,h+(fine-.5)));}

// The bare shape of the land, for the tutorial's first two layers
vec3 plain(){
  if(vLand<0.)return mix(hex(0x2f7fc4),hex(0x4a8fb0),vRegion.y);
  vec3 c=mix(mix(hex(0x5fb35a),hex(0x86bf58),vRegion.y),hex(0xd07a45),vRegion.z);c=mix(c,hex(0x5fb35a),vRegion.w);
  return uLayer<.5?c:c*(.35+.75*max(dot(normalize(vNormal2),normalize(vec3(.45,.75,.3))),0.));}
void main(){
  if(uLayer<1.5){gl_FragColor=linearToOutputTexel(vec4(plain(),1.));return;}
  vec3 view=normalize(cameraPosition-vWorld);float reach=length(cameraPosition-vWorld);vec2 p=vPlace;
  float wobble=(detail(p*.09)-.5)*1.1*smoothstep(500.,120.,reach);
  float h=vLand+wobble*smoothstep(6.,0.,abs(vLand));
  float shade=smoothstep(.42,.66,detail(p*.0016+uTime*.0012)*.75+detail(p*.0051-uTime*.0016)*.25)*.5;
  vec3 color;
  if(h<0.){
    float depth=-h,inland=clamp(vRegion.y-vRegion.w,0.,1.),dry=clamp(vRegion.z-vRegion.w,0.,1.),lagoon=max(vRegion.x*(1.-vRegion.y),vRegion.w);
    float near=smoothstep(900.,60.,reach);
    vec2 drift=vec2(uTime*.011,uTime*.017);
    float calm=smoothstep(1100.,140.,reach);
    vec2 g=slope(p*.0083+drift*.6)*.9+slope(p*.0217-drift.yx*1.1)*.85+slope(p*.059+drift*1.9)*.62*calm+slope(p*.151-drift*2.6)*.3*near;
    g*=mix(.62,.42,inland)*mix(.45,1.,calm);
    vec3 n=normalize(vec3(-g.x*.78,1.,g.y*.78));
    vec3 deep=mix(mix(hex(0x0a4f97),hex(0x0b62a4),lagoon),mix(hex(0x1f6d8c),hex(0x5b5a5f),dry),inland);
    vec3 pale=mix(mix(hex(0x3fc4cf),hex(0x4fe3d3),lagoon),mix(hex(0x5fae9f),hex(0xb58a66),dry),inland);
    float shoal=exp(-depth*mix(.17,.5,inland));
    color=mix(deep,pale,shoal);
    color*=1.-.35*lagoon*shoal*smoothstep(.55,.7,detail(p*.035))*smoothstep(1.5,4.,depth);
    color*=(.84+.34*detail(p*.0027+drift*.05))*(1.+1.1*(g.x+g.y)*calm);
    color*=(uAmbient*.9+uSunColor*.52*(1.-shade));
    vec3 r=reflect(-view,n);r.y=abs(r.y);
    float fres=.025+.975*pow(1.-max(dot(n,view),0.),5.);
    vec3 sky=mix(mix(uFogColor,uHaze,pow(max(dot(r,uSunDir),0.),5.)*.8),uZenith,pow(clamp(r.y,0.,1.),.55));
    color=mix(color,sky,fres*.82);
    float glint=max(dot(r,uSunDir),0.);
    color+=uSunColor*(pow(glint,520.)*3.4+pow(glint,60.)*.20)*(1.-shade*1.4);
    // Surf along the shore, whitecaps offshore
    float lace=detail(p*.085+drift*1.4),edge=exp(-depth*mix(.62,1.5,inland));
    float surf=smoothstep(.35,.75,edge*(.62+.6*sin(depth*2.1+uTime*1.5+lace*7.))+(lace-.5)*.5)+smoothstep(.45,.0,depth)*.55;
    float caps=smoothstep(.70,.84,detail(p*vec2(.0061,.0137)+drift*.7))*smoothstep(.46,.72,lace)*(1.-inland)*smoothstep(7.,16.,depth)*calm;
    color=mix(color,(uAmbient+uSunColor*.62)*.97,clamp(surf*.82*mix(1.,.45,inland)+caps*.3,0.,1.));
  }else{
    vec3 n=normalize(vNormal2);float steep=1.-n.y;
    vec2 b=slope(p*.12)*.9+slope(p*.031)*.8;
    n=normalize(n+vec3(-b.x,0.,b.y)*(.42+.5*vRegion.z));
    vec3 c=vRegion.y<1.?jungle(p,h,steep,1e3):vec3(0.);
    if(vRegion.y>0.&&vRegion.z<1.){float k=smoothstep(.42,.72,vRegion.y);c=mix(c,farmland(p,h,steep),k);}
    if(vRegion.z>0.&&vRegion.w<1.){float k=smoothstep(.22,.62,vRegion.z+(detail(p*.02)-.5)*.35);c=mix(c,mesa(p,h,steep),k);}
    if(vRegion.w>0.){float k=smoothstep(.30,.66,vRegion.w+(detail(p*.02)-.5)*.3);c=mix(c,jungle(p,h,steep,112.),k);}
    float lit=max(dot(n,uSunDir),0.)*(1.-shade);
    float cup=mix(.62,1.,smoothstep(0.,26.,h+18.*(1.-steep)));
    color=c*(uAmbient*(.72+.28*n.y)*cup+uSunColor*lit*1.05);
    color*=mix(1.,.72,smoothstep(1.3,.1,h));
  }
  for(int i=0;i<6;i++){vec3 d=uFlash[i].xyz-vWorld;color+=uFlashColor[i]*uFlash[i].w*(h<0.?.45:.8)/(1.+dot(d,d)*.0035);}
  gl_FragColor=linearToOutputTexel(vec4(air(color,vWorld),1.));
}`

/** Square grid, optionally with a square hole, triangles laid out for the vertex cache. */
function grid(cells, cell, hole = 0) {
  const n = cells + 1, half = cells / 2, position = new Float32Array(n * n * 3), index = []
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) {
    position[k] = (i - half) * cell
    position[k + 2] = (j - half) * cell
    // The outer sheet tucks under the inner one where they meet
    if (hole && Math.max(Math.abs(i - half), Math.abs(j - half)) <= hole / 2) position[k + 1] = -5
  }
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    if (hole && Math.abs(i + 0.5 - half) < hole / 2 - 1 && Math.abs(j + 0.5 - half) < hole / 2 - 1) continue
    const a = j * n + i
    index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setIndex(index)
  return g
}

// ------------------------------------------------------------------ props
function paintPart(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  const c = new T.Color(color), n = g.attributes.position.count, out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new T.BufferAttribute(out, 3))
  return g
}
const cyl = (top, bottom, h, y, color, seg = 7) => paintPart(new T.CylinderGeometry(top, bottom, h, seg).translate(0, y, 0), color)
const slab = (w, h, d, x, y, z, color) => paintPart(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
/** Leafy clump: a dented sphere, dark underneath and light on top. */
function ball(r, y, color, squash = 1, x = 0, z = 0) {
  const g = new T.CylinderGeometry(1, 1, 1, 11, 6, true), p = g.attributes.position, seed = r * 7 + y
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), ring = Math.sin(v * Math.PI)
    const dent = 1 + 0.16 * Math.sin(a * 3 + seed + v * 7) * ring + 0.08 * Math.sin(a * 5 - v * 9 + seed) * ring
    p.setXYZ(i, Math.cos(a) * ring * r * dent + x, y - Math.cos(v * Math.PI) * r * squash * dent, Math.sin(a) * ring * r * dent + z)
  }
  g.computeVertexNormals()
  const out = shaded(g, color, y - r, y + r)
  return out
}
/** Vertex colours that darken toward `low` and warm toward `high`. */
function shaded(geometry, color, low, high) {
  const g = geometry.toNonIndexed()
  g.deleteAttribute('uv')
  const p = g.attributes.position, c = new T.Color(color), out = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const k = Math.min(1, Math.max(0, (p.getY(i) - low) / (high - low))), l = 0.45 + 0.85 * k
    out.set([c.r * l * (1 + 0.25 * k), c.g * l * (1 + 0.08 * k), c.b * l * 0.95], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(out, 3))
  return g
}
const skirt = (top, bottom, h, y, color) => shaded(new T.CylinderGeometry(top, bottom, h, 11, 1, true).translate(0, y, 0), color, y - h * 0.7, y + h * 0.6)
/** Pitched roof with its ridge along x. */
function gable(w, h, d, y, color) {
  const a = w * 0.56, b = d * 0.62, lift = 0.24
  const P = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [-a, 0, -b], [a, 0, -b]]
  const q = (i, j, k, l) => [i, j, k, i, k, l]
  const faces = [...q(0, 1, 2, 3), ...q(5, 4, 3, 2), 1, 5, 2, 4, 0, 3, ...q(4, 5, 1, 0)]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(faces.flatMap(i => [P[i][0], P[i][1] + y - lift, P[i][2]])), 3))
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(faces.length * 2), 2))
  return paintPart(g, color)
}
/** Arching palm leaf folded along its spine: slim, darkest where it leaves the crown. */
function frond(angle, length, y, droop, color) {
  const at = [], tint = [], base = new T.Color(color), N = 6
  const put = (u, side) => {
    const w = 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)) ** 0.7 * side
    at.push(u * length, 0.5 * Math.sin(u * 2.4) - droop * u * u - Math.abs(w) * 0.6, w)
    const l = (0.5 + 0.75 * u) * (side ? 0.8 : 1.25)
    tint.push(base.r * l * (1 + 0.35 * u), base.g * l, base.b * l)
  }
  for (let k = 0; k < N; k++) for (const side of [1, -1]) {
    const a = k / N, b = (k + 1) / N
    put(a, 0); put(b, 0); put(b, side)
    put(a, 0); put(b, side); put(a, side)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(tint), 3))
  g.rotateY(angle).translate(0, y, 0).computeVertexNormals()
  return g
}
const PROPS = {
  palm: () => [cyl(0.12, 0.22, 4.6, 2.3, 0x8a6b45, 6),
    ...Array.from({length: 11}, (_, k) => frond(k * 0.571 + rnd(k, 3) * 0.3, 2.3 + rnd(k, 4) * 0.7, 4.45, 1.3 + rnd(k, 5) * 0.6, 0x3b7a35)),
    ...Array.from({length: 7}, (_, k) => frond(k * 0.898 + rnd(k, 6) * 0.4, 1.5 + rnd(k, 7) * 0.5, 4.6, 0.5, 0x548f3b))],
  tree: () => [cyl(0.22, 0.34, 1.8, 0.9, 0x5d452f, 6), ball(2.0, 3.1, 0x3f7d36, 0.86), ball(1.35, 4.5, 0x4d8f3c, 0.9, 0.35, 0.25), ball(1.3, 3.2, 0x458639, 0.85, -1.35, 0.5), ball(1.2, 3.3, 0x3f7d36, 0.85, 0.9, -1.2)],
  pine: () => [cyl(0.18, 0.26, 1.2, 0.6, 0x543f2c, 6), skirt(0.55, 2.0, 2.0, 1.9, 0x285c34), skirt(0.4, 1.6, 1.9, 3.1, 0x2d673a), skirt(0.2, 1.2, 1.8, 4.3, 0x347341), skirt(0.02, 0.75, 1.7, 5.5, 0x3d8049)],
  house: () => [slab(4.6, 2.8, 3.6, 0, 1.4, 0, 0xe9e0c8), gable(4.6, 2.3, 3.6, 2.8, 0xb5482f), slab(0.6, 1.4, 0.6, 1.3, 4.3, 0.5, 0x8a5a45), slab(0.9, 1.6, 0.1, -0.6, 0.8, 1.82, 0x5a3b28), slab(0.8, 0.8, 0.1, 1.2, 1.7, 1.82, 0x39536a)],
  barn: () => [slab(7.2, 3.4, 4.6, 0, 1.7, 0, 0xa3452f), gable(7.2, 2.8, 4.6, 3.4, 0x59636b), slab(2.2, 2.6, 0.12, 0, 1.3, 2.32, 0xe9e0c8)],
  cactus: () => [cyl(0.34, 0.4, 3.6, 1.8, 0x5d7d42, 7), cyl(0.24, 0.24, 1.3, 2.6, 0x688a48, 6).translate(0.95, 0, 0), slab(0.9, 0.3, 0.3, 0.5, 2.0, 0, 0x5d7d42), cyl(0.22, 0.22, 1.0, 2.1, 0x688a48, 6).translate(-0.85, 0, 0), slab(0.8, 0.28, 0.28, -0.45, 1.6, 0, 0x5d7d42)],
  boulder: () => [ball(1.7, 0.7, 0xb0623c, 0.8), ball(1.0, 0.4, 0x9a4f33, 0.8, 1.5, 0.6)]
}
const BLOCK = 60, SPAN = 12

export class Terrain {
  constructor(scene, air, {fine = 1} = {}) {
    this.air = air
    this.edge = {value: new Float32Array(4)}
    this.isle = {value: new Float32Array(BAY.length * 4)}
    this.time = {value: 0}
    this.flash = {value: new Float32Array(24)}
    this.flashColor = {value: Array.from({length: 6}, () => new T.Color(0))}
    this.nextFlash = 0
    const cell = 3 * fine, cells = 240 / fine, far = cell * 5
    const detail = this.detail = {value: detailTexture()}
    this.sheets = [[grid(cells, cell), cell], [grid(180 / fine, far, cells / 5), far]].map(([geometry, size]) => {
      const origin = {value: {x: 0, y: 0}}
      const mesh = new T.Mesh(geometry, shader('terrain', {
        vertex: VERTEX, fragment: FRAGMENT,
        uniforms: {...air, uEdge: this.edge, uIsle: this.isle, uTime: this.time, uDetail: detail, uFlash: this.flash, uFlashColor: this.flashColor, uOrigin: origin, uCell: {value: size}}
      }))
      mesh.frustumCulled = false
      mesh.renderOrder = -5
      scene.add(mesh)
      return {mesh, origin}
    })
    this.snap = far
    this.props = new Map()
    this.blocks = new Map()
    const stock = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.35})
    for (const [name, build] of Object.entries(PROPS)) {
      const mesh = new T.InstancedMesh(T.mergeGeometries(build()), stock, 420)
      mesh.frustumCulled = false
      mesh.count = 0
      scene.add(mesh)
      this.props.set(name, mesh)
    }
    this.dummy = new T.Object3D()
  }

  light(x, y, z, color, power) {
    const i = this.nextFlash = (this.nextFlash + 1) % 6
    this.flash.value.set([x, y, z, power], i * 4)
    this.flashColor.value[i].set(color)
  }

  /** scroll: distance flown. focus: the spot in scene space worth the finest grid. */
  update(dt, {scroll, edges, bay, focus}) {
    this.time.value += dt
    for (let i = 3; i < 24; i += 4) this.flash.value[i] *= Math.exp(-dt * 7)
    let moved = false
    edges.forEach((e, k) => { if (this.edge.value[k] !== e) { this.edge.value[k] = e; moved = true } })
    BAY.forEach(([x, z, r, h], k) => this.isle.value.set([x, bay - z, r, h], k * 4))
    const x = Math.round(focus.x / this.snap) * this.snap, s = Math.round((scroll - focus.z) / this.snap) * this.snap
    for (const {mesh, origin} of this.sheets) {
      Object.assign(origin.value, {x, y: s})
      mesh.position.set(x, 0, scroll - s)
    }
    this.plant(scroll, focus, edges, moved)
  }

  plant(scroll, focus, edges, moved) {
    if (moved) this.blocks.clear()
    const first = Math.floor((scroll - focus.z) / BLOCK) - SPAN / 2, key = `${first}`
    if (key !== this.planted || moved) {
      this.planted = key
      const count = Object.fromEntries([...this.props.keys()].map(k => [k, 0]))
      for (const b of this.blocks.keys()) if (b < first || b >= first + SPAN) this.blocks.delete(b)
      this.base = first * BLOCK
      for (let b = first; b < first + SPAN; b++) {
        if (!this.blocks.has(b)) this.blocks.set(b, this.scatter(b, edges))
        for (const [kind, px, py, s, turn, size] of this.blocks.get(b)) {
          const mesh = this.props.get(kind)
          if (count[kind] >= 420) continue
          this.dummy.position.set(px, py, this.base - s)
          this.dummy.rotation.set(0, turn, 0)
          this.dummy.scale.setScalar(size)
          this.dummy.updateMatrix()
          mesh.setMatrixAt(count[kind]++, this.dummy.matrix)
        }
      }
      for (const [kind, mesh] of this.props) {
        mesh.count = count[kind]
        mesh.visible = count[kind] > 0
        mesh.instanceMatrix.needsUpdate = true
      }
    }
    for (const mesh of this.props.values()) mesh.position.z = scroll - this.base
  }

  scatter(block, edges) {
    const out = [], n = 150
    for (let k = 0; k < n; k++) {
      const a = rnd(block * 61 + k, 7), b = rnd(block * 61 + k, 8), c = rnd(block * 61 + k, 9), d = rnd(block * 61 + k, 10)
      const s = (block + b) * BLOCK
      // Village on the road side of every fourth block, woods elsewhere
      const town = block % 4 === 0 && k < 16
      const x = town ? river(s) + 47 + (k % 3) * 9 + a * 3 : (a - 0.5) * 340
      const at = plot(edges, x, s), off = Math.abs(x - river(s))
      if (at.bay > 0.02 || at.h < 2.2) continue
      if (at.canyon > 0.35) {
        if (at.canyon > 0.95 && off > 20 && off < 50 && c < 0.5) out.push([c < 0.26 ? 'cactus' : 'boulder', x, 2.1, s, d * 6.3, 0.7 + d * 0.9])
      } else if (at.valley > 0.93) {
        if (town) out.push([k % 5 === 4 ? 'barn' : 'house', x, at.h - 0.15, s, Math.round(d * 4) * Math.PI / 2 + 0.1, 0.95 + d * 0.3])
        else if (off > 45 && c < 0.62) {
          const woods = fbm(x * 0.03 + 9, s * 0.03)
          if (woods > 0.47) out.push([at.h > 16 || d < 0.3 ? 'pine' : 'tree', x, at.h - 0.2, s, d * 6.3, 0.75 + d * 0.75])
        } else if (off > 29 && off < 36 && c > 0.72) out.push(['tree', x, at.h - 0.2, s, d * 6.3, 0.6 + d * 0.4])
      } else if (at.valley < 0.4 && at.h > 2.4 && at.h < 16 && c < 0.85) out.push(['palm', x, at.h - 0.1, s, d * 6.3, 0.75 + d * 0.6])
    }
    return out
  }
}
