"""Shared shapes and paint for the enemy fleet, on top of tools/fighters/kit.py.

x runs aft from the nose, y to starboard, z up. Ships and vehicles sit on z = 0.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fighters"))
import paint as pt  # noqa: E402
from kit import (A, Atlas, Body, Foil, Model, blister, box, curve, frame, lathe, loft, material, mirror,  # noqa: E402,F401
                 move, prism, ribbon, rot, rounded, spread, tube, unit)
from parts import Canopy, finishes, propeller, tank  # noqa: E402,F401

SLATE, OLIVE, SKY = "#56646e", "#5a6446", "#8d9aa3"
CHARCOAL, GUNMETAL, STEEL = "#33383f", "#59626b", "#74808a"
YELLOW, CRIMSON, WHITE = "#d9a62e", "#ad2a2e", "#eceae2"
WOOD, KEEL = "#b08f63", "#86302f"


def materials():
    finishes(.5, .14)
    material("Slate", SLATE, .5, .2)
    material("Olive", OLIVE, .55, .14)
    material("Charcoal", CHARCOAL, .5, .3)
    material("Plate", STEEL, .46, .32)
    material("Sky", SKY, .52, .14)
    material("Yellow", YELLOW, .42, .14)
    material("Crimson", CRIMSON, .4, .16)
    material("White", WHITE, .46, .06)
    material("Bag", "#c8b48c", .8)
    material("Wood", WOOD, .74)
    material("Gold", "#d3a23a", .32, .75)
    material("Keel", KEEL, .6, .1)
    material("Copper", "#9a6440", .4, .6)
    material("Concrete", "#8f948f", .88)
    material("Brick", "#8c4634", .85)
    material("Plaster", "#d8d4c6", .8)
    material("Tile", "#3f4d5a", .55, .2)
    material("Glasshouse", "#9fd6ea", .08, .1, alpha=.42, double=True)
    material("Window", "#22323c", .15, .5, glow=("#7fc6dc", .10))
    material("Core red", "#ff4a36", .2, glow=("#ff2a1c", 3.2))
    material("Core amber", "#ffa640", .2, glow=("#ff8a1e", 3.))
    material("Core cyan", "#7ff0ff", .2, glow=("#2fdcff", 2.4))


# ------------------------------------------------------------------------- paint
def facets(p, scale, seed=0):
    """Noise that is linear inside each tetrahedron, so its contours are straight-edged splinters."""
    table = np.random.default_rng(seed).uniform(-1, 1, 4096).astype("f4")
    q = p*scale + 100.37
    i = np.floor(q).astype("i4")
    f = (q - i).astype("f4")
    order = np.argsort(-f, axis=-1)
    s = np.take_along_axis(f, order, -1)
    at = lambda k: table[(k[..., 0]*73856093 ^ k[..., 1]*19349663 ^ k[..., 2]*83492791) & 4095]
    a = i.copy()
    v = [at(a)]
    for n in range(3):
        a = a + (np.arange(3) == order[..., n:n+1])
        v.append(at(a))
    return v[0]*(1 - s[..., 0]) + v[1]*(s[..., 0] - s[..., 1]) + v[2]*(s[..., 1] - s[..., 2]) + v[3]*s[..., 2]


def camo(p, base, *tones, scale=.5, stretch=(.62, 1, 1), seed=3, keep=1.):
    """Splinter camouflage: a base colour with one shard pattern per extra tone."""
    p.fill(base, np.broadcast_to(np.asarray(keep, "f4"), p.x.shape))
    q = p.p*A(stretch)
    for k, tone in enumerate(tones):
        n = facets(q, scale, seed + k*7) - (.06 if k == 0 else .3)
        p.fill(tone, p.over(n/scale*.45)*keep)


def roundel(p, plane, at, r, keep=1., ring=.13):
    a, b = pt.PLANES[plane]
    d = np.hypot(p.p[..., a] - at[0], p.p[..., b] - at[1])
    p.fill(WHITE, p.over(r - d)*keep)
    p.fill(CRIMSON, p.over(r*(1 - ring) - d)*keep)


def sides(p, string, x, z, height, y=0., color=WHITE):
    """Lettering on both flanks, reading forwards on each."""
    im = pt.text(string)
    for s in (-1, 1):
        p.decal(im, (x, y, z), (-1, 0, 0) if s > 0 else (1, 0, 0), (0, 0, 1), height, color, (0, s, 0))


def ribs(p, axis, positions, width=.012, dark=.5, keep=1.):
    """Panel lines at fixed stations along an axis."""
    c = p.p[..., axis]
    w = max(width, p.texel*1.2)
    for at in positions:
        p.shade *= 1 - (1 - dark)*np.clip((w/2 - np.abs(c - at))/p.texel + .5, 0, 1)*keep


def hazard(p, mask, pitch):
    """Yellow and black diagonal stripes."""
    p.fill(YELLOW, mask)
    d = (p.x + p.y + p.z) % pitch
    p.fill("#25282c", mask*p.over(np.minimum(d, pitch*.5 - d)))


# ------------------------------------------------------------------------- ships
def ship(atlas, tag, stations, y=0., n=64, k=9, density=1., deck=1., rake=.3):
    """Hull skin and planked deck. stations: (x, deck half beam, waterline half beam, deck height,
    keel depth, keel half width)."""
    xs = np.linspace(stations[0][0], stations[-1][0], n)
    t = np.linspace(0, 1, k)
    rows = []
    for x in xs:
        b, w, top, low, foot = curve(stations, x)[0]
        up = np.stack([b + (w - b)*np.sin(t*np.pi/2)**.8, top*(1 - t)], 1)
        down = np.stack([w*np.cos(t*np.pi/2)**.55*(1 - t*.0) + foot*t, low*np.sin(t*np.pi/2)**1.25], 1)[1:]
        side = np.vstack([up, down])
        across = np.linspace(-b, b, 5)[1:-1]
        loop = np.vstack([side, (side*(-1, 1))[::-1], np.stack([across, np.full(3, top)], 1)])
        bow = max(0, 1 - (x - xs[0])/(xs[-1] - xs[0])*5)**2
        rows.append(np.column_stack([x - rake*bow*(loop[:, 1] - stations[0][3]*.4), y + loop[:, 0], loop[:, 1]]))
    rows = A(rows)
    m = rows.shape[1] - 3
    inside = np.stack([xs, np.full(n, y), np.full(n, .3)], 1)[:, None]
    skin = atlas.add(tag, rows[:, :m], density, inside)
    top = atlas.add(tag + " deck", np.concatenate([rows[:, m-1:], rows[:, :1]], 1), deck, inside - (0, 0, 3))
    return loft(rows, "Livery", charts=[(0, m-1, skin), (m-1, m+3, top)], cap_mat="Slate", angle=52)


def deck(p, plank=.32, color=WOOD):
    """Caulked planks along x with staggered butts."""
    p.fill(color)
    lane = np.floor(p.y/plank)
    tone = np.random.default_rng(5).uniform(-1, 1, 512)
    butt = np.floor((p.x + lane*3.7)/6)
    p.color *= (1 + .07*tone[((lane*31 + butt*17) % 512).astype(int)])[..., None]
    edge = np.abs((p.y/plank) % 1 - .5)*plank
    p.shade *= 1 - .3*np.clip((edge - plank*.5 + p.texel)/p.texel, 0, 1)


def octagon(rx, ry, cut=.42):
    c = min(rx, ry)*cut
    return [(-rx, -ry + c), (-rx + c, -ry), (rx - c, -ry), (rx, -ry + c), (rx, ry - c), (rx - c, ry), (-rx + c, ry), (-rx, ry - c)]


def shift(poly, x, y):
    return [(a + x, b + y) for a, b in poly]


def turret(model, name, at, size, barrels, facing=-1, caliber=.12, elev=6, stripe=True, mat="Plate", parent="", bags=True,
           reach=1.5):
    """Gun house that a game can traverse: node role 'turret', facing -1 forward or 1 aft."""
    x, y, z = at
    L, W, H = size
    model.node(name, parent, at, role="turret", facing=facing)
    f = -facing
    side = [(-.52, 0), (.50, 0), (.50, .80), (.40, 1.), (-.12, 1.), (-.56, .42)]
    rows = []
    for w, k in ((-1, .80), (-.72, 1.), (.72, 1.), (1, .80)):
        rows.append([(x + f*(a if k == 1 or a > 0 else a*.86)*L, y + w*W/2, z + b*H*(1 if k == 1 else .86)) for a, b in side])
    model.add(name, loft(rows, mat, angle=25),
              lathe([(-H*.35, W*.44), (.02, W*.44), (.02, .02)], at, (0, 0, 1), mat, 22))
    if stripe:
        model.add(name, box((L*.2, W*.74, .06*H), (x + f*.12*L, y, z + H*1.005), "Yellow"))
    model.add(name, box((L*.12, W*1.12, H*.16), (x + f*.32*L, y, z + H*.74), "Charcoal", bevel=.02*L))
    e = np.radians(elev)
    aim = A([-f*np.cos(e), 0, np.sin(e)])
    for k in range(barrels):
        b = (k - (barrels - 1)/2)*W*(.62/max(barrels - 1, 1) if barrels > 1 else 0)
        p = A([x - f*.40*L, y + b, z + H*.46])
        if bags:
            model.add(name, lathe([(-.05*L, caliber*2.3), (.10*L, caliber*2.3), (.24*L, caliber*1.35)], p, aim, "Bag", 12))
        else:
            model.add(name, lathe([(-.05*L, caliber*2.2), (.12*L, caliber*2.2), (.2*L, caliber*1.2)], p, aim, "Charcoal", 12))
        q = p + aim*L*reach
        model.add(name, tube([p, p + aim*L*reach*.5, q], [caliber*1.25, caliber*1.05, caliber*.85], "Gunmetal", 12),
                  lathe([(0, caliber*.8), (.0, caliber*1.2), (caliber*2.4, caliber*1.2), (caliber*2.4, caliber*.8)], q - aim*caliber*2.4, aim, "Gunmetal", 12),
                  lathe([(0, caliber*.62), (.01, .001)], q + aim*.004, aim, "Dark", 10))
    return name


def flak(model, node, at, size, face, barrels=2, elev=38, mat="Slate"):
    """Small fixed anti-aircraft mount pointing along face = (x, y)."""
    x, y, z = at
    d = unit((*face, 0))
    side = A([-d[1], d[0], 0])
    e = np.radians(elev)
    aim = d*np.cos(e) + A([0, 0, np.sin(e)])
    turn = np.stack([d, side, A([0, 0, 1])], 1)
    model.add(node, lathe([(0, size*.62), (size*.34, size*.62), (size*.34, .02)], at, (0, 0, 1), "Plate", 14),
              box((size*.8, size*.92, size*.6), A(at) + (0, 0, size*.6), mat, turn=turn, bevel=size*.14))
    for k in range(barrels):
        b = (k - (barrels - 1)/2)*size*.34
        p = A(at) + (0, 0, size*.72) + side*b + d*size*.2
        model.add(node, tube([p, p + aim*size*1.7], [size*.075, size*.05], "Gunmetal", 7))


def pagoda(model, node, at, tiers, windows="Window", mat="Plate"):
    """Battleship tower mast. tiers: (height, half length, half width, platform overhang, x shift)."""
    x, y, z = at
    for k, (h, rx, ry, over, dx) in enumerate(tiers):
        tone = mat if k % 2 == 0 else "Slate"
        model.add(node, prism(shift(octagon(rx, ry), x + dx, y), "xy", z, z + h, tone))
        if h > .7:
            model.add(node, prism(shift(octagon(rx*1.012, ry*1.012), x + dx, y), "xy", z + h*.52, z + h*.74, windows))
        if over:
            model.add(node, prism(shift(octagon(rx + over, ry + over), x + dx - over*.35, y), "xy", z + h - .1*h, z + h + .02*h, "Slate"),
                      prism(shift(octagon(rx + over, ry + over), x + dx - over*.35, y), "xy", z + h + .02*h, z + h + .16*h, "Plate"))
        z += h
    return z


def funnel(model, node, at, r, height, rake=.24, mat="Slate"):
    x, y, z = at
    top = A([x + height*rake, y, z + height])
    axis = unit(top - A(at))
    model.add(node, lathe([(0, r*1.3), (height*.12, r*1.08), (height*.80, r), (height*.80, r*1.1), (height*.86, r*1.1), (height*.86, r)], at, axis, mat, 22),
              lathe([(height*.86, r*1.01), (height, r*1.06), (height, r*.86), (height*.9, r*.8), (height*.9, .02)], at, axis, "Charcoal", 22),
              tube([A(at) + (r*1.2, 0, 0), A(at) + axis*height*.92 + (r*1.2, 0, 0)], r*.12, "Plate", 6))


def mast(model, node, at, height, r, spread_=.22, yards=((.62, .5), (.82, .34)), mat="Charcoal"):
    """Tripod mast with yardarms."""
    x, y, z = at
    top = A([x, y, z + height])
    s = height*spread_
    model.add(node, tube([at, top], [r, r*.35], mat, 8),
              tube([(x + s, y - s*.55, z), top - (0, 0, height*.36)], r*.7, mat, 7),
              tube([(x + s, y + s*.55, z), top - (0, 0, height*.36)], r*.7, mat, 7))
    for k, w in yards:
        model.add(node, tube([(x, y - w*height*.5, z + height*k), (x, y + w*height*.5, z + height*k)], r*.42, mat, 6))


def truss(model, node, p, q, width, r, bays, up=(0, 0, 1), mat="Charcoal"):
    """Four-chord lattice girder from p to q."""
    p, q = A(p, float), A(q, float)
    f = frame(q - p, up)
    corners = [(f[:, 1]*a + f[:, 2]*b)*width/2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for c in corners:
        model.add(node, tube([p + c, q + c], r, mat, 6))
    for i in range(bays):
        a, b = p + (q - p)*i/bays, p + (q - p)*(i + 1)/bays
        for j in range(4):
            c, d = corners[j], corners[(j + 1) % 4]
            model.add(node, tube([a + (c if i % 2 else d), b + (d if i % 2 else c)], r*.6, mat, 5))


# --------------------------------------------------------------------- aircraft
def radial(model, name, at, r, length, blades, prop, spin, ring="Yellow", cowl="Livery", atlas=None, tag=None, chord=None,
           spinner="Charcoal", aft=.42, parent=""):
    """Radial engine nacelle with a turning propeller. Returns the cowl."""
    x, y, z = at
    keys = [(0, .84), (.03, .94), (.09, 1.), (.22, 1.03), (.46, 1.), (.72, .84), (1., aft)]
    root = model.name
    model.add(root, lathe([(length*.0, r*.86), (length*.028, r*.965), (length*.07, r*1.035), (length*.125, r*1.05), (length*.125, r*.96)], at, (1, 0, 0), ring, 30),
              lathe([(length*.02, r*.85), (length*.14, r*.80), (length*.14, .02)], at, (1, 0, 0), "Dark", 26),
              lathe([(length*.01, r*.02), (length*.012, r*.3), (length*.13, r*.36)], at, (1, 0, 0), "Plate", 16))
    for k in range(9):
        a = 2*np.pi*k/9
        d = A([0, np.cos(a), np.sin(a)])
        model.add(root, tube([A(at) + (length*.075, 0, 0) + d*r*.3, A(at) + (length*.075, 0, 0) + d*r*.78], r*.105, "Gunmetal", 7))
    hub = (x - length*.03, y, z)
    model.node(name, parent, hub, (1, 0, 0), role="prop", spin=spin, radius=prop, blades=blades, tip=YELLOW)
    model.add(name, lathe([(-prop*.13, prop*.012), (-prop*.11, prop*.055), (-prop*.03, prop*.10), (prop*.04, prop*.105), (prop*.04, .01)], hub, (1, 0, 0), spinner, 18), ao="prop")
    propeller(model, name, hub, blades, prop, chord or prop*.2, spin, tip="Yellow", tip_from=.88, root=prop*.13)
    grid = [(length*a, r*b) for a, b in keys]
    if atlas is None:
        return lathe(grid + [(length, .02)], at, (1, 0, 0), cowl, 28)
    return skin(atlas, tag, [(x + a, b, b, -b, 0, 2, 2) for a, b in [(length*.09, r*.99)] + grid[3:]], y, z)


def skin(atlas, tag, keys, y=0., z=0., n=30, k=8, density=1., cap="Charcoal"):
    """Body lofted off the centreline, painted from the atlas."""
    keys = [(q[0], q[1], z + q[2], z + q[3], z + q[4], q[5], q[6]) for q in keys]
    return Body(atlas, tag, keys, "Livery", n=n, k=k, y=y, density=density, cap_mat=cap).ob


def nozzle(model, node, at, r, length, glow="Core amber", mat="Gunmetal"):
    """Jet pipe opening aft with a hot throat."""
    model.add(node, lathe([(0, r), (length*.8, r*.86), (length, r*.8), (length, r*.7), (length*.45, r*.72), (length*.45, .02)], at, (1, 0, 0), mat, 26),
              lathe([(length*.5, r*.70), (length*.52, r*.35), (length*.5, .01)], at, (1, 0, 0), glow, 22))
    for k in range(12):
        a = 2*np.pi*k/12
        d = A([0, np.cos(a), np.sin(a)])
        model.add(node, box((length*.55, r*.05, r*.05), A(at) + (length*.66, 0, 0) + d*r*.87, "Copper", turn=frame((1, 0, 0), d)))


def greenhouse(model, node, rows, frames="Charcoal", width=.05, glass="Glasshouse", ribs_=None, stringers=(.18, .5, .82)):
    """Framed glazing over a loft of open arcs."""
    rows = A(rows, float)
    model.add(node, loft(rows, glass, loop=False), ao="none")
    c = rows.mean(1)
    for i in (range(len(rows)) if ribs_ is None else ribs_):
        model.add(node, ribbon(rows[i], rows[i] - c[i], width, width*.5, frames))
    m = rows.shape[1] - 1
    for s in stringers:
        j = int(round(s*m))
        model.add(node, ribbon(rows[:, j], rows[:, j] - c, width, width*.5, frames))


def arc(x, w, h, z, y=0., a0=0., a1=np.pi, n=17, power=2.2):
    t = np.linspace(a0, a1, n)
    c, s = np.cos(t), np.sin(t)
    return np.stack([np.full(n, x), y + w*np.sign(c)*np.abs(c)**(2/power), z + h*np.sign(s)*np.abs(s)**(2/power)], 1)


def disc(atlas, tag, profile, seg=96, at=(0, 0, 0), density=1.):
    """Painted body of revolution about the vertical. profile: (radius, z) from the underside round to the top."""
    a = np.linspace(0, 2*np.pi, seg + 1)
    rows = A([np.stack([at[0] + max(r, .01)*np.cos(a), at[1] + max(r, .01)*np.sin(a), np.full(seg + 1, at[2] + z)], 1) for r, z in profile])
    core = A(at) + (0, 0, np.mean([z for _, z in profile]))
    uv = atlas.add(tag, rows, density, core)
    return loft(rows[:, :-1], "Livery", charts=[(0, seg, uv)], angle=32)


def eaves(model, node, at, half, top, height, lift=.5, mat="Tile", thick=.16):
    """Hipped castle roof: shallow at the eaves, steep at the ridge, corners swept up."""
    u = np.linspace(-1, 1, 9)[:-1]
    square = np.vstack([np.stack([u, -np.ones(8)], 1), np.stack([np.ones(8), u], 1), np.stack([-u, np.ones(8)], 1), np.stack([-np.ones(8), -u], 1)])
    corner = np.minimum(np.abs(square[:, 0]), np.abs(square[:, 1]))**4
    rows = [np.column_stack([square*half*.96, corner*lift - thick])]
    for t in np.linspace(0, 1, 8):
        r = half + (top - half)*t
        rows.append(np.column_stack([square*r, height*t**1.55 + corner*lift*(1 - t)**2]))
    model.add(node, loft(A(rows) + A(at), mat, angle=50))
    for sx in (-1, 1):
        for sy in (-1, 1):
            line = [A(at) + (sx*(half + (top - half)*t), sy*(half + (top - half)*t), height*t**1.55 + lift*(1 - t)**2 + .05) for t in np.linspace(0, 1, 7)]
            model.add(node, tube(line, .13*half/5, "Charcoal", 6))


def sheet(atlas, tag, grid, density=1.):
    """Painted open surface that always faces up: flight decks, road beds."""
    g = A(grid, float)
    n = g.shape[1] - 1
    ob = loft(g, "Livery", caps=(False, False), charts=[(0, n, atlas.add(tag, g, density, g.mean((0, 1)) - (0, 0, 50)))], loop=False)
    if np.mean([q.normal.z for q in ob.data.polygons]) < 0:
        ob.data.flip_normals()
    return ob
