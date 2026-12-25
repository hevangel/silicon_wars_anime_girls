"""Build the Cyber Circuit AX-02 Redstone GLB. Requires numpy and Pillow.

Reference: website/artwork/key-art/cyber-circuit-amd-ax02.webp
Run python tools/build_ax02.py from the repository. Dimensions are metres,
+X aft, +Y up. Sections are drawn on the right half and mirrored about Z=0.
The livery is projected onto the shells, including separate left/right text.
"""
import io
import json
import struct
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "website/games/cyber-circuit/garage/ax02.glb"
RED, INK, WHITE = "#a00c23", "#202127", "#fff8ee"
materials = {}
parts = defaultdict(list)


def finish(name, color, rough=.34, metal=.25, uv=None, glow=None):
    materials[name] = color, rough, metal, uv, glow
    return name


paint = finish("Crimson", RED, .27)
carbon = finish("Carbon composite", "#191a20", .5, .14)
edge = finish("Graphite", "#474850", .36, .45)
dark = finish("Intake shadow", "#090a0f", .83, 0)
rim = finish("Forged magnesium", "#484950", .31, .68)
steel = finish("Titanium", "#999696", .29, .78)
brass = finish("Inconel", "#76625a", .32, .73)
led = finish("Rain light", "#ff1d1d", glow=[1, .013, .004])


def label(canvas, text, box, color=WHITE, italic=False):
    # Size lettering by cap height to keep small service marks readable.
    try:
        font = ImageFont.truetype("arialbi.ttf" if italic else "arialbd.ttf", 180)
    except OSError:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 180)
    x, y, w, h = box
    mask = Image.new("L", (int(font.getlength(text)) + 80, 300))
    ImageDraw.Draw(mask).text((25, 0), text, font=font, fill=255)
    canvas.paste(color, (x, y, x+w, y+h), mask.crop(mask.getbbox()).resize((w, h), Image.Resampling.LANCZOS))


def arrow(canvas, x, y, size):
    draw = ImageDraw.Draw(canvas)
    for path in [[(0, 0), (10, 0), (10, 10), (7, 7), (7, 3), (3, 3)],
                 [(0, 5.2), (3, 2.2), (3, 7), (7.8, 7), (4.8, 10), (0, 10)]]:
        draw.polygon([(x+u*size/10, y+v*size/10) for u, v in path], WHITE)


def amd(canvas, x, y, h):
    label(canvas, "AMD", (x, y, int(3.05*h), h))
    arrow(canvas, x+int(3.2*h), y, h)


def side_livery(name, canvas, x0, x1, y0, y1):
    # The opposite panel reverses its U direction. Bake the lettering
    # in both orientations so the paint sweep still runs towards the tail.
    return finish(name, canvas, .29, .23,
                  lambda x, y, z: ((x-x0)/(x1-x0), (y1-y)/(y1-y0)))


