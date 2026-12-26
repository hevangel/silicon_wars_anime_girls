"""Set pieces: the home carrier and the ground targets of the river raid. No sheets exist for these."""
import numpy as np

import paint as pt
from common import (A, Atlas, Model, STEEL, WHITE, YELLOW, box, camo, disc, flak, funnel, lathe, loft, mast, materials, octagon, pagoda, prism, ribs, rot,
                    roundel, sheet, shift, ship, sides, truss, tube, unit)


def carrier():
    """CVN-88. Deck at z = 10, bow at -X, island to port so the side-on camera sees the launch."""
    materials()
    model, atlas = Model("Carrier", (0, 0, 0)), Atlas()
    root = model.name
    model.add(root, ship(atlas, "hull", [(-66, .3, .1, 7.6, -1.5, .05), (-58, 5.5, 2.2, 7.4, -3, .5), (-44, 10.5, 7.6, 7.2, -3.4, 2), (-20, 12.2, 11.4, 7, -3.4, 5), (25, 12.2, 11.6, 7, -3.4, 5),
                                         (50, 11, 8.6, 7, -3, 3), (62, 8, 4.4, 7, -1.5, 1)], n=80, k=10, rake=.5))
    d = [(-66, -8.5), (-66, 8.5), (-58, 11), (-30, 13.6), (30, 13.6), (52, 12.6), (62, 10.6), (62, -10.6), (52, -12.6), (36, -14.2), (-4, -16.6), (-30, -13.6), (-58, -11)]
    model.add(root, prism(d, "xy", 9.2, 9.94, "Slate"), prism([(a*.985, b*.94) for a, b in d], "xy", 8.4, 9.3, "Charcoal"))
    xs = np.linspace(-66, 62, 40)
    lo = np.interp(xs, [-66, -58, -30, -4, 36, 52, 62], [-8.5, -11, -13.6, -16.6, -14.2, -12.6, -10.6])
    hi = np.interp(xs, [-66, -58, -30, 30, 52, 62], [8.5, 11, 13.6, 13.6, 12.6, 10.6])
    g = A([[(x, a + (b - a)*t, 10.) for t in np.linspace(0, 1, 7)] for x, a, b in zip(xs, lo, hi)])
    model.add(root, sheet(atlas, "flight", g, 1.25))
    # Gallery deck, struts and gun tubs down both sides
    for s in (-1, 1):
        for x in np.arange(-50, 54, 6.5):
            w = np.interp(x, [-58, -44, -20, 25, 50], [5.5, 10.5, 12.2, 12.2, 11])
            model.add(root, tube([(x, s*(w - .3), 5.2), (x, s*(w + 1.6), 8.6)], .16, "Charcoal", 6))
        for x in (-46, -34, 28, 44):
            w = np.interp(x, [-58, -44, -20, 25, 50], [11, 12.6, 13.6, 13.6, 12.6]) + .9
            model.add(root, lathe([(-.8, 1.1), (0, 1.7), (.75, 1.7), (.75, 1.5), (.1, 1.5), (.1, .02)], (x, s*w, 8.5), (0, 0, 1), "Plate", 18))
            flak(model, root, (x, s*w, 8.6), 1.3, (0, s))
        model.add(root, box((92, .35, .22), (-2, s*12.9, 8.6), "Plate"))
    # Island
    y = -13.6
    model.add(root, prism(shift(octagon(8.5, 2.0, .7), 14, y), "xy", 9.9, 13.2, "Plate"), prism(shift(octagon(6.4, 1.8, .7), 13, y), "xy", 13.2, 15.6, "Slate"))
    top = pagoda(model, root, (10.5, y, 15.6), [(1.9, 2.6, 1.6, .5, 0), (1.8, 2.0, 1.4, .5, .1), (1.3, 1.4, 1.1, .3, .2)])
    funnel(model, root, (16.5, y, 14.8), 1.45, 5.0, .12)
    mast(model, root, (12.6, y, top - 1.5), 8.5, .16, .12)
    model.add(root, *[box((4.4, .1, .6), (14 + k*4.6 - 4.6, y + 2.03, 11.9), "Window") for k in range(3)], box((.8, .16, 1.6), (20.5, y + 1.98, 10.9), "Dark"))
    model.node("Radar", "", (12.6, y, top + 4.2), role="radar")
    model.add("Radar", box((.2, 3.6, 1.3), (12.3, y, top + 4.2), "Plate", bevel=.04), box((.6, .5, .5), (12.6, y, top + 4.2), "Charcoal", bevel=.08))
    for k in range(5):
        model.add("Radar", box((.1, .06, 1.35), (12.16, y + (k - 2)*.8, top + 4.2), "Charcoal"))

    def paint(p):
        if p.tag == "flight":
            p.fill("#434a50")
            lane = np.random.default_rng(4).uniform(-1, 1, 512)
            p.color *= (1 + .06*lane[((np.floor(p.y/1.3)*31 + np.floor(p.x/9)*7) % 512).astype(int)])[..., None]
            ribs(p, 0, np.arange(-63, 62, 9), .05, .75)
            ribs(p, 1, np.arange(-15.6, 14, 2.6), .04, .8)
            mid = p.over(.28 - np.abs(p.y))*((p.x + 66) % 9 < 5.4)*p.over(p.x + 50)
            p.fill(WHITE, mid)
            for s in (-1, 1):
                p.fill(YELLOW, p.over(.16 - np.abs(p.y - s*(9.4 + 0*p.x)))*((p.x + 66) % 4 < 2.6)*p.over(p.x + 58))
                p.fill("#2a2e33", p.over(.35 - np.abs(p.y - s*(3.6 + (p.x + 60)*.02)))*p.over(p.x + 62)*p.over(-14 - p.x))
                p.fill("#8b949b", p.over(.06 - np.abs(p.y - s*(3.6 + (p.x + 60)*.02)))*p.over(p.x + 62)*p.over(-14 - p.x))
            p.decal(pt.text("88"), (-57, 0, 10), (0, 1, 0), (-1, 0, 0), 6.4, WHITE, (0, 0, 1))
            for x in (-22, 34):
                p.seam("xy", [(x, 3.4), (x + 11, 3.4), (x + 11, 12), (x, 12)], .14, .4, closed=True)
            for x in (40, 44, 48, 52):
                p.fill("#aab0b4", p.over(.07 - np.abs(p.x - x))*p.over(9 - np.abs(p.y)))
            wear = np.exp(-(p.y/2.2)**2)*np.clip((p.x - 20)/20, 0, 1)
            p.fill("#30353a", wear*.45)
            return
        if "deck" in p.tag:
            p.fill("#4b535a")
            return
        p.fill("#66727c")
        p.fill("#22262b", p.over(.5 - p.z))
        p.fill("#86302f", p.over(.0 - p.z))
        ribs(p, 0, np.arange(-60, 60, 5), .06, .75)
        ribs(p, 2, (2.4, 4.6), .05, .75)
        # Hangar openings are painted, so they stay flush where the hull narrows toward the bow
        for x in np.arange(-47, 57, 6.5):
            gap = np.maximum(np.abs(p.x - x) - 1.7, np.abs(p.z - 5.6) - .85)
            p.fill("#8d99a2", p.over(.16 - gap))
            p.fill("#14181d", p.over(-gap))
        sides(p, "88", -52, 4.6, 3.0)
    return model, atlas, paint, dict(code="CVN-88", name="Carrier", length=130, beam=31, deck=10)


