"""Deck Sopra « mélange » : le plan, les visuels et les chiffres du deck de l'équipe, habillés avec la charte de la
version de mardi (titres violets du gabarit, Tahoma, cartes gris clair, encadrés rosés).

Usage : python mix_charte.py "<deck de l'équipe, version EN>.pptx" sortie.pptx [Template_2026_Final.pptx]
Avec le gabarit en 3e argument (version finale) : couverture du gabarit à l'identique, et les compléments que ses
consignes demandent (sous-thème nommé, stratégie de promotion, ce qu'est Aucteva, ouverture du code et des données).
Le gabarit officiel n'est pas touché : seules les formes posées dans la zone de contenu changent de couleur.
"""
import sys
from pptx import Presentation
from pptx.util import Emu, Inches, Pt
from pptx.oxml.ns import qn

PURPLE, PINK_BG, CARD, LINE = "9E2F7E", "F6EEF4", "F3F3F4", "D9D9D9"
DARK = {"00425C"}
TEXT = {"00425C": PURPLE, "1F2A30": "1A1A1A", "4A5960": "5F5F5F", "3A4A52": "2B2B2B", "56656D": "5F5F5F",
        "7F9DAA": "8C8C8C", "137A98": PURPLE, "F5B800": PURPLE, "A3BAC4": "8C8C8C", "33687D": "5F5F5F",
        "668E9D": "8C8C8C"}
FILL = {"DDE7EB": CARD, "EEF3F5": CARD, "F1F5F7": CARD, "F4F6F7": CARD, "C9D8DE": LINE, "33687D": "E3C6DA",
        "7F9DAA": "BFBFBF", "137A98": "B65C99", "668E9D": "CC8AB7", "A3BAC4": "E0B9D4", "DCE6EA": "F0DDEA"}
LN = {"C9D8DE": LINE, "00425C": PURPLE, "33687D": "E3C6DA", "A3BAC4": "BFBFBF", "137A98": PURPLE, "7F9DAA": "BFBFBF"}
LIGHT_ON_DARK = {"FFFFFF", "F5B800", "DDE7EB", "C9D8DE", "A3BAC4", "DCE6EA", "EEF3F5"}
LIGHT_SCHEME = {"bg1", "lt1"}
SMALL = Inches(0.8)


def clr(el):
    return el.find(qn("a:srgbClr")) if el is not None else None


def recolor_runs(sp, flip):
    for tag in ("a:rPr", "a:defRPr", "a:endParaRPr"):
        for rpr in sp.iter(qn(tag)):
            sf = rpr.find(qn("a:solidFill"))
            sc = sf.find(qn("a:schemeClr")) if sf is not None else None
            if flip and sc is not None and sc.get("val") in LIGHT_SCHEME:
                big = int(rpr.get("sz", "0")) >= 2000 or rpr.get("b") == "1"
                sf.remove(sc)
                sf.append(sf.makeelement(qn("a:srgbClr"), {"val": PURPLE if big else "2B2B2B"}))
            c = clr(sf)
            if c is not None:
                v = c.get("val").upper()
                if flip and v in LIGHT_ON_DARK:
                    big = int(rpr.get("sz", "0")) >= 2000 or rpr.get("b") == "1"
                    c.set("val", PURPLE if big else "2B2B2B")
                elif v in TEXT:
                    c.set("val", TEXT[v])
            for f in ("a:latin", "a:ea", "a:cs"):
                e = rpr.find(qn(f))
                if e is not None and e.get("typeface") == "Montserrat":
                    e.set("typeface", "Tahoma")


def recolor_bullets(sp, flip):
    for bu in sp.iter(qn("a:buClr")):
        c = clr(bu)
        if c is None:
            continue
        v = c.get("val").upper()
        c.set("val", PURPLE if (flip and v in LIGHT_ON_DARK) or v in DARK or v == "137A98" else TEXT.get(v, v))


def box(sh):
    return (sh.left or 0, sh.top or 0, (sh.left or 0) + (sh.width or 0), (sh.top or 0) + (sh.height or 0))


def inside(sh, b):
    x0, y0, x1, y1 = box(sh)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return b[0] <= cx <= b[2] and b[1] <= cy <= b[3]


def restyle(slide):
    flipped = []
    for sh in slide.shapes:
        spPr = sh._element.find(qn("p:spPr"))
        if spPr is None:
            continue
        c = clr(spPr.find(qn("a:solidFill")))
        flip = False
        if c is not None:
            v = c.get("val").upper()
            if v in DARK:
                if min(sh.width or 0, sh.height or 0) < SMALL:
                    c.set("val", PURPLE)  # pastilles, barres, flèches : violet plein
                else:
                    c.set("val", PINK_BG)  # grands aplats foncés : encadré rosé de la charte
                    flip = True
                    flipped.append(box(sh))
            elif v in FILL:
                c.set("val", FILL[v])
        ln = spPr.find(qn("a:ln"))
        lc = clr(ln.find(qn("a:solidFill"))) if ln is not None else None
        if lc is not None and lc.get("val").upper() in LN:
            lc.set("val", LN[lc.get("val").upper()])
        # Le texte posé sur un aplat devenu clair passe en foncé, même s'il est dans sa propre zone de texte.
        on_light = flip or any(inside(sh, b) for b in flipped)
        recolor_runs(sh._element, on_light)
        recolor_bullets(sh._element, on_light)


