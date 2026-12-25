"""Fast clean-room media indexer for Silicon Wars Asset Library.

Scans registered folders in place (never modifies or moves originals),
extracts PNG/JPEG/WebP metadata, OpenAI C2PA provenance signals, and
repo sidecar files (generation.json, generation.prompt.md), and stores
everything in SQLite with FTS5 full-text search.
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import struct
import time
import zlib
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from PIL import Image

APP_DIR = Path(__file__).resolve().parent
REPO_ROOT = APP_DIR.parent.parent
DATA_DIR = APP_DIR / "data"
DB_PATH = DATA_DIR / "library.db"
CONFIG_PATH = APP_DIR / "config.json"

LORA_RE = re.compile(r"<lora:([^:>]+)(?::[^>]+)?>", re.IGNORECASE)
TOKEN_SPLIT_RE = re.compile(r"[,\n;|/\\_\-\s()\[\]{}]+")

OPENAI_C2PA_MARKERS = (
    b"OpenAI",
    b"openai.com",
    b"ChatGPT",
    b"GPT-4o",
    b"gpt-image",
    b"c2pa",
    b"jumb",
    b"trainedAlgorithmicMedia",
)


def load_config() -> Dict[str, Any]:
    with CONFIG_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def get_conn(db_path: Path = DB_PATH) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=30, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS assets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            rel_path TEXT NOT NULL UNIQUE,
            abs_path TEXT NOT NULL,
            root_id TEXT NOT NULL,
            filename TEXT NOT NULL,
            ext TEXT NOT NULL,
            media_type TEXT NOT NULL,          -- 'image' | 'video'
            source TEXT NOT NULL,              -- 'gpt-image' | 'comfyui' | 'sd' | 'novelai' | 'pose-costume' | 'cel-editor' | 'video' | 'other'
            file_size INTEGER NOT NULL,
            mtime REAL NOT NULL,
            width INTEGER,
            height INTEGER,
            is_grayscale INTEGER DEFAULT 0,
            has_alpha INTEGER DEFAULT 0,
            has_c2pa INTEGER DEFAULT 0,
            character_id TEXT,
            prompt TEXT DEFAULT '',
            negative_prompt TEXT DEFAULT '',
            model TEXT DEFAULT '',
            loras TEXT DEFAULT '',
            seed TEXT DEFAULT '',
            tags TEXT DEFAULT '',
            sidecar_json TEXT DEFAULT '',
            archival INTEGER DEFAULT 0,
            indexed_at REAL NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_assets_root ON assets(root_id);
        CREATE INDEX IF NOT EXISTS idx_assets_source ON assets(source);
        CREATE INDEX IF NOT EXISTS idx_assets_media ON assets(media_type);
        CREATE INDEX IF NOT EXISTS idx_assets_char ON assets(character_id);
        CREATE INDEX IF NOT EXISTS idx_assets_mtime ON assets(mtime DESC);

        CREATE VIRTUAL TABLE IF NOT EXISTS assets_fts USING fts5(
            filename,
            rel_path,
            tags,
            character_id,
            prompt,
            negative_prompt,
            model,
            loras,
            source,
            content='assets',
            content_rowid='id',
            tokenize='unicode61'
        );

        CREATE TRIGGER IF NOT EXISTS assets_ai AFTER INSERT ON assets BEGIN
            INSERT INTO assets_fts(rowid, filename, rel_path, tags, character_id, prompt, negative_prompt, model, loras, source)
            VALUES (new.id, new.filename, new.rel_path, new.tags, new.character_id, new.prompt, new.negative_prompt, new.model, new.loras, new.source);
        END;

        CREATE TRIGGER IF NOT EXISTS assets_ad AFTER DELETE ON assets BEGIN
            INSERT INTO assets_fts(assets_fts, rowid, filename, rel_path, tags, character_id, prompt, negative_prompt, model, loras, source)
            VALUES ('delete', old.id, old.filename, old.rel_path, old.tags, old.character_id, old.prompt, old.negative_prompt, old.model, old.loras, old.source);
        END;

        CREATE TRIGGER IF NOT EXISTS assets_au AFTER UPDATE ON assets BEGIN
            INSERT INTO assets_fts(assets_fts, rowid, filename, rel_path, tags, character_id, prompt, negative_prompt, model, loras, source)
            VALUES ('delete', old.id, old.filename, old.rel_path, old.tags, old.character_id, old.prompt, old.negative_prompt, old.model, old.loras, old.source);
            INSERT INTO assets_fts(rowid, filename, rel_path, tags, character_id, prompt, negative_prompt, model, loras, source)
            VALUES (new.id, new.filename, new.rel_path, new.tags, new.character_id, new.prompt, new.negative_prompt, new.model, new.loras, new.source);
        END;

        CREATE TABLE IF NOT EXISTS recent_views (
            asset_id INTEGER PRIMARY KEY,
            viewed_at REAL NOT NULL,
            FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kind TEXT NOT NULL,                -- 'cutout' | 'bw_clean'
            asset_id INTEGER NOT NULL,
            status TEXT NOT NULL,              -- 'pending' | 'running' | 'done' | 'skipped' | 'error' | 'paused'
            engine TEXT DEFAULT '',
            output_path TEXT DEFAULT '',
            error TEXT DEFAULT '',
            created_at REAL NOT NULL,
            updated_at REAL NOT NULL,
            FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(kind, status);
        CREATE INDEX IF NOT EXISTS idx_jobs_asset ON jobs(kind, asset_id);

        CREATE TABLE IF NOT EXISTS meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        """
    )
    conn.commit()


