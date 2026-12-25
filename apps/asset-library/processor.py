"""Non-destructive image processing workers for Silicon Wars Asset Library.

1. Batch background removal (cutout):
   - Uses `rembg` (ONNX) automatically if installed.
   - Otherwise uses a fast clean-room NumPy/PIL border-connected flood-fill
     background remover (effective for solid/white/green-screen character art).
   - Tracks progress, ETA, pause/resume, and skip-existing inside SQLite.

2. B&W manga blotch / haze cleanup (bw_clean):
   - Pure deterministic NumPy/PIL math (no AI model download, max 12 MP).
   - Evens out hazy near-blacks and smooths noisy flat-gray regions while
     preserving ink linework, lettering, and smooth gradients.
"""
from __future__ import annotations

import collections
import importlib.util
import shutil
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

from indexer import DATA_DIR, get_conn

CUTOUT_DIR = DATA_DIR / "outputs" / "cutouts"
BW_CLEAN_DIR = DATA_DIR / "outputs" / "bw_clean"
MAX_BW_PIXELS = 12_000_000

_HAS_REMBG = importlib.util.find_spec("rembg") is not None


def cutout_output_path(asset_id: int, stem: str) -> Path:
    CUTOUT_DIR.mkdir(parents=True, exist_ok=True)
    safe = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in stem)[:48]
    return CUTOUT_DIR / f"{asset_id}_{safe}.png"


def bw_clean_output_path(asset_id: int, stem: str) -> Path:
    BW_CLEAN_DIR.mkdir(parents=True, exist_ok=True)
    safe = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in stem)[:48]
    return BW_CLEAN_DIR / f"{asset_id}_{safe}_bwclean.png"


