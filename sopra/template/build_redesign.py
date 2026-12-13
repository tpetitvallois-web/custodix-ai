#!/usr/bin/env python3
"""Refonte du deck Sopra Steria (décembre 2026) : contenu des slides 2 à 8 refait, gabarit officiel intact.

On repart du gabarit officiel Template_2026_Final.pptx sans toucher à son habillage (bandeau noir, logos, zone blanche,
sommaire latéral). Seule la consigne violette de chaque slide est remplacée par le titre, et le contenu est composé en
formes natives dans la zone blanche, donc modifiable dans PowerPoint. Les notes orateur gardent le détail retiré des slides.

Usage : <venv-pptx>/bin/python build_redesign.py
Sortie : Aucteva_Sopra_Redesign.pptx (à convertir en PDF avec soffice pour la relecture).
"""
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = Path(__file__).parent
SHOTS = HERE.parent.parent / "deck" / "shots"
CROPS = SHOTS / "redesign"
SRC, OUT = HERE / "Template_2026_Final.pptx", HERE / "Aucteva_Sopra_Redesign.pptx"

# Palette du gabarit officiel : zone de contenu blanche, violet 9E2F7E en accent, texte noir et gris.
CARD, LINE = "F3F3F4", "D9D9D9"
WHITE, TEXT, GREY, DIM = "1A1A1A", "2B2B2B", "5F5F5F", "8C8C8C"  # WHITE = texte fort (noir), nom gardé pour la lisibilité du code
PINK, PINK_DEEP, PINK_BG = "9E2F7E", "9E2F7E", "F6EEF4"
FONT = "Tahoma"

X0, X1 = 6.1, 21.3
W = X1 - X0
TEAM = "Céline Lin, Enora Le Hello and Tom Petit Vallois, Université Paris 1 Panthéon-Sorbonne"
GH = "github.com/tpetitvallois-web/custodix-ai"
HF = "huggingface.co/datasets/tom-petitv/aucteva-ai-terms-of-use"


def rgb(h):
    return RGBColor.from_string(h)


def plain(shape):
    """Retire le style de thème de la forme (ombre portée du gabarit) : couleurs et traits sont posés à la main."""
    st = shape._element.find(qn("p:style"))
    if st is not None:
        shape._element.remove(st)
    return shape


# ───────── Primitives

def tb(slide, x, y, w, h, paras, size=16, color=TEXT, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
       spacing=1.12, after=0, spc=None, name=None):
    """Zone de texte. paras : liste de paragraphes ; un paragraphe est une chaîne ou une liste de (texte, options)."""
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if name:
        box.name = name
    tf = box.text_frame
    tf.word_wrap = True
    tf.auto_size = None
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, para in enumerate(paras if isinstance(paras, list) else [paras]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(after)
        runs = para if isinstance(para, list) else [(para, {})]
        for text, o in runs:
            r = p.add_run()
            r.text = text
            f = r.font
            f.name = FONT
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.color.rgb = rgb(o.get("color", color))
            s = o.get("spc", spc)
            if s:
                r._r.get_or_add_rPr().set("spc", str(s))
    return box


def label(slide, x, y, w, text, color=PINK, size=12.5):
    """Petite étiquette en capitales espacées, au-dessus d'un bloc."""
    return tb(slide, x, y, w, 0.3, [text.upper()], size=size, color=color, bold=True, spc=120)


def rect(slide, x, y, w, h, fill=CARD, line=None, radius=None, weight=1.0):
    shape = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if radius:
        s.adjustments[0] = radius
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = rgb(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(weight)
    else:
        s.line.fill.background()
    return plain(s)


def hline(slide, x, y, w, color=LINE, weight=1.0):
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x + w), Inches(y))
    ln.line.color.rgb = rgb(color)
    ln.line.width = Pt(weight)
    return plain(ln)


def vline(slide, x, y, h, color=LINE, weight=1.0):
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x), Inches(y + h))
    ln.line.color.rgb = rgb(color)
    ln.line.width = Pt(weight)
    return plain(ln)


