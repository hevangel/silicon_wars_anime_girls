#!/usr/bin/env python3
"""Build the TSMC Motion Course data + clips from the motion study workspace.

Reads  $TSMC_MOTION_DIR/manifest.json    (one job per variant: id, module,
                                          lesson, group, label, mode, control,
                                          concept, note, spec, status, takes)
       $TSMC_MOTION_DIR/curriculum.json  (module titles, lesson/group order,
                                          each group's "fixed" invariants)
       $TSMC_MOTION_DIR/controls/m00..m09.webp  (approved control stills)
       produced clips, searched per job id in this order:
         $TSMC_MOTION_DIR/clips/<job-id>.{mp4,webm,mov}          (production)
         $TSMC_MOTION_DIR/pilots/encoded/<job-id>.{mp4,webm,mov} (Stage 2 pilots)
         $TSMC_MOTION_DIR/pilots/derived/<job-id>[-slug].{mp4,webm,mov}
Writes website/tutorial/tsmc-motion/motion.json,
       generation-manifest.json (canonical copy of the study manifest),
       clips/controls/m00..m09.webp and
       clips/l<NN>/<group-id>/<job-id>.<ext>  (verbatim copies — delivery
       encodes are made in the study workspace; clips are committed under
       Git LFS, so no re-encode happens here).

The study manifest still marks every job "pending" (acceptance bookkeeping
lives in takes/deviations there); a variant is published as "produced" when
a clip file for its job id is found in the study workspace, otherwise it is
published as a pending placeholder. The manifest's own status is preserved
per variant as "manifest_status".
"""
import glob
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.dirname(HERE)
SRC = os.environ.get("TSMC_MOTION_DIR",
                     os.path.expanduser("~/workspace/tsmc_motion_study"))

VIDEO_EXTS = (".mp4", ".webm", ".mov")
IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")

# Stage 2 pilot source clips: production inputs, not comparison variants, so
# they have no manifest job and are published as their group's "source" card
# instead of a variant. mf-l29-g01-v00 is the neutral face every Kuleshov
# variant cuts against; mf-l28-src-wide is the wide two-shot the continuity
# edits cut from (control-faithful for its first 4 s; the generated close
# angle failed, so the closer angle is derived by cropping this source).
GROUP_SOURCES = {
    "mf-l29-g01-v00": ("mf-l29-g01", "Neutral face — source",
                       "The neutral face all six Kuleshov variants cut against; one face, used for every variant for consistency."),
    "mf-l28-src-wide": ("mf-l28-g01", "Wide source — 0–4 s",
                        "The coherent wide two-shot the continuity edits cut from; control-faithful for its first four seconds."),
}

# Control titles from the study's CONTROLS.md (approved 2026-12-04).
CONTROLS = [
    ("M00", "TSMC sitting in the café holding her cup", "Camera and subtle motion"),
    ("M01", "TSMC standing in a neutral pose (studio)", "Body movement"),
    ("M02", "Close-up of TSMC's face", "Expression and acting"),
    ("M03", "TSMC walking along a corridor", "Locomotion and tracking"),
    ("M04", "TSMC and ASML at the café table", "Dialogue and blocking"),
    ("M05", "TSMC reaching for a cup on a table", "Object interaction and physics"),
    ("M06", "TSMC standing on a rooftop", "Environmental movement"),
    ("M07", "TSMC entering an unfamiliar room", "Suspense and revelation"),
    ("M08", "Empty café environment", "Camera movement and environmental effects"),
    ("M09", "Neutral geometric objects on a stage", "Abstract motion principles"),
]


def find_clip(job_id):
    """Locate the produced clip for a job in the study workspace, or None."""
    patterns = [
        os.path.join(SRC, "clips", job_id),
        os.path.join(SRC, "pilots", "encoded", job_id),
        os.path.join(SRC, "pilots", "derived", job_id),
        os.path.join(SRC, "pilots", "derived", job_id + "-*"),
    ]
    for base in patterns:
        for ext in VIDEO_EXTS:
            hits = sorted(glob.glob(base + ext))
            if hits:
                return hits[0]
    # still-mode jobs produce an image, not a clip
    for base in patterns:
        for ext in IMAGE_EXTS:
            hits = sorted(glob.glob(base + ext))
            if hits:
                return hits[0]
    return None


