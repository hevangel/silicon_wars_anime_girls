"""Hard-surface modelling kit: builds a mech from separate solid parts, paints them and writes a rigged GLB.

Points are (u, v, w) in sheet pixels: u and v are read from the front drawing, w from the side
drawing. So every corner of every plate is measured on the model sheet. Only the mech's right
side (left on the page) is described, a name ending in `_` is mirrored to the other side.
Parts marked `local` are given in metres in the space of their joint, limbs hanging along -Y.

    hull    convex plate with chamfered edges, from its corner points
    plate   flat outline of any shape with a thickness
    loft    stack of cross-sections, optionally smooth or split into two half shells
    tube    turned part: joints, pistons, hoses, nozzles
    vent    frame, dark recess and slats

Each flat face gets its own piece of the texture sheet. Paint is drawn there from the palette,
with soft contact shadows, edge lines and decals. Decals are traced from the drawing by colour.
"""
import io
import json
import struct
from pathlib import Path

import cv2
import mapbox_earcut as earcut
import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
from PIL import Image
from scipy.spatial import ConvexHull

HERE = Path(__file__).resolve().parent
ATLAS = 4096
PAD = 10                     # Pixels painted around each face, chamfers sample them
ART = 4                     # Decal pixels per sheet pixel
FLIP = np.array([-1., 1, 1])


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def smoothstep(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(text):
    c = np.array([int(text[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    return c @ [.3, .59, .11] * .08 + c * .92                  # The final grade adds a little saturation


# -------------------------------------------------------------------- shapes, all in metres
class Shape:
    """Faces are (points, colour, host, creases). A face with a host is a chamfer painted from its neighbour."""

    def __init__(self):
        self.faces = []
        self.grids = []

    def face(self, points, colour, host=None, crease=None):
        self.faces.append(dict(points=np.asarray(points, float), colour=colour, host=host, crease=crease))
        return len(self.faces) - 1

    def grid(self, points, colours, normals):
        self.grids.append(dict(points=np.asarray(points, float), colours=colours, normals=np.asarray(normals, float)))

    def join(self, other):
        n = len(self.faces)
        self.faces += [dict(f, host=None if f["host"] is None else f["host"] + n) for f in other.faces]
        self.grids += other.grids
        return self

    def moved(self, turn, at):
        for f in self.faces:
            f["points"] = f["points"] @ turn + at
        for g in self.grids:
            g["points"], g["normals"] = g["points"] @ turn + at, g["normals"] @ turn
        return self

    def mirrored(self):
        out = Shape()
        out.faces = [dict(f, points=(f["points"] * FLIP)[::-1], crease=None if f["crease"] is None else list(np.roll(f["crease"][::-1], -1))) for f in self.faces]
        out.grids = [dict(g, points=(g["points"] * FLIP)[:, ::-1], normals=(g["normals"] * FLIP)[:, ::-1]) for g in self.grids]
        return out

    def centre(self):
        p = [f["points"] for f in self.faces if f["host"] is None] + [g["points"].reshape(-1, 3) for g in self.grids]
        p = np.concatenate(p)
        return (p.min(0) + p.max(0)) / 2


def facets(points, cos=.992, slack=.045, only=None):
    """Flat polygons of the convex hull, wound outward: [(normal, vertex ids)]. Corners may be `slack` metres off the plane."""
    h = ConvexHull(points)
    size = np.linalg.norm(np.cross(points[h.simplices[:, 1]] - points[h.simplices[:, 0]], points[h.simplices[:, 2]] - points[h.simplices[:, 0]]), axis=1)
    groups = []
    for k in np.argsort(-size):                               # The largest triangle of a face sets its plane
        simplex, eq = h.simplices[k], h.equations[k]
        if only and not only(simplex):
            continue
        for g in groups:
            if g[0] @ eq[:3] > cos and np.abs(points[simplex] @ g[0] + g[1]).max() < slack and len(g[2] & set(simplex)) > 1:
                g[2].update(simplex)
                break
        else:
            groups.append([eq[:3], eq[3], set(simplex)])
    out = []
    for n, _, ids in groups:
        ids = np.array(sorted(ids))
        p = points[ids]
        c = p.mean(0)
        a = unit(np.cross(n, [0, 1, 0]) if abs(n[1]) < .9 else np.cross(n, [1, 0, 0]))
        b = np.cross(n, a)
        out.append((n, ids[np.argsort(np.arctan2((p - c) @ b, (p - c) @ a))]))
    return out


def shrink(poly, n, amounts):
    """Move each edge of a convex polygon inward."""
    out = poly
    for i, d in enumerate(amounts):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        if d <= 0 or np.linalg.norm(b - a) < 1e-6:
            continue
        m = unit(np.cross(n, b - a))
        s = (out - a) @ m - d
        keep = []
        for j in range(len(out)):
            k = (j + 1) % len(out)
            if s[j] >= -1e-9:
                keep.append(out[j])
            if (s[j] > 1e-9 and s[k] < -1e-9) or (s[j] < -1e-9 and s[k] > 1e-9):
                keep.append(out[j] + (out[k] - out[j]) * s[j] / (s[j] - s[k]))
        if len(keep) < 3:
            return None
        out = np.array(keep)
    return out


def side_of(n):
    """Name of the direction a face looks in. `out` is away from the body on the right side."""
    i = int(np.abs(n).argmax())
    return (("out", "in"), ("bottom", "top"), ("back", "front"))[i][int(n[i] > 0)]


KEEP = 3                  # Pixels between the painted border of a face and the next one


def pick(colour, n):
    return colour if isinstance(colour, str) else colour.get(side_of(n), colour["all"])


def hull(points, colour, bevel=.07):
    points = np.unique(np.round(np.asarray(points, float), 5), axis=0)
    polys = facets(points)
    edges, width = {}, []
    for i, (n, ids) in enumerate(polys):
        p, reach = points[ids], []
        for j in range(len(ids)):
            a, b = p[j], p[(j + 1) % len(ids)]
            edges.setdefault(frozenset((ids[j], ids[(j + 1) % len(ids)])), []).append(i)
            if np.linalg.norm(b - a) > 1e-4:
                reach.append(((p - a) @ unit(np.cross(n, b - a))).max())
        width.append(min(reach))
    inner = []
    for i, (n, ids) in enumerate(polys):
        amounts = []
        for j in range(len(ids)):
            near = [k for k in edges[frozenset((ids[j], ids[(j + 1) % len(ids)]))] if k != i]
            sharp = near and n @ polys[near[0]][0] < .965
            amounts.append(min(bevel, .26 * min(width[i], width[near[0]])) if sharp else 0)
        p = points[ids]
        small = shrink(p, n, amounts) if bevel else p
        inner.append((n, p if small is None else small))
    shape = Shape()
    if not bevel:
        for n, p in inner:
            shape.face(p, pick(colour, n))
        return shape
    cloud, back = np.unique(np.round(np.concatenate([p for _, p in inner]), 5), axis=0, return_inverse=True)
    owner = np.concatenate([[i] * len(p) for i, (_, p) in enumerate(inner)])
    faces = [set() for _ in cloud]                            # Which plates each corner belongs to
    for i, k in zip(owner, back.reshape(-1)):
        faces[k].add(i)
    rest = [(n, cloud[ids]) for n, ids in facets(cloud, .9994, .012, lambda t: not set.intersection(*(faces[i] for i in t)))]
    index = []
    for n, p in inner:
        def turn(i):
            """Whether the plate really bends at this edge, so that a line belongs there."""
            q = np.array([p[i], p[(i + 1) % len(p)]])
            return max((m @ n for m, r in inner if m @ n < .9993 and np.abs((q - r[0]) @ m).max() < bevel * 2.2), default=0) < .90
        index.append((shape.face(p, pick(colour, n), crease=[turn(i) for i in range(len(p))]), n, p))
    for n, p in rest:
        best = max(index, key=lambda f: sum(np.linalg.norm(f[2][:, None] - p[None], axis=2).min(0) < 1e-4) * 10 + f[1] @ n)
        side = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1).max()
        broad = np.linalg.norm(sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(p) - 1))) / side > bevel * 2.1
        colour = shape.faces[best[0]]["colour"]
        if broad:                                             # Too wide for the border of its neighbour: a patch of its own
            shape.face(p, colour, crease=[False] * len(p))
        else:
            shape.face(p, colour, host=best[0])
    for p in gaps([f["points"] for f in shape.faces]):
        n = unit(np.cross(p[1] - p[0], p[2] - p[0]))
        best = max(index, key=lambda f: sum(np.linalg.norm(f[2][:, None] - p[None], axis=2).min(0) < 1e-4) * 10 + f[1] @ n)
        side = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1).max()
        broad = np.linalg.norm(sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(p) - 1))) / side > bevel * 2.1
        colour = shape.faces[best[0]]["colour"]
        if broad:                                             # Too wide for the border of its neighbour: a patch of its own
            shape.face(p, colour, crease=[False] * len(p))
        else:
            shape.face(p, colour, host=best[0])
    return shape


