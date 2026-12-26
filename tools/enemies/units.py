"""Rank-and-file enemies, modelled on the sheets in website/games/aerial-combat/assets/sheets.

kx07 Eisen-Zero, mej7 Shinden-Falke, pzk44 Kuro-Tiger and ddg58 Eisen-Kongo follow their sheets. The bomber and
the twin-rotor helicopter have no sheet and wear the same livery.
"""
import numpy as np

import paint as pt
from common import (A, Atlas, Body, CHARCOAL, CRIMSON, Canopy, Foil, GUNMETAL, KEEL, Model, OLIVE, SKY, SLATE, STEEL, WHITE,
                    YELLOW, arc, blister, box, camo, deck, flak, frame, funnel, greenhouse, hazard, lathe, loft, mast, materials,
                    move, nozzle, octagon, pagoda, prism, propeller, radial, ribbon, ribs, rot, roundel, shift, ship, sides, skin,
                    tank, truss, tube, turret, unit)


# ----------------------------------------------------------------- KX-07 Eisen-Zero
def kx07():
    materials()
    model, atlas = Model("KX-07", (3.3, 0, -.1)), Atlas()
    root = model.name
    body = Body(atlas, "fuselage", [
        (1.02, .50, .50, -.50, 0, 2, 2), (1.55, .54, .55, -.62, -.02, 2.1, 2), (2.3, .55, .57, -.80, -.05, 2.2, 2.1),
        (3.2, .55, .60, -.86, -.06, 2.2, 2.2), (4.0, .54, .66, -.84, -.07, 2, 2.2), (4.9, .50, .82, -.80, -.07, 1.8, 2.2),
        (5.6, .44, .78, -.72, -.06, 1.8, 2.15), (6.8, .31, .58, -.54, -.02, 1.9, 2.1), (8.1, .17, .42, -.34, .03, 2, 2),
        (9.05, .06, .34, -.16, .06, 2, 2)], "Livery", n=58, k=11, cap_mat="Dark")
    model.add(root, body.ob)
    hood = Canopy(body, .42, 3.45, 4.0, 5.05, [(3.4, .6), (4.0, 1.0), (4.45, 1.08), (4.8, 1.05), (5.05, .93)], lean=-.05)
    model.add(root, *[move(g) for g in hood.glass([(4.0, 4.55), (4.55, 5.05)])], ao="none")
    for x in (4.0, 4.55, 5.04):
        model.add(root, hood.bow(x, .06, .026, "Olive"))
    model.add(root, *hood.sole(.06, .024, "Olive"), hood.pillar(.33, .05, .022, "Olive"), hood.pillar(.67, .05, .022, "Olive"),
              *hood.rail(4.0, 5.05, .06, .024, "Olive"), *hood.rail(4.0, 5.05, .04, .022, "Olive", t=np.pi*.27),
              hood.rail(4.0, 5.05, .04, .022, "Olive", t=np.pi/2)[0])
    model.add(root, box((.14, .44, .62), (4.72, 0, .62), "Leather", bevel=.05),
              lathe([(-.13, .05), (-.06, .13), (.05, .14), (.12, .06)], (4.55, 0, .86), (0, 0, 1), "Charcoal", 12))

    wing_ = [(.32, 2.72, 5.10, -.62, .14), (1.6, 2.82, 4.98, -.50, .13), (3.4, 3.02, 4.72, -.32, .115), (4.7, 3.2, 4.45, -.18, .10),
             (5.35, 3.36, 4.25, -.12, .09), (5.62, 3.52, 4.08, -.10, .085), (5.70, 3.68, 3.9, -.09, .08)]
    for side, tag in ((1, "R"), (-1, "L")):
        w = Foil(atlas, f"wing {tag}", wing_, "Livery", side=side, n=26, k=16)
        model.add(root, w.ob)
        # 20 mm gondola on a pylon, plus the inner wing gun
        g = A([3.55, side*2.35, -.92])
        model.add(root, tank(g, 1.75, .19, "Sky", seg=16, n=16), box((.62, .10, .34), g + (0, 0, .28), "Sky", bevel=.03),
                  tube([g - (.8, 0, 0), g - (1.35, 0, 0)], .055, "Gunmetal", 10), tube([g - (1.35, 0, 0), g - (1.62, 0, 0)], .078, "Gunmetal", 10),
                  tube([(3.1, side*1.62, -.50), (2.35, side*1.62, -.50)], .038, "Gunmetal", 8))
        model.add(root, Foil(atlas, f"tail {tag}", [(.05, 7.75, 9.0, .28, .085), (1.0, 7.98, 9.0, .30, .08), (1.62, 8.22, 8.9, .32, .07),
                                                     (1.80, 8.42, 8.75, .32, .06)], "Livery", side=side, n=14, k=12).ob)
        for k in range(6):
            x = 1.75 + k*.2
            y = body.width(x, -.02)
            model.add(root, tube([(x, side*(y - .04), -.02), (x + .10, side*(y + .07), -.03), (x + .2, side*(y + .09), -.04)], .055, "Copper", 7))
        model.add(root, box((1.3, .05, .035), (2.3, side*(body.width(2.3, .1) + .015), .09), "Charcoal"),
                  blister((2.9, side*(body.width(2.9, .28) - .02), .28), .5, .2, .13, "Slate", (0, side, .35)))
    fin = Foil(atlas, "fin", [(.1, 7.3, 9.12, 0, .09), (.55, 7.75, 9.32, 0, .085), (1.3, 8.2, 9.38, 0, .078), (1.8, 8.5, 9.3, 0, .07),
                              (2.0, 8.72, 9.1, 0, .06)], "Livery", axis="z", n=16, k=14)
    model.add(root, fin.ob, tank((3.35, 0, -1.18), 2.2, .28, "Sky"), box((.8, .12, .3), (3.4, 0, -.95), "Sky", bevel=.03),
              box((1.0, .5, .28), (5.0, 0, -.82), "Slate", bevel=.07), box((.03, .4, .18), (4.49, 0, -.84), "Dark"),
              tube([(5.35, 0, .74), (5.42, 0, 1.62)], [.04, .015], "Olive", 8), tube([(5.42, 0, 1.58), (8.75, 0, 1.96)], .008, "Dark", 4))

    model.node("Prop", "", (.86, 0, 0), (1, 0, 0), role="prop", spin=-1, radius=1.7, blades=3, tip=YELLOW)
    r = lambda k: .475*(1 - (1 - k)**1.9)**.8
    for a, b, mat in ((0, .12, "Crimson"), (.12, .19, "White"), (.19, .44, "Crimson"), (.44, .52, "White"), (.52, .78, "Crimson"),
                      (.78, .86, "White"), (.86, 1, "Crimson")):
        model.add("Prop", lathe([(-.86 + 1.02*k, r(k)) for k in np.linspace(a, b, 5)], (.86, 0, 0), (1, 0, 0), mat, 30), ao="prop")
    propeller(model, "Prop", (.80, 0, 0), 3, 1.7, .36, -1, tip="Yellow", root=.34)

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, SLATE, OLIVE, "#6d7981", scale=.62, seed=2)
        if tag == "fuselage":
            p.fill(SKY, p.over(-.30 - p.z + .06*np.sin(p.x*2.1)))
            p.fill(YELLOW, p.over(1.62 - p.x))
            sides(p, "07", 5.75, .12, .62)
            roundel(p, "xz", (6.75, .06), .40)
            ribs(p, 0, (1.62, 2.4, 3.3, 5.3, 6.2, 7.3, 8.1))
            ribs(p, 2, (.30, -.30), .01, .6)
        elif tag == "wing":
            if "lower" in p.tag:
                p.fill(SKY)
            p.fill(YELLOW, p.over(.16 - (p.x - np.interp(np.abs(p.y), [.3, 3.4, 5.6], [2.72, 3.02, 3.5])))*p.over(np.abs(p.y) - .6)*p.over(3.2 - np.abs(p.y)))
            roundel(p, "xy", (3.72, side*4.15), .56)
            ribs(p, 1, [side*v for v in (1.1, 2.0, 3.1, 4.85)])
            p.seam("xy", [(4.55, side*.6), (4.42, side*3.2), (4.1, side*5.3)], .014, .4)
        elif tag == "fin":
            p.fill(YELLOW, p.over(p.x - 8.72))
            p.seam("xz", [(8.72, .1), (8.72, 1.9)], .016, .35)
            ribs(p, 2, (.6, 1.1, 1.55), .01, .6)
        else:
            p.seam("xy", [(8.62, side*.2), (8.62, side*1.7)], .014, .4)
    return model, atlas, paint, dict(code="KX-07", name="Eisen-Zero", span=11.4, length=9.4)