def picture(slide, path, x, y, max_w, max_h, align="left", border=LINE):
    """Image posée dans une boîte, proportions gardées, avec un filet fin autour."""
    iw, ih = Image.open(path).size
    k = min(max_w / iw, max_h / ih)
    w, h = iw * k, ih * k
    if align == "center":
        x += (max_w - w) / 2
    elif align == "right":
        x += max_w - w
    pic = slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    if border:
        pic.line.color.rgb = rgb(border)
        pic.line.width = Pt(1)
    return pic, x, w, h


VIDEO = HERE / "media" / "aucteva-demo-en.mp4"           # MP4 H.264 + AAC, 1920x1080, 38 s (~/aucteva-video/build_en.py)
POSTER = HERE / "media" / "aucteva-demo-en-poster.jpg"    # vignette affichée avant la lecture, bouton lecture au centre


def movie(slide, x, y, w, h):
    """Vidéo intégrée au fichier (pas de lien externe), lancée au clic, avec sa vignette."""
    mv = slide.shapes.add_movie(str(VIDEO), Inches(x), Inches(y), Inches(w), Inches(h),
                                poster_frame_image=str(POSTER), mime_type="video/mp4")
    mv.name = "Aucteva demo video"
    mv.line.color.rgb = rgb(LINE)
    mv.line.width = Pt(1)
    return mv


def title(slide, text, size=32):
    """Remplace le texte de la consigne violette du gabarit par le titre, sans toucher à sa position ni à son style."""
    for sh in slide.shapes:
        if sh.name == "object 17" and sh.has_text_frame and sh.left > Inches(5.8) and sh.text_frame.text.strip():
            p = sh.text_frame.paragraphs[0]
            for extra in list(sh.text_frame.paragraphs[1:]):
                extra._p.getparent().remove(extra._p)
            r0 = p.runs[0]
            for r in p.runs[1:]:
                r._r.getparent().remove(r._r)
            r0.text = text
            r0.font.size = Pt(size)
            return
    raise SystemExit("consigne du gabarit introuvable")


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text.strip()


# ───────── Habillage sombre du gabarit

SECTIONS = ["Idea/concept", "Link to theme", "Why innovative?", "Underlying technologies", "Business plan", "Societal impact"]


def darken(slide, current=None, appendix=False):
    """Le gabarit officiel reste intact : fond, bandeau, logos et sommaire latéral ne sont pas modifiés."""
    return


# ───────── Captures recadrées (Pillow) : seules les parties en anglais et utiles sont gardées.

def crop(src, box, name):
    CROPS.mkdir(parents=True, exist_ok=True)
    out = CROPS / name
    Image.open(SHOTS / src).crop(box).save(out)
    return out


def prepare_shots():
    shots = {}
    chat = SHOTS / "r-chat-en-full.png"
    if (CROPS / "chat-en.png").exists():
        # Vraie réponse en anglais, image tirée de la prise de la démo vidéo (~/aucteva-video, prise en1).
        shots["chat"] = CROPS / "chat-en.png"
    elif chat.exists():
        # Conversation réelle : la question, la réponse et la première citation retrouvée mot pour mot.
        shots["chat"] = crop("r-chat-en-full.png", (440, 250, 2120, 1300), "chat.png")
    else:
        # Repli : la home avec la question tapée et la démo qui surligne la clause dans les conditions de ChatGPT.
        shots["chat"] = crop("pub-home-chat.png", (120, 860, 2440, 1920), "chat.png")
    shots["home"] = crop("r-accueil.png", (0, 0, 2560, 1600), "home.png")
    shots["library"] = crop("r-bibliotheque.png", (0, 0, 2560, 1600), "library.png")
    shots["pro"] = crop("r-pro.png", (0, 0, 2560, 1230), "pro.png")
    return shots


# ───────── Slides

