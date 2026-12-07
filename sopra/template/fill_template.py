# Remplit le gabarit officiel du Sopra Steria Student Challenge (Template_2026_Final.pptx) avec le contenu d'Aucteva.
# Usage : <python avec python-pptx> fill_template.py  ->  Aucteva_Sopra_Template.pptx
# On garde intacts la couverture, le bandeau noir, les logos et le sommaire de gauche ; on remplace la consigne
# violette de chaque slide par le message de la slide, puis on compose le contenu dans la zone blanche de droite.
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR

HERE = Path(__file__).parent
SHOTS = HERE.parent.parent / "deck" / "shots"
SRC, OUT = HERE / "Template_2026_Final.pptx", HERE / "Aucteva_Sopra_Template.pptx"

PURPLE, INK, MUTED, LINE, TINT = RGBColor(0x9E, 0x2F, 0x7E), RGBColor(0x1A, 0x1A, 0x1A), RGBColor(0x5F, 0x5F, 0x5F), RGBColor(0xD9, 0xD9, 0xD9), RGBColor(0xF6, 0xEE, 0xF4)
FONT = "Tahoma"
X0, X1 = 6.08, 21.22          # zone de contenu (pouces), à droite du sommaire
W = X1 - X0
TOP, BOT = 4.05, 11.75
TEAM = "Céline Lin, Enora Le Hello and Tom Petit Vallois, Université Paris 1 Panthéon-Sorbonne"


def tb(slide, x, y, w, h, paras, size=20, color=INK, bold=False, anchor=MSO_ANCHOR.TOP, spacing=1.15, after=6):
    """Zone de texte. paras : liste de paragraphes ; un paragraphe = texte ou liste de (texte, {bold, color, size})."""
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, para in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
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
            f.color.rgb = o.get("color", color)
    return box


def rule(slide, x, y, w, color=LINE, weight=1.0):
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x + w), Inches(y))
    ln.line.color.rgb = color
    ln.line.width = Pt(weight)
    return ln


def panel(slide, x, y, w, h, fill=TINT):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.adjustments[0] = 0.06
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    s.line.fill.background()
    s.shadow.inherit = False
    return s


def shot(slide, name, x, y, w, caption=None, cap_size=15):
    """Capture du site avec un filet fin, et sa légende dessous. Renvoie la hauteur occupée."""
    pic = slide.shapes.add_picture(str(SHOTS / name), Inches(x), Inches(y), width=Inches(w))
    pic.line.color.rgb = LINE
    pic.line.width = Pt(0.75)
    h = pic.height / 914400
    if caption:
        tb(slide, x, y + h + 0.15, w, 0.7, [caption], size=cap_size, color=MUTED)
    return h


def col_title(slide, text, x, y, w):
    tb(slide, x, y, w, 0.5, [text], size=22, color=PURPLE, bold=True)
    rule(slide, x, y + 0.58, w, PURPLE, 1.25)


def rows(slide, x, y, w, head, data, widths, size=17, row_h=None, head_size=16):
    """Tableau en filets : en-tête violet, une ligne fine entre les rangées."""
    xs = [x]
    for f in widths[:-1]:
        xs.append(xs[-1] + w * f)
    ws = [w * f for f in widths]
    for i, t in enumerate(head):
        tb(slide, xs[i], y, ws[i] - 0.2, 0.4, [t], size=head_size, color=PURPLE, bold=True)
    rule(slide, x, y + 0.5, w, PURPLE, 1.0)
    cy = y + 0.68
    for r, row in enumerate(data):
        h = row_h[r] if row_h else 0.9
        for i, t in enumerate(row):
            tb(slide, xs[i], cy, ws[i] - 0.25, h - 0.15, [t], size=size, color=INK if i else INK, bold=(i == 0))
        cy += h
        rule(slide, x, cy - 0.12, w)
    return cy


def labelled(slide, x, y, w, items, size=19, gap=0.18, label_color=PURPLE, h_each=None):
    """Paragraphes à intertitre : intertitre en gras violet, texte en noir, sur la même ligne."""
    paras = [[(t + " ", {"bold": True, "color": label_color}), (d, {})] for t, d in items]
    return tb(slide, x, y, w, h_each or 6, paras, size=size, after=int(gap * 72))


def headline(slide, text):
    """Remplace la consigne violette de la slide par son message, au même endroit et dans le même style."""
    for sh in slide.shapes:
        if sh.has_text_frame and sh.name == "object 17" and abs(sh.top / 914400 - 2.95) < 0.05:
            p = sh.text_frame.paragraphs[0]
            for extra in list(sh.text_frame.paragraphs[1:]):
                extra._p.getparent().remove(extra._p)
            r0 = p.runs[0]
            for r in p.runs[1:]:
                r._r.getparent().remove(r._r)
            r0.text = text
            r0.font.size = Pt(32)
            return
    raise SystemExit("consigne introuvable")


