"""Assemblies every fighter shares: wheels, propellers, canopies, cockpits, guns."""
import numpy as np

from kit import (A, blister, boolean, box, cast, copy, curve, frame, lathe, loft, material, mirror, move, patch,
                 prism, ribbon, rot, solid, spread, tube, unit)


def finishes(livery_rough=.42, livery_metal=.12):
    material("Livery", "#ffffff", livery_rough, livery_metal, tex=True)
    material("Rubber", "#26272a", .86)
    material("Steel", "#a9adb2", .34, .75)
    material("Gunmetal", "#4b4e54", .42, .55)
    material("Blade", "#33363a", .48, .3)
    material("Dark", "#0d0e10", .9)
    material("Bay", "#6b6d5c", .75, .1)
    material("Cockpit", "#3a3d41", .7, .1)
    material("Leather", "#7a4a2c", .62)
    material("Glass", "#b9dbe8", .05, 0, alpha=.24, double=True)
    material("Exhaust", "#6d5245", .55, .55)
    material("Red light", "#c0211d", .2, glow=("#ff2a20", .5))
    material("Green light", "#1e9a45", .2, glow=("#24ff6a", .5))
    material("Lamp", "#e8f6ff", .1, glow=("#dff1ff", .8))


def wheel(at, axle, r, width, hub="Steel", spokes=8):
    """Tyre and hub. axle points at the outer face."""
    w = width/2
    tyre = [(-w*.62, r*.6), (-w*.94, r*.7), (-w, r*.82), (-w*.86, r*.94), (-w*.62, r*.985)]
    for g in (-.42, 0, .42):
        tyre += [((g - .07)*w, r), ((g - .05)*w, r*.972), ((g + .05)*w, r*.972), ((g + .07)*w, r)]
    tyre += [(w*.62, r*.985), (w*.86, r*.94), (w, r*.82), (w*.94, r*.7), (w*.62, r*.6)]
    rim = [(-w*.5, .01), (-w*.5, r*.5), (-w*.72, r*.55), (-w*.72, r*.63), (w*.72, r*.63), (w*.74, r*.56),
           (w*.5, r*.53), (w*.34, r*.47), (w*.4, r*.26), (w*.68, r*.2), (w*.72, r*.1), (w*.72, .003)]
    parts = [lathe(tyre, at, axle, "Rubber", 36, closed=True), lathe(rim, at, axle, hub, 28)]
    f = frame(axle, (0, 0, 1) if abs(unit(axle)[2]) < .9 else (1, 0, 0))
    for i in range(spokes):
        a = i*2*np.pi/spokes
        ray = f[:, 1]*np.cos(a) + f[:, 2]*np.sin(a)
        parts.append(lathe([(0, r*.055), (w*.05, r*.055), (w*.05, .002)],
                           A(at) + f[:, 0]*w*.355 + ray*r*.37, axle, "Dark", 8))
    return parts


def links(top, bottom, back, size, mat="Steel"):
    """Torque scissors between two collars."""
    mid = (A(top) + A(bottom))/2 + unit(back)*size
    out = []
    for end in (top, bottom):
        for s in (-1, 1):
            side = unit(np.cross(A(bottom) - A(top), back))*s*size*.22
            out.append(tube([A(end) + side, mid + side*.4], size*.12, mat, 6))
    out.append(tube([mid - unit(np.cross(A(bottom) - A(top), back))*size*.2,
                     mid + unit(np.cross(A(bottom) - A(top), back))*size*.2], size*.14, mat, 8))
    return out


def leg(top, axle_at, r, upper="Gunmetal", split=.55):
    """Oleo strut with collars and a bright piston."""
    a, b = A(top, float), A(axle_at, float)
    d, m = b - a, a + (b - a)*split
    return [tube([a, m], r, upper, 14), tube([m, b], r*.68, "Steel", 14),
            tube([m - unit(d)*r*.7, m + unit(d)*r*.5], r*1.25, upper, 14),
            tube([a + d*.12, a + d*.16], r*1.22, "Steel", 14)]


