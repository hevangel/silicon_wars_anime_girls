"""Local HTTP server for Silicon Wars Asset Library.

Binds strictly to 127.0.0.1. Serves the web UI, REST API, cached WebP
thumbnails (with ffmpeg video posters), and HTTP Range media streaming.
"""
from __future__ import annotations

import json
import mimetypes
import subprocess
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qs, urlparse

from PIL import Image, ImageOps

from indexer import (
    APP_DIR,
    DATA_DIR,
    check_new_files,
    get_conn,
    init_db,
    load_config,
    make_fts_query,
    scan_library,
    suggest_alternatives,
)
from processor import (
    BatchCutoutWorker,
    bw_clean_output_path,
    cutout_output_path,
    run_bw_manga_clean,
)

WEB_DIR = APP_DIR / "web"
THUMB_DIR = DATA_DIR / "thumbs"
CUTOUT_WORKER = BatchCutoutWorker()
_SCAN_LOCK = threading.Lock()


def ensure_thumbnail(asset_id: int, abs_path: Path, media_type: str, size: int = 360) -> Optional[Path]:
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    thumb = THUMB_DIR / f"{asset_id}.webp"
    if thumb.exists():
        return thumb
    if not abs_path.exists():
        return None
    try:
        if media_type == "image":
            with Image.open(abs_path) as im:
                im = ImageOps.exif_transpose(im)
                if im.mode not in ("RGB", "RGBA"):
                    im = im.convert("RGBA" if "A" in im.mode else "RGB")
                im.thumbnail((size, size), Image.Resampling.LANCZOS)
                im.save(thumb, format="WEBP", quality=82, method=4)
            return thumb
        # Video poster frame via ffmpeg
        tmp_jpg = THUMB_DIR / f"{asset_id}_frame.jpg"
        cmd = [
            "ffmpeg",
            "-y",
            "-ss",
            "0.5",
            "-i",
            str(abs_path),
            "-frames:v",
            "1",
            "-vf",
            f"scale={size}:-2",
            str(tmp_jpg),
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=12)
        if not tmp_jpg.exists():
            # Fallback to frame 0 for ultra-short clips
            cmd[3] = "0"
            subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=12)
        if tmp_jpg.exists():
            with Image.open(tmp_jpg) as im:
                im.save(thumb, format="WEBP", quality=80)
            tmp_jpg.unlink(missing_ok=True)
            return thumb
    except Exception:
        return None
    return None


class LibraryHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console quiet except errors
        pass

    def send_json(self, payload: Any, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def send_file_with_range(self, path: Path, content_type: Optional[str] = None, cache: bool = True) -> None:
        if not path.exists() or not path.is_file():
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        size = path.stat().st_size
        ctype = content_type or mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        range_hdr = self.headers.get("Range")
        if range_hdr and range_hdr.startswith("bytes="):
            try:
                spec = range_hdr.replace("bytes=", "", 1).split(",")[0].strip()
                s_str, e_str = spec.split("-", 1)
                start = int(s_str) if s_str else 0
                end = int(e_str) if e_str else size - 1
                end = min(end, size - 1)
                if start >= size or start > end:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                chunk_len = end - start + 1
                self.send_response(HTTPStatus.PARTIAL_CONTENT)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                self.send_header("Content-Length", str(chunk_len))
                if cache:
                    self.send_header("Cache-Control", "public, max-age=3600")
                self.end_headers()
                with path.open("rb") as fh:
                    fh.seek(start)
                    rem = chunk_len
                    while rem > 0:
                        data = fh.read(min(65536, rem))
                        if not data:
                            break
                        self.wfile.write(data)
                        rem -= len(data)
                return
            except Exception:
                pass
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(size))
        if cache:
            self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()
        with path.open("rb") as fh:
            while True:
                data = fh.read(65536)
                if not data:
                    break
                self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/" or path == "/index.html":
            return self.send_file_with_range(WEB_DIR / "index.html", "text/html; charset=utf-8", cache=False)
        if path in ("/style.css", "/app.js"):
            ctype = "text/css; charset=utf-8" if path.endswith(".css") else "application/javascript; charset=utf-8"
            return self.send_file_with_range(WEB_DIR / path.lstrip("/"), ctype, cache=False)

        if path == "/api/stats":
            return self._api_stats()
        if path == "/api/assets":
            return self._api_assets(qs)
        if path == "/api/recent":
            return self._api_recent()
        if path == "/api/scan/check":
            return self._api_scan_check()
        if path == "/api/cutout/status":
            return self.send_json(CUTOUT_WORKER.status())
        if path.startswith("/api/assets/"):
            parts = path.strip("/").split("/")
            if len(parts) == 3 and parts[2].isdigit():
                return self._api_asset_detail(int(parts[2]))
        if path.startswith("/thumb/"):
            aid_str = path.split("/", 2)[2]
            if aid_str.isdigit():
                return self._serve_thumb(int(aid_str))
        if path.startswith("/media/"):
            aid_str = path.split("/", 2)[2]
            if aid_str.isdigit():
                return self._serve_media(int(aid_str))
        if path.startswith("/output/"):
            parts = path.strip("/").split("/")
            if len(parts) == 3 and parts[2].isdigit():
                kind = parts[1]
                return self._serve_output(kind, int(parts[2]))

        self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        body = self.read_json_body()

        if path == "/api/scan":
            if not _SCAN_LOCK.acquire(blocking=False):
                return self.send_json({"error": "Scan already in progress"}, status=409)
            try:
                conn = get_conn()
                res = scan_library(conn, force=bool(body.get("force", False)))
                conn.close()
                return self.send_json(res)
            finally:
                _SCAN_LOCK.release()

        if path == "/api/recent":
            aid = int(body.get("asset_id", 0))
            if aid > 0:
                conn = get_conn()
                conn.execute(
                    "INSERT OR REPLACE INTO recent_views(asset_id, viewed_at) VALUES(?, ?)",
                    (aid, time.time()),
                )
                # Keep only latest 300 entries
                conn.execute(
                    "DELETE FROM recent_views WHERE asset_id NOT IN (SELECT asset_id FROM recent_views ORDER BY viewed_at DESC LIMIT 300)"
                )
                conn.commit()
                conn.close()
            return self.send_json({"ok": True})

        if path == "/api/cutout/enqueue":
            ids = [int(x) for x in body.get("asset_ids", []) if str(x).isdigit()]
            return self.send_json(CUTOUT_WORKER.enqueue(ids))
        if path == "/api/cutout/pause":
            CUTOUT_WORKER.pause()
            return self.send_json(CUTOUT_WORKER.status())
        if path == "/api/cutout/resume":
            CUTOUT_WORKER.start()
            return self.send_json(CUTOUT_WORKER.status())
        if path == "/api/cutout/export":
            dest = str(body.get("destination", "")).strip()
            if not dest:
                return self.send_json({"error": "destination path required"}, status=400)
            ids = [int(x) for x in body.get("asset_ids", []) if str(x).isdigit()] or None
            return self.send_json(CUTOUT_WORKER.export_to_folder(dest, ids))

        if path == "/api/bw-clean":
            aid = int(body.get("asset_id", 0))
            conn = get_conn()
            row = conn.execute("SELECT id, abs_path, filename, media_type FROM assets WHERE id=?", (aid,)).fetchone()
            if not row:
                conn.close()
                return self.send_json({"error": "Asset not found"}, status=404)
            if row["media_type"] != "image":
                conn.close()
                return self.send_json({"error": "Only images supported"}, status=400)
            dst = bw_clean_output_path(row["id"], Path(row["filename"]).stem)
            try:
                res = run_bw_manga_clean(Path(row["abs_path"]), dst)
                now = time.time()
                conn.execute(
                    "INSERT INTO jobs(kind, asset_id, status, engine, output_path, created_at, updated_at) VALUES('bw_clean', ?, 'done', 'deterministic', ?, ?, ?)",
                    (aid, str(dst), now, now),
                )
                conn.commit()
                conn.close()
                return self.send_json({"ok": True, "url": f"/output/bw_clean/{aid}", **res})
            except Exception as exc:
                conn.close()
                return self.send_json({"error": str(exc)}, status=400)

        self.send_error(HTTPStatus.NOT_FOUND)

    def _api_stats(self) -> None:
        conn = get_conn()
        total = conn.execute("SELECT COUNT(*) FROM assets").fetchone()[0]
        by_media = dict(conn.execute("SELECT media_type, COUNT(*) FROM assets GROUP BY media_type").fetchall())
        by_source = dict(conn.execute("SELECT source, COUNT(*) FROM assets GROUP BY source ORDER BY COUNT(*) DESC").fetchall())
        by_root = dict(conn.execute("SELECT root_id, COUNT(*) FROM assets GROUP BY root_id ORDER BY COUNT(*) DESC").fetchall())
        chars = [
            {"id": r["character_id"], "count": r["c"]}
            for r in conn.execute(
                "SELECT character_id, COUNT(*) as c FROM assets WHERE character_id != '' GROUP BY character_id ORDER BY c DESC LIMIT 40"
            ).fetchall()
        ]
        recent_count = conn.execute("SELECT COUNT(*) FROM recent_views").fetchone()[0]
        last_scan_row = conn.execute("SELECT value FROM meta WHERE key='last_scan'").fetchone()
        conn.close()
        cfg = load_config()
        self.send_json(
            {
                "title": cfg.get("title", "Silicon Wars Asset Library"),
                "total": total,
                "images": by_media.get("image", 0),
                "videos": by_media.get("video", 0),
                "by_source": by_source,
                "by_root": by_root,
                "characters": chars,
                "roots": cfg.get("roots", []),
                "recent_count": recent_count,
                "last_scan": float(last_scan_row["value"]) if last_scan_row else 0,
                "cutout": CUTOUT_WORKER.status(),
            }
        )

    def _api_scan_check(self) -> None:
        conn = get_conn()
        res = check_new_files(conn)
        conn.close()
        self.send_json(res)

    def _api_assets(self, qs: Dict[str, List[str]]) -> None:
        q = (qs.get("q", [""])[0] or "").strip()
        source = (qs.get("source", [""])[0] or "").strip()
        root_id = (qs.get("root", [""])[0] or "").strip()
        media = (qs.get("media", [""])[0] or "").strip()
        char_id = (qs.get("character", [""])[0] or "").strip()
        partial = qs.get("partial", ["1"])[0] != "0"
        sort = qs.get("sort", ["mtime_desc"])[0]
        limit = min(200, max(1, int(qs.get("limit", ["60"])[0] or "60")))
        offset = max(0, int(qs.get("offset", ["0"])[0] or "0"))

        order_map = {
            "mtime_desc": "a.mtime DESC",
            "mtime_asc": "a.mtime ASC",
            "name_asc": "a.filename COLLATE NOCASE ASC",
            "size_desc": "a.file_size DESC",
        }
        order_sql = order_map.get(sort, "a.mtime DESC")

        clauses: List[str] = []
        params: List[Any] = []
        if source and source != "all":
            clauses.append("a.source = ?")
            params.append(source)
        if root_id and root_id != "all":
            clauses.append("a.root_id = ?")
            params.append(root_id)
        if media and media != "all":
            clauses.append("a.media_type = ?")
            params.append(media)
        if char_id and char_id != "all":
            clauses.append("a.character_id = ?")
            params.append(char_id)

        base_where = " AND ".join(c.replace("a.", "") for c in clauses)
        conn = get_conn()
        fts_q = make_fts_query(q, partial=partial) if q else ""

        if fts_q:
            full_clauses = ["assets_fts MATCH ?"] + clauses
            where_sql = " WHERE " + " AND ".join(full_clauses)
            full_params = [fts_q, *params]
            total = conn.execute(
                f"SELECT COUNT(*) FROM assets a JOIN assets_fts ON assets_fts.rowid = a.id {where_sql}",
                full_params,
            ).fetchone()[0]
            rows = conn.execute(
                f"""
                SELECT a.id, a.rel_path, a.root_id, a.filename, a.ext, a.media_type, a.source,
                       a.file_size, a.mtime, a.width, a.height, a.is_grayscale, a.has_alpha,
                       a.has_c2pa, a.character_id, a.model, a.loras, a.tags, a.archival
                FROM assets a
                JOIN assets_fts ON assets_fts.rowid = a.id
                {where_sql}
                ORDER BY {order_sql}
                LIMIT ? OFFSET ?
                """,
                [*full_params, limit, offset],
            ).fetchall()
            suggestions = suggest_alternatives(conn, q, base_where, params) if total == 0 else []
        else:
            where_sql = (" WHERE " + " AND ".join(clauses)) if clauses else ""
            total = conn.execute(f"SELECT COUNT(*) FROM assets a {where_sql}", params).fetchone()[0]
            rows = conn.execute(
                f"""
                SELECT a.id, a.rel_path, a.root_id, a.filename, a.ext, a.media_type, a.source,
                       a.file_size, a.mtime, a.width, a.height, a.is_grayscale, a.has_alpha,
                       a.has_c2pa, a.character_id, a.model, a.loras, a.tags, a.archival
                FROM assets a
                {where_sql}
                ORDER BY {order_sql}
                LIMIT ? OFFSET ?
                """,
                [*params, limit, offset],
            ).fetchall()
            suggestions = []

        items = [dict(r) for r in rows]
        for it in items:
            cut_p = cutout_output_path(it["id"], Path(it["filename"]).stem)
            bw_p = bw_clean_output_path(it["id"], Path(it["filename"]).stem)
            it["has_cutout"] = cut_p.exists()
            it["has_bw_clean"] = bw_p.exists()
        conn.close()
        self.send_json({"total": total, "items": items, "offset": offset, "limit": limit, "suggestions": suggestions})

    def _api_recent(self) -> None:
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT a.id, a.rel_path, a.root_id, a.filename, a.ext, a.media_type, a.source,
                   a.file_size, a.mtime, a.width, a.height, a.is_grayscale, a.has_alpha,
                   a.has_c2pa, a.character_id, a.model, a.loras, a.tags, a.archival, r.viewed_at
            FROM recent_views r
            JOIN assets a ON a.id = r.asset_id
            ORDER BY r.viewed_at DESC
            LIMIT 300
            """
        ).fetchall()
        conn.close()
        self.send_json({"total": len(rows), "items": [dict(r) for r in rows]})

    def _api_asset_detail(self, aid: int) -> None:
        conn = get_conn()
        row = conn.execute("SELECT * FROM assets WHERE id=?", (aid,)).fetchone()
        conn.close()
        if not row:
            return self.send_json({"error": "Not found"}, status=404)
        d = dict(row)
        cut_p = cutout_output_path(d["id"], Path(d["filename"]).stem)
        bw_p = bw_clean_output_path(d["id"], Path(d["filename"]).stem)
        d["cutout_url"] = f"/output/cutouts/{aid}" if cut_p.exists() else ""
        d["bw_clean_url"] = f"/output/bw_clean/{aid}" if bw_p.exists() else ""
        self.send_json(d)

    def _serve_thumb(self, aid: int) -> None:
        conn = get_conn()
        row = conn.execute("SELECT abs_path, media_type FROM assets WHERE id=?", (aid,)).fetchone()
        conn.close()
        if not row:
            return self.send_error(HTTPStatus.NOT_FOUND)
        thumb = ensure_thumbnail(aid, Path(row["abs_path"]), row["media_type"])
        if thumb:
            return self.send_file_with_range(thumb, "image/webp", cache=True)
        # Fallback for images if WebP thumbnail generation fails
        if row["media_type"] == "image":
            return self.send_file_with_range(Path(row["abs_path"]))
        self.send_error(HTTPStatus.NOT_FOUND)

    def _serve_media(self, aid: int) -> None:
        conn = get_conn()
        row = conn.execute("SELECT abs_path FROM assets WHERE id=?", (aid,)).fetchone()
        conn.close()
        if not row:
            return self.send_error(HTTPStatus.NOT_FOUND)
        return self.send_file_with_range(Path(row["abs_path"]))

    def _serve_output(self, kind: str, aid: int) -> None:
        conn = get_conn()
        row = conn.execute("SELECT filename FROM assets WHERE id=?", (aid,)).fetchone()
        conn.close()
        if not row:
            return self.send_error(HTTPStatus.NOT_FOUND)
        stem = Path(row["filename"]).stem
        p = cutout_output_path(aid, stem) if kind == "cutouts" else bw_clean_output_path(aid, stem)
        return self.send_file_with_range(p, "image/png", cache=False)


def main() -> None:
    cfg = load_config()
    host = cfg.get("host", "127.0.0.1")
    port = int(cfg.get("port", 5210))
    conn = get_conn()
    init_db(conn)
    count = conn.execute("SELECT COUNT(*) FROM assets").fetchone()[0]
    conn.close()
    server = ThreadingHTTPServer((host, port), LibraryHandler)
    print(f"Silicon Wars Asset Library running at http://{host}:{port} ({count} assets indexed)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        CUTOUT_WORKER.pause()
        server.server_close()


if __name__ == "__main__":
    main()