def gaps(polys):
    """Triangles that close the slits left where nearly flat corners were merged."""
    points, ids = np.unique(np.round(np.concatenate(polys), 5), axis=0, return_inverse=True)
    ids, open_, i = ids.reshape(-1), {}, 0
    for p in polys:
        loop = ids[i:i + len(p)]
        i += len(p)
        for a, b in zip(loop, np.roll(loop, -1)):
            if a != b:
                if b in open_ and a in open_[b]:              # The neighbour already runs the other way
                    open_[b].remove(a)
                else:
                    open_.setdefault(a, []).append(b)
    back = {}
    for a, ends in open_.items():
        for b in ends:
            back.setdefault(b, []).append(a)
    out = []
    while any(back.values()):
        path = [next(a for a, e in back.items() if e)]
        while True:
            if not back.get(path[-1]):
                break
            b = back[path[-1]].pop()
            if b in path:
                k = path.index(b)
                loop, path = path[k:], path[:k + 1]
                while len(loop) > 2:                          # Cut off the corner with the shortest closing side
                    size = [np.linalg.norm(points[loop[j - 1]] - points[loop[(j + 1) % len(loop)]]) for j in range(len(loop))]
                    j = int(np.argmin(size))
                    t = points[[loop[j - 1], loop[j], loop[(j + 1) % len(loop)]]]
                    if np.linalg.norm(np.cross(t[1] - t[0], t[2] - t[0])) > 2e-5:
                        out.append(t)
                    loop.pop(j)
            else:
                path.append(b)
    return out


def triangles(p2, holes=()):
    loops = [np.asarray(p2, np.float32), *[np.asarray(h, np.float32) for h in holes]]
    return earcut.triangulate_float32(np.concatenate(loops), np.cumsum([len(l) for l in loops]).astype(np.uint32)).reshape(-1, 3)


def inset(p, amount):
    """Move a 2D outline of any shape by its corner normals. Positive makes it smaller."""
    e1, e2 = unit(p - np.roll(p, 1, 0)), unit(np.roll(p, -1, 0) - p)
    n = np.column_stack([-(e1 + e2)[:, 1], (e1 + e2)[:, 0]])
    n /= np.maximum((n * n).sum(1, keepdims=True) / 2, .45)
    x, y = p.T
    return p + n * amount * np.sign((x * np.roll(y, -1) - np.roll(x, -1) * y).sum() or 1)


def plate(front, back, colour, bevel=.06, wall=None):
    """Slab between two outlines with the same corners, wound counter-clockwise seen from the front."""
    front, back = np.asarray(front, float), np.asarray(back, float)
    n = unit(sum(np.cross(front[i] - front[0], front[(i + 1) % len(front)] - front[0]) for i in range(1, len(front) - 1)))
    if n @ (front.mean(0) - back.mean(0)) < 0:
        front, back, n = front[::-1], back[::-1], -n
    a = unit(np.cross([0, 1, 0], n) if abs(n[1]) < .9 else [1, 0, 0])
    b = np.cross(n, a)
    flat = lambda p: np.column_stack([p @ a, p @ b])
    thick = np.linalg.norm(front.mean(0) - back.mean(0))
    d = min(bevel, thick * .35)
    shape = Shape()

    def rim(p, sign):
        q = inset(flat(p), d)
        return q[:, :1] * a + q[:, 1:] * b + ((p @ n)[:, None] * n)
    deep = unit(back - front)
    f0, b0 = rim(front, 1), rim(back, -1)
    gap = np.minimum(d * .8, np.linalg.norm(back - front, axis=1, keepdims=True) * .3)
    f1, b1 = front + deep * gap, back - deep * gap
    top = shape.face(f0, pick(colour, n))
    low = shape.face(b0[::-1], pick(colour, -n))
    m = len(front)
    for i in range(m):
        j = (i + 1) % m
        out = unit(np.cross(front[j] - front[i], n))
        c = wall or pick(colour, out)
        shape.face([f0[i], f1[i], f1[j], f0[j]], c, host=top)
        shape.face([b0[j], b1[j], b1[i], b0[i]], c, host=low)
        shape.face([f1[i], b1[i], b1[j], f1[j]], c)
    return shape


SECTIONS = {
    # Unit cross-sections seen from above, front is +z. (1, 0) and (-1, 0) are where a shell splits.
    "box": [(-.72, 1), (.72, 1), (1, .62), (1, 0), (1, -.62), (.72, -1), (-.72, -1), (-1, -.62), (-1, 0), (-1, .62)],
    "oct": [(-.5, 1), (.5, 1), (1, .45), (1, 0), (1, -.45), (.5, -1), (-.5, -1), (-1, -.45), (-1, 0), (-1, .45)],
    "keel": [(-.55, .72), (0, 1), (.55, .72), (1, .3), (1, 0), (.9, -.6), (.5, -1), (-.5, -1), (-.9, -.6), (-1, 0), (-1, .3)],
    "shin": [(-.34, 1), (.34, 1), (.9, .42), (1, 0), (.88, -.6), (.45, -1), (-.45, -1), (-.88, -.6), (-1, 0), (-.9, .42)],
}


def oval(power=2.3, n=28):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False) - np.pi / 2
    c, s = np.cos(a), np.sin(a)
    return [(np.sign(x) * abs(x) ** (2 / power), np.sign(z) * abs(z) ** (2 / power)) for x, z in zip(c, -s)]


def loft(rings, colour, bevel=.07, inner=None):
    """Hard-edged tower of rings, each an (n, 3) loop. `inner` is (corner, colour): that side is a cut face."""
    rings = [np.asarray(r, float) for r in rings]
    if rings[0][:, 1].mean() < rings[-1][:, 1].mean():
        rings = rings[::-1]
    r0 = rings[0]
    turn = sum(np.cross(r0[i] - r0.mean(0), r0[(i + 1) % len(r0)] - r0.mean(0))[1] for i in range(len(r0)))
    if turn < 0:                                              # Counter-clockwise seen from above
        rings = [r[::-1] for r in rings]
        if inner:
            inner = (len(r0) - 2 - inner[0], inner[1]) if inner[0] < len(r0) - 1 else inner
    n = len(r0)

    def corners(r):
        """Two points per corner, so there is a thin strip between neighbouring sides."""
        out = []
        for j in range(n):
            a, p, c = r[j - 1], r[j], r[(j + 1) % n]
            la, lc = np.linalg.norm(a - p), np.linalg.norm(c - p)
            straight = unit(p - a) @ unit(c - p) > .985
            cut = inner and j in (inner[0], (inner[0] + 1) % n)
            d = 0 if straight or cut else min(bevel, .24 * min(la, lc))
            out += [p + (a - p) / (la + 1e-9) * d, p + (c - p) / (lc + 1e-9) * d]
        return np.array(out)
    full = [corners(r) for r in rings]
    down = np.linalg.norm(rings[0].mean(0) - rings[1].mean(0))
    up = np.linalg.norm(rings[-1].mean(0) - rings[-2].mean(0))
    cap = lambda r: r + (r.mean(0) - r) * min(.3, bevel / (np.linalg.norm(r - r.mean(0), axis=1).min() + 1e-6))
    top, low = cap(full[0]), cap(full[-1])
    full[0] = full[0] + (full[1] - full[0]) * min(.3, bevel / (down + 1e-6))
    full[-1] = full[-1] + (full[-2] - full[-1]) * min(.3, bevel / (up + 1e-6))
    shape = Shape()
    hosts = {}

    def bends(i, j):
        """Whether the sides of the tower meeting in corner j turn enough for a line."""
        r = rings[i] + rings[i + 1]
        return unit(r[j - 1] - r[j]) @ unit(r[(j + 1) % n] - r[j]) > -.86
    for i in range(len(full) - 1):
        for j in range(n):
            k = (j + 1) % n
            a, b = full[i][2 * j + 1], full[i][(2 * k) % (2 * n)]
            c, d = full[i + 1][(2 * k) % (2 * n)], full[i + 1][2 * j + 1]
            nrm = unit(np.cross(d - b, c - a))
            if nrm @ ((a + b + c + d) / 4 - (rings[i].mean(0) + rings[i + 1].mean(0)) / 2) < 0:
                nrm = -nrm
            paint = inner[1] if inner and j == inner[0] else pick(colour, nrm)
            hosts[i, j] = shape.face([b, a, d, c], paint, crease=[i == 0, bends(i, j), i == len(full) - 2, bends(i, k)])
        for j in range(n):
            a, b = full[i][2 * j], full[i][2 * j + 1]
            c, d = full[i + 1][2 * j + 1], full[i + 1][2 * j]
            if np.linalg.norm(a - b) + np.linalg.norm(c - d) > 1e-6:
                shape.face([b, a, d, c], shape.faces[hosts[i, j]]["colour"], host=hosts[i, j])
    up_face = shape.face(top, pick(colour, np.array([0, 1., 0])))
    low_face = shape.face(low[::-1], pick(colour, np.array([0, -1., 0])))
    m = 2 * n
    for j in range(m):
        k = (j + 1) % m
        if np.linalg.norm(top[j] - top[k]) > 1e-6:
            shape.face([top[k], top[j], full[0][j], full[0][k]], shape.faces[up_face]["colour"], host=up_face)
            shape.face([full[-1][k], full[-1][j], low[j], low[k]], shape.faces[low_face]["colour"], host=low_face)
    for f in shape.faces:                                     # Settle the winding from the middle axis
        p = f["points"]
        nrm = newell(p)
        axis = np.array([np.interp(-p[:, 1].mean(), [-r[:, 1].mean() for r in rings], [r[:, q].mean() for r in rings]) for q in (0, 2)])
        away = p.mean(0) - np.array([axis[0], p[:, 1].mean(), axis[1]])
        if f is shape.faces[up_face] or f["host"] == up_face:
            away = np.array([0, 1., 0]) + away * .3
        if f is shape.faces[low_face] or f["host"] == low_face:
            away = np.array([0, -1., 0]) + away * .3
        if nrm @ away < 0:
            f["points"] = p[::-1]
            if f["crease"]:
                f["crease"] = list(np.roll(f["crease"][::-1], -1))
    return shape


