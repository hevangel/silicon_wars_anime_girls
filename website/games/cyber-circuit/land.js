// Road, barriers and ground. All of them are ribbons that follow the course: the car stays near the
// origin, and rows of points stream toward it. ground() is a formula, so there is no map to load.
import * as T from './garage/three.min.js'
import {fbm,vnoise} from '../aerial-combat/gl.js'
import {split} from './race.js'
import {MIRROR,POOLS,U,surface} from './materials.js'

export const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
/** 0 to 1 near a roadside billboard, where the scenery steps back. */
export const nearSign=d=>smooth(26,13,Math.abs(((d-79+90)%180+180)%180-90))

/** Height of the ground beside the road, at `x` metres from its centre. */
export function ground(level,d,x){
  const a=Math.abs(x),s=x<0?1:2
  if(level===0){
    const city=smooth(1640,1790,d)*(1-smooth(3490,3600,d)),bridge=smooth(3570,3690,d)
    const shore=30+15*vnoise(d*.011,3.1)
    let h=x<0
      ? (a<13.4?-.06:Math.max(-7,-.5*smooth(13.4,14.2,a)-Math.max(0,a-14.2)/(shore-14.2)*2.4+(fbm(x*.16,d*.16)-.5)*.5*smooth(14,18,a)))
      : -.06+smooth(46,240,a)*46*fbm(x*.008,d*.008)
    h+=(-.06-h)*city
    return h+((a<9.4?-.06:-24)-h)*bridge
  }
  if(level===1){
    const narrow=smooth(1700,1880,d)*(1-smooth(3440,3620,d)),ridge=smooth(3560,3780,d)
    const m=fbm(x*.0062+9,d*.0062),flat=-.08+smooth(9,32,a)*(fbm(x*.03,d*.03)-.32)*4.4
      +smooth(38,74,a)*(27*smooth(.54,.585,m)+15*smooth(.61,.64,m)+9*fbm(x*.02,d*.02)*smooth(.50,.56,m))
    const w=14.4+5.5*vnoise(d*.024,s*7)+5*nearSign(d)+2.2*(vnoise(d*.13,s*3)-.5),cut=.72+.55*vnoise(d*.013,s*5)
    const wall=-.08+22*cut*smooth(w,w+4.2,a)+15*cut*smooth(w+8,w+12.5,a)+16*smooth(w+24,w+34,a)+2.6*(fbm(x*.11,d*.11)-.5)*smooth(w,w+3,a)
    const fall=-.08-smooth(12.5,72,a)*24*(.7+.6*vnoise(d*.01,s*2))+smooth(110,175,a)*52*smooth(.50,.57,m)
    return flat+(wall-flat)*narrow+(fall-flat)*ridge*(1-narrow)
  }
  const ice=smooth(1720,1860,d)*(1-smooth(3440,3590,d)),lake=smooth(3570,3720,d)
  const wood=.55*smooth(8.6,10.6,a)+(fbm(x*.045,d*.045)-.4)*3.4*smooth(10,30,a)+smooth(36,180,a)*64*fbm(x*.0085,d*.0085)
  const w=16+4*vnoise(d*.03,s*7)+4*nearSign(d),hall=.4*smooth(8.6,10.6,a)+15*smooth(w,w+4,a)*(.6+.8*vnoise(d*.05,s*4))+17*smooth(w+6,w+13,a)*(.6+.7*vnoise(d*.021,s*9))
  const flat=.5*smooth(8.5,9.6,a)*(1-smooth(11,14.5,a))-1.15*smooth(11.5,15,a)+smooth(190,330,a)*88*fbm(x*.008,d*.008)
  return wood+(hall-wood)*ice+(flat-wood)*lake*(1-ice)
}
/** Level of the water on Sunset Coast. It lies far below the bridge. */
export const sea=(level,d)=>level?-99:-2.35-17.65*smooth(3575,3700,d)
/** Far ground follows the hills of the road less, so the sea and the plains stay level. */
export const settle=a=>1-.78*smooth(36,220,a)