def slide2(s, shots):
    darken(s, current=1)
    title(s, "Know what you're agreeing to when using AI.")
    # La démo vidéo occupe la droite ; à gauche, trois phrases courtes.
    vw = 10.2
    vh = vw * 9 / 16
    vx, vy = X1 - vw, 4.15
    lw = vx - X0 - 0.5
    y = 4.15
    for lab, body in [
        ("The problem", "AI terms of use are long and difficult to understand."),
        ("The solution", "Aucteva analyses the terms of AI tools and answers questions in plain language."),
        ("How it works", "Select a tool, paste a link or ask a question. Get an answer backed by the exact passage from the original terms."),
    ]:
        label(s, X0, y, lw, lab)
        tb(s, X0, y + 0.4, lw, 1.5, [body], size=17, color=WHITE)
        y += 1.95
    movie(s, vx, vy, vw, vh)
    tb(s, vx, vy + vh + 0.12, vw, 0.35, ["Product demo filmed on the live prototype, 38 seconds. Click the video to play it."], size=11.5, color=GREY, align=PP_ALIGN.RIGHT)
    hline(s, X0, 10.95, W)
    cw = W / 3
    for i, (lab, body) in enumerate([
        ("Live prototype", "aucteva.pages.dev"),
        ("Pricing", "Free to use, with paid plans for frequent users and companies."),
        ("Team", TEAM),
    ]):
        tb(s, X0 + i * cw, 11.12, cw - 0.4, 0.9, [[(lab.upper() + "   ", {"color": PINK, "bold": True, "size": 11.5, "spc": 100}), (body, {})]], size=13, color=GREY)
    notes(s, """
Aucteva reads the full terms of use of AI tools, such as ChatGPT, Snapchat My AI or HireVue, and tells people what they accept.
On screen: a real question asked in the chat on the live prototype, the plain answer, and the quoted passage from the publisher's own terms, found word for word.
Terms run to 5,600 words for a typical tool in our library (median of 44 documents).
""")


def slide3(s):
    darken(s, current=2)
    title(s, "Most people accept AI terms without knowing what they contain.", size=28)
    risks = [
        ("01", "AI training", "Are my conversations used to train AI models?"),
        ("02", "Content rights", "What can companies do with my content?"),
        ("03", "Data retention", "How long is my data stored?"),
        ("04", "Liability", "Who is responsible when AI gets it wrong?"),
    ]
    gap = 0.3
    cw = (W - 3 * gap) / 4
    for i, (n, lab, q) in enumerate(risks):
        x = X0 + i * (cw + gap)
        rect(s, x, 4.15, cw, 2.75, fill=CARD, radius=0.05)
        tb(s, x + 0.35, 4.4, cw - 0.7, 0.6, [n], size=28, color=PINK, bold=True)
        tb(s, x + 0.35, 5.1, cw - 0.7, 0.4, [lab.upper()], size=13.5, color=WHITE, bold=True, spc=100)
        tb(s, x + 0.35, 5.6, cw - 0.7, 1.2, [q], size=16, color=GREY)
    # Deux preuves tirées de vraies conditions.
    label(s, X0, 7.35, 6, "What we found in real terms", color=GREY)
    ew = 4.75
    for i, (tool, fact) in enumerate([
        ("Character.AI", "A perpetual, irrevocable licence on users' content, which survives account closure."),
        ("DeepSeek", "Liability capped at $100 for free users."),
    ]):
        x = X0 + i * (ew + gap)
        rect(s, x, 7.8, ew, 2.55, fill=PINK_BG, line=PINK_DEEP, radius=0.05)
        tb(s, x + 0.35, 8.05, ew - 0.7, 0.5, [tool], size=20, color=PINK, bold=True)
        tb(s, x + 0.35, 8.7, ew - 0.7, 2.0, [fact], size=19, color=WHITE)
    # Lien avec le thème : la littératie numérique.
    lx = X0 + 2 * (ew + gap) + 0.15
    lw = X1 - lx
    label(s, lx, 7.35, lw, "Digital literacy")
    tb(s, lx, 7.82, lw, 0.5, ["Aucteva helps users:"], size=16, color=WHITE, bold=True)
    tb(s, lx, 8.35, lw, 2.6, [
        [("Understand ", {"color": WHITE, "bold": True}), ("the risks behind AI tools.", {})],
        [("Check ", {"color": WHITE, "bold": True}), ("information against its original source.", {})],
        [("Make ", {"color": WHITE, "bold": True}), ("more informed decisions about their data.", {})],
    ], size=16, color=GREY, after=10)
    tb(s, X0, 10.75, W, 0.35, ["Sources: Character.AI Terms of Service and DeepSeek Terms of Use. November 2026."], size=11.5, color=DIM)
    notes(s, """
Sub stream: understanding and detecting digital risks (cognitive side).
How Aucteva answers it:
- Trust in AI systems: every answer comes with a quote the user can check in the source.
- Over-reliance on digital tools: Aucteva points to the passage and lets the person judge.
- Critical evaluation of online content: it builds the habit of reading what a tool says it will do with your data.
- Detecting digital risks: hidden clauses become concrete risks and concrete actions, such as an opt-out setting.
DeepSeek: the cap is the greater of what you paid in the last 12 months or 100 dollars, so 100 dollars for a free user.
""")


