"""NV-09 Blackwell. x is measured from the nose, z from the propeller axis."""
import numpy as np

import paint as pt
from fx01 import circle, pt_round
from kit import (A, Atlas, Body, Foil, Model, blister, boolean, box, bvh, cast, curve, flapper, frame, heal, lathe, loft,
                 material, move, patch, prism, rot, rounded, tube, unit)
from parts import Canopy, cockpit, doors, finishes, gun, leg, links, propeller, swing, wheel

BLACK, SILVER, GREEN, WHITE = "#37393d", "#868b91", "#76b82a", "#eceeee"
CG = (4.45, 0, 0)
BOOM = 2.5
SPEC = dict(code="NV-09", name="Blackwell", team="NVIDIA", span=15.8, length=11.52, height=3.6)
WING = [(.2, 3.20, 6.56, .04, .155), (.6, 3.25, 6.53, .055, .155), (1.9, 3.38, 6.42, .11, .15), (2.5, 3.42, 6.34, .14, .15),
        (3.1, 3.5, 6.24, .175, .148), (5.0, 3.86, 5.92, .30, .135), (6.9, 4.22, 5.62, .43, .12), (7.35, 4.35, 5.50, .465, .115),
        (7.62, 4.5, 5.37, .48, .11), (7.80, 4.67, 5.22, .492, .11), (7.88, 4.82, 5.08, .497, .11), (7.9, 4.92, 4.99, .5, .11)]


def edge(y, s=0.):
    a, b, *_ = curve(WING, abs(y))[0]
    return a + (b - a)*s


def stroke(points, width):
    """Outline of a mitred polyline, for light strips."""
    p = A(points, float)
    t = unit(np.diff(p, axis=0))
    n = np.stack([-t[:, 1], t[:, 0]], 1)
    m = np.vstack([n[:1], (n[:-1] + n[1:])/(1 + np.sum(n[:-1]*n[1:], 1, keepdims=True)), n[-1:]])*width/2
    return np.vstack([p + m, (p - m)[::-1]])