def load_character_ids() -> List[str]:
    roster_path = REPO_ROOT / "characters" / "roster.json"
    if roster_path.exists():
        try:
            data = json.loads(roster_path.read_text(encoding="utf-8"))
            items = data if isinstance(data, list) else data.get("characters", [])
            ids = []
            for item in items:
                if isinstance(item, dict):
                    cid = item.get("id") or item.get("slug") or item.get("folder")
                    if cid:
                        ids.append(str(cid).lower())
            return sorted(set(ids), key=len, reverse=True)
        except Exception:
            pass
    chars_dir = REPO_ROOT / "characters"
    if chars_dir.exists():
        return sorted(
            [p.name.lower() for p in chars_dir.iterdir() if p.is_dir() and not p.name.startswith(".")],
            key=len,
            reverse=True,
        )
    return []


def infer_character_id(rel_path: str, char_ids: List[str]) -> str:
    low = rel_path.replace("\\", "/").lower()
    parts = low.split("/")
    if len(parts) >= 2 and parts[0] == "characters" and parts[1] in char_ids:
        return parts[1]
    for cid in char_ids:
        # Match whole token boundary
        if re.search(rf"(?<![a-z0-9]){re.escape(cid)}(?![a-z0-9])", low):
            return cid
    return ""


def read_png_text_chunks(path: Path) -> Dict[str, str]:
    """Read PNG tEXt / zTXt / iTXt metadata without decoding pixels."""
    out: Dict[str, str] = {}
    try:
        with path.open("rb") as fh:
            if fh.read(8) != b"\x89PNG\r\n\x1a\n":
                return out
            while True:
                hdr = fh.read(8)
                if len(hdr) < 8:
                    break
                length, ctype = struct.unpack(">I4s", hdr)
                if ctype in (b"IDAT", b"IEND"):
                    break
                if ctype in (b"tEXt", b"zTXt", b"iTXt") and length <= 4 * 1024 * 1024:
                    data = fh.read(length)
                    fh.read(4)  # CRC
                    nul = data.find(b"\x00")
                    if nul <= 0:
                        continue
                    key = data[:nul].decode("latin1", errors="ignore")
                    rest = data[nul + 1 :]
                    try:
                        if ctype == b"tEXt":
                            out[key] = rest.decode("utf-8", errors="replace")
                        elif ctype == b"zTXt" and len(rest) >= 2:
                            out[key] = zlib.decompress(rest[1:]).decode("utf-8", errors="replace")
                        elif ctype == b"iTXt" and len(rest) >= 2:
                            comp_flag = rest[0]
                            idx = rest.find(b"\x00", 2)  # end of language tag
                            if idx != -1:
                                idx2 = rest.find(b"\x00", idx + 1)  # end of translated keyword
                                if idx2 != -1:
                                    payload = rest[idx2 + 1 :]
                                    if comp_flag == 1:
                                        payload = zlib.decompress(payload)
                                    out[key] = payload.decode("utf-8", errors="replace")
                    except Exception:
                        continue
                else:
                    fh.seek(length + 4, os.SEEK_CUR)
    except Exception:
        pass
    return out


