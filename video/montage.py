# Montage : choisit les images captées selon leur horodatage (accélérations), applique zooms et calques, envoie à ffmpeg.
import json, bisect, subprocess, sys, math
from PIL import Image
W, H, FPS = 1920, 1080, 30
OV = {}
def ov(name):
    if name not in OV: OV[name] = Image.open(f'ov/{name}.png').convert('RGBA')
    return OV[name]
def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)

class Clip:
    def __init__(self, name):
        d = json.load(open(f'raw/{name}/frames.json'))
        self.files = [f for f, _ in d['frames']]; self.ts = [t for _, t in d['frames']]
        self.t0 = self.ts[0]; self.marks = {k: v - self.t0 for k, v in d['marks']}
        self.cache = (None, None)
    def at(self, s):  # image à l'instant s (secondes depuis la première image)
        i = max(0, bisect.bisect_right(self.ts, self.t0 + s) - 1)
        if self.cache[0] != i: self.cache = (i, Image.open(self.files[i]).convert('RGB'))
        return self.cache[1]
    @property
    def dur(self): return self.ts[-1] - self.t0

class Scene:
    # segs : [(src_debut, src_fin, vitesse)] ; zooms : [(t, echelle, cx, cy)] ; caps : [(t0, t1, calque)]
    # un segment peut nommer sa propre prise : (prise, debut, fin, vitesse)
    def __init__(self, clip, segs, zooms=(), caps=()):
        self.segs = [s if len(s) == 4 else (clip, *s) for s in segs]
        self.zooms, self.caps = list(zooms), list(caps)
        self.dur = sum((b - a) / v for _, a, b, v in self.segs)
    def src(self, t):
        for c, a, b, v in self.segs:
            d = (b - a) / v
            if t < d: return c, a + t * v
            t -= d
        c, a, b, v = self.segs[-1]; return c, b
    def zoom(self, t):
        z = self.zooms
        if not z: return 1, W / 2, H / 2
        if t <= z[0][0]: return z[0][1:]
        for (t0, s0, x0, y0), (t1, s1, x1, y1) in zip(z, z[1:]):
            if t <= t1:
                e = ease((t - t0) / (t1 - t0)); return s0 + (s1 - s0) * e, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e
        return z[-1][1:]
    def frame(self, t):
        c, s = self.src(t)
        im = c.at(s)
        sc, cx, cy = self.zoom(t)
        if sc > 1.001:
            w, h = W / sc, H / sc
            x = min(max(cx - w / 2, 0), W - w); y = min(max(cy - h / 2, 0), H - h)
            im = im.resize((W, H), Image.BICUBIC, box=(x, y, x + w, y + h))
        im = im.convert('RGBA')
        for t0, t1, name in self.caps:
            a = min(ease((t - t0) / .3), ease((t1 - t) / .3))
            if a > 0: im = alpha_over(im, ov(name), a)
        return im.convert('RGB')

class Still:
    def __init__(self, name, dur, fade_in=.6): self.img, self.dur, self.fi = ov(name).convert('RGB'), dur, fade_in
    def frame(self, t): return self.img

def alpha_over(base, layer, a):
    if a < 1:
        r, g, b, al = layer.split(); al = al.point(lambda v: int(v * a)); layer = Image.merge('RGBA', (r, g, b, al))
    return Image.alpha_composite(base, layer)

def render(seq, out, xf=.4):
    # seq : liste de scènes ; fondu enchaîné de xf secondes entre deux scènes
    starts, t = [], 0
    for i, s in enumerate(seq): starts.append(t); t += s.dur - (xf if i < len(seq) - 1 else 0)
    total = t; n = int(total * FPS)
    print(f'{total:.1f} s, {n} images', file=sys.stderr)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for k in range(n):
        T = k / FPS
        act = [(i, T - starts[i]) for i, s in enumerate(seq) if starts[i] <= T < starts[i] + s.dur]
        i, lt = act[-1]; im = seq[i].frame(lt)
        if len(act) > 1:
            j, pt = act[0]; a = ease(lt / xf); im = Image.blend(seq[j].frame(pt), im, a)
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait()