def bridge():
    """Rail bridge along Y across the river, with a flak bunker over the middle pier."""
    materials()
    model, atlas = Model("Bridge", (0, 0, 0)), Atlas()
    root = model.name
    L = 33
    g = A([[(-3.6, y, 5.2), (3.6, y, 5.2)] for y in np.linspace(-L, L, 24)])
    model.add(root, sheet(atlas, "road", g), box((7.4, 2*L, .7), (0, 0, 4.8), "Plate"))
    for y in (-22, 0, 22):
        model.add(root, loft([[(a*k, y + b*k, z) for a, b in octagon(4.6, 1.8, .9)] for k, z in ((1.16, -4), (1.06, 1.0), (1, 1.4), (.92, 4.4), (1.02, 4.5), (1.02, 4.9))], "Concrete", angle=25))
    n = 9
    for s in (-1, 1):
        for c in (-22, 0, 22):
            pts = [(s*3.5, c - 11 + 22*k/n, 5.3 + 5.4*np.sin(np.pi*k/n)**.72) for k in range(n + 1)]
            if c == 0:
                pts = [(x, y, 5.3 + (z - 5.3)*1.35) for x, y, z in pts]
            model.add(root, tube(pts, .30, "Brick", 7), tube([(s*3.5, c - 11, 5.3), (s*3.5, c + 11, 5.3)], .26, "Brick", 7))
            for k in range(1, n):
                x, y, z = pts[k]
                model.add(root, tube([(x, y, 5.3), (x, y, z)], .15, "Brick", 6))
                if k < n - 1:
                    x2, y2, z2 = pts[k + 1]
                    model.add(root, tube([(x, y, 5.3 if k % 2 else z), (x2, y2, z2 if k % 2 else 5.3)], .12, "Brick", 5))
    for c in (-22, 0, 22):
        for k in (3, 4.5, 6):
            z = 5.3 + 5.4*np.sin(np.pi*k/n)**.72*(1.35 if c == 0 else 1)
            model.add(root, tube([(-3.5, c - 11 + 22*k/n, z), (3.5, c - 11 + 22*k/n, z)], .16, "Brick", 6))
    model.add(root, *[prism(shift(octagon(2.6, 2.6, .7), s*6.2, 0), "xy", -3, 6.0, "Concrete") for s in (-1, 1)])
    for s in (-1, 1):
        flak(model, root, (s*6.2, 0, 6.0), 2.3, (s*.2, 1), 4)

    def paint(p):
        p.fill("#585d60")
        for s in (-1, 1):
            p.fill("#9a9c96", p.over(.10 - np.abs(p.x - s*.75)))
            p.fill(YELLOW, p.over(.09 - np.abs(p.x - s*3.0)))
        p.fill("#6d5a48", p.over(1.15 - np.abs(p.x))*((p.y*1.1) % 1 < .4))
        for s in (-1, 1):
            p.fill("#b3b6b2", p.over(.10 - np.abs(p.x - s*.75)))
    return model, atlas, paint, dict(code="BR-1", name="Bridge", length=66)


