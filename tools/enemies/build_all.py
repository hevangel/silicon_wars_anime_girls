"""Build the enemy fleet, the bosses and the set pieces for Aerial Combat.

blender -b --factory-startup --python-use-system-env -P tools/enemies/build_all.py -- [--draft] [--out DIR] [name ...]
Needs Blender 5.2 and Pillow for its Python 3.13 on PYTHONPATH. No names builds everything.
"""
import io
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "fighters")]
sys.dont_write_bytecode = True

import bpy  # noqa: E402

import kit  # noqa: E402
import paint  # noqa: E402
import bosses  # noqa: E402
import scenery  # noqa: E402
import units  # noqa: E402

BUILDERS = {**units.BUILDERS, **bosses.BUILDERS, **scenery.BUILDERS}
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
draft = "--draft" in args
out = Path(args[args.index("--out") + 1]) if "--out" in args else HERE.parents[1] / "website/games/aerial-combat/models"
names = [a for a in args if a in BUILDERS] or list(BUILDERS)
out.mkdir(parents=True, exist_ok=True)

for name in names:
    start = time.time()
    for pool in (bpy.data.objects, bpy.data.meshes, bpy.data.images, bpy.data.materials):
        for item in list(pool):
            pool.remove(item)
    kit.MATERIALS.clear()
    build, size, reach = BUILDERS[name]
    size = size//2 if draft else size
    model, atlas, painter, spec = build()
    density = atlas.pack(size)
    ao = model.bake(atlas, [(("static",), ("static",)), (("prop",), ("prop",))], size=size//2, samples=16 if draft else 96, reach=reach)
    buffer = io.BytesIO()
    paint.compose(atlas, painter, ao, .6).save(buffer, "WEBP", quality=84, method=5)
    model.write(out / f"{name}.glb", atlas, buffer.getvalue(), spec)
    kb = (out / f"{name}.glb").stat().st_size/1024
    print(f"[{name}] {time.time() - start:.1f}s, {density:.0f} px/m, {kb:.0f} KB", flush=True)