def build(size, samples):
    finishes(.45, .2)
    material("Black", BLACK, .45, .2)
    material("Silver", SILVER, .45, .3)
    material("Green", GREEN, .42, .1)
    material("Neon", "#35c234", .3, glow=("#3dff2f", .9))
    material("Hub", "#54872f", .5, .25)
    material("Mark", "#b8672c", .5)
    material("Strut", "#9aa0a5", .4, .55)
    model, atlas = Model("NV-09", CG), Atlas()
    root, axis = model.name, (1, 0, 0)

    # --------------------------------------------------------------------- pod
    pod = Body(atlas, "pod", [
        (0, .02, -.03, -.07, -.05, 2, 2), (.03, .085, .035, -.135, -.05, 2, 2), (.1, .16, .115, -.215, -.05, 2, 2), (.28, .27, .25, -.345, -.05, 2, 2),
        (.58, .375, .40, -.475, -.04, 2.05, 2.05), (1.23, .49, .565, -.61, -.02, 2.1, 2.1), (1.9, .55, .63, -.665, 0, 2.15, 2.15),
        (2.7, .58, .665, -.67, .02, 2.1, 2.2), (3.6, .57, .80, -.66, .02, 1.95, 2.2), (4.6, .51, .80, -.60, .03, 1.75, 2.1), (5.0, .465, .725, -.55, .03, 1.75, 2.1),
        (5.9, .33, .50, -.40, .04, 1.9, 2), (6.6, .20, .335, -.23, .06, 2, 2), (7.1, .085, .19, -.03, .08, 2, 2), (7.3, .015, .1, .07, .085, 2, 2)],
        "Livery", n=86, k=13, xs=[.015, .06, .19, .42])
    hood = Canopy(pod, .55, 2.66, 3.18, 4.98, [(2.6, .7), (3.18, 1.0), (3.6, 1.125), (4.05, 1.09), (4.55, .92), (4.98, .738)], lean=-.05, corner=(.34, .5))
    hood.carve((2.86, 3.98, .43), -.02)
    boolean(pod.ob, prism(rounded([(1.20, -.19), (2.94, -.19), (2.94, .19), (1.20, .19)], .04), "xy", -2, -.045, "Bay"))
    heal(pod.ob, pod.ob, ["Livery"])
    tree = pod.tree
    model.add(root, pod.ob, *cockpit(atlas, 2.98, 3.78, .43, -.02, .55, seat="Leather", trim="Steel", yoke=True))
    model.add(root, *hood.glass([(3.18, 3.62), (3.62, 4.1), (4.1, 4.98)]), ao="none")
    for x in (3.18, 3.62, 4.1, 4.96):
        model.add(root, hood.bow(x, .055, .02, "Black"))
    model.add(root, *hood.sole(.05, .018, "Black"), hood.pillar(.34, .05, .018, "Black"), hood.pillar(.66, .05, .018, "Black"),
              *hood.rail(3.18, 4.98, .05, .018, "Black"), *hood.rail(3.18, 4.1, .042, .017, "Black", np.pi*.32))

    # Nose battery: two light guns above four heavy cannon
    for s, tag in ((1, "R"), (-1, "L")):
        gun(model, f"Gun_{tag}1", (.02, s*.12, .255), .62, .017, jacket=.3, rate=16, caliber=12.7)
        model.add(root, blister((.5, s*.12, .265), .62, .1, .055, "Black", (-.28, 0, 1), blunt=.55))
        for k, (gy, gz, gx) in enumerate(((.275, -.03, -.30), (.185, -.265, -.20)), 2):
            gun(model, f"Gun_{tag}{k}", (gx, s*gy, gz), .95, .030, brake=.19, rate=8, caliber=20 if k == 2 else 37)
            model.add(root, lathe([(.30, .035), (.29, .05), (.42, .072), (.62, .075), (.9, .04)], (0, s*gy, gz), axis, "Black", 16))
        q, n = cast(tree, (.60, s*3, .16), (0, -s, 0))
        model.add(root, blister(q - n*.015, .30, .1, .035, "Dark", n, blunt=.5), blister(q + n*.008, .07, .055, .028, "Neon", n, blunt=.5))
        # Light strips on both cheeks
        for path, w in (([(3.02, .47), (2.3, .0), (2.25, -.24), (2.02, -.46), (1.62, -.50)], .018), ([(2.42, .02), (2.36, -.02), (2.32, -.20)], .014),
                        ([(2.62, .36), (2.86, .39)], .016), ([(2.62, .31), (2.86, .34)], .016), ([(2.62, .26), (2.80, .283)], .016)):
            model.add(root, patch(tree, stroke(path, w), "xz", s, "Neon", .006, .0025, .06))
    model.add(root, blister((.07, 0, .045), .09, .05, .022, "Neon", (-.7, 0, .7)))
    model.add(root, tube([(1.02, .14, -.55), (1.05, .14, -.82)], [.016, .012], "Silver", 8))

    # ------------------------------------------------------------ booms, wings
    for side, tag in ((1, "R"), (-1, "L")):
        y = lambda v: side*v
        by = y(BOOM)
        boom = Body(atlas, "boom " + tag, [
            (2.12, .295, .295, -.30, 0, 2, 2), (2.35, .375, .385, -.45, -.02, 2, 2), (2.85, .465, .485, -.66, -.05, 2.15, 2.1), (3.6, .53, .52, -.735, -.06, 2.25, 2.2),
            (4.3, .54, .53, -.735, -.06, 2.25, 2.2), (5.2, .51, .53, -.66, -.04, 2.2, 2.2), (6.2, .43, .52, -.49, 0, 2.1, 2.1), (7.0, .36, .51, -.33, .07, 2, 2),
            (8.3, .285, .50, -.11, .18, 2, 2), (9.4, .225, .485, .10, .28, 2, 2), (10.3, .155, .465, .285, .37, 2, 2), (10.75, .08, .44, .33, .385, 2, 2), (10.84, .03, .41, .36, .385, 2, 2)],
            "Livery", n=84, k=12, y=by, cap_mat="Dark")
        chin = [np.stack([np.full(24, x), by + .235*k*np.cos(t), -.385 - .02*k + .135*k*np.sin(t)], 1) for t in [np.linspace(0, 2*np.pi, 24, endpoint=False)] for x, k in ((1.9, 1), (2.6, 1), (3.0, .9))]
        boolean(boom.ob, loft(chin, "Dark"))
        for k in (-.13, -.045, .045, .13):
            model.add(root, box((.03, .014, .27), (2.56, by + k, -.40), "Gunmetal"))
        well = prism(rounded([(4.36, by - .235), (6.40, by - .235), (6.40, by + .235), (4.36, by + .235)], .05), "xy", -2, .335, "Bay")
        boolean(boom.ob, well)
        heal(boom.ob, boom.ob, ["Livery"])

        wing = Foil(atlas, "wing " + tag, WING, "Livery", side=side, n=46, density=(1., .7))
        slot = [(np.stack([q[:, 0], np.full(len(q), y(t)), q[:, 1]], 1)) for t in (3.22, 3.62)
                for q in [rounded([(edge(t) - .2, curve(WING, t)[0][2] - .06), (edge(t) + .2, curve(WING, t)[0][2] - .05), (edge(t) + .2, curve(WING, t)[0][2] + .04), (edge(t) - .2, curve(WING, t)[0][2] + .05)], .03)]]
        boolean(wing.ob, loft(slot, "Dark"))
        boolean(wing.ob, well)
        h = lambda t, s: (t, wing.x(t, s))
        parts = [("Flap_in", flapper(wing, [h(.72, .80), h(1.96, .80)], "Livery", "Black"), "flap", [0, 45]),
                 ("Flap_out", flapper(wing, [h(3.08, .79), h(4.6, .78)], "Livery", "Black"), "flap", [0, 45]),
                 ("Aileron", flapper(wing, [h(4.68, .78), h(7.3, .75)], "Livery", "Black"), "aileron", [-24, 18])]
        heal(wing.ob, wing.ob, ["Livery"])
        model.add(root, boom.ob, wing.ob)
        for name, (piece, e0, e1), role, lim in parts:
            if side < 0:
                e0, e1 = e1, e0
            model.node(f"{name}_{tag}", "", e0, e1 - e0, role=role, side=side, limit=lim)
            model.add(f"{name}_{tag}", piece)
        tip = A([wing.x(7.72, .3), y(7.72), .51])
        model.add(root, blister(tip, .24, .12, .05, "Red light" if side < 0 else "Green light", (0, 0, 1), unit((.35, y(1), .05))))
        if side < 0:
            for t in (4.18, 4.34):
                q = A([edge(t), y(t), curve(WING, t)[0][2]])
                model.add(root, lathe([(-.022, .001), (-.018, .03), (.0, .048), (.03, .05)], q, axis, "Lamp", 18),
                          lathe([(-.006, .05), (-.008, .058), (.05, .062)], q, axis, "Gunmetal", 18))

        # Main leg folds aft into the boom
        R = .40
        pivot, hub_dn = A([4.62, by, -.20]), A([5.07, by, -1.86 + R])
        arm = np.linalg.norm(hub_dn - pivot)
        hub_up, yy = pivot + arm*unit((1, 0, .075)), A([0, 1, 0])
        d = unit(hub_up - pivot)
        turn = frame(hub_dn - pivot, yy) @ frame(hub_up - pivot, yy).T
        off = A([0, y(.16), 0])                         # the wheel hangs on one side of the leg
        n = np.cross(d, yy)
        strut = [*leg(pivot + off, hub_up + off - d*.05, .055, "Strut", .5), tube([hub_up + off*1.15 - d*.05, hub_up - off*.4], .036, "Steel", 12),
                 tube([pivot - (0, .2, 0), pivot + (0, .2, 0)], .045, "Strut", 12),
                 tube([pivot + off + d*.42, pivot - off*.9 + d*.05], .026, "Strut", 9), *links(pivot + off + d*arm*.54, pivot + off + d*(arm - .1), -n, .12)]
        swing(model, f"Gear_{tag}", [*strut, *wheel(hub_up - off*.12, (0, side, 0), R, .235, "Hub", 9)], pivot, turn)
        doors(model, boom.tree, 4.38, 6.38, by - .222, by + .222, (f"Gear_door_a_{tag}", f"Gear_door_b_{tag}"), "Silver", opened=88)
        model.wheel_low = hub_dn - (0, 0, R)

        # Radiator barrels either side of the boom, lit from inside
        for s in (-1, 1):
            def barrel(x, k, w=.262, hh=.335):
                t = np.linspace(-np.pi/2, 3*np.pi/2, 32, endpoint=False)
                c, q = np.cos(t), np.sin(t)
                cy = by + s*curve([(6.8, .315), (7.4, .30), (8.3, .24)], x)[0][0]
                return np.stack([np.full(32, x), cy + w*k*np.sign(c)*np.abs(c)**.8, .10 + hh*k*np.sign(q)*np.abs(q)**.8], 1)
            rows = A([barrel(*q) for q in ((6.88, .86), (6.93, .93), (7.05, .98), (7.25, 1.), (7.55, 1.), (7.85, .94), (8.08, .84), (8.22, .74))])
            uv = atlas.add(f"barrel {tag} {'out' if s == side else 'in'}", np.concatenate([rows, rows[:, :1]], 1), 1., rows.mean(1, keepdims=True))
            shell = loft(rows, "Livery", (False, False), [(0, 32, uv)])
            tree_ = bvh(shell)
            model.add(root, shell,
                      loft([barrel(6.88, .86), barrel(6.87, .82), barrel(6.90, .78), barrel(7.15, .8)], "Dark", (False, True)),
                      loft([barrel(8.22, .74), barrel(8.23, .70), barrel(8.2, .66), barrel(7.95, .7)], "Dark", (False, True)))
            for x, k, e in ((6.872, .845, .018), (8.232, .715, .016)):
                ring_ = barrel(x, k)
                model.add(root, tube(np.vstack([ring_, ring_[:2]]), e, "Neon", 7), ao="none")
            if s != side:                               # glowing louvres on the inboard face
                for k in range(5):
                    q, _ = cast(tree_, (7.36 + k*.08, by + s*3, .12), (0, -s, 0))
                    model.add(root, box((.04, .03, .28), q, "Neon", bevel=.012), ao="none")
            for k in range(5):
                model.add(root, box((.012, .4, .012), (7.02, by + s*.31, -.08 + k*.09), "Neon"), ao="none")
        # Turbo-supercharger and its pipes on the spine
        z0 = .515
        model.add(root, lathe([(0, .30), (.035, .31), (.05, .27), (.03, .24)], (5.92, by, z0 - .01), (0, 0, 1), "Exhaust", 28),
                  lathe([(-.02, .22), (.05, .215), (.085, .17), (.07, .13), (.02, .12)], (5.92, by, z0), (0, 0, 1), "Exhaust", 28),
                  lathe([(-.02, .125), (.03, .12), (.055, .06), (.06, .003)], (5.92, by, z0), (0, 0, 1), "Gunmetal", 20))
        for s in (-1, 1):
            model.add(root, tube([(4.28, by + s*.12, z0 - .05), (4.45, by + s*.12, z0 + .035), (5.2, by + s*.10, z0 + .04), (5.62, by + s*.08, z0 + .02), (5.75, by + s*.07, z0 - .03)],
                                 [.05, .06, .06, .055, .05], "Exhaust", 12))
        model.add(root, box((.9, .16, .03), (4.95, by, z0 + .015), "Exhaust", bevel=.012), blister((5.35, by - side*.25, z0 - .05), .5, .12, .08, "Exhaust", (0, -side*.4, 1)))

        # Exhaust and cooling pipes on the engine cheeks
        for s in (-1, 1):
            q, n = cast(boom.tree, (3.05, by + s*3, .13), (0, -s, 0))
            model.add(root, tube([q + (-.30, 0, 0) + n*.055, q + (.0, 0, 0) + n*.05, q + (.32, 0, 0) + n*.0], [.05, .055, .04], "Black", 14),
                      lathe([(0, .037), (.002, .001)], q + (-.303, 0, 0) + n*.055, (-1, 0, 0), "Dark", 14),
                      blister(cast(boom.tree, (3.35, by + s*3, -.33), (0, -s, 0))[0], .2, .1, .045, "Black", (0, s, 0)),
                      blister(cast(boom.tree, (6.55, by + s*3, -.12), (0, -s, 0))[0], .3, .14, .07, "Silver", (0, s, 0)) if s == side else
                      blister(cast(boom.tree, (2.95, by + s*3, .34), (0, -s, 0))[0], .22, .08, .04, "Black", (0, s, .6)))

        # ---------------------------------------------------------- fin, rudder
        fin = Foil(atlas, "fin " + tag, [
            (-.44, 10.72, 10.92, by, .1), (-.41, 10.58, 11.06, by, .1), (-.32, 10.42, 11.23, by, .1), (-.15, 10.26, 11.37, by, .1), (.1, 10.1, 11.475, by, .1),
            (.35, 10.01, 11.515, by, .1), (.55, 9.99, 11.52, by, .1), (.85, 10.07, 11.505, by, .098), (1.17, 10.21, 11.44, by, .095), (1.42, 10.36, 11.33, by, .092),
            (1.57, 10.48, 11.21, by, .09), (1.67, 10.60, 11.07, by, .09), (1.715, 10.70, 10.95, by, .09), (1.73, 10.78, 10.86, by, .1)], "Livery", axis="z", n=44)
        rudder, p, q = flapper(fin, [(-.46, 10.88), (1.75, 10.88)], "Livery", "Black")
        heal(fin.ob, fin.ob, ["Livery"])
        model.add(root, fin.ob)
        model.node(f"Rudder_{tag}", "", p, q - p, up=(1, 0, 0), role="rudder", side=side, limit=[-17, 17])
        model.add(f"Rudder_{tag}", rudder)

        # Tailplane carries one elevator between the booms
        tail = Foil(atlas, "tail " + tag, [
            (0, 10.12, 11.26, .39, .10), (2.5, 10.12, 11.26, .39, .10), (3.0, 10.14, 11.24, .39, .10), (3.22, 10.22, 11.16, .39, .10),
            (3.38, 10.35, 11.03, .39, .10), (3.45, 10.48, 10.9, .39, .10), (3.47, 10.6, 10.78, .39, .11)], "Livery", side=side, n=26, density=(.8, .6))
        el, p, q = flapper(tail, [(.0, 10.9), (2.27, 10.9)], "Livery", "Black", clear=[(-.1, 10.9), (2.64, 10.9)])
        heal(tail.ob, tail.ob, ["Livery"])
        model.add(root, tail.ob)
        if side < 0:
            p, q = q, p
        model.node(f"Elevator_{tag}", "", p, q - p, role="elevator", side=side, limit=[-22, 18])
        model.add(f"Elevator_{tag}", el)

        # --------------------------------------------------------------- prop
        px = 1.98
        node = f"Prop_{tag}"
        spin = side
        model.node(node, "", (px, by, 0), axis, role="prop", spin=spin, radius=1.6, blades=6, tip=GREEN)
        s_ = np.linspace(0, 1, 15)
        cone = [(k*.56, .305*(1 - (1 - k)**1.7)**.88) for k in s_]
        cut_ = [c for c in cone if c[0] < .36]
        model.add(node, lathe(cut_ + [(.36, np.interp(.36, *zip(*cone)))], (1.56, by, 0), axis, "Black", 36),
                  lathe([(.36, np.interp(.36, *zip(*cone)))] + [c for c in cone if c[0] > .36] + [(.565, .29), (.565, .01)], (1.56, by, 0), axis, "Green", 36),
                  blister((1.572, by, 0), .03, .03, .012, "Neon", (0, 0, 1)), ao="prop")
        propeller(model, node, (px, by, 0), 6, 1.6, .225, spin, tip="Green", tip_from=.9, root=.24, mark=("Mark", "Blade"))
    # Elevator mass balances, above and below
    for s in (-1, 1):
        c = A([10.98, 0, .39 + s*.30])
        model.add("Elevator_R", tube([(10.97, 0, .39 + s*.03), c], [.022, .016], "Black", 9), lathe([(-.03, .02), (-.02, .06), (0, .085), (.02, .06), (.03, .02)], c, (.12, 0, 1), "Black", 18))

    # Nose leg folds aft
    r = .275
    pivot, hub_dn, yy = A([1.40, 0, -.33]), A([1.10, 0, -1.86 + r]), A([0, 1, 0])
    arm = np.linalg.norm(hub_dn - pivot)
    hub_up = pivot + arm*unit((1, 0, -.012))
    d = unit(hub_up - pivot)
    n = np.cross(d, yy)
    turn = frame(hub_dn - pivot, yy) @ frame(hub_up - pivot, yy).T
    top = arm - r - .10
    strut = [tube([pivot, pivot + d*top*.6], .05, "Strut", 14), tube([pivot + d*top*.6, pivot + d*top], .036, "Steel", 14), tube([pivot - (0, .15, 0), pivot + (0, .15, 0)], .038, "Strut", 12),
             tube([pivot + d*top*.55, pivot + d*top*.66], .064, "Steel", 14), tube([pivot + d*(top - .04), pivot + d*(top + .03)], .055, "Strut", 14),
             *links(pivot + d*top*.62, pivot + d*top, n, .11)]
    strut += [tube([pivot + d*top + yy*.02*s, pivot + d*(top + .07) + yy*.1*s, hub_up + yy*.1*s], [.026, .026, .022], "Strut", 10) for s in (-1, 1)]
    strut += [tube([pivot + d*.4 + yy*.03*s, pivot + d*.03 + yy*.14*s], .02, "Strut", 8) for s in (-1, 1)]
    strut.append(tube([hub_up - yy*.12, hub_up + yy*.12], .026, "Steel", 10))
    swing(model, "Nose_gear", [*strut, *wheel(hub_up, yy, r, .155, "Hub", 7)], pivot, turn)
    model.tail_low, model.level = hub_dn - (0, 0, r), True
    doors(model, tree, 1.52, 2.92, -.178, .178, ("Nose_door_R", "Nose_door_L"), "Silver", opened=82)
    return model, atlas, painter