def depot():
    materials()
    model, atlas = Model("Depot", (0, 0, 0)), Atlas()
    root = model.name
    model.add(root, disc(atlas, "yard", [(.1, -1.2), (10.5, -1.2), (10.3, .35), (.1, .35)], 40))
    for x, y, r, h in ((-3.6, -3.2, 3.0, 5.0), (3.6, -3.0, 3.0, 5.0), (0, 3.8, 3.3, 5.6)):
        model.add(root, disc(atlas, "tank", [(r, .3), (r, h), (r*.97, h + .12), (r*.5, h + .8), (.1, h + 1.0)], 36, (x, y, 0)))
        model.add(root, lathe([(0, r*1.02), (.16, r*1.02), (.16, r*.96)], (x, y, h*.97), (0, 0, 1), "Plate", 36), lathe([(0, .35), (.4, .3), (.4, .02)], (x, y, h + .9), (0, 0, 1), "Crimson", 12))
        for k in range(8):
            model.add(root, box((.25, .5, .06), (x - r*np.cos(k*.16) - .1, y - r*np.sin(k*.16), .6 + k*h/8), "Plate", turn=rot((0, 0, 1), np.degrees(k*.16))))
    model.add(root, tube([(-3.6, -.1, .7), (-3.6, 1.2, .7), (-3.0, 2.4, .7)], .22, "Crimson", 8), tube([(3.6, 0, .7), (3.6, 1.2, .7), (3.0, 2.4, .7)], .22, "Crimson", 8), tube([(-3.6, .5, .7), (3.6, .5, .7)], .22, "Plate", 8),
              box((3.4, 2.4, 2.2), (6.6, 4.6, 1.3), "Brick"), prism([(4.7, 2.3), (8.5, 2.3), (6.6, 3.5)], "xz", 3.2, 6.0, "Tile"), box((.1, .9, 1.4), (4.86, 4.6, 1.0), "Dark"))
    for k in range(26):
        a = 2*np.pi*k/26
        if k % 13 > 1:
            model.add(root, box((.7, 2.3, 1.0), (9.7*np.cos(a), 9.7*np.sin(a), .75), "Bag", turn=rot((0, 0, 1), np.degrees(a)), bevel=.22))
    for k, (x, y) in enumerate(((-7.2, 2.6), (-6.4, 3.6), (-7.4, 4.0), (-6.6, 4.8), (7.2, -.4), (7.9, .5))):
        model.add(root, lathe([(0, .42), (.35, .46), (.7, .42), (.7, .02)], (x, y, .35), (0, 0, 1), "Crimson" if k % 2 else "Olive", 12))

    def paint(p):
        if p.tag == "yard":
            p.fill("#93968c")
            ribs(p, 0, np.arange(-10, 11, 3.2), .05, .7)
            ribs(p, 1, np.arange(-10, 11, 3.2), .05, .7)
            return
        p.fill("#b9bdb8")
        p.fill("#ad2a2e", p.over(p.z - 2.5)*p.over(3.5 - p.z))
        ribs(p, 2, (1.6, 4.2), .03, .6)
        p.fill("#7d6a58", np.clip((1.2 - p.z)/1.6, 0, .5))
    return model, atlas, paint, dict(code="DP-1", name="Fuel depot", length=21)


