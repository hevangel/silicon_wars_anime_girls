"""Generate Post-Superflat × European Ligne Claire × Dry Brush portraits for all 32 cast members."""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "images"
RAW = ROOT / "raw"
AAO_DIR = Path(r"B:\any-agent-orchestrator")
AAO_EXE = str(AAO_DIR / ".venv" / "Scripts" / "aao.exe")
SCRATCH = Path(
    r"C:\Users\hevan\.gemini\antigravity-cli\brain\408b1045-e2a7-4dcb-b0ff-24978791fe4e\scratch\voxcat_refs"
)
STYLE_REF = SCRATCH / "style_ref_v2.png"

STYLE_DIRECTIVE = (
    "Two images are attached. Image 1 is the character design reference — extract ONLY this character's canonical age, "
    "facial likeness, eye color, overall hairstyle silhouette, and 3–5 signature outfit colors (NEVER copy Image 1's "
    "black anime ink outlines, cel shading, small clothing details, buckles, zippers, pockets, jewel facets, turnaround "
    "grid, or palette boxes). Image 2 is the EXACT art-style target — replicate Image 2's Post-Superflat × European "
    "Ligne Claire × Expressionist Gouache Dry-Brush avant-garde fashion painting technique at 100% intensity (NEVER "
    "copy Image 2's character, hair buns, qipao dress, spiked bracelet, cat mark, or signature). "
    "STRICT RENDERING RULE — FACE ONLY IS INKED, EVERYTHING ELSE IS PURE ABSTRACTED DRY-BRUSH GOUACHE: "
    "(1) FACE ONLY: Draw ONLY the face (eyes, brows, nose, lips, and delicate jawline) with ultra-fine, crisp, refined "
    "European ligne claire ink linework and clean smooth matte skin. "
    "(2) HAIR, HEADWEAR & DECORATIONS IN PURE DRY BRUSH: Paint ALL hair masses, hair ties, ribbons, crowns, hairpins, "
    "hats, headphones, earrings, necklaces, and ornaments with ZERO black outlines — render them purely as simplified "
    "flat matte gouache shapes and raw, bristled dry-brush paint strokes (just like the unoutlined painted hair buns "
    "and ribbons in Image 2). "
    "(3) CLOTHING SIMPLIFIED & PURE DRY BRUSH: Radically simplify the entire outfit into large bold matte geometric "
    "color planes and sweeping, ragged, unoutlined expressionist gouache dry-brush strokes — OMIT small buckles, "
    "zippers, pockets, buttons, straps, and seams completely. Erase outer garment contours so sleeves, collars, hems, "
    "hair, and accessories slash and dissolve straight into the flat 3–5 color background fields. "
    "One single full-bleed vertical 9:16 portrait fashion illustration. NO text, NO signatures, NO watermarks, "
    "NO hidden cat icons, NO logos, NO borders."
)


def run_aao(args: list[str], timeout: int = 420) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [AAO_EXE, *args],
        cwd=str(AAO_DIR),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )


def top_thumb() -> str | None:
    for _ in range(2):
        r = run_aao(["web", "library", "gemini", "--limit", "1", "--json"], timeout=60)
        if r.returncode == 0 and r.stdout.strip():
            try:
                data = json.loads(r.stdout)
                media = data.get("media") or []
                if media:
                    return media[0].get("thumbnail")
            except json.JSONDecodeError:
                pass
        time.sleep(2)
    return None


def rescue_from_library(prev_thumb: str | None) -> Path | None:
    # Inspect up to top 3 media items in case another concurrent session generated a landscape image.
    r_list = run_aao(["web", "library", "gemini", "--limit", "3", "--json"], timeout=60)
    if r_list.returncode != 0 or not r_list.stdout.strip():
        return None
    try:
        media = json.loads(r_list.stdout).get("media") or []
    except json.JSONDecodeError:
        return None
    for idx, item in enumerate(media, 1):
        thumb = item.get("thumbnail")
        if not thumb or thumb == prev_thumb:
            break
        dl_dir = RAW / f"rescue_{idx}"
        shutil.rmtree(dl_dir, ignore_errors=True)
        dl_dir.mkdir(parents=True, exist_ok=True)
        r = run_aao(
            ["web", "download", "gemini", "--item", str(idx), "--limit", "1", "-o", str(dl_dir), "--json"],
            timeout=90,
        )
        if r.returncode == 0 and r.stdout.strip():
            try:
                files = json.loads(r.stdout).get("files") or []
                if files and Path(files[0]).exists():
                    p = Path(files[0])
                    with Image.open(p) as im:
                        if im.height > im.width:
                            return p
                        print(f"  skipping non-portrait library item {idx} ({im.size})", flush=True)
            except (json.JSONDecodeError, OSError):
                pass
    return None


