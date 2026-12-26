"""The five stage bosses, modelled on the sheets in website/games/aerial-combat/assets/sheets.

Lengths are game metres: the ships and airships are scaled down to fit an arcade screen.
"""
import numpy as np

import paint as pt
from common import (A, Atlas, Body, CHARCOAL, CRIMSON, Foil, KEEL, Model, OLIVE, SKY, SLATE, STEEL, WHITE, YELLOW, arc, blister, box,
                    camo, deck, disc, eaves, flak, frame, funnel, greenhouse, hazard, lathe, loft, mast, materials, move, nozzle,
                    octagon, pagoda, prism, propeller, radial, ribs, rot, roundel, sheet, shift, ship, sides, skin, tank, truss, tube, turret, unit)

FULL = lambda x, r, z: arc(x, r, r, z, a0=0, a1=2*np.pi, n=33, power=2)


# ------------------------------------------------------------------- Iron Albatross
def albatross():
    materials()
    model, atlas = Model("BV-G10", (12.5, 0, 0)), Atlas()
    root = model.name
    hull = Body(atlas, "hull", [
        (2.3, 1.62, 1.60, -1.62, 0, 2, 2), (4.0, 1.95, 2.05, -2.05, -.05, 2.1, 2.1), (7.0, 2.1, 2.2, -2.3, -.08, 2.2, 2.3), (12, 2.05, 2.2, -2.2, -.05, 2.2, 2.3),
        (16.0, 1.85, 2.05, -1.9, 0, 2.1, 2.2), (18.4, 1.6, 1.8, -1.55, .05, 2, 2)], "Livery", n=54, k=13, cap_mat="Dark")
    model.add(root, hull.ob)
    greenhouse(model, root, [FULL(-.10, .12, -.1), FULL(.10, .66, -.1), FULL(.55, 1.12, -.07), FULL(1.25, 1.42, -.04), FULL(2.32, 1.61, -.01)], width=.10,
               ribs_=(1, 2, 3, 4), stringers=[k/12 for k in range(12)])
    greenhouse(model, root, [arc(3.3, 1.25, .2, 1.75), arc(4.0, 1.4, 1.12, 1.72), arc(5.0, 1.42, 1.3, 1.75), arc(6.4, 1.36, 1.1, 1.85), arc(7.4, 1.1, .4, 2.0)], width=.10,
               stringers=(.14, .34, .5, .66, .86))
    greenhouse(model, root, [FULL(18.4, 1.55, .08), FULL(19.2, 1.35, .1), FULL(19.9, .85, .12), FULL(20.2, .2, .12)], width=.09, ribs_=(0, 1, 2), stringers=[k/8 for k in range(8)])
    model.add(root, *[tube([(19.8, y, .15), (22.0, y, .25)], .08, "Gunmetal", 8) for y in (-.22, .22)])
    # Crimson chin core with its twin guns
    model.add(root, blister((4.0, 0, -1.7), 4.6, 2.0, 1.45, "Sky", (0, 0, -1), blunt=.3, seg=20), lathe([(-.2, .74), (-.32, .86), (.1, .95), (.4, .9), (.4, .7)], (2.0, 0, -2.45), (1, 0, 0), "Gunmetal", 24),
              lathe([(-.42, .02), (-.36, .4), (-.15, .70), (.1, .76)], (2.0, 0, -2.45), (1, 0, 0), "Core red", 22), *[tube([(1.9, y, -2.75), (-.1, y, -2.8)], .10, "Gunmetal", 9) for y in (-.62, .62)])
    for k in range(6):
        a = np.pi*k/3
        model.add(root, tube([(1.62, .78*np.cos(a), -2.45 + .78*np.sin(a)), (1.6, .2*np.cos(a), -2.45 + .2*np.sin(a))], .06, "Gunmetal", 6))
    for name, x, f in (("Turret_A", 9.2, -1), ("Turret_B", 14.6, 1)):
        model.add(root, lathe([(-.3, 1.2), (.22, 1.15), (.22, .02)], (x, 0, 2.15), (0, 0, 1), "Slate", 24))
        model.node(name, "", (x, 0, 2.35), role="turret", facing=f)
        model.add(name, lathe([(0, 1.0), (.35, .98), (.7, .8), (.86, .4), (.88, .02)], (x, 0, 2.3), (0, 0, 1), "Olive", 22), box((.9, 1.3, .5), (x + f*.6, 0, 2.62), "Slate", bevel=.12),
                  *[tube([(x + f*.7, y, 2.7), (x + f*3.0, y, 2.95)], [.10, .08], "Gunmetal", 9) for y in (-.34, .34)])
    for s in (-1, 1):
        model.add(root, lathe([(0, .75), (.3, .68), (.55, .4), (.6, .02)], (12.4, s*1.95, .1), (0, s, 0), "Slate", 18), tube([(12.4, s*2.3, .1), (13.6, s*3.4, .1)], .07, "Gunmetal", 8))

    wing_ = [(1.4, 7.4, 14.2, .5, .15), (5.4, 7.7, 13.6, .75, .14), (10.6, 8.3, 12.7, 1.15, .12), (17.5, 9.3, 12.1, 1.75, .10), (22.2, 10.2, 11.9, 2.2, .085),
             (23.6, 10.7, 11.75, 2.35, .07), (24.0, 11.1, 11.5, 2.4, .05)]
    for side, tag in ((1, "R"), (-1, "L")):
        model.add(root, Foil(atlas, f"wing {tag}", wing_, "Livery", side=side, n=34, k=18).ob)
        for k, (y, z, x) in enumerate(((5.6, .55, 4.7), (11.0, 1.05, 5.4))):
            model.add(root, radial(model, f"Prop_{tag}{k}", (x, side*y, z), 1.32, 5.6, 6, 2.65, -1 if k else 1, atlas=atlas, tag=f"nacelle {tag}{k}", chord=.46, aft=.55))
            model.add(root, blister((x + 2.2, side*y, z + 1.3), 1.4, .5, .3, "Slate"))
        y = side*5.6
        model.add(root, skin(atlas, f"boom {tag}", [(9.6, .95, 1.15, -1.0, 0, 2.1, 2.1), (13, 1.02, 1.12, -1.05, 0, 2.1, 2.1), (20, .78, .86, -.74, .05, 2, 2), (27, .5, .6, -.42, .1, 2, 2),
                                                    (31.6, .18, .34, -.06, .14, 2, 2)], y, .5, 44, 10),
                  Foil(atlas, f"fin {tag}", [(.4, 27.0, 31.6, y, .09), (2.0, 28.1, 32.1, y, .085), (4.0, 29.2, 32.3, y, .078), (5.4, 30.1, 32.1, y, .07),
                                             (5.9, 30.7, 31.7, y, .055)], "Livery", axis="z", n=20, k=15).ob,
                  Foil(atlas, f"tail {tag}", [(.0, 28.3, 31.5, .85, .085), (5.6, 28.3, 31.5, .85, .085), (9.0, 28.8, 31.3, .95, .08), (10.2, 29.4, 30.9, 1., .06)],
                       "Livery", side=side, n=18, k=13).ob)
    model.add(root, lathe([(0, .7), (.4, .66), (.7, .4), (.74, .02)], (29.6, 0, .95), (0, 0, 1), "Slate", 18), *[tube([(29.8, y, 1.4), (31.8, y, 1.6)], .06, "Gunmetal", 7) for y in (-.2, .2)],
              tube([(8.0, 0, 2.1), (8.1, 0, 4.3)], [.07, .03], "Charcoal", 6), *[tube([(8.1, 0, 4.2), (30.4, s*5.6, 5.9)], .025, "Dark", 4) for s in (-1, 1)])

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, SLATE, OLIVE, "#6d7981", scale=.21, seed=31)
        if tag == "hull":
            p.fill(SKY, p.over(-1.0 - p.z))
            sides(p, "B-01", 4.0, -.35, 1.05)
            ribs(p, 0, np.arange(3.2, 18, 1.35), .025)
            ribs(p, 2, (.7, -.6), .02, .65)
        elif tag == "wing":
            if "lower" in p.tag:
                p.fill(SKY)
            p.fill(CRIMSON, p.over(np.abs(p.y) - 14.4)*p.over(15.9 - np.abs(p.y)))
            roundel(p, "xy", (10.75, side*18.9), 1.25)
            ribs(p, 1, [side*v for v in (3.4, 8.2, 12.9, 14.4, 15.9, 21.2)], .028)
            p.seam("xy", [(12.1, side*2), (11.7, side*10.6), (11.35, side*22)], .03, .4)
        elif tag == "boom":
            roundel(p, "xz", (19.0, .56), .66, (p.y*side > 5.6))
            sides(p, "B-01", 21.9, .56, .85)
            ribs(p, 0, np.arange(11, 31, 2.1), .025)
        elif tag == "fin":
            p.fill(YELLOW, p.over(p.x - 30.6))
            ribs(p, 2, (1.4, 2.7, 4.0), .02, .6)
        elif tag == "tail":
            p.seam("xy", [(30.6, 0), (30.6, side*10)], .03, .4)
            ribs(p, 1, [side*v for v in (2, 4, 7)], .02, .6)
    return model, atlas, paint, dict(code="BV-G10", name="Iron Albatross", span=48, length=32.5)