def slide4(s):
    darken(s, current=3)
    title(s, "Every answer comes with a source you can check.")
    cards = [
        ("Reading the terms yourself", "23 min", "per tool, approximately", "Legal language and difficult clauses.", False),
        ("Asking a general AI chatbot", "Seconds", "a few per question", "Answers may contain inaccurate or invented quotations.", False),
        ("Community reviews (ToS;DR)", "Instant", "when a review exists", "Volunteer-based reviews using general criteria.", False),
        ("Aucteva", "45 s", "per contract, on average", "Every quotation checked against the original document.", True),
    ]
    gap = 0.3
    cw = (W - 3 * gap) / 4
    for i, (name, big, small, limit, on) in enumerate(cards):
        x = X0 + i * (cw + gap)
        rect(s, x, 4.1, cw, 3.55, fill=PINK_BG if on else CARD, line=PINK if on else None, radius=0.05, weight=1.5)
        tb(s, x + 0.35, 4.35, cw - 0.7, 0.7, [name.upper()], size=12.5, color=PINK if on else GREY, bold=True, spc=80)
        tb(s, x + 0.35, 5.1, cw - 0.7, 0.8, [big], size=34, color=WHITE, bold=True)
        tb(s, x + 0.35, 5.95, cw - 0.7, 0.4, [small], size=13.5, color=GREY)
        hline(s, x + 0.35, 6.5, cw - 0.7, PINK_DEEP if on else LINE)
        tb(s, x + 0.35, 6.65, cw - 0.7, 1.0, [limit], size=15, color=WHITE if on else TEXT)
    tb(s, X0, 8.05, 8.6, 3.0, [
        [("You don't have to take our word for it. ", {"color": WHITE}), ("Every quotation is checked against the original terms.", {"color": PINK})],
    ], size=26, bold=True, spacing=1.15, anchor=MSO_ANCHOR.MIDDLE)
    mx = X0 + 9.1
    mw = (X1 - mx - gap) / 2
    for i, (big, lab, body, link) in enumerate([
        ("505", "Verified findings", "Open dataset on Hugging Face.", HF),
        ("MIT", "Open source", "Anyone can inspect the code.", GH),
    ]):
        x = mx + i * (mw + gap)
        rect(s, x, 8.05, mw, 3.0, fill=CARD, radius=0.05)
        tb(s, x + 0.3, 8.25, mw - 0.6, 0.8, [big], size=36, color=PINK, bold=True)
        tb(s, x + 0.3, 9.1, mw - 0.6, 0.35, [lab.upper()], size=12.5, color=WHITE, bold=True, spc=100)
        tb(s, x + 0.3, 9.5, mw - 0.6, 0.5, [body], size=14, color=GREY)
        tb(s, x + 0.3, 10.15, mw - 0.6, 0.8, [link], size=10.5, color=DIM)
    tb(s, X0, 11.4, W, 0.5, ["Reading time: based on 44 documents in our library (median 5,566 words, longest 17,122), at 238 words per minute (Brysbaert, 2019). ToS;DR: tosdr.org."], size=11.5, color=DIM)
    notes(s, """
Reading the terms yourself takes about 23 minutes for a typical tool, and more than an hour for the longest document in our library.
A general chatbot answers in seconds but gives no proof: it can misquote or invent a clause.
ToS;DR summaries are useful when they exist, but they depend on volunteers and use general criteria not built for AI tools.
Aucteva reads each version of a tool's terms once and serves that reading to everyone.
The 505 findings are the open dataset (44 documents); they are a different count from the 37 contracts of the November test on slide 5.
""")