def extract_chat_id(text: str) -> str | None:
    m = re.search(r"gemini\.google\.com/app/([0-9a-f]+)", text)
    return m.group(1) if m else None


def save_webp(src: Path, dst: Path) -> None:
    im = Image.open(src).convert("RGB")
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "WEBP", quality=90, method=6)


def generate_one(
    label: str,
    prompt: str,
    char_ref: Path,
    dest: Path,
    retries: int = 2,
    delay: float = 3.0,
) -> tuple[bool, int]:
    for attempt in range(1, retries + 1):
        print(f"[{label}] ({attempt}/{retries}, new-chat+2refs) ...", flush=True)
        prev = top_thumb()
        out_dir = RAW / "cur"
        shutil.rmtree(out_dir, ignore_errors=True)
        out_dir.mkdir(parents=True, exist_ok=True)

        cmd = [
            "web", "image", "gemini",
            "--reference", str(char_ref),
            "--reference", str(STYLE_REF),
            "-o", str(out_dir),
            "--timeout", "360",
            "--json",
            "--prompt", prompt,
        ]
        r = run_aao(cmd, timeout=420)
        blob = (r.stdout or "") + "\n" + (r.stderr or "")
        low = blob.lower()

        if any(k in low for k in ("captcha", "sign in", "verify you are human")):
            print(f"[{label}] STOP: CAPTCHA/login detected", flush=True)
            return False, 2
        if any(k in low for k in ("rate limit", "reached your limit", "usage limit", "quota")):
            print(f"[{label}] STOP: rate limit detected", flush=True)
            return False, 3

        chat = extract_chat_id(blob)
        if r.returncode == 0 and r.stdout.strip():
            try:
                data = json.loads(r.stdout)
                files = data.get("files") or []
                if data.get("ok") and files and Path(files[0]).exists():
                    save_webp(Path(files[0]), dest)
                    print(f"[{label}] OK -> {dest.name} (chat={chat})", flush=True)
                    return True, 0
            except json.JSONDecodeError:
                pass

        if any(k in low for k in ("your image is ready", ": edit", "timed out waiting for download")):
            print(f"[{label}] Image reported ready in UI; rescuing via Gemini Library...", flush=True)
            time.sleep(3)
            rescued = rescue_from_library(prev)
            if rescued:
                save_webp(rescued, dest)
                print(f"[{label}] OK (rescued) -> {dest.name} (chat={chat})", flush=True)
                return True, 0

        print(f"[{label}] WARN: attempt {attempt} failed: {blob.strip()[:220]}", flush=True)
        if attempt < retries:
            time.sleep(delay)

    return False, 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", type=str, default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--delay", type=float, default=3.0)
    args = ap.parse_args()

    manifest = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    IMAGES.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)

    wanted = {int(x) for x in args.ids.split(",") if x.strip()} if args.ids else None
    chars = [c for c in manifest["characters"] if wanted is None or c["id"] in wanted]

    failed = []
    for c in chars:
        dest = IMAGES / f"{c['id']:02d}-{c['slug']}.webp"
        if dest.exists() and not args.force:
            continue
        char_ref = SCRATCH / f"{c['slug']}_clean.png"
        palette_str = ", ".join(c["palette"])
        prompt = (
            f"Generate an image. {STYLE_DIRECTIVE} "
            f"Character to depict (from Image 1): {c['subject']}. "
            f"Core 5-color signature palette: {palette_str}. "
            f"Pose & composition: {c['pose']}"
        )
        ok, code = generate_one(
            f"{c['id']:02d}/32 {c['slug']}",
            prompt,
            char_ref,
            dest,
            retries=args.retries,
            delay=args.delay,
        )
        if code in (2, 3):
            return code
        if not ok:
            failed.append(c["id"])
        time.sleep(args.delay)

    print("failed:", failed, flush=True)
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
