"""Batch-generate Google pose images via `aao web image gemini` with reference always attached."""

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
AAO_CWD = r"B:\any-agent-orchestrator"
AAO_EXE = Path(r"B:\any-agent-orchestrator\.venv\Scripts\aao.exe")
GOOGLE_REF = REPO_ROOT / "characters" / "google" / "character_sheet.png"


def rebuild_data() -> None:
    subprocess.run(
        [sys.executable, str(ROOT / "tools" / "build_prompts.py")],
        check=True,
        capture_output=True,
        text=True,
    )


def parse_json_output(stdout: str) -> dict | None:
    stdout = (stdout or "").strip()
    if not stdout:
        return None
    try:
        return json.loads(stdout)
    except json.JSONDecodeError:
        idx = stdout.rfind("{")
        if idx != -1:
            try:
                return json.loads(stdout[idx:])
            except json.JSONDecodeError:
                pass
    return None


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


def get_top_library_thumb() -> str | None:
    proc = subprocess.run(
        [str(AAO_EXE), "web", "library", "gemini", "--type", "media", "--limit", "1", "--json"],
        cwd=AAO_CWD,
        capture_output=True,
        text=True,
    )
    parsed = parse_json_output(proc.stdout)
    if parsed and parsed.get("ok") and parsed.get("media"):
        return parsed["media"][0].get("thumbnail")
    return None


def download_from_library(pose_raw_dir: Path, prev_thumb: str | None) -> Path | None:
    for _ in range(4):
        thumb = get_top_library_thumb()
        if thumb and (prev_thumb is None or thumb != prev_thumb):
            break
        time.sleep(4.0)
    else:
        return None

    proc = subprocess.run(
        [
            str(AAO_EXE),
            "web",
            "download",
            "gemini",
            "--item",
            "1",
            "--out",
            str(pose_raw_dir),
            "--json",
        ],
        cwd=AAO_CWD,
        capture_output=True,
        text=True,
    )
    parsed = parse_json_output(proc.stdout)
    if parsed and parsed.get("ok") and parsed.get("files"):
        p = Path(parsed["files"][0])
        if p.exists():
            return p
    return None


def looks_like_ready_reply(reason: str) -> bool:
    low = (reason or "").lower()
    return (
        "your image is ready" in low
        or "create a reusable style" in low
        or low.endswith(": edit")
        or "timed out waiting for download button" in low
    )


def looks_like_rate_limit(reason: str) -> bool:
    low = (reason or "").lower()
    return any(
        k in low
        for k in (
            "rate limit",
            "usage limit",
            "reached your limit",
            "image generation limit",
            "limit reached",
            "quota",
            "try again later",
            "daily limit",
        )
    )