def slide5(s):
    darken(s, current=4)
    title(s, "How Aucteva turns legal terms into clear answers.")
    steps = [
        ("01", "Collect", "Import terms from a link, PDF, Word file or pasted text."),
        ("02", "Analyse", "An AI model reads the full document and finds the relevant clauses across 12 review areas."),
        ("03", "Verify", "Every quotation is checked against the original document. Unmatched quotations are rejected."),
        ("04", "Classify", "Predefined rules set the status of each finding and the risk level for companies."),
        ("05", "Explain", "A clear answer, the original quotation and practical advice, in French or English."),
    ]
    gap = 0.38
    cw = (W - 4 * gap) / 5
    for i, (n, name, body) in enumerate(steps):
        x = X0 + i * (cw + gap)
        on = name == "Verify"
        rect(s, x, 4.1, cw, 3.3, fill=PINK_BG if on else CARD, line=PINK if on else None, radius=0.06, weight=1.5)
        tb(s, x + 0.28, 4.32, cw - 0.56, 0.5, [n], size=22, color=PINK, bold=True)
        tb(s, x + 0.28, 4.9, cw - 0.56, 0.4, [name.upper()], size=14, color=WHITE, bold=True, spc=100)
        tb(s, x + 0.28, 5.45, cw - 0.56, 1.9, [body], size=14, color=GREY if not on else TEXT)
        if i < 4:
            ax = x + cw + 0.07
            tb(s, ax, 5.5, gap - 0.14, 0.5, ["›"], size=26, color=DIM, bold=True, align=PP_ALIGN.CENTER)
    # Infrastructure en ligne.
    label(s, X0, 7.95, 6.4, "Already online")
    tb(s, X0, 8.4, 6.4, 2.9, [
        "Cloudflare Workers serverless back end.",
        "Document ingestion from web pages, PDFs and Word files.",
        "Durable document registry, one reading per version of the terms.",
        "MCP connector: other AI assistants can query Aucteva and get verified quotations.",
    ], size=14.5, color=TEXT, after=8)
    # Preuve d'exécution : trois chiffres.
    mx = X0 + 7.0
    label(s, mx, 7.95, X1 - mx, "November 2026 test")
    mw = (X1 - mx) / 3
    for i, (big, body) in enumerate([
        ("37", "AI tool contracts tested"),
        ("315/315", "quotations found word for word in the source"),
        ("45 s", "average reading time per contract"),
    ]):
        x = mx + i * mw
        if i:
            vline(s, x - 0.15, 8.5, 2.2, LINE)
        tb(s, x + (0.1 if i else 0), 8.45, mw - 0.3, 1.0, [big], size=34, color=WHITE, bold=True)
        tb(s, x + (0.1 if i else 0), 9.45, mw - 0.4, 1.0, [body], size=14.5, color=GREY)
    tb(s, mx, 10.75, X1 - mx, 0.6, ["Test runs on the terms of 37 AI tools, including OpenAI, Google and HireVue. The result covers this sample; it does not guarantee that every future quotation will be correct."], size=11.5, color=DIM)
    notes(s, """
The model never sets the score: fixed rules turn the clauses into statuses and, for companies, a risk level.
The verification step is what makes Aucteva different: a quotation that cannot be found word for word in the source is discarded before it reaches the user.
315 / 315 is the result of the November 2026 test on 37 contracts. It is a test result, not a guarantee.
""")