def find(slide, text):
    for sh in slide.shapes:
        if sh.has_text_frame and text in sh.text_frame.text:
            return sh
    raise SystemExit(f"introuvable : {text!r}")


def set_run(slide, old, new):
    for sh in slide.shapes:
        if not sh.has_text_frame:
            continue
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                if old in r.text:
                    r.text = r.text.replace(old, new)
                    return
    raise SystemExit(f"introuvable : {old!r}")


def fixes(prs):
    s = prs.slides
    # Slide 2 : 45 s, c'est la lecture du contrat entier (comme sur la slide 8), pas une réponse.
    set_run(s[1], "Per answer, vs 27 min reading", "Full read, vs 27 min by hand")
    # Slide 3 : une vraie phrase du contrat, mot pour mot, au lieu d'une reformulation entre guillemets.
    set_run(s[2], "Found in Character.AI's terms of service.",
            "Character.AI takes a perpetual, irrevocable licence on your content. Its terms add:")
    set_run(s[2], "“A perpetual, irrevocable licence on users’ content, which survives the closing of the account.”",
            "“Termination of your account […] will not terminate Character.AI's rights to your Content.”")
    # Slide 4 : coquille.
    set_run(s[3], "contracts,.", "contracts.")
    # Slide 5 : le titre de la bande « code » était barré par la flèche INGEST → EXTRACT ; il passe à droite des flèches.
    lab = find(s[4], "DETERMINISTIC CODE")
    lab.left, lab.width = Inches(10.36), Inches(3.9)
    for band in (lab, find(s[4], "GENERATIVE AI")):  # 12 pt pour tenir sur une ligne, les deux bandes à l'identique
        for r in band.text_frame.paragraphs[0].runs:
            r.font.size = Pt(12)
    # Slide 6 : le prix de Plus n'est pas sur le site, c'est une hypothèse à tester (comme le disait la version de mardi).
    set_run(s[5], "€9/month", "€9/month, to test")
    # Slide 8 : logo Sopra Steria remis à la même place que sur les autres slides.
    ref = next(sh for sh in s[1].shapes if sh.name == "Picture 25")
    logo = next(sh for sh in s[7].shapes if sh.name == "Picture 25")
    logo.left, logo.top = ref.left, ref.top


def text(slide, x, y, w, h, runs, name):
    """Zone de texte Tahoma sans marge ; runs = [(texte, pt, gras, couleur, nouveau_paragraphe)]."""
    from pptx.dml.color import RGBColor
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    para = tf.paragraphs[0]
    for i, (t, pt, bold, color, newp) in enumerate(runs):
        if newp and i:
            para = tf.add_paragraph()
        r = para.add_run()
        r.text = t
        r.font.size, r.font.bold, r.font.name = Pt(pt), bold, "Tahoma"
        r.font.color.rgb = RGBColor.from_string(color)
    return tb


def rule(slide, x, y, w, name):
    from pptx.enum.shapes import MSO_SHAPE
    from pptx.dml.color import RGBColor
    r = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Pt(1))
    r.name = name
    r.fill.solid(); r.fill.fore_color.rgb = RGBColor.from_string(LINE)
    r.line.fill.background(); r.shadow.inherit = False
    st = r._element.find(qn("p:style"))
    if st is not None:
        r._element.remove(st)


def template_rules(prs, template):
    """Les filets qui séparent les rubriques de la colonne de gauche manquaient sur la slide 5 du deck de l'équipe
    (Tom, 2026-12-13). On recopie ceux de la slide précédente, puis on déplace le violet : dans le template, les deux
    filets qui encadrent la rubrique active sont violets et les autres restent gris."""
    import copy
    slides = list(prs.slides)
    rules = lambda sl: sorted((sh for sh in sl.shapes if "Straight Connector" in sh.name and sh.left < Inches(5.5)),
                              key=lambda sh: sh.top)
    for k, sl in enumerate(slides[1:], 1):
        # La slide Appendix (la dernière) n'a pas de filets dans le template.
        if rules(sl) or not rules(slides[k - 1]) or k < 2 or k == len(slides) - 1:
            continue
        prev = rules(slides[k - 1])
        lns = [copy.deepcopy(sh._element.find(".//" + qn("p:spPr")).find(qn("a:ln"))) for sh in prev]
        purple = [i for i, ln in enumerate(lns) if ln is not None and any(c.get("val") == PURPLE for c in ln.iter(qn("a:srgbClr")))]
        grey = next(i for i in range(len(lns)) if i not in purple)
        for i, sh in enumerate(prev):
            el = copy.deepcopy(sh._element)
            sp = el.find(".//" + qn("p:spPr"))
            sp.remove(sp.find(qn("a:ln")))
            # La rubrique active descend d'un cran : ses filets aussi.
            src = purple[0] if i in [j + 1 for j in purple] else grey
            sp.append(copy.deepcopy(lns[src]))
            sl.shapes._spTree.append(el)


