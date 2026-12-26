// A simple driver for the demos. It picks the freest lane, steers there and boosts now and then.
import {clamp,pads} from '../race.js'

export function drive(race,boost=true){
  const {d,x,v,driver,course}=race
  const room=lane=>Math.min(110,...race.vehicles.filter(c=>c.d>d-5&&c.d<d+230&&Math.min(Math.abs(c.x-lane),Math.abs((c.lane??c.x)-lane))<2.7).map(c=>c.d<d+6?0:(c.d-d)*28/Math.max(8,v-c.speed)))
  const pad=pads.find(p=>p.d>d+10&&p.d<d+190)
  const score=lane=>room(lane)+(pad?.x===lane?22:0)+(race.lane===lane?14:0)-Math.abs(lane-x)*2.5
  race.lane=[0,-4,4].reduce((best,lane)=>score(lane)>score(best)?lane:best)
  // room is the distance, counted shorter for cars that come closer quickly.
  // Ask for enough steering to reach the lane, plus what the bend takes away
  const bend=(course.x(d+6)-2*course.x(d)+course.x(d-6))/36,drift=clamp(bend*v*v*.077,-7,7)/driver.grip
  const turn=clamp((clamp((race.lane-x)*2.4,-9,9)+drift)/(12*driver.grip*Math.max(.2,Math.min(1,v/23))),-1,1)
  race.burn=boost&&race.boost>(race.burn?14:72)&&room(race.lane)>30
  return {gas:true,brake:false,boost:race.burn,turn}
}