def newell(p):
    q = np.roll(p, -1, 0)
    return unit(np.cross(p - p.mean(0), q - p.mean(0)).sum(0))


def skin(rings, colours):
    """Smooth surface through rings that share a point count. Ends are closed."""
    rings = [np.asarray(r, float) for r in rings]
    rings = [np.tile(rings[0].mean(0), (len(rings[0]), 1))] + rings + [np.tile(rings[-1].mean(0), (len(rings[0]), 1))]
    colours = [colours] * (len(rings) - 1) if isinstance(colours, str) else [colours[0], *colours, colours[-1]]
    g = np.array([np.vstack([r, r[:1]]) for r in rings])
    around = np.roll(g[:, :-1], -1, 1) - np.roll(g[:, :-1], 1, 1)
    along = np.gradient(g[:, :-1], axis=0)
    n = np.cross(along, around)
    n[0], n[-1] = [0, 1, 0], [0, -1, 0]
    n = unit(n)
    middle = g[1:-1, :-1] - g[1:-1, :-1].mean(1, keepdims=True)
    if (n[1:-1] * middle).sum() < 0:
        n[1:-1] *= -1
    n = np.concatenate([n, n[:, :1]], 1)
    s = Shape()
    s.grid(g, colours, n)
    return s


def tube(path, radii, colours, n=16, squash=None):
    """Turned part along a path. Two equal path points with different radii make a step."""
    path = np.asarray(path, float)
    colours = [colours] * (len(path) - 1) if isinstance(colours, str) else colours
    axis = unit(path[-1] - path[0])
    side = unit(np.cross(axis, [0, 0, 1]) if abs(axis[2]) < .9 else np.cross(axis, [0, 1, 0]))
    shape = Shape()
    a = np.linspace(0, 2 * np.pi, n + 1)
    frames, last = [], side
    straight = np.linalg.norm(np.cross(path - path[0], axis), axis=1).max() < 1e-6
    for i in range(len(path)):
        t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        t = unit(t) if np.linalg.norm(t) > 1e-6 and not straight else axis
        x = unit(last - t * (last @ t))
        last = x
        frames.append((x, np.cross(t, x), t))
    ring = lambda i: path[i] + radii[i] * (np.cos(a)[:, None] * frames[i][0] + np.sin(a)[:, None] * frames[i][1])
    slopes = []
    for i in range(len(path) - 1):
        t = frames[i][2] if straight or np.linalg.norm(path[i + 1] - path[i]) < 1e-6 else unit(path[i + 1] - path[i])   # Backwards runs line a hollow
        run = (path[i + 1] - path[i]) @ t
        slopes.append((run, radii[i + 1] - radii[i], t))
    for i, (run, rise, t) in enumerate(slopes):
        def tilt(k):
            r, s, _ = slopes[k]
            return np.array([r, -s]) / (np.hypot(r, s) + 1e-9)
        here = tilt(i)
        ends = []
        for k in (i - 1, i + 1):
            other = tilt(k) if 0 <= k < len(slopes) else here
            ends.append(unit(here + other) if here @ other > .8 else here)
        rows = []
        for q, e in zip((i, i + 1), ends):
            x, y, _ = frames[q]
            radial = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
            rows.append(unit(radial * e[0] + t * e[1]))
        shape.grid([ring(i), ring(i + 1)], [colours[i]], rows)
    return shape


