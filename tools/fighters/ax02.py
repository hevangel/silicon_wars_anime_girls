"""AX-02 Redstone. x is measured from the spinner tip, z from the thrust line."""
import numpy as np

import paint as pt
from fx01 import circle, pt_round
from kit import (A, Atlas, Body, Foil, Model, blister, boolean, box, bvh, cast, copy, curve, flapper, frame, heal, lathe,
                 loft, material, mirror, move, patch, prism, remember, ribbon, rot, rounded, spread, tube, unit)
from parts import Canopy, cockpit, doors, finishes, gun, hang, leg, links, propeller, swing, tank, wheel

RED, INK, WHITE, BELLY = "#b3202c", "#2f3136", "#e8e4de", "#43464d"
CG = (3.35, 0, -.15)
SPEC = dict(code="AX-02", name="Redstone", team="AMD", span=12.5, length=10.16, height=4.5)
GULL = [(.3, -.315), (1.2, -.60), (1.75, -.772), (2.0, -.832), (2.25, -.855), (2.5, -.835), (3.0, -.755), (4.5, -.497), (6.25, -.196)]
PLAN = [(.3, 2.70, 5.32), (2.2, 2.66, 5.28), (2.6, 2.67, 5.20), (4.0, 2.72, 4.93), (5.4, 2.80, 4.62), (5.8, 2.88, 4.50),
        (6.0, 2.98, 4.39), (6.13, 3.12, 4.26), (6.21, 3.29, 4.11), (6.25, 3.55, 3.86)]
_LIFT, _PLAN = {}, {}


def lift(y):
    return float(curve(GULL, abs(y))[0][0])


def edge(y, s=0.):
    a, b = curve(PLAN, abs(y))[0]
    return a + (b - a)*s


