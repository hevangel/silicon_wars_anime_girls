#!/usr/bin/env python3
"""
match_palette.py — Match every cel's grade to a canonical cel (per
character) so the character's colors do not step mid-sequence.

Image generators return some poses in a darker/warmer grade than others.
The correction is deliberately conservative so it cannot crush contrast:

  * Per-channel GAIN fitted on the hair/white material band
    (saturation < 0.18, value > 0.55 — present in every cel and the most
    grade-sensitive), iterated up to --iterations times because band
    membership shifts as pixels brighten. Gains are clamped to
    [--gain-min, --gain-max]; cels already within --tolerance of the
    canonical band mean are left untouched.
  * Optional --offset-pass: for cels still off after gains (the darkest
    cluster, whose shadows are compressed), one additive per-channel
    offset (clamped to +/-28) lifts the blacks.

Alpha is never modified. Run measure_cels.py before/after to verify:
after matching, every cel's hairDev should be within ~6 of canonical.

Usage:
  python match_palette.py --assets work/packed --canonical c_keyR \
      --match 'c_R_*' --match 'c_ib_R*' --offset-pass
  python match_palette.py --assets work/packed --canonical c_keyS \
      --match 'c_S_*' --match 'c_ib_S*'

Requires: numpy, Pillow.
"""

from __future__ import annotations

import argparse
import fnmatch
from pathlib import Path

import numpy as np
from PIL import Image


def hair_mean(im: Image.Image):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    m = (alpha > 128) & (sat < 0.18) & (mx / 255.0 > 0.55)
    return rgb[m].mean(axis=0) if m.sum() > 200 else None


def apply_gain(im, gain):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] * gain, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def apply_offset(im, off):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] + off, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--assets', required=True, help='dir holding the cels (modified in place)')
    ap.add_argument('--canonical', required=True, help='reference cel name, e.g. c_keyR')
    ap.add_argument('--match', action='append', required=True, metavar='GLOB',
                    help='cel name glob to correct (repeatable)')
    ap.add_argument('--tolerance', type=float, default=5.0, help='skip cels within this hair-band dev')
    ap.add_argument('--iterations', type=int, default=3)
    ap.add_argument('--gain-min', type=float, default=0.88)
    ap.add_argument('--gain-max', type=float, default=1.18)
    ap.add_argument('--offset-pass', action='store_true',
                    help='after gains, lift cels still beyond --offset-tolerance with an additive offset')
    ap.add_argument('--offset-tolerance', type=float, default=6.0)
    args = ap.parse_args()

    assets = Path(args.assets)
    canon = hair_mean(Image.open(assets / f'{args.canonical}.webp'))
    print(f'canonical {args.canonical} hair mean {canon.round(1)}')

    names = sorted(p.stem for p in assets.glob('c_*.webp')
                   if any(fnmatch.fnmatch(p.stem, g) for g in args.match))
    for name in names:
        if name == args.canonical:
            continue
        im = Image.open(assets / f'{name}.webp').convert('RGBA')
        changed = False
        for _ in range(args.iterations):
            hm = hair_mean(im)
            if hm is None or np.abs(hm - canon).max() <= args.tolerance:
                break
            gain = np.clip(canon / np.maximum(hm, 1), args.gain_min, args.gain_max)
            im = apply_gain(im, gain)
            changed = True
        dev = np.abs(hair_mean(im) - canon).max()
        if args.offset_pass and dev > args.offset_tolerance:
            off = np.clip(canon - hair_mean(im), -28, 28)
            im = apply_offset(im, off)
            dev = np.abs(hair_mean(im) - canon).max()
            changed = True
        if changed:
            im.save(assets / f'{name}.webp', 'WEBP', quality=92, method=6)
        print(f'{name}: hairDev -> {dev:.1f}{" (corrected)" if changed else " (within tolerance)"}')


if __name__ == '__main__':
    main()