# -------------------------------------------------------------------- the mech
class Mech:
    def __init__(self, name, ppm, ground, front, rear, side, colours, joints, extra=()):
        self.name, self.ppm, self.ground = name, ppm, ground
        self.cx, self.cb, self.cs = front, rear, side
        self.colours = {k: (rgb(v.lstrip("*")), v.startswith("*")) for k, v in colours.items()}
        self.joints = joints
        self.image = cv2.cvtColor(cv2.imread(str(HERE / "sheets" / f"{name}.jpg")), cv2.COLOR_BGR2RGB)
        self.pieces, self.anchors, self.bones = [], [], {}
        self.skeleton(extra)

    # Sheet pixels to metres. u from the front drawing, w from the side drawing.
    def m(self, p):
        p = np.asarray(p, float)
        return np.stack([(p[..., 0] - self.cx) / self.ppm, (self.ground - p[..., 1]) / self.ppm, (self.cs - p[..., 2]) / self.ppm], -1)

    def b(self, u):
        """Column in the rear drawing to the matching column of the front drawing."""
        return u - self.cb + self.cx

    def skeleton(self, extra):
        j = self.joints
        plan = [("hips", None, "waist"), ("torso", "hips", "waist"), ("head", "torso", "neck"), ("pack", "torso", "pack"), ("pad_", "torso", "shoulder"),
                ("arm_", "torso", "shoulder", "elbow"), ("fore_", "arm_", "elbow", "wrist"), ("hand_", "fore_", "wrist", "="),
                ("thigh_", "hips", "hip", "knee"), ("shin_", "thigh_", "knee", "ankle"), ("foot_", "shin_", "ankle"),
                ("flapF_", "hips", "flapF"), ("flapS_", "hips", "flapS"), ("flapB_", "hips", "flapB"), *extra]
        for name, parent, at, *tail in plan:
            for flip, tag in ((1, "R"), (-1, "L")) if name.endswith("_") else ((1, ""),):
                full, up = (n[:-1] + tag if n and n.endswith("_") else n for n in (name, parent))
                at_ = self.m(j[at] if isinstance(at, str) else at) * [flip, 1, 1]
                turn = np.eye(3)
                if tail and tail[0] == "=":
                    turn = self.bones[up]["turn"]
                elif tail:
                    to = self.m(j[tail[0]] if isinstance(tail[0], str) else tail[0]) * [flip, 1, 1]
                    turn = rotation(to - at_, tail[1] if len(tail) > 1 else (0, -1, 0))
                p = self.bones.get(up)
                offset = p["turn"] @ (at_ - p["rest"]) if p else at_
                self.bones[full] = dict(parent=up, rest=at_, turn=turn, offset=offset)

    def length(self, upper, lower):
        return float(np.linalg.norm(self.bones[lower]["rest"] - self.bones[upper]["rest"]))

    def socket(self, name, bone, at):
        """Extra joint for a weapon, in the space of its parent."""
        self.bones[name] = dict(parent=bone, rest=np.zeros(3), turn=np.eye(3), offset=np.array(at, float), loose=True)

    def anchor(self, name, bone, at, local=False):
        for flip, tag in ((1, "R"), (-1, "L")) if name.endswith("_") else ((1, ""),):
            full = bone[:-1] + tag if bone.endswith("_") else bone
            b = self.bones[full]
            p = np.array(at, float) * [flip, 1, 1] if local else b["turn"] @ (self.m(at) * [flip, 1, 1] - b["rest"])
            self.anchors.append((name[:-1] + tag if name.endswith("_") else name, full, p))

    def add(self, name, bone, shape, layer="armour", art=(), both=False, push=None, dense=None, local=False, only=None, chart=None):
        """Attach a finished shape. `both` paints each side with its own art, `local` shapes are in joint space,
        `chart` turns metres into sheet pixels for art drawn in another place ("W")."""
        twin = name.endswith("_")
        dense = dense or (.55 if layer == "frame" else 1.2 if art else .85)
        for flip, tag in ((1, "R"), (-1, "L")) if twin else ((1, ""),):
            if only and tag != only:
                continue
            full = bone[:-1] + tag if bone.endswith("_") else bone
            b = self.bones[full]
            first = flip == 1 or only
            if first:
                base = shape.mirrored() if flip == -1 and local else shape
                here = base.moved(b["turn"], b["rest"]) if local else base
                if flip == -1 and not local:
                    here = here.mirrored()
                source = here
            else:
                here = source.mirrored()
            self.pieces.append(dict(name=name.rstrip("_"), bone=full, shape=here, layer=layer, art=art, dense=dense, push=push, flip=flip,
                                    copy=None if first or both else len(self.pieces) - 1, loose=b.get("loose", False), chart=chart, twin=twin and not both))

    # ---------------------------------------------------------------- shorthand used by the mech files
    def H(self, name, bone, colour, points, bevel=.07, sym=False, **more):
        p = [q for q in points]
        if sym:
            p += [(2 * self.cx - u, v, w) for u, v, w in points]
        self.add(name, bone, hull(self.m(p), colour, bevel), **more)

    def plane(self, view, spec):
        """Depth of a sloped plate: (value, u0, v0, per u, per v)."""
        if isinstance(spec, On):
            return lambda a, v: self.rest_on(view, spec, a, v)
        if isinstance(spec, (int, float)):
            return lambda a, v: np.full(np.shape(a), float(spec))
        base, a0, v0, ka, kv = spec
        return lambda a, v: base + (np.asarray(a) - a0) * ka + (np.asarray(v) - v0) * kv

    def rest_on(self, view, spec, a, v):
        """Depth at which a flat plate lies `rise` pixels above the parts it is mounted on."""
        a, v = np.asarray(a, float), np.asarray(v, float)
        tri = []
        for piece in self.pieces:
            if piece["name"] in spec.hosts and (piece["flip"] == 1 or not piece["twin"]):
                tri += [f["points"][list(t)] for f in piece["shape"].faces for t in fan(f["points"])]
                for g in piece["shape"].grids:
                    p = g["points"]
                    p, q, r, s = p[:-1, :-1], p[1:, :-1], p[1:, 1:], p[:-1, 1:]
                    tri += list(np.concatenate([np.stack([p, q, r], -2).reshape(-1, 3, 3), np.stack([p, r, s], -2).reshape(-1, 3, 3)]))
        if not tri:
            raise KeyError(f"no part named {spec.hosts}")
        tri = np.array(tri)
        zero = np.zeros_like(a)
        p = self.m(np.stack([zero, v, a] if view == "S" else [a, v, zero], -1))
        i, j, k, sign = (2, 1, 0, -1) if view == "S" else (0, 1, 2, 1 if view == "F" else -1)
        mid = p.mean(0)
        depth = []
        p = np.concatenate([mid + (p - mid) * .97, (p + np.roll(p, 1, 0)) / 2, mid[None]])
        for q in p:
            e, f, g = tri[:, 1][:, [i, j]] - tri[:, 0][:, [i, j]], tri[:, 2][:, [i, j]] - tri[:, 0][:, [i, j]], q[[i, j]] - tri[:, 0][:, [i, j]]
            det = e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]
            det = np.where(np.abs(det) < 1e-9, np.nan, det)
            s, t = (g[:, 0] * f[:, 1] - g[:, 1] * f[:, 0]) / det, (e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]) / det
            z = tri[:, 0, k] + s * (tri[:, 1, k] - tri[:, 0, k]) + t * (tri[:, 2, k] - tri[:, 0, k])
            z = z[(s >= -1e-6) & (t >= -1e-6) & (s + t <= 1 + 1e-6)]
            depth.append(np.nan if not len(z) else (z * sign).max() * sign)
        depth, m = np.array(depth), np.column_stack([p[:, i] - mid[i], p[:, j] - mid[j], np.ones(len(p))])
        hit = ~np.isnan(depth)
        if not hit.any():
            raise ValueError(f"the plate misses {spec.hosts}")
        fit = np.linalg.lstsq(m[hit], depth[hit], rcond=.02)[0]
        out = m[:len(a)] @ fit + max(0, ((depth[hit] - m[hit] @ fit) * sign).max()) * sign + spec.rise / self.ppm * sign
        return self.cx + out * self.ppm if view == "S" else self.cs - out * self.ppm

    def L(self, name, bone, colour, outline, depth, thick, view="F", bevel=.05, wall=None, sym=False, **more):
        """Plate drawn in the front, side or rear view. `depth` places its visible face, `thick` is in pixels, one value or one per corner."""
        o = np.asarray(outline, float)
        if sym:
            o = np.concatenate([o, np.column_stack([2 * self.cx - o[::-1, 0], o[::-1, 1]])])
            keep = np.linalg.norm(o - np.roll(o, 1, 0), axis=1) > .5
            o = o[keep]
        if view == "B":
            o = np.column_stack([self.b(o[:, 0]), o[:, 1]])
        d = self.plane(view, depth)(o[:, 0], o[:, 1])
        if view == "F":
            front, back = np.column_stack([o, d]), np.column_stack([o, d + thick])
        elif view == "B":
            front, back = np.column_stack([o, d]), np.column_stack([o, d - thick])
        else:
            front, back = np.column_stack([d, o[:, 1], o[:, 0]]), np.column_stack([d + thick, o[:, 1], o[:, 0]])
        self.add(name, bone, plate(self.m(front), self.m(back), colour, bevel, wall), **more)

    def rings(self, rows, section, tilt=(0, 0)):
        """Rows of (v, u0, u1, w0, w1) to loops in metres. `tilt` is how far v drops per pixel of u and of w."""
        s = np.array(SECTIONS[section] if isinstance(section, str) else section, float)
        out = []
        for v, u0, u1, w0, w1, *own in rows:
            q = np.array(own[0] if own else s, float)
            u = (u0 + u1) / 2 + q[:, 0] * (u1 - u0) / 2
            w = (w0 + w1) / 2 - q[:, 1] * (w1 - w0) / 2
            out.append(self.m(np.column_stack([u, v + (u - (u0 + u1) / 2) * tilt[0] + (w - (w0 + w1) / 2) * tilt[1], w])))
        return out

    def T(self, name, bone, colour, rows, section="box", bevel=.08, split=False, art=(), tilt=(0, 0), **more):
        """Tower of cross-sections. `split` makes a front and a rear shell that meet in a panel line."""
        rings = self.rings(rows, section, tilt)
        if not split:
            return self.add(name, bone, loft(rings, colour, bevel), art=art, **more)
        s = np.array(SECTIONS[section])
        right = next(i for i, p in enumerate(s) if p[0] == 1 and p[1] == 0)
        left = next(i for i, p in enumerate(s) if p[0] == -1 and p[1] == 0)
        front = [i % len(s) for i in range(left, right + len(s) + 1) if i <= right + len(s)]
        back = list(range(right, left + 1))
        tail = name[-1] if name.endswith("_") else ""
        base = name.rstrip("_")
        for label, ids in ((f"{base}, front", front), (f"{base}, rear", back)):
            self.add(label + tail, bone, loft([r[ids] for r in rings], colour, bevel, inner=(len(ids) - 1, "inside")), art=art, **more)

    def D(self, name, bone, colours, rows, power=2.3, n=28, fine=3, tilt=(0, 0), **more):
        """Smooth dome or limb through rows of (v, u0, u1, w0, w1)."""
        rows = np.array(rows, float)
        t = np.arange(len(rows))
        q = np.linspace(0, len(rows) - 1, (len(rows) - 1) * fine + 1)
        curve = spline(t, rows, q)
        self.add(name, bone, skin(self.rings(curve.tolist(), oval(power, n), tilt), colours), **more)

    def V(self, name, bone, rim, inner, quad, border=5, rise=5, slats=3, slat=None, on=None, view="F", **more):
        """Vent on a four-cornered patch: top left, top right, bottom right, bottom left. With `on` the depth comes from that part."""
        quad = np.asarray(quad, float)
        if on:
            if view == "B":
                quad = np.column_stack([self.b(quad[:, 0]), quad[:, 1]])
            d = self.rest_on(view, on, quad[:, 0], quad[:, 1])
            quad = np.column_stack([d, quad[:, 1], quad[:, 0]] if view == "S" else [quad, d])
        way = {"F": (0, 0, 1), "B": (0, 0, -1), "S": (-1, 0, 0)}[view]
        self.add(name, bone, vent(self.m(quad), rim, inner, border / self.ppm, rise / self.ppm, slats, slat or rim, way), **more)

    def C(self, name, bone, colour, at, axis, r, length, slot="slot", **more):
        """Round joint cover with a screw slot, facing along axis. Sizes in pixels."""
        self.add(name, bone, disc(self.m(at), axis, r / self.ppm, length / self.ppm, colour, slot), **more)

    def N(self, name, bone, at, axis, r, length, colours=("steel", "steel2", "glow"), **more):
        self.add(name, bone, nozzle(self.m(at), axis, r / self.ppm, length / self.ppm, *colours), **more)


    def weapon(self, name, bone, at, origin, scale, hold="gun", flip=1):
        self.socket(name, bone, at)
        return Weapon(self, name, origin, scale, hold, flip)


