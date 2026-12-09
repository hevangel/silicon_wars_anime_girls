#!/usr/bin/env python3
"""
render_screen.py — Perspective-warp a 2D monitor/HUD image into a 4-corner quad
on the master canvas, tight-crop to WebP, and print its [x, y] offset.

Usage:
  python apps/cell_editor/tools/render_screen.py \
    --image my_hud.png \
    --quad 626,238,1093,209,1080,492,613,505 \
    --canvas 1672x941 \
    --output projects/my_ep/a/screen_hud.webp
"""

from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image


def solve_perspective_coeffs(
    src_pts: list[tuple[float, float]],
    dst_pts: list[tuple[float, float]],
) -> tuple[float, ...]:
    """Solve 8x8 linear system for PIL Image.Transform.PERSPECTIVE (dst -> src)."""
    matrix = []
    rhs = []
    for (sx, sy), (dx, dy) in zip(src_pts, dst_pts):
        matrix.append([dx, dy, 1.0, 0.0, 0.0, 0.0, -sx * dx, -sx * dy])
        rhs.append(sx)
        matrix.append([0.0, 0.0, 0.0, dx, dy, 1.0, -sy * dx, -sy * dy])
        rhs.append(sy)

    # Gaussian elimination with partial pivoting (pure stdlib, no numpy required)
    n = 8
    aug = [matrix[i] + [rhs[i]] for i in range(n)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(aug[r][col]))
        aug[col], aug[piv] = aug[piv], aug[col]
        div = aug[col][col]
        for j in range(col, n + 1):
            aug[col][j] /= div
        for r in range(n):
            if r != col:
                f = aug[r][col]
                for j in range(col, n + 1):
                    aug[r][j] -= f * aug[col][j]
    return tuple(aug[i][n] for i in range(n))


def warp_to_quad(
    src_path: Path,
    quad: list[tuple[float, float]],
    canvas_size: tuple[int, int],
    output_path: Path,
    quality: int = 92,
) -> tuple[list[int], tuple[int, int]]:
    src = Image.open(src_path).convert("RGBA")
    sw, sh = src.size
    src_pts = [(0.0, 0.0), (float(sw), 0.0), (float(sw), float(sh)), (0.0, float(sh))]
    coeffs = solve_perspective_coeffs(src_pts, quad)
    warped = src.transform(canvas_size, Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC)

    bbox = warped.getbbox()
    if bbox is None:
        raise RuntimeError("Warped screen image is empty; check --quad coordinates.")
    cropped = warped.crop(bbox)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cropped.save(output_path, format="WEBP", quality=quality)
    return [bbox[0], bbox[1]], cropped.size


def main() -> None:
    ap = argparse.ArgumentParser(description="Perspective-warp a 2D UI image into a monitor quad WebP cel")
    ap.add_argument("--image", "-i", required=True, type=Path, help="Input 2D UI/HUD image")
    ap.add_argument("--quad", required=True, type=str, help="TL,TR,BR,BL corners as x0,y0,x1,y1,x2,y2,x3,y3")
    ap.add_argument("--canvas", default="1672x941", help="Master canvas WxH (default 1672x941)")
    ap.add_argument("--output", "-o", required=True, type=Path, help="Output WebP path")
    ap.add_argument("--quality", type=int, default=92)
    args = ap.parse_args()

    vals = [float(v.strip()) for v in args.quad.split(",")]
    if len(vals) != 8:
        raise ValueError("--quad must have 8 comma-separated numbers: x0,y0,x1,y1,x2,y2,x3,y3")
    quad = [(vals[0], vals[1]), (vals[2], vals[3]), (vals[4], vals[5]), (vals[6], vals[7])]
    cw, ch = (int(x) for x in args.canvas.lower().split("x"))

    off, sz = warp_to_quad(args.image, quad, (cw, ch), args.output, quality=args.quality)
    print(f"Saved {args.output} offset={off} size={sz[0]}x{sz[1]}")


if __name__ == "__main__":
    main()