# --------------------------------------------------------------- Dreadnought Kronos
def kronos():
    materials()
    model, atlas = Model("KRN-02", (0, 0, 0)), Atlas()
    root = model.name
    for side, tag in ((1, "R"), (-1, "L")):
        y = side*7.6
        model.add(root, ship(atlas, f"hull {tag}", [
            (-24.5, .15, .05, 5.0, -1.2, .03), (-21, 1.7, 1.0, 4.4, -2.2, .2), (-15, 3.3, 2.7, 3.9, -2.4, .7), (-6, 4.3, 4.1, 3.6, -2.4, 1.4), (8, 4.4, 4.2, 3.5, -2.4, 1.6),
            (17, 3.6, 3.0, 3.5, -2.0, .9), (23.5, 1.9, 1.1, 3.6, -.5, .2)], y=y, n=74, k=10))
        model.add(root, *[tube([(x, y + s*.5, 4.4 - (x + 20)*.03), (x + 4.5, y + s*.9, 4.25 - (x + 20)*.03)], .09, "Charcoal", 6) for x in (-20.5,) for s in (-1, 1)])
        # Flight-deck sponson with its corner chamfered
        dk = [(-7.5, 3.4), (-5.2, 8.6), (9.0, 8.6), (13.5, 6.6), (13.5, 3.4)]
        q = [(a, side*(b + 6.9)) for a, b in dk]
        model.add(root, prism(q, "xy", 2.4, 4.25, "Plate"), prism([(a*.96, b) for a, b in q], "xy", 1.6, 2.45, "Slate"))
        g = A([[(a, b, 4.33) for a, b in ((-7.4, side*10.2), (-5.1, side*15.4), (9.0, side*15.4), (13.4, side*13.4))], [(a, b, 4.33) for a, b in ((-7.4, side*10.1), (-5.1, side*10.1), (9.0, side*10.1), (13.4, side*10.1))]])
        model.add(root, sheet(atlas, f"flight {tag}", g))
        for x in (-4, 0, 4, 8):
            flak(model, root, (x, side*15.9, 3.0), .95, (0, side))
            model.add(root, box((1.4, 1.3, .3), (x, side*15.7, 2.85), "Slate", bevel=.05))
        turret(model, f"Turret_{tag}A", (-13.2, y, 4.35), (4.7, 3.7, 1.7), 3, -1, .19)
        turret(model, f"Turret_{tag}B", (17.4, y, 4.05), (4.2, 3.4, 1.5), 3, 1, .17)
        turret(model, f"Turret_{tag}C", (11.2, y, 4.05), (3.6, 2.9, 1.35), 2, 1, .15)
        for x in (-7.4, -5.6, 7.8):
            flak(model, root, (x, side*9.4, 3.7), 1.05, (-.4, side))
        for x in (3.6, 5.6):
            flak(model, root, (x, side*5.1, 5.0), 1.0, (0, side))
        model.add(root, tube([(20.4, y, 3.6), (20.4, y, 6.0)], .2, "Charcoal", 8), tube([(20.4, y, 5.9), (24.4, y + side*.6, 7.6)], .11, "Charcoal", 6), tube([(20.4, y, 6.0), (24.4, y + side*.6, 7.6)], .05, "Charcoal", 5))
    # Bridge deck between the hulls
    mid = [(-9.5, -3.8), (-9.5, 3.8), (12.5, 3.8), (12.5, -3.8)]
    model.add(root, prism([(-10, -4.2), (-10, 4.2), (13, 4.2), (13, -4.2)], "xy", 1.8, 4.0, "Slate"))
    g = A([[(-10, y, 4.02), (13, y, 4.02)] for y in (-4.3, 4.3)])
    model.add(root, sheet(atlas, "middle deck", g),
              prism(shift(octagon(5.4, 3.6, .5), -4.2, 0), "xy", 4.0, 5.7, "Plate"), prism(shift(octagon(3.9, 2.9, .5), -4.4, 0), "xy", 5.7, 7.0, "Slate"))
    top = pagoda(model, root, (-4.8, 0, 7.0), [(1.9, 2.3, 2.3, .5, 0), (1.7, 1.95, 2.0, .6, .05), (1.6, 1.65, 1.7, .5, .1), (1.5, 1.4, 1.45, .55, .15), (1.4, 1.15, 1.2, .5, .2),
                                               (1.2, .9, .95, .5, .2)])
    model.add(root, box((.55, 5.0, .55), (-4.5, 0, top + .5), "Plate", bevel=.08), lathe([(0, .75), (.6, .55), (.8, .02)], (-4.5, 0, top + .7), (0, 0, 1), "Slate", 14),
              tube([(-4.5, 0, top + 1), (-4.5, 0, top + 4.6)], [.12, .05], "Charcoal", 7))
    model.node("Radar", "", (-4.5, 0, top + 2.3), role="radar")
    for z, w in ((1.9, 3.2), (3.1, 2.2)):
        model.add("Radar", box((.12, w, .9), (-4.62, 0, top + z), "Plate", bevel=.03))
    funnel(model, root, (.2, 0, 5.4), 1.05, 5.2, .34)
    mast(model, root, (3.4, 0, 4.2), 10.5, .18)
    # Cyan turbogenerator lying along the deck
    c = A([5.0, 0, 5.75])
    model.add(root, lathe([(0, .02), (.0, .6), (.7, 1.0), (1.0, 1.35), (1.2, 1.35), (1.2, 1.16), (5.6, 1.16), (5.6, 1.35), (5.9, 1.35), (6.2, 1.0), (6.9, .7), (6.9, .02)], c, (1, 0, 0), "Core cyan", 28))
    for x in (.9, 2.1, 3.35, 4.6, 5.55):
        model.add(root, lathe([(0, 1.52), (.42, 1.52), (.42, 1.1), (0, 1.1)], c + (x, 0, 0), (1, 0, 0), "Slate", 28, closed=True))
    for s in (-1, 1):
        model.add(root, lathe([(0, .02), (0, .42), (3.6, .42), (3.6, .02)], c + (1.4, s*1.75, -.95), (1, 0, 0), "Core cyan", 16), *[lathe([(0, .56), (.3, .56), (.3, .4), (0, .4)], c + (1.6 + k*1.05, s*1.75, -.95), (1, 0, 0), "Slate", 16, closed=True) for k in range(4)])
        model.add(root, box((6.8, .5, .7), c + (3.4, s*.95, -1.5), "Charcoal", bevel=.06))

    def paint(p):
        if p.tag.startswith("flight"):
            p.fill("#565e66")
            s = 1 if p.tag.endswith("R") else -1
            for a in (11.0, 14.9):
                p.fill(WHITE, p.over(.05 - np.abs(p.y - s*a))*p.over(p.x + 5)*p.over(12 - p.x))
            p.fill(WHITE, p.over(.06 - np.abs(p.y - s*12.9))*(np.sin(p.x*2.6) > 0))
            d = np.hypot(p.x - 2, p.y - s*12.9)
            p.fill(WHITE, p.over(.07 - np.abs(d - 1.35)))
            ribs(p, 0, np.arange(-6, 13, 2.4), .02, .7)
            return
        if "deck" in p.tag:
            deck(p, .4)
            if p.tag.startswith("hull"):
                roundel(p, "xy", (21.0, 7.6*np.sign(p.y.mean())), .95)
            return
        camo(p, "#69747d", "#50564c", "#7d8992", scale=.17, seed=41)
        p.fill("#22262b", p.over(.45 - p.z))
        p.fill(KEEL, p.over(.0 - p.z))
        sides(p, "B-02", -16.6, 2.3, 1.5)
        for s in (-1, 1):
            roundel(p, "xz", (-11.6, 2.2), .95, (p.n[..., 1]*s > 0)*1.)
        ribs(p, 0, np.arange(-20, 22, 2.8), .03, .7)
        ribs(p, 2, (1.7, 2.9), .025, .7)
    return model, atlas, paint, dict(code="KRN-02", name="Dreadnought Kronos", length=49, beam=31)


