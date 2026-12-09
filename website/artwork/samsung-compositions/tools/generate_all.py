"""Batch-generate all 54 Samsung photo composition images (with guide lines) via `aao web image gemini`."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
RAW_DIR = ROOT / "raw"
AAO_EXE = Path(r"B:\any-agent-orchestrator\.venv\Scripts\aao.exe")
SAMSUNG_REF = REPO_ROOT / "characters" / "samsung" / "character_sheet.png"


def rebuild_data() -> None:
    subprocess.run(
        [sys.executable, str(ROOT / "tools" / "build_prompts.py")],
        check=True,
        capture_output=True,
        text=True,
    )


def generate_one(comp: dict, timeout_s: int = 240, include_comp_ref: bool = True) -> tuple[bool, str]:
    slug = comp["slug"]
    out_webp = IMAGES_DIR / f"{slug}.webp"
    comp_raw_dir = RAW_DIR / slug
    comp_raw_dir.mkdir(parents=True, exist_ok=True)
    ref_comp_path = ROOT / comp["ref_pose"]

    cmd = [
        str(AAO_EXE),
        "web",
        "image",
        "gemini",
        "--reference",
        str(SAMSUNG_REF),
    ]
    if include_comp_ref:
        cmd += ["--reference", str(ref_comp_path)]

    prompt_text = comp["prompt"]
    if not include_comp_ref:
        prompt_text = prompt_text.replace("Reference Image 1 (her official character sheet)", "the attached character reference sheet")
        prompt_text = prompt_text.replace("Match the exact camera framing and spatial composition of Reference Image 2, and draw the EXACT same ", "Draw ")
        prompt_text = prompt_text.replace("Reference Image 2", "the described layout")

    cmd += [
        "--prompt",
        prompt_text,
        "-o",
        str(comp_raw_dir),
        "--timeout",
        str(timeout_s),
        "--json",
    ]

    proc = subprocess.run(cmd, capture_output=True, text=True)
    stdout = (proc.stdout or "").strip()
    stderr = (proc.stderr or "").strip()

    parsed = None
    if stdout:
        try:
            parsed = json.loads(stdout)
        except json.JSONDecodeError:
            idx = stdout.rfind("{")
            if idx != -1:
                try:
                    parsed = json.loads(stdout[idx:])
                except json.JSONDecodeError:
                    pass

    if not parsed or not parsed.get("ok"):
        reason = (parsed or {}).get("reason") or stderr or stdout or f"exit {proc.returncode}"
        return False, reason

    files = parsed.get("files") or []
    src_path = Path(files[0]) if files else None
    if not src_path or not src_path.exists():
        candidates = sorted(
            [p for p in comp_raw_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
        src_path = candidates[0] if candidates else None

    if not src_path or not src_path.exists():
        return False, "No output file downloaded"

    im = Image.open(src_path)
    im.thumbnail((1000, 1500), Image.Resampling.LANCZOS)
    im.save(out_webp, "WEBP", quality=90)
    shutil.rmtree(comp_raw_dir, ignore_errors=True)
    return True, str(out_webp)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=54)
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--delay", type=float, default=2.5)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--no-comp-ref", action="store_true")
    args = parser.parse_args()

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    data = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    comps = [c for c in data["compositions"] if args.start <= c["id"] <= args.end]

    done = 0
    failed: list[tuple[int, str]] = []
    for c in comps:
        slug = c["slug"]
        out_webp = IMAGES_DIR / f"{slug}.webp"
        if out_webp.exists() and not args.force:
            done += 1
            continue

        ok = False
        msg = ""
        for attempt in range(1, args.retries + 1):
            print(f"[{c['id']:02d}/54] Generating ({attempt}/{args.retries}): {c['name_en']} ({c['name_ja']}) ...", flush=True)
            ok, msg = generate_one(c, include_comp_ref=not args.no_comp_ref)
            if ok:
                print(f"[{c['id']:02d}/54] OK -> {msg}", flush=True)
                done += 1
                rebuild_data()
                break
            print(f"[{c['id']:02d}/54] WARN: {msg}", flush=True)
            if any(k in msg.lower() for k in ("captcha", "login required", "sorry", "limit resets", "usage in settings")):
                print("Stopping early due to quota limit, CAPTCHA, or login gate.", flush=True)
                rebuild_data()
                sys.exit(2)
            if "Attach the reference image" in msg or "Timeout" in msg:
                print(f"[{c['id']:02d}/54] Resetting Gemini browser session via `aao web close gemini`...", flush=True)
                subprocess.run([str(AAO_EXE), "web", "close", "gemini"], capture_output=True, text=True)
                time.sleep(3.0)
            time.sleep(args.delay * attempt)

        if not ok:
            failed.append((c["id"], msg))

        time.sleep(args.delay)

    rebuild_data()
    print(f"Finished range {args.start}..{args.end}: {done} ready, {len(failed)} failed.", flush=True)
    if failed:
        for cid, reason in failed:
            print(f"  FAILED #{cid:02d}: {reason}", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