def appendix_cleanup(prs):
    """La slide Appendix du template garde, cachés, les numéros et les titres des six rubriques. LibreOffice ne les
    montre pas, mais PowerPoint et Keynote affichent le titre « 01 » et le pied « 06 Societal Impact » (Tom,
    2026-12-13) : on retire ces restes de la slide 8."""
    s = prs.slides[7]
    names = {f"object {n}" for n in list(range(6, 16)) + [29, 30]}
    for sh in list(s.shapes):
        if sh.name in names and sh.has_text_frame and sh.text_frame.text.strip() and sh.text_frame.text.strip() != "Appendix":
            sh._element.getparent().remove(sh._element)


RADIUS = Inches(0.13)


def same_radius(prs):
    """Un rectangle arrondi exprime son arrondi en part de son petit côté : deux bandeaux de hauteurs différentes
    n'avaient donc pas le même rayon (Tom, 2026-12-13). Tous les cadres prennent le même rayon absolu ; seule la
    pastille du bouton de démo reste en demi-cercle."""
    for slide in list(prs.slides)[1:]:
        for sh in slide.shapes:
            g = sh._element.find(".//" + qn("a:prstGeom"))
            if g is None or g.get("prst") != "roundRect" or sh.name == "Demo badge":
                continue
            adj = min(50000, round(RADIUS / min(sh.width, sh.height) * 100000))
            av = g.find(qn("a:avLst"))
            if av is None:
                av = g.makeelement(qn("a:avLst"), {}); g.append(av)
            for gd in list(av):
                av.remove(gd)
            av.append(av.makeelement(qn("a:gd"), {"name": "adj", "fmla": f"val {adj}"}))


def template_needs(prs):
    """Ce que les consignes du gabarit demandent et que le deck de l'équipe ne disait pas."""
    s = prs.slides
    # Slide 2 (« what it is, how it works, the value ») : le sous-titre dit maintenant ce qu'est Aucteva.
    # Titre en question (demande de Tom du 2026-12-13), et sous-titre qui pose l'enjeu avant de présenter le produit.
    find(s[1], "Every AI tool. What you really accept.").text_frame.paragraphs[0].runs[0].text = \
        "What do your AI tools take from you?"
    sub = find(s[1], "Understand AI terms in plain language")
    sub.height = Inches(0.62)
    import copy
    from pptx.dml.color import RGBColor
    para = sub.text_frame.paragraphs[0]
    stake = para.runs[0]
    stake.text = "We hand AI tools our conversations, files and photos without knowing what they keep."
    stake.font.bold = True
    stake.font.color.rgb = RGBColor.from_string("2B2B2B")
    product = copy.deepcopy(stake._r)
    para.add_line_break()
    para._p.append(product)
    para.runs[1].text = ("Aucteva is a free website that reads their terms of use, answers in plain language "
                         "and shows the exact clause.")
    para.runs[1].font.bold = False
    para.runs[1].font.color.rgb = RGBColor.from_string("5F5F5F")
    # Slide 3 : la consigne demande de nommer le sous-thème (cognitive ou human).
    p = find(s[2], "Sub-theme 1").text_frame.paragraphs[0]
    r0 = p.runs[0]
    r0.text = "Cognitive sub stream: "
    r0.font.bold = True
    r0.font.color.rgb = __import__("pptx.dml.color", fromlist=["RGBColor"]).RGBColor.from_string(PURPLE)
    import copy
    r1 = copy.deepcopy(r0._r)
    r0._r.addnext(r1)
    p.runs[1].text = "understanding and detecting digital risks. From passive acceptance to critical thinking."
    p.runs[1].font.bold = False
    p.runs[1].font.color.rgb = __import__("pptx.dml.color", fromlist=["RGBColor"]).RGBColor.from_string("5F5F5F")
    # Slide 4 : l'ouverture (code MIT, données sur Hugging Face) est un vrai point d'innovation de la version de mardi.
    find(s[3], "Proof, not promises").width = Inches(8.7)
    rule_v = s[3].shapes.add_shape(1, Inches(15.3), Inches(9.95), Pt(1), Inches(1.1))
    rule_v.name = "Open divider"
    rule_v.fill.solid(); rule_v.fill.fore_color.rgb = __import__("pptx.dml.color", fromlist=["RGBColor"]).RGBColor.from_string("E3C6DA")
    rule_v.line.fill.background()
    if rule_v._element.find(qn("p:style")) is not None:
        rule_v._element.remove(rule_v._element.find(qn("p:style")))
    text(s[3], 15.65, 9.99, 5.3, 1.1, [("Open by design", 14, True, PURPLE, True),
                                       ("Open-source code (MIT) and an open dataset of our readings on Hugging Face.",
                                        16, False, "2B2B2B", True)], "Open by design")
    # Slide 6 : la consigne demande une stratégie de promotion ; on reprend celle de mardi, en une ligne.
    for name in ("TextBox 426", "TextBox 429", "TextBox 432"):
        next(sh for sh in s[5].shapes if sh.name == name).height = Inches(0.9)
    rule(s[5], 6.4, 10.12, 8.4, "Promotion divider")
    text(s[5], 6.4, 10.25, 8.4, 0.7, [("PROMOTION   ", 13, True, PURPLE, True),
                                      ("Campus partnerships, one search page per AI tool, short videos on the clause "
                                       "of the week, and DPOs reached through the EU AI Act (Article 4).",
                                       13, False, "2B2B2B", False)], "Promotion")