def detect_openai_c2pa(path: Path) -> bool:
    """Fast heuristic check for C2PA / OpenAI provenance signals in header+tail."""
    try:
        size = path.stat().st_size
        with path.open("rb") as fh:
            head = fh.read(min(size, 131072))
            tail = b""
            if size > 131072:
                fh.seek(max(0, size - 65536))
                tail = fh.read(65536)
        blob = head + tail
        has_jumb_or_c2pa = (b"c2pa" in blob) or (b"jumb" in blob)
        has_openai = (b"OpenAI" in blob) or (b"openai.com" in blob) or (b"ChatGPT" in blob) or (b"gpt-image" in blob)
        return bool(has_jumb_or_c2pa and has_openai)
    except Exception:
        return False


def parse_a1111_params(text: str) -> Tuple[str, str, str, str]:
    """Return (prompt, negative_prompt, model, seed)."""
    neg = ""
    model = ""
    seed = ""
    parts = text.split("\nNegative prompt:", 1)
    prompt = parts[0].strip()
    rest = parts[1] if len(parts) > 1 else ""
    if rest:
        neg_parts = rest.split("\nSteps:", 1)
        neg = neg_parts[0].strip()
        tail = "Steps:" + neg_parts[1] if len(neg_parts) > 1 else ""
    else:
        p2 = prompt.split("\nSteps:", 1)
        prompt = p2[0].strip()
        tail = "Steps:" + p2[1] if len(p2) > 1 else ""
    if tail:
        m = re.search(r"Model:\s*([^,\n]+)", tail)
        if m:
            model = m.group(1).strip()
        s = re.search(r"Seed:\s*(\d+)", tail)
        if s:
            seed = s.group(1).strip()
    return prompt, neg, model, seed


def read_sidecar_metadata(path: Path) -> Dict[str, Any]:
    """Read repo sidecars next to generated renders (e.g., pose-costume generation.json)."""
    info: Dict[str, Any] = {}
    parent = path.parent
    gen_json = parent / "generation.json"
    if gen_json.exists() and path.stem.lower() in ("output", "render", "final", path.parent.name.lower()):
        try:
            data = json.loads(gen_json.read_text(encoding="utf-8"))
            info["sidecar"] = data
            info["source"] = "pose-costume"
            if isinstance(data, dict):
                info["character_id"] = str(data.get("characterId") or data.get("character", "")).lower()
                parts = []
                for key in ("identity", "scene", "costume", "pose", "lettering", "prompt"):
                    val = data.get(key)
                    if isinstance(val, str) and val.strip():
                        parts.append(val.strip())
                    elif isinstance(val, dict):
                        parts.append(json.dumps(val, ensure_ascii=False))
                info["prompt"] = "\n".join(parts)
                info["model"] = str(data.get("model") or data.get("provider") or "codex-cli")
        except Exception:
            pass
    # Matching <stem>.json or <stem>.prompt.md
    for cand in (path.with_suffix(".json"), parent / "generation.prompt.md"):
        if cand.exists() and not info.get("prompt"):
            try:
                txt = cand.read_text(encoding="utf-8", errors="replace").strip()
                if cand.suffix == ".json":
                    data = json.loads(txt)
                    if isinstance(data, dict):
                        info.setdefault("sidecar", data)
                        info["prompt"] = str(data.get("prompt") or data.get("description") or "")
                        info["negative_prompt"] = str(data.get("negative_prompt") or "")
                        info["model"] = str(data.get("model") or "")
                        info["seed"] = str(data.get("seed") or "")
                else:
                    info["prompt"] = txt[:8000]
            except Exception:
                pass
    return info


