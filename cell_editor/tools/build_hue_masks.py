#!/usr/bin/env python3
"""
build_hue_masks.py — Extract hue-shift masks (h_*.webp) from packed cels.

The studio's hue slider redraws `h_<cel>` over the cel with a CSS
hue-rotate() filter, so a mask must contain the recolorable region's
actual pixels and nothing else. This tool selects pixels by HSV range
(default: the wine-red family — saturation >= 0.30, value >= 0.10,
hue >= 330 or <= 8 deg — e.g. a sash/trim/tassel set), crops each mask
tight, and emits the mask offsets JSON in xs.json `img` format.

Derive masks from the FINAL cels (after palette matching and variant
fixing) so mask pixels carry the corrected grade and variant masks land
exactly on their base's region.

Usage:
  python build_hue_masks.py --assets work/packed --offsets work/offsets.json \
      --out work/packed --offsets-out work/mask_offsets.json \
      --cel c_keyR --cel c_R_hmm__m_open ...        # or --glob 'c_R_*' --glob 'c_ib_R*'
  # mask name = cel name with the c_ prefix swapped for h_

Requires: Pillow (colorsys only from the stdlib).
"""

from __future__ import annotations

import argparse
import colorsys
import fnmatch
import json
from pathlib import Path

from PIL import Image


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--assets', required=True, help='dir holding the packed cels')
    ap.add_argument('--offsets', required=True, help='JSON {cel: [x, y]} of cel canvas offsets')
    ap.add_argument('--out', required=True, help='dir to write h_*.webp into')
    ap.add_argument('--offsets-out', required=True, help='where to write the mask offsets JSON')
    ap.add_argument('--cel', action='append', default=[], help='cel name (repeatable)')
    ap.add_argument('--glob', action='append', default=[], help='cel name glob (repeatable)')
    ap.add_argument('--sat-min', type=float, default=0.30)
    ap.add_argument('--val-min', type=float, default=0.10)
    ap.add_argument('--hue-lo', type=float, default=330.0, help='red family wraps: hue >= hue-lo OR <= hue-hi')
    ap.add_argument('--hue-hi', type=float, default=8.0)
    args = ap.parse_args()

    assets, out_dir = Path(args.assets), Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    offsets = json.loads(Path(args.offsets).read_text())

    names = list(args.cel)
    for p in sorted(assets.glob('c_*.webp')):
        if any(fnmatch.fnmatch(p.stem, g) for g in args.glob):
            names.append(p.stem)
    names = sorted(set(names))

    mask_offsets = {}
    for cel in names:
        im = Image.open(assets / f'{cel}.webp').convert('RGBA')
        px = im.load()
        w, h = im.size
        out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        opx = out.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a < 100:
                    continue
                hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                hd = hh * 360
                if ss >= args.sat_min and vv >= args.val_min and (hd >= args.hue_lo or hd <= args.hue_hi):
                    opx[x, y] = (r, g, b, a)
        bbox = out.getchannel('A').getbbox()
        if not bbox:
            raise SystemExit(f'{cel}: no pixels in the hue range')
        mask_name = 'h_' + cel[2:]
        out.crop(bbox).save(out_dir / f'{mask_name}.webp', 'WEBP', quality=92, method=6)
        co = offsets[cel]
        mask_offsets[mask_name] = [co[0] + bbox[0], co[1] + bbox[1]]
        print(f'{mask_name}: from {cel} @ {mask_offsets[mask_name]}')
    Path(args.offsets_out).write_text(json.dumps(mask_offsets, indent=1))
    print(f'wrote {len(mask_offsets)} masks + {args.offsets_out}')


if __name__ == '__main__':
    main()
