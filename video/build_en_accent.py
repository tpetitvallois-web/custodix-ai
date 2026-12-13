# Démo anglaise pour le deck Sopra (décembre 2026) : une prise (en1, cap-en.mjs) sur le site en ligne, puis la carte de fin.
# Les zooms et légendes sont donnés en temps de la prise (src) et convertis en temps de montage.
import sys
from montage import Clip, Scene, Still, render
TAKE = sys.argv[2] if len(sys.argv) > 2 else 'en3'
E = Clip(TAKE)
# Les temps de la table, écrits pour la prise en1, sont recalés par interpolation entre les repères des deux prises ;
# chaque segment garde sa durée de montage (la vitesse s'adapte).
P1 = [0, 4.5, 10.6, 12.3, 22.6, 25.2, 28.9, 34.3, 35.5, 37.6, 41.9, 44.0, 50.6, 53.6]
_K = ['home', 'type', 'send', 'chat', 'answer', 'text', 'quote', 'more', 'fiche', 'training', 'see', 'hl', 'back', 'end']
P2 = [E.marks[k] for k in _K]
def m(t):
    for i in range(1, len(P1)):
        if t <= P1[i]:
            return P2[i-1] + (t - P1[i-1]) * (P2[i] - P2[i-1]) / (P1[i] - P1[i-1])
    return P2[-1] + t - P1[-1]
SEGS1 = [(0.3, 4.5, 1.3), (4.5, 10.8, 1.5), (10.8, 22.4, 4.5), (22.4, 25.2, 1), (25.2, 34.3, 1.25),
        (34.3, 37.8, 1.6), (37.8, 41.9, 1.3), (41.9, 48.8, 1)]
SEGS = [(m(a), m(b), v * (m(b) - m(a)) / (b - a)) for a, b, v in SEGS1]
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
A = Scene(E, segs=SEGS, zooms=[(out(m(t)), s, x, y) for t, s, x, y in Z], caps=[(out(m(a)), out(m(b)), 'p_' + n) for a, b, n in CAPS])
B = Scene(E, segs=[(m(50.7), m(53.6), 1)], zooms=[(0, 1.5, 960, 600)], caps=[(0.2, 2.8, 'p_en_back')])
D = Still('p_en_end', 3.8)
render([A, B, D], sys.argv[1] if len(sys.argv) > 1 else 'out/master-en-accent.mp4', xf=.5)