def build(size, samples):
    finishes()
    material("Red", RED, .42, .1)
    material("Carbon", INK, .55, .15)
    material("Belly", BELLY, .5, .2)
    material("Grey", "#8b9095", .45, .35)
    material("Tip", "#e0953a", .5)
    material("Band", WHITE, .5)
    material("Mark", "#d8653a", .5)
    material("Strut", "#6d7278", .45, .45)
    model, atlas = Model("AX-02", CG), Atlas()
    root = model.name

    # ---------------------------------------------------------------- fuselage
    body = Body(atlas, "fuselage", [
        (1.72, .69, .68, -.74, -.02, 2, 2), (1.95, .715, .73, -.79, -.03, 2.05, 2.1), (2.8, .725, .765, -.82, -.03, 2.15, 2.2),
        (3.8, .70, .79, -.83, -.02, 2.1, 2.2), (4.7, .645, .99, -.825, 0, 1.8, 2.2), (5.45, .585, 1.085, -.79, .01, 1.6, 2.2),
        (6.77, .455, .885, -.70, .02, 1.65, 2.2), (8.0, .31, .625, -.545, .03, 1.8, 2.1), (9.0, .19, .42, -.37, .04, 2, 2),
        (9.8, .095, .27, -.15, .06, 2, 2), (10.08, .055, .19, -.03, .08, 2, 2), (10.16, .02, .13, .04, .085, 2, 2)],
        "Livery", n=84, k=13, cap_mat="Dark")
    hood = Canopy(body, .54, 3.90, 4.54, 5.42, [(3.8, .8), (4.54, 1.13), (4.85, 1.215), (5.1, 1.2), (5.42, 1.092)], lean=-.05, corner=(.34, .46))
    hood.carve((4.12, 5.22, .43), -.22)
    boolean(body.ob, prism(rounded([(7.36, -.15), (8.42, -.12), (8.42, .12), (7.36, .15)], .04), "xy", -2, -.06, "Bay"))
    heal(body.ob, body.ob, ["Livery"])
    model.add(root, body.ob, *cockpit(atlas, 4.24, 5.02, .43, -.22, .54, seat="Leather", trim="Steel"))
    model.add(root, *hood.glass([(4.54, 5.42)]), ao="none")
    model.add(root, hood.bow(4.54, .075, .02, "Red"), *hood.sole(.075, .018, "Red"), hood.bow(5.40, .07, .02, "Red"),
              hood.pillar(.34, .055, .018, "Red"), hood.pillar(.66, .055, .018, "Red"), *hood.rail(4.54, 5.42, .07, .02, "Red"))

    # Cowling with a rolled lip, segmented cowl flaps and the twin-row radial
    def hoop(x, r, n=52):
        t = np.linspace(-np.pi/2, 3*np.pi/2, n, endpoint=False)
        return np.stack([np.full(n, x), r*np.cos(t), -.025 + r*np.sin(t)], 1)
    prof = [(1.64, .75), (1.4, .752), (1.15, .748), (.95, .738), (.8, .718), (.7, .69), (.635, .652), (.61, .615), (.625, .585), (.68, .57)]
    rows = A([hoop(*q) for q in prof])
    uv = atlas.add("cowl", np.concatenate([rows, rows[:, :1]], 1), 1., rows.mean(1, keepdims=True))
    model.add(root, loft(rows, "Livery", (False, False), [(0, 52, uv)]))
    model.add(root, loft([hoop(.68, .57), hoop(.8, .6), hoop(1.2, .70), hoop(1.64, .735), hoop(1.64, .75)], "Dark", (False, False)))
    rows = A([hoop(1.655, .752), hoop(1.78, .772), hoop(1.90, .80), hoop(1.90, .785)])
    uv = atlas.add("cowlflap", np.concatenate([rows, rows[:, :1]], 1), 1., rows.mean(1, keepdims=True))
    model.add(root, loft(rows, "Livery", (False, False), [(0, 52, uv)]), loft([hoop(1.90, .785), hoop(1.655, .735), hoop(1.655, .752)], "Dark", (False, False)))
    model.add(root, lathe([(1.62, .72), (1.63, .01)], (0, 0, -.025), (1, 0, 0), "Dark", 40))
    axis = (1, 0, 0)
    model.add(root, lathe([(.60, .10), (.62, .16), (.70, .2), (.80, .255), (.88, .285), (.98, .29), (1.6, .29)], (0, 0, 0), axis, "Gunmetal", 28),
              lathe([(.865, .3), (.865, .32), (.895, .32), (.895, .3)], (0, 0, 0), axis, "Steel", 28, closed=True))
    for row, (x, off, mat) in enumerate(((1.03, 0, "Steel"), (1.36, 20, "Gunmetal"))):
        for k in range(9):
            a = np.radians(90 + 40*k + off)
            ray = A([0, np.cos(a), np.sin(a)])
            fins = [(.27, .075)]
            for j in range(9):
                r = .30 + j*.027
                fins += [(r, .112), (r + .011, .112), (r + .013, .088), (r + .025, .088)]
            fins += [(.545, .1), (.60, .092), (.625, .05), (.63, .01)]
            model.add(root, lathe(fins, (x, 0, -.012), ray, "Gunmetal", 14 if row == 0 else 9))
            if row == 0:
                side = np.cross(axis, ray)
                for s in (-1, 1):
                    b = A([.87, 0, 0]) + ray*.24 + side*s*.035
                    e = A([.965, 0, 0]) + ray*.555 + side*s*.075
                    model.add(root, tube([b, e], .0115, "Steel", 7), box((.09, .05, .075), e + (.03, 0, 0) + ray*.012, mat, np.column_stack([axis, side, ray]), .01))
                model.add(root, tube([A([1.13, 0, 0]) + ray*.55 + side*.11, A([1.3, 0, 0]) + ray*.52 + side*.13, A([1.5, 0, 0]) + ray*.4 + side*.13], .034, "Exhaust", 9))
    model.add(root, lathe([(1.17, .625), (1.17, .64), (1.19, .64), (1.19, .625)], (0, 0, -.012), axis, "Gunmetal", 40, closed=True))
    for s in (-1, 1):
        for y0, z0 in ((.40, -.68), (.56, -.55)):
            p = A([(1.78, s*(y0 - .05), z0 + .05), (1.95, s*y0, z0), (2.14, s*(y0 + .035), z0 - .035)])
            model.add(root, tube(p, .062, "Exhaust", 12), lathe([(0, .046), (.002, .001)], p[-1] + (.003, 0, 0), unit(p[-1] - p[-2]), "Dark", 12))

    # ------------------------------------------------------------------ wings
    for side, tag in ((1, "R"), (-1, "L")):
        y = lambda v: side*v
        at_ = np.concatenate([np.linspace(.3, 1.6, 8), np.linspace(1.75, 2.7, 11), np.linspace(2.95, 5.4, 11), 5.4 + .85*np.sin(np.linspace(.15, np.pi/2, 13))])
        wing = Foil(atlas, "wing " + tag, [(t, edge(t), edge(t, 1), lift(t), curve([(.3, .175), (2.2, .165), (4, .14), (6.25, .115)], t)[0][0]) for t in at_],
                    "Livery", side=side, at=at_, density=(1., .7))
        h = lambda t, s: (t, wing.x(t, s))
        slot = []
        for t in np.linspace(.88, 1.66, 7):
            x0, z0 = wing.x(t, 0), lift(t)
            q = rounded([(x0 - .2, z0 - .125), (x0 + .42, z0 - .09), (x0 + .42, z0 + .075), (x0 - .2, z0 + .105)], .05)
            slot.append(np.stack([q[:, 0], np.full(len(q), y(t)), q[:, 1]], 1))
        boolean(wing.ob, loft(slot, "Dark"))
        for t in np.linspace(.95, 1.60, 11):
            model.add(root, box((.16, .012, .2), (wing.x(t, 0) + .17, y(t), lift(t)), "Gunmetal"))
        bay_y, zc = 2.2, lift(2.2)
        leg_bay = rounded([(2.84, y(bay_y - .17)), (3.75, y(bay_y - .17)), (3.75, y(bay_y + .17)), (2.84, y(bay_y + .17))], .03)
        wheel_bay = rounded([(3.62, y(1.77)), (4.60, y(1.77)), (4.60, y(2.63)), (3.62, y(2.63))], .06)
        boolean(wing.ob, prism(leg_bay, "xy", -2.5, zc + .085, "Bay"))
        boolean(wing.ob, prism(wheel_bay, "xy", -2.5, zc + .115, "Bay"))
        parts = []
        parts.append(("Flap_in", flapper(wing, [h(.86, .80), h(2.12, .80)], "Livery", "Red"), "flap", [0, 48]))
        parts.append(("Flap_out", flapper(wing, [h(2.32, .80), h(3.86, .79)], "Livery", "Red"), "flap", [0, 48]))
        parts.append(("Aileron", flapper(wing, [h(3.9, .79), h(5.72, .76)], "Livery", "Red"), "aileron", [-22, 17]))
        heal(wing.ob, wing.ob, ["Livery"])
        model.add(root, wing.ob)
        for name, (piece, e0, e1), role, lim in parts:
            if side < 0:
                e0, e1 = e1, e0
            model.node(f"{name}_{tag}", "", e0, e1 - e0, role=role, side=side, limit=lim)
            model.add(f"{name}_{tag}", piece)

        # Main gear swings aft while the wheel turns flat
        R, tree = .40, wing.tree
        pivot = A([2.94, y(bay_y), zc - .03])
        hub = A([2.40, y(bay_y), -2.34 + R])
        d = unit(hub - pivot)
        length = np.linalg.norm(hub - pivot)
        turn = frame(d, (0, 1, 0)) @ frame((1, 0, .004), (0, 1, 0)).T
        plate = [(2.88, -.165), (3.33, -.165), (3.42, -.10), (3.60, -.10), (3.60, .10), (3.42, .10), (3.33, .165), (2.88, .165)]
        plate = patch(tree, [(a, y(bay_y) + b) for a, b in plate], "xy", -1, "Belly", .02, step=.08)
        upper = [tube([pivot, pivot + A([.44, 0, 0])], .062, "Strut", 16), tube([pivot + A([.40, 0, 0]), pivot + A([.47, 0, 0])], .078, "Steel", 16),
                 tube([pivot + (.02, -.13, 0), pivot + (.02, .13, 0)], .045, "Strut", 12)]
        upper += [box((.05, .1, .1), pivot + (k, 0, -.075), "Strut", bevel=.012) for k in (.12, .36)]
        swing(model, f"Gear_{tag}", [plate, *upper], pivot, turn)
        # "02" placard on the leg door, drawn in the down pose
        f = frame(d, (-1, 0, 0))
        g = A([[pivot + d*(.09 + .34*j) + A([0, 1, 0])*i*.15 + f[:, 2]*.172 for i in (-1, 0, 1)] for j in (0, .5, 1)])
        q, n = cast(bvh(move(copy_plate(model, f"Gear_{tag}"), None)), pivot + d*.26 - (2, 0, 0), (1, 0, 0))
        g += f[:, 2]*(np.dot(q - g[1, 1], f[:, 2]) + .004)
        uv = atlas.add("placard", g, 1.6)
        model.add(f"Gear_{tag}", loft(g, "Livery", charts=[(0, 2, uv)], loop=False), ao="none")
        model.node(f"Wheel_{tag}", f"Gear_{tag}", pivot + d*.44, role="gear")
        top = pivot + d*(length - R - .06)
        arm = A([0, y(-.128), 0])
        low = [tube([pivot + d*.42, top], .045, "Steel", 14), tube([top - d*.05, top + d*.02], .062, "Strut", 14),
               tube([top, top + arm*.55 + d*.03, top + arm + d*.14, hub + arm], [.045, .04, .03, .028], "Strut", 12),
               tube([hub + arm*1.1, hub - arm*.5], .035, "Steel", 12), *links(pivot + d*.46, top - d*.0, (1, 0, 0), .12)]
        low += wheel(hub, (0, side, 0), R, .20, "Grey", 9)
        for ob in low:
            model.add(f"Wheel_{tag}", ob, ao="gear")
        k = np.linspace(0, 1, 7)
        model.clip("Gear", f"Wheel_{tag}", "rotation", [0, *(.15 + .7*k), 1], [np.eye(3)] + [rot(d, -side*90*v*v*(3 - 2*v)) for v in k] + [rot(d, -side*90)])
        doors(model, tree, 3.635, 4.585, *sorted((y(1.785), y(2.615))), (f"Gear_door_in_{tag}", f"Gear_door_out_{tag}") if side > 0 else (f"Gear_door_out_{tag}", f"Gear_door_in_{tag}"), "Belly", opened=82)
        model.wheel_low = hub - (0, 0, R)

        # Three guns per wing. Only the inboard barrel stands proud.
        for k, gy in enumerate((2.76, 2.98, 3.20)):
            gx, gz = wing.x(gy, 0), lift(gy) + .01
            out = .46 if k == 0 else .03
            name = f"Gun_{tag}{k+1}"
            model.add(root, lathe([(-.015, .03), (-.02, .05), (.03, .058), (.2, .045)], (gx, y(gy), gz), axis, "Red" if k == 0 else "Dark", 16))
            gun(model, name, (gx - out, y(gy), gz), out + .25, .021 if k == 0 else .026, jacket=.24 if k == 0 else 0, rate=13, caliber=12.7)

        # Stores
        if True:
            ty, low_z = 1.02, -1.39
            model.node(f"Tank_{tag}", "", (3.39, y(ty), low_z), role="store")
            model.add(f"Tank_{tag}", tank((3.39, y(ty), low_z), 3.05, .315, "Carbon"),
                      loft([[(3.39 + a*1.0 + .1, y(ty) + b*.045, zz) for a, b in rounded([(-.42, 0), (-.2, 1), (.35, 1), (.5, 0), (.35, -1), (-.2, -1)], .12)] for zz in (-1.12, -.62)], "Belly"),
                      blister((2.45, y(ty), low_z + .275), .17, .13, .035, "Red", (-.22, 0, 1)),
                      lathe([(0, .318), (0, .322), (.02, .322), (.02, .318)], (3.0, y(ty), low_z), axis, "Dark", 26, closed=True),
                      lathe([(0, .318), (0, .322), (.02, .322), (.02, .318)], (3.75, y(ty), low_z), axis, "Dark", 26, closed=True))
            by = 3.45
            bz, wz = lift(by) - .17 - .37, lift(by)
            model.node(f"Bomb_{tag}", "", (3.55, y(by), bz), role="store")
            model.add(f"Bomb_{tag}", tank((3.5, y(by), bz), 1.95, .235, "Grey", nose=.3, tail=.5))
            for k in range(4):
                t = np.radians(45 + 90*k)
                ray = A([0, np.cos(t), np.sin(t)])
                fin_ = [A([a, y(by), bz]) + ray*b + np.cross(ray, axis)*c for c in (-.006, .006) for a, b in ((4.05, .1), (4.3, .3), (4.56, .3), (4.5, .02))]
                model.add(f"Bomb_{tag}", loft(A(fin_).reshape(2, 4, 3), "Grey", angle=20))
            model.add(f"Bomb_{tag}", loft([[(3.45 + a, y(by) + b*.04, zz) for a, b in rounded([(-.38, 0), (-.2, 1), (.3, 1), (.42, 0), (.3, -1), (-.2, -1)], .1)] for zz in (bz + .25, wz - .05)], "Belly"),
                      *[tube([(3.45 + k, y(by - .13), bz + .2), (3.45 + k, y(by), bz + .3), (3.45 + k, y(by + .13), bz + .2)], .016, "Gunmetal", 8) for k in (-.22, .22)])
        tip = A([wing.x(6.02, .16), y(6.02), lift(6.02) + .03])
        model.add(root, blister(tip, .24, .11, .05, "Red light" if side < 0 else "Green light", (0, 0, 1), unit((.4, y(1), .17))))
    y0 = -5.2
    model.add(root, tube([(edge(y0) + .05, y0, lift(y0) - .03), (edge(y0) - .12, y0, lift(y0) - .07), (edge(y0) - .52, y0, lift(y0) - .085)], [.022, .018, .010], "Red", 10))

    # ------------------------------------------------------------------- tail
    fin = Foil(atlas, "fin", [
        (.15, 7.6, 9.60, 0, .09), (.45, 7.85, 9.67, 0, .088), (.63, 8.0, 9.66, 0, .085), (1.1, 8.17, 9.59, 0, .085), (1.5, 8.32, 9.525, 0, .085),
        (1.75, 8.43, 9.45, 0, .085), (1.92, 8.51, 9.37, 0, .085), (2.04, 8.6, 9.25, 0, .085), (2.12, 8.71, 9.11, 0, .085), (2.155, 8.82, 8.97, 0, .09)],
        "Livery", axis="z", n=40)
    rudder, p, q = flapper(fin, [(.47, 8.86), (1.49, 8.86)], "Livery", "Red", horn=(1.485, 2.4, 8.60), clear=[(.47, 8.86), (1.49, 8.86)])
    heal(fin.ob, fin.ob, ["Livery"])
    model.add(root, fin.ob)
    model.node("Rudder", "", p, q - p, up=(1, 0, 0), role="rudder", side=0, limit=[-26, 26])
    model.add("Rudder", rudder, lathe([(0, .02), (.06, .018), (.08, .002)], (8.88, 0, 2.14), (0, 0, 1), "Red", 10))
    for side, tag in ((1, "R"), (-1, "L")):
        tail = Foil(atlas, "tail " + tag, [
            (.03, 8.40, 9.82, .17, .10), (.6, 8.46, 9.81, .17, .10), (1.4, 8.55, 9.76, .17, .095), (2.0, 8.64, 9.68, .17, .09),
            (2.25, 8.72, 9.60, .17, .09), (2.40, 8.84, 9.48, .17, .09), (2.47, 8.97, 9.35, .17, .09), (2.5, 9.1, 9.22, .17, .09)],
            "Livery", side=side, n=26, density=(.9, .7))
        el, p, q = flapper(tail, [(.2, 9.3), (2.04, 9.26)], "Livery", "Red", horn=(2.035, 2.9, 9.08), clear=[(-.05, 9.3), (2.04, 9.26)])
        heal(tail.ob, tail.ob, ["Livery"])
        model.add(root, tail.ob)
        if side < 0:
            p, q = q, p
        model.node(f"Elevator_{tag}", "", p, q - p, role="elevator", side=side, limit=[-26, 20])
        model.add(f"Elevator_{tag}", el)
    model.add(root, blister((10.12, 0, .085), .12, .07, .035, "Lamp", (0, 0, 1)))

    pivot, hub_dn, r = A([8.30, 0, -.36]), A([8.60, 0, -.945]), .165
    arm = np.linalg.norm(hub_dn - pivot)
    hub_up, yy = pivot + arm*unit((-1, 0, .02)), A([0, 1, 0])
    d = unit(hub_up - pivot)
    turn = frame(hub_dn - pivot, yy) @ frame(hub_up - pivot, yy).T
    fork = [tube([pivot, pivot + d*(arm - .24)], .045, "Strut", 12), tube([pivot + d*(arm - .28), pivot + d*(arm - .18)], .058, "Steel", 12),
            tube([pivot + (.0, -.1, 0), pivot + (0, .1, 0)], .03, "Strut", 10)]
    fork += [tube([pivot + d*(arm - .2) + yy*.02*s, pivot + d*(arm - .16) + yy*.075*s, hub_up + yy*.075*s], .02, "Steel", 8) for s in (-1, 1)]
    swing(model, "Tail_gear", [*fork, *wheel(hub_up, yy, r, .115, "Grey", 5)], pivot, turn)
    model.tail_low = hub_dn - (0, 0, r)
    doors(model, body.tree, 7.38, 8.40, -.13, .13, ("Tail_door_R", "Tail_door_L"), "Belly", opened=78)
    model.add(root, tube([(8.75, 0, -.42), (9.35, 0, -.36), (9.72, 0, -.27)], [.03, .026, .02], "Gunmetal", 9),
              tube([(9.72, 0, -.27), (9.83, 0, -.30), (9.80, 0, -.36)], .022, "Steel", 8))

    # --------------------------------------------------------------- fittings
    t = np.linspace(0, 2*np.pi, 20, endpoint=False)
    mast = lambda z, c, w: np.stack([6.28 + .03*(z - 1) + c*np.cos(t)*.5, w*np.sin(t)*.5, np.full(20, z)], 1)
    model.add(root, loft([mast(.88, .11, .05), mast(1.25, .075, .035), mast(1.52, .04, .025), mast(1.54, .02, .012)], "Red"))
    model.add(root, tube([(6.3, 0, 1.51), (8.62, 0, 2.0)], .0045, "Dark", 5), tube([(6.62, 0, .92), (8.62, 0, 2.0)], .0045, "Dark", 5), ao="none")
    model.add(root, blister((6.62, 0, .9), .16, .08, .05, "Red"), blister((1.42, 0, .715), .42, .2, .055, "Carbon"),
              blister((2.35, .3, .69), .22, .1, .035, "Carbon", (0, .35, 1)))

    # ------------------------------------------------------------------- prop
    model.node("Prop", "", (.41, 0, 0), axis, role="prop", spin=-1, radius=1.83, blades=3, tip="#e0953a")
    s = np.linspace(0, 1, 14)
    model.add("Prop", lathe([(k*.30, .132*np.sqrt(1 - (1 - k)**2)) for k in s] + [(.30, .13), (.30, .01)], (0, 0, 0), axis, "Red", 28),
              lathe([(-.002, .02), (.012, .034)], (0, 0, 0), axis, "Dark", 12),
              lathe([(.28, .10), (.29, .15), (.53, .155), (.56, .12), (.64, .11)], (0, 0, 0), axis, "Steel", 24), ao="prop")
    for k in range(3):
        a = np.radians(90 + 120*k)
        ray = A([0, np.cos(a), np.sin(a)])
        model.add("Prop", lathe([(.08, .1), (.2, .1), (.21, .115), (.25, .115), (.26, .085), (.34, .075)], (.41, 0, 0), ray, "Steel", 16), ao="prop")
        for b in range(6):
            w = np.radians(60*b)
            side_ = np.cross(axis, ray)
            c = A([.41, 0, 0]) + ray*.23 + (A(axis)*np.cos(w) + side_*np.sin(w))*.118
            model.add("Prop", lathe([(-.03, .014), (.03, .014), (.03, .001)], c, ray, "Gunmetal", 6), ao="prop")
    propeller(model, "Prop", (.41, 0, 0), 3, 1.83, .36, -1, tip="Tip", band="Band", tip_from=.92, root=.26, mark=("Mark", "Red"))
    return model, atlas, painter