prs = Presentation(str(SRC))
S = prs.slides

# ── 2. Idea / concept
s = S[1]
headline(s, "Every AI tool. What you really accept.")
lw = 6.6
labelled(s, X0, TOP, lw, [
    ("What it is.", "Aucteva is a free website that reads the full terms of use of AI tools, such as ChatGPT, Snapchat My AI or HireVue, and tells people what they really accept."),
    ("How it works.", "You pick a tool or paste a link to its terms. Aucteva reads the whole text in about 45 seconds and answers plain questions: is my data used for training, how long is it kept, who is liable when the AI is wrong."),
    ("The value.", "Every answer quotes the exact clause, checked word for word against the source. People check instead of trusting, and they know which setting to change."),
], size=19, gap=0.22)
panel(s, X0, 9.55, lw, 2.05)
tb(s, X0 + 0.3, 9.8, lw - 0.6, 1.6, [
    [("Live prototype: ", {"bold": True, "color": PURPLE}), ("aucteva.pages.dev", {"bold": True})],
    [("Free for everyone, with Aucteva Pro for companies.", {})],
    [("Team: ", {"bold": True, "color": PURPLE}), (TEAM, {})],
], size=16, after=4)
rx = X0 + lw + 0.55
rw = X1 - rx
h = shot(s, "pub-fiche.png", rx, TOP, rw, "A tool page: each question answered in plain language, with the exact clause and what to do (ChatGPT, Europe Terms of Use).")
s.shapes.add_picture(str(SHOTS / "mascotte.png"), Inches(X1 - 1.55), Inches(TOP + h + 1.05), height=Inches(1.75))

# ── 3. Link to theme
s = S[2]
headline(s, "We trust AI tools with our data without reading the deal.")
lw = 6.3
tb(s, X0, TOP, lw, 1.3, ["Every AI tool asks for one click on \"I agree\". Behind it, up to 15,000 words decide what happens to everything we type."], size=20, bold=True)
col_title(s, "What nobody reads in the terms", X0, 5.55, lw)
labelled(s, X0, 6.4, lw, [
    ("Training:", "do my conversations train the AI, and can I opt out?"),
    ("Rights over content:", "who can reuse what I write and what the AI produces?"),
    ("Retention:", "how long is my data kept, and can I delete it?"),
    ("Liability:", "who carries the risk when the AI is wrong?"),
], size=18, gap=0.12)
panel(s, X0, 9.6, lw, 2.0)
tb(s, X0 + 0.3, 9.82, lw - 0.6, 1.6, [[("Found in real terms. ", {"bold": True, "color": PURPLE}), ("Character.AI takes a perpetual, irrevocable licence on users' content, which survives the closing of the account. DeepSeek and Character.AI cap their liability at 100 dollars for free users.", {})]], size=16)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "Our sub stream: the cognitive side", rx, TOP, rw)
tb(s, rx, TOP + 0.85, rw, 0.5, ["Understanding and detecting digital risks"], size=19, bold=True)
rows(s, rx, TOP + 1.6, rw, ["Sub stream topic", "What Aucteva does"], [
    ["Trust in AI systems", "Every answer comes with a quote the user can check in the source: Aucteva never asks to be believed."],
    ["Over-reliance on digital tools", "Aucteva points to the passage and lets the person judge, instead of handing out a verdict to accept."],
    ["Critical evaluation of online content", "It builds a reflex: before trusting a tool with your data, read what it says it will do with it."],
    ["Detecting digital risks", "Hidden clauses become concrete risks and concrete actions, such as an opt-out setting."],
], [0.34, 0.66], size=17, row_h=[1.4, 1.4, 1.4, 1.2])
tb(s, rx, 11.55, rw, 0.4, ["Sources: Character.AI Terms of Service, DeepSeek Terms of Use, read by Aucteva, quotes verified word for word (November 2026)."], size=13, color=MUTED)