class Weapon:
    """Something held in the fist, drawn with its muzzle or tip to the left on the sheet.

    `origin` is the sheet point that sits in the fist, `scale` metres per sheet pixel.
    A gun points along the forearm (-Y) with its sights to +Z, a sword points to +Z across the fist.
    """

    def __init__(self, mech, name, origin, scale, hold, flip):
        self.mech, self.name, self.o, self.k, self.hold, self.flip = mech, name, origin, scale, hold, flip

    def p(self, uv, x=0.):
        uv = np.asarray(uv, float)
        along, across = (self.o[0] - uv[..., 0]) * self.k, (self.o[1] - uv[..., 1]) * self.k * self.flip
        x = np.broadcast_to(np.asarray(x, float), along.shape)
        return np.stack([x, -along, across] if self.hold == "gun" else [x, across, along], -1)

    def chart(self, x, y, z):
        along, across = (-y, z) if self.hold == "gun" else (z, y)
        return self.o[0] - along / self.k, self.o[1] - across / self.k * self.flip

    def add(self, part, shape, **more):
        self.mech.add(part, self.name, shape, chart=self.chart, **more)

    def slab(self, part, colour, outline, half, x=0., bevel=.035, **more):
        """Side outline with a thickness of `half` metres to each side of x."""
        self.add(part, plate(self.p(outline, x + half), self.p(outline, x - half), colour, bevel), **more)

    def block(self, part, colour, points, bevel=.035, **more):
        """Convex block, symmetric about the middle: (u, v, half width in metres)."""
        q = np.asarray(points, float)
        self.add(part, hull(np.concatenate([self.p(q[:, :2], q[:, 2]), self.p(q[:, :2], -q[:, 2])]), colour, bevel), **more)

    def bar(self, part, colours, points, radii, n=16, x=0., **more):
        """Turned part along sheet points, radii in sheet pixels."""
        self.add(part, tube(self.p(points, x), np.asarray(radii, float) * self.k, colours, n), **more)

    def edge(self, part, spine, cut, half, colours=("blade", "edge"), ridge=.55, tip=None, **more):
        """Blade between its back and its cutting edge, both from hilt to tip."""
        spine, cut = np.asarray(spine, float), np.asarray(cut, float)
        middle = spine + (cut - spine) * ridge
        half = np.broadcast_to(half, len(spine))
        s = Shape()
        for sign in (1, -1):
            a, b, c = self.p(spine, half * sign * .55), self.p(middle, half * sign), self.p(cut, 0)
            t = self.p(tip) if tip is not None else None
            quads = [((a[i], a[i + 1], b[i + 1], b[i]), colours[0]) for i in range(len(a) - 1)] + [((b[i], b[i + 1], c[i + 1], c[i]), colours[1]) for i in range(len(a) - 1)]
            if t is not None:
                quads += [((a[-1], t, b[-1]), colours[0]), ((b[-1], t, c[-1]), colours[1])]
            for q, colour in quads:
                q = np.array(q)
                if newell(q)[0] * sign < 0:
                    q = q[::-1]
                s.face(q, colour, crease=[False] * len(q))
        a, b = self.p(spine, half * .55), self.p(spine, -half * .55)
        out = self.p(spine)[0] - self.p(cut)[0]
        for i in range(len(a) - 1):
            q = np.array([a[i], a[i + 1], b[i + 1], b[i]])
            s.face(q if newell(q) @ out > 0 else q[::-1], colours[0], crease=[False] * 4)
        if tip is not None:
            q = np.array([a[-1], self.p(tip), b[-1]])
            s.face(q if newell(q) @ out > 0 else q[::-1], colours[0], crease=[False] * 3)
        self.add(part, s, **more)


class On:
    """Seat for a plate or vent: on top of the named parts."""

    def __init__(self, *hosts, rise=0):
        self.hosts, self.rise = hosts, rise


def rotation(d, target):
    """Smallest rotation that turns direction d onto the target axis."""
    a, b = unit(d), np.asarray(target, float)
    v, c = np.cross(a, b), a @ b
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def spline(t, rows, q):
    """Catmull-Rom through the rows."""
    out = []
    for x in q:
        i = min(int(x), len(t) - 2)
        f = x - i
        p = [rows[max(i - 1, 0)], rows[i], rows[i + 1], rows[min(i + 2, len(t) - 1)]]
        out.append(.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3))
    return np.array(out)


def vent(quad, rim, inner, border, high, slats, slat, way):
    """Raised rim around a dark floor with slats. It sits on top of the armour and faces `way`."""
    a, b, c, d = quad
    n = unit(np.cross(d - b, c - a))
    n = n if n @ way > 0 else -n
    deep = -high * .12
    ccw = newell(quad) @ n > 0
    q = quad if ccw else quad[::-1]
    centre = q.mean(0)
    inner_q = np.array([p + unit((q[i - 1] - p)) * border + unit(q[(i + 1) % 4] - p) * border for i, p in enumerate(q)])
    top, hole = q + n * high, inner_q + n * high
    small = centre + n * high + (q - centre) * .97
    floor = inner_q - n * deep
    s = Shape()
    for i in range(4):
        j = (i + 1) % 4
        host = s.face([small[i], small[j], hole[j], hole[i]], rim)
        s.face([q[i] - n * high, q[j] - n * high, q[j] + n * high * .7, q[i] + n * high * .7], rim)
        s.face([q[i] + n * high * .7, q[j] + n * high * .7, small[j], small[i]], rim, host=host)
        s.face([hole[i], hole[j], floor[j], floor[i]], inner)
    s.face(floor, inner)
    tl, tr, br, bl = [p + n * high * .2 for p in (inner_q if ccw else inner_q[::-1])]
    for k in range(slats):
        t = (k + .5) / slats
        l0, r0 = tl + (bl - tl) * t, tr + (br - tr) * t
        down = unit(bl - tl) * np.linalg.norm(bl - tl) / slats * .30
        up = n * high * .72
        s.join(hull([l0 - down, r0 - down, l0 + down, r0 + down, l0 - down * .5 + up * .5, r0 - down * .5 + up * .5, l0 + down + up, r0 + down + up], slat, .012))
    return s


def disc(at, axis, r, length, colour, slot="slot"):
    axis = unit(axis)
    base, ring, face = colour if not isinstance(colour, str) else (colour, colour, colour)
    p = lambda k: at + axis * length * k
    s = tube([p(0), p(.86), p(1), p(1), p(.82), p(.82), p(.82)], [r, r, r * .9, r * .74, r * .7, r * .7, 0], [base, ring, ring, base, face, face], 22)
    if slot == "slot":
        x = unit(np.cross(axis, [0, 1, 0]))
        y = np.cross(axis, x)
        d, e = unit(x + y), unit(x - y)
        q = [at + axis * length * k + d * r * .58 * i + e * r * .11 * j for k in (.8, .95) for i in (-1, 1) for j in (-1, 1)]
        s.join(hull(q, ring, .02))
    elif slot == "ring":
        s.join(tube([p(.82), p(.92), p(.92)], [r * .42, r * .36, 0], ring, 18))
    return s


def nozzle(at, axis, r, length, outer, band, inner, floor=None):
    axis = unit(axis)
    p = lambda k: at + axis * length * k
    ks = [0, .22, .22, .26, .26, .5, .5, .54, .54, .94, 1, 1, .5, .45]
    rs = [.70, .78, .74, .74, .80, .88, .84, .84, .90, 1, .97, .86, .60, 0]
    cs = [outer, band, band, band, outer, band, band, band, outer, band, band, inner, floor or inner]
    return tube([p(k) for k in ks], [r * q for q in rs], cs, 24)


# -------------------------------------------------------------------- texture charts
class Flat:
    """A flat face: its own patch of the sheet, measured in metres."""
    pad = 4

    def __init__(self, points, colour, crease, dense):
        n = newell(points)
        self.n, self.o = n, points.mean(0)
        up = np.array([0, 1., 0]) - n * n[1]
        a = unit(np.cross(up, n)) if np.linalg.norm(up) > .2 else unit(points[1] - points[0])
        b = np.cross(n, a)
        p2 = np.column_stack([(points - self.o) @ a, (points - self.o) @ b])
        (_, _), (_, _), angle = cv2.minAreaRect(p2.astype(np.float32))
        t = np.radians(angle % 90 if angle % 90 < 45 else angle % 90 - 90)
        self.a, self.b = a * np.cos(t) + b * np.sin(t), b * np.cos(t) - a * np.sin(t)
        self.poly = self.to(points)
        self.colour, self.crease, self.dense = colour, crease, dense
        self.lo, self.hi = self.poly.min(0), self.poly.max(0)
        self.size = np.maximum(self.hi - self.lo, .02)

    def to(self, p):
        return np.column_stack([(p - self.o) @ self.a, (p - self.o) @ self.b])

    def spots(self, w, h, scale, pad):
        s = (np.arange(w) + .5 - pad) / scale + self.lo[0]
        t = (np.arange(h) + .5 - pad) / scale + self.lo[1]
        s, t = np.meshgrid(s, t)
        return s, t, self.o + s[..., None] * self.a + t[..., None] * self.b, np.broadcast_to(self.n, s.shape + (3,))

    def pixel(self, q, scale, pad):
        return (q - self.lo) * scale + pad


class Curved:
    """A smooth grid unrolled to a rectangle."""
    pad = 4

    def __init__(self, grid, dense):
        self.p, self.nrm, self.colours, self.dense = grid["points"], grid["normals"], grid["colours"], dense
        across = np.linalg.norm(np.diff(self.p, axis=1), axis=2).sum(1).max()
        rows = np.linalg.norm(np.diff(self.p, axis=0), axis=2).max(1)
        self.v = np.concatenate([[0], np.cumsum(np.maximum(rows, 1e-3))])
        self.size = np.array([max(across, .02), max(self.v[-1], .02)])
        self.lo = np.zeros(2)

    def spots(self, w, h, scale, pad):
        s = np.clip((np.arange(w) + .5 - pad) / scale / self.size[0], 0, 1) * (self.p.shape[1] - 1)
        raw = np.clip((np.arange(h) + .5 - pad) / scale, 0, self.v[-1])
        t = np.interp(raw, self.v, np.arange(len(self.v)))
        self.row = np.clip(t.astype(int), 0, len(self.colours) - 1)
        mx, my = np.meshgrid(s.astype(np.float32), t.astype(np.float32))
        p = cv2.remap(self.p.astype(np.float32), mx, my, cv2.INTER_LINEAR)
        n = unit(cv2.remap(self.nrm.astype(np.float32), mx, my, cv2.INTER_LINEAR))
        return mx, my, p, n

    def pixel(self, q, scale, pad):
        return q * scale + pad