def slide6(s):
    darken(s, current=5)
    title(s, "A freemium model with a professional offer.")
    plans = [
        ("Aucteva Free", "€0", "For everyone.", ["Full access to the library.", "3 new tool analyses per month."], None, False),
        ("Aucteva Plus", "€9 / month", "For frequent users, startups and independent legal professionals.", ["Unlimited questions and analyses.", "Alerts when terms change."], "Proposed test price, not an established market price.", True),
        ("Aucteva Pro", "Custom pricing", "For companies and public organisations.", ["Contract analysis based on intended use.", "Legal review by a lawyer.", "Register of approved AI tools."], None, False),
    ]
    gap = 0.3
    cw = (W - 2 * gap) / 3
    for i, (name, price, who, items, foot, on) in enumerate(plans):
        x = X0 + i * (cw + gap)
        rect(s, x, 4.05, cw, 3.25, fill=PINK_BG if on else CARD, line=PINK if on else None, radius=0.05, weight=1.5)
        tb(s, x + 0.35, 4.25, cw - 0.7, 0.35, [name.upper()], size=12.5, color=PINK, bold=True, spc=100)
        tb(s, x + 0.35, 4.62, cw - 0.7, 0.7, [price], size=28, color=WHITE, bold=True)
        tb(s, x + 0.35, 5.35, cw - 0.7, 0.6, [who], size=13, color=GREY)
        tb(s, x + 0.35, 6.0, cw - 0.7, 1.2, ["+  " + t for t in items], size=13.5, color=TEXT, after=3)
        if foot:
            tb(s, x + 0.35, 6.95, cw - 0.7, 0.3, [foot], size=10.5, color=DIM)
    # Feuille de route en trois étapes.
    label(s, X0, 7.62, 6, "Roadmap", color=GREY)
    hline(s, X0, 8.12, W, LINE, 1.25)
    stages = [
        ("Jan to Mar 2027", "Validate", ["User survey.", "Price testing for Plus.", "Interviews with DPOs, lawyers and startups."], "300 survey responses, 15 interviews"),
        ("Apr to Sep 2027", "Launch", ["Launch Aucteva Plus.", "Develop an in-house reading model hosted in Europe."], "100 Plus users, 2 Pro pilots"),
        ("Oct 2027 to 2028", "Expand", ["Introduce change alerts.", "Cover 200 AI tools.", "Sign the first Pro contracts."], "Cover operating costs"),
    ]
    sw = W / 3
    for i, (period, name, items, target) in enumerate(stages):
        x = X0 + i * sw
        dot = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(8.03), Inches(0.18), Inches(0.18))
        dot.fill.solid(); dot.fill.fore_color.rgb = rgb(PINK); dot.line.fill.background(); plain(dot)
        tb(s, x, 8.35, sw - 0.4, 0.35, [[(period.upper() + "   ", {"color": PINK, "size": 11.5, "spc": 80}), (name, {"color": WHITE, "size": 15})]], bold=True)
        tb(s, x, 8.8, sw - 0.4, 1.1, [" ".join(items)], size=12.5, color=GREY)
        tb(s, x, 9.75, sw - 0.4, 0.35, [[("Target: ", {"color": DIM}), (target, {"color": TEXT})]], size=12.5)
    # Canaux d'acquisition et budget.
    y = 10.35
    hline(s, X0, y, W, LINE)
    gw = 5.0
    for i, (lab, items) in enumerate([
        ("Public", "Search-friendly pages for each AI tool. Short videos on important clauses. Partnerships with universities and schools."),
        ("Businesses", "Direct outreach to legal teams and DPOs. LinkedIn. Startup incubators. Partnerships with law firms."),
    ]):
        x = X0 + i * (gw + 0.3)
        label(s, x, y + 0.2, gw, lab, size=11.5)
        tb(s, x, y + 0.55, gw - 0.2, 1.0, [items], size=12.5, color=GREY)
    bx = X0 + 2 * (gw + 0.3)
    label(s, bx, y + 0.2, X1 - bx, "Estimated year 1 budget", size=11.5)
    tb(s, bx, y + 0.5, 1.6, 0.6, ["€860"], size=24, color=WHITE, bold=True)
    tb(s, bx + 1.65, y + 0.55, X1 - bx - 1.65, 1.0, ["Hosting €60, AI analyses €100, model training on rented GPUs €300, market testing €200, educational materials €200."], size=11.5, color=GREY)
    tb(s, X0, 11.75, W, 0.3, ["All prices and financial targets are team estimates, to be validated through market research and with Sopra Steria mentors."], size=10.5, color=DIM)
    notes(s, """
Free covers the whole library; Plus and Pro pay for the public service.
Plus at 9 euros a month is a test price: the January to March 2027 survey and price test will check it.
For companies, the EU AI Act (Article 4) asks providers and deployers of AI systems to take measures to ensure a sufficient level of AI literacy among the staff who operate and use those systems. It is a reason for companies to care, not an identical training obligation for every company.
No revenue projections are shown on purpose: the figures are team estimates until the market test.
""")