def propeller(model, node, at, blades, radius, chord, spin, blade="Blade", tip="Gold", tip_from=.88,
              band=None, phase=0., root=.17, mark=None):
    """Blades in a child of the hub node, so a game can swap them for a blur.
    Local +X points aft. spin -1 is clockwise from the cockpit."""
    node = model.node(node + "_blades", node, at, (1, 0, 0), role="blades")
    keys = [(root*.55, .40, 62, .62), (root, .46, 56, .5), (root*1.7, .74, 49, .26), (radius*.42, .98, 38, .14),
            (radius*.62, 1., 30, .1), (radius*.82, .84, 25, .08), (radius*.93, .62, 23, .075),
            (radius*.985, .3, 22, .07), (radius, .1, 22, .07)]
    zones = [(root*.55, radius*tip_from, blade), (radius*tip_from, radius, tip)]
    if band:
        zones.insert(1, (radius*(tip_from - .035), radius*tip_from, band))
        zones[0] = (root*.55, radius*(tip_from - .035), blade)
    s = np.concatenate([(1 - np.cos(np.linspace(0, np.pi, 9)))/2])
    for lo, hi, mat in zones:
        rows = []
        for r in spread(lo, hi, 13 if mat == blade else 8, 2 if mat == tip else 0):
            c, beta, thick = curve([(k[0], k[1], k[2], k[3]) for k in keys], r)[0]
            c, beta = c*chord, np.radians(beta)
            lead = A([-np.sin(beta), -spin*np.cos(beta), 0])
            face = unit(np.cross(lead, (0, 0, 1)))*spin
            q = np.sqrt(np.clip(1 - (2*s - 1)**2, 0, 1))
            camber = thick*c*.35*q**2
            top = [lead*c*(.42 - k) + face*(thick*c*.62*e + m) for k, e, m in zip(s, q, camber)]
            low = [lead*c*(.42 - k) + face*(-thick*c*.38*e + m) for k, e, m in zip(s[-2:0:-1], q[-2:0:-1], camber[-2:0:-1])]
            rows.append(A(top + low) + (0, 0, r))
        master = loft(rows, mat, angle=45)
        for i in range(blades):
            b = copy(master)
            move(b, rot((1, 0, 0), 360*i/blades + phase), about=(0, 0, 0))
            model.add(node, move(b, shift=at), ao="prop")
        master.data.materials.clear()
    if mark:
        c, beta, thick = curve([(k[0], k[1], k[2], k[3]) for k in keys], radius*.5)[0]
        beta = np.radians(beta)
        lead = A([-np.sin(beta), -spin*np.cos(beta), 0])
        face = unit(np.cross(lead, (0, 0, 1)))*spin
        if face[0] > 0:
            face = -face
        f = np.column_stack([(0, 0, 1), np.cross(face, (0, 0, 1)), face])
        t = np.linspace(0, 2*np.pi, 14, endpoint=False)
        for k, (size, m) in enumerate(((1., mark[0]), (.62, mark[1]))):
            oval = np.stack([np.cos(t)*.062*size, np.sin(t)*.03*size], 1)
            for i in range(blades):
                rows = [(f @ A([*p, h])) for h in (0, .012 + .003*k) for p in oval]
                o = loft(A(rows).reshape(2, -1, 3) + (0, 0, radius*.5) + face*thick*c*chord*.55, m)
                move(o, rot((1, 0, 0), 360*i/blades + phase))
                model.add(node, move(o, shift=at), ao="prop")


