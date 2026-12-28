"""Generate Microsoft 120 Design Verbalization examples (36 plates) via AAO Gemini Web."""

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
CLEAN_SHEET = Path(
    r"C:\Users\hevan\.gemini\antigravity-cli\brain\408b1045-e2a7-4dcb-b0ff-24978791fe4e\scratch\microsoft_sheet_clean.png"
)

LOCK = (
    "One character reference sheet is attached showing a composed 30-year-old adult woman with ash-blonde hair "
    "in a neat low bun secured with a four-color windowpane hair clip, rectangular black-rimmed glasses, blue eyes, "
    "a tailored dark charcoal knee-length business dress under a fitted charcoal blazer with a tiny four-color "
    "windowpane lapel pin and azure pocket square, a blue lanyard ID badge, dark pumps, and a white coffee mug "
    "with a four-color windowpane motif. Keep her face, hair, glasses, suit, and mug 100% faithful to the attached "
    "character sheet, and never render the turnaround layout or color swatches."
)
STYLE = (
    "Polished contemporary anime illustration integrated into crisp, publication-grade graphic design. "
    "One single full-bleed vertical 3:4 poster/card image. Crisp legible English typography where specified; "
    "no brand names, no watermarks, no garbled text, no extra borders outside the poster."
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
    cur = top_thumb()
    if not cur or cur == prev_thumb:
        return None
    dl_dir = RAW / "rescue"
    shutil.rmtree(dl_dir, ignore_errors=True)
    dl_dir.mkdir(parents=True, exist_ok=True)
    r = run_aao(
        ["web", "download", "gemini", "--item", "1", "--limit", "1", "-o", str(dl_dir), "--json"],
        timeout=90,
    )
    if r.returncode == 0 and r.stdout.strip():
        try:
            data = json.loads(r.stdout)
            files = data.get("files") or []
            if files:
                p = Path(files[0])
                if p.exists():
                    return p
        except json.JSONDecodeError:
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
    ref: Path,
    dest: Path,
    chat_id: str | None,
    retries: int = 2,
    delay: float = 3.0,
) -> tuple[bool, str | None, int]:
    for attempt in range(1, retries + 1):
        mode = f"chat={chat_id}+ref" if chat_id else "new-chat+ref"
        print(f"[{label}] ({attempt}/{retries}, {mode}) ...", flush=True)
        prev = top_thumb()
        out_dir = RAW / "cur"
        shutil.rmtree(out_dir, ignore_errors=True)
        out_dir.mkdir(parents=True, exist_ok=True)

        cmd = ["web", "image", "gemini", "--reference", str(ref)]
        if chat_id:
            cmd += ["--chat", chat_id]
        cmd += ["-o", str(out_dir), "--timeout", "360", "--json", "--prompt", prompt]

        r = run_aao(cmd, timeout=420)
        blob = (r.stdout or "") + "\n" + (r.stderr or "")
        low = blob.lower()

        if any(k in low for k in ("captcha", "sign in", "verify you are human")):
            print(f"[{label}] STOP: CAPTCHA/login detected", flush=True)
            return False, chat_id, 2
        if any(k in low for k in ("rate limit", "reached your limit", "usage limit", "quota")):
            print(f"[{label}] STOP: rate limit detected", flush=True)
            return False, chat_id, 3

        new_chat = extract_chat_id(blob)
        if r.returncode == 0 and r.stdout.strip():
            try:
                data = json.loads(r.stdout)
                files = data.get("files") or []
                if data.get("ok") and files and Path(files[0]).exists():
                    save_webp(Path(files[0]), dest)
                    print(f"[{label}] OK -> {dest.name} (chat={new_chat or chat_id})", flush=True)
                    return True, new_chat or chat_id, 0
            except json.JSONDecodeError:
                pass

        if any(k in low for k in ("your image is ready", ": edit", "timed out waiting for download")):
            print(f"[{label}] Image reported ready in UI; rescuing via Gemini Library...", flush=True)
            time.sleep(3)
            rescued = rescue_from_library(prev)
            if rescued:
                save_webp(rescued, dest)
                print(f"[{label}] OK (rescued) -> {dest.name} (chat={new_chat or chat_id})", flush=True)
                return True, new_chat or chat_id, 0

        print(f"[{label}] WARN: attempt {attempt} failed: {blob.strip()[:220]}", flush=True)
        chat_id = None
        if attempt < retries:
            time.sleep(delay)

    return False, chat_id, 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", type=str, default="")
    ap.add_argument("--per-chat", type=int, default=3)
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--delay", type=float, default=3.0)
    ap.add_argument("--new-chat", action="store_true")
    args = ap.parse_args()

    manifest = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    IMAGES.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)

    wanted = {int(x) for x in args.ids.split(",") if x.strip()} if args.ids else None
    plates = [p for p in manifest["plates"] if wanted is None or p["id"] in wanted]

    chat_id: str | None = None
    in_chat = 0
    failed = []
    for p in plates:
        dest = IMAGES / f"{p['slug']}.webp"
        if dest.exists():
            continue
        if args.new_chat and in_chat == 0:
            chat_id = None
        elif in_chat >= args.per_chat:
            chat_id = None
            in_chat = 0

        prompt = f"Generate an image. {LOCK} {p['scene']} {STYLE}"
        ok, chat_id, code = generate_one(
            f"{p['id']:02d}/36 {p['slug']}",
            prompt,
            CLEAN_SHEET,
            dest,
            chat_id=chat_id,
            retries=args.retries,
            delay=args.delay,
        )
        if code in (2, 3):
            return code
        if not ok:
            failed.append(p["id"])
            chat_id = None
            in_chat = 0
        else:
            in_chat += 1
        time.sleep(args.delay)

    print("failed:", failed, flush=True)
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