def probe(path):
    """(width, height, duration_seconds) via ffprobe; (None, None, None) if unavailable."""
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
    man = json.load(open(os.path.join(SRC, "manifest.json")))
    curr = json.load(open(os.path.join(SRC, "curriculum.json")))
    jobs = {j["id"]: j for j in man["jobs"]}
    errors = []

    # ---- controls ------------------------------------------------------
    controls = []
    for cid, title, use in CONTROLS:
        src_file = os.path.join(SRC, "controls", cid.lower() + ".webp")
        rel = f"clips/controls/{cid.lower()}.webp"
        if not os.path.exists(src_file):
            errors.append(f"missing control still: {src_file}")
            continue
        os.makedirs(os.path.dirname(os.path.join(PAGE, rel)), exist_ok=True)
        shutil.copy(src_file, os.path.join(PAGE, rel))
        controls.append({"id": cid, "title": title, "use": use, "src": rel})

    # ---- modules / lessons / groups -------------------------------------
    modules_out = []
    lessons_out = []
    seen_jobs = set()
    n_produced = n_pending = 0
    for mod in curr["modules"]:
        modules_out.append({"id": mod["id"], "title": mod["title"],
                            "lessons": [l["n"] for l in mod["lessons"]]})
        for lesson in mod["lessons"]:
            groups_out = []
            for g in lesson["groups"]:
                variants_out = []
                for v in g["variants"]:
                    jid = v["job"]
                    job = jobs.get(jid)
                    if job is None:
                        errors.append(f"curriculum variant {jid} has no manifest job")
                        continue
                    seen_jobs.add(jid)
                    entry = {
                        "job": jid, "label": job["label"], "note": job["note"],
                        "mode": job["mode"], "control": job["control"],
                        "concept": job["concept"], "takes": job["takes"],
                        "deviations": job["deviations"], "spec": job["spec"],
                        "manifest_status": job["status"],
                    }
                    clip_src = find_clip(jid)
                    if clip_src:
                        ext = os.path.splitext(clip_src)[1]
                        rel = f"clips/l{lesson['n']:02d}/{g['id']}/{jid}{ext}"
                        dst = os.path.join(PAGE, rel)
                        os.makedirs(os.path.dirname(dst), exist_ok=True)
                        shutil.copy(clip_src, dst)
                        w, h, dur = probe(dst)
                        entry.update({"status": "produced", "clip": rel,
                                      "kind": "still" if ext in IMAGE_EXTS else "video",
                                      "w": w, "h": h, "duration": dur,
                                      "source": os.path.relpath(clip_src, SRC)})
                        n_produced += 1
                    else:
                        entry.update({"status": "pending"})
                        n_pending += 1
                    variants_out.append(entry)
                g_out = {
                    "id": g["id"], "title": g["title"], "concept": g["concept"],
                    "control": g["control"], "fixed": g["fixed"],
                    "variants": variants_out}
                # group source clips (no manifest job): publish as the
                # group's "source" card, same clip layout as variants.
                for stem, (gid, label, note) in GROUP_SOURCES.items():
                    if gid != g["id"]:
                        continue
                    src = None
                    for ext in VIDEO_EXTS:
                        cand = os.path.join(SRC, "pilots", "encoded", stem + ext)
                        if os.path.exists(cand):
                            src = cand
                            break
                    if src is None:
                        errors.append(f"group source {stem} for {gid} not found")
                        continue
                    ext = os.path.splitext(src)[1]
                    rel = f"clips/l{lesson['n']:02d}/{g['id']}/{stem}{ext}"
                    dst = os.path.join(PAGE, rel)
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    shutil.copy(src, dst)
                    w, h, dur = probe(dst)
                    g_out["source"] = {"label": label, "note": note, "clip": rel,
                                       "w": w, "h": h, "duration": dur,
                                       "source": os.path.relpath(src, SRC)}
                groups_out.append(g_out)
            lessons_out.append({
                "n": lesson["n"], "module": mod["id"], "module_title": mod["title"],
                "title": lesson["title"], "groups": groups_out})
    for jid in jobs:
        if jid not in seen_jobs:
            errors.append(f"manifest job {jid} is not in the curriculum structure")

    data = {
        "title": "The TSMC Motion Course",
        "subtitle": "One character. Many motions.",
        "series": "TSMC Visual Literacy Series — Part IV: Temporal Vocabulary, Grammar and Semantics",
        "course": man["course"],
        "controls": controls,
        "modules": modules_out,
        "lessons": lessons_out,
        "coverage": {
            "modules": len(modules_out),
            "lessons": len(lessons_out),
            "groups": sum(len(l["groups"]) for l in lessons_out),
            "jobs": len(jobs),
            "produced": n_produced,
            "pending": n_pending,
            "controls": len(controls),
        },
    }
    with open(os.path.join(PAGE, "motion.json"), "w") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
    shutil.copy(os.path.join(SRC, "manifest.json"),
                os.path.join(PAGE, "generation-manifest.json"))
    print(f"coverage: {n_produced} produced, {n_pending} pending, "
          f"{data['coverage']['groups']} groups, {data['coverage']['lessons']} lessons, "
          f"{data['coverage']['modules']} modules")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" -", e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
