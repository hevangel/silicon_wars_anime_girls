"""Build the Aerial Combat fighters.

blender -b --factory-startup --python-use-system-env -P tools/fighters/build.py -- fx01 [--draft] [--out DIR]
Needs Blender 5.2 and Pillow for its Python 3.13 on PYTHONPATH.
"""
import importlib
import io
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

import bpy  # noqa: E402
import numpy as np  # noqa: E402

import paint  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
draft = "--draft" in args
out = Path(args[args.index("--out") + 1]) if "--out" in args else HERE.parents[1] / "website/games/aerial-combat/hangar"
name = args[0]

for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
start = time.time()
tick = lambda label: print(f"  {time.time() - start:5.1f}s {label}", flush=True)
plane = importlib.import_module(name)
size = 2048 if draft else 4096
model, atlas, painter = plane.build(size, 0)
tick("modelled")
density = atlas.pack(size)
ao = model.bake(atlas, [(("static",), ("static",)), (("gear",), ("gear", "static")), (("prop",), ("prop",))],
                size=512 if draft else 1024, samples=24 if draft else 160)
tick("ambient occlusion")
texture = paint.compose(atlas, painter, ao)
tick(f"painted at {density:.0f} px/m")
buffer = io.BytesIO()
texture.save(buffer, "WEBP", quality=80 if draft else 88, method=2 if draft else 5)
out.mkdir(parents=True, exist_ok=True)

# Ground attitude from the lowest points of the wheels.
main, tail = np.asarray(model.wheel_low) - model.origin, np.asarray(model.tail_low) - model.origin
if hasattr(model, "level"):
    pitch, height = 0., float(-main[2])
else:
    dx, dz = tail[0] - main[0], tail[2] - main[2]
    pitch = float(np.arctan2(dz, dx))
    height = float(-(main[2]*np.cos(pitch) - main[0]*np.sin(pitch)))
model.write(out / (name + ".glb"), atlas, buffer.getvalue(),
            dict(plane.SPEC, ground=dict(pitch=round(np.degrees(pitch), 3), height=round(height, 4))))
if draft:
    texture.save(out / (name + "_livery.jpg"), quality=85)
tick("written")
