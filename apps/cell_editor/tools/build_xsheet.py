#!/usr/bin/env python3
"""
build_xsheet.py — Generate 24fps 2-frame-hold (2コマ打ち) xs.json, sheet.json,
and project.json from per-character audio tracks + a declarative script spec.

Usage:
  python apps/cell_editor/tools/build_xsheet.py --script sample_script.json --offsets projects/my_ep/offsets.json --output projects/my_ep/
"""

from __future__ import annotations

import argparse
import json
import math
import struct
import subprocess
from pathlib import Path


def extract_rms_envelope(audio_path: Path, fps: int, num_frames: int, sr: int = 16000) -> list[float]:
    """Decode any audio file via ffmpeg to mono s16le PCM and compute per-frame normalized RMS."""
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(audio_path),
        "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"
    ]
    raw = subprocess.check_output(cmd)
    n_samples = len(raw) // 2
    samples = struct.unpack(f"<{n_samples}h", raw)

    spf = sr / fps
    rms_vals: list[float] = []
    for f in range(num_frames):
        s0 = int(f * spf)
        s1 = min(n_samples, int((f + 1) * spf))
        if s1 <= s0:
            rms_vals.append(0.0)
            continue
        acc = 0.0
        for i in range(s0, s1):
            v = samples[i] / 32768.0
            acc += v * v
        rms_vals.append(math.sqrt(acc / (s1 - s0)))

    peak = max(rms_vals) if rms_vals else 0.0
    if peak < 1e-6:
        return [0.0] * num_frames
    return [round(min(1.0, v / peak), 4) for v in rms_vals]


def synthesize_envelope_from_lines(
    lines: list[dict],
    char_id: str,
    fps: int,
    num_frames: int,
) -> list[float]:
    """Fallback synthetic speech envelope when no per-character audio file is provided yet."""
    env = [0.0] * num_frames
    for ln in lines:
        if ln.get("speaker") != char_id:
            continue
        t0 = float(ln["start"])
        t1 = float(ln["end"])
        f0 = max(0, int(t0 * fps))
        f1 = min(num_frames, int(t1 * fps))
        for f in range(f0, f1):
            # Syllable-like modulation (~5 Hz)
            phase = (f - f0) / fps
            amp = 0.45 + 0.45 * abs(math.sin(phase * math.pi * 4.7)) * (0.6 + 0.4 * math.sin(phase * 13.1))
            env[f] = round(max(0.0, min(1.0, amp)), 4)
    return env


def envelope_to_mouth(
    env: list[float],
    half_thresh: float = 0.06,
    open_thresh: float = 0.28,
    blink_every_frames: int = 96,
    blink_len_frames: int = 4,
    hold_twos: bool = True,
) -> str:
    """Convert normalized RMS envelope into 'c'/'h'/'o'/'b' mouth track on 2s (2コマ打ち)."""
    n = len(env)
    mouths = ["c"] * n
    step = 2 if hold_twos else 1

    for f in range(0, n, step):
        window = env[f : min(n, f + step)]
        peak = max(window) if window else 0.0
        if peak >= open_thresh:
            m = "o"
        elif peak >= half_thresh:
            m = "h"
        else:
            m = "c"
        for k in range(f, min(n, f + step)):
            mouths[k] = m

    # Insert blinks during quiet spans (>= blink_len + 4 closed frames)
    if blink_every_frames > 0:
        next_blink = blink_every_frames // 2
        f = 0
        while f < n:
            if f >= next_blink and mouths[f] == "c":
                end_b = min(n, f + blink_len_frames)
                if all(mouths[j] == "c" for j in range(max(0, f - 2), min(n, end_b + 2))):
                    bf = f - (f % 2) if hold_twos else f
                    for j in range(bf, min(n, bf + blink_len_frames)):
                        mouths[j] = "b"
                    next_blink = bf + blink_every_frames
                    f = bf + blink_len_frames
                    continue
            f += step
    return "".join(mouths)


