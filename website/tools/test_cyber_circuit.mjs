import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from '../games/cyber-circuit/garage/three.min.js'
import {aeroRig} from '../games/cyber-circuit/garage/aero.js'
import {Race,drivers,courses,length,pads} from '../games/cyber-circuit/race.js'

import {TouchControls,TiltControls} from '../games/cyber-circuit/touch.js'

const step=1/90
const silent=()=>{}

test('waiting at the start times out without moving',()=>{
  const race=new Race(0)
  for(let n=0;n<33*90;n++)race.step(step,{turn:0},silent)
  assert.ok(race.over && !race.finished)
  assert.equal(race.d,0)
})

test('pad, boost, brake and guardrail change speed and energy',()=>{
  const r=new Race(1)
  r.d=pads[0].d-.01
  r.v=50
  r.step(step,{turn:0,gas:true},silent)
  assert.equal(r.boost,100)
  assert.ok(r.v>63)
  r.step(step,{turn:1,gas:true,boost:true},silent)
  assert.ok(r.boosting && r.boost<100)
  const v=r.v
  r.step(step,{turn:1,boost:true,brake:true},silent)
  assert.ok(!r.boosting && r.v<v)
  r.x=6.45
  r.step(step,{turn:1},silent)
  assert.ok(r.x<=6.45 && r.cooldown>0)
})

test('FX-01 and NV-09 deploy active aero during boost and retract it afterwards',()=>{
  for(const [index,driver] of drivers.entries()){
    const race=new Race(index)
    race.v=42
    assert.equal(race.deployment,0)
    const boost={turn:0,gas:true,boost:true}
    race.step(step,boost,silent)
    const active=['FX-01','NV-09'].includes(driver.code)
    if(active)assert.ok(race.deployment>0 && race.deployment<1)
    for(let i=0;i<32;i++)race.step(step,boost,silent)
    assert.equal(race.deployment,active?1:0)
    for(let i=0;i<40;i++)race.step(step,{turn:0,gas:true},silent)
    assert.equal(race.deployment,0)
  }
})

test('Blackwell’s GLB extends its rear wing and both exhausts, then resets',async()=>{
  const url=new URL('../games/cyber-circuit/garage/nv09.glb',import.meta.url)
  const data=await readFile(url)
  const {scene,animations}=await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const deploy=aeroRig(scene,animations)
  const wing=scene.getObjectByName('Active_wing')
  const jets=scene.getObjectByName('Jet_nozzles')
  const initialWing=wing.position.clone(),initialJets=jets.position.clone()
  deploy(1)
  assert.ok(wing.position.y>initialWing.y)
  assert.ok(jets.position.x>initialJets.x)
  deploy(0)
  assert.ok(wing.position.equals(initialWing))
  assert.ok(jets.position.equals(initialJets))
})

test('Redstone matches the sheet footprint and embeds the livery with texture coordinates',async()=>{
  const data=await readFile(new URL('../games/cyber-circuit/garage/ax02.glb',import.meta.url))
  // Inspect the GLB manifest without needing a browser image decoder.
  const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  const parts=gltf.meshes.flatMap(mesh=>mesh.primitives)
  const bounds=parts.map(p=>gltf.accessors[p.attributes.POSITION])
  const span=i=>Math.max(...bounds.map(b=>b.max[i]))-Math.min(...bounds.map(b=>b.min[i]))
  assert.ok(Math.abs(span(0)-5.02)<.01)
  assert.ok(Math.abs(span(2)-2.05)<.01)
  assert.equal(Math.min(...bounds.map(b=>b.min[1])),0)
  const maps=[]
  for(const {material,attributes} of parts){
    const map=gltf.materials[material].pbrMetallicRoughness.baseColorTexture
    if(!map)continue
    assert.equal(gltf.accessors[attributes.TEXCOORD_0].count,gltf.accessors[attributes.POSITION].count)
    const image=gltf.images[gltf.textures[map.index].source]
    assert.ok(gltf.bufferViews[image.bufferView].byteLength>0)
    maps.push(image.name)
  }
  for(const panel of ['02 nose','Sidepod 1','Sidepod -1'])assert.ok(maps.includes(panel))
})

