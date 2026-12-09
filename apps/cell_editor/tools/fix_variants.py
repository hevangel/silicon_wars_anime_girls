#!/usr/bin/env python3
"""
fix_variants.py — Rebuild mouth/blink variants as TRUE face-only edits.

AI image editors asked to "change only the mouth" actually re-render the
whole figure: measured on a real recast, 20-40% of a variant's pixels
differed from its base and its silhouette wandered by thousands of
pixels, so every lip-sync swap shimmered (jitter) and re-graded the
character (color shift). This tool imposes the discipline the
architecture requires (SKILL.md rule 3):

  * inside the mouth/eye edit region, the variant's RGB AND alpha are
    blended in; everywhere else the base is used verbatim.

Alpha must blend, not be imposed from the base: a variant whose feature
changes the silhouette (an open jaw protrudes past a closed one) leaves
a "jaw remnant" if the base's alpha is kept — the base's mouth interior
shows as a dark blob hanging off the chin (seen on tsk2 m_closed /
m_half in the TSMC/ASML recast). Where the variant is transparent, the
output must become transparent too.

The edit region comes from a REFERENCE cel set whose variants are known
face-only (e.g. the original studio cels, extractable from git history):
mask = pixels that differ between the reference variant and reference
base, dilated and feathered, mapped through canvas coordinates so a
1-2 px size/offset difference between reference and new cels is handled.

WARNING — the reference mask is only approximately right for a recast.
The new character's anatomy sits a few px off the original's, and on
some poses the mask lands off the feature entirely (in the TSMC/ASML
recast the delight mask sat ~40 px low, pasting a second mouth onto the
chin, and the toobig mask missed a mouth that only opened a few px).
VERIFY EVERY VARIANT'S FACE CROP AT FULL RESOLUTION before shipping;
where the guide mask misses, localize the edit from the new pair's own
diff (blurred-diff peak inside the guide window) or place the region by
hand from the variant's face crop. Diff statistics alone do not catch a
misplaced mouth — the misplaced delight patch had a "healthy" diff %.

Prerequisite: variants must already be packed in their base's exact
window (pack_to_reference.py --like) and palette-matched
(match_palette.py), so the transplanted face pixels sit in the same
grade as the base.

Usage:
  # reference cels (originals) from git:
  #   git show <pre-recast-commit>:cell_editor/site/a/c_R_hmm.webp > ref/c_R_hmm.webp ...
  python fix_variants.py --assets work/packed --reference ref/ \
      --xs apps/cell_editor/site/xs.json --ref-xs <(git show <commit>:cell_editor/site/xs.json) \
      --pair c_R_hmm__m_open=c_R_hmm --pair c_keyS__blink=c_keyS

--ref-xs defaults to --xs when the reference scene used the same offsets.

Requires: numpy, Pillow.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--assets', required=True, help='dir holding the NEW cels (variants modified in place)')
    ap.add_argument('--reference', required=True, help='dir holding the REFERENCE (face-only) cels')
    ap.add_argument('--xs', required=True, help='xs.json for the NEW scene (img offsets)')
    ap.add_argument('--ref-xs', help='xs.json for the reference scene (default: same as --xs)')
    ap.add_argument('--canvas', default='1672x941')
    ap.add_argument('--pair', action='append', required=True, metavar='VARIANT=BASE')
    ap.add_argument('--dilate', type=int, default=13, help='mask dilation (odd kernel size)')
    ap.add_argument('--feather', type=float, default=3.0, help='mask blur radius')
    args = ap.parse_args()

    assets, ref = Path(args.assets), Path(args.reference)
    new_off = json.loads(Path(args.xs).read_text())['img']
    ref_off = json.loads(Path(args.ref_xs or args.xs).read_text())['img']
    cw, ch = (int(v) for v in args.canvas.lower().split('x'))

    for kv in args.pair:
        var, base = kv.split('=', 1)
        ob = np.asarray(Image.open(ref / f'{base}.webp').convert('RGBA')).astype(int)
        ov = np.asarray(Image.open(ref / f'{var}.webp').convert('RGBA')).astype(int)
        d = np.abs(ob[..., :3] - ov[..., :3]).sum(axis=2) + np.abs(ob[..., 3] - ov[..., 3])
        mfull = Image.new('L', (cw, ch), 0)
        mfull.paste(Image.fromarray(((d > 40) * 255).astype(np.uint8), 'L'), tuple(ref_off[base]))
        mfull = mfull.filter(ImageFilter.MaxFilter(args.dilate)).filter(ImageFilter.GaussianBlur(args.feather))

        nb = np.asarray(Image.open(assets / f'{base}.webp').convert('RGBA')).astype(np.float32)
        nv = np.asarray(Image.open(assets / f'{var}.webp').convert('RGBA')).astype(np.float32)
        if nb.shape != nv.shape:
            raise SystemExit(f'{var}: size {nv.shape} != base {nb.shape}; pack with --like first')
        nx, ny = new_off[var]
        h, w = nb.shape[:2]
        m = np.asarray(mfull.crop((nx, ny, nx + w, ny + h))).astype(np.float32) / 255.0
        out = nb.copy()
        out[..., :3] = nb[..., :3] * (1 - m[..., None]) + nv[..., :3] * m[..., None]
        out[..., 3] = nb[..., 3] * (1 - m) + nv[..., 3] * m
        Image.fromarray(out.astype(np.uint8), 'RGBA').save(assets / f'{var}.webp', 'WEBP', quality=92, method=6)

        dd = np.abs(nb.astype(int)[..., :3] - out.astype(int)[..., :3]).sum(axis=2)
        both = nb[..., 3] > 128
        big = int(((dd > 60) & both).sum())
        print(f'{var:26s} face-only now: pixels>60diff {big} ({100 * big / max(both.sum(), 1):.2f}%)')


if __name__ == '__main__':
    main()