def resolve_cel_name(
    pose: str,
    mouth: str,
    available_keys: set[str],
    cel_prefix: str = "c_",
    default_open_poses: set[str] | None = None,
) -> str:
    """Pick the best matching cel key for (pose, mouth) with graceful fallback."""
    default_open = default_open_poses or set()
    candidates: list[str] = []
    if mouth == "b":
        candidates = [f"{pose}__blink", pose]
    elif mouth == "o":
        candidates = [pose, f"{pose}__m_open", f"{pose}__m_half"] if pose in default_open else [f"{pose}__m_open", f"{pose}__m_half", pose]
    elif mouth == "h":
        candidates = [f"{pose}__m_half", f"{pose}__m_open", pose]
    else:  # 'c'
        candidates = [f"{pose}__m_closed", pose] if pose in default_open else [pose, f"{pose}__m_closed"]

    for cand in candidates:
        if (cel_prefix + cand) in available_keys:
            return cand
    return pose


def mix_audio_tracks(audio_files: list[Path], out_mp3: Path, dur: float) -> None:
    """Mix one or more per-character audio files into a single voice.mp3."""
    if not audio_files:
        return
    if len(audio_files) == 1:
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(audio_files[0]), "-t", str(dur), "-c:a", "libmp3lame", "-b:a", "160k", str(out_mp3)]
    else:
        cmd = ["ffmpeg", "-y", "-v", "error"]
        for p in audio_files:
            cmd.extend(["-i", str(p)])
        cmd.extend([
            "-filter_complex", f"amix=inputs={len(audio_files)}:duration=longest:normalize=0",
            "-t", str(dur), "-c:a", "libmp3lame", "-b:a", "160k", str(out_mp3)
        ])
    subprocess.check_call(cmd)