def inspect_image_quick(path: Path) -> Tuple[Optional[int], Optional[int], int, int]:
    """Return (width, height, is_grayscale, has_alpha)."""
    try:
        with Image.open(path) as im:
            w, h = im.size
            mode = im.mode
            has_alpha = 1 if ("A" in mode or (mode == "P" and "transparency" in im.info)) else 0
            is_gray = 1 if mode in ("1", "L", "LA") else 0
            if not is_gray and mode in ("RGB", "RGBA"):
                # Cheap sample check on a tiny thumbnail
                small = im.convert("RGB").resize((48, 48))
                px = list(small.get_flattened_data()) if hasattr(small, "get_flattened_data") else list(small.getdata())
                max_diff = sum(abs(r - g) + abs(g - b) for r, g, b in px) / max(1, len(px))
                if max_diff < 6.0:
                    is_gray = 1
            return w, h, is_gray, has_alpha
    except Exception:
        return None, None, 0, 0


def build_tags(rel_path: str, root_id: str, character_id: str, source: str, ext: str, media_type: str) -> str:
    parts = [root_id, source, media_type, ext.lstrip(".")]
    if character_id:
        parts.append(character_id)
    for seg in Path(rel_path).parts[:-1]:
        if seg and seg not in parts:
            parts.append(seg)
    return " ".join(parts)


def extract_asset_record(
    abs_path: Path,
    rel_path: str,
    root_id: str,
    archival: bool,
    ext: str,
    media_type: str,
    char_ids: List[str],
) -> Dict[str, Any]:
    st = abs_path.stat()
    now = time.time()
    source = "video" if media_type == "video" else "other"
    width = height = None
    is_gray = 0
    has_alpha = 0
    has_c2pa = 0
    prompt = ""
    neg = ""
    model = ""
    loras = ""
    seed = ""
    sidecar_str = ""
    char_id = infer_character_id(rel_path, char_ids)

    if media_type == "image":
        width, height, is_gray, has_alpha = inspect_image_quick(abs_path)
        has_c2pa = 1 if detect_openai_c2pa(abs_path) else 0

        if ext == ".png":
            chunks = read_png_text_chunks(abs_path)
            if "parameters" in chunks:
                source = "sd"
                prompt, neg, model, seed = parse_a1111_params(chunks["parameters"])
            elif "prompt" in chunks or "workflow" in chunks:
                source = "comfyui"
                prompt = chunks.get("prompt", "")[:8000]
            elif chunks.get("Software", "").lower().startswith("novelai") or "Description" in chunks:
                if "novelai" in chunks.get("Software", "").lower() or "Comment" in chunks:
                    source = "novelai"
                    prompt = chunks.get("Description", "")
                    comment = chunks.get("Comment", "")
                    if comment.startswith("{"):
                        try:
                            cj = json.loads(comment)
                            prompt = prompt or str(cj.get("prompt", ""))
                            neg = str(cj.get("uc", ""))
                            seed = str(cj.get("seed", ""))
                        except Exception:
                            pass
            if not prompt and has_c2pa:
                source = "gpt-image"
        elif has_c2pa:
            source = "gpt-image"

        # Repo sidecars override source for pose-costume outputs
        sc = read_sidecar_metadata(abs_path)
        if sc:
            if sc.get("source"):
                source = sc["source"]
            if sc.get("character_id") and not char_id:
                char_id = sc["character_id"]
            if sc.get("prompt") and not prompt:
                prompt = sc["prompt"]
            if sc.get("negative_prompt") and not neg:
                neg = sc["negative_prompt"]
            if sc.get("model") and not model:
                model = sc["model"]
            if sc.get("seed") and not seed:
                seed = sc["seed"]
            if sc.get("sidecar"):
                sidecar_str = json.dumps(sc["sidecar"], ensure_ascii=False)[:16000]

        if root_id == "cell-editor" and source == "other":
            source = "cel-editor"

        found_loras = LORA_RE.findall(prompt)
        if found_loras:
            loras = " ".join(sorted(set(found_loras)))

    tags = build_tags(rel_path, root_id, char_id, source, ext, media_type)

    return {
        "rel_path": rel_path.replace("\\", "/"),
        "abs_path": str(abs_path),
        "root_id": root_id,
        "filename": abs_path.name,
        "ext": ext,
        "media_type": media_type,
        "source": source,
        "file_size": st.st_size,
        "mtime": st.st_mtime,
        "width": width,
        "height": height,
        "is_grayscale": is_gray,
        "has_alpha": has_alpha,
        "has_c2pa": has_c2pa,
        "character_id": char_id,
        "prompt": prompt,
        "negative_prompt": neg,
        "model": model,
        "loras": loras,
        "seed": seed,
        "tags": tags,
        "sidecar_json": sidecar_str,
        "archival": 1 if archival else 0,
        "indexed_at": now,
    }


