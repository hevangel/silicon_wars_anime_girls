"""Modelling kit for the Aerial Combat fighters. Runs inside Blender.

Metres. +X aft, +Y starboard, +Z up while modelling; the GLB writer converts to
glTF's +Y up, so the nose points along -X and the port wing along +Z.

Every textured surface is a loft whose UVs live in a chart. A chart knows the 3D
position behind each texel, so liveries are painted in aircraft coordinates and
never stretch. Charts are packed into one atlas per aircraft.
"""
import io
import json
import math
import struct
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

A = np.array
UV = "UV"


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def curve(keys, at):
    """Monotone cubic through rows of (t, value, value...). No overshoot."""
    k = np.asarray(keys, float)
    t, y = k[:, 0], k[:, 1:]
    h = np.diff(t)[:, None]
    d = np.diff(y, axis=0) / h
    m = np.zeros_like(y)
    if len(t) > 2:
        w1, w2 = 2*h[1:] + h[:-1], h[1:] + 2*h[:-1]
        same = d[:-1]*d[1:] > 0
        with np.errstate(divide="ignore", invalid="ignore"):
            mid = (w1 + w2) / (w1/d[:-1] + w2/d[1:])
        m[1:-1] = np.where(same, np.nan_to_num(mid), 0)
    m[0], m[-1] = d[0], d[-1]
    at = np.atleast_1d(np.asarray(at, float))
    i = np.clip(np.searchsorted(t, at, side="right") - 1, 0, len(t) - 2)
    s = np.clip((at - t[i]) / h[i, 0], 0, 1)[:, None]
    return ((1 + 2*s)*(1 - s)**2*y[i] + s*(1 - s)**2*h[i]*m[i]
            + s*s*(3 - 2*s)*y[i+1] + s*s*(s - 1)*h[i]*m[i+1])


def spread(a, b, n, ease=0):
    """n points from a to b. ease 1 crowds both ends, 2 only the far end."""
    t = np.linspace(0, 1, n)
    if ease == 1:
        t = (1 - np.cos(np.pi*t)) / 2
    elif ease == 2:
        t = np.sin(np.pi/2*t)
    return a + (b - a)*t


def rounded(poly, r, n=5):
    """Fillet the corners of a polygon."""
    p, out = np.asarray(poly, float), []
    for i, c in enumerate(p):
        a, b = p[i-1] - c, p[(i+1) % len(p)] - c
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        k = min(r, la*.49, lb*.49)
        s, e = c + a/la*k, c + b/lb*k
        out += [(1-t)**2*s + 2*t*(1-t)*c + t*t*e for t in np.linspace(0, 1, n)]
    return A(out)


def rot(axis, degrees):
    return A(Matrix.Rotation(math.radians(degrees), 3, Vector(axis)))


def frame(direction, normal):
    """Orthonormal columns: direction, across, normal."""
    d = unit(direction)
    n = unit(np.asarray(normal, float) - np.dot(normal, d)*d)
    return np.column_stack([d, np.cross(n, d), n])


# ---------------------------------------------------------------- materials
MATERIALS = {}


def material(name, color, rough=.5, metal=0., glow=None, alpha=None, tex=False, double=False):
    """color and glow are sRGB hex. glow is (hex, strength)."""
    MATERIALS[name] = dict(color=color, rough=rough, metal=metal, glow=glow, alpha=alpha,
                           tex=tex, double=double)
    if name not in bpy.data.materials:
        bpy.data.materials.new(name)
    return name


