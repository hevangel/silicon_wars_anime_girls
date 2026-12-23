# Silicon Wars Games

Open [Games](index.html) from the Season One menu.

## Cyber Circuit

Serve the repository root and open [the game](cyber-circuit/) in a WebGL 2 browser. The [garage](cyber-circuit/garage/) and the game share three GLBs and a local Three.js 0.180.0 bundle. Both use relative paths. The game looks up the character art root in `website/data/site.json` and uses the Intel, AMD and NVIDIA character and expression sheets. GitHub Pages staging includes these six files.

Use W or ↑ for the throttle, A/D or ←/→ to steer, S or ↓ to brake, Space to boost and P or Escape to pause. On touch devices the throttle is automatic. The 5.4 km course has two checkpoints that each add 24 seconds. Times are stored per car in the browser.

Run `node --test website/tools/test_cyber_circuit.mjs` from the repository root with Node 24 to exercise the simulation.