const STEP=4,ROWS=112,BEHIND=5
/** Strips of quads along the road. Every chain is a cross-section, a list of [x, y] in metres. */
class Ribbon{
  constructor(parent,material,chains){
    this.points=[]
    const index=[]
    for(const chain of chains){
      let run=0
      chain.forEach(([x,y],i)=>{
        const a=chain[Math.max(0,i-1)],b=chain[Math.min(chain.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
        if(i)run+=Math.hypot(x-chain[i-1][0],y-chain[i-1][1])
        this.points.push({x,y,run,nx:-(b[1]-a[1])/l,ny:(b[0]-a[0])/l,last:i===chain.length-1})
      })
    }
    const n=this.points.length
    for(let r=0;r<ROWS-1;r++)this.points.forEach((p,i)=>{
      if(p.last)return
      const a=r*n+i,b=a+n
      index.push(a,a+1,b,b,a+1,b+1)
    })
    const g=this.geometry=new T.BufferGeometry()
    for(const [name,size] of [['position',3],['normal',3],['uv',2],['place',3]]){
      const attribute=new T.BufferAttribute(new Float32Array(ROWS*n*size),size)
      attribute.setUsage(35048)
      g.setAttribute(name,attribute)
    }
    g.setIndex(index)
    this.mesh=new T.Mesh(g,material)
    this.mesh.frustumCulled=false
    this.mesh.receiveShadow=true
    parent.add(this.mesh)
  }
  /** Fills the parts that only change when a new row comes in. */
  lay(start,rowAt){
    if(this.start===start)return
    this.start=start
    const {normal,uv,place}=this.geometry.attributes
    let k=0
    for(let r=0;r<ROWS;r++){
      const d=start+r*STEP,row=rowAt?.(d)
      this.points.forEach((p,i)=>{
        if(row)normal.setXYZ(k,row[i*4+1],row[i*4+2],row[i*4+3])
        else normal.setXYZ(k,p.nx,p.ny,0)
        uv.setXY(k,p.run,d)
        place.setXYZ(k,p.x,d,row?row[i*4]:p.y)
        k++
      })
    }
    normal.needsUpdate=uv.needsUpdate=place.needsUpdate=true
  }
  move(rows,rowAt,flat,level){
    const {position}=this.geometry.attributes,out=position.array
    let k=0
    for(const row of rows){
      const heights=rowAt?.(row.d),low=sea(level,row.d)
      this.points.forEach((p,i)=>{
        out[k++]=row.x+p.x
        out[k++]=heights?row.y*settle(Math.abs(p.x))+(flat?-.06:Math.max(low,heights[i*4])):row.y+p.y
        out[k++]=row.z
      })
    }
    position.needsUpdate=true
  }
}

const PLACE={vary:'attribute vec3 place;varying vec3 vPlace;varying vec2 vRun;',vertex:'vPlace=place;vRun=uv;'}
// x across, y along the course, z height

const ROAD=/* glsl */`
vec2 lane=vPlace.xy;float ax=abs(lane.x),reach=length(vWorld-cameraPosition);
float fine=detail(lane*.42),grit=detail(lane*vec2(1.7,1.55)+.3),broad=detail(lane*vec2(.031,.012)+.2),patchy=detail(lane*vec2(.09,.05)+.6);
float near=smoothstep(60.,8.,reach);
bool snow=uLevel>1.5,dust=uLevel>.5&&!snow;
vec3 c=dust?mix(hex(0x55504f),hex(0x7a6f68),fine):snow?mix(hex(0x39404f),hex(0x525c70),fine):mix(hex(0x262536),hex(0x3a3849),fine);
c*=.80+.40*mix(.5,grit,near)+.22*(broad-.5);
// Rubber laid down on the racing lines, with a few old skid marks
float line=exp(-pow((ax-4.+.8)/.42,2.))+exp(-pow((ax-4.-.8)/.42,2.))+exp(-pow((ax-.8)/.42,2.));
c*=1.-.26*line*(.55+.9*patchy);
float skid=smoothstep(.60,.72,detail(vec2(lane.y*.0045,.31)))*exp(-pow((abs(lane.x-2.2*sin(lane.y*.021))-.8)/.16,2.));c*=1.-.45*skid;
// Repaired cracks
float crack=smoothstep(.016,.004,abs(detail(lane*vec2(.055,.021)+.11)-.5))*smoothstep(.52,.6,detail(lane*.017));c=mix(c,c*.42,crack*near);
// Paint, worn by the tyres
float wear=smoothstep(.30,.52,fine*.55+grit*.45+.06),dash=step(mod(lane.y,15.),5.6)*smoothstep(.085,.065,abs(ax-2.));
float edge=smoothstep(.075,.06,abs(ax-6.95));
float grid=0.;
if(lane.y<44.){vec2 g=vec2(ax-4.,mod(lane.y,7.)-2.2);if(ax<1.9)g.x=ax;grid=step(lane.y,20.)*step(abs(g.x),1.35)*smoothstep(.07,.05,min(abs(g.y-2.),max(0.,abs(abs(g.x)-1.3)+step(g.y,.8)+step(2.,g.y))));}
vec3 paint=snow?hex(0xffd76a):hex(0xf6f3ee);
c=mix(c,paint*(.75+.25*grit),max(dash,grid)*wear*.92);
c=mix(c,(snow?hex(0xf6f9ff):hex(0xffd158))*(.75+.25*grit),edge*wear*.9);
// Chequered lines at the start, both checkpoints and the finish
for(int i=0;i<4;i++){float at=i==0?31.:float(i)*${split}.,l=lane.y-at;
  if(abs(l)<1.6){float k=mod(floor(lane.x/.8)+floor(l/.8),2.);c=mix(c,vec3(k*.86+.03),.92*wear+.08);}}
// Raised kerbs
float kerb=smoothstep(7.21,7.25,ax);
if(kerb>0.){float k=step(.5,fract(lane.y/2.4));vec3 red=dust?hex(0xd8432a):snow?hex(0x1f8fd0):hex(0xf02d56);
  c=mix(c,mix(red,hex(0xd9d3cf),k)*(.62+.4*grit),kerb);}
if(snow){float drift=smoothstep(.50,.66,detail(lane*vec2(.05,.016)+.4)*.55+detail(lane*vec2(.2,.06))*.35+smoothstep(4.6,7.9,ax)*.32);c=mix(c,hex(0xa9c2e0),drift*.74);}
if(dust){float sand=smoothstep(.52,.70,detail(lane*vec2(.045,.014)+.7)*.6+fine*.22+smoothstep(4.8,7.6,ax)*.30);c=mix(c,mix(hex(0xb8743f),hex(0xe0a468),fine),sand*.72);}
diffuseColor.rgb=c;`
const PUDDLE=/* glsl */`
float puddle(vec2 lane){
  float p=detail(lane*vec2(.052,.017)+.23)*.62+detail(lane*vec2(.17,.06)+.5)*.38;
  return uWet*smoothstep(uLevel>1.5?.47:.43,uLevel>1.5?.66:.63,p+.05*smoothstep(3.,7.,abs(lane.x)))*(1.-.6*smoothstep(7.2,7.3,abs(lane.x)));}
`
const road=()=>surface('road',{roughness:.86,metalness:0},{
  ...PLACE,pars:MIRROR+POOLS+PUDDLE,color:ROAD,plain:'vec3(.13+.5*max(dash,edge))',
  rough:/* glsl */`float pool=uLayer<5.?0.:puddle(vPlace.xy);roughnessFactor=mix(.86-.12*fine,.30,pool*.6);diffuseColor.rgb*=1.-.45*pool-.18*uWet*step(5.,uLayer);`,
  normal:/* glsl */`vec2 b=(slope(vPlace.xy*.42)*.7+slope(vPlace.xy*1.6)*.9)*near*(1.-pool);
normal=normalize(normal+(viewMatrix*vec4(-b.x,0.,b.y,0.)).xyz*.75);`,
  light:/* glsl */`
vec3 sheen=pools(vWorld,vPlace.xy);
outgoingLight+=diffuseColor.rgb*sheen*2.2+sheen*pool*.10;
if(uLayer>4.&&uWet>0.){
  vec3 v=normalize(vWorld-cameraPosition);
  float film=mix(uWet*.52,1.,pool),face=pow(1.-clamp(-v.y,0.,1.),4.);
  vec2 bump=slope(vPlace.xy*.42)*.10*(1.-pool)+slope(vPlace.xy*.11+uTime*.02)*.012;
  vec3 m=mirror(vWorld,bump,mix(.62,.05,pool));
  outgoingLight=outgoingLight*(1.-face*film*.55)+m*film*(.035+.86*face);
}
// Heat haze: far off, a hot road shines like water
if(uLevel>.5&&uLevel<1.5&&uLayer>4.){float far=smoothstep(70.,190.,reach)*smoothstep(.35,.6,detail(vec2(vPlace.y*.004,uTime*.05)));outgoingLight=mix(outgoingLight,rim(normalize(vWorld-cameraPosition))*1.05,far*.55);}`
})

const RAIL=[
  {color:/* glsl */`float seam=smoothstep(.05,.02,abs(mod(vRun.y,4.)-.05)),n=detail(vRun*vec2(.6,.09));
vec3 c=mix(hex(0x3a3560),hex(0x575083),n)*(.75+.35*detail(vRun*1.3));c=mix(c,hex(0x18152f),seam);
bool led=abs(vRun.x-.74)<.05,top=vRun.x>.93;if(top)c=hex(0x7d78a8);if(vRun.x<.12)c*=.55;diffuseColor.rgb=c;`,
  glow:/* glsl */`if(led){float city=smoothstep(1700.,1800.,vRun.y)*smoothstep(3600.,3500.,vRun.y);
vec3 tone=mix(vec3(1.,.10,.38),vec3(.08,.75,1.),city);totalEmissiveRadiance=tone*(2.1+1.6*pow(.5+.5*sin(vRun.y*.09-uTime*5.),12.));}`,
    chain:[[7.97,0],[8.03,.3],[8.17,.52],[8.21,.96],[8.45,.96],[8.52,0]]},
  {options:{roughness:.42,metalness:.65},color:/* glsl */`float n=detail(vRun*vec2(1.2,.07));vec3 c=mix(hex(0x8d8781),hex(0xc9c2b8),n);
c=mix(c,hex(0x9a5a34),smoothstep(.56,.7,detail(vRun*vec2(.7,.21)+.2))*.8);float reflector=step(abs(vRun.x-.21),.07)*step(mod(vRun.y,16.),.28);
c=mix(c,hex(0xffb02a),reflector);diffuseColor.rgb=c;`,glow:'if(reflector>.5)totalEmissiveRadiance=vec3(1.,.45,.05)*.7;',
    chain:[[8.09,.36],[8,.45],[8.08,.56],[8.08,.66],[8,.76],[8.1,.86],[8.18,.86],[8.18,.36]]},
  {color:/* glsl */`float n=detail(vRun*vec2(.5,.11));bool cap=vRun.x>.80;vec3 c=mix(hex(0x33456a),hex(0x4d6590),n);
c=mix(c,hex(0xdfeefc)*(.88+.16*n),smoothstep(.74,.80,vRun.x+(n-.5)*.22));if(vRun.x<.16+n*.16)c=hex(0xd6e8fa);diffuseColor.rgb=c;
bool led=abs(vRun.x-.52)<.045;`,glow:'if(led)totalEmissiveRadiance=vec3(.10,.95,1.)*(1.7+1.5*pow(.5+.5*sin(vRun.y*.07-uTime*3.),10.));',
    chain:[[7.98,0],[8.03,.4],[8.08,.78],[7.96,.84],[8,1],[8.2,1.1],[8.46,1.02],[8.62,.8],[8.8,.3],[9.1,.1]]}
]
const rail=(i,parent)=>{
  const {chain,color,glow,options}=RAIL[i]
  const strip=new Ribbon(parent,surface('rail'+i,{roughness:.62,metalness:.1,side:T.DoubleSide,...options},{...PLACE,color,glow,pars:POOLS,light:'outgoingLight+=diffuseColor.rgb*pools(vWorld,vPlace.xy)*1.1;'}),
    [chain,chain.map(([x,y])=>[-x,y]).reverse()])
  // The mirrored side runs the other way, so measure it from the road too
  const half=strip.points.length/2,total=strip.points[half-1].run
  for(const p of strip.points.slice(half))p.run=total-p.run
  return strip
}

export const STRATA=/* glsl */`
vec3 strata(float y,vec2 p,float tone){
  float bend=y+(detail(p*.0045)-.5)*7.+(detail(p*.03)-.5)*1.1,band=detail(vec2(bend*.024,.37)),thin=detail(vec2(bend*.10,.71));
  vec3 c=mix(hex(0xa04a2c),hex(0xe08a4c),smoothstep(.30,.68,band));
  c=mix(c,hex(0xf7c795),smoothstep(.56,.72,thin)*.62);c=mix(c,hex(0x73301f),smoothstep(.44,.28,thin)*.55);
  return c*(.70+.62*detail(vec2(dot(p,vec2(.071,.063)),y*.016))*(.7+.6*detail(vec2(dot(p,vec2(.31,.27)),y*.05))))*tone;}
`
const GROUND=/* glsl */`
vec2 q=vPlace.xy;float h=vPlace.z,ax=abs(q.x),reach=length(vWorld-cameraPosition),steep=1.-clamp(normalize(vUp).y,0.,1.),fine=detail(q*.19),n=detail(q*.041),big=detail(q*.009+.4),grit=detail(q*1.1);
vec3 c;bool wetland=false;float sheet=0.;
if(uLevel<.5){
  float city=smoothstep(1660.,1760.,q.y+(n-.5)*30.)*smoothstep(3580.,3520.,q.y),bridge=smoothstep(3575.,3650.,q.y);
  float sea=-2.35-17.65*smoothstep(3575.,3700.,q.y);
  vec3 sand=mix(hex(0xb98a6c),hex(0xf0c79c),fine)*(.82+.3*grit);sand=mix(sand,hex(0x6b4a55),smoothstep(sea+.95,sea+.2,h+(n-.5)*.5));
  vec3 grass=mix(hex(0x274a3a),hex(0x5e8a4a),fine)*(.8+.4*n);
  vec2 slab=abs(fract(q/vec2(2.2,2.2))-.5);float joint=smoothstep(.485,.497,max(slab.x,slab.y));
  vec3 pave=mix(hex(0x4a4562),hex(0x676083),detail(floor(q/2.2)*.37))*(.8+.35*grit)*(1.-.45*joint);
  c=q.x<0.?mix(pave,sand,step(13.4,ax)):mix(pave,grass,smoothstep(15.,16.,ax+(n-.5)*1.4));
  c=mix(c,pave,city);if(bridge>.5&&ax<9.6)c=mix(hex(0x2c2849),hex(0x3b355f),fine);
  sheet=(1.-smoothstep(13.,13.4,ax)*(1.-city))*(1.-bridge);
  wetland=h<sea;
  if(wetland){
    vec3 v=normalize(vWorld-cameraPosition);float calm=smoothstep(380.,20.,reach);
    vec2 s=slope(q*.031+uTime*vec2(.010,.006))*1.1+slope(q*.083-uTime*vec2(.012,.017))*.8+slope(q*.23+uTime*vec2(.03,-.02))*.5*calm;
    vec3 wave=normalize(vec3(s.x*.42,1.,s.y*.42)),r=reflect(v,wave);r.y=abs(r.y)+.015;
    float face=.04+.96*pow(1.-clamp(dot(-v,wave),0.,1.),4.);
    vec3 water=mix(mix(hex(0x1c1b52),hex(0x7a4a86),exp((h-sea)*.9)),skyAt(r,1.5).rgb,face*.88);
    water+=uSunColor*pow(max(dot(r,normalize(vec3(uSunDir.x,uSunDir.y,uSunDir.z))),0.),190.)*.9;
    float edge=sea-h,lap=.5+.5*sin(uTime*.9+n*9.);
    water=mix(water,vec3(1.,.80,.82),smoothstep(.62+.35*lap,.12,edge+(detail(q*.33+uTime*.02)-.5)*.75)*(1.-bridge)*.8);
    shine=water;
  }
}else if(uLevel<1.5){
  float ripple=detail(vec2(q.x*.36+n*2.2,q.y*.09));
  vec3 sand=mix(hex(0xc67f49),hex(0xf0b878),n)*(.80+.24*fine+.16*ripple);
  sand=mix(sand,hex(0x8f7a45),smoothstep(.56,.70,detail(q*.07+.5))*.42);sand=mix(sand,hex(0xa9552f),smoothstep(.58,.7,big)*.45);
  float rock=smoothstep(.16,.38,steep+(fine-.5)*.14);
  c=mix(sand,strata(h,q,1.),rock);
}else{
  float lake=smoothstep(3590.,3700.,q.y),gallery=smoothstep(1740.,1850.,q.y)*smoothstep(3570.,3480.,q.y);
  vec3 snow=mix(hex(0xb7cfee),hex(0xf6fbff),smoothstep(.25,.7,n*.6+fine*.4));
  snow+=pow(detail(q*2.9),9.)*2.5*smoothstep(50.,6.,reach);
  vec3 cliff=mix(hex(0x2f4b78),hex(0x7199c8),fine)*(.7+.5*grit),blue=mix(hex(0x2f86c4),hex(0xa9e4fb),smoothstep(.2,.8,detail(vec2(q.y*.05+n*.4,h*.055))));
  c=mix(snow,mix(cliff,blue,gallery),smoothstep(.20,.46,steep+(fine-.5)*.2));
  float ice=lake*smoothstep(-.75,-.98,h);
  if(ice>0.){float vein=smoothstep(.012,.002,abs(detail(q*.0085)-.5))+smoothstep(.008,.002,abs(detail(q*.024+.3)-.47))*.6;
    c=mix(c,mix(hex(0x0f2f55),hex(0x2a688f),big)+vein*hex(0x8fd6ee)*.55,ice);c=mix(c,snow,smoothstep(.56,.70,detail(q*.011+.7)*.75+fine*.25)*.85*ice);sheet=ice;}
}
diffuseColor.rgb=c;`

// How far each column of ground stands from the road. Dense where canyon walls rise.
const COLUMNS=[8.3,9.3,9.7,11,12.4,13.4,14.2,15.4,16.8,18.4,20,22,24.5,27.5,31,35,40,47,56,68,84,106,136,180,250,360,540,860]

export class Land{
  constructor(parent){
    const curb=[[-8.05,.1],[-7.62,.12],[-7.24,0]]
    this.road=new Ribbon(parent,road(),[[...curb,[-4,0],[0,0],[4,0],...curb.map(([x,y])=>[-x,y]).reverse()]])
    this.rails=RAIL.map((_,i)=>rail(i,parent))
    for(const r of this.rails)r.mesh.castShadow=true
    this.soil=new Ribbon(parent,surface('ground',{roughness:.95,metalness:0,side:T.DoubleSide},{
      vary:PLACE.vary+'varying vec3 vUp;',vertex:PLACE.vertex+'vUp=normal;',pars:MIRROR+POOLS+STRATA+'vec3 shine=vec3(0.);',color:GROUND,plain:'vec3(.40)',
      rough:'float film=uLayer<5.?0.:sheet*uWet;if(film>0.)roughnessFactor=mix(.95,.5,film);',
      normal:/* glsl */`vec2 b=slope(q*.19)*.9*smoothstep(130.,10.,reach)+slope(q*.045)*1.1+(uLevel>.5&&uLevel<1.5?slope(vec2(h*.09+q.y*.02,q.y*.05))*2.2*smoothstep(.1,.4,steep):vec2(0.));
normal=normalize(normal+(viewMatrix*vec4(-b.x,0.,b.y,0.)).xyz*(1.-.8*film));`,
      light:/* glsl */`
outgoingLight+=diffuseColor.rgb*pools(vWorld,vPlace.xy)*1.6;
if(film>0.){vec3 v=normalize(vWorld-cameraPosition);float face=pow(1.-clamp(-v.y,0.,1.),3.4),wet=uLevel>1.5?.85:.42+.5*smoothstep(.45,.6,detail(q*.05+.2));
  outgoingLight=outgoingLight*(1.-face*film*.6)+mirror(vWorld,slope(q*.09)*.02,uLevel>1.5?.20:.30)*film*wet*(.05+.8*face);}
if(uLevel>1.5&&uLayer>5.){float in1=smoothstep(1740.,1850.,q.y)*smoothstep(3570.,3480.,q.y)*smoothstep(.2,.5,steep);outgoingLight+=mix(vec3(.02,.30,.55),vec3(.10,.75,.80),n)*in1*exp(-max(h,0.)*.10)*.75;}
if(wetland)outgoingLight=uLayer<4.?hex(0x2a4a86):uLayer<5.?mix(hex(0x2a2a66),uFogColor,.35):shine;`
    }),[COLUMNS.map(a=>[-a,0]).reverse(),COLUMNS.map(a=>[a,0])])
    this.soil.mesh.castShadow=true
    this.cache=new Map()
    this.rows=Array.from({length:ROWS},()=>({d:0,x:0,y:0,z:0}))
    this.rowAt=d=>{
      let row=this.cache.get(d)
      if(row)return row
      row=new Float32Array(this.soil.points.length*4)
      this.soil.points.forEach(({x},i)=>{
        const h=ground(this.level,d,x),e=Math.min(2,Math.abs(x)*.05),dx=(ground(this.level,d,x+e)-ground(this.level,d,x-e))/(2*e),dd=(ground(this.level,d+1.5,x)-ground(this.level,d-1.5,x))/3
        const l=Math.hypot(dx,1,dd)
        row.set([h,-dx/l,1/l,dd/l],i*4)
      })
      this.cache.set(d,row)
      return row
    }
  }
  use(level){
    if(this.level===level)return
    this.level=level
    this.cache.clear()
    for(const strip of [this.road,this.soil,...this.rails])strip.start=null
    this.rails.forEach((r,i)=>r.mesh.visible=i===level)
  }
  /** at(d) gives the centre of the road d metres along the course, seen from the car. */
  update(at,d,layer){
    const start=Math.floor(d/STEP)*STEP-BEHIND*STEP
    this.rows.forEach((row,i)=>{row.d=start+i*STEP;Object.assign(row,at(row.d))})
    if(this.cache.size>600)for(const key of this.cache.keys())if(key<start||key>start+ROWS*STEP)this.cache.delete(key)
    const rail=this.rails[this.level]
    this.soil.mesh.visible=true
    this.road.lay(start)
    this.road.move(this.rows)
    rail.mesh.visible=layer>0
    rail.lay(start)
    rail.move(this.rows)
    this.soil.lay(start,this.rowAt)
    this.soil.move(this.rows,this.rowAt,layer<1,this.level)
  }
}