def linear(color):
    c = A([int(color[i:i+2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c/12.92, ((c + .055)/1.055)**2.4)


# ------------------------------------------------------------------- charts
class Chart:
    def __init__(self, tag, grid, density, inside):
        self.tag, self.grid, self.density = tag, np.asarray(grid, float), density
        self.inside = inside
        g = self.grid
        rows = np.linalg.norm(np.diff(g, axis=0), axis=2).mean(1)
        cols = np.linalg.norm(np.diff(g, axis=1), axis=2).mean(0)
        self.v = np.concatenate([[0], np.cumsum(rows)])
        self.u = np.concatenate([[0], np.cumsum(cols)])
        self.length, self.width = self.v[-1], self.u[-1]
        self.v, self.u = self.v/self.length, self.u/self.width
        self.box = None

    def sample(self, height, width, margin):
        """Positions and normals for every texel, clamped into the margin."""
        y = np.clip((np.arange(height) + .5 - margin)/(height - 2*margin), 0, 1)
        x = np.clip((np.arange(width) + .5 - margin)/(width - 2*margin), 0, 1)
        g = self.grid.astype("f4")
        dv = np.gradient(g, self.v, axis=0)
        du = np.gradient(g, self.u, axis=1)
        n = unit(np.cross(du, dv)).astype("f4")
        if self.inside is not None and np.sum(n*(self.grid - self.inside)) < 0:
            n = -n
        i = np.clip(np.searchsorted(self.v, y, side="right") - 1, 0, len(self.v) - 2)
        j = np.clip(np.searchsorted(self.u, x, side="right") - 1, 0, len(self.u) - 2)
        s = ((y - self.v[i])/(self.v[i+1] - self.v[i]))[:, None, None].astype("f4")
        t = ((x - self.u[j])/(self.u[j+1] - self.u[j]))[None, :, None].astype("f4")

        def lerp(a):
            top = a[i][:, j]*(1 - t) + a[i][:, j+1]*t
            low = a[i+1][:, j]*(1 - t) + a[i+1][:, j+1]*t
            return top*(1 - s) + low*s
        return lerp(g), lerp(n)


class Atlas:
    MARGIN = 6

    def __init__(self):
        self.charts = []

    def add(self, tag, grid, density=1., inside=None):
        """inside: a point within the solid (or one per row) that orients the normals.
        Returns provisional UVs. The chart number rides in the integer part
        so booleans can interpolate UVs before the atlas is packed."""
        c = Chart(tag, grid, density, inside)
        self.charts.append(c)
        u, v = np.meshgrid(c.u, c.v)
        return np.dstack([u + 2*(len(self.charts) - 1), v])

    def pack(self, size):
        m = 2*self.MARGIN

        def attempt(scale):
            boxes = []
            for k, c in enumerate(self.charts):
                w, h = int(c.width*c.density*scale) + m, int(c.length*c.density*scale) + m
                boxes.append((k, max(w, m + 4), max(h, m + 4)))
            shelves, y, out = [], 0, {}
            for k, w, h in sorted(boxes, key=lambda b: (-b[2], -b[1])):
                if w > size:
                    return None
                for shelf in shelves:
                    if shelf[1] + w <= size and h <= shelf[2]:
                        out[k] = shelf[1], shelf[0], w, h
                        shelf[1] += w
                        break
                else:
                    if y + h > size:
                        return None
                    out[k] = 0, y, w, h
                    shelves.append([y, w, h])
                    y += h
            return out
        lo, hi = 10., 2000.
        for _ in range(24):
            mid = (lo + hi)/2
            lo, hi = (mid, hi) if attempt(mid) else (lo, mid)
        self.size, self.scale = size, lo
        for k, box in attempt(lo).items():
            self.charts[k].box = box
        return lo

    def place(self, uv):
        """Provisional chart UVs to glTF texture coordinates (v down)."""
        k = np.clip(np.floor(uv[..., 0]/2 + 1e-5).astype(int), 0, len(self.charts) - 1)
        box = A([c.box for c in self.charts], float)[k]
        u, m = np.clip(uv[..., 0] - 2*k, 0, 1), self.MARGIN
        v = np.clip(uv[..., 1], 0, 1)
        return np.stack([box[..., 0] + m + u*(box[..., 2] - 2*m),
                         box[..., 1] + m + v*(box[..., 3] - 2*m)], -1)/self.size


# ----------------------------------------------------------------- geometry
SKIN = {}


def solid(verts, faces, mat, uvs=None, angle=38, fix=True):
    """Mesh object from faces. uvs is one row of (u, v) per face corner."""
    me = bpy.data.meshes.new("m")
    me.from_pydata(np.asarray(verts, float).tolist(), [], [tuple(map(int, f)) for f in faces])
    layer = me.uv_layers.new(name=UV)
    if uvs is not None:
        layer.data.foreach_set("uv", np.asarray(uvs, "f4").ravel())
    mats = [mat] if isinstance(mat, str) else mat[0]
    for m in mats:
        me.materials.append(bpy.data.materials[m])
    if not isinstance(mat, str):
        me.polygons.foreach_set("material_index", mat[1])
    ob = bpy.data.objects.new("m", me)
    bpy.context.collection.objects.link(ob)
    if fix:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(angle))
    return ob


def loft(rings, mat, caps=(True, True), charts=None, cap_mat=None, angle=38, loop=True):
    """Skin a stack of rings. charts: [(first column, last column, uv grid)]."""
    r = np.asarray(rings, float)
    m, n, _ = r.shape
    faces, uvs, slots = [], [], []
    span = n if loop else n - 1
    for j in range(span):
        chart = next(((a, g) for a, b, g in charts or [] if a <= j < b), None)
        for i in range(m - 1):
            k = (j + 1) % n
            faces.append((i*n + j, i*n + k, (i+1)*n + k, (i+1)*n + j))
            slots.append(0)
            if chart:
                a, g = chart
                uvs += [g[i, j-a], g[i, j-a+1], g[i+1, j-a+1], g[i+1, j-a]]
            else:
                uvs += [(0, 0)]*4
    for at, on in zip((0, m - 1), caps):
        if on and loop:
            faces.append([at*n + j for j in range(n)])
            slots.append(1 if cap_mat else 0)
            if charts and not cap_mat:
                a, _, g = charts[0]
                uvs += [g[0 if at == 0 else -1, 0]]*n
            else:
                uvs += [(0, 0)]*n
    mats = [mat] + ([cap_mat] if cap_mat else [])
    return solid(r.reshape(-1, 3), faces, (mats, slots), uvs, angle, fix=loop)


def lathe(profile, origin, axis, mat, seg=24, angle=38, closed=False):
    """Revolve (distance, radius) pairs. closed joins the profile into a ring."""
    axis = unit(axis)
    u = unit(np.cross(axis, (0, 0, 1) if abs(axis[2]) < .9 else (0, 1, 0)))
    v = np.cross(axis, u)
    t = np.arange(seg)*2*np.pi/seg
    ray = np.outer(np.cos(t), u) + np.outer(np.sin(t), v)
    rows = [A(origin) + axis*d + ray*max(r, 1e-4) for d, r in profile]
    if closed:
        n = seg
        faces = [(i*n + j, i*n + (j+1) % n, ((i+1) % len(rows))*n + (j+1) % n, ((i+1) % len(rows))*n + j)
                 for i in range(len(rows)) for j in range(n)]
        return solid(np.vstack(rows), faces, mat, angle=angle)
    return loft(rows, mat, angle=angle)


def tube(points, radius, mat, seg=10, angle=38):
    p = np.asarray(points, float)
    r = np.broadcast_to(radius, len(p))
    t = unit(np.gradient(p, axis=0))
    side = unit(np.cross(t[0], (0, 0, 1) if abs(t[0][2]) < .9 else (0, 1, 0)))
    a = np.arange(seg)*2*np.pi/seg
    rows = []
    for c, d, k in zip(p, t, r):
        side = unit(side - np.dot(side, d)*d)
        up = np.cross(d, side)
        rows.append(c + k*(np.outer(np.cos(a), side) + np.outer(np.sin(a), up)))
    return loft(rows, mat, angle=angle)


def box(size, at, mat, turn=None, bevel=0.):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    s = A(size)
    for v in bm.verts:
        v.co = Vector(A(v.co)*s)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", profile=.6)
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    v = np.empty(len(me.vertices)*3)
    me.vertices.foreach_get("co", v)
    v = v.reshape(-1, 3) @ (np.eye(3) if turn is None else A(turn)).T + A(at)
    faces = [p.vertices[:] for p in me.polygons]
    bpy.data.meshes.remove(me)
    return solid(v, faces, mat, angle=50 if bevel else 30)


AXES = {"xy": (0, 1, 2), "xz": (0, 2, 1), "yz": (1, 2, 0)}


def prism(poly, plane, lo, hi, mat, angle=30):
    """Extrude a 2D polygon along the axis normal to its plane."""
    a, b, c = AXES[plane]
    p = np.asarray(poly, float)
    rows = np.zeros((2, len(p), 3))
    rows[:, :, a], rows[:, :, b] = p[:, 0], p[:, 1]
    rows[0, :, c], rows[1, :, c] = lo, hi
    return loft(rows, mat, angle=angle)


def ribbon(points, normals, width, thick, mat, sink=.004):
    """Flat strip that follows a surface: canopy frames, sills, straps."""
    p, n = np.asarray(points, float), unit(normals)
    t = unit(np.gradient(p, axis=0))
    side = unit(np.cross(t, n))
    w = np.broadcast_to(width, len(p))[:, None]/2
    e = np.minimum(w*.25, thick*.8)
    rows = np.stack([p - side*w - n*sink, p + side*w - n*sink, p + side*w + n*(thick - e*.6),
                     p + side*(w - e) + n*thick, p - side*(w - e) + n*thick,
                     p - side*w + n*(thick - e*.6)], 1)
    return loft(rows, mat, angle=50)


def blister(at, length, width, height, mat, normal=(0, 0, 1), along=(1, 0, 0), blunt=.35, seg=14):
    """Teardrop fairing sitting on a surface. blunt is where it is widest."""
    f = frame(along, normal)
    s = spread(0, 1, 13, 1)
    r = np.sqrt(np.clip(np.where(s < blunt, 1 - ((blunt - s)/blunt)**2,
                                 (1 - np.clip((s - blunt)/(1 - blunt), 0, 1)**1.7)**2), 0, 1))
    a = np.arange(seg)*2*np.pi/seg
    rows = [A(at) + (f @ np.stack([np.full(seg, (k - .5)*length), np.cos(a)*width/2*max(q, .012),
                                   np.sin(a)*height*max(q, .012)])).T for k, q in zip(s, r)]
    return loft(rows, mat)


def move(ob, matrix=None, shift=(0, 0, 0), about=(0, 0, 0)):
    m = Matrix(np.eye(3) if matrix is None else np.asarray(matrix))
    ob.data.transform(Matrix.Translation(Vector(about) + Vector(shift)) @ m.to_4x4()
                      @ Matrix.Translation(-Vector(about)))
    return ob


def mirror(ob):
    """Copy across the centreline."""
    me = ob.data.copy()
    me.transform(Matrix.Scale(-1, 4, (0, 1, 0)))
    me.flip_normals()
    new = bpy.data.objects.new("m", me)
    bpy.context.collection.objects.link(new)
    return new


def copy(ob):
    new = bpy.data.objects.new("m", ob.data.copy())
    bpy.context.collection.objects.link(new)
    return new


def bvh(ob):
    me = ob.data
    v = np.empty(len(me.vertices)*3)
    me.vertices.foreach_get("co", v)
    return BVHTree.FromPolygons(v.reshape(-1, 3).tolist(), [p.vertices[:] for p in me.polygons])


def cast(tree, origin, direction, reach=40):
    """Surface point and outward normal seen by a ray, or the nearest point."""
    d = unit(direction)
    p, n, *_ = tree.ray_cast(Vector(origin), Vector(d), reach)
    if p is None:
        p, n, *_ = tree.find_nearest(Vector(A(origin) + d*min(reach, 10)))
    n = A(n)
    return A(p), n if np.dot(n, d) < 0 else -n


def remember(ob):
    """Keep the smooth normals of a skin so cuts cannot dent its shading."""
    me = ob.data
    me.calc_loop_triangles()
    co = np.empty(len(me.vertices)*3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    n = np.empty(len(me.loops)*3)
    me.corner_normals.foreach_get("vector", n)
    n = n.reshape(-1, 3)
    vi = A([t.vertices[:] for t in me.loop_triangles])
    li = A([t.loops[:] for t in me.loop_triangles])
    SKIN[ob] = BVHTree.FromPolygons(co.tolist(), vi.tolist()), co[vi], n[li]
    return ob


def boolean(ob, tool, op="DIFFERENCE"):
    """Cut in place. The tool survives, so it can be reused."""
    before = len(ob.data.polygons)
    for solver in ("MANIFOLD", "EXACT"):
        mod = ob.modifiers.new("b", "BOOLEAN")
        mod.object, mod.operation, mod.solver = tool, op, solver
        mod.material_mode = "TRANSFER"
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear()
        if len(me.polygons) and (len(me.polygons) != before or op != "DIFFERENCE"):
            break
    else:
        print("  ! boolean changed nothing", op, before, len(me.polygons))
    ob.data = me
    return ob


def heal(ob, source, names):
    """Re-apply the remembered normals to the skin faces of a cut mesh."""
    tree, tris, norms = SKIN[source]
    me = ob.data
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(38))
    out = np.empty(len(me.loops)*3)
    me.corner_normals.foreach_get("vector", out)
    out = out.reshape(-1, 3)
    skins = {i for i, m in enumerate(me.materials) if m and m.name in names}
    for p in me.polygons:
        if p.material_index not in skins:
            continue
        mid = A(p.center)
        for li in p.loop_indices:
            co = A(me.vertices[me.loops[li].vertex_index].co)
            hit = tree.find_nearest(Vector(co + (mid - co)*.03))
            if hit[0] is None or hit[3] > .02:
                continue
            a, b, c = tris[hit[2]]
            q = A(hit[0])
            m = np.stack([b - a, c - a], 1)
            w, *_ = np.linalg.lstsq(m, q - a, rcond=None)
            n = unit(norms[hit[2]].T @ A([1 - w.sum(), *w]))
            if np.dot(n, A(p.normal)) > .3:
                out[li] = n
    me.normals_split_custom_set(out.tolist())
    return ob


def patch(tree, poly, plane, side, mat, thick=.018, off=.001, step=.09):
    """Panel fitted to a skin: gear doors, hatches, painted-on light strips."""
    a, b, c = AXES[plane]
    bm = bmesh.new()
    p = np.asarray(poly, float)
    bm.faces.new([bm.verts.new((x, y, 0)) for x, y in p])
    for k in (0, 1):
        lo, hi = p[:, k].min(), p[:, k].max()
        for at in np.linspace(lo, hi, max(2, int((hi - lo)/step) + 1))[1:-1]:
            no = Vector((1, 0, 0) if k == 0 else (0, 1, 0))
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                                   plane_co=no*at, plane_no=no, dist=1e-6)
    bm.verts.index_update()
    outer, inner = [], []
    for v in bm.verts:
        o = np.zeros(3)
        o[a], o[b], o[c] = v.co.x, v.co.y, side*12
        d = np.zeros(3)
        d[c] = -side
        q, n = cast(tree, o, d)
        outer.append(q + n*off)
        inner.append(q + n*(off - thick))
    m = len(outer)
    faces, slots = [], []
    for f in bm.faces:
        i = [v.index for v in f.verts]
        faces += [i, [j + m for j in reversed(i)]]
    for e in bm.edges:
        if len(e.link_faces) == 1:
            i, j = (v.index for v in e.verts)
            faces.append([i, j, j + m, i + m])
    bm.free()
    return solid(outer + inner, faces, mat)


# --------------------------------------------------------------- airframe parts
def ring(w, top, low, mid, nu=2., nl=2., k=12):
    """Fuselage section: superellipse halves about the widest line.
    Starts at the belly and runs up the starboard side."""
    t = np.linspace(-np.pi/2, 3*np.pi/2, 4*k, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    n = np.where(s >= 0, nu, nl)
    y = w*np.sign(c)*np.abs(c)**(2/n)
    z = mid + np.where(s >= 0, (top - mid)*np.abs(s)**(2/n), (low - mid)*np.abs(s)**(2/n))
    return np.stack([y, z], 1)


class Body:
    """Fuselage or nacelle lofted through (x, width, top, bottom, mid, nu, nl)."""

    def __init__(self, atlas, tag, keys, mat, n=70, k=12, y=0., density=1., cap_mat=None, xs=None):
        self.keys, self.y, self.k = keys, y, k
        lo, hi = keys[0][0], keys[-1][0]
        self.xs = np.unique(np.concatenate([np.linspace(lo, hi, n), [q[0] for q in keys], xs if xs is not None else []]))
        self.xs = self.xs[np.concatenate([[True], np.diff(self.xs) > 1e-3])]
        rings = A([self.ring(x) for x in self.xs])
        closed = np.concatenate([rings, rings[:, :1]], 1)
        uv = atlas.add(tag, closed, density, rings.mean(1, keepdims=True))
        self.ob = loft(rings, mat, charts=[(0, 4*k, uv)], cap_mat=cap_mat)
        remember(self.ob)
        self.tree = bvh(self.ob)

    def ring(self, x, k=None):
        w, top, low, mid, nu, nl = curve(self.keys, x)[0]
        s = ring(w, top, low, mid, nu, nl, k or self.k)
        return np.column_stack([np.full(len(s), x), s[:, 0] + self.y, s[:, 1]])

    def width(self, x, z):
        """Half width at height z."""
        w, top, low, mid, nu, nl = curve(self.keys, x)[0]
        edge, n = (top, nu) if z >= mid else (low, nl)
        return w*max(0, 1 - min(1, abs((z - mid)/(edge - mid)))**n)**(1/n)

    def top(self, x, y=0.):
        w, top, low, mid, nu, nl = curve(self.keys, x)[0]
        return mid + (top - mid)*max(0, 1 - min(1, abs((y - self.y)/w))**nu)**(1/nu)

    def bottom(self, x):
        return curve(self.keys, x)[0][2]


def airfoil(s, side):
    """Half thickness at chord fraction s for a unit-thickness foil."""
    s = np.clip(s, 0, 1)
    t = 5*(.2969*np.sqrt(s) - .126*s - .3516*s**2 + .2843*s**3 - .1036*s**4)
    return t*(1.12 if side > 0 else .88)


class Foil:
    """Wing, tailplane or fin through (span, leading x, trailing x, offset, thickness).

    axis 'y' spans sideways with offset in z; axis 'z' spans upwards with offset in y.
    """

    def __init__(self, atlas, tag, keys, mat, axis="y", side=1, n=34, k=22, ease=2, density=(1., 1.),
                 at=None, sharp=.003):
        self.keys, self.axis, self.side = keys, axis, side
        self.t = np.asarray(at, float) if at is not None else spread(keys[0][0], keys[-1][0], n, ease)
        s = (1 - np.cos(np.linspace(0, np.pi, k)))/2
        s = .5*s + .5*np.linspace(0, 1, k)**1.5
        self.s = s
        rows = []
        for t in self.t:
            up, lo = self.surface(t, s[::-1], 1, sharp), self.surface(t, s[1:], -1, sharp)
            rows.append(np.vstack([up, lo]))
        rows = A(rows)
        core = rows.mean(1, keepdims=True)
        a = atlas.add(tag + " upper", rows[:, :k], density[0], core)
        b = atlas.add(tag + " lower", rows[:, k-1:], density[1], core)
        self.ob = loft(rows, mat, charts=[(0, k-1, a), (k-1, 2*k-2, b), (2*k-2, 2*k-1, a[:, [0, 0]])])
        remember(self.ob)
        self.tree = bvh(self.ob)

    def spec(self, t):
        return curve(self.keys, t)[0]

    def place(self, x, t, h):
        """Chord position, span and height to 3D, honouring the span axis."""
        x, h = np.broadcast_arrays(np.asarray(x, float), h)
        t = np.broadcast_to(t, x.shape)
        return np.stack([x, t*self.side, h] if self.axis == "y" else [x, h, t], -1)

    def surface(self, t, s, side, sharp=.003):
        lead, trail, off, thick = self.spec(t)
        c = trail - lead
        h = side*(airfoil(s, side)*thick*c + sharp*s*.5)
        return self.place(lead + c*np.asarray(s), t, off + h)

    def x(self, t, s):
        lead, trail, *_ = self.spec(t)
        return lead + (trail - lead)*s

    def half(self, t, s):
        lead, trail, _, thick = self.spec(t)
        return float(airfoil(s, 1)*thick*(trail - lead))

    def hinge(self, t, x):
        """Point on the camber line at chordwise x."""
        lead, trail, off, thick = self.spec(t)
        s = (x - lead)/(trail - lead)
        h = (airfoil(s, 1) - airfoil(s, -1))/2*thick*(trail - lead)
        return self.place(x, t, off + h), float((airfoil(s, 1) + airfoil(s, -1))/2*thick*(trail - lead))

    def slab(self, spans, mat, gap=0., big=.35, reach=.5):
        """Tool covering everything aft of a hinge line, with a round nose.
        spans: [(t, x of hinge)] at both ends."""
        rows = []
        for e, (t, x) in zip((-1, 1), spans):
            p, r = self.hinge(t, x)
            r = r*1.03 + gap
            a = np.linspace(np.pi/2, 3*np.pi/2, 13)
            off = p[2] if self.axis == "y" else p[1]
            end = self.x(t, 1) + reach
            q = [(end, off + big), (x, off + big)] + [(x + r*math.cos(i), off + r*math.sin(i)) for i in a] \
                + [(x, off - big), (end, off - big)]
            rows.append(self.place(A(q)[:, 0], t + e*gap, A(q)[:, 1]))
        return loft(rows, mat)

    def plank(self, t0, t1, x0, x1, mat, big=.6):
        """Square-ended tool, for horn balances."""
        rows = [self.place(A([x0, x1, x1, x0]), t, A([big, big, -big, -big])
                           + self.spec(t)[2]) for t in (t0, t1)]
        return loft(rows, mat)


def flapper(foil, spans, skin, core, gap=.011, horn=None, clear=None):
    """Split a control surface off a foil. Returns (object, hinge start, hinge end).
    horn: (t0, t1, x) adds a balance ahead of the hinge. clear: wider spans to remove."""
    wide, tight = foil.slab(clear or spans, core, gap), foil.slab(spans, core)
    piece = copy(foil.ob)
    boolean(piece, tight, "INTERSECT")
    if horn:
        t0, t1, x = horn
        extra = copy(foil.ob)
        boolean(extra, foil.plank(t0, t1, x, foil.x(t0, 1) + 1, core), "INTERSECT")
        boolean(piece, extra, "UNION")
        boolean(foil.ob, foil.plank(t0 - gap, t1 + gap, x - gap, foil.x(t0, 1) + 1, core))
    boolean(foil.ob, wide)
    heal(piece, foil.ob, [skin])
    return piece, foil.hinge(*spans[0])[0], foil.hinge(*spans[1])[0]


# ----------------------------------------------------------------- the model
TO_GLTF = A([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)


class Model:
    def __init__(self, name, origin):
        self.name, self.origin = name, A(origin, float)
        self.nodes, self.tris, self.clips = {}, {}, []
        self.node(name, None, (0, 0, 0))

    def node(self, name, parent="", at=None, axis=None, up=(0, 0, 1), **extras):
        """Pivot at a point. With axis, local +X lies along it."""
        parent = self.name if parent == "" else parent
        m = np.eye(4)
        if axis is not None:
            m[:3, :3] = frame(axis, up)
        m[:3, 3] = A(at, float) - self.origin if parent is not None else 0
        self.nodes[name] = dict(parent=parent, world=m, extras=extras)
        self.tris.setdefault(name, [])
        return name

    def add(self, node, *obs, ao="static"):
        """Freeze objects into a node's triangle soup."""
        for ob in obs:
            me = ob.data
            me.calc_loop_triangles()
            n = len(me.loop_triangles)
            if not n:
                print("  ! empty part in", node)
                continue
            li, pi = np.empty(n*3, int), np.empty(n, int)
            me.loop_triangles.foreach_get("loops", li)
            me.loop_triangles.foreach_get("material_index", pi)
            vi, co = np.empty(len(me.loops), int), np.empty(len(me.vertices)*3)
            me.loops.foreach_get("vertex_index", vi)
            me.vertices.foreach_get("co", co)
            nr = np.empty(len(me.loops)*3)
            me.corner_normals.foreach_get("vector", nr)
            uv = np.zeros(len(me.loops)*2)
            if UV in me.uv_layers:
                me.uv_layers[UV].data.foreach_get("uv", uv)
            names = A([m.name for m in me.materials])
            p = co.reshape(-1, 3)[vi[li]].reshape(-1, 3, 3)
            ok = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 1e-10
            self.tris[node].append(dict(
                p=p[ok], n=nr.reshape(-1, 3)[li].reshape(-1, 3, 3)[ok],
                uv=uv.reshape(-1, 2)[li].reshape(-1, 3, 2)[ok], m=names[pi][ok],
                a=np.ones((ok.sum(), 3)), ao=ao))
            bpy.data.objects.remove(ob)

    def clip(self, name, node, path, times, values):
        """values: 3x3 matrices applied after the rest pose, or local offsets."""
        self.clips.append((name, node, path, times, values))

    # ---- ambient occlusion
    def bake(self, atlas, passes, size=1024, samples=96, reach=1.6):
        """passes: [(targets, occluders)] of ao groups. Textured skins bake to the
        atlas, everything else to vertex colours."""
        for ob in list(bpy.data.objects):      # cutting tools would cast shade
            bpy.data.objects.remove(ob)
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        scene.cycles.device, scene.cycles.samples = "GPU", samples
        world = scene.world or bpy.data.worlds.new("w")
        scene.world = world
        world.light_settings.distance = reach
        image = bpy.data.images.new("ao", size, size, float_buffer=False)
        image.generated_color = (1, 1, 1, 1)
        spare = bpy.data.images.new("spare", 16, 16)
        for name, m in MATERIALS.items():
            mat = bpy.data.materials[name]
            mat.use_nodes = True
            t = mat.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = image if m["tex"] else spare
            mat.node_tree.nodes.active = t
        solids = [t for ts in self.tris.values() for t in ts]
        total = np.ones((size, size))
        for targets, occluders in passes:
            image.pixels.foreach_set(np.ones(size*size*4, "f4"))
            made = []
            for group in sorted(set(targets) | set(occluders)):
                picked = [t for t in solids if t["ao"] == group]
                for tex in (True, False):
                    chosen = [(t, A([MATERIALS[m]["tex"] for m in t["m"]]) == tex) for t in picked]
                    chosen = [(t, k & (A([MATERIALS[m]["alpha"] is None for m in t["m"]]))) for t, k in chosen]
                    chosen = [(t, k) for t, k in chosen if k.any()]
                    if chosen:
                        made.append((self._bakeable(atlas, chosen, tex), chosen, tex, group in targets))
            for tex, target in ((True, "IMAGE_TEXTURES"), (False, "VERTEX_COLORS")):
                bpy.ops.object.select_all(action="DESELECT")
                active = [ob for ob, _, t, on in made if t == tex and on]
                if not active:
                    continue
                for ob in active:
                    ob.select_set(True)
                bpy.context.view_layer.objects.active = active[0]
                scene.render.bake.target = target
                bpy.ops.object.bake(type="AO", margin=3, use_clear=False)
            for ob, chosen, tex, on in made:
                if on and not tex:
                    c = np.empty(len(ob.data.loops)*4, "f4")
                    ob.data.color_attributes["ao"].data.foreach_get("color", c)
                    c, at = c.reshape(-1, 4)[:, 0].reshape(-1, 3), 0
                    for t, keep in chosen:
                        n = keep.sum()
                        t["a"][keep] = c[at:at+n]
                        at += n
                bpy.data.objects.remove(ob)
            px = np.empty(size*size*4, "f4")
            image.pixels.foreach_get(px)
            total = np.minimum(total, px.reshape(size, size, 4)[::-1, :, 0])
        return total

    def _bakeable(self, atlas, chosen, tex):
        p = np.concatenate([t["p"][k] for t, k in chosen]).reshape(-1, 3)
        n = np.concatenate([t["n"][k] for t, k in chosen]).reshape(-1, 3)
        m = np.concatenate([t["m"][k] for t, k in chosen])
        me = bpy.data.meshes.new("bake")
        me.from_pydata(p.tolist(), [], np.arange(len(p)).reshape(-1, 3).tolist())
        names = sorted(set(m))
        for q in names:
            me.materials.append(bpy.data.materials[q])
        me.polygons.foreach_set("material_index", [names.index(q) for q in m])
        uv = me.uv_layers.new(name=UV)
        if tex:
            q = atlas.place(np.concatenate([t["uv"][k] for t, k in chosen]).reshape(-1, 2))
            q[:, 1] = 1 - q[:, 1]
            uv.data.foreach_set("uv", q.astype("f4").ravel())
        attr = me.color_attributes.new("ao", "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = attr
        me.shade_smooth()
        me.normals_split_custom_set(n.tolist())
        ob = bpy.data.objects.new("bake", me)
        bpy.context.collection.objects.link(ob)
        return ob

    # ---- GLB
    def write(self, path, atlas, texture, extras, floor=.38):
        """texture: encoded WebP bytes."""
        blob, views, accessors, meshes, nodes = bytearray(), [], [], [], []

        def view(data, target=None):
            while len(blob) % 4:
                blob.append(0)
            views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data)))
            if target:
                views[-1]["target"] = target
            blob.extend(data)
            return len(views) - 1

        def accessor(a, kind, comp, target=34962, norm=False, bounds=False):
            acc = dict(bufferView=view(a.tobytes(), target), componentType=comp, count=len(a), type=kind)
            if norm:
                acc["normalized"] = True
            if bounds:
                lo, hi = a.min(0), a.max(0)
                acc["min"], acc["max"] = np.atleast_1d(lo).tolist(), np.atleast_1d(hi).tolist()
            accessors.append(acc)
            return len(accessors) - 1

        used = sorted({m for ts in self.tris.values() for t in ts for m in set(t["m"])})
        mats = []
        for name in used:
            m = MATERIALS[name]
            pbr = dict(roughnessFactor=m["rough"], metallicFactor=m["metal"],
                       baseColorFactor=[*np.round(linear(m["color"]), 5).tolist(), m["alpha"] or 1])
            if m["tex"]:
                pbr["baseColorTexture"] = dict(index=0)
            g = dict(name=name, pbrMetallicRoughness=pbr)
            if m["glow"]:
                g["emissiveFactor"] = np.round(linear(m["glow"][0]), 5).tolist()
                if m["glow"][1] != 1:
                    g["extensions"] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=m["glow"][1]))
            if m["alpha"]:
                g["alphaMode"] = "BLEND"
            if m["double"]:
                g["doubleSided"] = True
            mats.append(g)
        names, stats = list(self.nodes), [0, 0]
        for name in names:
            node = self.nodes[name]
            inv = np.linalg.inv(node["world"])
            parent = np.eye(4) if node["parent"] is None else self.nodes[node["parent"]]["world"]
            local = np.linalg.inv(parent) @ node["world"]
            r = TO_GLTF @ local[:3, :3] @ TO_GLTF.T
            q = Matrix(r).to_quaternion()
            out = dict(name=name)
            t = np.round(TO_GLTF @ local[:3, 3], 5)
            if np.abs(t).max() > 0:
                out["translation"] = t.tolist()
            if abs(q.w) < 1 - 1e-9:
                out["rotation"] = [round(v, 7) for v in (q.x, q.y, q.z, q.w)]
            node["rest"] = r, t
            kids = [i for i, c in enumerate(names) if self.nodes[c]["parent"] == name]
            if kids:
                out["children"] = kids
            if node["extras"]:
                out["extras"] = node["extras"]
            prims, ts = [], self.tris[name]
            for mi, mname in enumerate(used):
                pick = [(t, t["m"] == mname) for t in ts]
                pick = [(t, k) for t, k in pick if k.any()]
                if not pick:
                    continue
                spec = MATERIALS[mname]
                p = np.concatenate([t["p"][k] for t, k in pick]).reshape(-1, 3) - self.origin
                n = np.concatenate([t["n"][k] for t, k in pick]).reshape(-1, 3)
                a = np.concatenate([t["a"][k] for t, k in pick]).reshape(-1)
                p = (p @ inv[:3, :3].T + inv[:3, 3]) @ TO_GLTF.T
                n = n @ inv[:3, :3].T @ TO_GLTF.T
                key = np.column_stack([np.round(p*2e4), np.round(unit(n)*60)]).astype("i4")
                uv = None
                if spec["tex"]:
                    uv = atlas.place(np.concatenate([t["uv"][k] for t, k in pick]).reshape(-1, 2))
                    key = np.column_stack([key, np.round(uv*65535)]).astype("i4")
                _, first, idx = np.unique(key, axis=0, return_index=True, return_inverse=True)
                idx = idx.ravel()
                shade = np.bincount(idx, a)/np.bincount(idx)
                attrs = dict(POSITION=accessor(p[first].astype("f4"), "VEC3", 5126, bounds=True))
                q = np.zeros((len(first), 4), "i1")
                q[:, :3] = np.round(unit(n[first])*127)
                attrs["NORMAL"] = accessor(q, "VEC3", 5120, norm=True)
                views[-1]["byteStride"] = 4
                if uv is not None:
                    attrs["TEXCOORD_0"] = accessor(np.round(np.clip(uv[first], 0, 1)*65535).astype("u2"),
                                                   "VEC2", 5123, norm=True)
                elif spec["alpha"] is None and shade.min() < .985:
                    c = np.full((len(first), 4), 255, "u1")
                    c[:, :3] = np.round(255*(floor + (1 - floor)*np.clip(shade, 0, 1)))[:, None]
                    attrs["COLOR_0"] = accessor(c, "VEC4", 5121, norm=True)
                small = len(first) < 65536
                tri = idx.reshape(-1, 3)
                tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
                prims.append(dict(attributes=attrs, material=mi,
                                  indices=accessor(tri.ravel().astype("u2" if small else "u4"), "SCALAR",
                                                   5123 if small else 5125, 34963)))
                stats[0] += len(first)
                stats[1] += len(tri)
            if prims:
                meshes.append(dict(name=name, primitives=prims))
                out["mesh"] = len(meshes) - 1
            nodes.append(out)
        animations = {}
        for clip, node, path_, times, values in self.clips:
            r, t = self.nodes[node]["rest"]
            rows, last = [], None
            for v in values:
                if path_ == "rotation":
                    q = Matrix(r @ TO_GLTF @ np.asarray(v) @ TO_GLTF.T).to_quaternion()
                    q = A([q.x, q.y, q.z, q.w])
                    if last is not None and np.dot(q, last) < 0:
                        q = -q
                    rows.append(q)
                    last = q
                else:
                    rows.append(t + r @ TO_GLTF @ A(v, float))
            anim = animations.setdefault(clip, dict(name=clip, channels=[], samplers=[]))
            anim["samplers"].append(dict(
                input=accessor(A(times, "f4"), "SCALAR", 5126, None, bounds=True),
                output=accessor(A(rows, "f4"), "VEC4" if path_ == "rotation" else "VEC3", 5126, None)))
            anim["channels"].append(dict(sampler=len(anim["samplers"]) - 1,
                                         target=dict(node=names.index(node), path=path_)))
        img = view(texture)
        doc = dict(
            asset=dict(version="2.0", generator="Silicon Wars / tools/fighters"),
            extensionsUsed=["EXT_texture_webp", "KHR_materials_emissive_strength", "KHR_mesh_quantization"],
            extensionsRequired=["EXT_texture_webp", "KHR_mesh_quantization"],
            scene=0, scenes=[dict(name=self.name, nodes=[0], extras=extras)], nodes=nodes, meshes=meshes,
            materials=mats, images=[dict(name="Livery", bufferView=img, mimeType="image/webp")],
            samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
            textures=[dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=0)))],
            accessors=accessors, bufferViews=views)
        if animations:
            doc["animations"] = list(animations.values())
        while len(blob) % 4:
            blob.append(0)
        doc["buffers"] = [dict(byteLength=len(blob))]
        head = json.dumps(doc, separators=(",", ":")).encode()
        head += b" "*(-len(head) % 4)
        Path(path).write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(blob))
                               + struct.pack("<II", len(head), 0x4E4F534A) + head
                               + struct.pack("<II", len(blob), 0x004E4942) + blob)
        print(f"  {Path(path).name}: {stats[0]:,} vertices, {stats[1]:,} triangles, "
              f"{len(nodes)} nodes, {Path(path).stat().st_size/1e6:.2f} MB")