def slide7(s):
    darken(s, current=6)
    title(s, "Helping people make more informed decisions about AI.")
    lw = 7.2
    label(s, X0, 4.15, lw, "Who benefits?", color=GREY)
    y = 4.65
    for lab, body in [
        ("Students", "People using AI for their studies and meeting AI tools in recruitment, such as HireVue and Workable."),
        ("Young users", "People using AI companion tools such as Character.AI and Snapchat My AI."),
        ("General public", "People who need clear explanations instead of complex legal language."),
        ("Researchers & journalists", "People who can reuse our open dataset of 505 verified findings."),
    ]:
        hline(s, X0, y, lw, LINE)
        tb(s, X0, y + 0.2, 2.6, 0.9, [lab.upper()], size=12.5, color=PINK, bold=True, spc=80)
        tb(s, X0 + 2.7, y + 0.17, lw - 2.7, 0.9, [body], size=14.5, color=TEXT)
        y += 1.08
    rx = X0 + lw + 0.6
    rw = X1 - rx
    label(s, rx, 4.15, rw, "How we measure our impact", color=GREY)
    y = 4.65
    for lab, body in [
        ("Reach", "Number of readings and AI tools covered."),
        ("Behaviour change", "Share of users who change a privacy or data setting after using Aucteva."),
        ("Critical thinking", "Share of users who open the original source to check an answer."),
    ]:
        rect(s, rx, y, rw, 1.3, fill=CARD, radius=0.06)
        tb(s, rx + 0.3, y + 0.2, rw - 0.6, 0.4, [lab.upper()], size=13, color=WHITE, bold=True, spc=80)
        tb(s, rx + 0.3, y + 0.6, rw - 0.6, 0.65, [body], size=14, color=GREY)
        y += 1.45
    # Dimension européenne, puis l'ambition 2027, clairement au futur.
    rect(s, X0, 9.3, W, 2.05, fill=PINK_BG, line=PINK_DEEP, radius=0.04)
    label(s, X0 + 0.4, 9.55, 6, "For European businesses")
    tb(s, X0 + 0.4, 9.95, 9.0, 1.6, ["When startups share code, business plans or customer data with AI providers, their terms of use decide what those providers can do with it. Aucteva helps spot these risks before a company adopts an AI tool."], size=15, color=WHITE)
    vline(s, X0 + 9.85, 9.6, 1.45, PINK_DEEP)
    label(s, X0 + 10.2, 9.55, 4.6, "Our 2027 goal", color=GREY)
    tb(s, X0 + 10.2, 9.95, 4.6, 1.6, ["Develop our own reading model hosted in Europe, so the contracts we analyse stay in Europe too."], size=14, color=TEXT)
    notes(s, """
Examples of what real terms allow, from our readings:
- Character.AI: a perpetual, irrevocable licence on users' content.
- Snapchat My AI: a worldwide, sublicensable licence on content.
- ChatGPT: use of content worldwide to develop its services, with an opt-out for model training.
- DeepSeek: its terms of use say nothing on where the data goes.
The European reading model is a goal for 2027, not an existing feature. Today Aucteva relies on a third-party language model.
""")