# Visuels refaits avec la nouvelle palette du site (captures en mode localFront, Tom, 2026-12-13) : ils remplacent ceux
# du deck de l'équipe s'ils existent. Slide 2 : la maquette de l'accueil ; slide 8 : la démo et son affiche.
HERE = __import__("os").path.dirname(__import__("os").path.abspath(__file__))
MEDIA = {
    "ppt/media/image5.png": f"{HERE}/../../deck/shots/r-mock-en-nofr-palette.png",
    "ppt/media/media1.mp4": f"{HERE}/media/aucteva-demo-en-palette.mp4",
    "ppt/media/image6.png": f"{HERE}/media/aucteva-demo-en-palette.png",
}


def replace_media(out):
    import zipfile, os, shutil
    todo = {k: v for k, v in MEDIA.items() if os.path.exists(v)}
    tmp = out + ".tmp"
    with zipfile.ZipFile(out) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = open(todo[item.filename], "rb").read() if item.filename in todo else zin.read(item.filename)
            zout.writestr(item, data)
    shutil.move(tmp, out)
    print("médias remplacés :", ", ".join(sorted(todo)) or "aucun")


def restore_cover(out, template):
    """Couverture = celle du gabarit, à l'octet près (l'équipe avait recoloré ses filets et ajouté une ligne)."""
    import zipfile, shutil, os
    tmp = out + ".tmp"
    with zipfile.ZipFile(template) as t:
        cover = t.read("ppt/slides/slide1.xml")
    with zipfile.ZipFile(out) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = cover if item.filename == "ppt/slides/slide1.xml" else zin.read(item.filename)
            zout.writestr(item, data)
    shutil.move(tmp, out)


NAVY, YELLOW, NAVY_LINE, NAVY_RULE = "00425C", "F5B800", "C9D8DE", "33687D"


def blue_palette(prs):
    """Choix de Tom du 2026-12-13 : le contenu garde le bleu du deck de l'équipe ; le gabarit (colonne de gauche,
    « Appendix ») et les titres restent violets ; la phrase sous chaque titre passe en noir. Tahoma partout."""
    from pptx.dml.color import RGBColor

    def rgb(r):
        try:
            return str(r.font.color.rgb)
        except AttributeError:
            return None

    def paint(sh, color):
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                r.font.color.rgb = RGBColor.from_string(color)

    # Colonne de gauche du gabarit (numéros, intitulés, filets de séparation) : tout ce qui était violet dans le
    # gabarit le redevient, y compris les filets que le deck de l'équipe avait passés en bleu (Tom, 2026-12-13).
    for slide in list(prs.slides)[1:]:
        for sh in slide.shapes:
            if Emu(sh.left or 0).inches >= 5.5:
                continue
            if sh.has_text_frame and "Less than a minute" in sh.text_frame.text:
                continue
            for c in sh._element.iter(qn("a:srgbClr")):
                if c.get("val") in ("00425C", "137A98"):
                    c.set("val", PURPLE)
    for slide in list(prs.slides)[1:]:
        for sh in slide.shapes:
            if not sh.has_text_frame:
                continue
            for rpr in sh._element.iter(qn("a:rPr")):
                for f in ("a:latin", "a:ea", "a:cs"):
                    e = rpr.find(qn(f))
                    if e is not None and e.get("typeface") == "Montserrat":
                        e.set("typeface", "Tahoma")
            if Emu(sh.left or 0).inches < 5.5:  # colonne de gauche du gabarit : l'item actif reste violet
                if "Less than a minute" in sh.text_frame.text:  # légende de la mascotte : contenu, donc bleu
                    continue
                for p in sh.text_frame.paragraphs:
                    for r in p.runs:
                        if rgb(r) in ("00425C", "137A98"):
                            r.font.color.rgb = RGBColor.from_string(PURPLE)
    for slide in list(prs.slides)[1:]:  # Montserrat restant hors des runs (groupes, fins de paragraphe)
        for e in slide._element.iter():
            if e.get("typeface") == "Montserrat":
                e.set("typeface", "Tahoma")
    s = prs.slides
    for i, t in enumerate(TITLES, 1):
        paint(find(s[i], t), PURPLE)
    for i, t in enumerate(SUBTITLES, 1):
        paint(find(s[i], t), "000000")
    # Le mot-clé « cognitive sub stream » reste en gras, en bleu.
    for r in find(s[2], "Aucteva belongs to the").text_frame.paragraphs[0].runs:
        if r.text == "cognitive sub stream":
            r.font.color.rgb = RGBColor.from_string(NAVY)
    # Les éléments ajoutés pour suivre les consignes du gabarit prennent le bleu de l'équipe.
    for sh in s[5].shapes:
        if sh.name == "Promotion":
            sh.text_frame.paragraphs[0].runs[0].font.color.rgb = RGBColor.from_string(NAVY)
    for sh in s[3].shapes:
        if sh.name == "Open by design":  # posé sur le bandeau bleu foncé : texte clair comme son voisin
            ps = sh.text_frame.paragraphs
            ps[0].runs[0].font.color.rgb = RGBColor.from_string(YELLOW)
            ps[1].runs[0].font.color.rgb = RGBColor.from_string("FFFFFF")
        if sh.name == "Open divider":
            sh.fill.fore_color.rgb = RGBColor.from_string(NAVY_RULE)


