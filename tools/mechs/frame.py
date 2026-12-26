"""The inner frame all units share: spine, ribs, reactor, limbs, joints and working hands.

Everything here is in metres in the space of its joint. Limbs hang along -Y, the mech looks
along +Z and its right side is at negative X, so `out` is -X for the parts described here.
"""
import numpy as np

from kit import Shape, disc, hull, tube


def box(lo, hi, colour="steel", bevel=.04, taper=(1, 1), shift=(0, 0)):
    """Block from corner to corner. Its lower end is scaled by `taper` and moved by `shift` in x and z."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    top = [(x, y1, z) for x in (x0, x1) for z in (z0, z1)]
    low = [(cx + (x - cx) * taper[0] + shift[0], y0, cz + (z - cz) * taper[1] + shift[1]) for x in (x0, x1) for z in (z0, z1)]
    return hull(top + low, colour, bevel)


def join(*shapes):
    out = Shape()
    for s in shapes:
        out.join(s)
    return out


def rod(a, b, r, colours=("steel", "steel2"), n=10):
    """Piston: a thick sleeve with a thin polished rod."""
    a, b = np.array(a, float), np.array(b, float)
    p = lambda k: a + (b - a) * k
    return tube([p(0), p(0), p(.55), p(.55), p(.62), p(.62), p(1), p(1)], [0, r, r, r * 1.2, r * 1.2, r * .58, r * .58, 0],
                [colours[0]] * 5 + [colours[1]] * 2, n)


def ball(at, r, colour="steel2", n=14):
    at = np.array(at, float)
    a = np.linspace(0, np.pi, 8)
    return tube([at + [0, r * np.cos(t), 0] for t in a], [r * np.sin(t) for t in a], colour, n)


def pin(half, r, rim="steel", face="steel2", slot="slot", inner=.55):
    """Hinge across the limb: a barrel with a slotted cover at each end."""
    cap = half * (1 - inner)
    return join(tube([(-half * inner, 0, 0), (half * inner, 0, 0)], [r * .72, r * .72], rim, 18),
                disc(np.array([-half * inner, 0, 0]), (-1, 0, 0), r, cap, (rim, rim, face), slot),
                disc(np.array([half * inner, 0, 0]), (1, 0, 0), r, cap, (rim, rim, face), slot))


def fist(m, plate="armour", wide=1.0, name="Hand"):
    """Hand closed around a grip that runs front to back, 0.75 m below the wrist."""
    k = wide
    m.add("Wrist_", "hand_", tube([(0, .12, 0), (0, -.1, 0), (0, -.1, 0), (0, -.3, 0)], [.34, .34, .27, .27], ["steel2", "steel2", "steel"], 14), "frame", local=True)
    palm = hull([(x * k, y, z) for x, y, z in [(-.44, -.24, -.42), (-.44, -.24, .40), (-.08, -.2, -.42), (-.08, -.2, .40), (-.50, -.92, -.50), (-.50, -.92, .50),
                                               (-.20, -.98, -.50), (-.20, -.98, .50), (.12, -.24, -.3), (.12, -.24, .3)]], "steel", .05)
    m.add("Palm_", "hand_", palm, "frame", local=True)
    for i in range(4):
        z = (.385 - i * .257)
        s = (.94, 1, .97, .86)[i]
        c = lambda pts, colour, w=.118: hull([(x * k, y, (z + dz)) for x, y in pts for dz in (-w, w)], colour, .035)
        low = -1.02 - .14 * s
        m.add("Finger_", "hand_", join(
            c([(-.50, -.90), (-.22, -.86), (-.40, low + .06), (-.12, low - .02), (-.14, -.98)], "steel2"),
            c([(-.14, -.96), (-.10, low - .03), (.24 * s, -1.02 - .06 * s), (.13, -.88)], "steel", .108),
            c([(.12, -.90), (.27 * s, -1.03 - .03 * s), (.36 * s, -.74), (.18, -.70)], "steel2", .113),
            c([(.17, -.70), (.36 * s, -.75), (.25 * s, -.47), (.06, -.50)], "steel", .104)), "frame", local=True)
    thumb = join(hull([(x * k, y, z) for x, y, z in [(-.22, -.28, .38), (.10, -.28, .38), (-.20, -.52, .40), (.12, -.55, .40), (-.18, -.30, .60), (.08, -.32, .62), (-.16, -.54, .64), (.10, -.58, .66)]], "steel", .04),
                 hull([(x * k, y, z) for x, y, z in [(-.12, -.52, .42), (.12, -.52, .42), (.06, -.84, .50), (.24, -.80, .50), (-.10, -.56, .66), (.10, -.56, .66), (.05, -.84, .68), (.22, -.80, .68)]], "steel2", .04))
    m.add("Thumb_", "hand_", thumb, "frame", local=True)
    back = hull([(x * k, y, z) for x, y, z in [(-.46, -.12, -.40), (-.46, -.12, .40), (-.62, -.20, -.36), (-.62, -.20, .36), (-.70, -.56, -.50), (-.70, -.56, .50),
                                               (-.64, -.98, -.52), (-.64, -.98, .52), (-.46, -.98, -.54), (-.46, -.98, .54), (-.46, -.5, -.54), (-.46, -.5, .54)]], plate, .06)
    m.add("Back of the hand_", "hand_", back, local=True)


def frame(m, elbow=(.45, .60), knee=(.47, .85), shoulder=.5, reactor=.62, chest=1.0, hip=.45, plate="white", hand=1.0, foot=(1.7, -1.1), skull=1.0, bar=1.0):
    """Lay the frame along the joints of this unit. `elbow` and `knee` are (radius, half width)."""
    at = {n: b["rest"] for n, b in m.bones.items()}
    F = lambda name, bone, shape, **more: m.add(name, bone, shape, "frame", local=True, **more)
    upper, lower, thigh, shin = m.length("armR", "foreR"), m.length("foreR", "handR"), m.length("thighR", "shinR"), m.length("shinR", "footR")

    # Pelvis
    hx, hy, hz = at["thighR"] - at["hips"]
    F("Pelvis", "hips", join(box((-.62, -.55, -.62), (.62, .12, .62)), box((-.42, hy - .25, -.5), (.42, -.5, .5), "steel2", taper=(.7, .8))))
    F("Hip axle", "hips", join(tube([(hx, hy, hz), (-hx, hy, hz)], [.24, .24], "steel2", 14), rod((-.5, -.3, .35), (hx, hy + .1, hz + .3), .1), rod((.5, -.3, .35), (-hx, hy + .1, hz + .3), .1)))
    # Spine
    nx, ny, nz = at["head"] - at["torso"]
    sx, sy, sz = at["armR"] - at["torso"]
    steps = 5
    for i in range(steps):
        y0, y1 = ny * .72 * i / steps, ny * .72 * (i + 1) / steps
        z = nz * .5 - .38 + .12 * np.sin(i / steps * np.pi)
        F(f"Spine {i + 1}", "torso", join(box((-.34, y0 + .05, z - .34), (.34, y1 - .05, z + .34), "steel" if i % 2 else "steel2", .06), tube([(0, y0, z), (0, y1, z)], [.2, .2], "inside", 12)))
    # Ribs run from the spine round to the front
    for i in range(3):
        y = sy * (.36 + .22 * i)
        r = (1.05 + .22 * i) * chest
        a = np.radians(np.array([-140, -110, -75, -40, -14]))
        path = [(r * np.sin(t), y - .12 * np.cos(t), sz * .5 + .1 + r * .86 * np.cos(t)) for t in a]
        F(f"Rib {i + 1}_", "torso", tube(path, [.10, .13, .13, .12, .09], "steel", 8))
    F("Reactor", "torso", join(
        tube([(0, sy * .55, z) for z in (.0, .0, .55, .55, .70, .70, .78, .78)], [0, reactor, reactor, reactor * 1.12, reactor * 1.12, reactor * .82, reactor * .82, 0],
             ["steel2", "steel2", "steel", "steel", "steel", "inside", "inside"], 24),
        ball((0, sy * .55, .66), reactor * .56, "glow", 18)))
    F("Clavicle", "torso", join(tube([(sx * .9, sy, sz), (-sx * .9, sy, sz)], [.26, .26], "steel", 14), box((-.5, sy - .4, sz - .4), (.5, sy + .32, sz + .4), "steel2", .07)))
    F("Shoulder socket_", "torso", tube([(sx * .78, sy, sz), (sx * .78, sy, sz), (sx * .92, sy, sz), (sx * .92, sy, sz)], [.26, shoulder * 1.1, shoulder * 1.1, .3], ["steel", "steel2", "steel"], 18))
    # Neck and skull
    F("Neck", "torso", join(*[tube([(0, ny - .62 + .2 * i, nz + .02 * i), (0, ny - .62 + .2 * i, nz + .02 * i), (0, ny - .46 + .2 * i, nz + .02 * i), (0, ny - .46 + .2 * i, nz + .02 * i)],
                                    [0, .44 - .03 * i, .44 - .03 * i, 0], ["steel2" if i % 2 else "steel"] * 3, 18) for i in range(4)]))
    s = skull
    F("Skull", "head", join(box((-.5 * s, .2, -.55 * s), (.5 * s, 1.25 * s, .62 * s), "steel", .1, (.7, .8)), box((-.44 * s, .52 * s, .55 * s), (.44 * s, .86 * s, .76 * s), "steel2", .05)))
    F("Camera_", "head", tube([(-.22 * s, .69 * s, .74 * s), (-.22 * s, .69 * s, .82 * s), (-.22 * s, .69 * s, .82 * s)], [.13 * s, .13 * s, 0], ["steel", "glow"], 14))
    # Legs
    b = bar
    F("Hip joint_", "thigh_", ball((0, 0, 0), hip))
    F("Thigh bone_", "thigh_", join(box((-.2 * b, -thigh + .45, -.24 * b), (.2 * b, -.25, .24 * b), "steel", .05), box((-.34 * b, -thigh * .55, -.34 * b), (.34 * b, -thigh * .32, .34 * b), "steel2", .06)))
    F("Thigh piston_", "thigh_", join(rod((-.3 * b, -.35, .3 * b), (-.26 * b, -thigh + .5, .34 * b), .11), rod((.3 * b, -.35, .3 * b), (.26 * b, -thigh + .5, .34 * b), .11), rod((0, -.35, -.36 * b), (0, -thigh + .4, -.42 * b), .13)))
    kr, kh = knee
    F("Knee hinge_", "thigh_", join(box((-kh * .52, -thigh - kr * .5, -kr * 1.05), (kh * .52, -thigh + kr * 1.9, kr * .55), "steel", .07, (1, .8), (0, .1)), box((-kh * .3, -thigh - kr * .2, kr * .3), (kh * .3, -thigh + kr * 1.6, kr * .9), "steel2", .05)))
    F("Knee joint_", "shin_", pin(kh, kr))
    F("Knee block_", "shin_", join(box((-kh * .36, -kr * 2.1, -kr * 1.25), (kh * .36, kr * .4, kr * .7), "steel2", .07, (1.2, .8), (0, .1)), box((-kh * .5, -kr * 2.6, -kr * .8), (kh * .5, -kr * 1.1, kr * .8), "steel", .06)))
    F("Shin bone_", "shin_", join(box((-.2 * b, -shin + .4, -.24 * b), (.2 * b, -kr * 1.6, .24 * b), "steel", .05), box((-.36 * b, -shin * .5, -.36 * b), (.36 * b, -shin * .3, .36 * b), "steel2", .06)))
    F("Shin piston_", "shin_", join(rod((-.3 * b, -kr * 2.2, -.36 * b), (-.2 * b, -shin + .35, -.4 * b), .13), rod((.3 * b, -kr * 2.2, -.36 * b), (.2 * b, -shin + .35, -.4 * b), .13), rod((0, -kr * 2.2, .34 * b), (0, -shin + .4, .36 * b), .11)))
    ground = float(at["footR"][1])
    toe, heel = foot
    F("Ankle_", "foot_", join(ball((0, 0, 0), .36), tube([(-.52, 0, 0), (-.52, 0, 0), (.52, 0, 0), (.52, 0, 0)], [0, .24, .24, 0], "steel", 14)))
    F("Foot core_", "foot_", join(box((-.36, -ground * .62, -.5), (.36, -.22, .55), "steel", .06), box((-.42, -ground * .9, .2), (.42, -ground * .52, toe * .9), "steel2", .05, (1, 1)), box((-.4, -ground * .9, heel * .9), (.4, -ground * .52, -.2), "steel2", .05)))
    F("Foot piston_", "foot_", join(rod((-.2, -.15, .3), (-.25, -ground * .6, toe * .7), .1), rod((.2, -.15, .3), (.25, -ground * .6, toe * .7), .1), rod((0, -.1, -.35), (0, -ground * .6, heel * .8), .12)))
    # Arms
    F("Shoulder joint_", "arm_", ball((0, 0, 0), shoulder))
    F("Upper arm bone_", "arm_", join(box((-.17, -upper + .35, -.2), (.17, -.3, .2), "steel", .04), box((-.28, -upper * .62, -.28), (.28, -upper * .36, .28), "steel2", .05)))
    F("Upper arm piston_", "arm_", join(rod((-.26, -.35, .1), (-.22, -upper + .3, .14), .09), rod((.26, -.35, .1), (.22, -upper + .3, .14), .09)))
    er, eh = elbow
    F("Elbow hinge_", "arm_", join(box((-eh * .5, -upper - er * .3, -er * .9), (eh * .5, -upper + er * 1.5, er * .8), "steel", .05), box((-eh * .26, -upper - er * .1, er * .5), (eh * .26, -upper + er * 1.3, er * 1.02), "steel2", .04)))
    F("Elbow joint_", "fore_", pin(eh, er))
    F("Elbow block_", "fore_", box((-eh * .42, -er * 1.75, -er * .85), (eh * .42, er * .2, er * .95), "steel2", .05, (1.1, 1)))
    F("Forearm bone_", "fore_", join(box((-.18, -lower + .2, -.2), (.18, -er * 1.4, .2), "steel", .04), box((-.3, -lower * .72, -.3), (.3, -lower * .45, .3), "steel2", .05)))
    F("Forearm piston_", "fore_", join(rod((-.26, -er * 1.6, -.12), (-.2, -lower + .15, -.1), .09), rod((.26, -er * 1.6, -.12), (.2, -lower + .15, -.1), .09)))
    fist(m, plate, hand)