def slide8(s, shots):
    darken(s, appendix=True)
    title(s, "Try Aucteva.")
    lw = 4.7
    y = 4.15
    for lab, head, body in [
        ("Live prototype", "aucteva.pages.dev", "Select an AI tool, ask a question or paste a link to its terms. Aucteva retrieves the official terms and answers with supporting quotations."),
        ("Aucteva Pro", "aucteva.pages.dev/pro", "A prototype for companies that need to assess AI contracts against their intended use, with legal review."),
    ]:
        label(s, X0, y, lw, lab)
        tb(s, X0, y + 0.38, lw, 0.5, [head], size=20, color=WHITE, bold=True)
        tb(s, X0, y + 0.95, lw, 1.3, [body], size=13.5, color=GREY)
        y += 2.35
    label(s, X0, y, lw, "Open source & open data")
    tb(s, X0, y + 0.4, lw, 1.6, [
        [("Code  ", {"color": WHITE, "bold": True}), (GH, {})],
        [("Dataset  ", {"color": WHITE, "bold": True}), (HF, {})],
        "Code under the MIT licence, dataset under CC BY 4.0.",
    ], size=11.5, color=GREY, after=4)
    label(s, X0, 10.95, lw, "Team")
    tb(s, X0, 11.3, lw, 0.6, [TEAM], size=12, color=TEXT)
    # Quatre captures du vrai produit, en grille.
    gx = X0 + lw + 0.5
    gw = (X1 - gx - 0.35) / 2
    gh = 3.25
    grid = [("home", "Home page"), ("chat", "A question and its sourced answer"), ("library", "Library of AI tools already read"), ("pro", "Aucteva Pro")]
    for i, (key, cap) in enumerate(grid):
        cx = gx + (i % 2) * (gw + 0.35)
        cy = 4.15 + (i // 2) * (gh + 0.65)
        _, px, pw, ph = picture(s, shots[key], cx, cy, gw, gh, align="center")
        tb(s, cx, cy + ph + 0.1, gw, 0.35, [cap], size=11.5, color=GREY, align=PP_ALIGN.CENTER)
    notes(s, """
The prototype is online and free. The library covers the most used AI tools; for a tool not listed yet, Aucteva looks for the official terms online.
Aucteva Pro is prototyped at aucteva.pages.dev/pro: the contract is read against the intended use, then validated by a lawyer before a decision is recorded.
""")


def declare_notes_master(prs):
    """Le gabarit n'a pas de masque de notes : python-pptx en crée un pour les notes orateur, mais sans le déclarer
    dans presentation.xml (p:notesMasterIdLst). PowerPoint le tolère, Keynote refuse alors d'importer le fichier."""
    from pptx.opc.constants import RELATIONSHIP_TYPE as RT
    root = prs.part._element
    if root.find(qn("p:notesMasterIdLst")) is not None:
        return
    rid = next((r.rId for r in prs.part.rels.values() if r.reltype == RT.NOTES_MASTER), None)
    if rid is None:
        return
    lst = root.makeelement(qn("p:notesMasterIdLst"), {})
    nm = lst.makeelement(qn("p:notesMasterId"), {})
    nm.set(qn("r:id"), rid)
    lst.append(nm)
    root.find(qn("p:sldMasterIdLst")).addnext(lst)


def main():
    prs = Presentation(str(SRC))
    S = prs.slides
    shots = prepare_shots()
    slide2(S[1], shots)
    slide3(S[2])
    slide4(S[3])
    slide5(S[4])
    slide6(S[5])
    slide7(S[6])
    slide8(S[7], shots)
    declare_notes_master(prs)
    prs.save(str(OUT))
    print("écrit :", OUT.name)


if __name__ == "__main__":
    main()