def iter_files(config: Dict[str, Any]) -> Iterable[Tuple[Path, str, str, bool, str, str]]:
    img_ext = set(e.lower() for e in config.get("image_extensions", []))
    vid_ext = set(e.lower() for e in config.get("video_extensions", []))
    skip = set(config.get("skip_dirs", []))
    seen_rel: set[str] = set()

    for root in config.get("roots", []):
        root_path = (REPO_ROOT / root["path"]).resolve()
        if not root_path.exists():
            continue
        root_id = root["id"]
        archival = bool(root.get("archival", False))
        for dirpath, dirnames, filenames in os.walk(root_path):
            dirnames[:] = sorted(d for d in dirnames if d not in skip)
            for fname in sorted(filenames):
                ext = os.path.splitext(fname)[1].lower()
                if ext in img_ext:
                    media_type = "image"
                elif ext in vid_ext:
                    media_type = "video"
                else:
                    continue
                abs_p = Path(dirpath) / fname
                try:
                    rel_p = abs_p.relative_to(REPO_ROOT).as_posix()
                except ValueError:
                    rel_p = abs_p.as_posix()
                if rel_p in seen_rel:
                    continue
                seen_rel.add(rel_p)
                yield abs_p, rel_p, root_id, archival, ext, media_type


def check_new_files(conn: sqlite3.Connection, config: Optional[Dict[str, Any]] = None) -> Dict[str, int]:
    """Quickly count added/modified/removed files without rewriting DB."""
    cfg = config or load_config()
    existing = {
        row["rel_path"]: row["mtime"]
        for row in conn.execute("SELECT rel_path, mtime FROM assets")
    }
    disk_paths = set()
    added = 0
    modified = 0
    for abs_p, rel_p, *_ in iter_files(cfg):
        disk_paths.add(rel_p)
        if rel_p not in existing:
            added += 1
        else:
            try:
                if abs(abs_p.stat().st_mtime - existing[rel_p]) > 1.0:
                    modified += 1
            except OSError:
                pass
    removed = len(existing.keys() - disk_paths)
    return {"added": added, "modified": modified, "removed": removed, "total_pending": added + modified + removed}


