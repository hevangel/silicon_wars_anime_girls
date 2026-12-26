"""Build the mechs: python tools/mechs/build.py [ids] [--out DIR] [--draft]

Needs numpy, scipy, opencv-python, pillow, mapbox_earcut and embreex. Each unit runs in its own process.
Writes <id>.glb, the rigged model for the game, and <id>.webp, its full-size paint sheet for the hangar.
"""
import argparse
import importlib
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "website/games/overclock-versus/models"
UNITS = ("ts03", "nv09", "in01", "am07")


def build(name, out, draft):
    import kit
    if draft:
        kit.ATLAS = 2048
    start = time.time()
    mech = importlib.import_module(name).build()
    sheet, scale = kit.bake(mech)
    kit.write(mech, out / f"{name}.glb", sheet, scale)
    print(f"  {time.time() - start:.0f} s")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("units", nargs="*", default=UNITS)
    a.add_argument("--out", type=Path, default=OUT)
    a.add_argument("--draft", action="store_true", help="half-size paint sheet, for quick looks")
    o = a.parse_args()
    if len(o.units) == 1:
        build(o.units[0], o.out, o.draft)
    else:
        jobs = [subprocess.Popen([sys.executable, __file__, u, "--out", o.out, *["--draft"] * o.draft]) for u in o.units]
        sys.exit(max(j.wait() for j in jobs))
