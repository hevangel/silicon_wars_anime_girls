"""FX-01 Skyflow. x is measured from the spinner tip, z from the thrust line."""
import numpy as np

import paint as pt
from kit import (A, Atlas, Body, Foil, Model, blister, boolean, box, bvh, cast, copy, flapper, frame, heal, lathe,
                 loft, material, mirror, move, patch, prism, remember, ribbon, rot, rounded, spread, tube, unit)
from parts import Canopy, cockpit, doors, finishes, gun, hang, leg, links, propeller, swing, wheel

BLUE, WHITE, GOLD, GREY = "#22609f", "#dfe2e4", "#cfa347", "#aeb5bb"
CG = (2.95, 0, -.3)
SPAN, ROOT = 5.6, 2.6
TAN = .093


def wing_keys(side):
    out = []
    for y in np.append(np.sin(np.linspace(np.arcsin(.03), np.pi/2 - .035, 24))*SPAN, SPAN):
        c = max(ROOT*np.sqrt(max(0, 1 - (y/SPAN)**2)), .05)
        lead = 2.1 + .3*(ROOT - c)
        out.append((y, lead, lead + c, -.70 + TAN*y, .135 - .045*y/SPAN))
    return out


def build(size, samples):
    finishes()
    material("Gold", "#d8ab4a", .27, .82)
    material("Blue", BLUE, .42, .12)
    material("Pearl", WHITE, .42, .08)
    material("Strut", "#8b9197", .45, .4)
    material("Cover", GREY, .48, .15)
    model, atlas = Model("FX-01", CG), Atlas()
    root = model.name

    # ---------------------------------------------------------------- fuselage
    body = Body(atlas, "fuselage", [
        (.62, .335, .335, -.335, 0, 2, 2), (.8, .372, .378, -.43, -.01, 2.1, 2),
        (1.1, .405, .416, -.575, -.03, 2.25, 2.05), (1.72, .445, .446, -.80, -.06, 2.4, 2.1),
        (2.5, .47, .455, -.90, -.09, 2.4, 2.2), (3.36, .48, .467, -.92, -.1, 2.3, 2.2),
        (4.18, .472, .575, -.915, -.1, 2.0, 2.2), (4.94, .445, .655, -.885, -.1, 1.75, 2.2),
        (6.12, .352, .525, -.77, -.11, 1.8, 2.15), (7.2, .25, .446, -.62, -.08, 1.9, 2.1),
        (8.2, .155, .425, -.515, -.02, 2, 2.1), (8.84, .062, .41, -.45, 0, 2, 2)], "Livery", n=90, k=13, cap_mat="Dark")

    wells = [prism(rounded([(7.38, -.105), (8.33, -.085), (8.33, .085), (7.38, .105)], .04), "xy", -2, -.12, "Bay")]

    # Canopy and cockpit
    hood = Canopy(body, .30, 3.36, 3.86, 4.94, [(3.3, .5), (3.86, .74), (4.2, .80), (4.52, .785), (4.94, .665)], lean=-.06)
    hood.carve((3.62, 4.52, .37), -.52)
    boolean(body.ob, wells[0])
    heal(body.ob, body.ob, ["Livery"])
    model.add(root, body.ob)
    model.add(root, *cockpit(atlas, 3.72, 4.32, .37, -.52, .30))
    model.add(root, *hood.glass([(3.86, 4.50), (4.50, 4.94)]), ao="none")
    model.add(root, hood.bow(3.86, .055, .022, "Gold"), *hood.sole(.055, .02, "Gold"),
              hood.bow(4.50, .055, .022, "Gold"), hood.bow(4.925, .04, .018, "Gold"),
              hood.pillar(.33, .045, .02, "Gold"), hood.pillar(.67, .045, .02, "Gold"),
              *hood.rail(3.86, 4.94, .055, .02, "Gold"))
    top = hood.section(3.86, np.pi/2)
    model.add(root, box((.05, .05, .07), top + (0, 0, .04), "Gold", bevel=.012),
              tube([top + (-.045, -.04, .085), top + (-.045, .04, .085)], .035, "Gold", 14))

    # ------------------------------------------------------------------ wings
    for side, tag in ((1, "R"), (-1, "L")):
        y = lambda v: side*v
        wing = Foil(atlas, "wing " + tag, wing_keys(side), "Livery", side=side, n=42, density=(1., .72))
        at = lambda t, s: (t, wing.x(t, s))
        # Gear geometry is laid out retracted, so the covers match the skin.
        lift = lambda v: -.70 + TAN*v
        pivot = A([2.52, y(.80), lift(.80) - .015])
        hub_up = A([2.92, y(1.80), lift(1.80) - .012])
        d = unit(hub_up - pivot)
        n_up = unit(np.cross(d, (1, 0, 0)))
        n_up = n_up if n_up[2] < 0 else -n_up
        R = .36
        # Bay: leg slot and wheel circle, sheared to the dihedral.
        across = A([-d[1], d[0]])
        ang = np.linspace(0, 2*np.pi, 30, endpoint=False)
        disc = np.stack([hub_up[0] + (R + .045)*np.cos(ang), hub_up[1] + (R + .045)*np.sin(ang)], 1)
        a, b = pivot[:2] - d[:2]*.09, hub_up[:2]
        slot = [a + across*.10, b + across*.13, b - across*.13, a - across*.10]
        shear = np.eye(3)
        shear[2, 1] = side*TAN
        for shape, roof in ((disc, .075), (slot, .045)):
            boolean(wing.ob, move(prism(shape, "xy", -2.5, -.70 + roof, "Bay"), shear))
        flap, p, q = flapper(wing, [at(.80, .775), at(2.45, .775)], "Livery", "Blue")
        ail, r, s = flapper(wing, [at(2.62, .77), at(5.12, .73)], "Livery", "Blue")
        heal(wing.ob, wing.ob, ["Livery"])
        model.add(root, wing.ob)
        for name, piece, e0, e1, role, lim in ((f"Flap_{tag}", flap, p, q, "flap", [0, 52]),
                                               (f"Aileron_{tag}", ail, r, s, "aileron", [-24, 18])):
            if side < 0:
                e0, e1 = e1, e0
            model.node(name, "", e0, e1 - e0, role=role, side=side, limit=lim)
            model.add(name, piece)

        # Main gear
        tree = wing.tree
        cover_edge = []
        far = np.arctan2(*(d[:2][::-1]))
        for t in np.linspace(far + np.pi*.5, far + np.pi*1.5, 17):
            cover_edge.append(hub_up[:2] + (R + .03)*A([np.cos(t), np.sin(t)]))
        neck = [a - across*.085, a + across*.085]
        # Fairing narrows from the wheel disc to the leg.
        wide = [cover_edge[0]] + [c for c in cover_edge[1:5]] + [hub_up[:2] - d[:2]*.47 + across*.1] + [neck[1], neck[0]] \
            + [hub_up[:2] - d[:2]*.47 - across*.1] + [c for c in cover_edge[12:]]
        cover = patch(tree, wide, "xy", -1, "Cover", .02, step=.045)
        outer = [hub_up[:2] + (R + .03)*A([np.cos(t), np.sin(t)]) for t in np.linspace(far - np.pi*.49, far + np.pi*.49, 17)]
        flapdoor = patch(tree, outer, "xy", -1, "Cover", .016, step=.05)
        foot = hub_up - d*0
        inside = foot + n_up*.10
        strut = leg(pivot, inside + d*.02, .047, "Strut")
        strut += [tube([inside, foot - n_up*.09], .032, "Steel", 12), *links(pivot + d*.62 + n_up*.03, pivot + d*.92 + n_up*.09, -np.cross(d, n_up), .11),
                  *[box((.03, .05, .06), pivot + d*k + n_up*.06, "Gunmetal", frame(d, n_up), .008) for k in (.3, .66)]]
        strut += wheel(foot - n_up*.005, -n_up, R, .19, spokes=6)
        d_dn = unit((-.22, y(.13), -.93))
        n_dn = unit(A([0, y(-1), 0]) - np.dot([0, y(-1), 0], d_dn)*d_dn)
        turn = frame(d_dn, n_dn) @ frame(d, n_up).T
        if np.linalg.det(turn) < 0:
            raise ValueError("gear frame flipped")
        swing(model, f"Gear_{tag}", [cover, *strut], pivot, turn)
        # Drag brace, in the down pose, folds with the leg.
        e = hub_up[:2] + d[:2]*(R + .03)
        t = across*.2
        e0, _ = cast(tree, (*(e - t), -9), (0, 0, 1))
        e1, _ = cast(tree, (*(e + t), -9), (0, 0, 1))
        hang(model, f"Well_door_{tag}", flapdoor, e0, e1, 98*(1 if (np.cross(e1 - e0, hub_up - e0) @ A([0, 0, 1])) < 0 else -1))
        model.wheel_low = (foot - pivot) @ turn.T + pivot - (0, 0, R)

        # Cannon in its fairing, with the stub port outboard of it
        gx, gy = wing.x(1.9, 0), 1.9
        gz = lift(gy) + .005
        model.add(root, lathe([(-.30, .034), (-.29, .058), (-.02, .075), (.16, .088), (.42, .07), (.6, .01)],
                              (gx, y(gy), gz), (1, 0, 0), "Pearl", 18))
        gun(model, f"Gun_{tag}", (gx - .90, y(gy), gz), .8, .027, jacket=.0, rate=11, caliber=20)
        model.add(f"Gun_{tag}", lathe([(0, .027), (.01, .036), (.12, .036), (.13, .027)], (gx - .82, y(gy), gz), (1, 0, 0), "Gunmetal", 14))
        model.add(root, lathe([(-.09, .02), (-.1, .045), (-.08, .056), (.15, .062), (.3, .02)],
                              (wing.x(2.12, 0), y(2.12), lift(2.12)), (1, 0, 0), "Pearl", 16),
                  lathe([(-.085, .03), (-.084, .001)], (wing.x(2.12, 0), y(2.12), lift(2.12)), (1, 0, 0), "Dark", 12))
        # Ammo bulges on top
        for (bx, by), size, h, m in (((3.36, 2.12), (1.0, .23), .075, "Pearl"), ((3.18, 1.39), (.64, .28), .06, "Blue")):
            c, nn = cast(tree, (bx, y(by), 5), (0, 0, -1))
            model.add(root, blister(c - nn*.012, *size, h, m, nn, blunt=.42))
        # Radiator duct
        rx, half, low = 3.02, .33, -1.15
        def duct(x, k, drop, lift_=0.):
            t = np.linspace(0, 2*np.pi, 24, endpoint=False)
            c, s_ = np.cos(t), np.sin(t)
            zt = -.70 + .06
            zm, h = (zt + drop)/2, (zt - drop)/2
            return np.stack([np.full(24, x), y(.985) + half*k*np.sign(c)*abs(c)**.4, zm + h*k**.5*np.sign(s_)*abs(s_)**.4], 1)
        shell = loft([duct(rx + .22, .86, low + .05), duct(rx + .01, .9, low + .035), duct(rx, .95, low + .01), duct(rx + .04, 1, low),
                      duct(rx + .5, 1, low - .02), duct(4.0, .97, low + .03), duct(4.12, .95, low + .05)], "Pearl", cap_mat="Dark")
        model.add(root, shell)
        for k in range(5):
            model.add(root, box((.02, .55, .012), (rx + .1, y(.985), low + .07 + k*.055), "Gunmetal"))
        # Wing tip lamp
        tip = A([wing.x(5.42, .1), y(5.42), lift(5.42)])
        model.add(root, blister(tip, .19, .1, .045, "Red light" if side < 0 else "Green light", (0, 0, 1), unit((.5, y(1), 0))))

        # Root fillet
        def fillet(x):
            from kit import curve
            za, yc, w = curve([(2.12, -.60, .52, 0), (2.5, -.36, .70, 0), (3.0, -.26, .77, 0), (3.6, -.25, .775, 0), (4.3, -.31, .77, 0),
                               (4.7, -.37, .73, 0), (5.2, -.46, .57, .4), (5.7, -.56, .36, .85), (6.1, -.645, .20, 1)], x)[0]
            ya = body.width(x, za) - .012
            s = min(1, (x - wing.x(yc, 0))/(wing.x(yc, 1) - wing.x(yc, 0)))
            # Aft of the trailing edge the fillet slides into the fuselage side.
            zc = (1 - w)*(wing.surface(min(yc, .73) if x > 4.6 else yc, A([max(s, .001)]), 1)[0][2] + .004) + w*(za - .02)
            p0, p1, p2 = A([ya, za]), A([body.width(x, zc + .06) + .05, zc + .035]), A([yc, zc])
            u = np.linspace(0, 1, 12)[:, None]
            bez = (1-u)**2*p0 + 2*u*(1-u)*p1 + u*u*p2
            k = 1 - w
            low_ = [[yc - .02*k - .004, zc - .03*k - .004], [max(.05, yc - .28), zc - .075*k - .01], [max(.04, ya - .16), za]]
            r_ = np.vstack([bez, low_])
            return np.column_stack([np.full(len(r_), x), y(1)*r_[:, 0], r_[:, 1]])
        rows = A([fillet(x) for x in np.unique(np.concatenate([np.linspace(2.12, 6.1, 44)]))])
        uv = atlas.add("fillet " + tag, rows[:, :12], .8, rows[:, 13:14])
        f = loft(rows, "Livery", charts=[(0, 11, uv), (11, 15, uv[:, [11]*5])], angle=60)
        model.add(root, f)

    # ------------------------------------------------------------------- tail
    fin = Foil(atlas, "fin", [
        (-.47, 8.50, 8.98, 0, .11), (-.42, 8.46, 9.17, 0, .10), (-.30, 8.4, 9.34, 0, .095), (-.1, 8.3, 9.47, 0, .09),
        (.1, 8.1, 9.54, 0, .085), (.3, 7.86, 9.55, 0, .082), (.44, 7.72, 9.54, 0, .08), (.52, 7.89, 9.53, 0, .08),
        (.68, 8.06, 9.49, 0, .08), (.9, 8.18, 9.42, 0, .08), (1.1, 8.28, 9.34, 0, .078), (1.3, 8.43, 9.22, 0, .075),
        (1.42, 8.56, 9.11, 0, .075), (1.5, 8.67, 9.01, 0, .075), (1.55, 8.78, 8.93, 0, .075), (1.565, 8.84, 8.87, 0, .08)],
        "Livery", axis="z", n=46)
    rudder, p, q = flapper(fin, [(-.47, 8.86), (1.33, 8.86)], "Livery", "Blue", horn=(1.325, 1.7, 7.2))
    heal(fin.ob, fin.ob, ["Livery"])
    model.add(root, fin.ob)
    model.node("Rudder", "", p, q - p, up=(1, 0, 0), role="rudder", side=0, limit=[-28, 28])
    model.add("Rudder", rudder, lathe([(0, .022), (.05, .02), (.07, .002)], (8.855, 0, 1.55), (0, 0, 1), "Blue", 10),
              box((.05, .012, .02), (9.55, 0, .12), "Gunmetal"))
    for side, tag in ((1, "R"), (-1, "L")):
        tail = Foil(atlas, "tail " + tag, [
            (.02, 7.74, 9.17, .13, .09), (.3, 7.78, 9.19, .13, .09), (.7, 7.9, 9.21, .13, .088), (1.05, 8.05, 9.20, .13, .085),
            (1.35, 8.23, 9.13, .13, .08), (1.53, 8.4, 9.02, .13, .08), (1.64, 8.55, 8.89, .13, .08), (1.69, 8.7, 8.77, .13, .08)],
            "Livery", side=side, n=26, density=(.9, .7))
        el, p, q = flapper(tail, [(.125, 8.66), (1.43, 8.66)], "Livery", "Blue", horn=(1.425, 1.9, 7.2), clear=[(-.05, 8.66), (1.43, 8.66)])
        heal(tail.ob, tail.ob, ["Livery"])
        model.add(root, tail.ob)
        if side < 0:
            p, q = q, p
        model.node(f"Elevator_{tag}", "", p, q - p, role="elevator", side=side, limit=[-26, 22])
        model.add(f"Elevator_{tag}", el)

    # Tail wheel folds forward
    pivot = A([8.22, 0, -.40])
    hub_dn = A([8.66, 0, -.83])
    arm = np.linalg.norm(hub_dn - pivot)
    hub_up = pivot + arm*unit((-1, 0, .16))
    side = A([0, 1, 0])
    turn = frame(hub_dn - pivot, side) @ frame(hub_up - pivot, side).T
    d = unit(hub_up - pivot)
    fork = [tube([pivot, pivot + d*(arm - .24)], .035, "Gunmetal", 12), tube([pivot + d*(arm - .26), pivot + d*(arm - .18)], .045, "Steel", 12)]
    fork += [tube([pivot + d*(arm - .2) + side*.02*s, pivot + d*(arm - .17) + side*.062*s, hub_up + side*.062*s], .016, "Steel", 8) for s in (-1, 1)]
    swing(model, "Tail_gear", [*fork, *wheel(hub_up, side, .172, .095, spokes=5)], pivot, turn)
    model.tail_low = hub_dn - (0, 0, .172)
    doors(model, body.tree, 7.40, 8.31, -.095, .095, ("Tail_door_R", "Tail_door_L"), "Pearl", opened=100)

    # ------------------------------------------------------- nose and fittings
    for s in (-1, 1):
        for k in range(6):
            x = 1.0 + k*.163
            yb = body.width(x, .07)
            p = A([(x, yb - .05, .075), (x + .01, yb + .035, .075), (x + .06, yb + .085, .072), (x + .15, yb + .108, .07)])*(1, s, 1)
            model.add(root, tube(p, [.046, .046, .044, .04], "Exhaust", 10),
                      lathe([(0, .031), (.002, .001)], p[-1] + (.002, 0, 0), unit(p[-1] - p[-2]), "Dark", 10))
        model.add(root, blister((2.02, s*(body.width(2.02, .33) - .012), .33), .24, .085, .04, "Blue", (0, s, .6)),
                  blister((1.28, s*(body.width(1.28, -.18) - .012), -.18), .24, .09, .05, "Blue", (0, s, -.1)))
    model.add(root, blister((2.35, 0, .44), .35, .12, .05, "Blue"), blister((5.62, 0, .575), .2, .1, .045, "Pearl"))
    # Chin intake
    t = np.linspace(0, 2*np.pi, 24, endpoint=False)
    oval = lambda x, w, h, z: np.stack([np.full(24, x), w*np.cos(t), z + h*np.sin(t)], 1)
    model.add(root, loft([oval(2.2, .12, .05, -.93), oval(1.97, .135, .06, -.93), oval(1.955, .15, .072, -.93), oval(1.975, .168, .088, -.928),
                          oval(2.15, .185, .1, -.915), oval(2.45, .17, .09, -.88), oval(2.8, .08, .04, -.86)], "Pearl", cap_mat="Dark"))
    mast = lambda z, c, w: np.stack([5.13 + .02*(z - .6) + c*np.cos(t)*.5, w*np.sin(t)*.5, np.full(24, z)], 1)
    model.add(root, loft([mast(.58, .10, .05), mast(1.0, .075, .04), mast(1.36, .045, .03), mast(1.39, .02, .015)], "Blue"))
    model.add(root, tube([(5.15, 0, 1.34), (8.85, 0, 1.6)], .0045, "Dark", 5), ao="none")
    y0 = -4.35
    z0 = -.70 + TAN*4.35 - .06
    model.add(root, tube([(2.72, y0, z0), (2.70, y0, z0 - .2), (2.66, y0, z0 - .25)], .016, "Gunmetal", 8),
              tube([(2.7, y0, z0 - .25), (2.32, y0, z0 - .25)], [.013, .009], "Steel", 8))

    # ------------------------------------------------------------------- prop
    model.node("Prop", "", (.40, 0, 0), (1, 0, 0), role="prop", spin=-1, radius=1.62, blades=4, tip=GOLD)
    s = np.linspace(0, 1, 16)
    model.add("Prop", lathe([(k*.60, .338*(1 - (1 - k)**1.85)**.84) for k in s] + [(.612, .33), (.612, .001)], (0, 0, 0), (1, 0, 0), "Gold", 40), ao="prop")
    propeller(model, "Prop", (.40, 0, 0), 4, 1.62, .30, -1, phase=45, tip_from=.89, root=.27)
    return model, atlas, painter


