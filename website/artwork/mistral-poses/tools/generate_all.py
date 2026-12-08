"""Batch-generate all 24 Mistral AI pose images via `aao web image gemini` (resumable)."""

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
MISTRAL_REF = REPO_ROOT / "characters" / "mistral-ai" / "character_sheet.png"


def rebuild_data() -> None:
    subprocess.run(
        [sys.executable, str(ROOT / "tools" / "build_prompts.py")],
        check=True,
        capture_output=True,
        text=True,
    )


def generate_one(pose: dict, timeout_s: int = 240) -> tuple[bool, str]:
    slug = pose["slug"]
    out_webp = IMAGES_DIR / f"{slug}.webp"
    pose_raw_dir = RAW_DIR / slug
    pose_raw_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        str(AAO_EXE),
        "web",
        "image",
        "gemini",
        "--reference",
        str(MISTRAL_REF),
        "--prompt",
        pose["prompt"],
        "-o",
        str(pose_raw_dir),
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
            [p for p in pose_raw_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
        src_path = candidates[0] if candidates else None

    if not src_path or not src_path.exists():
        return False, "No output file downloaded"

    im = Image.open(src_path)
    im.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
    im.save(out_webp, "WEBP", quality=90)
    shutil.rmtree(pose_raw_dir, ignore_errors=True)
    return True, str(out_webp)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=24)
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--delay", type=float, default=2.5)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    data = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    poses = [p for p in data["poses"] if args.start <= p["id"] <= args.end]

    done = 0
    failed: list[tuple[int, str]] = []
    for p in poses:
        slug = p["slug"]
        out_webp = IMAGES_DIR / f"{slug}.webp"
        if out_webp.exists() and not args.force:
            done += 1
            continue

        ok = False
        msg = ""
        for attempt in range(1, args.retries + 1):
            print(f"[{p['id']:02d}/24] Generating ({attempt}/{args.retries}): {p['tag']} ({p['label_ja']}) ...", flush=True)
            ok, msg = generate_one(p)
            if ok:
                print(f"[{p['id']:02d}/24] OK -> {msg}", flush=True)
                done += 1
                rebuild_data()
                break
            print(f"[{p['id']:02d}/24] WARN: {msg}", flush=True)
            if "CAPTCHA" in msg or "login required" in msg.lower() or "sorry" in msg.lower():
                print("Stopping early due to CAPTCHA or login gate.", flush=True)
                rebuild_data()
                sys.exit(2)
            time.sleep(args.delay * attempt)

        if not ok:
            failed.append((p["id"], msg))

        time.sleep(args.delay)

    rebuild_data()
    print(f"Finished range {args.start}..{args.end}: {done} ready, {len(failed)} failed.", flush=True)
    if failed:
        for pid, reason in failed:
            print(f"  FAILED #{pid:02d}: {reason}", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
