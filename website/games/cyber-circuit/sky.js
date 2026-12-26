// The sky is painted once per course into a wide texture. The sun, moon and aurora are added live.
import * as T from './garage/three.min.js'
import {NOISE,shader} from '../aerial-combat/gl.js'
import {AIR,SKY_SPAN,SKY_TOP,U} from './materials.js'
import {LOOKS} from './looks.js'

const PAINT=NOISE+/* glsl */`
varying vec2 vUv;uniform float uLevel;uniform vec2 uSun;
vec3 hex(int c){return pow(vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.,vec3(2.2));}
vec3 ramp(float e,vec3 a,vec3 b,vec3 c,vec3 d,vec4 k){return mix(mix(mix(a,b,smoothstep(k.x,k.y,e)),c,smoothstep(k.y,k.z,e)),d,smoothstep(k.z,k.w,e));}
float stars(vec2 p,float size){vec2 i=floor(p),f=fract(p)-.5;vec2 o=vec2(rnd(ivec2(i)),rnd(ivec2(i)+71))-.5;
  return smoothstep(size,0.,length(f-o*.7))*pow(rnd(ivec2(i)+19),7.);}
// Towers across the bay. Returns coverage, and window light in glow.
float skyline(float az,float e,float scale,float tall,int seed,out vec3 glow){
  float x=az*scale;x+=.35*sin(x*1.3)+.2*sin(x*3.1);
  ivec2 id=ivec2(int(floor(x)),seed);float u=fract(x),h=rnd(id),gap=smoothstep(.10,.34,abs(az-uSun.x));
  float top=tall*(.12+.88*h*h*h)*(.25+.75*gap)*(.6+.8*vnoise(vec2(az*2.4,float(seed))));
  float step1=rnd(id+7)>.5?smoothstep(.0,.001,abs(u-.5)-.27)*top*.22:0.;
  float mast=(rnd(id+3)>.62&&abs(u-.5)<.022)?top*1.35:0.;
  float edge=max(top-step1,mast);
  vec2 g=vec2(u*7.,e*620.);ivec2 w=ivec2(floor(g))+id*31;vec2 f=fract(g);
  float lit=step(.6,rnd(w))*step(.18,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.75)*step(e,top-step1-.002);
  float tint=rnd(w+5);
  glow=lit*(tint<.55?vec3(1.,.55,.26):tint<.8?vec3(.95,.24,.5):vec3(.3,.75,1.))*(.35+.65*rnd(w+9));
  if(mast>0.&&e>mast-.002)glow=vec3(2.,.1,.2);
  return step(e,edge);}

vec4 sunset(float az,float e){
  float ds=length(vec2(az-uSun.x,(e-uSun.y)*1.15));
  vec3 c=ramp(e,hex(0xffc06a),hex(0xff7460),hex(0xc83c98),hex(0x4a2a94),vec4(.0,.10,.26,.52));
  c=mix(c,hex(0x120f3c),smoothstep(.45,1.1,e));
  c=mix(c,hex(0x7a2f92),smoothstep(.35,1.5,abs(az-uSun.x))*.45*smoothstep(.6,.0,e));
  c+=vec3(1.,.30,.08)*exp(-ds*4.8)*.42+vec3(1.,.55,.22)*exp(-ds*ds*30.)*.16;
  c+=(stars(vec2(az,e)*90.,.12)+stars(vec2(az+3.,e)*54.,.08))*smoothstep(.34,.8,e)*2.4;
  // Long clouds lit from below
  vec2 p=vec2(az*1.9,e*9.5);p+=.55*vec2(fbm(p*1.1+3.),fbm(p*1.4+9.));
  float n=fbm(p),under=fbm(p+vec2((uSun.x-az)*.16,-.30)),fine=fbm(p*vec2(2.6,5.)+20.);
  float cover=smoothstep(.47,.70,n+(fine-.5)*.22)*smoothstep(.035,.13,e)*smoothstep(.92,.4,e);
  float lit=clamp((n-under)*3.6+.44+(fine-.5)*.5,0.,1.),warm=exp(-ds*1.7);
  vec3 cloud=mix(hex(0x4c2370),mix(hex(0xf0568e),hex(0xffa552)*1.12,warm),lit*lit*(3.-2.*lit));
  c=mix(c,cloud,cover*.92);
  c+=vec3(1.,.5,.2)*smoothstep(.42,.5,n)*smoothstep(.62,.5,n)*warm*.28*smoothstep(.03,.12,e);
  float hide=0.;vec3 glow;
  float ridge=.030+.032*fbm(vec2(az*4.,1.))+.018*fbm(vec2(az*13.,5.));ridge*=.35+.65*smoothstep(.05,.4,abs(az-uSun.x));
  float k=smoothstep(ridge+.0012,ridge-.0012,e);c=mix(c,mix(hex(0xd45a7e),hex(0x7a3a86),smoothstep(0.,.05,e)),k);hide=max(hide,k);
  k=skyline(az,e,34.,.13,3,glow);c=mix(c,mix(hex(0xb04a80),hex(0x5b2f7c),smoothstep(0.,.07,e))+glow*.5,k);hide=max(hide,k);
  k=skyline(az+.7,e,24.,.17,8,glow);c=mix(c,mix(hex(0x7c3a78),hex(0x2b1c58),smoothstep(0.,.05,e))+glow*1.15,k);hide=max(hide,k);
  return vec4(c,hide);}

float mesa(float az,float f,float o){
  float n=vnoise(vec2(az*f,o)),m=vnoise(vec2(az*f*2.3,o+4.));
  return .012+.05*smoothstep(.40,.47,n)*(.7+.5*vnoise(vec2(az*f*.6,o+8.)))+.034*smoothstep(.58,.62,m)+.010*fbm(vec2(az*f*9.,o))+.018*smoothstep(.3,.45,n);}
vec4 noon(float az,float e){
  vec3 d=vec3(sin(az)*cos(e),sin(e),cos(az)*cos(e));float ds=length(vec2((az-uSun.x)*cos(e),e-uSun.y));
  vec3 c=ramp(e,hex(0xffe9c8),hex(0xa9dcec),hex(0x4aa6e0),hex(0x1762b4),vec4(.0,.12,.38,.85));
  c=mix(c,hex(0x0d3f8c),smoothstep(.75,1.25,e));
  c+=vec3(1.,.86,.6)*(exp(-ds*3.4)*.55+exp(-ds*ds*60.)*.8);
  // Fair-weather clouds on a flat layer, so they shrink toward the horizon
  vec2 p=d.xz/(d.y+.10)*1.15;p+=.35*vec2(fbm(p*1.3),fbm(p*1.3+7.));
  float big=vnoise(p*.55+2.),n=fbm(p*1.25+4.)+(fbm(p*4.6)-.5)*.30,s=fbm((p+vec2(sin(uSun.x),cos(uSun.x))*.16)*1.25+4.)+(fbm((p+.05)*4.6)-.5)*.2;
  float body=smoothstep(.50,.66,n*.72+big*.34),lit=clamp(.66+(n-s)*3.1,0.,1.);
  vec3 cloud=mix(hex(0x93a7c8),hex(0xfffaf0)*1.12,lit);cloud=mix(cloud,hex(0xffe6c4),smoothstep(.24,.04,e)*.6);
  c=mix(c,cloud,body*smoothstep(.025,.12,e)*.96);
  float hide=0.;
  for(int i=0;i<3;i++){
    float f=float(i),h=mesa(az+f*2.1,3.2+f*1.4,f*13.)*(1.35-f*.28),k=smoothstep(h+.0009,h-.0009,e);
    float side=mesa(az+f*2.1+.008,3.2+f*1.4,f*13.)-mesa(az+f*2.1-.008,3.2+f*1.4,f*13.);
    vec3 rock=mix(hex(0xb0563a),hex(0xe8955c),smoothstep(.3,.7,vnoise(vec2(az*3.,e*320.+f*9.))));
    rock*=.86+.3*fbm(vec2(az*70.,e*60.))-clamp(side*40.,-.32,.32);
    rock=mix(rock,hex(0xf0c9a4),mix(.72,.30,f/2.)+smoothstep(.03,0.,e)*.25);
    c=mix(c,rock,k);hide=max(hide,k);}
  return vec4(c,hide);}

float peaks(float az,float o){float a=1.-abs(2.*vnoise(vec2(az*2.6,o))-1.),b=1.-abs(2.*vnoise(vec2(az*6.7,o+3.))-1.),d=1.-abs(2.*vnoise(vec2(az*17.,o+6.))-1.),g=fbm(vec2(az*44.,o));
  return a*a*.5+a*b*.34+b*d*.11+g*.07;}
vec4 night(float az,float e){
  vec3 c=ramp(e,hex(0x4f9cb4),hex(0x255e8e),hex(0x122a5c),hex(0x070b26),vec4(.0,.10,.34,.85));
  float milk=exp(-pow((e-.62-az*.42)/.17,2.))*(.35+fbm(vec2(az*4.,e*9.)))*smoothstep(.2,.5,e);
  c+=hex(0x5a6fb4)*milk*.30;
  c+=(stars(vec2(az,e)*110.,.14)*1.9+stars(vec2(az+2.,e)*64.,.10)*3.2)*vec3(.82,.93,1.)*smoothstep(.08,.3,e)*(1.+milk);
  float ds=length(vec2((az-uSun.x)*cos(e),e-uSun.y));
  c+=hex(0x9fd2ff)*(exp(-ds*7.)*.42+exp(-ds*ds*190.)*.5);
  float hide=0.;
  for(int i=0;i<2;i++){
    float f=float(i),o=f*17.+2.,h=(.03+peaks(az,o)*(.25-f*.09)),k=smoothstep(h+.0009,h-.0009,e);
    float side=(peaks(az+.006,o)-peaks(az-.006,o))*16.,lift=e/h,rough=fbm(vec2(az*38.+e*30.,e*52.))-.5;
    // Each face runs down from the ridge, so what is lit at the top stays lit below
    float down=(h-e)*2.2,left=peaks(az-down*.35-.004,o)-peaks(az-down*.35-.012,o),right1=peaks(az+down*.35+.012,o)-peaks(az+down*.35+.004,o);
    float ridges=vnoise(vec2(az*58.+down*24.*(side>0.?1.:-1.),e*9.+f));
    float face=smoothstep(-.5,.5,(left+right1)*30.+side*.5+(ridges-.5)*1.1),rockk=smoothstep(.56,.74,ridges*.6+rough*.5+.32*(1.-lift)+.12);
    vec3 m=mix(hex(0x33609c),hex(0xc4e4fb),face);m=mix(m,mix(hex(0x142c54),hex(0x3a5f8c),face),rockk*.75);
    m=mix(m,hex(0x4a8fae),mix(.46,.20,f)+smoothstep(.045,0.,e)*.4);
    c=mix(c,m,k);hide=max(hide,k);}
  // A dark line of forest at the foot
  float pine=.010+.013*fbm(vec2(az*30.,9.))+.010*abs(fract(az*95.)-.5)*rnd(ivec2(floor(az*95.),4));
  float k=smoothstep(pine+.0007,pine-.0007,e);c=mix(c,hex(0x1c4a68),k*.8);hide=max(hide,k);
  return vec4(c,hide);}
void main(){
  float az=(vUv.x-.5)*${(2*SKY_SPAN).toFixed(2)},e=vUv.y*vUv.y*${SKY_TOP};
  gl_FragColor=uLevel<.5?sunset(az,e):uLevel<1.5?noon(az,e):night(az,e);}
`