# ------------------------------------------------------------------- Aegis Zeppelin
def zeppelin():
    materials()
    model, atlas = Model("LZ-99", (30, 0, 0)), Atlas()
    root = model.name
    R = 6.4
    prof = [(0, .02), (.35, .75), (1.4, 2.0), (3.5, 3.45), (7, 4.95), (12, 6.0), (19, R), (27, R), (36, 5.9), (45, 4.55), (52, 2.9), (57, 1.35), (60, .3)]
    env = Body(atlas, "envelope", [(x, r, r, -r, 0, 2, 2) for x, r in prof], "Livery", n=70, k=16)
    model.add(root, env.ob, lathe([(0, .3), (.8, .22), (1.6, .02)], (60, 0, 0), (1, 0, 0), "Gunmetal", 12))
    radius = lambda x: np.interp(x, [q[0] for q in prof], [q[1] for q in prof])
    # Girder collar
    for x in (21.6, 24.6):
        model.add(root, lathe([(0, R + .02), (0, R + .34), (.34, R + .34), (.34, R + .02)], (x, 0, 0), (1, 0, 0), "Slate", 56, closed=True))
    for k in range(28):
        a, b = 2*np.pi*k/28, 2*np.pi*(k + 1)/28
        p, q = [A([x, (R + .22)*np.cos(t), (R + .22)*np.sin(t)]) for x, t in ((21.9, a), (24.7, b))]
        model.add(root, tube([p, q], .085, "Charcoal", 5), tube([p*(0, 1, 1) + (24.7, 0, 0), q*(0, 1, 1) + (21.9, 0, 0)], .085, "Charcoal", 5))
    # Dorsal gun platform with rails
    for s in (-1, 1):
        model.add(root, *[tube([(x, s*1.25, R + .6), (x, s*1.25, R + 1.35)], .045, "Plate", 5) for x in np.arange(13, 34.1, 1.75)],
                  tube([(13, s*1.25, R + 1.35), (34, s*1.25, R + 1.35)], .05, "Plate", 5), tube([(13, s*1.25, R + 1.0), (34, s*1.25, R + 1.0)], .035, "Plate", 5))
    model.add(root, box((22, 2.7, .25), (23.5, 0, R + .55), "Wood", bevel=.04), box((21, 1.8, .8), (23.5, 0, R + .1), "Slate", bevel=.1))
    for name, x, f in (("Turret_A", 14.8, -1), ("Turret_B", 32.2, 1)):
        model.add(root, lathe([(-.7, 1.9), (0, 1.9), (0, .02)], (x, 0, R + .78), (0, 0, 1), "Plate", 24))
        turret(model, name, (x, 0, R + .8), (2.5, 2.1, 1.1), 2, f, .12, 16, stripe=False, bags=False)
    # Cruciform tail
    for side in (1, -1):
        model.add(root, Foil(atlas, f"fin {'U' if side > 0 else 'D'}", [(1.6, 43.5, 57.2, 0, .055), (5.2, 47.4, 57.6, 0, .05), (8.6, 50.6, 57.4, 0, .045), (9.2, 51.8, 56.6, 0, .04)], "Livery", axis="z", n=14, k=12).ob
                  if side > 0 else move(Foil(atlas, "fin D", [(1.6, 43.5, 57.2, 0, .055), (5.2, 47.4, 57.6, 0, .05), (8.6, 50.6, 57.4, 0, .045), (9.2, 51.8, 56.6, 0, .04)], "Livery", axis="z", n=14, k=12).ob, rot((1, 0, 0), 180)),
                  Foil(atlas, f"plane {'R' if side > 0 else 'L'}", [(1.6, 43.5, 57.2, 0, .055), (5.2, 47.4, 57.6, 0, .05), (8.6, 50.6, 57.4, 0, .045), (9.2, 51.8, 56.6, 0, .04)], "Livery", side=side, n=14, k=12).ob)
    # Command gondola
    gz = -R - 3.0
    car = Body(atlas, "gondola", [(8.4, .9, 1.35, -1.0, 0, 5, 3), (9.4, 1.9, 1.5, -1.6, 0, 6, 4), (12, 2.3, 1.5, -1.8, 0, 8, 5), (26, 2.3, 1.4, -1.7, 0, 8, 5), (32, 1.8, 1.3, -1.2, 0, 7, 5),
                                    (34.5, .9, 1.2, -.3, 0, 5, 4)], "Livery", n=44, k=9)
    model.add(root, move(car.ob, shift=(0, 0, gz)))
    b = pagoda(model, root, (12.6, 0, gz + 1.4), [(1.1, 2.6, 1.8, .3, 0), (1.0, 2.0, 1.5, .25, .2)])
    model.add(root, *[box((1.0, .5, 1.0), (x, s*1.9, gz - .1), "Slate", bevel=.1) for x in (13.5, 16, 18.5, 28) for s in (-1, 1)], *[tube([(x, s*2.2, gz), (x - .8, s*3.9, gz - .1)], .10, "Gunmetal", 7) for x in (13.5, 16, 18.5, 28) for s in (-1, 1)],
              lathe([(-.3, .8), (-.45, .95), (.2, 1.1), (.7, 1.05), (.7, .7)], (8.5, 0, gz + .1), (1, 0, 0), "Gunmetal", 26), lathe([(-.62, .02), (-.5, .5), (-.25, .8), (0, .84)], (8.5, 0, gz + .1), (1, 0, 0), "Core red", 24),
              *[tube([(9.2, s*1.3, gz - .7), (6.6, s*1.3, gz - .8)], .12, "Gunmetal", 8) for s in (-1, 1)])
    for s, t in ((1, "R"), (-1, "L")):
        model.add(root, lathe([(-.9, .8), (0, 1.35), (.15, 1.35), (.15, .02)], (23.2, s*2.6, gz + .3), (0, 0, 1), "Plate", 20))
        turret(model, f"Turret_{t}", (23.2, s*2.8, gz + .45), (2.1, 1.8, .95), 2, -1, .10, 6, stripe=False, bags=False)
        for x in (12, 20, 28, 32):
            model.add(root, tube([(x, s*1.6, gz + 1.2), (x + .6, s*2.2, -radius(x)*.93)], .14, "Charcoal", 7), tube([(x + 2.6, s*1.6, gz + 1.2), (x + .6, s*2.2, -radius(x)*.93)], .10, "Charcoal", 6))
        # Outrigger engine pods
        pod = A([22.2, s*13.6, -4.6])
        truss(model, root, (22.6, s*5.4, -2.6), pod + (1.6, -s*1.4, .4), 1.3, .11, 5, up=(1, 0, 0), mat="Slate")
        model.add(root, tube([(28, s*5.8, -1.4), pod + (3.4, -s*1.0, .6)], .13, "Slate", 7), tube([(17.4, s*5.8, -1.4), pod + (.6, -s*1.2, .8)], .13, "Slate", 7),
                  lathe([(-1.4, .95), (-1.2, 1.18), (0, 1.5), (2.2, 1.55), (4.0, 1.3), (5.2, .85), (5.2, .02)], pod, (1, 0, 0), "Plate", 28), *[lathe([(0, 1.6), (.16, 1.6), (.16, 1.5), (0, 1.5)], pod + (x, 0, 0), (1, 0, 0), "Charcoal", 28, closed=True) for x in (.2, 1.2, 2.2)])
        for k, (x, spin) in enumerate(((-1.75, s), (5.5, -s))):
            hub = pod + (x, 0, 0)
            n = f"Prop_{t}{k}"
            model.node(n, "", hub, (1, 0, 0), role="prop", spin=int(spin), radius=3.3, blades=6 if k == 0 else 4, tip=YELLOW)
            f = 1 if k == 0 else -1
            model.add(n, lathe([(-1.5, .02), (-1.3, .3), (-.6, .72), (.1, .92), (.35, .92), (.35, .02)] if f > 0 else [(-.3, .02), (-.3, .7), (.3, .6), (.9, .02)], hub, (1, 0, 0), "Yellow", 22), ao="prop")
            propeller(model, n, hub, 6 if k == 0 else 4, 3.3, .62, int(spin), tip="Yellow", root=.5)

    def paint(p):
        tag = p.tag.split()[0]
        if tag in ("fin", "plane"):
            p.fill(YELLOW)
            p.seam("xz" if tag == "fin" else "xy", [(54.2, -10), (54.2, 10)], .05, .35)
            a = np.abs(p.z if tag == "fin" else p.y)
            for v in (3.6, 5.4, 7.2):
                p.shade *= 1 - .4*np.clip((.03 - np.abs(a - v))/p.texel + .5, 0, 1)
            return
        if tag == "gondola":
            camo(p, "#69747d", "#50564c", scale=.3, seed=3)
            ribs(p, 0, np.arange(10, 34, 1.5), .03)
            return
        camo(p, "#8b949a", "#626b4c", "#a2abb1", scale=.115, seed=52)
        p.fill("#9aa3a9", p.over(3.4 - p.x))
        for a, b in ((11.8, 14.2), (35.6, 38.0)):
            p.fill(CRIMSON, p.over(p.x - a)*p.over(b - p.x))
        for s in (-1, 1):
            roundel(p, "xz", (17.6, .3), 2.0, p.y*s > 0)
            roundel(p, "xz", (41.0, .3), 1.5, p.y*s > 0)
        sides(p, "B-03", 8.4, .1, 1.9)
        ribs(p, 0, (3.4, 6, 9, 11.8, 14.2, 18, 21.6, 25, 28.5, 32, 35.6, 38, 43, 48, 53), .05, .5)
        ang = np.arctan2(p.z, p.y)
        for k in range(16):
            d = np.abs((ang - k*np.pi/8 + np.pi) % (2*np.pi) - np.pi)*np.hypot(p.y, p.z)
            p.shade *= 1 - .4*np.clip((.03 - d)/p.texel + .5, 0, 1)
    return model, atlas, paint, dict(code="LZ-99", name="Aegis Zeppelin", length=62, beam=30)