test('a rear-end collision slows the player and triggers contact',()=>{
  const race=new Race(2)
  race.v=80
  race.vehicles=[{id:-1,x:0,d:5,speed:32}]
  const events=[]
  race.step(step,{turn:0,gas:true},s=>events.push(s))
  assert.deepEqual(events,['Contact'])
  assert.ok(race.v<32)
})

for(const [level,course] of courses.entries())for(const [index,driver] of drivers.entries()){
  test(course.name+' — '+driver.name+' can win with ordinary steering and boost inputs',()=>{
    const race=new Race(index,level)
    // Pick a lane ten times a second, steering away from the nearest car.
    for(let n=0;n<810 && !race.over;n++){
      const car=race.vehicles.filter(v=>v.d>race.d && v.d<race.d+65).sort((a,b)=>a.d-b.d)[0]
      const lane=car && Math.abs(car.x)<2.4 ? (car.x>0?-4:4) : 0
      const delta=lane-race.x-race.side*.12
      const input={gas:true,boost:race.boost>15,turn:Math.abs(delta)>.35?Math.sign(delta):0}
      for(let j=0;j<9;j++)race.step(step,input,silent)
    }
    assert.ok(race.finished && race.d>=length)
    assert.equal(race.sector,2)
    assert.equal(race.place,1)
    assert.ok(Math.abs(race.time+race.left-80)<.001)
  })
}

test('drag is relative with a dead zone, proportional steering and diagonal inputs',()=>{
  const touch=new TouchControls()
  const read=()=>touch.read('drag',390,844)
  touch.start(2,340,435)
  assert.equal(read().turn,0)
  touch.move(2,334,437)
  assert.equal(read().turn,0)
  touch.move(2,300,365)
  assert.ok(read().turn<0 && read().turn> -1 && read().boost)
  touch.move(2,180,540)
  assert.deepEqual(read(),{turn:-1,brake:true,boost:false})
  touch.end(2)
  assert.deepEqual(read(),{turn:0,brake:false,boost:false})
})

test('arcade steers on either side, boosts with both and brakes on a downward swipe',()=>{
  const touch=new TouchControls()
  const read=()=>touch.read('classic',844,390)
  touch.start(1,140,120)
  assert.equal(read().turn,-1)
  touch.start(2,665,120)
  assert.deepEqual(read(),{turn:0,brake:false,boost:true})
  touch.end(1)
  assert.equal(read().turn,1)
  touch.move(2,680,230)
  assert.deepEqual(read(),{turn:0,brake:true,boost:false})
  touch.clear()
  assert.equal(read().brake,false)
})

for(const angle of [0,90,180,270]){
  test('tilt axes and acceleration at '+angle+' degrees',()=>{
    const tilt=new TiltControls()
    tilt.update(null,null,angle)
    assert.ok(!tilt.center)
    tilt.update(0,0,angle)
    const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
    tilt.update(25*s,25*c,angle)
    assert.equal(tilt.read().turn,1)
    tilt.update(-25*s,-25*c,angle)
    assert.equal(tilt.read().turn,-1)
    tilt.update(-18*c,18*s,angle)
    assert.equal(tilt.read().gas,1)
    tilt.update(18*c,-18*s,angle)
    assert.equal(tilt.read().brake,1)
    tilt.reset()
    tilt.update(26,8,angle)
    assert.equal(tilt.read().turn,0)
    assert.equal(tilt.read().gas,0)
  })
}

test('the tutorial driver finishes every course with every car',async()=>{
  const {drive}=await import('../games/cyber-circuit/tutorial/pilot.js')
  for(let level=0;level<3;level++)for(let car=0;car<3;car++){
    const race=new Race(car,level)
    let hits=0
    while(!race.over)race.step(1/90,drive(race),(text,seconds,mood)=>{if(mood==='hit')hits++})
    assert.ok(race.finished,`course ${level}, car ${car}`)
    assert.ok(hits<6,`${hits} crashes`)
  }
})

test('the tutorial reads the waves of every course from its formula',async()=>{
  const {waves}=await import('../games/cyber-circuit/tutorial/lab.js')
  for(const {x} of courses){
    const parts=waves(x)
    assert.equal(parts.length,3)
    for(const d of [0,777,4100])assert.ok(Math.abs(parts.reduce((sum,f)=>sum+f(d),0)-x(d))<1e-9)
  }
})
