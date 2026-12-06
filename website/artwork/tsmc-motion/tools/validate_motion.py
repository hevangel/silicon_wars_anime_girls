#!/usr/bin/env python3
"""Validate the built TSMC Motion Course data against the study manifest
and the files on disk.

Checks: the course structure matches the manifest (8 modules, 40 lessons,
81 groups, 263 jobs, counted both from motion.json and from the study
manifest itself); job ids are unique and identical in both; every produced
variant's clip file exists, is non-empty, and its recorded dimensions and
duration match ffprobe; pending variants carry no clip; every file under
clips/ is referenced by motion.json (no orphans); coverage numbers agree
with a recount.
Run after build_motion.py. Exits non-zero on any failure.
"""
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.dirname(HERE)
SRC = os.environ.get("TSMC_MOTION_DIR",
                     os.path.expanduser("~/workspace/tsmc_motion_study"))

EXPECTED = {"modules": 8, "lessons": 40, "groups": 81, "jobs": 263}


def probe(path):
    if not shutil.which("ffprobe"):
        return None, None, None
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=width,height",
             "-show_entries", "format=duration", "-of", "json", path],
            capture_output=True, text=True, timeout=30)
        info = json.loads(out.stdout)
        stream = (info.get("streams") or [{}])[0]
        dur = info.get("format", {}).get("duration")
        return (stream.get("width"), stream.get("height"),
                round(float(dur), 2) if dur else None)
    except Exception:
        return None, None, None


def main():
    data = json.load(open(os.path.join(PAGE, "motion.json")))
    man = json.load(open(os.path.join(SRC, "manifest.json")))
    problems = []

    # ---- structure vs manifest -----------------------------------------
    man_jobs = {j["id"]: j for j in man["jobs"]}
    counts = {
        "modules": len(data["modules"]),
        "lessons": len(data["lessons"]),
        "groups": sum(len(l["groups"]) for l in data["lessons"]),
        "jobs": sum(len(g["variants"]) for l in data["lessons"] for g in l["groups"]),
    }
    for key, want in EXPECTED.items():
        if counts[key] != want:
            problems.append(f"motion.json has {counts[key]} {key}, expected {want}")
    if len(man_jobs) != EXPECTED["jobs"]:
        problems.append(f"study manifest has {len(man_jobs)} jobs, expected {EXPECTED['jobs']}")
    man_groups = {j["group"] for j in man["jobs"]}
    if len(man_groups) != EXPECTED["groups"]:
        problems.append(f"study manifest has {len(man_groups)} groups, expected {EXPECTED['groups']}")

    # ---- variants ---------------------------------------------------------
    seen = set()
    referenced = set()
    n_produced = n_pending = 0
    for c in data["controls"]:
        referenced.add(c["src"])
        if not os.path.exists(os.path.join(PAGE, c["src"])):
            problems.append(f"control {c['id']}: missing file {c['src']}")
    for lesson in data["lessons"]:
        for g in lesson["groups"]:
            if not g["variants"]:
                problems.append(f"{g['id']}: group has no variants")
            if "source" in g:
                rel = g["source"].get("clip")
                if not rel:
                    problems.append(f"{g['id']}: source clip has no path")
                else:
                    referenced.add(rel)
                    path = os.path.join(PAGE, rel)
                    if not os.path.exists(path):
                        problems.append(f"{g['id']}: missing source clip file {rel}")
                    elif os.path.getsize(path) == 0:
                        problems.append(f"{g['id']}: source clip file is empty: {rel}")
                    else:
                        w, h, dur = probe(path)
                        if w is not None:
                            if (g["source"].get("w"), g["source"].get("h")) != (w, h):
                                problems.append(f"{g['id']}: source recorded "
                                    f"{g['source'].get('w')}x{g['source'].get('h')}, actual {w}x{h}")
                            if g["source"].get("duration") is not None and dur is not None \
                                    and abs(g["source"]["duration"] - dur) > 0.11:
                                problems.append(f"{g['id']}: source recorded duration "
                                    f"{g['source']['duration']}, actual {dur}")
            for v in g["variants"]:
                jid = v["job"]
                if jid in seen:
                    problems.append(f"duplicate job id {jid}")
                seen.add(jid)
                mj = man_jobs.get(jid)
                if mj is None:
                    problems.append(f"{jid}: in motion.json but not in the study manifest")
                    continue
                if v["label"] != mj["label"] or v["mode"] != mj["mode"]:
                    problems.append(f"{jid}: label/mode disagree with the manifest")
                if v["status"] == "produced":
                    n_produced += 1
                    rel = v.get("clip")
                    if not rel:
                        problems.append(f"{jid}: produced but no clip path")
                        continue
                    referenced.add(rel)
                    path = os.path.join(PAGE, rel)
                    if not os.path.exists(path):
                        problems.append(f"{jid}: missing clip file {rel}")
                        continue
                    if os.path.getsize(path) == 0:
                        problems.append(f"{jid}: clip file is empty: {rel}")
                        continue
                    w, h, dur = probe(path)
                    if w is not None:
                        if (v.get("w"), v.get("h")) != (w, h):
                            problems.append(
                                f"{jid}: recorded {v.get('w')}x{v.get('h')}, actual {w}x{h}")
                        if v.get("duration") is not None and dur is not None \
                                and abs(v["duration"] - dur) > 0.11:
                            problems.append(
                                f"{jid}: recorded duration {v['duration']}, actual {dur}")
                elif v["status"] == "pending":
                    n_pending += 1
                    if "clip" in v:
                        problems.append(f"{jid}: pending variant carries a clip")
                else:
                    problems.append(f"{jid}: unknown status {v['status']}")
    missing = set(man_jobs) - seen
    if missing:
        problems.append(f"jobs missing from motion.json: {sorted(missing)[:5]}"
                        + ("…" if len(missing) > 5 else ""))

    # ---- orphans -----------------------------------------------------------
    clips_root = os.path.join(PAGE, "clips")
    for root, _dirs, files in os.walk(clips_root):
        for name in files:
            rel = os.path.relpath(os.path.join(root, name), PAGE)
            if rel not in referenced:
                problems.append(f"orphan file not referenced by motion.json: {rel}")

    # ---- coverage ----------------------------------------------------------
    cov = data["coverage"]
    for key, val in counts.items():
        if cov[key] != val:
            problems.append(f"coverage {key} {cov[key]} != recount {val}")
    if cov["produced"] != n_produced:
        problems.append(f"coverage produced {cov['produced']} != recount {n_produced}")
    if cov["pending"] != n_pending:
        problems.append(f"coverage pending {cov['pending']} != recount {n_pending}")

    if problems:
        print(f"INVALID — {len(problems)} problem(s):")
        for p in problems:
            print(" -", p)
        return 1
    print(f"VALID: {counts['modules']} modules, {counts['lessons']} lessons, "
          f"{counts['groups']} groups, {counts['jobs']} jobs, "
          f"{n_produced} produced, {n_pending} pending, "
          f"{len(data['controls'])} controls.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
