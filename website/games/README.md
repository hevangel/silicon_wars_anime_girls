# Silicon Wars Games

Open [Games](index.html) from the Season One menu.

## Turbo Edition

Open [Silicon Wars: Turbo Edition](turbo-edition/) in any modern browser to play the 1990s CPS-2 style 4-fighter arcade ladder and versus fighting game featuring **AMD**, **Intel**, **NVIDIA**, and **TSMC** (116 pixel-art sprite sheets / 464 frames).

- **Modes**: Arcade Ladder, VS CPU, Training, and 2P Local.
- **Stages**: Austin Lone Star (AMD · Austin, TX), Blue Citadel (Intel · Hillsboro, OR), Emerald Core (NVIDIA · Santa Clara, CA), and Hsinchu Fab (TSMC · Hsinchu, Taiwan) — complete with 16-bit pixel-art backdrops, cheering Silicon Wars spectators, and stage soundtracks.
- **Presentation**: CPS-2 Arcade Title Screen, Street Fighter II style Player Select with Pacific world map & character portraits, and code-based 2P CLUT color swaps (AMD Red→Green, NVIDIA Green→Red, TSMC White→Black/Grey, Intel Blue→Yellow).
- **Tutorial**: [How it's made](turbo-edition/tutorial/) walks through sprite sheets, 2P palette swapping, hitboxes/frame data, layered arenas, and 16-bit Web Audio with live demos.
- **Tools**: Toggle hitboxes/hurtboxes (`H`), SFX (`M`), stage BGM (`N`), move list & frame data, and CRT scanlines. On-screen arcade pad supports touch/pointer play.
- **Assets**: `turbo-edition/index.html` is self-contained (all 116 sprite sheets embedded as data URIs). The extracted `sprites/`, `contact_sheets/`, and `metadata/` folders are kept alongside it for reference.

## Aerial Combat

Serve the repository root and open [Aerial Combat](aerial-combat/) in a WebGL 2 browser. The game shares the three rigged fighter GLBs (`FX-01 Skyflow`, `AX-02 Redstone`, `NV-09 Blackwell`), `Airframe`, and `Gunfire` with the [3D Hangar](aerial-combat/hangar/) and reuses the local Three.js 0.180.0 bundle.

Fly through five arcade perspectives over one continuous strip of scenery. The next region is already on the horizon when a transition starts, so the camera swings to its new angle while the coast, valley, canyon or bay slides in underneath. Nothing cross-fades or reloads:

1. **Stage 01 · Carrier Launch** (*Carrier Air Wing*) — Catapult takeoff off Carrier 88 into side-scrolling ocean dogfights.
2. **Stage 02 · Archipelago Strike** (*Strikers 1945*) — High-tempo vertical scrolling shmup over tropical islands and armored warships.
3. **Stage 03 · River Valley Raid** (*Blue Max*) — Diagonal isometric river corridor with altitude control and ground-reticle bombing of bridges and depots.
4. **Stage 04 · Crimson Afterburner** (*After Burner*) — Supersonic behind-the-aircraft sunset canyon chase with multi-lock homing missile salvos and barrel-roll evades.
5. **Stage 05 · Ace of Silicon** (*Air Combat 22*) — True 360° free-flying 3D dogfighting with pitch ladder, compass tape, 360° radar, and the Overlord-22 Sky Fortress.

Pick **Easy**, **Normal** or **Hard** in the menu. The level changes how tough enemies and bosses are, how fast they fire, how much damage you take and how often you find repairs. The browser remembers the level and keeps a best score for each one. All of the numbers sit in `DIFFICULTIES` in `config.js`.

**How to play** shows the controls of the chosen stage around your plane, for keyboard or touch. [How it's made](aerial-combat/tutorial/) is a page for people new to game making. It draws the camera and the flying space of each stage from the live simulation, then builds the finished picture one layer at a time.

Shoot down the last boss and the ending plays: the fighter climbs away, then Carrier 88 watches it come home at sunset and land. The final picture shows your pilot with her two rivals. **Skip**, Enter or Escape jumps to it. To see an ending without playing, open `aerial-combat/?ending=intel`, `?ending=amd` or `?ending=nvidia`.

Touch controls and both screen orientations are supported. The picture drops its resolution by itself when the frame rate stays low.

| File | What it holds |
| --- | --- |
| `config.js` | Pilots, stages, light and weather per stage, transition lengths, river and island shapes |
| `sim.js`, `math.js` | Flight, weapons, waves, bosses and cameras. No drawing, so the tests run it in Node |
| `ending.js` | The flight home: the path of the fighter and every camera shot |
| `assets/endings/` | The three final pictures, with the prompts that made them |
| `world.js` | Puts the simulation on screen and connects its events to the effects |
| `terrain.js`, `sky.js` | Sea, islands, farmland, canyon, props, painted skies and clouds |
| `fx.js`, `post.js` | Explosions, smoke, splashes and tracers, then bloom, shock waves and speed blur |
| `meshes.js`, `models/` | Enemy, boss and scenery models with their propellers, turrets, shadows and wakes |
| `gl.js` | Shader, noise and texture helpers for the shared Three.js bundle |
| `hud.js`, `game.js`, `audio.js` | Reticles and radar, menus and controls, sound |
| `help.js` | The How to play window |
| `tutorial/` | The How it's made page. `lab.js` holds the line drawings, `pilot.js` flies the demos and `tutorial.js` holds the text |
| `blocks.js` | Draws the game as plain boxes, the first layer in the tutorial |

`world.js` draws layers 0 to 8 (`LAYERS`) and the game always uses all of them. The tutorial calls `setLayer` to switch them.

`tools/enemies/build_all.py` rebuilds everything in `models/` with Blender 5.2. Pass names such as `carrier` to rebuild only those.

Run `node --test website/tools/test_aerial_combat.mjs` from the repository root with Node 24 to check the simulation, the difficulty levels, the hand-offs between stages, the ending, terrain avoidance and the fighter rigs.

## Cyber Circuit

Serve the repository root and open [the game](cyber-circuit/) in a WebGL 2 browser. The [garage](cyber-circuit/garage/) and the game share three GLBs and a local Three.js 0.180.0 bundle. Both use relative paths. The game looks up the character art root in `website/data/site.json` and uses the Intel, AMD and NVIDIA character and expression sheets. GitHub Pages staging includes these six files.

Select the [Intel FX-01 Arcflow](cyber-circuit/garage/fx01.glb) or [NVIDIA NV-09 Blackwell](cyber-circuit/garage/nv09.glb) in the garage and use **Boost aero** to preview the moving rear wing and exhausts. Boosting in a race plays the same animation embedded in each GLB. Blackwell’s paired thrusters produce two green flames.

Pick a course and control mode on the driver screen. Each course has its own layout and three sectors covering 5.4 km. Both checkpoints add 24 seconds. Finish to unlock the Next Course shortcut or choose any course from the menu. The browser saves the control mode and best times per car and course.

- **Sunset Coast** runs from Palm Bay through Neon Heights to Sunset Bridge.
- **Redrock Canyon** winds through Cactus Flats, The Narrows and Windmill Ridge.
- **Aurora Pass** climbs from Pine Valley into the Ice Gallery and ends at Glacier Lake.

After the finish line the car rolls on while the camera circles it, then the result appears. With reduced motion switched on, the result appears at once.

[How it's made](cyber-circuit/tutorial/) explains the game to people who are new to making games. Two live drawings show the road, the driving, the boost, the rivals and the camera, each with one number to change. Below them the real game runs with its layers switched on one at a time. The drawings use the game's own `race.js`.

### How the picture is made

| File | What it does |
| --- | --- |
| `race.js` | Rules, drivers and the formula of each course. Draws nothing |
| `looks.js` | Light, haze, wetness and weather of each course, and the names of the nine layers |
| `world.js` | Loads the cars, moves the camera, connects race events to effects |
| `land.js`, `props.js`, `signs.js` | Road, rails and ground; trees, buildings and rocks; billboards, gates and boost arrows |
| `materials.js`, `sky.js`, `fx.js` | Shared light, haze and reflections; painted skies; particles |
| `traffic.js`, `touch.js`, `help.js`, `game.js` | Slow cars; touch and tilt; the How to play window; menus, sound and the main loop |

Roads and scenery are built from formulas. Only the cars, the character art and the fonts are loaded. `world.setLayer(n)` stops after layer `n` and is what the tutorial uses. The game shares `gl.js` and `post.js` with [Aerial Combat](aerial-combat/), and the two tutorials share a stylesheet.

### Controls

Both portrait and landscape are supported. The whole race view accepts touch input.

- **Analog Drag** starts a floating stick under your finger. Drag horizontally to steer, up to boost, or down to brake. Diagonal drags combine actions. Lift to release.
- **Classic Arcade** uses half the screen for each direction. Hold both sides to boost or swipe down to brake. Both touch modes accelerate automatically.
- **Tilt** needs a motion sensor and a secure browser context. Allow motion access and hold the phone steady at the start. Tip the top edge away to accelerate, toward you to brake. Tilt sideways to turn and touch the screen for boost. Pause and resume to recenter. Rotating the screen pauses the race for recalibration. If no sensor is available the game offers Analog Drag.
- **Keyboard** uses W or ↑ for the throttle, A/D or ←/→ to steer, S or ↓ to brake, Space to boost and P or Escape to pause.

Run `node --test website/tools/test_cyber_circuit.mjs` from the repository root with Node 24 to exercise the simulation and controls.

## Overclock Versus

Serve the repository root and open [Overclock Versus](overclock-versus/) in a WebGL 2 browser. It is a two-on-two robot arena fighter in the style of the arcade *Gundam Versus* games. The four mechs come from the model sheets in `tools/mechs/sheets/`.

| Frame | Cost | Plays as | Finisher |
| --- | --- | --- | --- |
| AM-07 Crimson Challenger (AMD) | 3000 | Fast melee with two katanas | Threadripper Flurry |
| IN-01 Blue Empress (Intel) | 2500 | All-rounder with rifle, sabre, shield and wing bits | x86 Citadel |
| TS-03 Quiet Queenmaker (TSMC) | 2500 | Sniper with wafer discs and a counter | Wafer Genesis |
| NV-09 Emerald Queen (NVIDIA) | 2000 | Heavy artillery with a hyper-beam | CUDA Dragon |

Each team starts with 6000. A destroyed frame takes its cost from the team and the first team at zero loses. Moving in the air burns boost, which refills on landing. Shots only follow a target inside the red lock range, and a side step breaks their homing. The Overclock gauge fills in combat and unlocks one finisher per activation.

- **Arcade** has four battles and a giant final opponent. A defeat offers a continue. The browser keeps the best time for each difficulty.
- **Free battle** picks both opponents, the partner and the arena. Set the partner to Nobody for one on one.
- **Training** gives you a target that stands, guards, steps or fights back, and a checklist of moves.

### Hangar

Open [the hangar](overclock-versus/hangar/) from the title menu or the frame selection, or add `?unit=am07` or `?view=build` to its address.

- **Inspect** turns and zooms any frame, with close-ups, X-ray, a slider that pulls the parts apart, and every move and weapon. Point at a part for its name and click it for its size, its joint and its place on the paint sheet.
- **How it is built** plays the build in six steps: skeleton, inner frame, armour plates, texture, finish and motion. In the last step you can pose the joints yourself.

**How to play** lists the controls for whichever device you used last: keyboard and mouse, gamepad or touch. The picture lowers its resolution by itself when the frame rate stays low.

| File | What it holds |
| --- | --- |
| `config.js` | Mechs, weapons, melee chains, overclock types, difficulty, arenas and pilot lines. Balance changes go here |
| `sim.js` | Rules: movement, boost, locks, shots, melee, damage and cost. No drawing, so the tests run it in Node |
| `ai.js` | Computer pilots. They press the same buttons as a player |
| `rig.js`, `poses.js` | Loads and moves the mechs, and holds every pose |
| `view.js` | Puts the simulation on screen, moves the camera and turns events into effects |
| `stage.js`, `fx.js` | The four arenas and the hangar; beams, blades, smoke, explosions and finishers |
| `gl.js`, `post.js` | Cel shading, outlines and shadows, then bloom and speed lines |
| `hud.js`, `input.js`, `help.js`, `audio.js`, `game.js` | Battle display; controls; the How to play window; sound; menus and the main loop |
| `hangar/` | The hangar page: `hangar.js` (page and build steps), `bay.js` (camera, part lookup), `kit.js` (shader code that takes a mech apart), `skeleton.js`, `motions.js` and `sheet.js` |
| `models/`, `assets/` | The mechs, each as a GLB with its full-size paint sheet; portraits, fonts, cover and screenshots |

`tools/mechs/build.py` writes the rigged GLBs and paint sheets. Each mech has its own file (`in01.py`, `am07.py`, `nv09.py`, `ts03.py`) that lists every plate with its outline in pixels of the model sheet, its depth, its joint and its markings. `frame.py` builds the inner frame that all four share and `kit.py` turns the lists into bevelled meshes, contact shadows and paint. Pass names such as `in01` to rebuild only those, or `--draft` for a quick look. It needs numpy, scipy, opencv-python, pillow, mapbox_earcut and embreex. `tools/mechs/portraits.py` makes the portraits from the expression sheets under `characters/`.

Run `node --test website/tools/test_overclock_versus.mjs` from the repository root to check the rules, the computer pilots and the models.
