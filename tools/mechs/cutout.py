"""Separate a mech from the blueprint background of its model sheet.

The background is a light blue-grey with grid lines, the mechs have dark outlines.
Fill from the background, stop at the ink, then drop enclosed gaps of pure background colour.
"""
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent


def load(name):
    """RGB image and foreground mask (uint8, 0 or 255) of a sheet."""
    bgr = cv2.imread(str(HERE / "sheets" / f"{name}.jpg"))
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    return rgb, mask(rgb)


def mask(rgb):
    light = rgb.max(2).astype(int)
    r, b = rgb[..., 0].astype(int), rgb[..., 2].astype(int)
    paper = (light > 150) & (b - r > -4) & (b - r < 62)          # Paper and grid lines
    paper = cv2.morphologyEx(paper.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(paper, connectivity=4)
    outside = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    back = np.isin(labels, outside[outside > 0])
    for i in range(1, count):                                     # Gaps between limbs
        if i in outside or stats[i, cv2.CC_STAT_AREA] < 60:
            continue
        inside = labels == i
        tone = rgb[inside]
        if np.median(tone[:, 2]) >= 243 and np.median(tone[:, 0]) >= 234 and tone.std(0).max() < 13:
            back |= inside
    solid = (~back).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))   # Leftover grid lines
    return solid * 255