class Canopy:
    """Windscreen ruled from its foot on the cowling to an arch, then a bubble."""

    def __init__(self, body, sill, foot, arch, end, heights, n=2.15, corner=(.33, .5), lean=.06):
        self.body, self.sill, self.arch, self.end = body, sill, arch, end
        self.n, self.heights = n, heights
        self.foot, self.corner, self.lean = foot, corner, lean

    def section(self, x, t):
        w = self.body.width(x, self.sill) - .004
        h = curve(self.heights, x)[0][0] - self.sill
        c, s = np.cos(t), np.sin(t)
        lean = self.lean*(s if x <= self.arch + 1e-6 else 0)
        return A([x + lean, w*np.sign(c)*abs(c)**(2/self.n), self.sill + h*max(s, 0)**(2/self.n)])

    def base(self, t):
        # Flat front pane between two corners, then straight quarter-lights.
        w, (at, part) = self.body.width(self.arch, self.sill) - .004, self.corner
        q = min(t, np.pi - t)/np.pi/at
        if q < 1:
            x, y = self.arch - (self.arch - self.foot)*q, w*(1 - (1 - part)*q)*np.sign(np.cos(t))
        else:
            x, y = self.foot, w*part*np.cos(t)/np.cos(at*np.pi)
        z = max(self.sill, self.body.top(x, y) - .004) if q > .02 else self.sill
        return A([x, y, z])

    def screen(self, t, u):
        """u 0 at the cowling, 1 at the arch, bulged a little."""
        a, b = self.base(t), self.section(self.arch, t)
        return a + (b - a)*u + A([0, 0, .035*np.sin(np.pi*u)*np.sin(t)])

    def carve(self, well, floor, mat="Cockpit"):
        """Open the fuselage. well: (x0, x1, half width)."""
        t = np.concatenate([np.linspace(0, self.corner[0], 7), np.linspace(1 - self.corner[0], 1, 7)])*np.pi
        front = [self.base(k)[:2] for k in t]
        front = [(x + .02, y*.965) for x, y in front]
        w = self.body.width(self.end, self.sill)*.965
        xs = np.linspace(self.arch, self.end - .012, 8)[1:]
        left = [(x, -self.body.width(x, self.sill)*.965) for x in xs]
        right = [(x, self.body.width(x, self.sill)*.965) for x in xs[::-1]]
        boolean(self.body.ob, prism(front + left + right, "xy", self.sill, 3, mat))
        x0, x1, h = well
        boolean(self.body.ob, prism([(x0, -h), (x1, -h), (x1, h), (x0, h)], "xy", floor, self.sill + .002, mat))

    def glass(self, stations):
        t = np.linspace(0, np.pi, 29)
        out = [loft([[self.screen(k, u) for k in t] for u in np.linspace(0, 1, 7)], "Glass", loop=False)]
        for a, b in stations:
            out.append(loft([[self.section(x, k) for k in t] for x in np.linspace(a, b, 9)], "Glass", loop=False))
        return out

    def bow(self, x, width, thick, mat, t0=0., t1=np.pi, n=25):
        """Frame across the canopy."""
        t = np.linspace(t0, t1, n)
        p = A([self.section(x, k) for k in t])
        c = A([[x, 0, self.sill]])
        return ribbon(p, p - c + (0, 0, .05), width, thick, mat)

    def sole(self, width, thick, mat):
        """Straight frame members along the three lower edges."""
        out = []
        c = self.corner[0]
        for a, b in ((0, c), (c, 1 - c), (1 - c, 1)):
            t = np.linspace(a, b, 9)*np.pi
            p, q = A([self.base(k) for k in t]), A([self.screen(k, .15) for k in t])
            up = unit(q - p)
            n = np.cross(np.gradient(p, axis=0), up)
            n *= np.sign(np.sum(n*(p - (self.arch, 0, self.sill - .3)), 1))[:, None]
            out.append(ribbon(p + up*width*.3, unit(n), width, thick, mat, .006))
        return out

    def pillar(self, t, width, thick, mat):
        t = t*np.pi
        p = A([self.screen(t, u) for u in np.linspace(.02, 1, 9)])
        n = A([[-.45, np.cos(t), np.sin(t)*.8]])
        return ribbon(p, np.repeat(n, 9, 0), width, thick, mat)

    def rail(self, a, b, width, thick, mat, t=0.):
        """Fore-and-aft strip on both sides, or along the crown with t = pi/2."""
        out = []
        for k in ((t, np.pi - t) if abs(t - np.pi/2) > .01 else (t,)):
            p = A([self.section(x, k) for x in np.linspace(a, b, 11)])
            n = A([0, np.cos(k), np.sin(k) + .05])
            out.append(ribbon(p + (0, 0, width*.3 if t == 0 else 0), np.repeat(n[None], 11, 0), width, thick, mat))
        return out