def radar():
    materials()
    model, atlas = Model("RadarSite", (0, 0, 0)), Atlas()
    root = model.name
    model.add(root, disc(atlas, "yard", [(.1, -1.2), (7.6, -1.2), (7.3, .3), (.1, .3)], 32), prism(octagon(3.6, 3.6, .8), "xy", .2, 2.7, "Concrete"), prism(octagon(2.8, 2.8, .8), "xy", 2.7, 4.2, "Concrete"),
              *[box((.12, 1.2, .3), rot((0, 0, 1), 90*k) @ A([3.58, 0, 1.8]), "Dark", turn=rot((0, 0, 1), 90*k)) for k in range(4)])
    truss(model, root, (0, 0, 4.2), (0, 0, 8.2), 1.7, .13, 3, up=(1, 0, 0), mat="Slate")
    model.node("Dish", "", (0, 0, 8.4), role="radar")
    c = A([-1.0, 0, 10.2])
    e = unit((-1, 0, .28))
    model.add("Dish", lathe([(-.3, 1.0), (.3, .9), (.3, .02)], (0, 0, 8.4), (0, 0, 1), "Charcoal", 16), box((1.1, 1.1, 1.9), (0, 0, 9.4), "Slate", bevel=.12),
              lathe([(0, .1), (.1, 1.2), (.45, 2.3), (1.05, 3.35), (1.15, 3.42), (1.0, 3.3), (.4, 2.25), (.06, 1.1), (.02, .02)], c, e, "Plate", 36),
              tube([c, c + e*2.2], .08, "Charcoal", 6), lathe([(0, .3), (.3, .25), (.3, .02)], c + e*2.1, e, "Core red", 12))
    side = A([0, 1, 0])
    up = np.cross(e, side)
    for k in range(12):
        a = 2*np.pi*k/12
        d = side*np.cos(a) + up*np.sin(a)
        model.add("Dish", tube([c + e*(h - .04) + d*r for h, r in ((.02, .2), (.08, 1.2), (.42, 2.3), (1.08, 3.4))], .06, "Crimson" if k % 3 == 0 else "Slate", 5))
    for k in range(18):
        a = 2*np.pi*k/18
        if k % 9:
            model.add(root, box((.6, 2.2, .9), (6.7*np.cos(a), 6.7*np.sin(a), .65), "Bag", turn=rot((0, 0, 1), np.degrees(a)), bevel=.2))
    flak(model, root, (-4.8, 3.2, .3), 1.8, (-1, .4), 2)
    flak(model, root, (-4.8, -3.2, .3), 1.8, (-1, -.4), 2)

    def paint(p):
        p.fill("#8d9088")
        ribs(p, 0, np.arange(-7, 8, 2.4), .05, .7)
        ribs(p, 1, np.arange(-7, 8, 2.4), .05, .7)
    return model, atlas, paint, dict(code="RD-1", name="Radar site", length=15)


BUILDERS = dict(carrier=(carrier, 2048, 5.), bridge=(bridge, 512, 3.), depot=(depot, 1024, 2.5), radar=(radar, 512, 2.5))
