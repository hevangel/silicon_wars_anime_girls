// Light, air and weather of each course. Changing the time of day only takes edits here.
// Angles are in radians. az 0 is straight ahead, positive is to the right. el is height above the horizon.
export const LOOKS=[
  { // Sunset Coast: a low sun ahead, neon and a road still wet from the rain
    sun:[.2,.1], cast:[.34,.3], light:0xff9456, power:3.1,
    above:0x8c78e6, below:0xc85a86, lift:1.25, fill:0xff9ad0, fillPower:1.35,
    fog:0x94509a, haze:0xf08a62, near:36, reach:235, shine:.95,
    wet:.9, headlights:.55, lamp:0xffbe7d, lampPower:1.15, particles:0xffc48c, menu:[5000,0]
  },
  { // Redrock Canyon: high, hot sun and pale dust in the distance
    sun:[.62,.62], cast:[.72,.72], light:0xffe0b0, power:3.0,
    above:0x9fd0ff, below:0xd98a58, lift:.95, fill:0xffd9b0, fillPower:.4,
    fog:0xdcb092, haze:0xf6d6a8, near:60, reach:330, shine:.8,
    wet:0, headlights:0, lamp:0, lampPower:0, particles:0xe0a066, menu:[2100,0]
  },
  { // Aurora Pass: moonlight, green light from above and ice on the road
    sun:[-.5,.42], cast:[-.6,.62], light:0xa9ccff, power:1.7,
    above:0x6fd0d8, below:0x4a6cae, lift:1.15, fill:0x59ffc0, fillPower:.6,
    fog:0x2f6288, haze:0x86cbe0, near:30, reach:215, shine:.9,
    wet:.6, headlights:.9, lamp:0xffb469, lampPower:1.2, particles:0xe6f6ff, menu:[620,0]
  }
]
// What the picture is made of, bottom to top. The game shows them all. world.setLayer(n) stops after n.
export const LAYERS=['boxes','shapes','surface','light','sky','mirror','glow','particles','speed']