# ── 4. Why innovative?
s = S[3]
headline(s, "An AI that proves what it says, quote by quote.")
lw = 7.2
h = shot(s, "pub-texte.png", X0, TOP, lw, "\"See it in the text\" opens the original terms, with the quoted sentence highlighted (Character.AI Terms of Service).")
panel(s, X0, TOP + h + 1.15, lw, 11.6 - (TOP + h + 1.15))
tb(s, X0 + 0.3, TOP + h + 1.35, lw - 0.6, 11.6 - (TOP + h + 1.55), ["Aucteva never asks to be believed. The model reads, then the code checks every quote word for word and sets the result."], size=19, bold=True, color=PURPLE, anchor=MSO_ANCHOR.MIDDLE)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "How people understand terms today", rx, TOP, rw)
end = rows(s, rx, TOP + 0.95, rw, ["Approach", "Time", "Limit"], [
    ["Reading the terms yourself", "15 to 60 min per tool", "Legal English, clauses hard to spot"],
    ["Asking a general chatbot", "A few seconds", "No proof: it can misquote or invent a clause"],
    ["Community summaries (ToS;DR)", "Instant, when they exist", "Volunteer-based, general criteria not built for AI"],
    ["Aucteva", "About 45 seconds", "Every quote checked word for word in the source"],
], [0.36, 0.27, 0.37], size=17, row_h=[1.05, 1.25, 1.25, 1.25])
labelled(s, rx, end + 0.12, rw, [
    ("Also new:", "the code is open source (MIT) and the 505 verified findings are an open dataset on Hugging Face, so anyone can check our readings. One reading per version of the terms serves everyone."),
], size=17)
tb(s, rx, 11.75, rw, 0.4, ["Reading time: our estimate for terms of 4,000 to 15,000 words. ToS;DR: tosdr.org."], size=13, color=MUTED)

# ── 5. Underlying technologies
s = S[4]
headline(s, "The model reads the text; the code checks every quote.")
lw = 8.0
col_title(s, "From terms of use to plain answers", X0, TOP, lw)
end = rows(s, X0, TOP + 0.95, lw, ["Step", "What happens"], [
    ["Collect", "A link, a PDF, a Word file or pasted text. The library keeps one reading per version of the terms."],
    ["Read", "A large language model reads the full text and returns structured data: 12 review areas, each with a status and an exact quote."],
    ["Verify", "The server searches every quote in the source. A quote that cannot be found is discarded."],
    ["Decide", "Fixed rules turn the clauses into statuses and, for companies, a risk level. The model never sets the score."],
    ["Explain", "Plain-language answers in French or English, the clause highlighted in context, and practical advice."],
], [0.2, 0.8], size=17, row_h=[0.95, 1.15, 0.95, 1.15, 0.95])
tb(s, X0, end + 0.15, lw, 1.0, ["Serverless back end on Cloudflare Workers with a durable registry, document ingestion from links, PDF and Word, and an MCP connector so other AI assistants can query Aucteva and show its quotes. Already online."], size=15, color=MUTED)
rx = X0 + lw + 0.6
rw = X1 - rx
h = shot(s, "pub-bibliotheque.png", rx, TOP, rw, "The free library: tools already read, with the number of risky and unclear points found in each text.")
col_title(s, "Tested on 37 real AI-tool contracts", rx, TOP + h + 1.05, rw)
half = (rw - 0.4) / 2
for i, (big, small) in enumerate([("315 / 315", "quotes found word for word in the source"), ("45 s", "average reading time per contract")]):
    tb(s, rx + i * (half + 0.4), TOP + h + 1.85, half, 0.7, [big], size=32, bold=True, color=PURPLE)
    tb(s, rx + i * (half + 0.4), TOP + h + 2.6, half, 0.8, [small], size=16)
tb(s, rx, 11.55, rw, 0.4, ["Test runs of November 2026 on the terms of 37 AI tools, from OpenAI and Google to HireVue."], size=13, color=MUTED)

# ── 6. Business plan
s = S[5]
headline(s, "Free for people, paid for by companies.")
lw = 7.0
col_title(s, "Target audience and offer", X0, TOP, lw)
labelled(s, X0, TOP + 0.9, lw, [
    ("For everyone, free:", "students, young people, families and associations. France alone counts nearly 3 million students who use AI tools for their studies and meet them again in recruitment."),
    ("Aucteva Pro, for companies:", "an opinion per tool and use case, validated by a lawyer, and a register of authorised tools. Already prototyped."),
    ("Schools and associations:", "a \"Read before you accept\" workshop kit and a campus licence."),
], size=17, gap=0.14)
col_title(s, "Promotion", X0, 8.3, lw)
labelled(s, X0, 9.2, lw, [
    ("Campus first:", "workshops at Paris 1 with our partner association, then student unions and other universities."),
    ("Search and social:", "one public page per tool (\"What do ChatGPT's terms of use say?\"), short demo videos and the Fine Print mascot."),
], size=16, gap=0.1)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "Timeline and targets", rx, TOP, rw)
end = rows(s, rx, TOP + 0.95, rw, ["Period", "Milestones", "Targets"], [
    ["Jan to Mar 2027", "Library of the 50 most used AI tools, pilot with the partner association", "2 workshops at Paris 1, 500 readings"],
    ["Apr to Dec 2027", "Alerts when terms change, 200 tools, workshop kit", "10,000 readings, 2 Pro pilots"],
    ["2028", "Pro subscriptions finance the free public service", "Break-even on running costs"],
], [0.24, 0.43, 0.33], size=16, row_h=[1.05, 0.85, 0.85])
col_title(s, "Estimated budget, year 1", rx, end + 0.2, rw)
tb(s, rx, end + 1.0, 3.6, 0.8, ["560 euros"], size=32, bold=True, color=PURPLE)
tb(s, rx + 3.8, end + 0.98, rw - 3.8, 1.2, ["Hosting on Cloudflare Workers about 60, AI readings about 100 (up to 1,000 at 0.10 each), workshop kit and printing about 400."], size=15)
tb(s, rx, 11.0, rw, 0.9, ["Growth: costs follow the number of tools, not of users, so each new reader costs almost nothing. Figures are team estimates, to refine with the Sopra Steria mentors."], size=14, color=MUTED)

