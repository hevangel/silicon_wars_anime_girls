#!/usr/bin/env python3
"""
measure_frame_jitter.py — End-to-end jitter metric on a RENDERED video.

Finds the first pair of consecutive timeline frames where a character's
cel changes only by mouth variant within the same pose (a pure lip-sync
swap: nothing in the scene should move except the mouth), extracts both
frames from the MP4 with ffmpeg, and counts pixels differing by >60 RGB.

Reference numbers from the manzai recast (1672x941 frame, first swap
found in that timeline, frames 13->14, S_polite2 m_half -> m_open):
  broken variants (full re-renders): 80,325 px changed (5.11% of frame)
  fixed variants (face-only edits):   1,727 px changed (0.11% of frame)

Usage:
  python measure_frame_jitter.py --xs apps/cell_editor/site/xs.json \
      --video out.mp4 [--video old.mp4]   # repeat --video to compare builds

Requires: ffmpeg on PATH, numpy, Pillow.
"""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image


def find_mouth_swap(frames):
    for i in range(len(frames) - 1):
        a, b = frames[i][1], frames[i + 1][1]
        for slot in range(len(a)):
            if a[slot] != b[slot] and a[slot].split('__')[0] == b[slot].split('__')[0] \
                    and all(a[s] == b[s] for s in range(len(a)) if s != slot):
                return i, i + 1, a[slot], b[slot]
    return None


def grab(mp4: str, idx: int, out: Path):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', mp4,
                    '-vf', f'select=eq(n\\,{idx})', '-vframes', '1', str(out)], check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--xs', required=True, help='xs.json whose frames define the timeline')
    ap.add_argument('--video', action='append', required=True, help='rendered MP4 (repeatable)')
    ap.add_argument('--threshold', type=int, default=60)
    args = ap.parse_args()

    xs = json.loads(Path(args.xs).read_text())
    pair = find_mouth_swap(xs['frames'])
    if not pair:
        raise SystemExit('no pure mouth-swap frame pair found in this timeline')
    i, j, ca, cb = pair
    print(f'mouth-swap pair: frames {i}->{j} ({ca} -> {cb})')
    for mp4 in args.video:
        fa, fb = Path(f'/tmp/_jitter_a.png'), Path(f'/tmp/_jitter_b.png')
        grab(mp4, i, fa)
        grab(mp4, j, fb)
        A = np.asarray(Image.open(fa).convert('RGB')).astype(int)
        B = np.asarray(Image.open(fb).convert('RGB')).astype(int)
        d = np.abs(A - B).sum(axis=2)
        n = int((d > args.threshold).sum())
        print(f'{mp4}: changed pixels(>{args.threshold}) = {n} ({100 * n / d.size:.3f}% of frame)')


if __name__ == '__main__':
    main()