# -------------------------------------------------------------- ME-J7 Shinden-Falke
def mej7():
    materials()
    model, atlas = Model("ME-J7", (5.2, 0, 0)), Atlas()
    root = model.name
    body = Body(atlas, "fuselage", [
        (.0, .10, .08, -.10, 0, 2, 2), (.35, .30, .22, -.28, -.02, 2, 2.1), (1.0, .48, .38, -.44, -.04, 2, 2.2),
        (2.2, .66, .54, -.58, -.05, 2, 2.4), (3.6, .76, .66, -.66, -.05, 1.9, 2.5), (5.0, .78, .74, -.66, -.04, 1.85, 2.5),
        (6.8, .70, .68, -.60, 0, 1.95, 2.3), (8.4, .56, .55, -.50, .02, 2, 2.1), (9.5, .46, .46, -.42, .02, 2, 2)], "Livery", n=56, k=12)
    model.add(root, body.ob)
    hood = Canopy(body, .42, 3.05, 3.75, 5.2, [(3.0, .62), (3.75, 1.10), (4.25, 1.20), (4.7, 1.14), (5.2, .84)], lean=-.05)
    model.add(root, *hood.glass([(3.75, 4.5), (4.5, 5.2)]), ao="none")
    for x in (3.75, 4.5, 5.18):
        model.add(root, hood.bow(x, .07, .03, "Charcoal"))
    model.add(root, *hood.sole(.07, .028, "Charcoal"), hood.pillar(.33, .06, .026, "Charcoal"), hood.pillar(.67, .06, .026, "Charcoal"),
              *hood.rail(3.75, 5.2, .07, .028, "Charcoal"), box((.16, .48, .7), (4.6, 0, .66), "Leather", bevel=.06),
              lathe([(-.13, .05), (-.05, .14), (.06, .14), (.13, .06)], (4.42, 0, .95), (0, 0, 1), "White", 12))
    for y, z in ((-.17, .02), (.17, .02), (-.15, -.2), (.15, -.2)):
        model.add(root, tube([(-.30, y, z), (.75, y, z)], .042, "Gunmetal", 9), tube([(-.42, y, z), (-.26, y, z)], .058, "Gunmetal", 9))
    nozzle(model, root, (9.42, 0, .02), .46, .95)

    wing_ = [(.55, 4.35, 7.6, -.22, .13), (2.3, 4.95, 7.45, -.16, .125), (3.6, 5.45, 7.55, -.10, .11), (5.4, 6.2, 7.75, -.02, .095),
             (6.2, 6.62, 7.75, .02, .085), (6.4, 6.9, 7.6, .03, .07)]
    for side, tag in ((1, "R"), (-1, "L")):
        model.add(root, Foil(atlas, f"wing {tag}", wing_, "Livery", side=side, n=28, k=16).ob,
                  Foil(atlas, f"canard {tag}", [(.3, 1.35, 2.35, -.08, .085), (1.3, 1.72, 2.42, -.06, .08), (1.85, 1.98, 2.42, -.05, .07),
                                                (1.98, 2.12, 2.36, -.05, .06)], "Livery", side=side, n=12, k=12).ob)
        # Boom behind the engine with its fin and outboard tailplane
        y = side*2.75
        model.add(root, skin(atlas, f"boom {tag}", [(5.6, .10, .10, -.08, 0, 2, 2), (6.4, .24, .24, -.22, 0, 2, 2), (7.6, .22, .22, -.2, 0, 2, 2),
                                                    (9.4, .13, .15, -.12, 0, 2, 2), (10.45, .05, .06, -.05, 0, 2, 2)], y, .02, 24, 7),
                  Foil(atlas, f"fin {tag}", [(-.1, 8.35, 10.35, y, .085), (.6, 8.85, 10.45, y, .08), (1.6, 9.45, 10.55, y, .072),
                                             (1.98, 9.75, 10.5, y, .06)], "Livery", axis="z", n=16, k=13).ob)
        tail = Foil(atlas, f"stab {tag}", [(0, 9.1, 10.25, .10, .08), (.9, 9.42, 10.25, .14, .075), (1.35, 9.66, 10.2, .16, .065),
                                           (1.46, 9.8, 10.1, .16, .05)], "Livery", side=side, n=12, k=11).ob
        model.add(root, move(tail, shift=(0, y, 0)))
        # Axial turbojet slung under the wing
        n = A([3.95, side*2.75, -.62])
        model.add(root, skin(atlas, f"pod {tag}", [(3.98, .50, .50, -.50, 0, 2, 2), (4.3, .56, .56, -.56, 0, 2, 2), (5.6, .58, .58, -.58, 0, 2, 2),
                                                   (7.0, .46, .46, -.46, 0, 2, 2), (7.5, .38, .38, -.38, 0, 2, 2)], n[1], n[2], 20, 8),
                  lathe([(-.02, .41), (-.05, .47), (.02, .53), (.16, .55), (.16, .5)], n, (1, 0, 0), "Copper", 26),
                  lathe([(-.02, .42), (.35, .40), (.35, .02)], n, (1, 0, 0), "Core amber", 22),
                  lathe([(-.16, .01), (.0, .13), (.26, .22), (.34, .23)], n, (1, 0, 0), "Gunmetal", 18))
        for k in range(10):
            a = 2*np.pi*k/10
            d = A([0, np.cos(a), np.sin(a)])
            model.add(root, box((.03, .07, .34), n + (.2, 0, 0) + d*.3, "Gunmetal", turn=np.stack([A([1, 0, 0]), np.cross(d, (1, 0, 0)), d], 1)))
        nozzle(model, root, (7.42, n[1], n[2]), .39, .7)

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, "#474e56", "#2f343a", "#69737c", scale=.55, seed=11)
        if tag == "fuselage":
            p.fill(CRIMSON, p.over(p.x - .42)*p.over(.68 - p.x))
            p.fill("#23272c", p.over(.42 - p.x))
            sides(p, "77", 2.6, .02, .66)
            roundel(p, "xz", (7.4, .06), .46)
            ribs(p, 0, (1.2, 2.05, 3.0, 5.35, 6.4, 8.3))
            ribs(p, 2, (.34,), .012, .6)
        elif tag == "wing":
            lead = np.interp(np.abs(p.y), [.55, 2.3, 3.6, 5.4, 6.2], [4.35, 4.95, 5.45, 6.2, 6.62])
            p.fill(CRIMSON, p.over(.26 - (p.x - lead))*p.over(np.abs(p.y) - .95)*p.over(4.1 - np.abs(p.y)))
            roundel(p, "xy", (7.02, side*5.0), .52)
            ribs(p, 1, [side*v for v in (1.4, 2.2, 3.3, 4.25, 5.8)])
            p.seam("xy", [(7.05, side*.8), (7.15, side*3.4), (7.4, side*6.0)], .016, .4)
        elif tag == "fin":
            p.fill(YELLOW, p.over(p.x - 10.0 - .1*(p.z > 1))*p.over(p.z - .1))
            p.fill(YELLOW, p.over(p.z - 1.72))
        elif tag == "stab":
            p.fill(YELLOW, p.over(np.abs(p.y) - 1.12))
        elif tag == "pod":
            ribs(p, 0, (4.5, 5.6, 6.6))
    return model, atlas, paint, dict(code="ME-J7", name="Shinden-Falke", span=12.8, length=10.6)