def graphics():
    # A seamless two-over, two-under carbon twill for the exposed aero parts.
    y, x = np.indices((128, 128))
    u, v = x+y, x-y
    tow = np.where((u//8 + v//8) % 4 < 2, u, v)
    twill = 24 + 15*np.sin(pi*(tow % 8)/8) + 3*(tow % 2)
    weave = Image.fromarray(np.stack([twill, twill+1, twill+5], 2).astype("u1"))
    finish("Twill", weave, .44, .19, lambda x, y, z: (x*3.8, (z-y)*3.8))

    nose = Image.new("RGB", (256, 1536), RED)
    d = ImageDraw.Draw(nose)
    d.rounded_rectangle((65, 500, 191, 707), 22, outline="#71081b", width=2)
    for u in (75, 181):
        for v in (514, 693):
            d.ellipse((u-2, v-2, u+2, v+2), "#53202a")
    d.line([(0, 767), (256, 767)], "#71081b", 2)
    label(nose, "02", (75, 818, 106, 113), italic=True)
    label(nose, "REDSTONE", (83, 1095, 90, 14), italic=True)
    label(nose, "RACING TEAM", (90, 1117, 76, 9))
    arrow(nose, 98, 1293, 60)
    d.rounded_rectangle((116, 1410, 140, 1438), 3, "#eba329")
    finish("02 nose", nose, .27, .25, lambda x, y, z: (.5+z/.6, (-x+.1)/2.64))

    caution = Image.new("RGB", (512, 128), INK)
    d = ImageDraw.Draw(caution)
    d.polygon([(17, 100), (61, 20), (105, 100)], "#f6b133")
    label(caution, "!", (56, 51, 10, 36), INK)
    label(caution, "HIGH VOLTAGE", (130, 40, 309, 23))
    label(caution, "ENERGY RECOVERY SYSTEM", (130, 73, 309, 13))
    for side in [1, -1]:
        card = caution if side == 1 else caution.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        side_livery("ERS "+str(side), card, -.866, -.489, .11, .205)

    for side in [1, -1]:
        pod = Image.new("RGB", (1536, 512), RED)
        d = ImageDraw.Draw(pod)
        d.polygon([(823, 0), (907, 110), (941, 177), (948, 231), (937, 288),
                   (911, 338), (862, 384), (798, 417), (708, 438), (585, 446),
                   (0, 458), (0, 512), (1536, 512), (1536, 0)], INK)
        d.line([(318, 10), (315, 184), (301, 265), (267, 331), (217, 369),
                (0, 437)], "#72091c", 2)
        if side == -1:
            pod = pod.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        amd(pod, 345 if side == 1 else 710, 161, 115)
        label(pod, "RACING", (1060 if side == 1 else 340, 312, 134, 21), italic=True)
        label(pod, "TECHNOLOGIES", (1060 if side == 1 else 340, 341, 134, 12))
        if side == -1:
            pod = pod.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        side_livery("Sidepod "+str(side), pod, -.58, 1.78, .055, .675)

        hood = Image.new("RGB", (1024, 512), RED)
        d = ImageDraw.Draw(hood)
        d.polygon([(325, 0), (705, 160), (749, 198), (789, 279),
                   (793, 376), (754, 512), (1024, 512), (1024, 0)], INK)
        d.line([(175, 0), (191, 109), (199, 183), (214, 209),
                (301, 277), (325, 338), (342, 492)], "#74081d", 2)
        if side == -1:
            hood = hood.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        amd(hood, 260 if side == 1 else 508, 161, 61)
        label(hood, "AX-02", (811 if side == 1 else 95, 350, 118, 29), italic=True)
        if side == -1:
            hood = hood.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        side_livery("Engine cover "+str(side), hood, .09, 1.67, .35, 1.045)

    for name, bounds, rear in [("DRS", (1.82, 2.55, .27, 1.02), True),
                                ("Cascade", (-2.48, -1.77, .015, .42), False)]:
        plate = Image.new("RGB", (512, 512), RED)
        if rear:
            label(plate, "02", (150, 254, 170, 124), italic=True)
            amd(plate, 201, 135, 34)
        else:
            amd(plate, 235, 171, 40)
        for side in [1, -1]:
            if side == -1:
                # The end plates are swept. Reverse graphics within their
                # printed area, not about the center of the whole plate.
                box = (140, 0, 404, 512) if rear else (222, 0, 416, 512)
                face = plate.copy()
                face.paste(plate.crop(box).transpose(Image.Transpose.FLIP_LEFT_RIGHT), box)
            else:
                face = plate
            side_livery(name+" "+str(side), face, *bounds)

    foot = Image.new("RGB", (512, 512), INK)
    label(foot, "REDSTONE", (105, 152, 302, 56), italic=True)
    finish("Splitter", foot, .46, .23,
           lambda x, y, z: (.5+(z-np.copysign(.623, z))/.54, (-x-2.19-.186*(.623-abs(z)))/.34))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def grid(mat, rows, *, mirror=False, flip=False, loop=False, shade=1):
    """Stitch neighbouring contours and average the normals along smooth seams."""
    p = np.array(rows, float)
    m, n, _ = p.shape
    ids = np.arange(m*n).reshape(m, n)
    a = ids[:-1, :-1].flatten()
    tri = np.vstack([np.stack([a, a+1, a+n], 1), np.stack([a+1, a+1+n, a+n], 1)])
    if flip:
        tri = tri[:, ::-1]
    p = p.reshape(-1, 3)
    corners = p[tri]
    areas = np.cross(corners[:, 1]-corners[:, 0], corners[:, 2]-corners[:, 0])
    # Discard the collapsed triangles around the center of a panel cap.
    valid = np.linalg.norm(areas, axis=1) > 1e-12
    tri, areas = tri[valid], areas[valid]
    normals = np.zeros_like(p)
    for i in range(3):
        np.add.at(normals, tri[:, i], areas)
    if loop:
        normals[::n] += normals[n-1::n]
        normals[n-1::n] = normals[::n]
    used, indices = np.unique(tri.ravel(), return_inverse=True)
    tri = indices.reshape(-1, 3)
    p, normals = p[used], unit(normals[used])
    # Shade the underside and recesses even in a fully lit environment.
    ao = np.broadcast_to(shade, (m, n)).flatten()[used] * np.clip(.53 + p[:, 1]*2.3, .45, 1)
    ao *= np.minimum(1, 1.06 + .65*normals[:, 1])
    for sign in ([1, -1] if mirror else [1]):
        name = mat if mat in materials else f"{mat} {sign}"
        sides = np.array([1, 1, sign])
        parts[name].append((p*sides, normals*sides, ao, tri if sign == 1 else tri[:, ::-1]))


def spline(points, count=3):
    """Cubic section interpolation, with the two end stations clamped."""
    p = np.array(points)
    a, b = p[:-1], p[1:]
    tangent = np.gradient(p, axis=0)
    t = np.arange(count)[None, :, None]/count
    curve = (a[:, None] + (b-a)[:, None]*t*t*(3-2*t)
             + t*(1-t)*((1-t)*tangent[:-1, None]-t*tangent[1:, None]))
    return np.vstack([curve.reshape(-1, p.shape[1]), p[-1]])


def revolve(mat, origin, axis, profile, segments=16, **kw):
    axis = unit(np.array(axis))
    u = unit(np.cross(axis, (0, 1, 0) if abs(axis[1]) < .9 else (1, 0, 0)))
    v = np.cross(axis, u)
    rays = [u*cos(t) + v*sin(t) for t in np.linspace(0, 2*pi, segments+1)]
    grid(mat, [origin + axis*d + np.array(rays)*r for d, r in profile], loop=True, **kw)


def strut(mat, a, b, radius, segments=9, **kw):
    axis = np.subtract(b, a)
    revolve(mat, a, axis, [(0, radius), (np.linalg.norm(axis), radius)], segments, **kw)


def panel(mat, points, z, depth, inner=None, **kw):
    """Solid end plate from an XY outline, ordered counterclockwise."""
    xy = np.asarray(points)
    rings = [np.column_stack([xy, np.full(len(xy), at)]) for at in [z-depth/2, z+depth/2]]
    for i, (a, b) in enumerate(zip(*rings)):
        j = (i+1) % len(points)
        grid(paint if inner else mat, [[a, rings[0][j]], [b, rings[1][j]]], **kw)
    for i, ring in enumerate(rings):
        center = np.mean(ring, axis=0)
        grid(inner if i == 0 and inner else mat,
             [np.tile(center, (len(ring)+1, 1)), np.vstack([ring, ring[0]])], flip=i == 1, **kw)


def shell(mat, stations, contour, **kw):
    # Stations give x, lateral center, half-width, bottom and crown height.
    grid(mat, [[(x, low+(high-low)*h, z+w*u) for u, h in contour]
               for x, z, w, low, high in spline(stations)], **kw)


def bodywork():
    # Black tub and painted nose share a shoulder line. Leave the top
    # of the tub open between the dash bulkhead and the engine cover.
    nose = [(-2.45, 0, .035, .211, .236), (-2.425, 0, .094, .196, .254),
            (-2.35, 0, .12, .185, .28), (-2.08, 0, .135, .203, .357),
            (-1.74, 0, .157, .25, .45), (-1.45, 0, .17, .291, .526),
            (-1.13, 0, .193, .297, .571), (-.82, 0, .218, .258, .596),
            (-.62, 0, .239, .182, .608), (-.49, 0, .25, .155, .608)]
    shoulder = [(0, 1), (.45, .994), (.78, .966), (.9, .914), (.97, .823), (1, .706)]
    belly = [(1, .706), (1, .35), (.985, .16), (.88, .044), (.63, 0), (0, 0)]
    shell("02 nose", nose, shoulder, mirror=True)
    shell("Twill", nose, belly, mirror=True)
    tip = [(u*.035, .211+h*.025) for u, h in shoulder+belly[1:]]
    grid(paint, [[(-2.45, y, z) for z in [-w, w]] for w, y in tip[::-1]])
    shell(carbon, [nose[-1], (-.25, 0, .30, .10, .61), (.12, 0, .32, .081, .65),
                   (.72, 0, .28, .072, .60), (1.60, 0, .15, .123, .46),
                   (2.12, 0, .11, .158, .395)], belly, mirror=True)
    for x, w, y in [(-1.65, .16, .39), (-1.29, .18, .421)]:
        shell(carbon, [(x-.078, w, .12, y-.01, y), (x-.05, w, .126, y-.023, y+.009),
                       (x+.076, w, .116, y, y+.012)], [(0, 1), (.95, 1), (1, 0), (0, 0)], mirror=True)
    # Pitot tube, access fasteners, camera pods and two nose pylons.
    strut(carbon, (-1.104, .565, 0), (-1.13, .702, 0), .007)
    strut(steel, (-1.185, .697, 0), (-1.13, .702, 0), .004)
    panel(carbon, [(-2.33, .105), (-2.14, .095), (-2.10, .24), (-2.28, .22)], .084, .019, mirror=True)
    strut(steel, (-1.38, .473, .154), (-1.38, .473, .173), .009, mirror=True)

    # Forward-facing intake with a rolled lip, a dark duct set deep behind
    # the lip, and a pinched waist above the underfloor.
    pod = [(-.46, .457, .262, .335, .59), (-.37, .46, .283, .291, .604),
           (-.21, .46, .309, .209, .62), (.045, .464, .316, .139, .622),
           (.35, .456, .32, .109, .612), (.67, .431, .303, .103, .57),
           (.91, .387, .277, .11, .504), (1.15, .32, .233, .132, .413),
           (1.37, .236, .172, .149, .365), (1.61, .19, .126, .162, .341),
           (1.78, .166, .085, .182, .314)]
    profile = [(-1, .74), (-.96, .93), (-.68, 1), (-.11, 1), (.42, .985),
               (.76, .943), (.935, .87), (.991, .79), (1, .68), (.98, .54),
               (.935, .38), (.819, .194), (.654, .079), (.39, .018),
               (0, 0), (-.61, .03), (-.93, .13), (-1, .35), (-1, .74)]
    shell("Sidepod", pod, profile, mirror=True, loop=True,
          shade=[.49, .61, .85, .97, 1, 1, 1, 1, 1, 1, .94, .77, .48, .36, .28, .26, .3, .42, .49])
    lip = [(-.431, .454, .204, .378, .537), (-.466, .455, .215, .366, .554),
           (-.481, .456, .234, .35, .577), pod[0]]
    shell(paint, lip, profile, mirror=True, loop=True)
    shell(dark, [(-.31, .45, .005, .442, .452), (-.355, .45, .184, .39, .522), lip[0]],
          profile, mirror=True, loop=True, shade=.26)
    # Undercut the intake, then roll its lower edge into a carbon skirt.
    grid("Twill", [[(x, h+.016, w-.046), (x, h, w), (x, h-.018, w),
                     (x, h-.031, w-.04), (x, .074, w-.13), (x, .066, .18)]
                    for x, w, h in spline([(-.35, .321, .17), (-.146, .449, .16),
                                           (.09, .555, .125), (.416, .557, .103),
                                           (.76, .508, .112), (1.04, .46, .135),
                                           (1.22, .337, .148), (1.42, .233, .169)])],
         mirror=True, shade=[.48, .88, .84, .61, .38, .27])
    panel(paint, [(-.427, .32), (-.266, .367), (-.245, .59), (-.355, .61), (-.386, .424)],
          .751, .017, mirror=True)

    # Raised spine, roll hoop and central airbox.
    engine = [(.175, 0, .208, .44, .707), (.283, 0, .233, .402, .747),
              (.447, 0, .254, .376, .777), (.715, 0, .248, .342, .741),
              (1.015, 0, .213, .302, .665), (1.32, 0, .162, .279, .565),
              (1.62, 0, .137, .249, .506), (2.057, 0, .107, .24, .451)]
    shoulder = [(0, 1), (.55, .97), (.89, .82), (1, .62), (.974, .33), (.89, .053), (0, 0)]
    shell(paint, engine[:4], shoulder, mirror=True)
    shell("Engine cover", engine[3:], shoulder, mirror=True)
    # Cooling louvers sit flush on the inclined pod shoulders.
    for i in range(6):
        x = .274+i*.069
        def vent_point(dx, dy, z):
            at = x+dx-(z-.413)*.29
            return at, .627-.107*(at-.17)**2-.034*(z-.413)+dy, z
        grid(dark, [[vent_point(dx, dy, z) for dx, dy in
                    [(0, .001), (.009, .019), (.012, .022), (.043, .004)]]
                    for z in (.413, .457, .515, .579)], flip=True, mirror=True)
        strut(paint, vent_point(.012, .021, .413), vent_point(.012, .021, .579),
              .005, 7, mirror=True)
    duct = [(.25, 0, .104, .785, .975), (.293, 0, .122, .765, .99),
            (.42, 0, .145, .637, .99), (.642, 0, .159, .569, .948),
            (.936, 0, .15, .524, .853), (1.183, 0, .129, .47, .745),
            (1.471, 0, .095, .416, .61), (1.84, 0, .062, .381, .46)]
    duct_profile = [(0, 1), (.36, .982), (.62, .904), (.792, .733), (.96, .414),
                    (1, .212), (.934, .076), (.747, .028), (0, 0)]
    shell("Engine cover", duct, duct_profile, mirror=True)
    shell(paint, [(.265, 0, .079, .802, .952), (.24, 0, .087, .793, .96), duct[0]],
          duct_profile, mirror=True)
    shell(dark, [(.337, 0, .001, .86, .862), (.298, 0, .076, .805, .946),
                 (.265, 0, .079, .802, .952)], duct_profile, mirror=True, shade=.32)
    strut(paint, (.221, .662, .106), (.292, .818, .08), .024, mirror=True)
    # Swept carbon shark fin with a scalloped trailing edge and red cap.
    rows = [(.481, 1.31, 1.76), (.54, 1.283, 1.64), (.643, 1.147, 1.541),
            (.753, .974, 1.519), (.807, .831, 1.54), (.852, .72, 1.587),
            (.929, .565, 1.76), (.979, .482, 1.816)]
    grid("Twill", [[(x, y, .014) for x in (a, b)] for y, a, b in spline(rows)], mirror=True)
    grid(carbon, [[(b, y, z) for z in (.014, -.014)] for y, _, b in spline(rows)])
    panel(paint, [(.396, .97), (1.815, .97), (1.818, .992), (.396, .992)], 0, .032)
    strut(carbon, (.364, .968, 0), (.352, 1.042, 0), .039, 16)
    panel(carbon, [(.285, 1.027), (.436, 1.031), (.4, 1.06), (.299, 1.063)], 0, .26)
    strut(edge, (.332, 1.042, -.132), (.332, 1.042, .132), .02, 12)
    panel(carbon, [(.361, .86), (.483, .866), (.44, .896), (.377, .892)],
          .156, .115, mirror=True)


def cockpit():
    # Red cockpit sill, upholstered rim and sunken footwell.
    sill = [(-.49, .25, .608, .012), (-.467, .256, .61, .109), (-.383, .269, .61, .17),
            (-.264, .282, .613, .193), (-.055, .301, .627, .202),
            (.057, .307, .691, .194), (.144, .296, .707, .161), (.192, .25, .706, .039)]
    grid(paint, [[(x, .32, w*.94), (x, h-.087, w), (x, h-.027, w*.948),
                  (x, h, w*.83), (x, h, a)] for x, w, h, a in spline(sill)], mirror=True, flip=True)
    grid(dark, [[(x, .235, 0), (x, .26, a*.8), (x, h-.06, a*.91), (x, h, a)]
                for x, w, h, a in spline(sill)], mirror=True, shade=.43)
    # Front and rear bulkheads close the cockpit below the rim.
    panel(dark, [(-.526, .289), (-.477, .276), (-.448, .585), (-.503, .584)], 0, .397)
    panel(carbon, [(.14, .298), (.235, .296), (.203, .69), (.123, .677)], 0, .424)
    shell(carbon, [(-.172, 0, .127, .296, .355), (-.063, 0, .159, .284, .392),
                   (.019, 0, .166, .278, .544), (.086, 0, .154, .277, .696),
                   (.133, 0, .128, .29, .756), (.188, 0, .113, .34, .741)],
          [(0, 1), (.6, .994), (.86, .972), (1, .896), (1, .011), (0, 0)], mirror=True)
    panel(paint, [(-.109, .37), (.08, .565), (.125, .68), (.082, .63), (-.138, .37)], .091, .04, mirror=True)
    strut(edge, (-.432, .375, 0), (-.314, .535, 0), .025)
    panel(carbon, [(-.34, .466), (-.299, .47), (-.284, .588), (-.323, .59)], 0, .25)
    panel(dark, [(-.302, .501), (-.29, .501), (-.279, .58), (-.294, .58)], 0, .119)
    screen = finish("Telemetry", "#123a38", .35, .07, glow=[.022, .18, .12])
    for i, width in enumerate([.068, .046, .081]):
        h = .515+.013*i
        panel(screen, [(-.29, h), (-.283, h), (-.281, h+.006), (-.29, h+.006)], 0, width)
    for z in np.linspace(-.05, .05, 9):
        revolve(led if abs(z) > .038 else screen, (-.287, .564, z), (1, 0, 0),
                [(0, .004), (.013, .004), (.013, .0002)], 8)
    strut(dark, (-.331, .463, .129), (-.31, .596, .127), .019, mirror=True)
    for h, mat in [(.525, brass), (.551, paint), (.576, steel)]:
        revolve(mat, (-.297, h, .09), (1, 0, 0), [(0, .009), (.018, .009), (.02, .0003)],
                9, mirror=True)
    # One curved halo rail either side of a swept central support.
    rail = [(-.525, .814, 0), (-.501, .818, .093), (-.449, .819, .167),
            (-.366, .808, .216), (-.249, .787, .244), (-.024, .749, .253),
            (.08, .731, .255), (.132, .705, .251)]
    rings = []
    rail = spline(rail, 4)
    for center, tangent in zip(rail, np.gradient(rail, axis=0)):
        across = unit(np.cross(tangent, (0, 1, 0)))
        up = unit(np.cross(across, tangent))
        rings.append([center+.033*cos(a)*up+.031*sin(a)*across for a in np.linspace(0, 2*pi, 13)])
    grid(carbon, rings, mirror=True, loop=True)
    panel(carbon, [(-.683, .59), (-.602, .591), (-.508, .775), (-.463, .821),
                   (-.531, .832), (-.573, .784)], 0, .043)
    strut(carbon, (-.497, .583, .207), (-.444, .655, .421), .011, mirror=True)
    panel(paint, [(-.482, .65), (-.44, .642), (-.44, .695), (-.482, .691)], .44, .155, mirror=True)
    shell(paint, [(-.49, .44, .045, .66, .683), (-.473, .44, .098, .635, .702),
                  (-.411, .44, .105, .633, .704), (-.397, .44, .094, .639, .699)],
          [(-1, .66), (-.93, .923), (-.71, 1), (.719, 1), (.953, .922), (1, .65),
           (1, .27), (.889, 0), (-.9, 0), (-1, .26), (-1, .66)], mirror=True, loop=True)
    panel(steel, [(-.406, .643), (-.396, .643), (-.396, .695), (-.406, .695)], .44, .173, mirror=True)


def wings():
    # Cambered aerofoil sections. Span runs out from the centerline.
    section = [(0, .03), (.041, .39), (.152, .81), (.321, 1), (.5, .97),
               (.724, .71), (.968, .23), (1, .063), (.978, -.041), (.51, -.075),
               (.143, -.257), (.034, -.219), (0, .03)]

    def foil(mat, spans, thickness):
        grid(mat, [[(x+t*chord, y+t*rise+h*thickness, z) for t, h in section]
                   for z, x, y, chord, rise in spline(spans)], flip=True, mirror=True, loop=True)

    foil("Splitter", [(0, -2.51, .084, .44, .021), (.175, -2.49, .092, .41, .034),
                      (.31, -2.452, .078, .4, .034), (.59, -2.392, .06, .39, .053),
                      (.856, -2.341, .081, .396, .036), (.949, -2.32, .076, .425, .021),
                      (1.021, -2.302, .054, .448, .014)], .022)
    for i in range(3):
        x, y = -2.303+.091*i, .109+.05*i
        foil("Twill", [(.225+.039*i, x-.021, y-.018*i, .176, .033),
                      (.36+.019*i, x+.029, y+.011, .189, .057),
                      (.558, x+.066, y+.027, .187, .06),
                      (.731, x+.109, y+.026, .179, .053),
                      (.946, x+.159, y-.005, .162, .041)], .016)
        for z, dx in [(.466, .05), (.821, .132)]:
            strut(rim, (x+dx+.018, y-.037, z), (x+dx+.03, y+.062, z), .007, 7, mirror=True)
            strut(rim, (x+dx+.03, y+.062, z), (x+dx+.086, y+.067, z), .007, 7, mirror=True)
    panel("Cascade", [(-2.324, .062), (-1.866, .059), (-1.901, .366),
                      (-2.153, .323), (-2.196, .292), (-2.319, .136)], .955, .02, inner=carbon, mirror=True)
    foil(carbon, [(.962, -2.264, .142, .37, .074), (1.018, -2.236, .134, .342, .071)], .008)

    # Twin pylons, beam wing, main plane, red DRS flap and slotted endplates.
    panel(carbon, [(1.929, .321), (2.046, .332), (2.158, .828), (2.246, .894),
                   (2.091, .915), (2.027, .821)], .107, .029, mirror=True)
    foil(carbon, [(0, 2.066, .363, .386, .078), (.189, 2.056, .398, .379, .043),
                  (.548, 2.059, .397, .341, .038)], .018)
    foil("Twill", [(0, 1.998, .705, .419, .135), (.156, 2.027, .718, .387, .117),
                   (.4, 2.037, .741, .391, .109), (.548, 2.032, .749, .404, .097)], .042)
    foil(paint, [(0, 2.237, .815, .204, .149), (.155, 2.244, .821, .197, .136),
                 (.365, 2.256, .83, .185, .132), (.548, 2.254, .836, .187, .132)], .026)
    panel("DRS", [(2.045, .347), (2.406, .381), (2.505, .9), (2.448, .906),
                  (2.457, .971), (2.055, .986), (1.992, .776)], .553, .024, inner=carbon, mirror=True)
    for i in range(3):
        h = .849+.031*i
        panel(carbon, [(2.079, h), (2.298, h+.007), (2.323, h+.022),
                       (2.108, h+.016)], .567, .005, mirror=True)
    strut(rim, (2.16, .833, 0), (2.259, .976, 0), .016)
    panel(carbon, [(2.16, .942), (2.385, .953), (2.312, .991), (2.225, .991)], 0, .061)


def underfloor():
    deck = [(-.966, .552, .12), (-.809, .696, .119), (-.57, .766, .099),
            (-.174, .806, .065), (.59, .808, .063), (1.127, .777, .068),
            (1.349, .712, .084), (1.42, .522, .093), (1.614, .513, .118),
            (2.047, .513, .197), (2.447, .492, .291)]
    grid("Twill", [[(x, .046, 0), (x, .041, w*.37), (x, h-.043, w*.59),
                   (x, h-.035, w), (x, h, w), (x, h+.005, w*.932),
                   (x, h-.005, w*.86), (x, h-.003, 0)] for x, w, h in deck],
         mirror=True, flip=True, shade=[.42, .37, .39, .8, 1, .91, .63, .26])
    for z in (.189, .345, .476):
        panel(carbon, [(1.39, .065), (2.278, .057), (2.397, .088), (2.446, .288), (2.024, .226)],
              z, .019, mirror=True)
    # Close the trailing edge of the floor over the two Venturi channels.
    grid(carbon, [[(2.447, y, z) for y, z in row] for row in [
        [(.043, 0), (.043, .093), (.064, .133), (.23, .208), (.246, .39), (.22, .492)],
        [(.151, 0), (.151, .093), (.164, .133), (.288, .208), (.29, .39), (.29, .492)]
    ]], flip=True, mirror=True)
    panel(carbon, [(-.893, .083), (.014, .057), (-.418, .243), (-.633, .296), (-.961, .337)],
          .63, .021, mirror=True)
    panel("ERS", [(-.865, .112), (-.49, .112), (-.49, .203), (-.865, .203)],
          .641, .002, mirror=True)
    strut(edge, (-.938, .329, .629), (-.632, .288, .629), .009, mirror=True)
    # Hot exhaust sleeve over the gearbox, with a recessed mouth and rain LEDs.
    revolve(brass, (1.615, .513, 0), (1, 0, 0), [(0, .055), (.151, .069), (.337, .082),
            (.58, .079), (.67, .084), (.707, .084), (.714, .078), (.714, .068)], 32)
    revolve(dark, (2.33, .513, 0), (1, 0, 0), [(0, .069), (-.18, .06), (-.185, .001)], 32)
    for x in (2.044, 2.205, 2.28):
        revolve(steel, (x, .513, 0), (1, 0, 0), [(0, .081), (.004, .086), (.011, .081)], 32)
    panel(carbon, [(1.425, .19), (2.391, .185), (2.391, .437), (1.498, .467)], 0, .218)
    panel(dark, [(2.372, .206), (2.407, .206), (2.407, .413), (2.372, .413)], 0, .136)
    for z in np.linspace(-.042, .042, 4):
        for h in np.linspace(.244, .38, 6):
            panel(led, [(2.405, h), (2.413, h), (2.413, h+.018), (2.405, h+.018)], z, .018)


def tires():
    # Unwrap both sidewalls in wheel-local coordinates. White arc segments
    # and the two curved legends leave the running surface unmarked.
    wall = Image.new("RGB", (1024, 1024), "#26262b")
    d = ImageDraw.Draw(wall)
    d.ellipse((149, 149, 875, 875), outline="#424146", width=6)
    for angle in (0, 180):
        d.arc((69, 69, 955, 955), angle-54, angle+54, "#ddd9d2", 14)
    for text, angle in [("PIRELLI", 0), ("REDSTONE", 180)]:
        for i, ch in enumerate(text):
            turn = angle+(i-(len(text)-1)/2)*8
            glyph = Image.new("RGB", (1024, 1024), "#26262b")
            label(glyph, ch, (489, 38, 46, 66), "#efece0", italic=True)
            glyph = glyph.rotate(-turn, Image.Resampling.BICUBIC, fillcolor="#26262b")
            wall = Image.fromarray(np.maximum(np.asarray(wall), np.asarray(glyph)))
    finish("Slick sidewalls", wall, .68, .02,
           lambda x, y, z: (.5+np.sign(z)*(x-np.where(x<0, -1.4, 1.805))/.69, 1-y/.69))
    rubber = finish("Slick tread", "#252529", .64, .018)
    for x, half in [(-1.4, .166), (1.805, .192)]:
        z = 1.014-half
        hub = (x, .345, z)

        def wheel(mat, profile, segments=48, **kw):
            revolve(mat, hub, (0, 0, 1), profile, segments, mirror=True, **kw)

        wheel(rubber, [(-half-.004, .223), (-half-.008, .276), (-half, .316),
                       (-half+.008, .332), (-half+.025, .342), (-half+.054, .345),
                       (0, .345), (half-.054, .345), (half-.028, .343),
                       (half-.015, .339), (half-.005, .332), (half, .324)], 56)
        wheel("Slick sidewalls", [(half, .324), (half+.007, .305), (half+.01, .279),
                                  (half+.008, .254), (half+.002, .236), (half, .231)], 56)
        wheel(rim, [(half, .237), (half+.005, .232), (half+.005, .219),
                    (half-.003, .215), (half-.094, .209)])
        wheel(rim, [(-half, .233), (-half-.003, .223), (-half+.029, .204), (-half+.024, .015)],
              flip=True, shade=.58)
        wheel(dark, [(half-.103, .213), (half-.103, .013)], shade=.46)
        wheel(steel, [(half-.08, .185), (half-.079, .107)], shade=.57)
        if x < 0:
            wheel(carbon, [(half-.007, .214), (half-.002, .206), (half-.001, .172),
                           (half-.007, .097), (half-.013, .069), (half-.031, .055)])
            for t in np.linspace(0, 2*pi, 8, endpoint=False):
                p = (x+.18*cos(t), .345+.18*sin(t), 1.013)
                revolve(dark, p, (0, 0, 1), [(0, .008), (.002, .008), (.002, .001)], 7, mirror=True)
        else:
            for t in np.linspace(0, 2*pi, 10, endpoint=False):
                strut(rim, (x+.04*cos(t), .345+.04*sin(t), .974),
                      (x+.217*cos(t+.12), .345+.217*sin(t+.12), .993), .014, 6, mirror=True)
        wheel(rim, [(half-.069, .072), (half-.023, .068), (half-.016, .048)], 24)
        wheel(brass, [(half-.023, .051), (half-.004, .052), (half, .04), (half-.01, .03)], 20)
        wheel(steel, [(half-.013, .029), (half-.005, .027), (half-.005, .001)], 12)
        wheel(carbon, [(-half-.063, .109), (-half-.048, .152), (-half+.026, .186)], 28)
        wheel(rim, [(-half-.071, .001), (-half-.062, .114)], 16)

        # Wishbones, steering links, pushrods and their chassis pickups.
        upright = z-half-.032
        for height, offset, root in [(.407, .039, .436), (.257, -.025, .296)]:
            for delta in (-.23, .364):
                a = (x+delta, root, .104)
                b = (x+offset, height, upright)
                strut(carbon, a, b, .019, mirror=True)
                strut(rim, np.add(a, (0, 0, .044)), np.add(a, (0, 0, .092)), .027, mirror=True)
        strut(edge, (x+.087, .495, .097), (x+.012, .29, upright), .014, mirror=True)
        strut(carbon, (x-.125, .361, .132), (x-.112, .352, upright), .012, mirror=True)
        if x > 0:
            strut(steel, (x, .345, .069), (x, .345, upright), .026, mirror=True)


def write_glb():
    """Pack one indexed primitive per finish, with all maps embedded."""
    binary = bytearray()
    model = dict(asset=dict(version="2.0", generator="Silicon Wars / tools/build_ax02.py"),
                 scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name="AX-02 Redstone", mesh=0)],
                 meshes=[dict(primitives=[])], materials=[], images=[], textures=[],
                 accessors=[], bufferViews=[])

    def chunk(data):
        model["bufferViews"].append(dict(buffer=0, byteOffset=len(binary), byteLength=len(data)))
        binary.extend(data)
        binary.extend(bytes(-len(data) % 4))
        return len(model["bufferViews"])-1

    def accessor(values, dtype, component, **kwargs):
        array = np.asarray(values, dtype)
        kind = "SCALAR" if array.ndim == 1 else "VEC"+str(array.shape[1])
        model["accessors"].append(dict(bufferView=chunk(array.tobytes()), componentType=component,
                                       count=len(array), type=kind, **kwargs))
        return len(model["accessors"])-1

    for name, pieces in parts.items():
        color, rough, metal, uv, glow = materials[name]
        pbr = dict(roughnessFactor=rough, metallicFactor=metal)
        material = dict(name=name, pbrMetallicRoughness=pbr)
        if glow:
            material["emissiveFactor"] = glow
        coords, normals, ao, faces = zip(*pieces)
        offsets = np.cumsum([0] + [len(p) for p in coords[:-1]])
        coords = np.vstack(coords).astype("<f4")
        normals = np.vstack(normals)
        indices = np.vstack([f+offset for f, offset in zip(faces, offsets)])
        assert len(coords) < 65536
        assert np.allclose(np.linalg.norm(normals, axis=1), 1), name
        shades = np.round(np.concatenate(ao)*255).astype("u1")
        attrs = dict(POSITION=accessor(coords, "<f4", 5126, min=coords.min(0).tolist(), max=coords.max(0).tolist()),
                     NORMAL=accessor(normals, "<f4", 5126),
                     COLOR_0=accessor(np.column_stack([shades]*3+[np.full_like(shades, 255)]), "u1", 5121, normalized=True))
        if uv:
            data = io.BytesIO()
            color.save(data, format="PNG", optimize=True)
            pbr["baseColorTexture"] = dict(index=len(model["textures"]))
            model["textures"].append(dict(source=len(model["images"])))
            model["images"].append(dict(bufferView=chunk(data.getvalue()), mimeType="image/png", name=name))
            coords_uv = np.column_stack(uv(*coords.T))
            if name != "Twill":
                coords_uv = np.clip(coords_uv, 0, 1)
            attrs["TEXCOORD_0"] = accessor(coords_uv, "<f4", 5126)
        else:
            rgb = np.array(list(bytes.fromhex(color[1:]))) / 255
            pbr["baseColorFactor"] = [*np.where(rgb <= .04045, rgb/12.92, ((rgb+.055)/1.055)**2.4), 1]
        model["meshes"][0]["primitives"].append(dict(attributes=attrs, indices=accessor(indices.ravel(), "<u2", 5123),
                                                      material=len(model["materials"])))
        model["materials"].append(material)
    model["buffers"] = [dict(byteLength=len(binary))]
    header = json.dumps(model, separators=(",", ":"), allow_nan=False).encode()
    header += b" " * (-len(header) % 4)
    OUT.write_bytes(struct.pack("<4s4I", b"glTF", 2, 28+len(header)+len(binary), len(header), 0x4e4f534a)
                    + header + struct.pack("<I4s", len(binary), b"BIN\0") + binary)
    print(f"{OUT.name}: {sum(len(t) for meshes in parts.values() for *_, t in meshes):,} triangles, "
          f"{len(parts)} finishes, {OUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    graphics()
    bodywork()
    cockpit()
    wings()
    underfloor()
    tires()
    write_glb()