def build_xsheet(script_path: Path, offsets_path: Path, output_dir: Path) -> None:
    spec = json.loads(script_path.read_text(encoding="utf-8"))
    offsets: dict[str, list[int]] = json.loads(offsets_path.read_text(encoding="utf-8"))
    available_keys = set(offsets.keys())
    output_dir.mkdir(parents=True, exist_ok=True)

    fps = int(spec.get("fps", 24))
    dur = float(spec.get("dur", 10.0))
    num_frames = int(round(dur * fps))
    hold_twos = bool(spec.get("holdTwos", True))
    lines_spec = spec.get("lines", [])

    # Screen timeline
    screen_cues = sorted(spec.get("screenCues", []), key=lambda c: float(c["t"]))
    default_screen = spec.get("defaultScreen", "")
    screens = [default_screen] * num_frames
    for cue in screen_cues:
        f0 = max(0, int(round(float(cue["t"]) * fps)))
        for f in range(f0, num_frames):
            screens[f] = cue["key"]

    sheet: dict[str, object] = {}
    char_tracks: list[list[str]] = []
    audio_inputs: list[Path] = []
    base_dir = script_path.parent

    for ch in spec["characters"]:
        cid = ch["id"]
        cel_prefix = ch.get("celPrefix", "c_")
        default_open = set(ch.get("defaultOpenPoses", []))
        audio_rel = ch.get("audio")

        if audio_rel:
            apath = (base_dir / audio_rel).resolve()
            if apath.exists():
                env = extract_rms_envelope(apath, fps, num_frames)
                audio_inputs.append(apath)
            else:
                print(f"[warn] Audio file not found for {cid}: {apath} — synthesizing envelope from lines")
                env = synthesize_envelope_from_lines(lines_spec, cid, fps, num_frames)
        else:
            env = synthesize_envelope_from_lines(lines_spec, cid, fps, num_frames)

        mouth_str = envelope_to_mouth(
            env,
            half_thresh=float(ch.get("halfThreshold", 0.06)),
            open_thresh=float(ch.get("openThreshold", 0.28)),
            blink_every_frames=int(ch.get("blinkEveryFrames", 96)),
            blink_len_frames=int(ch.get("blinkLenFrames", 4)),
            hold_twos=hold_twos,
        )

        # Build pose + in-between track on even frame boundaries
        cues = sorted(ch.get("poseCues", []), key=lambda c: float(c["t"]))
        base_pose = ch["defaultPose"]
        pose_at = [base_pose] * num_frames
        is_ib = ["k"] * num_frames
        ib_override: dict[int, str] = {}

        for cue in cues:
            f0 = int(round(float(cue["t"]) * fps))
            if hold_twos:
                f0 -= f0 % 2
            ibs = cue.get("inbetweens", [])
            ib_frames = int(cue.get("inbetweenHold", 2))
            cur_f = max(0, f0)
            for ib_cel in ibs:
                for k in range(cur_f, min(num_frames, cur_f + ib_frames)):
                    ib_override[k] = ib_cel
                    is_ib[k] = "i"
                cur_f += ib_frames
            for f in range(cur_f, num_frames):
                pose_at[f] = cue["pose"]

        track: list[str] = []
        for f in range(num_frames):
            if f in ib_override:
                track.append(ib_override[f])
            else:
                track.append(resolve_cel_name(pose_at[f], mouth_str[f], available_keys, cel_prefix, default_open))

        char_tracks.append(track)
        sheet[ch.get("sheetEnv", f"env_{cid}")] = env
        sheet[ch.get("sheetMouth", f"m_{cid}")] = mouth_str
        sheet[ch.get("sheetPose", f"p_{cid}")] = "".join(is_ib)

    frames = [[screens[f], [tr[f] for tr in char_tracks]] for f in range(num_frames)]
    xs = {"fps": fps, "dur": dur, "img": offsets, "frames": frames}

    (output_dir / "xs.json").write_text(json.dumps(xs, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    (output_dir / "sheet.json").write_text(json.dumps(sheet, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")

    audio_url = None
    if audio_inputs:
        out_mp3 = output_dir / "voice.mp3"
        mix_audio_tracks(audio_inputs, out_mp3, dur)
        audio_url = "voice.mp3"
        print(f"Mixed {len(audio_inputs)} audio tracks -> {out_mp3}")

    # Emit ready-to-load project.json for apps/cell_editor/app/
    project = {
        "id": spec.get("id", output_dir.name),
        "title": spec.get("title", output_dir.name),
        "subtitle": spec.get("subtitle", ""),
        "assetBase": "a/",
        "xsheetUrl": "xs.json",
        "sheetUrl": "sheet.json",
        "audioUrl": audio_url,
        "canvas": spec.get("canvas", {"width": 1672, "height": 941, "viewportWidth": 1340, "viewportHeight": 754}),
        "plates": spec.get("plates", []),
        "screen": spec.get("screen", {"enabled": bool(default_screen or screen_cues), "label": "Screen", "alpha": 0.9}),
        "characters": [
            {
                "id": ch["id"],
                "slot": idx,
                "label": ch.get("label", ch["id"]),
                "sublabel": ch.get("sublabel", ""),
                "sheetEnv": ch.get("sheetEnv", f"env_{ch['id']}"),
                "sheetMouth": ch.get("sheetMouth", f"m_{ch['id']}"),
                "sheetPose": ch.get("sheetPose", f"p_{ch['id']}"),
                "waveColor": ch.get("waveColor", "#8fb7d6" if idx == 0 else "#e0a35b"),
                "celPrefix": ch.get("celPrefix", "c_"),
                "hueMaskPrefix": ch.get("hueMaskPrefix"),
                "hueLabel": ch.get("hueLabel", "Garment Hue"),
                "anchor": ch.get("anchor", [836, 900]),
                "behindProps": ch.get("behindProps", []),
                "attachedProps": ch.get("attachedProps", []),
                "poses": ch.get("poses", {}),
                "defaultOpenPoses": ch.get("defaultOpenPoses", []),
            }
            for idx, ch in enumerate(spec["characters"])
        ],
        "stamps": spec.get("stamps", []),
        "photography": spec.get("photography", {
            "bloom": {"enabled": True, "blurPx": 5, "brightness": 0.85, "contrast": 1.9, "alpha": 0.2},
            "vignette": {"enabled": True, "innerRatio": 0.45, "outerRatio": 0.95, "color": "rgba(20,8,0,0.3)"},
        }),
        "lines": [[float(ln["start"]), ln["text"]] for ln in lines_spec],
        "lineEnd": max((float(ln["end"]) for ln in lines_spec), default=dur),
        "credits": spec.get("credits", f"Generated with cell_editor pipeline · {fps}fps ({'2s / 2コマ打ち' if hold_twos else '1s'})"),
    }
    (output_dir / "project.json").write_text(json.dumps(project, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote xs.json ({num_frames} frames), sheet.json, and project.json -> {output_dir}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Build xs.json, sheet.json, and project.json from audio + script spec")
    ap.add_argument("--script", "-s", required=True, type=Path, help="Path to script JSON spec")
    ap.add_argument("--offsets", required=True, type=Path, help="Path to offsets.json from pack_cels.py")
    ap.add_argument("--output", "-o", required=True, type=Path, help="Output project directory")
    args = ap.parse_args()
    build_xsheet(args.script, args.offsets, args.output)


if __name__ == "__main__":
    main()
