# Table de montage de la vidéo Aucteva. Les temps « src » sont en secondes depuis le début de chaque captation.
import sys
from montage import Clip, Scene, Still, render
C = 960, 540
H1, H2 = Clip('home1'), Clip('home2')  # accueil refilmé avec le front local (aucune question envoyée)
# chat1b et chat2b : les vraies conversations CV-2026-0024 et CV-2026-0025 rejouées dans le front local (capreplay.mjs)
A = Scene(Clip('chat1b'),
    segs=[(H1, 0, 1.5, 1), (H1, 1.5, H1.marks['send'] + 0.05, 1.4), (0.0, 27.8, 7), (27.8, 37.2, 1)],
    zooms=[(0, 1, *C), (14.9, 1, *C), (16.4, 1.35, 960, 590)],
    caps=[(0.3, 7.6, 'cap_home'), (7.8, 11.6, 'badge'), (7.9, 11.6, 'cap_lit'), (12.0, 15.7, 'cap_reponse'), (16.0, 22, 'cap_citation')])
B = Scene(Clip('fiche'),
    segs=[(0.3, 7.5, 1.6), (7.5, 15.5, 1)],
    zooms=[(0, 1, *C), (9.3, 1, *C), (10.8, 1.4, 1590, 330)],
    caps=[(0.2, 5.0, 'cap_fiche'), (5.2, 13, 'cap_clic')])
Cc = Scene(Clip('chat2b'),
    segs=[(H2, 4.2, H2.marks['send'] + 0.05, 1.5), (0.0, 17.75, 5), (17.75, 25.25, 1)],
    zooms=[(0, 1, *C), (9.0, 1, *C), (10.2, 1.45, 1010, 330), (12.6, 1.45, 1010, 330), (13.9, 1.35, 960, 610)],
    caps=[(0.3, 8.7, 'cap_cherche'), (5.2, 8.75, 'badge'), (9.0, 12.6, 'cap_trouve'), (12.8, 17, 'cap_verifie')])
D = Still('end', 4.8)
render([A, B, Cc, D], sys.argv[1] if len(sys.argv) > 1 else 'out/master.mp4', xf=.5)
