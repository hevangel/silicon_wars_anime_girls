#!/usr/bin/env python3
"""
pack_to_reference.py — Pack a green-screen generated cel onto a REFERENCE
cel's exact canvas window, so a replacement character inherits the original
cel's size and placement (registration) instead of inventing its own.

Unlike pack_cels.py (free tight-crop), this packer:
  * keys out #00FF00 with edge unmixing + despill,
  * degreens: image generators bake green into thin hair strands, so any
    clearly green-hued opaque pixel (hue 60-170 deg, sat >= 0.10) is rotated
    to warm gold (42 deg) keeping saturation/value — use only when the
    character design contains no green,
  * erodes alpha ~1px to kill the residual green fringe,
  * scales the figure's alpha bbox onto the reference cel's bbox and
    tight-crops; the shipped size/offset are recorded so variants can be
    forced into the same window.

Variants (--like <base>): the variant is cropped through the base's stored
raw window and shipped in the base's exact packed window with NO re-crop,
so base <-> variant swaps have identical size and offset by construction.

State files (kept in --work-dir):
  targets.json    {cel: {"offset": [x, y], "size": [w, h]}} of the REFERENCE
                  cels being replaced (see --init-targets).
  transforms.json per-base raw->packed transform, written when a base packs.
  offsets.json    {cel: [x, y]} shipped offsets, merged as cels pack.

Usage:
  # one-time: build targets.json from the scene being recast
  python pack_to_reference.py --init-targets --assets apps/cell_editor/site/a \
      --xs apps/cell_editor/site/xs.json --work-dir work/

  # pack a base pose, then its variants
  python pack_to_reference.py work/raw/c_keyR.webp c_keyR --work-dir work/
  python pack_to_reference.py work/raw/c_keyR__blink.webp c_keyR__blink \
      --like c_keyR --work-dir work/

Requires: numpy, Pillow.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

KEY = np.array([0.0, 255.0, 0.0])
TOL, FEATHER = 70.0, 55.0


def chroma_key(rgb: np.ndarray) -> Image.Image:
    f = rgb.astype(np.float32)
    dist = np.sqrt(((f - KEY) ** 2).sum(axis=2))
    alpha = np.clip((dist - TOL) / FEATHER, 0.0, 1.0)
    # degreen baked-in green contamination on opaque figure pixels
    opaque = dist > TOL + FEATHER
    if opaque.any():
        fn = f / 255.0
        r_, g_, b_ = fn[:, :, 0], fn[:, :, 1], fn[:, :, 2]
        mx = fn.max(axis=2)
        mn = fn.min(axis=2)
        d = mx - mn
        sat = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0.0)
        hue = np.zeros_like(mx)
        nz = d > 1e-6
        idx = nz & (mx == r_)
        hue[idx] = ((g_[idx] - b_[idx]) / d[idx]) % 6.0
        idx = nz & (mx == g_)
        hue[idx] = (b_[idx] - r_[idx]) / d[idx] + 2.0
        idx = nz & (mx == b_)
        hue[idx] = (r_[idx] - g_[idx]) / d[idx] + 4.0
        hue *= 60.0
        bad = opaque & (hue >= 60.0) & (hue <= 170.0) & (sat >= 0.10)
        if bad.any():
            h42 = 42.0 / 60.0
            c = mx * sat
            xx = c * (1.0 - abs(h42 % 2.0 - 1.0))
            m0 = mx - c
            nr = np.where(bad, (c + m0) * 255.0, f[:, :, 0])
            ng = np.where(bad, (xx + m0) * 255.0, f[:, :, 1])
            nb = np.where(bad, m0 * 255.0, f[:, :, 2])
            f = np.dstack([nr, ng, nb])
    # unmix semi-transparent edge pixels against the key color, then despill
    a3 = np.maximum(alpha, 0.15)[:, :, None]
    unmixed = np.clip((f - (1.0 - alpha[:, :, None]) * KEY) / a3, 0, 255)
    f = np.where(((alpha > 0.0) & (alpha < 1.0))[:, :, None], unmixed, f)
    r, g, b = f[:, :, 0], f[:, :, 1], f[:, :, 2]
    mx = np.maximum(r, b)
    g2 = np.where(g > mx, mx + (g - mx) * 0.12, g)
    out = np.dstack([r, g2, b, alpha * 255.0]).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    a = im.getchannel('A').filter(ImageFilter.MinFilter(3))
    im.putalpha(a)
    return im


def alpha_bbox(im: Image.Image):
    a = np.asarray(im)[:, :, 3]
    ys, xs = np.where(a > 10)
    if len(xs) == 0:
        raise ValueError('empty alpha')
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def load_json(path: Path, default):
    return json.loads(path.read_text()) if path.exists() else default


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('raw', nargs='?', help='generated green-screen cel image')
    ap.add_argument('cel', nargs='?', help='cel name to ship, e.g. c_keyR')
    ap.add_argument('--like', metavar='BASE', help='pack as a variant of this already-packed base cel')
    ap.add_argument('--work-dir', default='.', help='holds targets/transforms/offsets JSON and packed/ output')
    ap.add_argument('--canvas', default='1672x941', help='scene canvas WxH')
    ap.add_argument('--init-targets', action='store_true',
                    help='build targets.json from --assets + --xs and exit')
    ap.add_argument('--assets', help='asset dir of the reference scene (with --init-targets)')
    ap.add_argument('--xs', help='xs.json of the reference scene (with --init-targets)')
    args = ap.parse_args()

    work = Path(args.work_dir)
    work.mkdir(parents=True, exist_ok=True)

    if args.init_targets:
        xs = json.loads(Path(args.xs).read_text())
        targets = {}
        for p in sorted(Path(args.assets).glob('c_*.webp')):
            name = p.stem
            if name in xs['img']:
                targets[name] = {'offset': xs['img'][name], 'size': list(Image.open(p).size)}
        (work / 'targets.json').write_text(json.dumps(targets, indent=1))
        print(f'wrote {len(targets)} targets to {work / "targets.json"}')
        return

    if not args.raw or not args.cel:
        ap.error('raw and cel are required unless --init-targets is used')

    cw, ch = (int(v) for v in args.canvas.lower().split('x'))
    targets = load_json(work / 'targets.json', {})
    transforms = load_json(work / 'transforms.json', {})
    tgt = targets[args.cel]
    tx, ty = tgt['offset']
    tw, th = tgt['size']

    im = Image.open(args.raw).convert('RGB')
    keyed = chroma_key(np.asarray(im))
    bx0, by0, bx1, by1 = alpha_bbox(keyed)

    if args.like:
        t = transforms[args.like]
        sx, sy = t['sx'], t['sy']
        fig = keyed.crop(tuple(t['raw_bbox']))
        nw, nh = t['packed_size']
        dx, dy = t['packed_offset']
    else:
        fig = keyed.crop((bx0, by0, bx1, by1))
        sx = tw / fig.width
        sy = th / fig.height
        dx, dy = tx, ty
        nw, nh = tw, th
        transforms[args.cel] = {'sx': sx, 'sy': sy, 'dx': dx - bx0 * sx, 'dy': dy - by0 * sy,
                                'raw_bbox': [bx0, by0, bx1, by1],
                                'packed_size': [nw, nh], 'packed_offset': [dx, dy]}
        (work / 'transforms.json').write_text(json.dumps(transforms, indent=1))

    fig = fig.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    canvas.paste(fig, (dx, dy), fig)
    if args.like:
        cx0, cy0 = dx, dy
        cropped = canvas.crop((dx, dy, dx + nw, dy + nh))
    else:
        cx0, cy0, cx1, cy1 = alpha_bbox(canvas)
        cropped = canvas.crop((cx0, cy0, cx1, cy1))
        # record the ACTUAL shipped window so variants match it byte-for-byte
        transforms[args.cel]['packed_size'] = list(cropped.size)
        transforms[args.cel]['packed_offset'] = [cx0, cy0]
        (work / 'transforms.json').write_text(json.dumps(transforms, indent=1))

    out_dir = work / 'packed'
    out_dir.mkdir(exist_ok=True)
    cropped.save(out_dir / f'{args.cel}.webp', 'WEBP', quality=92, method=6)
    offsets = load_json(work / 'offsets.json', {})
    offsets[args.cel] = [cx0, cy0]
    (work / 'offsets.json').write_text(json.dumps(offsets, indent=1))
    print(f'{args.cel}: raw bbox {(bx0, by0, bx1, by1)} -> packed {cropped.size} @ {[cx0, cy0]}'
          f' (target {tw}x{th} @ {[tx, ty]}, scale {sx:.3f}/{sy:.3f})')


if __name__ == '__main__':
    main()
