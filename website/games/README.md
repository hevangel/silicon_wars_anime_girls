# Silicon Wars Games

Open [Games](index.html) from the Season One menu.

## Cyber Circuit

Serve the repository root and open [the game](cyber-circuit/) in a WebGL 2 browser. The [garage](cyber-circuit/garage/) and the game share three GLBs and a local Three.js 0.180.0 bundle. Both use relative paths. The game looks up the character art root in `website/data/site.json` and uses the Intel, AMD and NVIDIA character and expression sheets. GitHub Pages staging includes these six files.

Select the [Intel FX-01 Arcflow](cyber-circuit/garage/fx01.glb) or [NVIDIA NV-09 Blackwell](cyber-circuit/garage/nv09.glb) in the garage and use **Boost aero** to preview the moving rear wing and exhausts. Boosting in a race plays the same animation embedded in each GLB. Blackwell’s paired thrusters produce two green flames.

Pick a course and control mode on the driver screen. Each course has its own layout and three sectors covering 5.4 km. Both checkpoints add 24 seconds. Finish to unlock the Next Course shortcut or choose any course from the menu. The browser saves the control mode and best times per car and course.

- **Sunset Coast** runs from Palm Bay through Neon Heights to Sunset Bridge.
- **Redrock Canyon** winds through Cactus Flats, The Narrows and Windmill Ridge.
- **Aurora Pass** climbs from Pine Valley into the Ice Gallery and ends at Glacier Lake.

### Controls

Both portrait and landscape are supported. The whole race view accepts touch input.

- **Analog Drag** starts a floating stick under your finger. Drag horizontally to steer, up to boost, or down to brake. Diagonal drags combine actions. Lift to release.
- **Classic Arcade** uses half the screen for each direction. Hold both sides to boost or swipe down to brake. Both touch modes accelerate automatically.
- **Tilt** needs a motion sensor and a secure browser context. Allow motion access and hold the phone steady at the start. Tip the top edge away to accelerate, toward you to brake. Tilt sideways to turn and touch the screen for boost. Pause and resume to recenter. Rotating the screen pauses the race for recalibration. If no sensor is available the game offers Analog Drag.
- **Keyboard** uses W or ↑ for the throttle, A/D or ←/→ to steer, S or ↓ to brake, Space to boost and P or Escape to pause.

Run `node --test website/tools/test_cyber_circuit.mjs` from the repository root with Node 24 to exercise the simulation and controls.