def drop_band_labels(prs):
    """Slide 4 : Tom retire les petits intitulés « Test results » et « Open by design » du bandeau (2026-12-13)."""
    for label in ("Test results", "Open by design"):
        sh = next(x for x in prs.slides[3].shapes if x.has_text_frame and x.text_frame.paragraphs[0].text == label)
        p0 = sh.text_frame.paragraphs[0]._p
        p0.getparent().remove(p0)
        sh.top = sh.top + Inches(0.12 if label == "Test results" else 0.3)


def deslop(prs):
    """« Enlève tous les IA slop » (Tom, 2026-12-13) : plus de numérotation 01 / 02 / 03 devant les intitulés,
    plus de surtitres au-dessus d'un titre qui dit déjà la même chose, plus de slogan en « X, not Y »."""
    import re

    def walk(shapes):
        for sh in shapes:
            if sh.shape_type == 6:
                yield from walk(sh.shapes)
            else:
                yield sh

    s = prs.slides
    for i in (5, 6):
        for sh in walk(s[i].shapes):
            if sh.has_text_frame:
                for r in sh.text_frame.paragraphs[0].runs:
                    r.text = re.sub(r"^0\d\s+/\s+", "", r.text)
    # Surtitres dans leur propre zone de texte : la zone disparaît et le titre remonte à sa place.
    for i, kicker, title in ((5, "FREE ACCESS", "Aucteva for everyone"), (5, "REVENUE STREAMS", "Aucteva for organisations")):
        k = next(x for x in walk(s[i].shapes) if x.has_text_frame and x.text_frame.text.strip() == kicker)
        t = next(x for x in walk(s[i].shapes) if x.has_text_frame and x.text_frame.text.strip() == title)
        t.top = k.top
        k._element.getparent().remove(k._element)
    k = next(x for x in walk(s[5].shapes) if x.has_text_frame and x.text_frame.text.strip() == "Paid services")
    k._element.getparent().remove(k._element)
    # Surtitres en premier paragraphe d'une zone : on retire ce paragraphe.
    for i, kicker in ((4, "SCALABILITY"), (4, "EFFICIENCY"), (4, "INTEROPERABILITY"), (4, "FINAL OUTPUT"), (6, "OUR VISION")):
        sh = next(x for x in walk(s[i].shapes) if x.has_text_frame and x.text_frame.paragraphs[0].text.strip() == kicker)
        p0 = sh.text_frame.paragraphs[0]._p
        p0.getparent().remove(p0)
    # Slide 7, avant / après : « Understand » seul ne disait pas quoi (Tom). Des phrases qui disent ce qui change.
    sh = put(s[6], "Passive acceptance", [["BEFORE"], ["–   Terms of use are long and full of legal jargon."],
                                          ["–   The risks stay hidden in the text."],
                                          ["–   Users accept the terms without reading them."]])
    for p in sh.text_frame.paragraphs[1:]:
        p.runs[0].font.size = Pt(15)
    sh = put(s[6], "Question & verify", [["AFTER"], ["✓   ", "Users understand what the terms allow."],
                                         ["✓   ", "They check each answer against its clause."],
                                         ["✓   ", "They change a setting or choose another tool."]])
    for p in sh.text_frame.paragraphs[1:]:
        for r in p.runs:
            r.font.size = Pt(15)
    put(s[6], "a right, not a privilege", [["Everyone should be able to understand the terms of the AI tools they use."],
                                          ["Making every click on “I accept” an informed choice, with a reading model "
                                           "hosted in Europe from 2027."]])