def generate_one(pose: dict, chat_id: str | None, ref_path: Path, timeout_s: int = 240) -> tuple[bool, str, str | None]:
    slug = pose["slug"]
    out_webp = IMAGES_DIR / f"{slug}.webp"
    pose_raw_dir = RAW_DIR / slug
    pose_raw_dir.mkdir(parents=True, exist_ok=True)

    prev_thumb = get_top_library_thumb()

    # ALWAYS attach --reference and full character lock so Gemini never drops visual conditioning.
    cmd = [
        str(AAO_EXE),
        "web",
        "image",
        "gemini",
        "--reference",
        str(ref_path),
        "--prompt",
        pose["prompt"],
    ]
    if chat_id:
        cmd += ["--chat", chat_id]

    cmd += [
        "-o",
        str(pose_raw_dir),
        "--timeout",
        str(timeout_s),
        "--json",
    ]

    proc = subprocess.run(cmd, cwd=AAO_CWD, capture_output=True, text=True)
    stdout = (proc.stdout or "").strip()
    stderr = (proc.stderr or "").strip()
    parsed = parse_json_output(stdout)

    returned_url = (parsed or {}).get("url")
    returned_chat_id = extract_chat_id(returned_url)
    # Only accept a chat ID change if we were starting a new chat; never adopt a stray chat ID.
    if chat_id is None and returned_chat_id and returned_url:
        chat_id = returned_chat_id
        save_chat_state(chat_id, returned_url)

    src_path: Path | None = None
    if parsed and parsed.get("ok"):
        files = parsed.get("files") or []
        src_path = Path(files[0]) if files else None
        if not src_path or not src_path.exists():
            candidates = sorted(
                [p for p in pose_raw_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}],
                key=lambda p: p.stat().st_mtime,
                reverse=True,
            )
            src_path = candidates[0] if candidates else None
    else:
        reason = (parsed or {}).get("reason") or (parsed or {}).get("error") or stderr or stdout or f"exit {proc.returncode}"
        if looks_like_ready_reply(reason):
            print(f"[{pose['id']:02d}/24] Image reported ready in UI; rescuing via Gemini Library...", flush=True)
            src_path = download_from_library(pose_raw_dir, prev_thumb)
            if not src_path:
                return False, f"{reason} (and no new image found in Library)", chat_id
        else:
            return False, reason, chat_id

    if not src_path or not src_path.exists():
        return False, "No output file downloaded", chat_id

    im = Image.open(src_path)
    im.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
    im.save(out_webp, "WEBP", quality=90)
    shutil.rmtree(pose_raw_dir, ignore_errors=True)
    return True, str(out_webp), chat_id


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=24)
    parser.add_argument("--ids", type=str, default=None, help="Comma-separated pose IDs to process")
    parser.add_argument("--retries", type=int, default=2)
    parser.add_argument("--delay", type=float, default=3.0)
    parser.add_argument("--chat", type=str, default=None)
    parser.add_argument("--new-chat", action="store_true")
    parser.add_argument("--max-per-chat", type=int, default=5, help="Rotate to a fresh chat after N generated images")
    parser.add_argument("--ref", type=str, default=str(GOOGLE_REF))
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    ref_path = Path(args.ref)

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    data = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    if args.ids:
        wanted = {int(x.strip()) for x in args.ids.split(",") if x.strip()}
        poses = [p for p in data["poses"] if p["id"] in wanted]
    else:
        poses = [p for p in data["poses"] if args.start <= p["id"] <= args.end]

    chat_id = load_chat_id(args.chat, args.new_chat)
    in_chat_count = 0
    if chat_id:
        print(f"Continuing Gemini chat: {chat_id} (with --reference always attached)", flush=True)
    else:
        print("Starting a fresh Gemini chat with clean character reference sheet.", flush=True)

    done = 0
    failed: list[tuple[int, str]] = []
    for p in poses:
        slug = p["slug"]
        out_webp = IMAGES_DIR / f"{slug}.webp"
        if out_webp.exists() and not args.force:
            done += 1
            continue

        if chat_id and args.max_per_chat > 0 and in_chat_count >= args.max_per_chat:
            print(f"Rotating to a fresh Gemini chat after {in_chat_count} poses.", flush=True)
            chat_id = None
            in_chat_count = 0

        ok = False
        msg = ""
        for attempt in range(1, args.retries + 1):
            mode = f"chat={chat_id}+ref" if chat_id else "new-chat+ref"
            print(f"[{p['id']:02d}/24] Generating ({attempt}/{args.retries}, {mode}): {p['tag']} ({p['label_ja']}) ...", flush=True)
            ok, msg, chat_id = generate_one(p, chat_id, ref_path)
            if ok:
                print(f"[{p['id']:02d}/24] OK -> {msg} (chat={chat_id})", flush=True)
                done += 1
                in_chat_count += 1
                rebuild_data()
                break
            print(f"[{p['id']:02d}/24] WARN: {msg}", flush=True)
            if "CAPTCHA" in msg or "login required" in msg.lower() or "sorry" in msg.lower():
                print("Stopping early due to CAPTCHA or login gate.", flush=True)
                rebuild_data()
                sys.exit(2)
            if looks_like_rate_limit(msg):
                print("Stopping early due to Gemini rate limit.", flush=True)
                rebuild_data()
                sys.exit(3)
            time.sleep(args.delay * attempt)

        if not ok:
            failed.append((p["id"], msg))

        time.sleep(args.delay)

    rebuild_data()
    print(f"Finished batch: {done} ready, {len(failed)} failed.", flush=True)
    if failed:
        for pid, reason in failed:
            print(f"  FAILED #{pid:02d}: {reason}", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