def remove_bg_border_flood(im: Image.Image, tol: float = 34.0) -> Image.Image:
    """Fast border-connected background cutout using NumPy + BFS."""
    rgba = im.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.float32)

    # Sample border colors and take median as primary background color
    border = np.concatenate([rgb[0, :], rgb[-1, :], rgb[:, 0], rgb[:, -1]], axis=0)
    bg_color = np.median(border, axis=0)

    dist = np.linalg.norm(rgb - bg_color[None, None, :], axis=2)
    candidate = dist <= tol

    # Flood fill only pixels connected to the image edges
    mask = np.zeros((h, w), dtype=bool)
    q: collections.deque[Tuple[int, int]] = collections.deque()

    for x in range(w):
        if candidate[0, x] and not mask[0, x]:
            mask[0, x] = True
            q.append((0, x))
        if candidate[h - 1, x] and not mask[h - 1, x]:
            mask[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if candidate[y, 0] and not mask[y, 0]:
            mask[y, 0] = True
            q.append((y, 0))
        if candidate[y, w - 1] and not mask[y, w - 1]:
            mask[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and candidate[ny, nx]:
                mask[ny, nx] = True
                q.append((ny, nx))

    out = arr.copy()
    # Soft feather on the immediate transition band to avoid harsh jagged edges
    soft = (dist > tol) & (dist <= tol + 16.0)
    out[:, :, 3] = np.where(mask, 0, out[:, :, 3])
    # Slight alpha attenuation only on neighbors adjacent to removed bg
    bg_pad = np.pad(mask, 1, mode="constant", constant_values=False)
    adj_bg = (
        bg_pad[:-2, 1:-1]
        | bg_pad[2:, 1:-1]
        | bg_pad[1:-1, :-2]
        | bg_pad[1:-1, 2:]
    )
    edge_soft = soft & adj_bg
    if np.any(edge_soft):
        factor = np.clip((dist[edge_soft] - tol) / 16.0, 0.0, 1.0)
        out[edge_soft, 3] = (out[edge_soft, 3].astype(np.float32) * factor).astype(np.uint8)

    return Image.fromarray(out, mode="RGBA")


def run_cutout(src_path: Path, dst_path: Path) -> str:
    """Run background removal. Uses rembg if installed, else border-flood fallback."""
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    if _HAS_REMBG:
        from rembg import remove  # type: ignore

        raw = src_path.read_bytes()
        result = remove(raw)
        dst_path.write_bytes(result)
        return "rembg"

    with Image.open(src_path) as im:
        out = remove_bg_border_flood(im)
        out.save(dst_path, format="PNG")
    return "border-flood"


def run_bw_manga_clean(src_path: Path, dst_path: Path) -> Dict[str, Any]:
    """Non-AI B&W manga blotch / haze removal preserving ink lines and text."""
    with Image.open(src_path) as im:
        w, h = im.size
        if w * h > MAX_BW_PIXELS:
            raise ValueError(f"Image exceeds 12 MP limit ({w}x{h} = {w * h:,} px)")
        gray = im.convert("L")
        arr = np.array(gray, dtype=np.float32)

    # Local mean & variance via 5x5 box filter using integral-free sliding sum
    pad = np.pad(arr, 2, mode="edge")
    mean = np.zeros_like(arr)
    sq_mean = np.zeros_like(arr)
    for dy in range(5):
        for dx in range(5):
            win = pad[dy : dy + h, dx : dx + w]
            mean += win
            sq_mean += win * win
    mean /= 25.0
    sq_mean /= 25.0
    var = np.maximum(0.0, sq_mean - mean * mean)
    std = np.sqrt(var)

    out = arr.copy()

    # 1. De-haze near-black flat fills (leaves ink edges/highlights alone)
    flat_dark = (mean < 42.0) & (std < 18.0) & (arr < 60.0)
    out = np.where(flat_dark, np.minimum(out, out * 0.25), out)

    # 2. Clean faint gray haze on white paper margins
    flat_white = (mean > 232.0) & (std < 14.0) & (arr > 210.0)
    out = np.where(flat_white, 255.0, out)

    # 3. Smooth fine scaly noise in flat mid-gray tone areas only
    flat_mid = (mean >= 42.0) & (mean <= 232.0) & (std < 12.0)
    out = np.where(flat_mid, 0.35 * arr + 0.65 * mean, out)

    cleaned = np.clip(np.round(out), 0, 255).astype(np.uint8)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(cleaned, mode="L").save(dst_path, format="PNG")
    return {
        "output_path": str(dst_path),
        "width": w,
        "height": h,
        "dark_pixels_cleaned": int(np.sum(flat_dark)),
        "white_pixels_cleaned": int(np.sum(flat_white)),
        "mid_pixels_smoothed": int(np.sum(flat_mid)),
    }


class BatchCutoutWorker:
    """Background worker for sequential, resumable batch cutout jobs."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._avg_sec = 0.8

    def is_running(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def enqueue(self, asset_ids: List[int]) -> Dict[str, Any]:
        conn = get_conn()
        now = time.time()
        queued = 0
        skipped = 0
        for aid in asset_ids:
            row = conn.execute("SELECT id, filename, media_type FROM assets WHERE id=?", (aid,)).fetchone()
            if not row or row["media_type"] != "image":
                continue
            out_p = cutout_output_path(row["id"], Path(row["filename"]).stem)
            if out_p.exists():
                conn.execute(
                    "INSERT INTO jobs(kind, asset_id, status, engine, output_path, created_at, updated_at) VALUES('cutout', ?, 'skipped', 'cached', ?, ?, ?)",
                    (aid, str(out_p), now, now),
                )
                skipped += 1
            else:
                # Reuse existing pending/paused row instead of duplicating
                existing = conn.execute(
                    "SELECT id FROM jobs WHERE kind='cutout' AND asset_id=? AND status IN ('pending','paused','running')",
                    (aid,),
                ).fetchone()
                if not existing:
                    conn.execute(
                        "INSERT INTO jobs(kind, asset_id, status, created_at, updated_at) VALUES('cutout', ?, 'pending', ?, ?)",
                        (aid, now, now),
                    )
                    queued += 1
        conn.commit()
        conn.close()
        self.start()
        return {"queued": queued, "skipped": skipped, "engine": "rembg" if _HAS_REMBG else "border-flood"}

    def start(self) -> None:
        with self._lock:
            if self.is_running():
                return
            self._stop_event.clear()
            # Resume any previously paused/running rows
            conn = get_conn()
            conn.execute("UPDATE jobs SET status='pending' WHERE kind='cutout' AND status IN ('paused','running')")
            conn.commit()
            conn.close()
            self._thread = threading.Thread(target=self._run_loop, daemon=True)
            self._thread.start()

    def pause(self) -> None:
        self._stop_event.set()
        conn = get_conn()
        conn.execute("UPDATE jobs SET status='paused', updated_at=? WHERE kind='cutout' AND status='pending'", (time.time(),))
        conn.commit()
        conn.close()

    def status(self) -> Dict[str, Any]:
        conn = get_conn()
        rows = conn.execute("SELECT status, COUNT(*) as c FROM jobs WHERE kind='cutout' GROUP BY status").fetchall()
        counts = {r["status"]: r["c"] for r in rows}
        pending = counts.get("pending", 0)
        running = counts.get("running", 0)
        paused = counts.get("paused", 0)
        done = counts.get("done", 0)
        skipped = counts.get("skipped", 0)
        error = counts.get("error", 0)
        eta = round((pending + running) * self._avg_sec, 1) if (pending + running) else 0.0
        conn.close()
        return {
            "running": self.is_running(),
            "engine": "rembg" if _HAS_REMBG else "border-flood",
            "pending": pending,
            "running_count": running,
            "paused": paused,
            "done": done,
            "skipped": skipped,
            "error": error,
            "eta_sec": eta,
        }

    def export_to_folder(self, dest_dir: str, asset_ids: Optional[List[int]] = None) -> Dict[str, Any]:
        target = Path(dest_dir).expanduser()
        target.mkdir(parents=True, exist_ok=True)
        conn = get_conn()
        if asset_ids:
            placeholders = ",".join("?" * len(asset_ids))
            rows = conn.execute(
                f"SELECT DISTINCT output_path FROM jobs WHERE kind='cutout' AND status IN ('done','skipped') AND output_path != '' AND asset_id IN ({placeholders})",
                asset_ids,
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT DISTINCT output_path FROM jobs WHERE kind='cutout' AND status IN ('done','skipped') AND output_path != ''"
            ).fetchall()
        conn.close()
        copied = 0
        for r in rows:
            src = Path(r["output_path"])
            if src.exists():
                shutil.copy2(src, target / src.name)
                copied += 1
        return {"copied": copied, "destination": str(target)}

    def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            conn = get_conn()
            job = conn.execute(
                """
                SELECT j.id, j.asset_id, a.abs_path, a.filename
                FROM jobs j
                JOIN assets a ON a.id = j.asset_id
                WHERE j.kind='cutout' AND j.status='pending'
                ORDER BY j.id ASC
                LIMIT 1
                """
            ).fetchone()
            if not job:
                conn.close()
                break

            now = time.time()
            conn.execute("UPDATE jobs SET status='running', updated_at=? WHERE id=?", (now, job["id"]))
            conn.commit()
            conn.close()

            src = Path(job["abs_path"])
            dst = cutout_output_path(job["asset_id"], Path(job["filename"]).stem)
            t0 = time.time()
            try:
                if dst.exists():
                    status, engine, err = "skipped", "cached", ""
                else:
                    engine = run_cutout(src, dst)
                    status, err = "done", ""
                    dt = time.time() - t0
                    self._avg_sec = 0.7 * self._avg_sec + 0.3 * dt
            except Exception as exc:
                status, engine, err = "error", "", str(exc)

            conn = get_conn()
            conn.execute(
                "UPDATE jobs SET status=?, engine=?, output_path=?, error=?, updated_at=? WHERE id=?",
                (status, engine, str(dst) if status in ("done", "skipped") else "", err, time.time(), job["id"]),
            )
            conn.commit()
            conn.close()