def demo_badge(prs):
    """Slide 2 : bouton bien visible qui renvoie à la vidéo de démo de l'annexe, demandé par Tom le 2026-12-13.
    Libellé « 30-sec » choisi par Tom (la vidéo dure 38 s)."""
    from pptx.dml.color import RGBColor
    from pptx.enum.text import MSO_ANCHOR
    s2 = prs.slides[1]
    line = next(sh for sh in s2.shapes if sh.name == "Line 412")
    line.height = Inches(2.9)  # le trait s'arrête au rond de l'étape 3

    def bare(sh, color):
        sh.fill.solid(); sh.fill.fore_color.rgb = RGBColor.from_string(color)
        sh.line.fill.background()
        st = sh._element.find(qn("p:style"))
        if st is not None:
            sh._element.remove(st)

    pill = s2.shapes.add_shape(5, Inches(15.82), Inches(8.82), Inches(5.42), Inches(0.56))
    pill.name = "Demo badge"
    pill.adjustments[0] = 0.5
    bare(pill, NAVY)
    tri = s2.shapes.add_shape(7, Inches(16.08), Inches(8.96), Inches(0.3), Inches(0.28))
    tri.name = "Demo play"
    tri.rotation = 90
    bare(tri, YELLOW)
    tf = pill.text_frame
    tf.margin_left, tf.margin_right, tf.margin_top, tf.margin_bottom = Inches(0.62), Inches(0.1), 0, 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.word_wrap = True
    p = tf.paragraphs[0]
    from pptx.enum.text import PP_ALIGN
    p.alignment = PP_ALIGN.LEFT
    for txt, bold in (("30-sec demo video: ", True), ("see Appendix", False)):
        r = p.add_run()
        r.text = txt
        r.font.size, r.font.bold, r.font.name = Pt(15), bold, "Tahoma"
        r.font.color.rgb = RGBColor.from_string("FFFFFF")


def three_stats(prs):
    """Slide 2 : Tom retire « 24 AI vendors tested » ; les 3 chiffres restants se répartissent sur le bandeau."""
    s2 = prs.slides[1]
    by = {sh.name: sh for sh in s2.shapes}
    for name in ("Proof 681", "Proof 682", "Divider 683"):
        by[name]._element.getparent().remove(by[name]._element)
    x0, col = 6.47, 4.79
    for k, (big, label) in enumerate((("Proof 675", "Proof 676"), ("Proof 678", "Proof 679"), ("Proof 684", "Proof 685"))):
        for name in (big, label):
            by[name].left, by[name].width = Inches(x0 + k * col), Inches(col - 0.4)
    for k, name in enumerate(("Divider 677", "Divider 680"), 1):
        by[name].left = Inches(x0 + k * col - 0.27)


def open_source(prs):
    """Slide 4 : tout le bandeau parle de l'open source (Tom, 2026-12-13) ; la phrase sur les 99.7 % reste sur les
    slides 2 et 5. Code sous licence MIT sur GitHub, jeu de données sous CC BY 4.0 sur Hugging Face (README du dépôt)."""
    from pptx.dml.color import RGBColor
    from pptx.enum.text import MSO_ANCHOR
    s4 = prs.slides[3]
    tests = next(x for x in s4.shapes if x.has_text_frame and "99.7% of quotes" in x.text_frame.text)
    for x in (tests, next(x for x in s4.shapes if x.name == "Open divider")):
        x._element.getparent().remove(x._element)
    band = max((x for x in s4.shapes if x.width > Inches(14) and x.top > Inches(9)), key=lambda x: x.width)
    sh = next(x for x in s4.shapes if x.name == "Open by design")
    # « OPEN SOURCE » en titre doré, puis l'explication juste dessous, sur toute la largeur du bandeau (Tom trouvait
    # bizarre la version en deux colonnes séparées par un filet).
    from pptx.enum.text import PP_ALIGN
    sh.left = tests.left
    sh.width = band.left + band.width - tests.left - Inches(0.4)
    sh.top, sh.height = band.top, band.height
    tf = sh.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.word_wrap = True
    t = tf.paragraphs[0]
    t.alignment = PP_ALIGN.LEFT
    r = t.runs[0]
    r.text = "OPEN SOURCE"
    r.font.size, r.font.bold = Pt(26), True
    r.font.color.rgb = RGBColor.from_string(YELLOW)
    for txt, size, bold, gap in (("Anyone can check how Aucteva works: the code is published on GitHub under the MIT licence, "
                                  "and our readings form an open dataset on Hugging Face under CC BY 4.0.", 16, False, 6),):
        para = tf.add_paragraph()
        para.alignment = PP_ALIGN.LEFT
        para.space_before = Pt(gap)
        rr = para.add_run()
        rr.text = txt
        rr.font.size, rr.font.bold, rr.font.name = Pt(size), bold, "Tahoma"
        rr.font.color.rgb = RGBColor.from_string("FFFFFF")