# ── 7. Societal impact
s = S[6]
headline(s, "People stop clicking \"I agree\" blindly.")
lw = 7.0
col_title(s, "Who benefits", X0, TOP, lw)
labelled(s, X0, TOP + 0.9, lw, [
    ("Students", "who use AI tools for their studies and meet them again in recruitment: HireVue, Workable and Welcome to the Jungle are in our library."),
    ("Young people", "on companion chatbots such as Character.AI or Snapchat My AI."),
    ("Associations and small structures", "that adopt AI tools without a lawyer."),
    ("People less at ease with digital tools,", "reached through our partner association and its workshops."),
    ("Researchers and journalists,", "who can reuse our open dataset of 505 verified findings on Hugging Face."),
], size=18, gap=0.18)
panel(s, X0, 9.85, lw, 1.75)
tb(s, X0 + 0.3, 9.95, lw - 0.6, 1.55, ["Informed consent, concrete protection and a lasting reflex: check the source before you trust a tool."], size=19, bold=True, color=PURPLE, anchor=MSO_ANCHOR.MIDDLE)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "How we measure it", rx, TOP, rw)
end = rows(s, rx, TOP + 0.95, rw, ["Indicator", "Measure"], [
    ["Reach", "Readings served, tools covered, workshop participants"],
    ["Behaviour change", "Share of users who change a setting or a habit, asked in one question after each reading"],
    ["Critical reflex", "Share of users who open \"See it in the text\" to check an answer"],
    ["Partners", "Associations and schools that use Aucteva with their public"],
], [0.3, 0.7], size=17, row_h=[1.0, 1.05, 1.05, 1.0])
col_title(s, "Partner association and CSR award", rx, end + 0.25, rw)
tb(s, rx, end + 1.1, rw, 2.0, ["We will work with a French digital-inclusion association. If we win the CSR award, its 5,000 euros will fund free \"Read before you accept\" workshops with its public, and the team's share will keep the library free."], size=16)

# ── 8. Appendix
s = S[7]
headline(s, "Try Aucteva: aucteva.pages.dev")
labelled(s, X0, TOP, W, [
    ("The prototype is online and free.", "Pick a tool in the library, ask a question in the chat, or paste the link to the terms of a tool that is not listed yet: Aucteva finds the official terms online and answers with quotes."),
], size=19)
cw = (W - 0.6) / 2
sw = cw - 1.0
h = shot(s, "pub-fiche.png", X0, TOP + 1.5, sw, "A tool page, with every answer backed by the exact clause.")
shot(s, "pub-bibliotheque.png", X0 + cw + 0.6, TOP + 1.5, sw, "The free library of AI tools already read.")
tb(s, X0, TOP + 1.5 + h + 0.85, W - 2.2, 2.2, [
    [("Aucteva Pro ", {"bold": True, "color": PURPLE}), ("is also prototyped for companies at aucteva.pages.dev/pro: the contract read against the intended use, then validated by a lawyer.", {})],
    [("Open source and open data: ", {"bold": True, "color": PURPLE}), ("the code is at github.com/tpetitvallois-web/custodix-ai (MIT license) and the readings at huggingface.co/datasets/tom-petitv/aucteva-ai-terms-of-use (CC BY 4.0).", {})],
    [("Team: ", {"bold": True, "color": PURPLE}), (TEAM, {})],
], size=17, after=6)
s.shapes.add_picture(str(SHOTS / "mascotte.png"), Inches(X1 - 1.6), Inches(TOP + 1.5 + h + 0.6), height=Inches(1.8))

prs.save(str(OUT))
print("écrit :", OUT.name)
