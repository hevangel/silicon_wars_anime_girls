export const drivers=[
  {name:'Intel',car:'Arcflow',code:'FX-01',title:'The Blue Empress',color:'#22acff',top:328,accel:19,grip:1.23},
  {name:'AMD',car:'Redstone',code:'AX-02',title:'The Crimson Challenger',color:'#ff264c',top:336,accel:23,grip:1},
  {name:'NVIDIA',car:'Blackwell',code:'NV-09',title:'The Emerald Queen',color:'#94ed31',top:352,accel:17,grip:.94}
]
export const length=5400, split=1800
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
// Simulation and scenery share each course's centre line and elevation.
export const courses=[
  {
    name:'Sunset Coast',sectors:['Palm Bay','Neon Heights','Sunset Bridge'],
    x:d=>47*Math.sin(d/135)+24*Math.sin(d/86)+12*Math.cos(d/59),
    y:d=>6*Math.sin(d/156)+2.8*Math.sin(d/87),
    fog:0xfa928e, rim:0xff5691
  },
  {
    name:'Redrock Canyon',sectors:['Cactus Flats','The Narrows','Windmill Ridge'],
    x:d=>63*Math.cos(d/147)-31*Math.sin(d/93)+9*Math.sin(d/51),
    y:d=>12*Math.cos(d/150)-3*Math.sin(d/75),
    fog:0xffc390, rim:0xff993f
  },
  {
    name:'Aurora Pass',sectors:['Pine Valley','Ice Gallery','Glacier Lake'],
    x:d=>31*Math.sin(d/84)+41*Math.cos(d/185)-13*Math.sin(d/63),
    y:d=>10*Math.sin(d/124)+5*Math.cos(d/92),
    fog:0x719fc5, rim:0x46ccff
  }
]
export const pads=Array.from({length:17},(_,i)=>({d:260+i*305,x:[0,-4,4,0,4,-4][i%6]}))

export class Race {
  constructor(index,level=0){
    this.level=level
    this.course=courses[level]
    this.index=index
    this.driver=drivers[index]
    this.d=this.x=this.v=this.side=this.time=this.sector=this.cooldown=0
    this.boost=75
    this.deployment=0
    this.left=32
    this.place=3
    this.vehicles=[]
    drivers.forEach((driver,id)=>{
      if(id===index)return
      const n=this.vehicles.length
      this.vehicles.push({id,x:n?4:-4,d:7+n*7,speed:0,target:n?88:80})
    })
    for(let i=0;i<26;i++){
      this.vehicles.push({id:-1,x:[4,0,-4,4,-4,0,4][i%7],d:350+i*132,speed:29+i%4*3})
    }
  }

  step(dt,input,notify){
    if(this.over)return
    this.time+=dt
    this.left-=dt
    this.cooldown-=dt
    const {driver,d}=this
    const roadX=this.course.x
    this.boosting=input.boost && !input.brake && this.boost>0 && this.v>8
    if(driver.code==='FX-01' || driver.code==='NV-09'){
      this.deployment=clamp(this.deployment+dt*(this.boosting?3.5:-2.5),0,1)
    }
    const target=driver.top/3.6+(this.boosting?27:0)
    const accel=this.boosting?42:input.gas?driver.accel*Number(input.gas):-11
    this.v=clamp(this.v+dt*(input.brake?-44*Number(input.brake):this.v>target?-24:accel),0,125)
    this.boost=clamp(this.boost+dt*(this.boosting?-26:input.boost?0:1.8),0,100)
    const bend=(roadX(d+6)-2*roadX(d)+roadX(d-6))/36
    const steer=input.turn*Math.min(1,this.v/23)*12*driver.grip
    const drift=clamp(bend*this.v*this.v*.077,-7,7)/driver.grip
    this.side+=(steer-drift-this.side)*(1-Math.exp(-dt*6.8))
    this.x+=this.side*dt
    if(Math.abs(this.x)>6.45){
      this.x=Math.sign(this.x)*6.45
      this.side*=-.35
      this.v=Math.max(0,this.v-Math.min(55,this.v*.9)*dt)
      if(this.cooldown<=0 && this.v>37){
        this.v*=.78
        this.cooldown=.65
        notify('Guardrail',.62,'hit')
      }
    }
    this.d+=this.v*dt
    for(const pad of pads){
      if(d<pad.d && this.d>=pad.d && Math.abs(pad.x-this.x)<1.95){
        this.boost=Math.min(100,this.boost+40)
        this.v=Math.min(125,this.v+14)
        notify('Boost charged',.85,'good')
      }
    }
    this.place=1
    for(const car of this.vehicles){
      if(car.id>=0){
        car.speed=Math.min(car.target+5*Math.sin(this.time*.7+car.id),car.speed+dt*19)
        // Rivals change lanes ahead of traffic.
        if(!car.lane && this.vehicles.some(o=>o.id<0 && o.d>car.d && o.d-car.d<45 && Math.abs(o.x-car.x)<2)){
          car.lane=car.x>1?-4:4
        }
        if(car.lane){
          car.x+=clamp(car.lane-car.x,-dt*7,dt*7)
          if(Math.abs(car.x-car.lane)<.01)car.lane=null
        }
      }
      car.d+=car.speed*dt
      if(car.id>=0 && car.d>this.d)this.place++
      const gap=car.d-this.d, dx=this.x-car.x
      if(gap>0 && gap<4.6 && Math.abs(dx)<1.92 && this.cooldown<=0 && this.v>car.speed){
        this.v=Math.max(15,car.speed*.85)
        this.side=(dx>=0?1:-1)*10
        this.cooldown=1
        notify('Contact',.8,'hit')
      }
    }
    if(this.d>=length || this.left<=0){
      this.over=true
      this.finished=this.d>=length
    }else if(this.d>=(this.sector+1)*split){
      this.sector++
      this.left+=24
      notify('Checkpoint  +24 s',1.6,'good')
    }
  }
}
