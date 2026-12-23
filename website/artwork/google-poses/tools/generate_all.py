"""Batch-generate all 24 Google pose images via `aao web image gemini` on one chat (resumable)."""

from __future__ import annotations

import argparse
import json
import re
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
CHAT_STATE_PATH = ROOT / "chat_state.json"
AAO_EXE = Path(r"B:\any-agent-orchestrator\.venv\Scripts\aao.exe")
GOOGLE_REF = REPO_ROOT / "characters" / "google" / "character_sheet.png"


def rebuild_data() -> None:
    subprocess.run(
        [sys.executable, str(ROOT / "tools" / "build_prompts.py")],
        check=True,
        capture_output=True,
        text=True,
    )


def extract_chat_id(url: str | None) -> str | None:
    if not url:
        return None
    m = re.search(r"/app/([0-9a-f]{16})", url, re.I)
    return m.group(1).lower() if m else None


def load_chat_id(override: str | None, new_chat: bool) -> str | None:
    if override:
        return extract_chat_id(override) or override
    if new_chat:
        return None
    if CHAT_STATE_PATH.exists():
        try:
            data = json.loads(CHAT_STATE_PATH.read_text(encoding="utf-8"))
            return data.get("chat_id")
        except Exception:
            return None
    return None


def save_chat_state(chat_id: str, url: str) -> None:
    CHAT_STATE_PATH.write_text(
        json.dumps({"chat_id": chat_id, "url": url}, indent=2) + "\n",
        encoding="utf-8",
    )


def short_prompt(pose: dict) -> str:
    return (
        f"Draw the same girl from the previous images in this chat, keeping her exact face, "
        f"hairstyle, rainbow hair streaks, eye color, outfit, accessories, and anime cel-shaded art style unchanged. "
        f"Square 1:1 composition, bright natural daylight, no text, no watermarks, no borders. "
        f"Pose #{pose['id']:02d} — {pose['tag']} ({pose['label_ja']}): {pose['scene']}"
    )


def generate_one(pose: dict, chat_id: str | None, ref_path: Path, timeout_s: int = 240) -> tuple[bool, str, str | None]:
    slug = pose["slug"]
    out_webp = IMAGES_DIR / f"{slug}.webp"
    pose_raw_dir = RAW_DIR / slug
    pose_raw_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        str(AAO_EXE),
        "web",
        "image",
        "gemini",
    ]
    if chat_id:
        cmd += ["--chat", chat_id, "--prompt", short_prompt(pose)]
    else:
        cmd += ["--reference", str(ref_path), "--prompt", pose["prompt"]]

    cmd += [
        "-o",
        str(pose_raw_dir),
        "--timeout",
        str(timeout_s),
        "--json",
    ]

    proc = subprocess.run(cmd, cwd=r"B:\any-agent-orchestrator", capture_output=True, text=True)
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
        reason = (parsed or {}).get("reason") or (parsed or {}).get("error") or stderr or stdout or f"exit {proc.returncode}"
        return False, reason, chat_id

    returned_url = parsed.get("url")
    new_chat_id = extract_chat_id(returned_url) or chat_id
    if new_chat_id and returned_url:
        save_chat_state(new_chat_id, returned_url)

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
        return False, "No output file downloaded", new_chat_id

    im = Image.open(src_path)
    im.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
    im.save(out_webp, "WEBP", quality=90)
    shutil.rmtree(pose_raw_dir, ignore_errors=True)
    return True, str(out_webp), new_chat_id


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=24)
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--delay", type=float, default=2.0)
    parser.add_argument("--chat", type=str, default=None)
    parser.add_argument("--new-chat", action="store_true")
    parser.add_argument("--ref", type=str, default=str(GOOGLE_REF))
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    ref_path = Path(args.ref)

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    data = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    poses = [p for p in data["poses"] if args.start <= p["id"] <= args.end]
    chat_id = load_chat_id(args.chat, args.new_chat)
    if chat_id:
        print(f"Continuing Gemini chat: {chat_id}", flush=True)
    else:
        print("Starting a new Gemini chat with character reference sheet.", flush=True)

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
            mode = f"chat={chat_id}" if chat_id else "new-chat+ref"
            print(f"[{p['id']:02d}/24] Generating ({attempt}/{args.retries}, {mode}): {p['tag']} ({p['label_ja']}) ...", flush=True)
            ok, msg, chat_id = generate_one(p, chat_id, ref_path)
            if ok:
                print(f"[{p['id']:02d}/24] OK -> {msg} (chat={chat_id})", flush=True)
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
