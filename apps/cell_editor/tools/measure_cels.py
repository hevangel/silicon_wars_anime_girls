#!/usr/bin/env python3
"""
measure_cels.py — Read-only QA measurements for a set of packed cels.

Three checks that catch the two classic recast defects (jitter and
per-frame color shift) numerically instead of by eye:

1. Registration: per cel, the alpha silhouette's canvas-space bbox,
   centroid and bottom edge (seat line). Within a transition chain the
   seat line should hold within ~1-2 px.
2. Palette: mean RGB of fixed HSV "material bands" per cel —
     hair/white : saturation < 0.18, value > 0.55
     skin       : hue 12-38 deg, saturation 0.18-0.55, value > 0.5
     red        : saturation >= 0.30, hue >= 330 or <= 8 deg
   compared against a canonical cel (usually the character's key pose).
   A cel whose hair-band mean is >~6 RGB units from canonical was
   generated in a different grade and will visibly step on screen.
3. Variant discipline: for each --pair VARIANT BASE, the silhouette
   mismatch (alpha XOR) and the share of shared opaque pixels differing
   by >60 RGB. A true face-only variant has alpha XOR 0 and differing
   pixels confined to the face (roughly <1%, up to ~4% for expression
   changes that move brows/eyes as well as the mouth). A "variant" that
   differs across 20-40% of the figure is a full re-render and WILL
   jitter on every lip-sync swap, however good it looks alone.

Usage:
  python measure_cels.py --assets apps/cell_editor/site/a --xs apps/cell_editor/site/xs.json \
      --canonical R=c_keyR --canonical S=c_keyS \
      --char R=c_keyR,c_R_* --char S=c_keyS,c_S_* \
      --pair c_R_hmm__m_open=c_R_hmm --pair c_keyS__blink=c_keyS

--char NAME=GLOBS assigns cels to a character for palette comparison
(globs are matched against cel names; first match wins). --canonical
NAME=CEL names the reference cel per character.

Requires: numpy, Pillow.
"""

from __future__ import annotations

import argparse
import fnmatch
import json
from pathlib import Path

import numpy as np
from PIL import Image


def bands(im: Image.Image):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    val = mx / 255.0
    hue = np.zeros_like(mx)
    diff = mx - mn
    nz = diff > 0
    idx = nz & (mx == rgb[..., 0])
    hue[idx] = (60 * ((rgb[..., 1] - rgb[..., 2])[idx] / diff[idx]) + 360) % 360
    idx = nz & (mx == rgb[..., 1])
    hue[idx] = 60 * ((rgb[..., 2] - rgb[..., 0])[idx] / diff[idx]) + 120
    idx = nz & (mx == rgb[..., 2])
    hue[idx] = 60 * ((rgb[..., 0] - rgb[..., 1])[idx] / diff[idx]) + 240
    op = alpha > 128
    hair = op & (sat < 0.18) & (val > 0.55)
    skin = op & (hue >= 12) & (hue <= 38) & (sat >= 0.18) & (sat <= 0.55) & (val > 0.5)
    red = op & (sat >= 0.30) & (val >= 0.10) & ((hue >= 330) | (hue <= 8))
    return rgb, alpha, {'hair': hair, 'skin': skin, 'red': red}


def band_mean(rgb, mask):
    return rgb[mask].mean(axis=0) if mask.sum() > 200 else None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--assets', required=True, help='dir holding c_*.webp')
    ap.add_argument('--xs', help='xs.json with the img offset map (for canvas-space registration)')
    ap.add_argument('--canonical', action='append', default=[], metavar='CHAR=CEL')
    ap.add_argument('--char', action='append', default=[], metavar='CHAR=GLOB[,GLOB...]')
    ap.add_argument('--pair', action='append', default=[], metavar='VARIANT=BASE')
    args = ap.parse_args()

    assets = Path(args.assets)
    offsets = {}
    if args.xs:
        offsets = json.loads(Path(args.xs).read_text())['img']
    canon = dict(kv.split('=', 1) for kv in args.canonical)
    char_globs = {}
    for kv in args.char:
        name, globs = kv.split('=', 1)
        char_globs[name] = globs.split(',')

    def char_of(cel):
        for name, globs in char_globs.items():
            if any(fnmatch.fnmatch(cel, g) for g in globs):
                return name
        return None

    cels = sorted(p.stem for p in assets.glob('c_*.webp'))
    canon_rgb = {}
    for char, cel in canon.items():
        rgb, _, b = bands(Image.open(assets / f'{cel}.webp'))
        canon_rgb[char] = band_mean(rgb, b['hair'])

    print('== registration + palette (hair-band mean vs canonical) ==')
    for cel in cels:
        im = Image.open(assets / f'{cel}.webp').convert('RGBA')
        a = np.asarray(im)[:, :, 3]
        ys, xs_ = np.where(a > 10)
        ox, oy = offsets.get(cel, [0, 0])
        rgb, _, b = bands(im)
        hm = band_mean(rgb, b['hair'])
        char = char_of(cel)
        dev = ''
        if char and char in canon_rgb and hm is not None and cel != canon.get(char):
            dev = f' hairDev={np.abs(hm - canon_rgb[char]).max():5.1f}'
        print(f'{cel:26s} off={offsets.get(cel)} size={list(im.size)} '
              f'bottom={oy + int(ys.max()) + 1} top={oy + int(ys.min())} '
              f'centroid=({ox + xs_.mean():.0f},{oy + ys.mean():.0f}){dev}')

    if args.pair:
        print('== variant discipline (want alphaXor 0, diff% small and face-only) ==')
        for kv in args.pair:
            var, base = kv.split('=', 1)
            A = np.asarray(Image.open(assets / f'{base}.webp').convert('RGBA')).astype(int)
            B = np.asarray(Image.open(assets / f'{var}.webp').convert('RGBA')).astype(int)
            if A.shape != B.shape:
                print(f'{var:26s} SIZE MISMATCH vs {base}: {B.shape} vs {A.shape}')
                continue
            xor = int((np.abs(A[..., 3] - B[..., 3]) > 8).sum())
            d = np.abs(A[..., :3] - B[..., :3]).sum(axis=2)
            both = (A[..., 3] > 128) & (B[..., 3] > 128)
            big = int(((d > 60) & both).sum())
            print(f'{var:26s} alphaXor={xor:7d}  pixels>60diff {big:7d} ({100 * big / max(both.sum(), 1):.2f}%)')


if __name__ == '__main__':
    main()