# ---------------------------------------------------------------------- livery
def painter(p):
    x, y, z = p.x, p.y, p.z
    words = p.tag.split()
    tag, side = words[0], (1 if "R" in words else -1)
    if tag == "panel":
        c = p.p.reshape(-1, 3)
        p.fill("#3a3d42")
        p.decal(pt.dials("glass").convert("RGBA"), (c.min(0) + c.max(0))/2, (0, 1, 0), (0, 0, 1), np.ptp(c[:, 2]))
        return
    p.fill(BLACK)
    if tag == "pod":
        p.fill(SILVER, p.below("xz", [(-.1, -.46), (1.35, -.46), (1.75, -.40), (2.15, -.41), (2.55, -.36), (3.3, -.22), (4.2, -.16), (5.5, -.10), (7.4, .02)]))
        for s in (-1, 1):
            face, u = (0, s, 0), (-s, 0, 0) if s > 0 else (1, 0, 0)
            p.decal(pt.squared("09"), (1.42, 0, .02), u, (0, 0, 1), .47, WHITE, face)
            p.decal(pt.text("BLACKWELL", style="SemiBold SemiCondensed"), (2.92, 0, -.24), u, (0, 0, 1), .105, "#c9cdd0", face)
            p.decal(pt.text("AF-NV09", style="Bold"), (1.18, 0, -.43), u, (0, 0, 1), .045, "#58c83a", face)
        for at in (.36, .92, 1.95, 2.62, 3.5, 4.3, 5.1, 5.9, 6.55):
            p.seam("xz", [(at, -1), (at, 1.2)], .008, rivets=.075)
        p.seam("xz", [(.36, .12), (.92, .22), (1.95, .3), (2.62, .33)], .007, rivets=.09)
        p.seam("xz", [(.92, -.3), (1.95, -.36), (3.5, -.35)], .007, rivets=.1)
        p.seam("xy", [(.36, 0), (2.62, 0)], .006, keep=z > 0)
        for x0, x1, z0, z1 in ((1.35, 1.6, -.52, -.42), (.98, 1.75, -.28, .30), (3.6, 3.9, -.42, -.25)):
            p.seam("xz", pt_round(x0, x1, z0, z1, .02), .006, .6, closed=True)
        return
    if tag == "boom":
        q = y - side*BOOM
        p.fill(SILVER, p.below("xz", [(2.0, -.32), (2.9, -.30), (3.25, -.42), (3.6, -.20), (4.2, -.13), (5.2, -.10), (6.3, -.06), (6.9, -.02), (7.6, -.2), (8.6, -.4)]))
        p.fill(SILVER, p.poly("xz", [(5.35, .47), (6.25, .30), (6.82, .28), (6.82, .7), (5.35, .7)]))
        # Emerald flash from the spinner over the top of the cowling
        ang = np.arctan2(z, q*side)
        width = np.interp(x, [2.1, 2.5, 3.0, 3.75], [1.25, .85, .5, .0])
        mid = np.interp(x, [2.1, 2.5, 3.0, 3.75], [1.0, 1.12, 1.25, 1.4])
        p.fill(GREEN, np.clip((width/2 - np.abs(ang - mid))*.4/p.texel + .5, 0, 1)*p.over(3.72 - x))
        p.fill(GREEN, p.over(x - 9.16)*p.over(9.25 - x))
        for s in (-1, 1):
            face, u = (0, s, 0), (-s, 0, 0) if s > 0 else (1, 0, 0)
            p.decal(pt.eye(), (6.45, side*BOOM, .16), u, (0, 0, 1), .33, GREEN, face)
            p.decal(pt.text("EGPU", style="Bold"), (9.62, side*BOOM, .345), u, (0, 0, 1), .06, GREEN, face)
            p.decal(pt.text("BOOST DRIVE", style="SemiBold"), (9.62, side*BOOM, .285), u, (0, 0, 1), .026, GREEN, face)
        soot = np.exp(-(q/.25)**2)*np.clip((x - 4.2)/.3, 0, 1)*np.clip((7.2 - x)/1.2, 0, 1)*(z > .35)
        p.fill("#40332c", soot*.6)
        for at in (2.36, 2.95, 3.72, 4.32, 5.3, 6.18, 6.84, 8.3, 8.95, 9.8):
            p.seam("xz", [(at, -1), (at, 1)], .008, rivets=.08)
        p.seam("xz", [(2.36, .08), (3.72, .07), (4.32, .06)], .007, rivets=.09)
        p.seam("xz", [(2.36, -.24), (4.32, -.36)], .007, rivets=.09)
        p.seam("xz", [(6.2, .32), (9.8, .42)], .006, rivets=.13)
        for x0, x1, z0, z1 in ((3.05, 3.5, -.28, .0), (8.5, 8.8, .12, .3), (9.3, 9.45, .22, .36)):
            p.seam("xz", pt_round(x0, x1, z0, z1, .02), .006, closed=True)
        return
    if tag == "barrel":
        if "out" in words:
            p.decal(pt.nvidia(), (7.62, 0, .12), (-side, 0, 0) if side > 0 else (1, 0, 0), (0, 0, 1), .185, WHITE, (0, side, 0))
        for at in (7.10, 7.92):
            p.seam("xz", [(at, -1), (at, 1)], .008, rivets=.07)
        return
    if tag == "wing":
        if "lower" in p.tag:
            p.fill(SILVER)
            p.fill(BLACK, p.over(np.interp(np.abs(y), [.2, 7.9], [3.4, 4.85]) - x))
        else:
            p.decal(pt.eye(), (4.86, side*5.45, 0), (0, 1, 0), (-1, 0, 0), .70, GREEN)
            p.decal(pt.text("NO STEP", style="SemiBold"), (4.3, side*1.35, 0), (0, 1, 0), (-1, 0, 0), .05, "#b43a32")
            p.fill("#a5322c", p.poly("xy", circle(4.85, side*1.25, .06)))
        h = lambda t, f: (edge(t, f), side*t)
        span = lambda f, a0, a1: [h(t, f) for t in np.linspace(a0, a1, 9)]
        p.seam("xy", span(.2, .6, 7.5), .008, rivets=.11)
        p.seam("xy", span(.55, .6, 7.4), .007, rivets=.13)
        for t in (.68, 1.35, 2.0, 3.04, 3.75, 4.64, 5.9, 6.75, 7.36):
            p.seam("xy", [h(t, .01), h(t, .99)], .008, rivets=.12)
        p.seam("xy", span(.80, .72, 1.96), .012, .3)
        p.seam("xy", span(.785, 3.08, 4.6), .012, .3)
        p.seam("xy", span(.765, 4.68, 7.3), .012, .3)
        for x0, x1, y0, y1 in ((3.75, 4.05, .95, 1.25), (5.35, 5.6, 1.1, 1.8), (4.7, 5.0, 3.3, 3.6), (5.45, 5.62, 5.0, 5.7)):
            p.seam("xy", pt_round(x0, x1, *sorted((side*y0, side*y1)), .03), .006, closed=True)
        for cx, cy in ((4.4, .95), (4.4, 1.7), (5.1, 1.7)):
            p.seam("xy", circle(cx, side*cy, .07), .006, closed=True)
        return
    if tag == "fin":
        p.fill(GREEN, p.below("xz", [(9.9, -.27), (11.6, -.29)]))
        p.decal(pt.eye(), (10.72, 0, .98), (-side, 0, 0) if side > 0 else (1, 0, 0), (0, 0, 1), .46, GREEN, (0, side, 0))
        p.seam("xz", [(10.88, -.6), (10.88, 1.8)], .013, .28)
        for k in (.05, .95, 1.3):
            p.seam("xz", [(10.88, k), (10.80, k), (10.80, k + .13), (10.88, k + .13)], .009, .35)
        p.seam("xz", pt_round(11.25, 11.6, .72, 1.15, .01), .007, closed=True)
        p.seam("xz", [(10.05, .55), (10.88, .6)], .006, rivets=.1)
        p.seam("xz", [(10.5, .6), (10.62, 1.6)], .006, rivets=.12)
        return
    if tag == "tail":
        if "lower" in p.tag:
            p.fill(SILVER)
        p.seam("xy", [(10.9, 0), (10.9, side*2.7)], .012, .3)
        for k in (.6, 1.2, 1.8):
            p.seam("xy", [(10.1, side*k), (11.3, side*k)], .006, rivets=.12)
        p.seam("xy", pt_round(11.05, 11.3, *sorted((side*.02, side*.6)), .01), .006, closed=True)
