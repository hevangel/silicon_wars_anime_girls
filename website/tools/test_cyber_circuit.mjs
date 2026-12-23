import test from 'node:test'
import assert from 'node:assert/strict'
import {Race,drivers,length,pads} from '../games/cyber-circuit/race.js'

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

test('a rear-end collision slows the player and triggers contact',()=>{
  const race=new Race(2)
  race.v=80
  race.vehicles=[{id:-1,x:0,d:5,speed:32}]
  const events=[]
  race.step(step,{turn:0,gas:true},s=>events.push(s))
  assert.deepEqual(events,['Contact'])
  assert.ok(race.v<32)
})

for(const [index,driver] of drivers.entries()){
  test(driver.name+' can win with ordinary steering and boost inputs',()=>{
    const race=new Race(index)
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