# -------------------------------------------------------------------- paint
KEYS = {
    # Lab channel that separates an ink from its background, and the usual value of the ink
    "gold": (2, 152), "red": (1, 156), "green": (1, 88), "blue": (2, 88), "white": (0, 232), "orange": (2, 168),
}


def traced(image, region, key, k):
    """Coverage of one ink inside a sheet region, redrawn with clean edges at k times the size."""
    r = np.asarray(region, float)
    x0, y0 = np.floor(r.min(0)).astype(int) - 2
    x1, y1 = np.ceil(r.max(0)).astype(int) + 2
    crop = image[y0:y1, x0:x1]
    big = cv2.resize(crop, None, fx=k * 2, fy=k * 2, interpolation=cv2.INTER_CUBIC)
    lab = cv2.cvtColor(big, cv2.COLOR_RGB2LAB).astype(np.float32)
    if key == "ink":
        light = cv2.GaussianBlur(lab[..., 0], (0, 0), k * .5)
        size = int(k * 2 * 5) | 1
        hat = cv2.morphologyEx(light, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))) - light
        out = smoothstep(hat / (light + 40), .10, .22)
    else:
        c, ink = KEYS[key]
        inside = np.zeros(lab.shape[:2], np.uint8)
        cv2.fillPoly(inside, [np.round((r - [x0, y0]) * k * 2).astype(np.int32)], 255)
        ground = np.median(lab[..., c][inside > 0])
        if abs(ink - ground) < 14:
            ground = 128 if c else 60
        soft = (cv2.GaussianBlur(lab[..., c], (0, 0), k * .45) - ground) / (ink - ground)
        out = smoothstep(soft, .30, .55)
    mask = np.zeros(out.shape, np.uint8)
    cv2.fillPoly(mask, [np.round((r - [x0, y0]) * k * 2).astype(np.int32)], 255)
    return cv2.resize((out * (mask / 255.)).astype(np.float32), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), (x0, y0)


def overlay(mech, view, items, box):
    """Paint the decals of one part in sheet space: premultiplied colour, cover and glow."""
    x0, y0, x1, y1 = box
    w, h = int((x1 - x0) * ART) + 1, int((y1 - y0) * ART) + 1
    out = np.zeros((h, w, 5), np.float32)

    def put(cover, colour):
        c, glow = mech.colours[colour]
        k = cover[..., None]
        out[...] = out * (1 - k) + np.concatenate([np.broadcast_to(c * 1., cover.shape + (3,)), np.ones(cover.shape + (1,)), np.full(cover.shape + (1,), float(glow))], -1) * k
    for _, kind, colour, points, *rest in items:
        if kind in KEYS or kind == "ink":
            cover, (cx, cy) = traced(mech.image, points, kind, ART)
            full = np.zeros((h, w), np.float32)
            ox, oy = int(round((cx - x0) * ART)), int(round((cy - y0) * ART))
            sx, sy = max(0, -ox), max(0, -oy)
            ex, ey = min(cover.shape[1], w - ox), min(cover.shape[0], h - oy)
            if ex > sx and ey > sy:
                full[oy + sy:oy + ey, ox + sx:ox + ex] = cover[sy:ey, sx:ex]
            put(full * (rest[0] if rest else 1), colour)
            continue
        q = np.round((np.asarray(points, float) - [x0, y0]) * ART * 16).astype(np.int32)
        cover = np.zeros((h, w), np.uint8)
        if kind == "poly":
            cv2.fillPoly(cover, [q], 255, cv2.LINE_AA, 4)
        elif kind == "line":
            cv2.polylines(cover, [q], False, 255, max(1, int(round((rest[0] if rest else 1.2) * ART))), cv2.LINE_AA, 4)
        elif kind == "dot":
            cv2.circle(cover, tuple(int(i) for i in q[0]), int((rest[0] if rest else 3) * ART * 16), 255, -1, cv2.LINE_AA, 4)
        put(cover.astype(np.float32) / 255, colour)
    return out


