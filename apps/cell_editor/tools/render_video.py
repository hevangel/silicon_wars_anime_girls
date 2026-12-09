#!/usr/bin/env python3
"""
render_video.py — Offline 24fps cel-animation compositor (Pillow + ffmpeg).

Reads any project.json + xs.json + a/*.webp (+ optional voice.mp3), applies
background-matched lighting grade, anime diffusion bloom (撮影), and warm vignette,
and encodes an H.264 MP4 (or exports a single preview PNG with --frame N).

Usage:
  python apps/cell_editor/tools/render_video.py --project apps/cell_editor/projects/manzai/project.json --output out.mp4
  python apps/cell_editor/tools/render_video.py --project apps/cell_editor/projects/manzai/project.json --frame 12 --output preview.png
"""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter


def apply_grade(im: Image.Image, b: float, s: float) -> Image.Image:
    """Apply brightness & saturation grade to an RGBA cel while preserving alpha."""
    if abs(b - 1.0) < 1e-3 and abs(s - 1.0) < 1e-3:
        return im
    rgb = im.convert("RGB")
    alpha = im.getchannel("A")
    if abs(b - 1.0) >= 1e-3:
        rgb = ImageEnhance.Brightness(rgb).enhance(b)
    if abs(s - 1.0) >= 1e-3:
        rgb = ImageEnhance.Color(rgb).enhance(s)
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out


