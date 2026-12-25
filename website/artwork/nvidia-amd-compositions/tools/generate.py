"""Render the panels in prompts.json through `aao web image gemini` with Library rescue. Skips finished ones."""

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
IMAGES = ROOT / "images"
RAW = ROOT / "raw"
AAO_CWD = r"B:\any-agent-orchestrator"
AAO = r"B:\any-agent-orchestrator\.venv\Scripts\aao.exe"


def parse_json(out: str) -> dict:
    out = (out or "").strip()
    if not out:
        return {}
    try:
        return json.loads(out)
    except json.JSONDecodeError:
        idx = out.rfind("{")
        if idx != -1:
            try:
                return json.loads(out[idx:])
            except json.JSONDecodeError:
                pass
    return {}


def run(args: list[str]) -> tuple[dict, str]:
    proc = subprocess.run([AAO, "web", *args], cwd=AAO_CWD, capture_output=True,
                          text=True, encoding="utf-8", errors="replace")
    out = (proc.stdout or "").strip()
    return parse_json(out), f"{out}\n{proc.stderr or ''}".strip()


def top_thumb() -> str | None:
    for _ in range(2):
        parsed, _ = run(["library", "gemini", "--type", "media", "--limit", "1", "--json"])
        if parsed.get("ok") and parsed.get("media"):
            return parsed["media"][0].get("thumbnail")
        time.sleep(2.0)
    return None


def rescue_from_library(raw_dir: Path, prev_thumb: str | None) -> Path | None:
    for _ in range(4):
        thumb = top_thumb()
        if thumb and (prev_thumb is None or thumb != prev_thumb):
            break
        time.sleep(4.0)
    else:
        return None
    parsed, _ = run(["download", "gemini", "--item", "1", "--out", str(raw_dir), "--json"])
    if parsed.get("ok") and parsed.get("files"):
        p = Path(parsed["files"][0])
        if p.exists():
            return p
    return None


def looks_like_ready(reason: str) -> bool:
    low = (reason or "").lower()
    return (
        "your image is ready" in low
        or "create a reusable style" in low
        or low.endswith(": edit")
        or "timed out waiting for download button" in low
    )


def looks_like_rate_limit(reason: str) -> bool:
    low = (reason or "").lower()
    return any(k in low for k in (
        "rate limit", "usage limit", "reached your limit", "image generation limit",
        "limit reached", "quota", "try again later", "daily limit",
    ))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", help="comma-separated panel numbers (1-27)")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--per-chat", type=int, default=4)
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--delay", type=float, default=3.0)
    ap.add_argument("--new-chat", action="store_true")
    args = ap.parse_args()

    panels = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))["panels"]
    if args.ids:
        wanted = {int(x) for x in args.ids.split(",")}
        panels = [p for p in panels if p["id"] in wanted]

    IMAGES.mkdir(exist_ok=True)
    RAW.mkdir(exist_ok=True)

    chat, used, failed = None, 0, []
    for p in panels:
        out = IMAGES / f"{p['slug']}.webp"
        if out.exists() and not args.force:
            continue
        if used >= args.per_chat:
            print(f"Rotating to a fresh Gemini chat after {used} panels.", flush=True)
            chat, used = None, 0

        ok = False
        last_reason = ""
        for attempt in range(1, args.retries + 1):
            prev_thumb = top_thumb()
            cmd = ["image", "gemini", "--prompt", p["prompt"]]
            for ref in p["references"]:
                cmd += ["--reference", str(ROOT / ref)]
            if chat and not (args.new_chat and used == 0 and attempt == 1):
                cmd += ["--chat", chat]
            raw = RAW / p["slug"]
            raw.mkdir(parents=True, exist_ok=True)
            mode = f"chat={chat}+refs" if chat else "new-chat+refs"
            print(f"[{p['id']:02d}/27] {p['slug']} {p['title']} ({attempt}/{args.retries}, {mode}) ...", flush=True)
            parsed, log = run([*cmd, "-o", str(raw), "--timeout", "240", "--json"])
            match = re.search(r"/app/([0-9a-f]{16})", parsed.get("url") or "")
            if chat is None and match:
                chat = match.group(1)

            src = None
            if parsed.get("ok"):
                files = [Path(f) for f in parsed.get("files") or []]
                if files and files[0].exists():
                    src = files[0]
            else:
                reason = parsed.get("reason") or parsed.get("error") or log[-400:]
                last_reason = reason
                if looks_like_ready(reason):
                    print(f"[{p['id']:02d}/27] Image reported ready in UI; rescuing via Gemini Library...", flush=True)
                    src = rescue_from_library(raw, prev_thumb)
                    if not src:
                        print(f"[{p['id']:02d}/27] WARN: {reason} (no new Library image)", flush=True)
                else:
                    print(f"[{p['id']:02d}/27] WARN: {reason}", flush=True)
                if "captcha" in reason.lower() or "login required" in reason.lower() or "sorry" in reason.lower():
                    print("Stopping early due to CAPTCHA or login gate.", flush=True)
                    sys.exit(2)
                if looks_like_rate_limit(reason):
                    print("Stopping early due to Gemini rate limit.", flush=True)
                    sys.exit(3)

            if src and src.exists():
                im = Image.open(src).convert("RGB")
                im.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
                im.save(out, "WEBP", quality=90)
                shutil.rmtree(raw, ignore_errors=True)
                used += 1
                ok = True
                print(f"[{p['id']:02d}/27] OK -> {out.name} (chat={chat})", flush=True)
                break
            time.sleep(args.delay * attempt)

        if not ok:
            failed.append((p["id"], last_reason))
        time.sleep(args.delay)

    print("failed:", failed, flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