def paint(mech, piece, chart, scale, shade, layers):
    """Colour, glow and shading of one patch, as float RGBA."""
    w, h = chart.px
    s, t, p, n = chart.spots(w, h, scale * chart.dense, chart.pad)
    if isinstance(chart, Flat):
        base, glow = mech.colours[chart.colour]
        colour = np.broadcast_to(base, (h, w, 3)).copy()
        lamp = np.full((h, w), float(glow))
    else:
        table = [mech.colours[c] for c in chart.colours]
        colour = np.array([c for c, _ in table])[chart.row][:, None].repeat(w, 1)
        lamp = np.array([float(g) for _, g in table])[chart.row][:, None].repeat(w, 1)
    for view, (box, art) in layers.items():
        u, row = project(mech, piece, view, p)
        v = {"F": n[..., 2], "B": -n[..., 2]}.get(view, np.abs(n[..., 0]))
        a = cv2.remap(art, ((u - box[0]) * ART - .5).astype(np.float32), ((row - box[1]) * ART - .5).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
        a = a * smoothstep(v, .22, .34)[..., None]
        colour = colour * (1 - a[..., 3:4]) + a[..., :3]
        lamp = lamp * (1 - a[..., 3]) + a[..., 4]
    calm = 1 - lamp[..., None]                                 # Lamps carry no shading
    form = 1 - .08 * n[..., 0] ** 2 - .16 * np.maximum(0, -n[..., 1]) - .03 * (n[..., 2] < 0)      # Sides and undersides a tone darker
    colour = colour * (1 - (1 - form[..., None]) * calm)
    dark = colour ** 1.25 * np.array([.62, .64, .76])
    k = cv2.resize(shade.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)[..., None]
    lit = colour * (1 - np.clip(1 - k, 0, 1) * calm) + dark * np.clip(1 - k, 0, 1) * calm
    if isinstance(chart, Flat):
        q = chart.poly
        r = np.roll(q, -1, 0)
        near, side = np.full(s.shape, 9.), np.full(s.shape, 9.)
        for i in range(len(q)):
            e = r[i] - q[i]
            l = np.linalg.norm(e)
            if l < 1e-6:
                continue
            x, y = s - q[i][0], t - q[i][1]
            along = np.clip((x * e[0] + y * e[1]) / l ** 2, 0, 1)
            d = np.hypot(x - e[0] * along, y - e[1] * along)
            near = np.minimum(near, d)
            if chart.crease is None or chart.crease[i]:
                side = np.minimum(side, d)
        cover = np.zeros(s.shape, np.uint8)
        cv2.fillPoly(cover, [np.round(chart.pixel(q, scale * chart.dense, chart.pad) * 16 - 8).astype(np.int32)], 1, cv2.LINE_8, 4)
        px = 1 / (scale * chart.dense)
        inside = smoothstep(np.where(cover > 0, near, -near), -px * 1.6, -px * .6)
        thick = float(np.clip(min(chart.size) * .06, .008, .020))
        line = (1 - smoothstep(side, thick - px * .5, thick + px)) * inside * calm[..., 0]
        pale = smoothstep(colour.mean(-1, keepdims=True), .35, .85)      # White armour needs softer seams than dark armour
        lit = lit * (1 - line[..., None] * (.42 - .20 * pale))
        bright = np.clip(colour * (1.14 - .12 * pale) + .055 - .045 * pale, 0, 1)            # Chamfers catch the light
        edge = ((1 - inside) * (side <= near + 1e-6))[..., None] * calm
        lit = lit * (1 - edge) + (bright * (.72 + .28 * k)) * edge * (1 - .03 * pale)
    return np.concatenate([np.clip(lit, 0, 1), lamp[..., None]], -1).astype(np.float32)


# -------------------------------------------------------------------- assembling the file
def bake(mech):
    """Lay out all charts, trace contact shadows, paint the sheet and return triangles with sheet coordinates."""
    charts, soup, loose = [], [], {}
    for piece in mech.pieces:
        s = piece["shape"]
        if piece["copy"] is None:
            piece["charts"] = {}
            hosts = {f["host"] for f in s.faces}
            for i, f in enumerate(s.faces):
                if f["host"] is None:
                    piece["charts"][i] = Flat(f["points"], f["colour"], f["crease"], piece["dense"])
                    if i in hosts:                            # Chamfers are painted in the border of their face
                        piece["charts"][i].pad = PAD
            piece["bands"] = [Curved(g, piece["dense"] * (.8 if len(g["points"]) == 2 else 1)) for g in s.grids]
            charts += [(piece, c) for c in (*piece["charts"].values(), *piece["bands"])]
        tri = [f["points"][list(t)] for f in s.faces if f["host"] is None for t in fan(f["points"])]
        for g in s.grids:
            p = g["points"]
            a, b, c, d = p[:-1, :-1], p[1:, :-1], p[1:, 1:], p[:-1, 1:]
            tri += list(np.concatenate([np.stack([a, b, c], -2).reshape(-1, 3, 3), np.stack([a, c, d], -2).reshape(-1, 3, 3)]))
        tri = np.array(tri)
        if piece["loose"]:
            loose.setdefault(piece["bone"], []).append(tri)
        else:
            soup.append(tri)
    # Density: the largest that fits the sheet
    def layout(scale):
        for _, c in charts:
            c.px = tuple(int(np.ceil(x * scale * c.dense)) + 2 * c.pad for x in c.size)
        x = y = row = 0
        for _, c in sorted(charts, key=lambda e: (-e[1].px[1], -e[1].px[0])):
            w, h = c.px
            if x + w > ATLAS:
                x, y, row = 0, y + row, 0
            if y + h > ATLAS or w > ATLAS:
                return False
            c.at = (x, y)
            x, row = x + w, max(row, h)
        return True
    lo, hi = 10., 400.
    for _ in range(18):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if layout(mid) else (lo, mid)
    layout(lo)
    scale = lo
    # Contact shadows
    scenes = {None: scene(np.concatenate(soup)), **{b: scene(np.concatenate(t)) for b, t in loose.items()}}
    jobs = {}
    for piece, c in charts:
        w, h = max(3, min(48, c.px[0] // 7)), max(3, min(48, c.px[1] // 7))
        full = scale * c.dense
        _, _, p, n = c.spots(c.px[0], c.px[1], full, c.pad)
        if isinstance(c, Flat):                                # Sample inside the face, not on the padding
            q = np.column_stack([np.interp(np.arange(w), [0, w - 1], [c.lo[0], c.hi[0]])])
            ss, tt = np.meshgrid(np.linspace(c.lo[0], c.hi[0], w), np.linspace(c.lo[1], c.hi[1], h))
            mid = c.poly.mean(0)
            near = closest(c.poly, np.column_stack([ss.ravel(), tt.ravel()]))[0]
            ss, tt = near[:, 0].reshape(ss.shape), near[:, 1].reshape(tt.shape)
            p = c.o + (mid[0] + (ss - mid[0]) * .94)[..., None] * c.a + (mid[1] + (tt - mid[1]) * .94)[..., None] * c.b
            n = np.broadcast_to(c.n, p.shape)
        else:
            p = cv2.resize(p.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
            n = unit(cv2.resize(n.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA))
        jobs.setdefault(piece["bone"] if piece["loose"] else None, []).append((c, p, n))
    for key, list_ in jobs.items():
        p = np.concatenate([a.reshape(-1, 3) for _, a, _ in list_])
        n = np.concatenate([a.reshape(-1, 3) for _, _, a in list_])
        light = occlusion(scenes[key], p, n)
        i = 0
        for c, a, _ in list_:
            size = a.shape[0] * a.shape[1]
            c.shade = cv2.GaussianBlur(light[i:i + size].reshape(a.shape[:2]).astype(np.float32), (3, 3), 0)
            i += size
    # Paint
    sheet = np.zeros((ATLAS, ATLAS, 4), np.float32)
    done = {}
    for piece, c in charts:
        if id(piece) not in done:
            done[id(piece)] = art_layers(mech, piece)
        x, y = c.at
        sheet[y:y + c.px[1], x:x + c.px[0]] = paint(mech, piece, c, scale, c.shade, done[id(piece)])
    return sheet, scale


def project(mech, piece, view, p):
    """Where points of a part appear in one of the drawings."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    if view == "W":
        return piece["chart"](x, y, z)
    u = {"F": mech.cx + x * mech.ppm, "S": mech.cs - z * mech.ppm, "B": mech.cb + (x if piece["twin"] else -x) * mech.ppm}[view]
    return u, mech.ground - y * mech.ppm


def art_layers(mech, piece):
    out = {}
    p = np.concatenate([f["points"] for f in piece["shape"].faces] + [g["points"].reshape(-1, 3) for g in piece["shape"].grids])
    for view in {a[0] for a in piece["art"]}:
        u, v = project(mech, piece, view, p)
        box = (np.floor(u.min()) - 3, np.floor(v.min()) - 3, np.ceil(u.max()) + 3, np.ceil(v.max()) + 3)
        out[view] = box, overlay(mech, view, [a for a in piece["art"] if a[0] == view], box)
    return out


def scene(tri):
    s = rtcore_scene.EmbreeScene()
    TriangleMesh(s, tri.astype(np.float32))
    return s


def occlusion(scene_, p, n, rays=48, reach=2.6):
    """Share of open sky over each point, near surfaces count most."""
    rng = np.random.default_rng(3)
    t = np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))
    t = unit(t)
    b = np.cross(n, t)
    light = np.zeros(len(p))
    for i in range(rays):
        r, a = np.sqrt((i + .5) / rays), i * 2.399963 + rng.random(len(p)) * .9
        d = t * (r * np.cos(a))[:, None] + b * (r * np.sin(a))[:, None] + n * np.sqrt(1 - r * r)
        far = scene_.run((p + n * .012).astype(np.float32), d.astype(np.float32), query="DISTANCE")
        far = np.where((far <= 0) | (far > reach), reach, far)
        light += (far / reach) ** .55
    return np.clip((light / rays) * 1.12, 0, 1)


def fan(p):
    if len(p) == 3:
        return [(0, 1, 2)]
    n = newell(p)
    a = unit(np.cross([0, 1, 0], n)) if abs(n[1]) < .9 else np.array([1., 0, 0])
    b = np.cross(n, a)
    out = []
    for t in triangles(np.column_stack([p @ a, p @ b])):
        q = p[t]
        c = np.cross(q[1] - q[0], q[2] - q[0])
        if np.linalg.norm(c) > 1e-9:
            out.append(tuple(t) if c @ n > 0 else tuple(t[::-1]))
    return out


def closest(poly, points):
    """Nearest point of a polygon, inside or on its outline, and the way out from there."""
    r = np.roll(poly, -1, 0) - poly
    d = points[:, None] - poly[None]
    t = np.clip((d * r).sum(2) / np.maximum((r * r).sum(1), 1e-12), 0, 1)
    on = poly[None] + r[None] * t[..., None]
    best = np.linalg.norm(points[:, None] - on, axis=2).argmin(1)
    out = on[np.arange(len(points)), best]
    x, y = poly.T
    way = np.column_stack([r[:, 1], -r[:, 0]]) * np.sign((x * np.roll(y, -1) - np.roll(x, -1) * y).sum())
    (px, py), (qx, qy) = points.T[:, :, None], np.roll(poly, -1, 0).T[:, None]
    over = (y > py) != (qy > py)
    inside = (over & (px < (qx - x) * (py - y) / np.where(over, qy - y, 1) + x)).sum(1) % 2 == 1
    return np.where(inside[:, None], points, out), unit(way[best])


def beside(poly, points, lo, hi):
    """Lay a chamfer along the edge it belongs to, between `lo` and `hi` outside of that edge."""
    r = np.roll(poly, -1, 0) - poly
    x, y = poly.T
    way = unit(np.column_stack([r[:, 1], -r[:, 0]]) * np.sign((x * np.roll(y, -1) - np.roll(x, -1) * y).sum()))
    size = np.maximum((r * r).sum(1), 1e-12)
    mid = points.mean(0)
    t = np.clip(((mid - poly) * r).sum(1) / size, 0, 1)
    i = int(np.linalg.norm(mid - poly - r * t[:, None], axis=1).argmin())
    t = np.clip((points - poly[i]) @ r[i] / size[i], .02, .98)
    return poly[i] + r[i] * t[:, None] + way[i] * np.clip((points - poly[i]) @ way[i], lo, hi)[:, None]


def mesh(mech, scale):
    """Triangles of every joint: position, normal, outline normal, sheet position, part number."""
    bones, parts = {}, []
    for number, piece in enumerate(mech.pieces):
        origin = piece if piece["copy"] is None else mech.pieces[piece["copy"]]
        s, b = piece["shape"], mech.bones[piece["bone"]]
        pos, nrm, uv = [], [], []
        for i, f in enumerate(s.faces):
            c = origin["charts"][i if f["host"] is None else f["host"]]
            p = f["points"]
            q = p if piece is origin else p * FLIP              # Mirrored parts read the sheet of the original
            q = c.to(q)
            if f["host"] is not None:                          # Chamfers stay on the border painted for them
                q = beside(c.poly, q, 4.4 / (scale * c.dense), (PAD - KEEP) / (scale * c.dense))
            flat = c.pixel(q, scale * c.dense, c.pad) + c.at
            n = newell(p)
            for t in fan(p):
                t = list(t)
                pos.append(p[t]); nrm.append(np.tile(n, (3, 1))); uv.append(flat[t])
        for g, c in zip(s.grids, origin["bands"]):
            m, k = g["points"].shape[:2]
            col = np.linspace(0, c.size[0], k)
            if piece is not origin:
                col = col[::-1]
            flat = c.pixel(np.stack(np.meshgrid(col, c.v), -1), scale * c.dense, c.pad) + c.at
            for i in range(m - 1):
                for j in range(k - 1):
                    for t in (((i, j), (i + 1, j), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i, j + 1))):
                        p = np.array([g["points"][q] for q in t])
                        c_ = np.cross(p[1] - p[0], p[2] - p[0])
                        if np.linalg.norm(c_) < 1e-9:
                            continue
                        n = np.array([g["normals"][q] for q in t])
                        o = slice(None) if c_ @ n.sum(0) > 0 else slice(None, None, -1)
                        pos.append(p[o]); nrm.append(n[o]); uv.append(np.array([flat[q] for q in t])[o])
        pos, nrm, uv = (np.array(a, float).reshape(-1, a[0].shape[-1]) for a in (pos, nrm, uv))
        pos, nrm = (pos - b["rest"]) @ b["turn"].T if not piece["loose"] else pos, nrm @ b["turn"].T if not piece["loose"] else nrm
        key, group = np.unique(np.round(pos, 3), axis=0, return_inverse=True)
        total = np.zeros((len(key), 3))
        np.add.at(total, group.reshape(-1), nrm)
        out = unit(total)[group.reshape(-1)]
        push = np.array(piece["push"] if piece["push"] is not None else away(mech, piece, pos), float)
        if piece["push"] is not None:
            push = push * [piece["flip"], 1, 1]
        nrm = soften(pos, nrm, group.reshape(-1))
        parts.append(dict(name=piece["name"], bone=piece["bone"], layer=piece["layer"], push=push))
        bones.setdefault(piece["bone"], []).append((pos, nrm, out, uv / ATLAS, np.full(len(pos), number)))
    return bones, parts


def soften(pos, nrm, group, limit=np.cos(np.radians(21))):
    """Shallow bends shade as one curved plate, sharp ones keep their edge."""
    face = np.cross(pos[1::3] - pos[::3], pos[2::3] - pos[::3]).repeat(3, 0)            # Length is twice the area
    flat = np.abs(nrm[::3] - nrm[1::3]).max(1) + np.abs(nrm[::3] - nrm[2::3]).max(1) < 1e-6
    flat = flat.repeat(3)
    out = nrm.copy()
    order = np.argsort(group, kind="stable")
    cuts = np.flatnonzero(np.diff(group[order])) + 1
    for ids in np.split(order, cuts):
        ids = ids[flat[ids]]
        if len(ids) < 2:
            continue
        near = nrm[ids] @ nrm[ids].T > limit
        out[ids] = unit(near @ (face[ids] + nrm[ids] * 1e-6))
    return out


def away(mech, piece, pos):
    """Direction in which a part leaves the body in the exploded view, in joint space."""
    c = (pos.min(0) + pos.max(0)) / 2
    bone = piece["bone"]
    limb = bone[:-1] in ("arm", "fore", "thigh", "shin")
    d = c * ([1, .15, 1] if limb else [1, .7, 1])
    if bone in ("torso", "hips"):
        d = d - [0, .8, -.1]
    k = np.linalg.norm(d)
    d = d / k if k > .15 else np.array([0, 0, 1.])
    return d * ((.25 if piece["layer"] == "frame" else 1.5) + min(k, 3) * .55)


def write(mech, path, sheet, scale):
    alpha = 1 - sheet[..., 3:] * .5                             # Glow is stored as transparency, 128 is full glow
    big = np.concatenate([sheet[..., :3], alpha], -1)
    used = max(c.at[1] + c.px[1] for p in mech.pieces if p["copy"] is None for c in (*p["charts"].values(), *p["bands"]))
    small = cv2.resize(big, (ATLAS // 2, ATLAS // 2), interpolation=cv2.INTER_AREA)
    to8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), "RGBA")
    to8(big).save(path.with_suffix(".webp"), quality=96, method=5, exact=True, alpha_quality=90)
    data = io.BytesIO()
    to8(small).save(data, "WEBP", quality=96, method=6, exact=True, alpha_quality=90)
    groups, parts = mesh(mech, scale)
    frames = sum(p["layer"] == "frame" for p in parts)
    blob, views, accessors, meshes, nodes = bytearray(), [], [], [], []

    def put(array, kind, target, stride=None, normalized=False, bounds=False):
        array = np.ascontiguousarray(array)
        blob.extend(bytes(-len(blob) % 4))
        view = dict(buffer=0, byteOffset=len(blob), byteLength=array.nbytes, target=target)
        if stride:
            view["byteStride"] = stride
        views.append(view)
        blob.extend(array.tobytes())
        entry = dict(bufferView=len(views) - 1, componentType={"float32": 5126, "uint16": 5123, "uint32": 5125, "int8": 5120}[array.dtype.name], count=len(array), type=kind)
        if normalized:
            entry["normalized"] = True
        if bounds:
            entry.update(min=array.min(0).tolist(), max=array.max(0).tolist())
        accessors.append(entry)
        return len(accessors) - 1

    # Assembly order: frame parts first, then armour, in the order the mech file lists them
    order, seen = np.zeros(len(parts)), {"frame": 0, "armour": 0}
    for i, p in enumerate(parts):
        order[i] = .3 * seen["frame"] / max(1, frames) if p["layer"] == "frame" else .34 + .66 * seen["armour"] / max(1, len(parts) - frames)
        seen[p["layer"]] += 1
    byte = lambda a: np.clip(np.round(a * 127), -127, 127).astype(np.int8)
    fourth = lambda a: np.column_stack([a, np.zeros(len(a))])
    ids, count = {}, 0
    for name, bone in mech.bones.items():
        q = quaternion(bone["turn"].T if not bone["parent"] else mech.bones[bone["parent"]]["turn"] @ bone["turn"].T)
        node = dict(name=name, translation=[round(float(v), 5) for v in bone["offset"]], extras=dict(stance=[round(float(v), 5) for v in q]))
        if name in groups:
            pos, nrm, out, uv, number = (np.concatenate([g[i] for g in groups[name]]) for i in range(5))
            number = number.astype(int)
            push = np.array([parts[i]["push"] for i in number]) / 8
            table = np.column_stack([np.round(pos * 4096), byte(nrm), byte(out), np.round(uv * 65535), byte(push), byte(order[number]), number])
            table, index = np.unique(table, axis=0, return_inverse=True)
            count += len(index) // 3
            index = index.reshape(-1).astype(np.uint16 if len(table) < 65536 else np.uint32)
            attributes = dict(
                POSITION=put((table[:, :3] / 4096).astype(np.float32), "VEC3", 34962, bounds=True),
                NORMAL=put(fourth(table[:, 3:6]).astype(np.int8), "VEC3", 34962, 4, True),
                _SMOOTH=put(fourth(table[:, 6:9]).astype(np.int8), "VEC3", 34962, 4, True),
                TEXCOORD_0=put(table[:, 9:11].astype(np.uint16), "VEC2", 34962, 4, True),
                _KIT=put(table[:, 11:15].astype(np.int8), "VEC4", 34962, 4, True),
                _PART=put(np.column_stack([table[:, 15], table[:, 15]]).astype(np.uint16), "VEC2", 34962, 4))
            meshes.append(dict(name=name + "Mesh", primitives=[dict(attributes=attributes, indices=put(index, "SCALAR", 34963), material=0)]))
            node["mesh"] = len(meshes) - 1
        ids[name] = len(nodes)
        nodes.append(node)
    for name, bone, at in mech.anchors:
        ids[name] = len(nodes)
        nodes.append(dict(name=name, translation=[round(float(v), 5) for v in at]))
        nodes[ids[bone]].setdefault("children", []).append(ids[name])
    roots = []
    for name, bone in mech.bones.items():
        if bone["parent"]:
            nodes[ids[bone["parent"]]].setdefault("children", []).append(ids[name])
        else:
            roots.append(ids[name])
    blob.extend(bytes(-len(blob) % 4))
    views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data.getvalue())))
    blob.extend(data.getvalue())
    blob.extend(bytes(-len(blob) % 4))
    listing = [dict(name=p["name"], bone=p["bone"], layer=p["layer"]) for p in parts]
    doc = dict(
        asset=dict(version="2.0", generator="Silicon Wars tools/mechs/build.py"), scene=0,
        extensionsUsed=["EXT_texture_webp", "KHR_mesh_quantization"], extensionsRequired=["EXT_texture_webp", "KHR_mesh_quantization"],
        scenes=[dict(nodes=roots, name=mech.name, extras=dict(parts=listing, triangles=count, density=round(scale, 1)))],
        nodes=nodes, meshes=meshes, accessors=accessors, bufferViews=views,
        buffers=[dict(byteLength=len(blob))], images=[dict(mimeType="image/webp", bufferView=len(views) - 1)],
        samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
        textures=[dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=0)))],
        materials=[dict(name="Armour", pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.8))])
    head = json.dumps(doc, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(blob)) + struct.pack("<II", len(head), 0x4E4F534A) + head
                     + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))
    print(f"{mech.name}: {len(parts)} parts ({frames} frame), {count} triangles, {scale:.0f} px per metre, sheet used {used / ATLAS:.0%}, "
          f"{path.stat().st_size / 1e6:.2f} MB + sheet {path.with_suffix('.webp').stat().st_size / 1e6:.2f} MB")


def quaternion(m):
    """Rotation matrix (acting on column vectors) to x, y, z, w."""
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])