def copy_plate(model, node):
    """Rebuild the leg door as an object, to seat the placard on it."""
    from kit import solid
    t = model.tris[node][0]
    p = t["p"].reshape(-1, 3)
    return solid(p, np.arange(len(p)).reshape(-1, 3), "Belly", fix=False)


# ---------------------------------------------------------------------- livery
def painter(p):
    x, y, z = p.x, p.y, p.z
    tag, side = p.tag.split()[0], (1 if " R" in p.tag else -1)
    if tag in ("panel", "placard"):
        c = p.p.reshape(-1, 3)
        mid = (c.min(0) + c.max(0))/2
        if tag == "panel":
            p.fill("#33363b")
            p.decal(pt.dials("steel").convert("RGBA"), mid, (0, 1, 0), (0, 0, 1), np.ptp(c[:, 2]))
        else:
            p.fill(BELLY)
            # Seen from ahead the port wing is on the right.
            p.decal(pt.text("02", style="Bold SemiCondensed"), mid, (0, -1, 0), (0, 0, 1), .2, "#f2efe9")
        return
    p.fill(RED)
    if tag in ("cowl", "cowlflap", "fuselage"):
        top = [(.5, .36), (1.9, .38), (3.2, .42), (4.12, .47)]
        band = p.below("xz", top, 1)*p.poly("xz", [(.4, -2), (4.12, -2), (4.12, .47), (3.80, .92), (3.7, 2), (.4, 2)])
        if tag == "fuselage":
            trim = p.poly("xz", [(3.02, .345), (4.14, .395), (4.19, .47), (3.84, .97), (3.78, .97), (4.06, .49), (3.02, .425)], np.abs(y) > .02)
            p.fill(INK, band)
            p.fill(WHITE, trim)
        else:
            p.fill(INK, band)
        p.fill(INK if tag != "fuselage" else BELLY, p.below("xz", [(.5, -.46), (1.9, -.46), (4.9, -.52), (6.5, -.46), (8.0, -.33), (9.2, -.12), (10.3, .06)]))
        for s in (-1, 1):
            face, u = (0, s, 0), (-s, 0, 0) if s > 0 else (1, 0, 0)
            if tag == "cowl":
                p.decal(pt.text("02", style="Bold SemiCondensed"), (1.17, 0, -.02), u, (0, 0, 1), .46, "#f2efe9", face)
            if tag == "fuselage":
                p.decal(pt.amd(), (6.66, 0, .07), u, (0, 0, 1), .46, "#f2efe9", face)
                p.decal(pt.text("/", 300, "arialbd.ttf", None), (5.33, 0, .07), u, (0, 0, 1), .5, "#f2efe9", face)
        if tag == "fuselage":
            soot = np.exp(-((z - .0)/.13)**2)*np.clip((x - 1.72)/.05, 0, 1)*np.clip((2.7 - x)/.8, 0, 1)
            p.fill("#4a372f", soot*.8)
            for at in (2.42, 3.12, 3.84, 4.42, 5.48, 6.0, 7.35, 8.0, 8.55, 9.1):
                p.seam("xz", [(at, -1.2), (at, 1.3)], .009, rivets=.09)
            p.seam("xz", [(1.7, .1), (3.84, .12), (5.48, .30), (8.0, .28), (9.8, .15)], .007, rivets=.12)
            p.seam("xz", [(1.7, -.35), (3.1, -.38)], .007, rivets=.1)
            p.seam("xz", [(5.0, -.30), (8.0, -.18), (9.6, .0)], .006, rivets=.14)
            for x0, x1, z0, z1 in ((2.52, 2.72, .13, .33), (2.8, 3.0, .13, .33), (2.0, 2.3, -.32, -.12), (5.05, 5.25, -.25, -.08), (7.5, 7.68, -.02, .16), (8.12, 8.27, .08, .22), (3.3, 3.6, -.18, .02)):
                p.seam("xz", pt_round(x0, x1, z0, z1, .025), .007, closed=True)
            p.seam("xz", [(5.44, .72), (5.95, .69)], .02, .15)
            p.seam("xy", [(1.7, 0), (3.84, 0)], .006, keep=z > .3)
        if tag == "cowl":
            for at in (.80, 1.02, 1.62):
                p.seam("xz", [(at, -1), (at, 1)], .009, rivets=.08)
            for h in (.36, -.46):
                p.seam("xz", [(.8, h), (1.64, h)], .008, rivets=.08)
        if tag == "cowlflap":
            a = np.arctan2(z + .025, y)
            k = np.abs((a/(2*np.pi)*20 + .5) % 1 - .5)*2*np.pi/20*.77
            p.shade *= 1 - .75*np.clip((.012 - k)/.006, 0, 1)
            p.fill("#1b1c20", p.over(1.672 - x))
            p.shade *= 1 - .3*np.clip((x - 1.84)/.05, 0, 1)
        return
    a = np.abs(y)
    if tag == "wing":
        k = np.linspace(.3, 6.25, 80)
        pl = curve(PLAN, k)
        lead, trail = np.interp(a, k, pl[:, 0]), np.interp(a, k, pl[:, 1])
        s = (x - lead)/np.maximum(trail - lead, .05)
        upper = "upper" in p.tag
        if not upper:
            p.fill(BELLY)
            p.fill(RED, p.over(lead + .07 - x))
        q = a - .16*np.clip(s, 0, 1)
        if upper:
            p.fill(INK, p.over(lead + .52 - .05*(a - 3.8) - x)*p.over(q - 3.84)*p.over(5.62 - a))
        else:
            p.fill(INK, p.over(lead + .08 - x)*p.over(q - 3.84)*p.over(5.62 - a))
        p.fill(WHITE, p.over(q - 3.42)*p.over(3.84 - q)*p.over(.785 - s)*(1 if upper else p.over(lead + .09 - x)))
        if upper and side > 0:
            p.decal(pt.amd(), (3.92, 4.95, 0), (0, 1, 0), (-1, 0, 0), .42, "#f2efe9")
        if side < 0 and upper:
            p.decal(pt.star(), (3.84, -4.86, 0), (0, 1, 0), (-1, 0, 0), .86)
        h = lambda t, f: (edge(t, f), side*t)
        span = lambda f, a0, a1: [h(t, f) for t in np.linspace(a0, a1, 9)]
        p.seam("xy", span(.24, .8, 5.9), .008, rivets=.11)
        p.seam("xy", span(.56, .8, 5.8), .007, rivets=.13)
        for t in (.84, 1.72, 2.24, 2.66, 3.32, 4.1, 5.0, 5.76):
            p.seam("xy", [h(t, .01), h(t, .99)], .008 if t != 2.66 else .013, .42 if t != 2.66 else .25, rivets=.12)
        p.seam("xy", span(.81, .86, 3.86), .012, .3)
        p.seam("xy", span(.79, 3.9, 5.72), .012, .3)
        for x0, x1, y0, y1 in ((3.55, 4.1, 2.75, 2.93), (3.55, 4.1, 2.97, 3.15), (3.55, 4.1, 3.19, 3.29), (4.2, 4.42, 2.9, 3.1), (4.62, 4.75, 4.3, 4.75)):
            p.seam("xy", pt_round(x0, x1, *sorted((side*y0, side*y1)), .025), .007, closed=True)
        if upper:
            for f0, f1, y0, y1 in ((.60, .72, 1.18, 1.32),):
                p.fill("#3a2023", p.poly("xy", [h(y0, f0), h(y1, f0), h(y1, f1), h(y0, f1)]))
        return
    if tag == "fin":
        for s in (-1, 1):
            p.decal(pt.arrow(), (8.79, 0, 1.2), (-s, 0, 0) if s > 0 else (1, 0, 0), (0, 0, 1), .52, "#f2efe9", (0, s, 0))
        p.seam("xz", [(8.86, .4), (8.86, 1.49), (8.60, 1.49), (8.60, 2.2)], .013, .28)
        for k in np.arange(.65, 2.0, .2):
            p.seam("xz", [(8.93, k), (9.7, k - .02)], .006, .62)
        p.seam("xz", [(8.92, .92), (9.4, .92), (9.4, .72), (9.7, .72)], .008)
        p.seam("xz", [(8.45, .5), (8.6, 1.49)], .006, .6, rivets=.12)
        p.seam("xz", [(8.0, .66), (8.86, .66)], .006, rivets=.1)
        return
    if tag == "tail":
        if "lower" in p.tag:
            p.fill(BELLY)
        p.seam("xy", [(9.3, side*.2), (9.26, side*2.04), (9.08, side*2.05), (9.08, side*2.6)], .012, .3)
        for k in np.arange(.4, 2.0, .24):
            p.seam("xy", [(9.36, side*k), (9.9, side*k)], .006, .62)
        for k in (.55, 1.15, 1.7):
            p.seam("xy", [(8.3, side*k), (9.28, side*k)], .006, rivets=.11)
        p.seam("xy", pt_round(9.58, 9.95, *sorted((side*.5, side*1.1)), .01), .006, closed=True)
