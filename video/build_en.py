# Démo anglaise pour le deck Sopra (décembre 2026) : une prise (en1, cap-en.mjs) sur le site en ligne, puis la carte de fin.
# Les zooms et légendes sont donnés en temps de la prise (src) et convertis en temps de montage.
import sys
from montage import Clip, Scene, Still, render
E = Clip('en1')
SEGS = [(0.3, 4.5, 1.3), (4.5, 10.8, 1.5), (10.8, 22.4, 4.5), (22.4, 25.2, 1), (25.2, 34.3, 1.25),
        (34.3, 37.8, 1.6), (37.8, 41.9, 1.3), (41.9, 48.8, 1)]
def out(t):  # temps de la prise -> temps du montage
    o = 0
    for a, b, v in SEGS:
        if t <= b: return o + max(0, t - a) / v
        o += (b - a) / v
    return o
Z = [(0, 1, 960, 540), (5.0, 1, 960, 540), (6.0, 1.7, 807, 495), (10.6, 1.7, 807, 495), (11.6, 1, 960, 540),
     (22.4, 1, 960, 540), (23.6, 1.5, 960, 600), (28.9, 1.5, 960, 600), (29.9, 2.0, 960, 660), (33.0, 2.0, 960, 660),
     (34.0, 1, 960, 540), (38.6, 1, 960, 540), (39.6, 2.4, 960, 487), (42.4, 2.4, 960, 487), (43.6, 2.8, 1577, 193)]
CAPS = [(0.4, 4.4, 'en_home'), (5.0, 10.6, 'en_ask'), (11.5, 22.2, 'en_read'), (11.5, 22.2, 'en_badge'),
        (22.8, 28.6, 'en_answer'), (29.2, 33.6, 'en_quote'), (38.8, 43.3, 'en_see'), (43.8, 48.6, 'en_hl')]
A = Scene(E, segs=SEGS, zooms=[(out(t), s, x, y) for t, s, x, y in Z], caps=[(out(a), out(b), n) for a, b, n in CAPS])
B = Scene(E, segs=[(50.7, 53.6, 1)], zooms=[(0, 1.5, 960, 600)], caps=[(0.2, 2.8, 'en_back')])
D = Still('en_end', 3.8)
render([A, B, D], sys.argv[1] if len(sys.argv) > 1 else 'out/master-en.mp4', xf=.5)