# ------------------------------------------------------------- Valkyrie Strato-Wing
def valkyrie():
    materials()
    model, atlas = Model("HO-229X", (11, 0, 0)), Atlas()
    root = model.name
    center = Body(atlas, "center", [
        (0, .25, .15, -.2, 0, 2, 2), (1.2, 1.3, .75, -.7, 0, 2, 2), (3.5, 2.6, 1.5, -1.15, .0, 2, 2.2), (7.5, 4.2, 2.0, -1.4, .0, 1.9, 2.4), (12, 5.2, 2.0, -1.35, .02, 1.9, 2.4),
        (17, 4.4, 1.4, -1.0, .05, 1.9, 2.3), (21.5, 1.8, .7, -.4, .1, 2, 2), (23.6, .2, .25, .05, .15, 2, 2)], "Livery", n=60, k=15)
    model.add(root, center.ob)
    greenhouse(model, root, [arc(2.4, .55, .2, 1.05), arc(3.5, .95, .98, 1.1), arc(4.9, 1.15, 1.35, 1.25), arc(6.4, 1.1, 1.15, 1.45), arc(7.8, .7, .45, 1.8)], frames="Slate", width=.13,
               stringers=(.2, .42, .58, .8))
    model.add(root, blister((8.8, 0, 1.75), 3.2, .9, .8, "Slate"), tube([(8.6, 0, 2.4), (8.8, 0, 3.6)], [.06, .02], "Charcoal", 6),
              *[tube([(2.2, s*.9, -.9), (-.4, s*.9, -1.0)], .1, "Gunmetal", 8) for s in (-1, 1)])
    wing_ = [(2.6, 5.4, 19.6, .05, .115), (6.5, 8.4, 19.0, .10, .10), (12, 11.6, 18.2, .25, .09), (20, 15.6, 19.4, .55, .08), (26.0, 18.4, 20.9, .85, .07), (27.4, 19.2, 21.2, .95, .06)]
    for side, tag in ((1, "R"), (-1, "L")):
        model.add(root, Foil(atlas, f"wing {tag}", wing_, "Livery", side=side, n=38, k=18).ob)
        tip = Foil(atlas, f"tip {tag}", [(-1.9, 20.6, 22.4, 0, .08), (0, 18.9, 22.3, 0, .08), (2.6, 20.6, 23.4, 0, .07), (5.2, 22.6, 24.4, 0, .06), (5.6, 23.2, 24.3, 0, .05)], "Livery", axis="z", n=16, k=13).ob
        model.add(root, move(move(tip, rot((1, 0, 0), -side*18)), shift=(0, side*27.3, .95)))
        # Dorsal thruster: intake lip, humped cowl, exposed turbine and glowing jet
        y, z = side*4.7, 1.55
        hood = lambda x, w, h, d=0: arc(x, w, h, z - .85 + d, y, 0, np.pi, 15, 2.6)
        rows = A([hood(6.6, 1.75, 1.75), hood(7.4, 1.95, 2.2), hood(10, 2.05, 2.5), hood(13, 1.95, 2.45), hood(14.4, 1.75, 2.3)])
        uv = atlas.add(f"cowl {tag}", rows, 1., rows.mean(1, keepdims=True) - (0, 0, 1))
        model.add(root, loft(rows, "Livery", caps=(False, False), charts=[(0, 14, uv)], loop=False),
                  prism([(a*.93 + y*.07, b) for a, b in hood(0, 1.75, 1.7)[:, 1:]], "yz", 6.95, 7.0, "Dark"),
                  lathe([(0, 1.45), (.3, 1.6), (.9, 1.6), (.9, 1.35), (0, 1.35)], (14.2, y, z), (1, 0, 0), "Slate", 28, closed=True),
                  lathe([(0, 1.2), (3.0, 1.12), (3.0, .02)], (14.8, y, z), (1, 0, 0), "Core amber", 24), lathe([(0, 1.62), (.5, 1.66), (1.6, 1.5), (1.6, 1.3), (0, 1.3)], (17.4, y, z), (1, 0, 0), "Slate", 28, closed=True))
        for k in range(14):
            a = 2*np.pi*k/14
            d = A([0, np.cos(a), np.sin(a)])
            model.add(root, box((2.6, .16, .22), A([16.2, y, z]) + d*1.32, "Copper" if k % 2 else "Gunmetal", turn=frame((1, 0, 0), d)))
        nozzle(model, root, (18.8, y, z), 1.48, 2.3)
        model.add(root, prism([(6.5, -.25), (6.35, .5), (9.4, .6), (9.4, -.45)], "xz", *sorted((side*3.7, side*5.7)), "Dark"))
        model.add(root, tube([(8.2, side*3.2, -1.1), (4.4, side*3.2, -1.2)], .13, "Gunmetal", 9), tube([(13.2, side*11.6, -.3), (9.6, side*11.6, -.4)], .15, "Gunmetal", 9))
        for yy in (14.2, 16.4):
            model.add(root, tank((15.4, side*yy, -.75), 3.4, .3, "Charcoal", seg=14, n=14), box((.9, .12, .6), (15.6, side*yy, -.35), "Slate"))
        # Interceptor launch bay
        model.add(root, box((4.2, 2.4, .12), (13.6, side*8.6, -1.9), "Slate", bevel=.03), *[tube([(x, side*(8.6 + o), -.5), (x, side*(8.6 + o), -1.9)], .07, "Charcoal", 6) for x in (12, 15.2) for o in (-1, 1)],
                  tank((13.6, side*8.6, -1.35), 3.3, .33, "Charcoal", seg=12, n=12), box((1.1, 2.0, .07), (13.9, side*8.6, -1.35), "Charcoal"))

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, "#454b54", "#30353c", "#5f6871", scale=.19, seed=61, stretch=(.8, .8, 1))
        if tag == "tip":
            p.fill(YELLOW, p.over(p.z + 1.7))
            p.seam("xz", [(22.0, -2), (23.2, 5.4)], .05, .4)
        elif tag == "wing":
            lead = np.interp(np.abs(p.y), [2.6, 6.5, 12, 20, 26], [5.4, 8.4, 11.6, 15.6, 18.4])
            p.fill(CRIMSON, p.over(.13 - np.abs(p.x - lead - 1.7))*p.over(np.abs(p.y) - 9.0)*p.over(15.5 - np.abs(p.y)))
            p.fill(CRIMSON, p.over(.13 - np.abs(p.x - lead - 2.4))*p.over(np.abs(p.y) - 11.0)*p.over(14.0 - np.abs(p.y)))
            roundel(p, "xy", (17.8, side*19.0), 1.35)
            ribs(p, 1, [side*v for v in (5, 7.5, 10, 13.5, 16, 22, 24.5)], .035)
            p.seam("xy", [(17.4, side*5), (16.7, side*12), (18.3, side*20), (20.1, side*26)], .04, .4)
        elif tag == "cowl":
            sides(p, "B-04", 10.2, 2.6, 1.0)
            ribs(p, 0, (8, 9.4, 12.2, 13.6), .035)
        elif tag == "center":
            sides(p, "B-04", 2.9, .3, .8)
            ribs(p, 0, (1.6, 3.2, 5.6, 9, 12.4, 15.5, 18.6), .035)
            ribs(p, 1, (-2.6, 2.6), .03, .6)
    return model, atlas, paint, dict(code="HO-229X", name="Valkyrie Strato-Wing", span=58, length=24)