def make_vignette(w: int, h: int, strength: float = 0.30) -> Image.Image:
    """Precompute a warm radial vignette mask (RGBA)."""
    # Compute at 1/4 res and upscale smoothly for speed
    sw, sh = max(64, w // 4), max(64, h // 4)
    vig = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    px = vig.load()
    cx, cy = sw / 2.0, sh / 2.0
    r0 = sh * 0.45
    r1 = sh * 0.95
    span = max(1.0, r1 - r0)
    for y in range(sh):
        dy = y - cy
        for x in range(sw):
            dx = x - cx
            dist = (dx * dx + dy * dy) ** 0.5
            if dist > r0:
                t = min(1.0, (dist - r0) / span)
                a = int(255 * strength * t * t)
                px[x, y] = (20, 8, 0, a)
    return vig.resize((w, h), Image.Resampling.BILINEAR)


def apply_bloom(base_rgb: Image.Image, blur_px: float = 5.0, alpha: float = 0.20) -> Image.Image:
    """Classic anime photography diffusion bloom (half-res contrast + Gaussian blur + screen blend)."""
    w, h = base_rgb.size
    half = base_rgb.resize((w // 2, h // 2), Image.Resampling.BILINEAR)
    half = ImageEnhance.Brightness(half).enhance(0.85)
    half = ImageEnhance.Contrast(half).enhance(1.9)
    half = half.filter(ImageFilter.GaussianBlur(radius=blur_px))
    half = half.resize((w, h), Image.Resampling.BILINEAR)
    screened = ImageChops.screen(base_rgb, half)
    return Image.blend(base_rgb, screened, alpha)


def pick_video_encoder() -> list[str]:
    """Auto-detect the best available H.264/MP4 video encoder in the installed ffmpeg."""
    try:
        out = subprocess.check_output(["ffmpeg", "-hide_banner", "-encoders"], text=True, stderr=subprocess.DEVNULL)
    except Exception:
        return ["-c:v", "libx264", "-crf", "18"]
    for enc, flags in [
        ("libx264", ["-c:v", "libx264", "-crf", "18"]),
        ("libopenh264", ["-c:v", "libopenh264", "-b:v", "6M"]),
        ("h264_mf", ["-c:v", "h264_mf", "-b:v", "6M"]),
        ("mpeg4", ["-c:v", "mpeg4", "-q:v", "3"]),
    ]:
        if enc in out:
            return flags
    return ["-c:v", "mpeg4", "-q:v", "3"]


def render(
    project_path: Path,
    output_path: Path,
    plate_idx: int = 0,
    single_frame: int | None = None,
    max_frames: int | None = None,
    enable_bloom: bool = True,
    enable_vignette: bool = True,
) -> None:
    proj = json.loads(project_path.read_text(encoding="utf-8"))
    pdir = project_path.parent
    xs = json.loads((pdir / proj["xsheetUrl"]).read_text(encoding="utf-8"))
    asset_dir = (pdir / proj["assetBase"]).resolve()

    cw = int(proj.get("canvas", {}).get("width", 1672))
    ch = int(proj.get("canvas", {}).get("height", 941))
    # Ensure even dimensions for H.264 yuv420p
    out_w = cw - (cw % 2)
    out_h = ch - (ch % 2)
    fps = int(xs.get("fps", 24))
    offsets: dict[str, list[int]] = xs["img"]
    frames = xs["frames"]

    plates = proj.get("plates", [])
    plate_def = plates[plate_idx] if plates else None
    filt = (plate_def or {}).get("filter", {"b": 1.0, "s": 1.0, "h": 0})
    b_val = float(filt.get("b", 1.0))
    s_val = float(filt.get("s", 1.0))

    # Lazy image cache (with graded copies for foreground cels)
    cache_raw: dict[str, Image.Image] = {}
    cache_graded: dict[str, Image.Image] = {}

    def get_cel(key: str, graded: bool = True) -> Image.Image | None:
        if key not in offsets:
            return None
        if not graded:
            if key not in cache_raw:
                cache_raw[key] = Image.open(asset_dir / f"{key}.webp").convert("RGBA")
            return cache_raw[key]
        if key not in cache_graded:
            im = Image.open(asset_dir / f"{key}.webp").convert("RGBA")
            cache_graded[key] = apply_grade(im, b_val, s_val)
        return cache_graded[key]

    bg_plate = Image.open(asset_dir / f"{plate_def['key']}.webp").convert("RGBA") if plate_def else Image.new("RGBA", (cw, ch), (18, 16, 21, 255))
    vig_layer = make_vignette(cw, ch) if enable_vignette else None
    bloom_cfg = proj.get("photography", {}).get("bloom", {})
    screen_cfg = proj.get("screen", {})
    screen_alpha = float(screen_cfg.get("alpha", 0.9))

    def compose_frame(fi: int) -> Image.Image:
        scr_key, char_cels = frames[fi]
        canvas = bg_plate.copy()

        # Screen layer
        if screen_cfg.get("enabled") and scr_key:
            sim = get_cel(scr_key, graded=False)
            if sim is not None:
                if screen_alpha < 0.999:
                    sim = sim.copy()
                    a = sim.getchannel("A").point(lambda v: int(v * screen_alpha))
                    sim.putalpha(a)
                ox, oy = offsets[scr_key]
                canvas.alpha_composite(sim, (ox, oy))

        # Characters + props
        for ch_def in proj.get("characters", []):
            for bp in ch_def.get("behindProps", []):
                pim = get_cel(bp["key"], graded=True)
                if pim is not None:
                    canvas.alpha_composite(pim, tuple(offsets[bp["key"]]))
            for ap_key in ch_def.get("attachedProps", []):
                aim = get_cel(ap_key, graded=True)
                if aim is not None:
                    canvas.alpha_composite(aim, tuple(offsets[ap_key]))
            cel_name = char_cels[ch_def["slot"]]
            if cel_name:
                full_key = (ch_def.get("celPrefix") or "c_") + cel_name
                cim = get_cel(full_key, graded=True)
                if cim is not None:
                    canvas.alpha_composite(cim, tuple(offsets[full_key]))

        rgb = canvas.convert("RGB")
        if enable_bloom and bloom_cfg.get("enabled", True):
            rgb = apply_bloom(rgb, blur_px=float(bloom_cfg.get("blurPx", 5.0)), alpha=float(bloom_cfg.get("alpha", 0.2)))
        if vig_layer is not None:
            rgba = rgb.convert("RGBA")
            rgba.alpha_composite(vig_layer)
            rgb = rgba.convert("RGB")
        if (out_w, out_h) != (cw, ch):
            rgb = rgb.crop((0, 0, out_w, out_h))
        return rgb

    if single_frame is not None:
        img = compose_frame(max(0, min(len(frames) - 1, single_frame)))
        output_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(output_path)
        print(f"Rendered frame {single_frame} -> {output_path} ({img.size[0]}x{img.size[1]})")
        return

    total = min(len(frames), max_frames) if max_frames else len(frames)
    audio_path = (pdir / proj["audioUrl"]).resolve() if proj.get("audioUrl") else None

    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{out_w}x{out_h}", "-pix_fmt", "rgb24", "-r", str(fps),
        "-i", "-",
    ]
    if audio_path and audio_path.exists():
        cmd.extend(["-i", str(audio_path), "-c:a", "aac", "-b:a", "192k", "-shortest"])
    v_enc = pick_video_encoder()
    cmd.extend([*v_enc, "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output_path)])

    output_path.parent.mkdir(parents=True, exist_ok=True)
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    for fi in range(total):
        rgb = compose_frame(fi)
        proc.stdin.write(rgb.tobytes())
        if (fi + 1) % 48 == 0 or fi + 1 == total:
            print(f"  rendered {fi + 1}/{total} frames")
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg exited with code {rc}")
    print(f"Encoded video -> {output_path} ({total} frames @ {fps}fps)")


def main() -> None:
    ap = argparse.ArgumentParser(description="Offline 24fps cel-animation video/frame renderer")
    ap.add_argument("--project", "-p", required=True, type=Path, help="Path to project.json")
    ap.add_argument("--output", "-o", required=True, type=Path, help="Output .mp4 or .png path")
    ap.add_argument("--plate", type=int, default=0, help="Background plate index (default 0)")
    ap.add_argument("--frame", type=int, default=None, help="Render a single frame index as PNG")
    ap.add_argument("--max-frames", type=int, default=None, help="Limit total frames (useful for quick test renders)")
    ap.add_argument("--no-bloom", action="store_true")
    ap.add_argument("--no-vignette", action="store_true")
    args = ap.parse_args()

    render(
        project_path=args.project,
        output_path=args.output,
        plate_idx=args.plate,
        single_frame=args.frame,
        max_frames=args.max_frames,
        enable_bloom=not args.no_bloom,
        enable_vignette=not args.no_vignette,
    )


if __name__ == "__main__":
    main()