def cockpit(atlas, x_panel, x_seat, half, floor, sill, seat="Leather", trim="Gold", yoke=False):
    """Panel, sight, stick, throttle quadrant and an upholstered seat."""
    out = []
    w, top, low = half*.94, sill + .07, sill - .36
    outline = [(-w, low + .1), (-w*.8, low), (w*.8, low), (w, low + .1), (w, top - .1), (w*.72, top), (-w*.72, top), (-w, top - .1)]
    out.append(prism([(y, z) for y, z in outline], "yz", x_panel - .05, x_panel, "Cockpit"))
    # The face reads left to right for the pilot, who looks towards -X.
    g = A([[[x_panel + .003, y, z] for y in np.linspace(-w*.93, w*.93, 5)] for z in np.linspace(top - .04, low + .03, 4)])
    uv = atlas.add("panel", g, 2.6)
    out.append(loft(g, "Livery", charts=[(0, 4, uv)], loop=False))
    t = np.linspace(0, np.pi, 13)
    hood = [[(x, w*1.02*np.cos(k), top - .12 + .14*np.sin(k)**.6) for k in t] for x in (x_panel - .03, x_panel + .09)]
    out.append(loft(hood + [[(x, y*.97, z - .012) for x, y, z in r] for r in hood[::-1]], "Cockpit", loop=False))
    # Reflector sight
    out += [box((.13, .13, .07), (x_panel + .03, 0, top + .06), "Gunmetal", bevel=.012),
            lathe([(0, .042), (.03, .042), (.03, .001)], (x_panel + .03, 0, top + .09), (0, 0, 1), trim, 14),
            box((.006, .11, .1), (x_panel + .02, 0, top + .165), "Glass", rot((0, 1, 0), 28))]
    # Seat pan, back and cushions
    lean = rot((0, 1, 0), 14)
    out += [box((.42, half*1.25, .07), (x_seat - .16, 0, floor + .22), "Gunmetal", bevel=.02),
            box((.4, half*1.1, .09), (x_seat - .16, 0, floor + .29), seat, bevel=.035),
            box((.07, half*1.3, .74), (x_seat + .12, 0, floor + .58), "Gunmetal", lean, .025)]
    for k, z in enumerate((.42, .6, .78)):
        out.append(box((.08, half*1.08, .165), (x_seat + .055 + k*.043, 0, floor + z), seat, lean, .035))
    out.append(box((.08, half*.62, .16), (x_seat + .2, 0, floor + 1.02), seat, lean, .035))
    for s in (-1, 1):
        belt = A([(x_seat + .16, s*.08, floor + .95), (x_seat + .06, s*.085, floor + .72),
                  (x_seat + .005, s*.09, floor + .5), (x_seat - .06, s*.06, floor + .36), (x_seat - .16, s*.015, floor + .345)])
        out.append(ribbon(belt, np.repeat([[-1, 0, .5]], 5, 0), .035, .012, "Bay"))
        out.append(box((.62, .11, .26), ((x_panel + x_seat)/2 - .02, s*(half - .055), floor + .3), "Cockpit", bevel=.012))
        for k in range(4):
            out.append(box((.05, .045, .02), (x_panel + .16 + k*.09, s*(half - .055), floor + .44),
                           ("Red light", trim, "Steel", trim)[k], bevel=.004))
    for k in (0, 1):
        x = x_panel + .3 + k*.09
        out += [tube([(x, -half + .06, floor + .42), (x - .03, -half + .06, floor + .58)], .011, trim, 8),
                box((.04, .03, .05), (x - .033, -half + .06, floor + .6), "Dark" if k else trim, bevel=.008)]
    x = x_panel + .26
    out.append(tube([(x + .02, 0, floor), (x, 0, floor + .28), (x + .03, 0, floor + .4)], .017, "Steel", 10))
    if yoke:
        out.append(box((.07, .1, .1), (x + .02, 0, floor + .42), "Gunmetal", bevel=.02))
        for s in (-1, 1):
            out.append(tube([(x + .02, s*.04, floor + .42), (x + .02, s*.12, floor + .4), (x + .03, s*.145, floor + .46),
                             (x + .035, s*.135, floor + .55)], .016, "Dark", 9))
    else:
        out += [tube([(x + .03, 0, floor + .38), (x + .045, 0, floor + .52)], [.021, .025], "Dark", 10),
                box((.02, .02, .02), (x + .03, 0, floor + .53), "Red light", bevel=.005)]
    return out