# Palette « ivoire, encre, sauge, or » de la nouvelle direction artistique d'Aucteva (Tom, 2026-12-13), appliquée au
# contenu des slides 2 à 8. Le violet du gabarit (9E2F7E), le blanc et le noir ne changent pas.
ACCENT = "DAF9FF"
INK_MAP = {
    "00425C": "172C3C", "1F2A30": "172C3C", "3A4A52": "172C3C",   # bleu encre : aplats, titres de cartes, textes forts
    "137A98": "78978A",                                           # vert sauge : accent
    "F5B800": "C49A59", "668E9D": "C49A59",                       # or mat : petites touches
    "4A5960": "65727B", "56656D": "65727B",                       # gris ardoise : textes secondaires
    "7F9DAA": "9AA2A8", "A3BAC4": "A9BDB4",                       # gris neutre, sauge clair
    "33687D": "3E5263",                                           # filet sur fond encre
    "EEF3F5": "F5F3ED", "F1F5F7": "F5F3ED", "F4F6F7": "F5F3ED",   # ivoire : fonds de cartes
    "DDE7EB": "ECE8DF", "DCE6EA": "E4DFD3", "C9D8DE": "D9D3C6",   # ivoire plus soutenu, filets
}


def ink_palette(prs):
    from pptx.dml.color import RGBColor
    for slide in list(prs.slides)[1:]:
        for e in slide._element.iter(qn("a:srgbClr")):
            v = e.get("val")
            if v in INK_MAP:
                e.set("val", INK_MAP[v])
    # L'accent or (C49A59) devient le bleu très clair DAF9FF dans toute la DA (choix de Tom, 2026-12-13).
    for slide in list(prs.slides)[1:]:
        for e in slide._element.iter(qn("a:srgbClr")):
            if e.get("val") == "C49A59":
                e.set("val", ACCENT)
    # Sur fond ivoire, le bleu très clair disparaît : la case « Workshops » du budget et sa pastille gardent la
    # couleur mais reçoivent un filet gris pour rester visibles (slide 6).
    from pptx.util import Pt as _Pt
    for sh in prs.slides[5].shapes:
        if sh.name in ("Shape 438", "Shape 447"):
            sh.line.color.rgb = RGBColor.from_string("9AA2A8")
            sh.line.width = _Pt(0.75)
    # Slide 3 : la phrase d'introduction de la citation Character.AI en bleu très clair (choix de Tom, 2026-12-13).
    for r in find(prs.slides[2], "takes a perpetual, irrevocable licence").text_frame.paragraphs[0].runs:
        r.font.color.rgb = RGBColor.from_string("DAF9FF")


TITLES = ["Do you know what your AI tools", "One click can commit", "Aucteva stands out", "The AI reads the terms, then",
          "Organisations pay, so", "Aucteva helps people decide", "You can try the Aucteva"]
SUBTITLES = ["People share conversations", "Aucteva belongs to the", "The map compares existing tools",
             "Deterministic code, not the AI", "Universities, followed by", "Our goal is that everyone",
             "Visitors can choose a tool"]


SIDEBAR = {"Idea/concept", "Link to theme", "Why innovative?", "Underlying technologies", "Underlying", "technologies",
           "Business plan", "Societal impact"}


def main(src, out, template=None, palette="blue"):
    prs = Presentation(src)
    fixes(prs)
    if palette == "violet":  # charte de la version de mardi, sur tout le contenu
        for slide in list(prs.slides)[1:]:
            restyle(slide)
    if template:
        template_needs(prs)
        template_rules(prs, template)
        appendix_cleanup(prs)
        same_radius(prs)
        rewrite(prs)
        if palette == "blue":
            blue_palette(prs)
        drop_band_labels(prs)
        deslop(prs)
        demo_badge(prs)
        three_stats(prs)
        open_source(prs)
        if palette == "blue":
            ink_palette(prs)
    else:
        # Sans gabarit : la ligne « TEAM » ajoutée par l'équipe sur la couverture prend la charte.
        recolor_runs(find(prs.slides[0], "TEAM")._element, False)
    prs.save(out)
    if template:
        restore_cover(out, template)
        if palette == "blue":
            replace_media(out)
    print("ok", out)



# ---------------------------------------------------------------------------------------------------------------
# Réécriture rédactionnelle (demandes de Tom du 2026-12-13) : les titres et la première phrase de chaque slide
# deviennent de vraies phrases, au lieu de slogans coupés ; idem pour les trois formules qu'il a citées
# (« A working prototype… », « Proof, not promises », « Analyse once… »). Le reste du texte ne change pas.
# Les points médians « · » disparaissent partout. Chiffres, résultats et engagements inchangés.

def put(slide, match, paras, size=None, x=None, y=None, w=None, h=None):
    """Remplace le texte d'une forme paragraphe par paragraphe, en gardant la mise en forme de chaque run."""
    sh = find(slide, match)
    tf = sh.text_frame
    ps = list(tf.paragraphs)
    for i, runs in enumerate(paras):
        rs = ps[i].runs
        for j, t in enumerate(runs):
            rs[j].text = t
            if size:
                rs[j].font.size = Pt(size)
        for r in rs[len(runs):]:
            ps[i]._p.remove(r._r)
    for p in ps[len(paras):]:
        p._p.getparent().remove(p._p)
    for attr, v in (("left", x), ("top", y), ("width", w), ("height", h)):
        if v is not None:
            setattr(sh, attr, Inches(v))
    return sh


