"""Livery painting in aircraft coordinates. Colours are sRGB, 0 to 1."""
import re

import numpy as np
from PIL import Image, ImageDraw, ImageFont

A = np.array
PLANES = {"xz": (0, 2), "xy": (0, 1), "yz": (1, 2)}


def rgb(color):
    return A([int(color[i:i+2], 16) for i in (1, 3, 5)], "f4")/255


def noise(p, scale, seed=0):
    """Cheap smooth value noise in 3D, -1 to 1."""
    rng = np.random.default_rng(seed)
    table = rng.uniform(-1, 1, 4096).astype("f4")
    q = p*scale
    i = np.floor(q).astype("i4")
    f = (q - i).astype("f4")
    f = f*f*(3 - 2*f)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = (i[..., 0] + dx)*73856093 ^ (i[..., 1] + dy)*19349663 ^ (i[..., 2] + dz)*83492791
                w = (np.where(dx, f[..., 0], 1 - f[..., 0])*np.where(dy, f[..., 1], 1 - f[..., 1])
                     * np.where(dz, f[..., 2], 1 - f[..., 2]))
                out = out + table[h & 4095]*w
    return out


class Painter:
    def __init__(self, chart, texel):
        _, _, w, h = chart.box
        self.tag, self.chart, self.texel = chart.tag, chart, texel/chart.density
        self.p, self.n = chart.sample(h, w, 6)
        self.color = np.zeros((h, w, 3), "f4")
        self.shade = np.ones((h, w), "f4")
        self.x, self.y, self.z = (self.p[..., i] for i in range(3))

    def fill(self, color, mask=None):
        c = rgb(color)
        if mask is None:
            self.color[:] = c
        else:
            m = np.asarray(mask, "f4")[..., None]
            self.color += (c - self.color)*m

    def over(self, d, soft=1.):
        """Antialiased mask from a signed distance in metres, positive inside."""
        return np.clip(d/(self.texel*soft) + .5, 0, 1)

    def below(self, plane, points, side=-1):
        """Mask on one side of a polyline given as y(x) in the plane."""
        a, b = PLANES[plane]
        q = np.asarray(points, float)
        return self.over(side*(self.p[..., b] - np.interp(self.p[..., a], q[:, 0], q[:, 1])))

    def poly(self, plane, points, keep=None):
        a, b = PLANES[plane]
        px, py = self.p[..., a], self.p[..., b]
        q = np.asarray(points, float)
        inside, dist = np.zeros(px.shape, bool), np.full(px.shape, 9., "f4")
        for (x0, y0), (x1, y1) in zip(q, np.roll(q, -1, 0)):
            with np.errstate(divide="ignore", invalid="ignore"):
                hit = ((y0 > py) != (y1 > py)) & (px < (x1 - x0)*(py - y0)/((y1 - y0) or 1e-9) + x0)
            inside ^= hit
            dist = np.minimum(dist, self._segment(px, py, x0, y0, x1, y1)[0])
        m = self.over(np.where(inside, dist, -dist))
        return m if keep is None else m*keep

    @staticmethod
    def _segment(px, py, x0, y0, x1, y1):
        dx, dy = x1 - x0, y1 - y0
        length = max((dx*dx + dy*dy)**.5, 1e-9)
        t = ((px - x0)*dx + (py - y0)*dy)/length
        c = np.clip(t, 0, length)
        return np.hypot(px - x0 - c*dx/length, py - y0 - c*dy/length), t, length

    def seam(self, plane, points, width=.008, dark=.42, rivets=None, keep=1, closed=False, gap=.022):
        """Panel line with a lit edge. rivets is the pitch in metres."""
        a, b = PLANES[plane]
        px, py = self.p[..., a], self.p[..., b]
        q = np.asarray(points, float)
        if closed:
            q = np.vstack([q, q[:1]])
        lo, hi = q.min(0) - .08, q.max(0) + .08
        near = (px > lo[0]) & (px < hi[0]) & (py > lo[1]) & (py < hi[1])
        if np.ndim(keep):
            near &= keep > .01
        rows, cols = np.flatnonzero(near.any(1)), np.flatnonzero(near.any(0))
        if not len(rows):
            return
        cut = np.s_[rows[0]:rows[-1]+1, cols[0]:cols[-1]+1]
        px, py = px[cut], py[cut]
        k = keep[cut] if np.ndim(keep) else keep
        w = max(width, self.texel*1.15)
        dist, dots = np.full(px.shape, 9., "f4"), np.zeros(px.shape, "f4")
        for (x0, y0), (x1, y1) in zip(q[:-1], q[1:]):
            d, t, length = self._segment(px, py, x0, y0, x1, y1)
            dist = np.minimum(dist, d)
            if rivets:
                e = np.hypot(d - gap, (t + rivets/2) % rivets - rivets/2)
                dots = np.maximum(dots, np.clip((.0052 - e)/self.texel + .5, 0, 1)*((t > -.01) & (t < length + .01)))
        line = np.clip((w/2 - dist)/self.texel + .5, 0, 1)
        lit = np.clip(1 - np.abs(dist - w*1.25)/(w*.8), 0, 1)
        s = self.shade[cut]
        s *= 1 - (1 - dark)*line*k
        s *= 1 + .1*lit*k
        s *= 1 - .4*dots*k

    def decal(self, mask, at, u, v, height, color=None, facing=None, bend=0):
        """Project a greyscale (or RGBA) image along u × v, centred on a point."""
        rgba = mask.mode == "RGBA"
        W, H = mask.size
        k = max(1, int(H/(height/self.texel)/1.6))
        if k > 1:
            mask = mask.resize((max(1, W//k), max(1, H//k)), Image.Resampling.LANCZOS)
        im = np.asarray(mask, "f4")/255
        im = im[..., None] if im.ndim == 2 else im
        h, w = im.shape[:2]
        width = height*W/H
        u, v = A(u, "f4")/np.linalg.norm(u), A(v, "f4")/np.linalg.norm(v)
        q = self.p - A(at, "f4")
        s, t = (q @ u)/width + .5, .5 - (q @ v)/height
        on = (s > 0) & (s < 1) & (t > 0) & (t < 1)
        if facing is not None:
            on &= (self.n @ A(facing, "f4")) > .05
        if not on.any():
            return
        fx, fy = np.clip(s[on]*w - .5, 0, w - 1.001), np.clip(t[on]*h - .5, 0, h - 1.001)
        ix, iy = fx.astype(int), fy.astype(int)
        jx, jy = np.minimum(ix + 1, w - 1), np.minimum(iy + 1, h - 1)
        a, b = (fx - ix)[:, None], (fy - iy)[:, None]
        c = (im[iy, ix]*(1-a) + im[iy, jx]*a)*(1-b) + (im[jy, ix]*(1-a) + im[jy, jx]*a)*b
        if rgba:
            self.color[on] += (c[:, :3] - self.color[on])*c[:, 3:]
        else:
            self.color[on] += (rgb(color) - self.color[on])*c

    def finish(self):
        grime = 1 + .022*noise(self.p, 1.7, 1) + .018*noise(self.p, 6.5, 2)
        return np.clip(self.color*(self.shade*grime)[..., None], 0, 1)


def compose(atlas, paint, ao, strength=.62):
    size = atlas.size
    out = np.full((size, size, 3), .5, "f4")
    im = Image.fromarray(np.clip(ao*255, 0, 255).astype("u1")).resize((size, size), Image.Resampling.BICUBIC)
    shade = np.asarray(im, "f4")/255
    for c in atlas.charts:
        p = Painter(c, 1/atlas.scale)
        paint(p)
        x, y, w, h = c.box
        out[y:y+h, x:x+w] = p.finish()
    out *= (1 - strength*(1 - shade))[..., None]
    return Image.fromarray(np.round(np.clip(out, 0, 1)*255).astype("u1"))


# ------------------------------------------------------------------ lettering
def text(string, size=240, font="bahnschrift.ttf", style="Bold", squeeze=1., slant=0., track=0):
    f = ImageFont.truetype(font, size)
    if style:
        try:
            f.set_variation_by_name(style)
        except OSError:
            pass
    im = Image.new("L", (int(f.getlength(string) + track*len(string)) + size, size*2))
    d, x = ImageDraw.Draw(im), size//2
    if track:
        for c in string:
            d.text((x, size//2), c, font=f, fill=255)
            x += f.getlength(c) + track
    else:
        d.text((x, size//2), string, font=f, fill=255)
    if slant:
        im = im.transform((im.width + int(im.height*slant), im.height), Image.Transform.AFFINE,
                          (1, slant, -im.height*slant, 0, 1, 0), Image.Resampling.BICUBIC)
    im = im.crop(im.getbbox())
    return im.resize((max(1, int(im.width*squeeze)), im.height), Image.Resampling.LANCZOS)


class Pen:
    """Vector shapes, drawn at 4x and averaged down."""

    def __init__(self, w, h, scale=200):
        self.k, self.size = scale*2, (int(w*scale), int(h*scale))
        self.im = Image.new("L", (self.size[0]*2, self.size[1]*2))
        self.d = ImageDraw.Draw(self.im)

    def pts(self, p):
        return [(float(x)*self.k, float(y)*self.k) for x, y in p]

    def poly(self, *p, ink=255):
        self.d.polygon(self.pts(p), fill=ink)

    def rect(self, x0, y0, x1, y1, r=0, ink=255, corners=None):
        self.d.rounded_rectangle([x0*self.k, y0*self.k, x1*self.k, y1*self.k], r*self.k, fill=ink,
                                 corners=corners)

    def oval(self, x, y, rx, ry, ink=255):
        self.d.ellipse([(x-rx)*self.k, (y-ry)*self.k, (x+rx)*self.k, (y+ry)*self.k], fill=ink)

    def done(self):
        im = self.im.resize(self.size, Image.Resampling.LANCZOS)
        return im.crop(im.getbbox())


def intel():
    """Lower-case wordmark with the square cyan dot, as RGBA."""
    s = .19                                     # stroke
    p = Pen(4.4, 1.5)
    base, xh, asc = 1.36, .46, .12
    p.rect(.1, xh, .1+s, base)                  # i
    # n
    p.rect(.47, xh, .47+s, base)
    p.rect(.47, xh, 1.16, xh+.62, .27, corners=(False, True, False, False))
    p.rect(.47+s, xh+s*.9, 1.16-s, base, .11, ink=0, corners=(False, True, False, False))
    p.rect(1.16-s, xh+.3, 1.16, base)
    # t
    p.rect(1.36, asc+.12, 1.36+s, base-.2)
    p.rect(1.36, xh, 1.80, xh+s*.9)
    p.rect(1.36, base-.45, 1.80, base, .24, corners=(False, False, False, True))
    p.rect(1.36+s, base-.6, 1.9, base-s*.9, .09, ink=0, corners=(False, False, False, True))
    p.rect(1.36, xh, 1.80, xh+s*.9)
    # e
    cy, r = (xh+base)/2, (base-xh)/2+.012
    p.oval(2.36, cy, r, r)
    p.oval(2.36, cy, r-s*.95, r-s*.95, ink=0)
    p.rect(2.36, cy+.075, 2.36+r+.03, cy+.24, ink=0)
    p.rect(2.36-r+s*.5, cy-.075, 2.36+r-.004, cy+.075)
    p.rect(3.0, asc, 3.0+s, base)               # l
    white = p.im.resize(p.size, Image.Resampling.LANCZOS)
    q = Pen(4.4, 1.5)
    q.rect(.1, asc+.02, .1+s, asc+.02+s)
    dot = q.im.resize(q.size, Image.Resampling.LANCZOS)
    im = Image.merge("RGBA", [*Image.composite(Image.new("RGB", p.size, "#22bdf2"),
                                               Image.new("RGB", p.size, "#f6f8fa"), dot).split(),
                              Image.fromarray(np.maximum(np.asarray(white), np.asarray(dot)))])
    return im.crop(im.getchannel("A").getbbox())


def arrow():
    """AMD's arrow mark on a unit square."""
    p = Pen(1, 1, 400)
    p.poly((0, 0), (1, 0), (1, 1), (.72, .72), (.72, .28), (.28, .28))
    p.poly((.26, .38), (0, .64), (0, 1), (.36, 1), (.62, .74), (.26, .74))
    return p.done()


def amd():
    word, mark = text("AMD", 300, "arialbd.ttf", None, squeeze=1.02), arrow()
    h = word.height
    mark = mark.resize((h, h), Image.Resampling.LANCZOS)
    im = Image.new("L", (word.width + int(h*.1) + h, h))
    im.paste(word, (0, 0))
    im.paste(mark, (word.width + int(h*.1), 0))
    return im


def star(blue=True):
    """Star and bar roundel as RGBA."""
    k, W, H = 2, 1000, 460
    im = Image.new("RGBA", (W*k, H*k))
    d = ImageDraw.Draw(im)
    s = lambda *v: [q*k for q in v]
    navy, white = "#262a31", "#f4f1ea"
    d.rectangle(s(20, 122, 980, 318), fill=navy)
    d.rectangle(s(48, 150, 952, 290), fill=white)
    d.ellipse(s(500-226, 4, 500+226, 456), fill=navy)
    pts = []
    for i in range(10):
        r = 206 if i % 2 == 0 else 206*.382
        a = -np.pi/2 + i*np.pi/5
        pts.append(((500 + r*np.cos(a))*k, (230 + r*np.sin(a))*k))
    d.polygon(pts, fill=white)
    return im.resize((W, H), Image.Resampling.LANCZOS)


def squared(string, t=.2, w=.62):
    """Blocky race numerals with clipped corners (0 to 9 as used here)."""
    p = Pen(len(string)*(w + .16) + .1, 1.1)
    for i, c in enumerate(string):
        x = .05 + i*(w + .16)
        r = .15
        p.rect(x, .05, x+w, 1.05, r)
        if c == "0":
            p.rect(x+t, .05+t, x+w-t, 1.05-t, .05, ink=0)
        elif c == "9":
            p.rect(x+t, .05+t, x+w-t, .5, .05, ink=0)
            p.rect(x-.01, .5+t, x+w-t, 1.05-t, .05, ink=0)
            p.rect(x-.01, .5+t, x+.1, .76, ink=0)
    return p.done()


def nvidia():
    """Wordmark built from strokes."""
    p, s = Pen(4.9, 1.1), .2
    t, b = .05, 1.05
    p.rect(.05, t, .75, b, .24, corners=(False, True, False, False))            # n
    p.rect(.05+s, t+s*.85, .75-s, b+.1, .1, ink=0, corners=(False, True, False, False))
    p.poly((.84, t), (1.08, t), (1.32, .74), (1.56, t), (1.8, t), (1.43, b), (1.21, b))   # V
    p.rect(1.9, t, 1.9+s, b)                                                    # I
    p.rect(2.24, t, 2.98, b, .34, corners=(False, True, True, False))           # D
    p.rect(2.24+s, t+s*.85, 2.98-s, b-s*.85, .18, ink=0, corners=(False, True, True, False))
    p.rect(3.1, t, 3.1+s, b)                                                    # I
    p.poly((3.4, b), (3.77, t), (4.01, t), (4.38, b), (4.14, b), (3.89, .36), (3.64, b))  # A
    p.poly((3.74, .84), (4.04, .84), (4.1, b), (3.93, b), (3.9, .99), (3.7, .99))
    return p.done()


EYE = ("M8.948 8.798v-1.43a6.7 6.7 0 0 1 .424-.018c3.922-.124 6.493 3.374 6.493 3.374s-2.774 3.851-5.75 3.851"
       "c-.398 0-.787-.062-1.158-.185v-4.346c1.528.185 1.837.857 2.747 2.385l2.04-1.714s-1.492-1.952-4-1.952"
       "a6.016 6.016 0 0 0-.796.035m0-4.735v2.138l.424-.027c5.45-.185 9.01 4.47 9.01 4.47s-4.08 4.964-8.33 4.964"
       "c-.37 0-.733-.035-1.095-.097v1.325c.3.035.61.062.91.062 3.957 0 6.82-2.023 9.593-4.408"
       ".459.371 2.34 1.263 2.73 1.652-2.633 2.208-8.772 3.984-12.253 3.984-.335 0-.653-.018-.971-.053v1.864H24V4.063z"
       "m0 10.326v1.131c-3.657-.654-4.673-4.46-4.673-4.46s1.758-1.944 4.673-2.262v1.237H8.94"
       "c-1.528-.186-2.73 1.245-2.73 1.245s.68 2.412 2.739 3.11M2.456 10.9s2.164-3.197 6.5-3.533V6.201"
       "C4.153 6.59 0 10.653 0 10.653s2.35 6.802 8.948 7.42v-1.237c-4.84-.6-6.492-5.936-6.492-5.936z")


def eye():
    """NVIDIA's eye, flattened from its outline."""
    tokens = re.findall(r"[a-zA-Z]|-?(?:\d+\.\d+|\.\d+|\d+)", EYE)
    paths, pts, cmd, i = [], [], "", 0
    pos = start = last = A([0., 0.])

    def take(n):
        nonlocal i
        out = [float(t) for t in tokens[i:i+n]]
        i += n
        return out
    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
        rel, c = cmd.islower(), cmd.lower()
        base = pos if rel else A([0., 0.])
        if c == "m":
            if pts:
                paths.append(pts)
            pos = start = base + take(2)
            pts, cmd = [pos], "l" if rel else "L"
            last = pos
        elif c == "z":
            pos, last = start, start
        elif c in "lhv":
            if c == "l":
                pos = base + take(2)
            else:
                q = pos.copy()
                k = 0 if c == "h" else 1
                q[k] = (pos[k] if rel else 0) + take(1)[0]
                pos = q
            pts.append(pos)
            last = pos
        elif c == "a":
            pos = base + take(7)[5:]
            pts.append(pos)
            last = pos
        else:
            c1 = 2*pos - last if c == "s" else base + take(2)
            c2, end = base + take(2), base + take(2)
            pts += [(1-t)**3*pos + 3*(1-t)**2*t*c1 + 3*(1-t)*t*t*c2 + t**3*end for t in np.linspace(.08, 1, 12)]
            pos, last = end, c2
    paths.append(pts)
    k = 60
    out = np.zeros((24*k, 24*k), bool)
    for path in paths:
        im = Image.new("1", (24*k, 24*k))
        ImageDraw.Draw(im).polygon([(x*k, y*k) for x, y in path], fill=1)
        out ^= np.asarray(im)
    im = Image.fromarray((out*255).astype("u1")).resize((12*k, 12*k), Image.Resampling.LANCZOS)
    return im.crop(im.getbbox())


def dials(style, size=(640, 360)):
    """Instrument panel face. style: brass, steel or glass."""
    W, H = size
    k = 2
    base = {"brass": "#2b2d30", "steel": "#33363b", "glass": "#3a3d42"}[style]
    im = Image.new("RGB", (W*k, H*k), base)
    d = ImageDraw.Draw(im)
    trim = {"brass": "#c79a3e", "steel": "#70757c", "glass": "#5b6067"}[style]

    def dial(x, y, r, hand=40, horizon=False):
        x, y, r = x*k, y*k, r*k
        d.ellipse([x-r*1.16, y-r*1.16, x+r*1.16, y+r*1.16], fill=trim)
        d.ellipse([x-r, y-r, x+r, y+r], fill="#0c0d0f")
        if horizon:
            d.chord([x-r*.86, y-r*.86, x+r*.86, y+r*.86], 172, 352, fill="#59b7e8")
            d.chord([x-r*.86, y-r*.86, x+r*.86, y+r*.86], 352, 532, fill="#a8672f")
            d.line([x-r*.45, y, x+r*.45, y], fill="#fff4cf", width=3*k)
            return
        for a in np.arange(12)*np.pi/6:
            c, s = np.cos(a), np.sin(a)
            d.line([x+c*r*.72, y+s*r*.72, x+c*r*.9, y+s*r*.9], fill="#e8e4d2", width=2*k)
        a = np.radians(hand)
        d.line([x, y, x+np.cos(a)*r*.7, y+np.sin(a)*r*.7], fill="#ffb648", width=3*k)

    def screen(x0, y0, x1, y1):
        d.rounded_rectangle([x0*k-8, y0*k-8, x1*k+8, y1*k+8], 10*k, fill="#17191c")
        d.rounded_rectangle([x0*k, y0*k, x1*k, y1*k], 6*k, fill="#0a3b1c")
        g = "#57ff7d"
        cx, cy, r = (x0+x1)*k/2, (y0+y1)*k/2, min(x1-x0, y1-y0)*k*.36
        d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=g, width=2*k)
        d.ellipse([cx-r*.5, cy-r*.5, cx+r*.5, cy+r*.5], outline=g, width=k)
        d.line([cx-r*1.2, cy, cx+r*1.2, cy], fill=g, width=k)
        d.line([cx, cy-r*1.2, cx, cy+r*1.2], fill=g, width=k)
    if style == "glass":
        screen(215, 60, 425, 235)
        screen(60, 110, 190, 230)
        screen(450, 80, 590, 215)
        for x in range(70, 600, 48):
            d.rounded_rectangle([x*k, 268*k, (x+30)*k, 288*k], 4*k, fill="#79e08d" if x % 3 else "#c93434")
    else:
        for x, y, r, h in [(110, 110, 44, 30), (225, 88, 48, 200), (430, 88, 48, 120), (545, 110, 42, 260),
                           (145, 235, 48, 310), (270, 230, 46, 80), (395, 230, 46, 170), (515, 235, 40, 20)]:
            dial(x, y, r, h)
        dial(327, 105, 42, horizon=True)
        for x, c in [(60, "#c9372c"), (600, "#e09a2d"), (60, "#e09a2d")]:
            d.ellipse([(x-9)*k, 300*k, (x+9)*k, 318*k], fill=c)
    return im.resize(size, Image.Resampling.LANCZOS)