const DOME=AIR+/* glsl */`
varying vec3 vDir;uniform float uStudio;uniform vec2 uDisc;
// Hanging curtains: a bright lower hem that fades upward, combed into rays
vec3 aurora(float az,float e){
  vec3 sum=vec3(0.);
  for(int i=0;i<3;i++){
    float f=float(i),t=uTime*(.010+.004*f),x=az*.42+f*.31;
    float base=.13+.07*f+.13*(texture2D(uDetail,vec2(x*.45+t,.13+f*.27)).r-.5)*2.+.035*(texture2D(uDetail,vec2(x*1.9-t*1.7,.4+f*.2)).r-.5);
    float h=e-base;if(h<-.02)continue;
    float rays=.35+1.1*pow(texture2D(uDetail,vec2(x*4.2+t*2.+h*.15,.7+f*.13+t)).r,2.2),power=smoothstep(.16,.60,texture2D(uDetail,vec2(x*.7-t*1.3,.55+f*.21)).r);
    float v=smoothstep(-.012,.016,h)*exp(-max(h,0.)*(7.5-f*1.3));
    vec3 c=mix(vec3(.10,1.,.50),vec3(.12,.62,1.),smoothstep(.02,.20,h));c=mix(c,vec3(.62,.16,1.),smoothstep(.14,.42,h));
    sum+=c*v*rays*power*(1.15-.2*f);}
  return sum;}
void main(){
  vec3 d=normalize(vDir);float e=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z)+uYaw;
  if(uLayer<4.){gl_FragColor=vec4(uLayer<3.?vec3(.34,.42,.52):mix(uFogColor,uFogColor*.45,smoothstep(0.,.8,e)),1.);return;}
  vec4 s=skyAt(vec3(d.x,max(d.y,0.),d.z),0.);vec3 c=s.rgb;float open=1.-s.a;
  if(uLevel<.5){
    // The old arcade sun, with stripes that thicken toward the water
    vec2 q=vec2(az-uDisc.x,e-uDisc.y)/.104;float r=length(q),bar=abs(fract(q.y*5.2-uTime*.05)-.5)*2.,cut=mix(-.2,.62,smoothstep(.35,-1.,q.y));
    float disc=smoothstep(1.,.985,r)*smoothstep(cut-.05,cut+.05,bar);
    c=mix(c,mix(vec3(1.0,.16,.26),vec3(1.22,.74,.24),smoothstep(-.9,.6,q.y)),disc*open);
  }else if(uLevel<1.5){
    float r=length(vec2((az-uDisc.x)*cos(e),e-uDisc.y));c+=vec3(7.,6.2,4.6)*smoothstep(.030,.024,r)*open;
  }else{
    vec2 q=vec2((az-uDisc.x)*cos(e),e-uDisc.y)/.034;float r=length(q);
    c=mix(c,vec3(1.75,1.9,2.)*(.72+.42*detail(q*.12+.3)),smoothstep(1.,.94,r)*open);
    c+=aurora(az,e)*open*1.05;}
  c=mix(c,rim(d),smoothstep(.030,-.004,e)*.85);
  // Only while baking reflections for the cars: soft lamps above and behind the camera
  c+=uStudio*vec3(1.,.97,1.05)*(smoothstep(.62,.9,d.y)*smoothstep(-.35,.1,d.z)*1.8+smoothstep(.25,.12,abs(d.y-.42))*smoothstep(.55,.85,d.z)*1.3);
  if(uStudio>0.&&e<0.)c=mix(rim(d)*.5,rim(d)*.16,smoothstep(0.,-.5,e));
  gl_FragColor=vec4(c,1.);}
`