# --------------------------------------------------------------- Overlord Sky Fortress
def overlord():
    materials()
    model, atlas = Model("OVL-22", (0, 0, 0)), Atlas()
    root = model.name
    model.add(root, disc(atlas, "deck", [(.1, -5.2), (9, -5.2), (14, -4.2), (19.5, -3.2), (22.2, -2.4), (22.8, -1.2), (22.8, 1.2), (21.6, 1.9), (15, 3.9), (10.4, 4.9), (.1, 4.9)], 96),
              lathe([(0, 6.5), (1.2, 6.2), (2.2, 4.6), (2.2, .02)], (0, 0, -5.2), (0, 0, -1), "Gunmetal", 32), lathe([(2.0, 4.2), (2.5, 3.6), (2.9, .02)], (0, 0, -5.2), (0, 0, -1), "Core red", 28))
    for k in range(24):
        a = 2*np.pi*(k + .5)/24
        d = A([np.cos(a), np.sin(a), 0])
        if k % 3:
            model.add(root, box((.5, 3.6, 1.2), d*22.7 + (0, 0, 0), "Charcoal", turn=np.stack([d, A([-d[1], d[0], 0]), A([0, 0, 1])], 1), bevel=.1),
                      *[box((.2, 3.0, .12), d*23.0 + (0, 0, z), "Gunmetal", turn=np.stack([d, A([-d[1], d[0], 0]), A([0, 0, 1])], 1)) for z in (-.3, 0, .3)])
    # Four lift fans on box arms
    for i, deg in enumerate((38, 142, 218, 322)):
        a = np.radians(deg)
        d, s = A([np.cos(a), np.sin(a), 0]), A([-np.sin(a), np.cos(a), 0])
        turn = np.stack([d, s, A([0, 0, 1])], 1)
        c = d*35.5
        arm = A([[(x, w*k, z) for k, z in ((-1, -h), (1, -h), (1, h*.7), (.72, h), (-.72, h), (-1, h*.7))] for x, w, h in ((8, 4.2, 4.2), (16, 4.0, 3.2), (23, 3.6, 2.0), (27.5, 3.4, 1.7))])
        model.add(root, loft(arm @ turn.T, "Slate", angle=25), box((9, 5.0, .3), d*20 + (0, 0, 2.55), "Charcoal", turn=turn, bevel=.06))
        ring = [(9.0, -1.7), (9.6, -2.3), (10.8, -2.1), (11.3, -1.2), (11.3, 1.2), (10.8, 2.1), (9.6, 2.3), (9.0, 1.7), (8.7, 0), (9.0, -1.7)]
        t = np.linspace(0, 2*np.pi, 65)
        rows = A([np.stack([c[0] + r*np.cos(t), c[1] + r*np.sin(t), np.full(65, z)], 1) for r, z in ring])
        core = c + np.stack([10.1*np.cos(t), 10.1*np.sin(t), 0*t], 1)
        uv = atlas.add(f"duct {i}", rows, .9, core[None])
        model.add(root, loft(rows[:, :-1], "Livery", caps=(False, False), charts=[(0, 64, uv)], angle=32))
        name = f"Fan_{i}"
        model.node(name, "", c, role="fan", spin=1 if i % 2 else -1)
        model.add(name, lathe([(-.9, 1.9), (.6, 2.0), (1.5, 1.6), (2.3, .7), (2.5, .02)], c, (0, 0, 1), "Slate", 24), ao="prop")
        for k in range(14):
            b = np.radians(360*k/14)
            rows = []
            for r, w, beta in ((1.8, 1.0, 48), (4, 1.6, 38), (6.5, 1.9, 30), (8.5, 1.8, 26)):
                q = np.radians(beta)*(1 if i % 2 else -1)
                sweep = .10*(r - 1.8)*(1 if i % 2 else -1)
                e, f = A([np.cos(b + sweep*.35), np.sin(b + sweep*.35), 0]), A([-np.sin(b + sweep*.35), np.cos(b + sweep*.35), 0])
                g, h = f*np.cos(q) + A([0, 0, np.sin(q)]), -f*np.sin(q) + A([0, 0, np.cos(q)])
                rows.append([c + e*r + g*w*u + h*v for u, v in ((-1, 0), (0, .12), (1, 0), (0, -.06))])
            model.add(name, loft(rows, "Gold", angle=40), ao="prop")
        for z in (-1.2,):
            model.add(root, *[tube([c + A([np.cos(q), np.sin(q), 0])*1.6 + (0, 0, z), c + A([np.cos(q), np.sin(q), 0])*9 + (0, 0, z)], .22, "Charcoal", 6) for q in a + A([.5, 1.5, 2.5, 3.5])*np.pi/2])
    # Perimeter guns
    for i, deg in enumerate((0, 62, 90, 118, 180, 242, 270, 298)):
        a = np.radians(deg)
        p = A([np.cos(a)*17.3, np.sin(a)*17.3, 3.25])
        model.add(root, lathe([(-.7, 2.0), (.12, 1.9), (.12, .02)], p, (0, 0, 1), "Plate", 24))
        turret(model, f"Turret_{i}", p + (0, 0, .15), (3.0, 2.6, 1.5), 2, -1 if np.cos(a) < .1 else 1, .15, 20, stripe=False, bags=False)
    for deg in (31, 80, 100, 149, 211, 260, 280, 329):
        a = np.radians(deg)
        model.add(root, lathe([(0, 1.0), (.4, .95), (.7, .5), (.74, .02)], (np.cos(a)*13.2, np.sin(a)*13.2, 4.2), (0, 0, 1), "Plate", 18))
    for deg in (22, 158, 202, 338):
        a = np.radians(deg)
        d = A([np.cos(a), np.sin(a), 0])
        model.add(root, tube([d*15 + (0, 0, -4), d*17 + (0, 0, -7.2)], .55, "Charcoal", 8), box((3.0, 2.0, .5), d*17.2 + (0, 0, -7.4), "Slate", turn=np.stack([d, A([-d[1], d[0], 0]), A([0, 0, 1])], 1), bevel=.1))
    # Castle: battered stone base, three storeys, tiled roofs, balcony and reactor spire
    model.add(root, lathe([(0, 11.2), (.6, 11.2), (2.2, 10.2), (2.2, 9.6), (1.5, 9.4), (1.5, .02)], (0, 0, 4.6), (0, 0, 1), "Slate", 40))
    sq = lambda h: [(-h, -h), (h, -h), (h, h), (-h, h)]
    at = lambda h, z: [(x, y, z) for x, y in sq(h)]
    model.add(root, loft([at(8.2, 6.0), at(7.4, 7.6), at(6.9, 9.4)], "Concrete", angle=20))
    z = 9.4
    for k, (w, h, e, rise) in enumerate(((6.4, 3.7, 8.3, 2.5), (5.0, 3.5, 6.6, 2.2), (3.8, 3.4, 5.2, 2.6))):
        model.add(root, box((2*w, 2*w, h), (0, 0, z + h/2), "Plaster"), box((2*w + .12, 2*w + .12, .3), (0, 0, z + .2), "Charcoal"), box((2*w + .12, 2*w + .12, .2), (0, 0, z + h*.86), "Charcoal"))
        n = 6 - k
        for j in range(n):
            v = (j - (n - 1)/2)*2*w/n
            for q in range(4):
                t = rot((0, 0, 1), 90*q)
                model.add(root, box((.12, w/n*1.05, h*.42), t @ A([w + .02, v, z + h*.52]), "Window" if j % 2 == k % 2 else "Dark", turn=t))
        if k == 2:
            for q in range(4):
                t = rot((0, 0, 1), 90*q)
                model.add(root, box((.9, 2*w + 1.6, .18), t @ A([w + .4, 0, z + .1]), "Crimson", turn=t), *[tube([t @ A([w + .75, -w - .7, z + v]), t @ A([w + .75, w + .7, z + v])], .06, "Crimson", 6) for v in (.45, .8)],
                          *[tube([t @ A([w + .75, v, z + .1]), t @ A([w + .75, v, z + .85])], .06, "Crimson", 6) for v in np.linspace(-w - .7, w + .7, 7)])
        eaves(model, root, (0, 0, z + h), e, (4.9, 3.7, .9)[k] + .1, rise, .55)
        if k < 2:       # gables over each face
            for q in range(4):
                t = rot((0, 0, 1), 90*q)
                g, u = w*.42, e*.80
                tri = lambda x, s: [t @ A([x, v*s, z + h + .35 + b*s]) for v, b in ((-g, 0), (g, 0), (0, g*.75))]
                model.add(root, loft([tri(u - 2.6, 1.0), tri(u - .15, 1.0)], "Plaster", angle=20), *[tube([t @ A([u - 2.8, s*g*1.18, z + h + .32]), t @ A([u, s*g*1.18, z + h + .32])], .1, "Tile", 6) for s in (-1, 1)])
                for s in (-1, 1):
                    a, b = A([0, s*g*1.2, z + h + .3]), A([0, 0, z + h + .42 + g*.80])
                    model.add(root, loft([[t @ (A([x, 0, 0]) + v) for v in (a, b, b + (0, 0, .2), a + (0, 0, .2))] for x in (u - 3.2, u + .15)], "Tile", angle=25))
        z += h + (rise*.62, rise*.62, rise)[k]
    model.add(root, lathe([(0, 1.15), (.5, 1.15), (.5, .9), (0, .9)], (0, 0, z - .2), (0, 0, 1), "Charcoal", 8, closed=True), lathe([(0, .85), (1.3, .7), (1.3, .95), (1.7, .8), (3.4, .5), (3.4, .02)], (0, 0, z), (0, 0, 1), "Core red", 16),
              lathe([(0, .62), (.3, .62), (.8, .2), (3.2, .03)], (0, 0, z + 3.3), (0, 0, 1), "Charcoal", 10), *[tube([(1.0*np.cos(q), 1.0*np.sin(q), z + .2), (.55*np.cos(q), .55*np.sin(q), z + 3.4)], .09, "Charcoal", 6) for q in np.arange(4)*np.pi/2 + .78])

    def paint(p):
        camo(p, "#5d6872", "#454e57", "#707c86", scale=.13, seed=71)
        if p.tag == "deck":
            r, a = np.hypot(p.x, p.y), np.degrees(np.arctan2(p.y, p.x))
            up = p.n[..., 2] > .1
            for v in (10.6, 13, 15.4, 18.4, 21.4):
                p.shade *= 1 - .45*np.clip((.05 - np.abs(r - v))/p.texel + .5, 0, 1)
            for v in range(-180, 180, 15):
                d = np.abs((a - v + 180) % 360 - 180)*np.pi/180*r
                p.shade *= 1 - .4*np.clip((.05 - d)/p.texel + .5, 0, 1)
            edge = p.over(r - 20.4)*p.over(p.z - 1.25)*(np.abs((a + 180) % 45 - 22.5) < 9)
            p.fill(YELLOW, edge)
            p.fill("#25282c", edge*((a*2.2) % 6 < 3))
            for v in (-90, 90, 0, 180):
                q = np.radians(v)
                roundel(p, "xy", (np.cos(q + .19)*14.6, np.sin(q + .19)*14.6), 1.5, up*1.)
                p.decal(pt.text("B-05"), (np.cos(q - .22)*14.2, np.sin(q - .22)*14.2, 3.6), (-np.sin(q), np.cos(q), 0), (-np.cos(q), -np.sin(q), 0), 1.5, WHITE, (0, 0, 1))
        else:
            i = int(p.tag.split()[1])
            a0 = np.radians((38, 142, 218, 322)[i])
            a = np.degrees(np.arctan2(p.y - np.sin(a0)*35.5, p.x - np.cos(a0)*35.5))
            for v in (a0*57.3 + 90, a0*57.3 - 90):
                m = (np.abs((a - v + 180) % 360 - 180) < 11)*1.
                p.fill(YELLOW, m)
                p.fill("#25282c", m*(((a - v)*.9 + p.z*2.2) % 4 < 1.7)*(np.abs((a - v + 180) % 360 - 180) > 5))
            for v in range(-180, 180, 30):
                d = np.abs((a - v + 180) % 360 - 180)*np.pi/180*10.5
                p.shade *= 1 - .45*np.clip((.05 - d)/p.texel + .5, 0, 1)
    return model, atlas, paint, dict(code="OVL-22", name="Overlord Sky Fortress", span=78, height=30)


BUILDERS = dict(boss_albatross=(albatross, 2048, 2.2), boss_kronos=(kronos, 2048, 3.), boss_zeppelin=(zeppelin, 2048, 3.), boss_valkyrie=(valkyrie, 2048, 2.4),
                boss_overlord=(overlord, 2048, 4.))