def gun(model, name, muzzle, length, r, brake=0., jacket=0., rate=12, caliber=20, parent="", slim=False):
    """Barrel that recoils along its node's +X. The node sits at the muzzle."""
    model.node(name, parent, muzzle, role="gun", rate=rate, caliber=caliber)
    x, y, z = muzzle
    bore = [(.05, r*.35), (.0, r*.5)]
    if brake:
        b = r*1.62
        prof = bore + [(.0, b*.92), (.012, b), (brake, b), (brake + .015, r), (length, r)]
        model.add(name, lathe(prof, muzzle, (1, 0, 0), "Gunmetal", 16))
        for k in range(3):
            for a in range(4):
                ang = np.radians(45 + 90*a)
                d = A([0, np.cos(ang), np.sin(ang)])
                model.add(name, lathe([(0, b*.24), (.006, b*.22), (.006, .001)],
                                      A(muzzle) + (brake*(.25 + k*.25), 0, 0) + d*(b - .001), d, "Dark", 8))
    else:
        model.add(name, lathe(bore + [(0, r), (length, r)], muzzle, (1, 0, 0), "Gunmetal", 14))
    if jacket:
        model.add(name, lathe([(0, r), (.02, r*1.5), (jacket, r*1.5), (jacket + .03, r*1.15)],
                              (x + max(brake, .04) + .1, y, z), (1, 0, 0), "Gunmetal", 14))
    model.add(name, lathe([(0, r*.55), (.001, .001)], (x + .03, y, z), (1, 0, 0), "Dark", 10))


def tank(at, length, r, mat, nose=.32, tail=.62, seg=26, n=26):
    """Streamlined store lying along X, centred on a point."""
    s = spread(0, 1, n, 1)
    q = np.where(s < nose, np.sqrt(np.clip(1 - ((nose - s)/nose)**2, 0, 1)),
                 np.where(s < tail, 1, (1 - np.clip((s - tail)/(1 - tail), 0, 1)**1.9)))
    return lathe([((k - .5)*length, r*max(v, .02)) for k, v in zip(s, q)], at, (1, 0, 0), mat, seg)


def doors(model, tree, x0, x1, y0, y1, names, mat, opened=95, thick=.016, parent="", clip=((0, .18), (.82, 1)),
          bow=0., inner=None):
    """Two belly doors split at the middle, hinged on the long sides, open in the file's rest pose."""
    mid = (y0 + y1)/2
    for name, a, b, s in ((names[0], y0, mid - .003, 1), (names[1], mid + .003, y1, -1)):
        door = patch(tree, [(x0, a), (x1, a), (x1, b), (x0, b)], "xy", -1, mat, thick)
        edge = a if s > 0 else b
        p, _ = cast(tree, (x0 + .02, edge, -9), (0, 0, 1))
        q, _ = cast(tree, (x1 - .02, edge, -9), (0, 0, 1))
        hang(model, name, door, p, q, -s*opened, parent, clip)


def hang(model, name, ob, p, q, opened, parent="", clip=((0, .18), (.82, 1)), ao="gear"):
    """Hinge a closed panel on the line p to q and store it swung open."""
    turn = rot(unit(A(q) - A(p)), opened)
    model.node(name, parent, p, role="door")
    move(ob, turn, about=p)
    model.add(name, ob, ao=ao)
    k = np.linspace(0, 1, 5)
    (a, b) = clip[1]
    model.clip("Gear", name, "rotation", [0, *(a + (b - a)*k)] if a > 0 else list(b*k),
               ([np.eye(3)] if a > 0 else []) + [rot(unit(A(q) - A(p)), -opened*v) for v in k])


def swing(model, name, obs, pivot, turn, parent="", clip=(.15, .85), steps=9, ao="gear", role="gear", rest=None):
    """Parts modelled retracted. turn takes them to the down pose saved in the file."""
    model.node(name, parent, pivot, role=role)
    for ob in obs:
        model.add(name, move(ob, turn, about=pivot), ao=ao)
    from mathutils import Matrix
    q = Matrix(np.asarray(turn).T.tolist()).to_quaternion()
    axis, angle = A(q.axis), np.degrees(q.angle)
    k = np.linspace(0, 1, steps)
    e = k*k*(3 - 2*k)
    model.clip("Gear", name, "rotation", [0, *(clip[0] + (clip[1] - clip[0])*k), 1],
               [np.eye(3)] + [rot(axis, angle*v) for v in e] + [rot(axis, angle)])
