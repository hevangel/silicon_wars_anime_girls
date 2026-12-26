// Two drawings of one race: through the game's camera, and from outside. The rules come straight
// from race.js, so what you change there changes here too.
import {Race,clamp,courses,drivers,pads,split} from '../race.js'
import {drive} from './pilot.js'

const STEP=1/90,WIDE=7,INK={
  sky:[29,20,66],glow:[196,84,140],ground:[[44,33,84],[50,38,94]],road:[[70,64,104],[75,69,110]],kerb:[[226,60,96],[240,236,246]],
  rail:'#ff62a8',you:'#ff3d5e',rivals:['#36a9ff',null,'#8fe03a'],traffic:'#cdbfe0',camera:'#5ae8ff',yellow:'#efff4d',cyan:'#5ae8ff',orange:'#ff9d42'
}
const css=([r,g,b],a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
const SUN=unit([.45,.8,.4])

// Where the outside view looks, and from where. The car is at 0, and minus z is straight ahead.
const OUTSIDE=[
  {at:[0,0,-112],from:[136,140,136]},
  {at:[0,.2,-2.6],from:[7,13.5,11.5]},
  {at:[0,0,-40],from:[36,34,34]},
  {at:[0,0,-46],from:[44,46,34]},
  {at:[0,1.2,-.4],from:[21,9.5,12]}
]
const START=[420,640,300,900,1250]

/** The three waves inside a course formula, read from its own source text. */
export const waves=f=>[...String(f).matchAll(/([+-]?\d*\.?\d+)\s*\*\s*Math\.(sin|cos)\(d\/(\d+)\)/g)].map(([,size,kind,length])=>d=>size*Math[kind](d/length))

class View{
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d')}
  begin({eye,aim,fov},{lift=0,sky=false}={}){
    const {canvas,c}=this,ratio=Math.min(2,devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
    c.setTransform(ratio,0,0,ratio,0,0)
    c.lineJoin='round'
    Object.assign(this,{w,h,eye,cy:h/2-lift})
    this.f=unit(sub(aim,eye))
    this.r=unit(cross(this.f,[0,1,0]))
    this.u=cross(this.r,this.f)
    this.k=h/2/(Math.tan(fov*Math.PI/360)*Math.max(1,1.25/(w/h)))
    const fill=c.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,css(INK.sky))
    fill.addColorStop(sky?.42:1,css(sky?INK.glow:[22,16,50]))
    c.fillStyle=fill
    c.fillRect(0,0,w,h)
  }
  local(p){const q=sub(p,this.eye);return [dot(q,this.r),dot(q,this.u),dot(q,this.f)]}
  flat([x,y,z]){return [this.w/2+x/z*this.k,this.cy-y/z*this.k]}
  point(p){const q=this.local(p);return q[2]>.3?this.flat(q):null}
  /** A line or a filled shape, cut where it passes behind the camera. */
  path(points,{stroke,fill,width=1.5,close=false,dash}={}){
    const c=this.c,L=points.map(p=>this.local(p)),out=[],near=.3
    for(let i=0;i<L.length+(close?1:0);i++){
      const b=L[i%L.length],a=i?L[(i-1)%L.length]:null
      if(a&&(a[2]>near)!==(b[2]>near)){const t=(near-a[2])/(b[2]-a[2]);out.push([...mix(a,b,t).slice(0,2),near+1e-3])}
      if(b[2]>near)out.push(b)
    }
    if(out.length<2)return
    c.beginPath()
    out.forEach((q,i)=>c[i?'lineTo':'moveTo'](...this.flat(q)))
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash||[]);c.stroke();c.setLineDash([])}
  }
  /** A solid box standing at `base`, turned by `yaw`. The sides that face away are left out. */
  box(base,yaw,[x,y,z],[w,h,l],color){
    const s=Math.sin(yaw),co=Math.cos(yaw),turn=([a,b,c])=>[a*co+c*s,b,c*co-a*s]
    const corner=(i,j,k)=>add(base,turn([x+i*w/2,y+j*h/2,z+k*l/2]))
    for(const [n,q] of [[[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[[0,0,-1],[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],[[1,0,0],[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]]]){
      const face=q.map(c=>corner(...c)),normal=turn(n)
      if(dot(normal,sub(this.eye,face[0]))<=0)continue
      const shade=css(rgb(color).map(v=>v*(.5+.55*Math.max(0,dot(normal,SUN)))))
      this.path(face,{fill:shade,stroke:shade,width:.6,close:true})
    }
  }
  car(base,yaw,color,racer=true){
    const parts=racer?[[[0,.36,0],[1.15,.42,4.3],color],[[0,.62,.5],[.7,.4,2.2],color],[[0,.72,-.35],[.5,.3,.7],'#191430'],[[0,.22,-2.2],[1.9,.12,.5],color],[[0,1,2.1],[1.9,.12,.55],color],
      ...[-1,1].flatMap(s=>[-1.45,1.6].map(z=>[[s*.86,.36,z],[.36,.72,.72],'#231d40']))]
      :[[[0,.55,0],[1.85,.65,4.4],color],[[0,1.05,.2],[1.5,.5,2.1],'#3a3260']]
    const away=([x,y,z])=>{const s=Math.sin(yaw),c=Math.cos(yaw);return Math.hypot(...sub(add(base,[x*c+z*s,y,z*c-x*s]),this.eye))}
    for(const [at,size,c] of parts.sort((a,b)=>away(b[0])-away(a[0])))this.box(base,yaw,at,size,c)
  }
  /** An arrow lying flat, from a to b. */
  arrow(a,b,color,width=.5){
    const d=sub(b,a),l=Math.hypot(...d)
    if(l<.12)return
    const f=d.map(v=>v/l),s=[-f[2],0,f[0]],head=Math.min(l,width*1.9),neck=add(b,f,-head),p=(o,k)=>add(o,s,k*width)
    this.path([p(a,-.5),p(neck,-.5),p(neck,-1.25),b,p(neck,1.25),p(neck,.5),p(a,.5)],{fill:color,stroke:'#150f33',width:1.5,close:true})
  }
  label(p,text,color,dy=-14){
    const at=this.point(p)
    if(!at)return
    this.tag(at[0],at[1]+dy,text,color)
  }
  tag(x,y,text,color,low=this.h-10){
    const c=this.c
    c.font='700 14px system-ui, sans-serif'
    c.textAlign='center'
    const half=c.measureText(text).width/2+7
    x=clamp(x,half,this.w-half)
    y=clamp(y,54,low)
    c.fillStyle='#120c2be0'
    c.beginPath()
    c.roundRect(x-half,y-15,half*2,21,5)
    c.fill()
    c.fillStyle=color
    c.fillText(text,x,y)
  }
}

export class Lab{
  constructor({seen,outside}){
    this.seen=new View(seen)
    this.outside=new View(outside)
    this.input=null
    this.go(0)
  }
  /** topic: 0 road, 1 car, 2 boost, 3 rivals, 4 camera */
  go(topic){
    this.topic=topic
    this.value=null // what the slider says, or null for the game's own number
    this.orbit={yaw:0,pitch:0}
    this.boost=this.time=0
    this.history=[]
    this.news=null
    const r=this.race=new Race(1,0),d=START[topic]
    r.d=d
    r.v=82
    r.sector=2
    r.left=1e9
    r.vehicles.forEach((c,i)=>{if(c.id>=0){c.d=d+(topic===3?16+i*26:60+i*40);c.speed=c.target-6}else c.d=d+(topic===3?80:40)+(i-2)*132})
    for(let i=0;i<120;i++)this.tick()
  }
  tick(){
    const r=this.race,{topic,value}=this,base=drivers[1],input=this.input||drive(r,topic!==3)
    this.turn=input.turn
    const bends=topic===0&&value!==null?value/100:1
    r.course=bends===1?courses[0]:{...courses[0],x:d=>courses[0].x(d)*bends}
    r.driver={...base,grip:topic===1&&value!==null?value/100:base.grip,top:base.top+(topic===2&&value!==null&&input.boost&&r.boost>0?value-97.2:0)}
    if(topic===3)r.vehicles.forEach((c,i)=>{if(c.id>=0)c.target=(value??288)/3.6+i*8})
    r.over=false
    r.step(STEP,input,(text,seconds,mood)=>{this.news={text,mood,until:this.time+.9}})
    this.time+=STEP
    this.boost+=((r.boosting?1:0)-this.boost)*(1-Math.exp(-STEP*(r.boosting?7:3.4)))
    // Cars that are out of sight come back at the other end, so there is always something to see
    for(const c of r.vehicles){
      if(c.id<0){if(c.d<r.d-60)c.d+=26*132}
      else if(c.d<r.d-(topic===3?22:70))c.d=r.d+(topic===3?100:170)
      else if(c.d>r.d+(topic===3?150:260))c.d=r.d-(topic===3?18:45)
    }
    if(r.d>4700)for(const c of [r,...r.vehicles])c.d-=4200
    if((this.beat=(this.beat||0)+1)%9===0){
      this.history.push([r.v*3.6,r.boosting])
      if(this.history.length>110)this.history.shift()
    }
  }
  update(dt){
    for(let n=Math.min(8,Math.round(dt/STEP));n>0;n--)this.tick()
    this.draw()
  }
  /** The camera of the game, as in world.js. With another lens it moves so the car stays the same size. */
  camera(){
    const {x,v,side}=this.race,b=this.boost,fov=54+Math.min(6,v*.062)+b*9
    const cam={eye:[x*.83,3.05-b*.42,7.48-b*.55],aim:[x*.84+side*.03,.98,-9],fov}
    if(this.topic!==4||this.value===null)return cam
    const f=unit(sub(cam.aim,cam.eye)),near=dot(sub([x,.5,0],cam.eye),f),d=near*Math.tan(fov*Math.PI/360)/Math.tan(this.value*Math.PI/360)
    return {eye:add(cam.eye,f,near-d),aim:cam.aim,fov:this.value}
  }
  draw(){
    const {topic,orbit}=this,cam=this.camera(),{at,from}=OUTSIDE[topic],o=sub(from,at),flat=Math.hypot(o[0],o[2]),r=Math.hypot(...o)
    const yaw=Math.atan2(o[0],o[2])+orbit.yaw,pitch=clamp(Math.atan2(o[1],flat)+orbit.pitch,.06,1.45)
    const eye=add(at,[Math.sin(yaw)*Math.cos(pitch)*r,Math.sin(pitch)*r,Math.cos(yaw)*Math.cos(pitch)*r])
    this.seen.begin(cam,{sky:true})
    this.scene(this.seen,cam,false)
    this.dash(this.seen)
    this.outside.begin({eye,aim:at,fov:42},{lift:topic===0?64:topic===2?44:0})
    this.scene(this.outside,cam,true)
    if(topic===0)this.wavePanel(this.outside)
    if(topic===2)this.speedPanel(this.outside)
  }

  scene(view,cam,outside){
    const r=this.race,{topic}=this,{d,x:roadX,y:roadY}={d:r.d,...r.course},sx=(roadX(d+1)-roadX(d-1))/2,sy=(roadY(d+1)-roadY(d-1))/2,x0=roadX(d),y0=roadY(d)
    const at=(m,side=0,up=0)=>[roadX(m)-x0-(m-d)*sx+side,roadY(m)-y0-(m-d)*sy+up,d-m]
    if(!outside){
      const a=.2-Math.atan(sx)*.42,sun=view.point(add(view.eye,[Math.sin(a)*900,88,-Math.cos(a)*900]))
      if(sun){view.c.fillStyle='#ffd76a';view.c.beginPath();view.c.arc(...sun,view.h*.105,0,7);view.c.fill()}
    }
    // The course: strips of ground, road and kerb, 112 of them, as in the game
    const start=Math.floor(d/4)*4-20,rows=Array.from({length:outside&&topic?70:112},(_,i)=>start+i*4)
    const land=outside?(topic?26:46):170,fog=outside?[22,16,50]:mix(INK.sky,INK.glow,.82)
    const strips=rows.slice(0,-1).reverse(),things=this.things(at,outside)
    const strip=(a,b,m,left,right,color,up=0)=>view.path([at(a,left,up),at(a,right,up),at(b,right,up),at(b,left,up)],{fill:color,stroke:color,width:.7,close:true})
    for(const m of strips){
      const b=m+4,far=outside?clamp((m-d-250)/300,0,.6):clamp((m-d-70)/330,0,.94),paint=c=>css(mix(c,fog,far)),band=Math.floor(m/20)&1
      strip(m,b,m,-land,land,paint(INK.ground[band]),-.1)
      strip(m,b,m,-WIDE,WIDE,paint(INK.road[band]))
      for(const s of [-1,1])strip(m,b,m,s*WIDE,s*(WIDE+.8),paint(INK.kerb[Math.floor(m/8)&1]))
      if(m%16<8)for(const s of [-2,2])strip(m,b,m,s-.09,s+.09,paint([245,240,255]))
      for(const pad of pads)if(pad.d>=m&&pad.d<b)this.pad(view,at,pad)
      if(!outside)while(things.length&&things[0].m-3>=m)things.shift().draw(view)
    }
    for(const s of [-1,1])view.path(rows.map(m=>at(m,s*(WIDE+1),.75)),{stroke:INK.rail,width:outside?1.6:2.4})
    if(outside)things.sort((a,b)=>Math.hypot(...sub(b.at,view.eye))-Math.hypot(...sub(a.at,view.eye)))
    for(const t of things)t.draw(view)
    if(topic===1)this.pushes(view,outside)
    if(!outside)return
    if(topic===0){
      view.path([at(rows.at(-1),-14),at(rows.at(-1),14)],{stroke:INK.yellow,width:3})
      view.path([at(rows[0],-14),at(rows[0],14)],{stroke:INK.orange,width:3})
      view.label(at(rows.at(-1)),'New road is added here',INK.yellow,-14)
      view.label(at(rows[0]),'Old road is taken away',INK.orange,topic===0?34:30)
    }
    // The game's camera and what it can see
    const {eye,fov}=cam,f=unit(sub(cam.aim,eye)),right=unit(cross(f,[0,1,0])),up=cross(right,f),reach=topic===4?Math.max(12,dot(sub([r.x,0,-5],eye),f)):topic?30:60
    const high=Math.tan(fov*Math.PI/360)*reach,corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>add(add(add(eye,f,reach),right,high*1.25*i),up,high*j))
    if(topic!==1&&topic!==3){
      for(const p of corners)view.path([eye,p],{stroke:'#5ae8ffa0',width:1.3})
      view.path(corners,{stroke:'#5ae8ffd0',fill:'#5ae8ff14',close:true,width:1.6})
    }
    if(topic===4||topic===0){
      const s=topic?.62:2.6,yaw=-Math.atan2(f[0],-f[2])
      view.box(eye,yaw,[0,0,0],[s,s*.8,s*1.3],'#36b4cc')
      view.box(eye,yaw,[0,0,-s*.85],[s*.55,s*.55,s*.45],'#a5f3ff')
      view.label(eye,'Game camera',INK.camera,-22)
    }
    if(topic!==1)view.label([r.x,1,0],'You','#ff9aab',topic===4?-34:topic===0?32:-22)
  }

  /** Everything that stands on the road or beside it, farthest first. */
  things(at,outside){
    const r=this.race,{topic}=this,{d}=r,out=[],far=outside?(topic?230:400):380,near=outside?20:6
    const put=(m,draw)=>{if(m>d-near&&m<d+far)out.push({m,at:at(m),draw})}
    const palm=(m,s)=>put(m,v=>{
      const p=at(m,s*11),top=add(p,[-s*.7,6.4,0])
      v.path([p,add(p,[-s*.15,3.4,0]),top],{stroke:'#6b4a7c',width:clamp(v.k*.32/Math.max(1,v.local(p)[2]),1,14)})
      for(let i=0;i<7;i++){const a=i*.9,c=Math.cos(a)*2.7,e=Math.sin(a)*2.7;v.path([top,add(top,[c*.55,.55,e*.55]),add(top,[c,-.9,e])],{stroke:'#2fae8a',width:clamp(v.k*.3/Math.max(1,v.local(p)[2]),1,12)})}
    })
    for(let m=Math.floor((d-near)/36)*36;m<d+far;m+=36){palm(m,-1);if(!outside||topic!==1&&topic!==4)palm(m+18,1)} // the near side would hide the car
    for(let i=1;i<4;i++)put(i*split,v=>{for(const s of [-1,1])v.box(at(i*split,s*8.4),0,[0,3.4,0],[.5,6.8,.5],'#6b5fa8');v.box(at(i*split),0,[0,6.6,0],[17.3,1.3,.5],INK.yellow)})
    for(const c of r.vehicles)put(c.d,v=>{
      const p=at(c.d,c.x),q=at(c.d+1,c.x),yaw=-Math.atan(q[0]-p[0]),rival=c.id>=0,color=rival?INK.rivals[c.id]:INK.traffic
      if(topic===3&&outside){
        // What a rival checks, and the box that counts as a crash
        const zone=(a,b,w,look)=>v.path([at(a,c.x-w,.06),at(a,c.x+w,.06),at(b,c.x+w,.06),at(b,c.x-w,.06)],{...look,close:true})
        if(rival)zone(c.d+3,c.d+45,2,{fill:c.lane?'#ff9d4266':'#efff4d30',stroke:c.lane?INK.orange:INK.yellow})
        else zone(c.d-4.6,c.d+2.2,1.92,{fill:'#ff4d6240',stroke:'#ff4d62'})
      }
      v.car(p,yaw,color,rival)
      if(outside&&topic===3)v.label(add(p,[0,1.4,0]),rival?(c.lane?'Changing lane':drivers[c.id].name):'Traffic',rival?color:'#e6dcf5',-12)
    })
    put(d,v=>{
      if(this.boost>.05)for(const [w,l,color] of [[.34,3.4,'#3fd2ffb0'],[.18,2,'#e8fbff']])v.path([[r.x-w,.5,2.2],[r.x+w,.5,2.2],[r.x,.5,2.2+l*this.boost*(1+.15*Math.sin(this.time*50))]],{fill:color,close:true})
      v.car([r.x,0,0],-r.side*.022,INK.you)
    })
    return out.sort((a,b)=>b.m-a.m)
  }
  pad(view,at,{d,x}){
    for(let i=0;i<3;i++){
      const z=d-2.6+i*1.9
      view.path([at(z,x-1.5,.04),at(z+1.6,x,.04),at(z,x+1.5,.04),at(z+.8,x+1.5,.04),at(z+2.4,x,.04),at(z+.8,x-1.5,.04)],{fill:INK.cyan,close:true})
    }
  }
  /** Steering against the bend, drawn as arrows on the road. */
  pushes(view,outside){
    const r=this.race,{x,v,driver,d}=r,{x:roadX}=r.course,bend=(roadX(d+6)-2*roadX(d)+roadX(d-6))/36
    const drift=clamp(bend*v*v*.077,-7,7)/driver.grip,push=(this.turn??0)*Math.min(1,v/23)*12*driver.grip,k=.42
    view.arrow([x,.08,-4],[x+clamp(push,-15,15)*k,.08,-4],INK.cyan,.7)
    view.arrow([x,.08,-6.4],[x-clamp(drift,-15,15)*k,.08,-6.4],INK.orange,.7)
    if(!outside)return
    view.label([x+Math.sign(push||1)*(2+Math.abs(clamp(push,-15,15))*k),.1,-4],'Steering',INK.cyan,5)
    view.label([x-Math.sign(drift||1)*(2+Math.abs(clamp(drift,-15,15))*k),.1,-6.4],'The bend',INK.orange,5)
    view.arrow([x,.08,3.4],[x+r.side*k,.08,3.4],'#ffffff',.36)
    view.label([x,.1,3.4],'Slides this way','#fff',30)
  }
  /** Speed, boost and news, as the player sees them. */
  dash(view){
    const {c,w,h}=view,r=this.race
    const wide=w<420?92:130
    c.textAlign='right'
    c.font=`italic 800 ${w<420?18:26}px system-ui, sans-serif`
    c.fillStyle='#fff'
    c.fillText(Math.round(r.v*3.6)+' km/h',w-16,h-34)
    c.fillStyle='#ffffff30'
    c.fillRect(w-16-wide,h-24,wide,9)
    c.fillStyle=r.boosting?INK.cyan:INK.yellow
    c.fillRect(w-16-wide,h-24,wide*r.boost/100,9)
    if(this.news&&this.news.until>this.time){
      c.textAlign='center'
      c.font='italic 800 28px system-ui, sans-serif'
      c.fillStyle=this.news.mood==='hit'?'#ff6d84':INK.yellow
      c.strokeStyle='#150f33'
      c.lineWidth=6
      c.strokeText(this.news.text,w/2,h*.3)
      c.fillText(this.news.text,w/2,h*.3)
    }
  }
  panel(view,title){
    const {c,w,h}=view,top=h-104
    c.fillStyle='#120c2bea'
    c.fillRect(0,top,w,104)
    c.fillStyle='#c9bfe6'
    c.font='600 13.5px system-ui, sans-serif'
    c.textAlign='left'
    c.fillText(title,12,top+18)
    return {top:top+24,mid:top+62,tall:74}
  }
  wavePanel(view){
    const {c,w}=view,{mid}=this.panel(view,'Three waves, added together, make the bends'),{d,course}=this.race,parts=waves(courses[0].x),k=(this.value??100)/100
    const y=v=>mid-clamp(v*.32,-36,38)
    const line=(f,color,width)=>{
      c.beginPath()
      for(let px=0;px<=w;px+=3)c[px?'lineTo':'moveTo'](px,y(f(d-60+px/w*900)))
      c.strokeStyle=color
      c.lineWidth=width
      c.stroke()
    }
    parts.forEach((f,i)=>line(m=>f(m)*k,['#7d8cff','#ff7ab8','#4fd8b0'][i%3],1.4))
    line(course.x,INK.yellow,3.5)
    c.fillStyle=INK.you
    c.strokeStyle='#fff'
    c.lineWidth=2
    c.beginPath()
    c.arc(w*60/900,y(course.x(d)),6,0,7)
    c.fill()
    c.stroke()
  }
  speedPanel(view){
    const {c,w}=view,{top,tall}=this.panel(view,'Speed over the last ten seconds. Blue: boosting'),H=this.history,y=v=>top+tall-clamp((v-240)/220,0,1)*(tall-8)-3
    c.lineWidth=3.5
    c.lineCap='round'
    for(let i=1;i<H.length;i++){
      c.beginPath()
      c.moveTo((i-1)/109*w,y(H[i-1][0]))
      c.lineTo(i/109*w,y(H[i][0]))
      c.strokeStyle=H[i][1]?INK.cyan:INK.yellow
      c.stroke()
    }
  }
}
