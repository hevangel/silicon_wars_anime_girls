#!/usr/bin/env python3
"""
pack_cels.py — Tight-crop transparent anime cels to WebP and emit offset metadata.

Usage:
  python apps/cell_editor/tools/pack_cels.py --input raw_cels/ --output projects/my_ep/
  python apps/cell_editor/tools/pack_cels.py --input raw_cels/ --output projects/my_ep/ --chroma-key 00ff00 --tolerance 70
"""

from __future__ import annotations

import argparse
import colorsys
import json
from pathlib import Path
from PIL import Image


def parse_hex_color(s: str) -> tuple[int, int, int]:
    s = s.lstrip("#")
    if len(s) != 6:
        raise ValueError(f"Expected 6-digit hex color, got {s!r}")
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def chroma_key_image(
    im: Image.Image,
    key_rgb: tuple[int, int, int],
    tolerance: float = 65.0,
    feather: float = 20.0,
    despill: bool = True,
) -> Image.Image:
    """Remove a solid chroma-key background with soft alpha edge and optional despill."""
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    kr, kg, kb = key_rgb
    is_green = kg > kr and kg > kb

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            dist = ((r - kr) ** 2 + (g - kg) ** 2 + (b - kb) ** 2) ** 0.5
            if dist <= tolerance:
                px[x, y] = (0, 0, 0, 0)
            elif dist < tolerance + feather:
                alpha_scale = (dist - tolerance) / feather
                na = int(a * alpha_scale)
                if despill and is_green and g > max(r, b):
                    g = max(r, b)
                px[x, y] = (r, g, b, na)
            elif despill and is_green and g > max(r, b) + 18:
                g = int((g + max(r, b)) * 0.5)
                px[x, y] = (r, g, b, a)
    return rgba


def extract_hue_mask(
    im: Image.Image,
    hue_min: float,
    hue_max: float,
    sat_min: float = 0.30,
    val_min: float = 0.15,
) -> Image.Image:
    """Isolate pixels within an HSV hue range (0-360 deg) for live garment recoloring."""
    rgba = im.convert("RGBA")
    out = Image.new("RGBA", rgba.size, (0, 0, 0, 0))
    src = rgba.load()
    dst = out.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a < 10:
                continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            deg = hh * 360.0
            in_hue = (hue_min <= deg <= hue_max) if hue_min <= hue_max else (deg >= hue_min or deg <= hue_max)
            if in_hue and ss >= sat_min and vv >= val_min:
                dst[x, y] = (r, g, b, a)
    return out


def pack_directory(
    input_dir: Path,
    output_dir: Path,
    canvas_size: tuple[int, int] | None = None,
    quality: int = 90,
    lossless: bool = False,
    chroma_key: tuple[int, int, int] | None = None,
    tolerance: float = 65.0,
    hue_mask_prefix: str | None = None,
    hue_range: tuple[float, float] | None = None,
    sat_min: float = 0.30,
) -> dict[str, list[int]]:
    assets_dir = output_dir / "a"
    assets_dir.mkdir(parents=True, exist_ok=True)

    offsets: dict[str, list[int]] = {}
    supported = {".png", ".webp", ".jpg", ".jpeg"}
    files = sorted(p for p in input_dir.iterdir() if p.is_file() and p.suffix.lower() in supported)

    for path in files:
        key = path.stem
        im = Image.open(path)
        if canvas_size and im.size != canvas_size:
            im = im.resize(canvas_size, Image.Resampling.LANCZOS)

        is_plate = key.startswith("plate_")
        if is_plate:
            rgb = im.convert("RGB")
            rgb.save(assets_dir / f"{key}.webp", format="WEBP", quality=quality, lossless=lossless)
            offsets[key] = [0, 0]
            print(f"[plate] {key:32s} offset=[0, 0] size={rgb.size[0]}x{rgb.size[1]}")
            continue

        if chroma_key is not None:
            im = chroma_key_image(im, chroma_key, tolerance=tolerance)
        else:
            im = im.convert("RGBA")

        bbox = im.getbbox()
        if bbox is None:
            print(f"[skip ] {key:32s} (fully transparent)")
            continue

        cropped = im.crop(bbox)
        cropped.save(assets_dir / f"{key}.webp", format="WEBP", quality=quality, lossless=lossless)
        offsets[key] = [bbox[0], bbox[1]]
        print(f"[cel  ] {key:32s} offset={offsets[key]} size={cropped.size[0]}x{cropped.size[1]}")

        # Optional garment hue mask extraction (e.g., c_R_* -> h_R_*)
        if hue_mask_prefix and hue_range and key.startswith(hue_mask_prefix):
            base_name = key[2:] if key.startswith("c_") else key
            h_key = "h_" + base_name
            mask_full = extract_hue_mask(im, hue_range[0], hue_range[1], sat_min=sat_min)
            mbbox = mask_full.getbbox()
            if mbbox is not None:
                mcropped = mask_full.crop(mbbox)
                mcropped.save(assets_dir / f"{h_key}.webp", format="WEBP", quality=quality, lossless=lossless)
                offsets[h_key] = [mbbox[0], mbbox[1]]
                print(f"[mask ] {h_key:32s} offset={offsets[h_key]} size={mcropped.size[0]}x{mcropped.size[1]}")

    out_json = output_dir / "offsets.json"
    out_json.write_text(json.dumps(offsets, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {len(offsets)} entries to {out_json}")
    return offsets


def main() -> None:
    ap = argparse.ArgumentParser(description="Tight-crop anime cels to WebP and generate offsets.json")
    ap.add_argument("--input", "-i", required=True, type=Path, help="Directory of full-frame raw PNG/WebP cels & plates")
    ap.add_argument("--output", "-o", required=True, type=Path, help="Project output directory (creates a/*.webp & offsets.json)")
    ap.add_argument("--width", type=int, default=0, help="Optional target canvas width (e.g. 1672)")
    ap.add_argument("--height", type=int, default=0, help="Optional target canvas height (e.g. 941)")
    ap.add_argument("--quality", type=int, default=90, help="WebP quality (default 90)")
    ap.add_argument("--lossless", action="store_true", help="Use lossless WebP")
    ap.add_argument("--chroma-key", type=str, default=None, help="Hex color to key out (e.g. 00ff00)")
    ap.add_argument("--tolerance", type=float, default=65.0, help="Chroma key RGB distance tolerance")
    ap.add_argument("--hue-mask-prefix", type=str, default=None, help="Extract garment hue mask for keys with this prefix (e.g. c_R)")
    ap.add_argument("--hue-range", type=float, nargs=2, default=None, metavar=("MIN_DEG", "MAX_DEG"), help="HSV hue range in degrees (0-360)")
    ap.add_argument("--sat-min", type=float, default=0.30, help="Minimum saturation for hue mask")
    args = ap.parse_args()

    canvas = (args.width, args.height) if args.width > 0 and args.height > 0 else None
    key_rgb = parse_hex_color(args.chroma_key) if args.chroma_key else None
    hr = (args.hue_range[0], args.hue_range[1]) if args.hue_range else None

    pack_directory(
        input_dir=args.input,
        output_dir=args.output,
        canvas_size=canvas,
        quality=args.quality,
        lossless=args.lossless,
        chroma_key=key_rgb,
        tolerance=args.tolerance,
        hue_mask_prefix=args.hue_mask_prefix,
        hue_range=hr,
        sat_min=args.sat_min,
    )


if __name__ == "__main__":
    main()