def drop(slide, match):
    sh = find(slide, match)
    sh._element.getparent().remove(sh._element)


def no_middle_dots(prs):
    """« €1,500  ·  30% » devient « €1,500 (30%) » ; les noms de l'équipe sont reliés par des virgules."""
    import re
    for slide in prs.slides:
        for sh in slide.shapes:
            if not sh.has_text_frame:
                continue
            for p in sh.text_frame.paragraphs:
                for r in p.runs:
                    t = r.text
                    if "·" not in t:
                        continue
                    t = re.sub(r"(€[\d,]+)\s*·\s*(\d+%)", r"\1 (\2)", t)
                    t = t.replace("Céline Lin  ·  Enora Le Hello  ·  Tom Petit Vallois", "Céline Lin, Enora Le Hello and Tom Petit Vallois,")
                    t = re.sub(r"\s*·\s*", ", ", t)
                    r.text = t
    left = [sh.text_frame.text for sl in prs.slides for sh in sl.shapes if sh.has_text_frame and "·" in sh.text_frame.text]
    if left:
        raise SystemExit(f"points médians restants : {left}")


def rewrite(prs):
    import copy
    s = prs.slides

    # Slide 2
    put(s[1], "What do your AI tools take from you?", [["Do you know what your AI tools do with your data?"]])
    sub = find(s[1], "We hand AI tools").text_frame.paragraphs[0].runs
    sub[0].text = "People share conversations, files and photos with AI tools without knowing what the providers may do with them."
    sub[1].text = "As AI becomes part of everyday life, Aucteva gives everyone a way to understand what they agree to when they use an AI tool."
    put(s[1], "A working prototype. Real-world testing.",
        [["We have built a working prototype and tested it on the terms of use of real AI tools."]], w=14.3)

    # Slide 3
    put(s[2], "One click. Hidden consequences.", [["One click can commit users to terms they have never read."]])
    p = find(s[2], "Cognitive sub stream").text_frame.paragraphs[0]
    bold, grey = p.runs[0], p.runs[1]
    bold._r.addprevious(copy.deepcopy(grey._r))
    rs = p.runs
    rs[0].text = "Aucteva belongs to the "
    rs[1].text = "cognitive sub stream"
    rs[2].text = (": it helps users detect the digital risks hidden in AI terms of use and think critically "
                  "about what they accept.")
    find(s[2], "Aucteva belongs to the").height = Inches(0.62)

    # Slide 4
    put(s[3], "Our edge: evidence users can check.", [["Aucteva stands out by giving users evidence they can check."]])
    put(s[3], "Where existing tools sit on two axes",
        [["The map compares existing tools on two criteria: how specialised they are in AI, "
          "and whether users can inspect the evidence behind their answers."]], h=0.62)
    sh = put(s[3], "Proof, not promises", [["Test results"], ["In our tests on 37 real AI-tool contracts, 99.7% of quotes "
                                                                "were found word for word in the source."]])
    sh.text_frame.paragraphs[1].runs[0].font.size = Pt(20)

    # Slide 5
    put(s[4], "AI extracts. Code verifies. Evidence comes first.", [["The AI reads the terms, then our code verifies every quote."]])
    put(s[4], "The model reads the terms; the code discards",
        [["Deterministic code, not the AI, decides what reaches the user: any quote that cannot be found in the "
          "original text is discarded."]], h=0.6)

    # Slide 6
    put(s[5], "Free for everyone. Sustainable by design.", [["Organisations pay, so individuals can use Aucteva for free."]])
    put(s[5], "A free public service, funded by organisations",
        [["Universities, followed by associations and businesses, pay for training, licences and professional reviews."]],
        size=16)
    put(s[5], "Analyse once. Reuse at scale.", [["Each contract version is analysed once, and that reading then serves every user."]],
        size=15, h=0.6)
    drop(s[5], "One reading per contract version.")

    # Slide 7
    put(s[6], "From blind acceptance to informed decisions.", [["Aucteva helps people decide with full knowledge of the terms."]])
    put(s[6], "Everyone should know what they accept",
        [["Our goal is that everyone understands what they accept before they start using an AI tool."]])

    # Slide 8
    put(s[7], "Try Aucteva: the prototype is live.", [["You can try the Aucteva prototype online today."]])
    put(s[7], "Pick a tool in the library",
        [["Visitors can choose a tool from the library, ask a question in the chat or paste a link to any terms of use."]])

    no_middle_dots(prs)
    for r in find(s[7], "TEAM").text_frame.paragraphs[0].runs:
        r.text = r.text.replace("   Université", " Université")


if __name__ == "__main__":
    main(*sys.argv[1:5])