# ----------------------------------------------------------------- PZK-44 Kuro-Tiger
def pzk44():
    materials()
    model, atlas = Model("PZK-44", (0, 0, 0)), Atlas()
    root = model.name

    def slab(tag, profile, half, bevel=.0):
        """Side profile extruded across, one painted chart around it."""
        p = np.vstack([profile, profile[:1]])
        rows = A([np.column_stack([p[:, 0]*k, np.full(len(p), y), p[:, 1]*1.]) for y, k in ((-half, 1), (half, 1))])
        rows = np.concatenate([rows[:1] + (rows[1:] - rows[:1])*t for t in np.linspace(0, 1, 6)])
        uv = atlas.add(tag, rows, 1., rows[:, :-1].mean(1, keepdims=True))
        ends = []
        c = A(profile).mean(0)
        for s, y in ((-1, -half), (1, half)):
            q = A([[(1 - t)*c[0] + t*a, y, (1 - t)*c[1] + t*b] for t in (0, 1) for a, b in p]).reshape(2, -1, 3)
            g = atlas.add(f"{tag} side", q, 1., A([c[0], 0, c[1]]))
            ends.append(loft(q, "Livery", caps=(False, False), charts=[(0, len(p) - 1, g)], loop=False, angle=20))
        return [loft(rows[:, :-1], "Livery", caps=(False, False), charts=[(0, len(profile), uv)], angle=20), *ends]

    # Lower hull, then the wide upper hull with its sloped nose and engine deck
    model.add(root, *slab("belly", A([(-3.9, 1.0), (-3.3, .55), (3.4, .55), (3.9, 1.1), (3.9, 1.7), (-4.05, 1.7)]), 1.45))
    model.add(root, *slab("hull", A([(-4.25, 1.55), (-3.25, 2.28), (3.95, 2.34), (4.2, 1.55)]), 2.42))
    for side in (-1, 1):
        y = side*1.98
        path = A([(-3.75, 1.45), (-4.35, 1.28), (-4.55, .92), (-4.35, .55), (-3.3, .10), (3.1, .10), (4.1, .55), (4.3, .95), (4.1, 1.32), (3.6, 1.48)])
        fine = np.vstack([path[:1]] + [np.linspace(a, b, max(2, int(np.hypot(*(b - a))/.30)))[1:] for a, b in zip(np.vstack([path, path[:1]])[:-1], np.vstack([path, path[:1]])[1:])])
        for i in range(len(fine) - 1):
            a, b = fine[i], fine[i + 1]
            d = unit(A([b[0] - a[0], 0, b[1] - a[1]]))
            m = A([(a[0] + b[0])/2, y, (a[1] + b[1])/2])
            turn = np.stack([d, A([0, 1, 0]), np.cross(d, (0, 1, 0))], 1)
            L = np.hypot(*(b - a))
            model.add(root, box((L*.94, .86, .10), m, "Gunmetal", turn=turn), box((L*.24, .9, .17), m, "Charcoal", turn=turn))
        for i, x in enumerate(np.linspace(-2.75, 2.65, 7)):
            off = side*(.30 if i % 2 else .16)
            at = (x, y + off - side*.12, .74)
            model.add(root, lathe([(0, .62), (.06, .66), (.24, .66), (.24, .54), (.16, .46), (.18, .2), (.30, .17), (.30, .01)], at, (0, side, 0), "Olive", 20),
                      lathe([(.02, .70), (.22, .70), (.22, .63), (.02, .63)], at, (0, side, 0), "Rubber", 22, closed=True))
        for x, z, r in ((-3.95, .95, .52), (3.8, .95, .46)):
            model.add(root, lathe([(-.36, r*.9), (.36, r*.9), (.36, r*.5), (.44, r*.42), (.44, .01)], (x, y, z), (0, side, 0), "Slate", 12))
        # Hinged side skirts and mudguards
        for x in np.linspace(-2.9, 3.3, 6):
            model.add(root, box((1.2, .06, .50), (x, side*2.46, 1.52), "Olive" if int(x*2) % 2 else "Slate", bevel=.02))
        model.add(root, box((1.1, .92, .07), (-4.45, side*1.98, 1.66), "Olive", turn=rot((0, 1, 0), -14), bevel=.02),
                  lathe([(0, .13), (.2, .16), (.2, .13), (.12, .01)], (-3.6, side*1.9, 2.2), (-1, 0, .1), "Plate", 14),
                  tube([(3.75, side*.8, 2.2), (4.15, side*.8, 2.5), (4.2, side*.8, 2.95), (4.45, side*.8, 3.1)], .15, "Exhaust", 10),
                  tube([(-1.8, side*2.36, 2.3), (2.6, side*2.36, 2.34)], .035, "Copper", 6))
        for x in (1.9, 3.0):
            model.add(root, lathe([(0, .46), (.10, .46), (.10, .38), (.05, .02)], (x, side*1.05, 2.32), (0, 0, 1), "Charcoal", 18))
    model.add(root, lathe([(-.18, .3), (0, .26), (.12, .1)], (-3.72, -.9, 2.0), (-1, 0, .5), "Plate", 14), tube([(-3.85, -.9, 2.05), (-4.55, -.9, 2.1)], .05, "Gunmetal", 8),
              box((.34, .7, .3), (-3.45, .85, 2.2), "Slate", bevel=.05), box((.05, .5, .12), (-3.63, .85, 2.24), "Dark"))

    # Open octagonal flak turret
    model.node("Turret", "", (-.2, 0, 2.3), role="turret", facing=-1)
    base, top = octagon(2.0, 1.72, .5), octagon(1.62, 1.28, .5)
    rows = A([[(x - .2, y, z) for x, y in np.vstack([q, q[:1]])] for q, z in ((octagon(1.75, 1.5, .5), 2.3), (base, 2.75), (top, 4.0))])
    uv = atlas.add("turret", rows, 1.4, A([-.2, 0, 3.0]))
    model.add("Turret", loft(rows[:, :-1], "Livery", charts=[(0, 8, uv)], cap_mat="Dark", angle=15))
    rim = [(x - .2, y, 4.0) for x, y in top]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        model.add("Turret", tube([a, b], .06, "Olive", 6))
    model.add("Turret", prism(shift(octagon(.86, 1.2, .4), .55, 0), "xy", 3.9, 4.08, "Olive"), lathe([(0, .42), (.14, .38), (.14, .02)], (.5, .45, 4.05), (0, 0, 1), "Slate", 16),
              box((.2, 1.5, .95), (-1.9, 0, 3.35), "Charcoal", turn=rot((0, 1, 0), 17), bevel=.04))
    e = unit((-1, 0, .20))
    for y in (-.62, .62):
        for z in (3.1, 3.62):
            p = A([-1.4, y, z])
            model.add("Turret", box((1.3, .28, .32), p + e*.1, "Gunmetal", turn=np.stack([-e, A([0, 1, 0]), np.cross(-e, (0, 1, 0))], 1), bevel=.04),
                      tube([p + e*.6, p + e*3.5], [.085, .065], "Gunmetal", 10), tube([p + e*3.35, p + e*4.1], .10, "Charcoal", 10),
                      lathe([(0, .06), (.01, .001)], p + e*4.11, e, "Dark", 8))
    model.add("Turret", *[tube([(1.35, 1.0 + .18*(i % 2), 3.4 + .2*(i//2)), (.95, 1.25 + .18*(i % 2), 3.6 + .2*(i//2))], .085, "Charcoal", 8) for i in range(6)],
              tube([(.95, -.75, 4.05), (1.0, -.75, 6.0)], [.02, .008], "Charcoal", 5))
    truss(model, "Turret", (.75, 0, 4.05), (.75, 0, 4.75), .42, .035, 2, up=(1, 0, 0))
    model.node("Radar", "Turret", (.75, 0, 4.8), role="radar")
    model.add("Radar", box((.07, 1.75, .62), (.6, 0, 5.08), "Slate", bevel=.02), box((.4, .2, .2), (.78, 0, 5.05), "Charcoal", bevel=.03))
    for k in range(7):
        model.add("Radar", box((.03, .04, .66), (.55, (k - 3)*.27, 5.08), "Plate"))
    for z in (4.82, 5.08, 5.34):
        model.add("Radar", box((.03, 1.75, .04), (.55, 0, z), "Plate"))

    def paint(p):
        camo(p, "#67704f", "#4a525a", "#3b4038", scale=.62, seed=5, stretch=(.8, 1, 1))
        if p.tag == "hull":
            m = p.over(p.x + 3.95)*p.over(-3.62 - p.x)*p.over(2.3 - np.abs(p.y))*(p.n[..., 2] > .2)
            p.fill(YELLOW, m)
            ribs(p, 0, (-3.25, -1.9, 1.35, 3.3), .02, .45)
            ribs(p, 1, (-1.45, 0, 1.45), .016, .6)
        elif p.tag == "turret":
            sides(p, "44", -1.35, 3.3, .5)
            sides(p, "44", 1.0, 3.42, .42)
            for s in (-1, 1):
                k = p.y*s > .6
                p.fill(CRIMSON, p.poly("xz", [(-.62, 3.4), (-.02, 3.86), (-.02, 3.62), (-.32, 3.4), (-.02, 3.16), (-.02, 2.92)], k))
                roundel(p, "xz", (.38, 3.38), .24, k)
    return model, atlas, paint, dict(code="PZK-44", name="Kuro-Tiger", length=9.2, width=4.9)


# ---------------------------------------------------------------- DDG-58 Eisen-Kongo
def ddg58():
    materials()
    model, atlas = Model("DDG-58", (0, 0, 0)), Atlas()
    root = model.name
    model.add(root, ship(atlas, "hull", [
        (-17.6, .10, .04, 3.5, -.6, .02), (-15.5, 1.0, .55, 3.15, -1.5, .1), (-12, 2.0, 1.6, 2.75, -1.7, .3), (-6, 2.9, 2.75, 2.4, -1.7, .9),
        (2, 3.1, 3.0, 2.2, -1.7, 1.2), (9, 2.85, 2.6, 2.2, -1.6, .8), (14, 2.2, 1.7, 2.25, -1.2, .4), (17.2, 1.0, .5, 2.3, -.3, .1)]))
    # Citadel, superfiring turrets fore and aft
    model.add(root, prism(shift(octagon(7.2, 2.15, .6), .4, 0), "xy", 2.1, 3.3, "Plate"), prism(shift(octagon(4.6, 1.7, .6), -.5, 0), "xy", 3.3, 4.2, "Slate"),
              prism(shift(octagon(1.7, 1.25, .8), -7.7, 0), "xy", 2.3, 3.5, "Slate"))
    turret(model, "Turret_A", (-11.0, 0, 2.95), (2.6, 2.1, .95), 2, -1, .10)
    turret(model, "Turret_B", (-7.9, 0, 3.8), (2.6, 2.1, .95), 2, -1, .10)
    turret(model, "Turret_C", (9.4, 0, 2.95), (2.4, 2.0, .92), 2, 1, .10)
    turret(model, "Turret_D", (12.4, 0, 2.7), (2.2, 1.8, .85), 2, 1, .09)
    top = pagoda(model, root, (-4.4, 0, 3.6), [(1.3, 1.25, 1.35, .25, 0), (1.15, 1.05, 1.1, .32, .05), (1.1, .9, .95, .28, .1), (1.0, .78, .8, .3, .1),
                                               (.9, .62, .66, .26, .15), (.8, .46, .5, .3, .15)])
    model.add(root, box((.34, 2.7, .34), (-4.25, 0, top + .3), "Plate", bevel=.05), lathe([(0, .4), (.4, .3), (.5, .02)], (-4.25, 0, top + .4), (0, 0, 1), "Slate", 12),
              tube([(-4.2, 0, top + .6), (-4.2, 0, top + 2.6)], [.07, .03], "Charcoal", 7))
    model.node("Radar", "", (-4.2, 0, top + 1.35), role="radar")
    model.add("Radar", box((.08, 1.5, .6), (-4.28, 0, top + 1.35), "Plate", bevel=.02))
    funnel(model, root, (-.9, 0, 4.0), .62, 3.3)
    funnel(model, root, (2.1, 0, 3.6), .58, 3.1)
    mast(model, root, (4.6, 0, 3.2), 6.8, .12)
    for x in (-2.6, -.2, 2.2, 4.6, 6.6):
        for s in (-1, 1):
            flak(model, root, (x, s*2.45, 2.2 if abs(x) < 6 else 2.2), .72, (0, s), mat="Slate")
    for s in (-1, 1):
        model.add(root, *[tube([(x, s*(.55 + (17 + x)*.17 if x < -9 else 2.75), z), (x + 1.6, s*(.55 + (18.6 + x)*.17 if x < -10.6 else 2.8), z - .06)], .025, "Plate", 4)
                          for x, z in [(-15.5, 3.75), (-13.9, 3.55), (-12.3, 3.4)]])
    # Crane, wires and screws
    model.add(root, tube([(14.6, .9, 2.2), (14.6, .9, 3.6)], .14, "Charcoal", 8), tube([(14.6, .9, 3.5), (17.0, .3, 5.0)], .08, "Charcoal", 6),
              tube([(-17.2, 0, 3.6), (-17.3, 0, 4.7)], .04, "Charcoal", 5), tube([(-17.3, 0, 4.6), (-4.2, 0, top + 1.9)], .02, "Dark", 4),
              tube([(-4.2, 0, top + 1.9), (4.6, 0, 9.7)], .02, "Dark", 4), tube([(4.6, 0, 9.7), (16.6, 0, 2.8)], .02, "Dark", 4))

    def paint(p):
        if "deck" in p.tag:
            deck(p, .26)
            return
        camo(p, SLATE, "#454d4a", "#6d7a82", scale=.26, seed=8)
        p.fill("#22262b", p.over(.32 - p.z))
        p.fill(KEEL, p.over(.06 - p.z))
        sides(p, "58", -13.2, 1.7, 1.15, 0)
        for s in (-1, 1):
            roundel(p, "xz", (-11.2, 1.65), .62, p.y*s > 0)
        ribs(p, 0, np.arange(-14, 16, 2.6), .02, .72)
        ribs(p, 2, (1.35,), .02, .7)
    return model, atlas, paint, dict(code="DDG-58", name="Eisen-Kongo", length=34.8, beam=6.2)


# -------------------------------------------------------------- twin-engined bomber
def bomber():
    materials()
    model, atlas = Model("Bomber", (6.2, 0, 0)), Atlas()
    root = model.name
    body = Body(atlas, "fuselage", [
        (1.15, .78, .72, -.80, 0, 2, 2), (2.2, .92, .92, -1.0, -.02, 2.1, 2.1), (4.2, 1.0, 1.05, -1.12, -.04, 2.2, 2.3), (7.0, .98, 1.02, -1.08, -.02, 2.2, 2.3),
        (9.6, .78, .84, -.80, .04, 2.1, 2.1), (12.0, .50, .60, -.44, .1, 2, 2), (13.4, .30, .44, -.18, .14, 2, 2)], "Livery", n=50, k=11)
    model.add(root, body.ob)
    full = lambda x, r, z: arc(x, r, r, z, a0=0, a1=2*np.pi, n=25, power=2)
    greenhouse(model, root, [full(-.05, .06, -.05), full(.06, .34, -.05), full(.35, .58, -.04), full(.75, .72, -.03), full(1.16, .77, -.02)], width=.06, ribs_=(1, 2, 3, 4),
               stringers=(0, .125, .25, .375, .5, .625, .75, .875))
    greenhouse(model, root, [arc(2.3, .55, .12, .80), arc(2.75, .62, .55, .78), arc(3.6, .64, .62, .80), arc(4.5, .56, .40, .86), arc(4.9, .42, .14, .92)], width=.06)
    for x, z, a in ((8.4, .88, 1), (10.9, .62, 1)):
        model.add(root, lathe([(-.1, .52), (.12, .52), (.42, .38), (.54, .02)], (x, 0, z), (0, 0, 1), "Glasshouse", 18), ao="none")
        model.add(root, lathe([(-.1, .56), (.1, .56), (.1, .5)], (x, 0, z), (0, 0, 1), "Charcoal", 18), tube([(x, -.12, z + .22), (x + 1.4, -.12, z + .5)], .045, "Gunmetal", 7),
                  tube([(x, .12, z + .22), (x + 1.4, .12, z + .5)], .045, "Gunmetal", 7))
    wing_ = [(.6, 3.2, 7.4, -.35, .15), (3.4, 3.55, 6.9, -.12, .135), (7.2, 4.3, 6.4, .28, .11), (9.6, 4.95, 6.1, .52, .09), (10.2, 5.4, 5.95, .58, .07)]
    for side, tag in ((1, "R"), (-1, "L")):
        model.add(root, Foil(atlas, f"wing {tag}", wing_, "Livery", side=side, n=26, k=15).ob)
        model.add(root, radial(model, f"Prop_{tag}", (1.55, side*3.3, -.18), .84, 3.9, 4, 1.85, -1, atlas=atlas, tag=f"nacelle {tag}"))
        model.add(root, Foil(atlas, f"tail {tag}", [(.05, 11.6, 13.6, .42, .085), (2.4, 12.1, 13.5, .46, .08), (3.4, 12.5, 13.3, .48, .06)], "Livery", side=side, n=12, k=11).ob)
        for x in (5.2, 6.2):
            model.add(root, tank((x, side*1.55, -.95), 1.9, .2, "Charcoal", seg=12, n=12))
    model.add(root, Foil(atlas, "fin", [(.3, 11.2, 13.9, 0, .09), (1.6, 12.2, 14.1, 0, .08), (2.6, 12.9, 14.0, 0, .07), (2.9, 13.3, 13.8, 0, .05)], "Livery", axis="z", n=14, k=12).ob,
              tube([(5.6, 0, 1.0), (5.7, 0, 1.9)], [.05, .02], "Charcoal", 6))

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, SLATE, OLIVE, "#6d7981", scale=.36, seed=21)
        if tag == "fuselage":
            p.fill(SKY, p.over(-.42 - p.z))
            sides(p, "31", 9.1, .1, .8)
            roundel(p, "xz", (10.4, .12), .44)
            ribs(p, 0, np.arange(2.2, 13, 1.2), .014)
        elif tag == "wing":
            if "lower" in p.tag:
                p.fill(SKY)
            p.fill(CRIMSON, p.over(np.abs(p.y) - 5.6)*p.over(6.2 - np.abs(p.y)))
            roundel(p, "xy", (5.35, side*7.7), .82)
            ribs(p, 1, [side*v for v in (1.5, 4.6, 5.6, 6.2, 8.9)], .016)
        elif tag == "fin":
            p.fill(YELLOW, p.over(p.x - 13.2))
    return model, atlas, paint, dict(code="KB-31", name="Bomber", span=20.4, length=14)


# ------------------------------------------------------- twin-rotor assault helicopter
def chopper():
    materials()
    model, atlas = Model("Chopper", (4.2, 0, .2)), Atlas()
    root = model.name
    body = Body(atlas, "fuselage", [
        (1.3, .80, .78, -.84, -.02, 2.1, 2.1), (2.4, .92, .96, -.98, 0, 2.3, 2.3), (5.4, .90, .98, -.94, .02, 2.3, 2.3), (7.6, .62, .78, -.50, .12, 2.1, 2.1),
        (10.2, .24, .52, .02, .28, 2, 2), (11.4, .12, .44, .18, .32, 2, 2)], "Livery", n=44, k=10)
    model.add(root, body.ob)
    full = lambda x, r, z: arc(x, r, r, z, a0=0, a1=2*np.pi, n=25, power=2)
    greenhouse(model, root, [full(.0, .05, -.1), full(.12, .36, -.09), full(.45, .60, -.06), full(.9, .74, -.04), full(1.32, .80, -.03)], width=.07, ribs_=(1, 2, 3, 4),
               stringers=(0, .125, .25, .375, .5, .625, .75, .875))
    for side, tag in ((1, "R"), (-1, "L")):
        end = A([3.9, side*4.1, 1.25])
        truss(model, root, (3.9, side*.8, .35), end - (0, side*.4, .0), .62, .06, 4, up=(1, 0, 0), mat="Slate")
        model.add(root, tube([(3.9, side*.8, -.7), end - (0, 0, .2)], .07, "Slate", 7), lathe([(-.62, .30), (-.1, .42), (.35, .36), (.75, .14), (.75, .02)], end, (0, 0, 1), "Slate", 18),
                  lathe([(-.66, .36), (-.5, .40), (-.5, .3)], end, (0, 0, 1), "Yellow", 18))
        hub = end + (0, 0, .8)
        model.node(f"Rotor_{tag}", "", hub, (0, 0, 1), (1, 0, 0), role="rotor", spin=side, radius=3.55, blades=3, tip=YELLOW)
        model.add(f"Rotor_{tag}", lathe([(-.1, .16), (.12, .16), (.2, .02)], hub, (0, 0, 1), "Gunmetal", 12), ao="prop")
        model.node(f"Rotor_{tag}_blades", f"Rotor_{tag}", hub, (0, 0, 1), (1, 0, 0), role="blades")
        for k in range(3):
            t = rot((0, 0, 1), 120*k + 20)
            model.add(f"Rotor_{tag}_blades", box((2.95, .30, .04), hub + t @ A([1.65, 0, .06]), "Blade", turn=t), box((.42, .30, .042), hub + t @ A([3.33, 0, .06]), "Yellow", turn=t), ao="prop")
        model.add(root, tank((3.6, side*1.35, -.75), 1.8, .2, "Charcoal", seg=12, n=12), box((.5, .5, .08), (3.6, side*1.1, -.62), "Slate"),
                  Foil(atlas, f"tail {tag}", [(.05, 10.3, 11.5, .9, .08), (1.5, 10.6, 11.5, .95, .07), (1.7, 10.8, 11.4, .95, .05)], "Livery", side=side, n=10, k=10).ob)
    model.add(root, Foil(atlas, "fin", [(.3, 9.9, 11.7, 0, .09), (1.5, 10.7, 12.0, 0, .08), (1.9, 11.1, 11.9, 0, .06)], "Livery", axis="z", n=12, k=11).ob,
              lathe([(0, .3), (.3, .34), (.3, .2), (.05, .02)], (1.7, 0, -1.0), (-.4, 0, -1), "Charcoal", 14), tube([(1.6, -.12, -1.12), (.2, -.12, -1.3)], .05, "Gunmetal", 8),
              tube([(1.6, .12, -1.12), (.2, .12, -1.3)], .05, "Gunmetal", 8))

    def paint(p):
        tag, side = p.tag.split()[0], 1 if " R" in p.tag else -1
        camo(p, OLIVE, SLATE, "#737a5c", scale=.55, seed=14)
        if tag == "fuselage":
            p.fill(SKY, p.over(-.5 - p.z))
            sides(p, "23", 5.2, .1, .7)
            roundel(p, "xz", (6.9, .18), .4)
            ribs(p, 0, (2.3, 3.3, 4.5, 6.2, 7.7, 9), .014)
        elif tag == "fin":
            p.fill(YELLOW, p.over(p.x - 11.2))
    return model, atlas, paint, dict(code="FH-23", name="Chopper", span=15, length=12)


BUILDERS = dict(kx07=(kx07, 1024, 1.2), mej7=(mej7, 1024, 1.2), pzk44=(pzk44, 1024, 1.), ddg58=(ddg58, 2048, 1.6), bomber=(bomber, 1024, 1.6),
                chopper=(chopper, 1024, 1.4))