export class Sky{
  constructor(renderer,scene,Target,small){
    this.renderer=renderer
    this.Target=Target
    this.size=small?[2048,512]:[4096,1024]
    this.panels=[]
    this.reflections=[]
    this.studio={value:0}
    this.disc={value:{x:0,y:0}}
    this.level={value:0}
    this.sun={value:{x:0,y:0}}
    this.canvas=new T.Mesh(new T.PlaneGeometry(2,2),shader('sky paint',{uniforms:{uLevel:this.level,uSun:this.sun},depthTest:false,depthWrite:false,
      vertex:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragment:PAINT}))
    this.canvas.frustumCulled=false
    this.dome=new T.Mesh(new T.BoxGeometry(2,2,2),shader('sky dome',{uniforms:{...U,uStudio:this.studio,uDisc:this.disc},side:T.DoubleSide,depthTest:false,depthWrite:false,
      vertex:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',fragment:DOME}))
    this.dome.frustumCulled=false
    this.dome.renderOrder=-20
    this.pmrem=new T.PMREMGenerator(renderer)
    scene.add(this.dome)
  }
  /** Shows the sky of a course, painting it the first time. */
  use(level){
    const {renderer}=this,[az,el]=LOOKS[level].sun
    Object.assign(this.disc.value,{x:az,y:el})
    if(!this.panels[level]){
      const panel=new this.Target(...this.size,{type:1016,depthBuffer:false,generateMipmaps:true,minFilter:1008})
      this.level.value=level
      Object.assign(this.sun.value,{x:az,y:el})
      const stage=new T.Scene()
      stage.add(this.canvas)
      renderer.setRenderTarget(panel)
      renderer.render(stage,new T.PerspectiveCamera())
      renderer.setRenderTarget(null)
      this.panels[level]=panel
    }
    U.uSky.value=this.panels[level].texture
    if(!this.reflections[level]){
      const {parent}=this.dome,room=new T.Scene(),layer=U.uLayer.value
      room.add(this.dome)
      this.studio.value=1
      U.uLayer.value=8
      this.reflections[level]=this.pmrem.fromScene(room,.02,.1,10).texture
      this.studio.value=0
      U.uLayer.value=layer
      parent.add(this.dome)
    }
    return this.reflections[level]
  }
}