# ---------------------------------------------------------------------- livery
def painter(p):
    x, y, z = p.x, p.y, p.z
    tag, side = p.tag.split()[0], (1 if " R" in p.tag else -1)
    if tag == "panel":
        im = pt.dials("brass")
        c = p.p.reshape(-1, 3)
        p.fill("#2b2d30")
        p.decal(im.convert("RGBA"), (c.min(0) + c.max(0))/2, (0, 1, 0), (0, 0, 1), np.ptp(c[:, 2]))
        return
    p.fill(BLUE)
    if tag == "fuselage":
        # Pearl belly rises to the spinner and runs out under the tail.
        line = [(.6, -.20), (.8, -.25), (1.1, -.36), (1.5, -.50), (2.05, -.62), (2.6, -.72), (4.6, -.74), (5.5, -.70), (6.5, -.61), (7.2, -.53), (8.9, -.36)]
        p.fill(WHITE, p.below("xz", line))
        p.fill(WHITE, p.over(x - 7.17)*p.over(7.70 - x))
        soot = np.exp(-((z - .06)/.11)**2)*np.clip((x - 1.75)/.35, 0, 1)*np.clip((3.3 - x)/1.3, 0, 1)*(np.abs(y) > .2)
        p.fill("#3b3a3c", soot*.55)
        for s in (-1, 1):
            face, u = (0, s, 0), (-s, 0, 0) if s > 0 else (1, 0, 0)
            keep = y*s > 0
            first, second = (4.87, 6.22)
            p.decal(pt.text("01"), (first, 0, -.075), u, (0, 0, 1), .47, "#f6f8fa", face)
            p.decal(pt.intel(), (second, 0, .005), u, (0, 0, 1), .52, facing=face)
            p.decal(pt.text("AIR SQUADRON", style="SemiBold"), (3.06, 0, .26), u, (0, 0, 1), .028, "#12385f", face)
        keep = z > -.95
        for at in (.80, 2.54, 3.30, 5.45, 5.98, 6.66, 7.17, 7.70, 8.25):
            p.seam("xz", [(at, -1.2), (at, 1.)], .009, rivets=.075 if at < 4 else .11)
        p.seam("xz", [(.62, .22), (2.54, .27), (3.30, .27)], .008, rivets=.08)
        p.seam("xz", [(.62, -.13), (.9, -.2), (1.5, -.36), (2.54, -.55)], .008, rivets=.08)
        p.seam("xz", [(4.6, .30), (5.45, .30), (7.2, .22), (8.8, .18)], .007, rivets=.14)
        p.seam("xz", [(3.3, -.18), (5.45, -.2), (7.17, -.2)], .006, rivets=.14)
        p.seam("xz", pt_round(5.42, 5.79, .09, .40, .05), .008, closed=True)     # radio hatch
        p.seam("xz", pt_round(1.52, 1.66, -.37, -.24, .02), .007, closed=True)
        p.seam("xz", pt_round(3.62, 4.28, -.17, .25, .02), .006, keep=y < 0, closed=True)
        for cx, cz, r in ((1.0, .27, .05), (2.75, .31, .045), (4.95, -.45, .07), (7.9, -.32, .055), (7.86, .1, .05)):
            p.seam("xz", circle(cx, cz, r), .006, closed=True)
        p.seam("xy", [(.62, 0), (3.3, 0)], .006, keep=z > .2)
        return
    if tag == "fillet":
        p.fill(BLUE)
        for at in (2.7, 3.3, 3.95, 4.6, 5.15):
            p.seam("xz", [(at, -1), (at + .06, 0)], .007, rivets=.09)
        p.seam("xz", circle(4.72, -.55, .055), .006, closed=True)
        return
    if tag == "wing":
        upper = "upper" in p.tag
        lead = 2.1 + .3*(ROOT - ROOT*np.sqrt(np.clip(1 - (y/SPAN)**2, 0, 1)))
        a = np.abs(y)
        if upper:
            step = [(1.9, side*1.76), (1.9, side*2.47), (4.06, side*2.47), (4.06, side*1.46), (5.2, side*1.46), (5.2, side*1.0), (3.87, side*1.0), (3.49, side*1.76)]
            p.fill(WHITE, p.poly("xy", step))
            p.fill("#b9bec2", p.poly("xy", [(4.02, side*.6), (5, side*.6), (5, side*1.0), (3.87, side*1.0)]))
            p.decal(pt.intel(), (3.02, side*3.62, 0), (0, 1, 0), (-1, 0, 0), .46, facing=(0, 0, 1))
        else:
            p.fill(WHITE)
        # Gold leading edge with red gun-port patches
        gold = p.over(lead + .10*np.clip(1.3 - a/9, .3, 1) - x)*p.over(a - 2.47)*p.over(5.25 - a)
        p.fill(GOLD, gold)
        for k in (2.86, 3.5):
            p.fill("#9c2b25", p.over(.085 - np.abs(a - k))*p.over(lead + .16 - x))
        hinge = lambda t, s: _wing_x(t, s)
        span = lambda s, a0, a1: [(hinge(t, s), side*t) for t in np.linspace(a0, a1, 9)]
        p.seam("xy", span(.27, .7, 5.0), .008, rivets=.10)
        p.seam("xy", span(.62, .8, 5.1), .007, rivets=.12)
        for t in (1.32, 1.76, 2.54, 3.15, 4.3, 5.17):
            p.seam("xy", [(hinge(t, .02), side*t), (hinge(t, .99), side*t)], .007, rivets=.12)
        p.seam("xy", span(.79, .8, 2.45), .012, .3)
        p.seam("xy", span(.75, 2.62, 5.12), .012, .3)
        for t in np.arange(1.0, 2.45, .19):
            p.seam("xy", [(hinge(t, .81), side*t), (hinge(t, .985), side*t)], .005, .6)
        for cx, cy, r in ((2.95, .98, .07), (2.55, 1.45, .06), (3.0, 4.55, .055)):
            p.seam("xy", circle(cx, side*cy, r), .006, closed=True)
        for x0, x1, y0, y1 in ((3.45, 3.62, .95, 1.12), (3.3, 3.62, 2.62, 2.86), (2.62, 3.1, 1.86, 2.4), (4.2, 4.32, 3.05, 3.2)):
            p.seam("xy", pt_round(x0, x1, *sorted((side*y0, side*y1)), .02), .006, closed=True)
        return
    if tag == "fin":
        for s in (-1, 1):
            p.decal(pt.text("01"), (8.46, 0, .83), (-s, 0, 0) if s > 0 else (1, 0, 0), (0, 0, 1), .37, "#f6f8fa", (0, s, 0))
        p.seam("xz", [(8.86, -.5), (8.86, 1.33)], .012, .3)
        p.seam("xz", [(8.4, 1.33), (8.86, 1.33)], .012, .3)
        for k in np.arange(-.2, 1.3, .17):
            p.seam("xz", [(8.93, k), (9.6, k - .02)], .006, .62)
        p.seam("xz", pt_round(9.34, 9.6, .15, .62, .01), .007, closed=True)
        p.seam("xz", [(8.0, .5), (8.84, .52)], .007, rivets=.1)
        p.seam("xz", [(8.25, .5), (8.62, 1.33)], .006, .6, rivets=.12)
        return
    if tag == "tail":
        p.seam("xy", [(8.66, side*.2), (8.66, side*1.43), (8.2, side*1.45)], .012, .3)
        for k in np.arange(.35, 1.5, .2):
            p.seam("xy", [(8.72, side*k), (9.3, side*k)], .006, .62)
        for k in (.55, 1.05):
            p.seam("xy", [(7.7, side*k), (8.66, side*k)], .006, rivets=.11)
        p.seam("xy", pt_round(9.05, 9.3, *sorted((side*.45, side*1.0)), .01), .006, closed=True)


def _wing_x(t, s):
    c = ROOT*np.sqrt(max(0, 1 - (t/SPAN)**2))
    return 2.1 + .3*(ROOT - c) + c*s


def circle(x, y, r, n=18):
    a = np.linspace(0, 2*np.pi, n, endpoint=False)
    return np.stack([x + r*np.cos(a), y + r*np.sin(a)], 1)


def pt_round(x0, x1, y0, y1, r):
    return rounded([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r)


SPEC = dict(code="FX-01", name="Skyflow", team="Intel", span=11.2, length=9.55, height=3.65)