def scan_library(conn: sqlite3.Connection, config: Optional[Dict[str, Any]] = None, force: bool = False) -> Dict[str, Any]:
    t0 = time.time()
    cfg = config or load_config()
    init_db(conn)
    char_ids = load_character_ids()

    existing = {
        row["rel_path"]: (row["id"], row["mtime"], row["file_size"])
        for row in conn.execute("SELECT id, rel_path, mtime, file_size FROM assets")
    }
    seen_rel = set()
    inserted = 0
    updated = 0
    skipped = 0

    insert_sql = """
        INSERT INTO assets (
            rel_path, abs_path, root_id, filename, ext, media_type, source,
            file_size, mtime, width, height, is_grayscale, has_alpha, has_c2pa,
            character_id, prompt, negative_prompt, model, loras, seed, tags,
            sidecar_json, archival, indexed_at
        ) VALUES (
            :rel_path, :abs_path, :root_id, :filename, :ext, :media_type, :source,
            :file_size, :mtime, :width, :height, :is_grayscale, :has_alpha, :has_c2pa,
            :character_id, :prompt, :negative_prompt, :model, :loras, :seed, :tags,
            :sidecar_json, :archival, :indexed_at
        )
    """
    update_sql = """
        UPDATE assets SET
            abs_path=:abs_path, root_id=:root_id, filename=:filename, ext=:ext,
            media_type=:media_type, source=:source, file_size=:file_size, mtime=:mtime,
            width=:width, height=:height, is_grayscale=:is_grayscale, has_alpha=:has_alpha,
            has_c2pa=:has_c2pa, character_id=:character_id, prompt=:prompt,
            negative_prompt=:negative_prompt, model=:model, loras=:loras, seed=:seed,
            tags=:tags, sidecar_json=:sidecar_json, archival=:archival, indexed_at=:indexed_at
        WHERE rel_path=:rel_path
    """

    batch_ins: List[Dict[str, Any]] = []
    batch_upd: List[Dict[str, Any]] = []

    for abs_p, rel_p, root_id, archival, ext, media_type in iter_files(cfg):
        seen_rel.add(rel_p)
        try:
            st = abs_p.stat()
        except OSError:
            continue
        prev = existing.get(rel_p)
        if prev and not force and abs(st.st_mtime - prev[1]) <= 1.0 and st.st_size == prev[2]:
            skipped += 1
            continue
        rec = extract_asset_record(abs_p, rel_p, root_id, archival, ext, media_type, char_ids)
        if prev:
            batch_upd.append(rec)
            updated += 1
        else:
            batch_ins.append(rec)
            inserted += 1

        if len(batch_ins) >= 200:
            conn.executemany(insert_sql, batch_ins)
            conn.commit()
            batch_ins.clear()
        if len(batch_upd) >= 200:
            conn.executemany(update_sql, batch_upd)
            conn.commit()
            batch_upd.clear()

    if batch_ins:
        conn.executemany(insert_sql, batch_ins)
    if batch_upd:
        conn.executemany(update_sql, batch_upd)

    removed_paths = set(existing.keys()) - seen_rel
    removed = len(removed_paths)
    if removed_paths:
        conn.executemany("DELETE FROM assets WHERE rel_path = ?", [(p,) for p in removed_paths])

    conn.execute(
        "INSERT OR REPLACE INTO meta(key, value) VALUES('last_scan', ?)",
        (str(time.time()),),
    )
    conn.commit()

    elapsed = round(time.time() - t0, 2)
    counts = dict(conn.execute("SELECT media_type, COUNT(*) FROM assets GROUP BY media_type").fetchall())
    return {
        "inserted": inserted,
        "updated": updated,
        "skipped": skipped,
        "removed": removed,
        "images": counts.get("image", 0),
        "videos": counts.get("video", 0),
        "total": sum(counts.values()),
        "elapsed_sec": elapsed,
    }


def make_fts_query(raw: str, partial: bool = True) -> str:
    tokens = [t.strip() for t in re.split(r"\s+", raw.strip()) if t.strip()]
    if not tokens:
        return ""
    cleaned = []
    for t in tokens:
        safe = re.sub(r'["*^:]', "", t)
        if not safe:
            continue
        if partial:
            cleaned.append(f'"{safe}"*')
        else:
            cleaned.append(f'"{safe}"')
    return " AND ".join(cleaned)


def suggest_alternatives(conn: sqlite3.Connection, raw: str, base_where: str, base_params: List[Any]) -> List[Dict[str, Any]]:
    tokens = [t.strip() for t in re.split(r"\s+", raw.strip()) if t.strip()]
    suggestions: List[Dict[str, Any]] = []
    if len(tokens) > 1:
        for i in range(len(tokens)):
            sub_tokens = tokens[:i] + tokens[i + 1 :]
            q = make_fts_query(" ".join(sub_tokens), partial=True)
            if not q:
                continue
            where = "assets_fts MATCH ?" + (f" AND {base_where}" if base_where else "")
            cnt = conn.execute(
                f"SELECT COUNT(*) FROM assets JOIN assets_fts ON assets_fts.rowid = assets.id WHERE {where}",
                [q, *base_params],
            ).fetchone()[0]
            if cnt > 0:
                suggestions.append({"query": " ".join(sub_tokens), "count": cnt, "label": f"Drop '{tokens[i]}'"})
    # Also try partial single tokens if none found
    if not suggestions and tokens:
        for t in tokens[:3]:
            q = make_fts_query(t, partial=True)
            if not q:
                continue
            where = "assets_fts MATCH ?" + (f" AND {base_where}" if base_where else "")
            cnt = conn.execute(
                f"SELECT COUNT(*) FROM assets JOIN assets_fts ON assets_fts.rowid = assets.id WHERE {where}",
                [q, *base_params],
            ).fetchone()[0]
            if cnt > 0:
                suggestions.append({"query": t, "count": cnt, "label": f"Only '{t}'"})
    return suggestions[:5]


if __name__ == "__main__":
    c = get_conn()
    res = scan_library(c, force=False)
    print(json.dumps(res, indent=2))
