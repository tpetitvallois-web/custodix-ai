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
headline(s, "Every AI tool. What you really accept, in seconds.")
lw = 6.6
labelled(s, X0, TOP, lw, [
    ("What it is.", "Aucteva is a free website that reads the full terms of use of AI tools, such as ChatGPT, Snapchat My AI or HireVue, and tells people what they really accept."),
    ("How it works.", "You ask your question in the chat, pick a tool or paste a link to its terms. Aucteva answers in plain language: is my data used for training, how long is it kept, who is liable when the AI is wrong."),
    ("The value.", "Terms run to 5,600 words in the middle of our library, in legal English that few people read to the end. Aucteva gives the answer in seconds, and every answer quotes the exact clause, checked word for word against the source."),
], size=18, gap=0.2)
panel(s, X0, 9.75, lw, 1.85)
tb(s, X0 + 0.3, 9.95, lw - 0.6, 1.5, [
    [("Live prototype: ", {"bold": True, "color": PURPLE}), ("aucteva.pages.dev", {"bold": True})],
    [("Free to start, with paid plans for heavy users and companies.", {})],
    [("Team: ", {"bold": True, "color": PURPLE}), (TEAM, {})],
], size=15, after=4)
rx = X0 + lw + 0.55
rw = X1 - rx
shot(s, "pub-home-chat.png", rx, TOP, rw, "The home page: a question typed in the chat and, just below, the live demo. The answer is highlighted in ChatGPT's own terms.")

# ── 3. Link to theme
s = S[2]
headline(s, "We trust AI tools with our data without reading the deal.")
lw = 6.3
tb(s, X0, TOP, lw, 1.3, ["We click \"I agree\" on terms that take 23 minutes to read for a typical AI tool, and more than an hour for the longest."], size=18, bold=True)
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
    ["Reading the terms yourself", "About 23 min per tool", "Legal English, clauses hard to spot"],
    ["Asking a general chatbot", "A few seconds", "No proof: it can misquote or invent a clause"],
    ["Community summaries (ToS;DR)", "Instant, when they exist", "Volunteer-based, general criteria not built for AI"],
    ["Aucteva", "About 45 seconds", "Every quote checked word for word in the source"],
], [0.36, 0.27, 0.37], size=17, row_h=[1.05, 1.25, 1.25, 1.25])
labelled(s, rx, end + 0.12, rw, [
    ("Also new:", "the code is open source (MIT) and the 505 verified findings are an open dataset on Hugging Face, so anyone can check our readings. One reading per version of the terms serves everyone."),
], size=17)
tb(s, rx, 11.75, rw, 0.4, ["Reading time: 44 documents of our library (median 5,566 words, longest 17,122) at 238 words a minute (Brysbaert, 2019). ToS;DR: tosdr.org."], size=13, color=MUTED)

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
headline(s, "Free to start, paid to go further.")
lw = 7.6
col_title(s, "Offer", X0, TOP, lw)
end = rows(s, X0, TOP + 0.95, lw, ["Plan", "For whom and what", "Price"], [
    ["Aucteva Free", "Everyone: the whole library, plus 3 new tools read each month", "0 euros"],
    ["Aucteva Plus", "Heavy users, startups, independent lawyers: unlimited questions and readings, alerts when terms change", "9 euros a month, to test"],
    ["Aucteva Pro", "Companies and public bodies: contract read against the use case, opinion validated by a lawyer, register of approved tools", "On quote"],
], [0.22, 0.56, 0.22], size=15, row_h=[0.85, 1.15, 1.4], head_size=15)
col_title(s, "Go to market", X0, end + 0.2, lw)
labelled(s, X0, end + 1.0, lw, [
    ("Public:", "one page per tool for search (\"What do ChatGPT's terms say?\"), short videos on the clause of the week, partnerships with universities and schools."),
    ("Companies:", "the EU AI Act asks every company that uses AI to train its staff (Article 4). We reach DPOs and legal teams on LinkedIn, startups through incubators, and law firms as partners."),
], size=15, gap=0.1)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "Timeline and targets", rx, TOP, rw)
end = rows(s, rx, TOP + 0.95, rw, ["Period", "Milestones", "Targets"], [
    ["Jan to Mar 2027", "Test the market: user survey, price test for Plus, interviews with DPOs, lawyers and startups", "300 answers, 15 interviews"],
    ["Apr to Sep 2027", "Launch Plus; train our own reading model, a small open model hosted in Europe", "100 Plus users, 2 Pro pilots"],
    ["Oct 2027 to 2028", "Alerts when terms change, 200 tools, first Pro contracts", "Break-even on running costs"],
], [0.24, 0.46, 0.30], size=14, row_h=[1.25, 1.05, 0.85], head_size=15)
col_title(s, "Estimated budget, year 1", rx, end + 0.2, rw)
tb(s, rx, end + 1.0, 3.0, 0.8, ["860 euros"], size=30, bold=True, color=PURPLE)
tb(s, rx + 3.1, end + 0.95, rw - 3.1, 1.4, ["Hosting about 60, AI readings about 100, training the model on rented GPUs about 300, market tests about 200, school material about 200."], size=14)
tb(s, rx, 11.25, rw, 0.7, ["Prices and figures are team assumptions, to be checked by the market test and with the Sopra Steria mentors."], size=13, color=MUTED)

# ── 7. Societal impact
s = S[6]
headline(s, "People and companies stop clicking \"I agree\" blindly.")
lw = 7.0
col_title(s, "For the public", X0, TOP, lw)
labelled(s, X0, TOP + 0.9, lw, [
    ("Students", "who use AI tools for their studies and meet them again in recruitment (HireVue, Workable)."),
    ("Young people", "on companion chatbots such as Character.AI or Snapchat My AI."),
    ("People less at ease with digital tools,", "who get plain answers instead of legal English."),
    ("Researchers and journalists,", "who can reuse our open dataset of 505 verified findings."),
], size=16, gap=0.12)
col_title(s, "How we measure it", X0, 8.45, lw)
labelled(s, X0, 9.3, lw, [
    ("Reach:", "readings served and tools covered."),
    ("Behaviour change:", "share of users who change a setting, asked after each reading."),
    ("Critical reflex:", "share of users who open the source to check an answer."),
], size=15, gap=0.06)
rx = X0 + lw + 0.6
rw = X1 - rx
col_title(s, "For European innovation", rx, TOP, rw)
tb(s, rx, TOP + 0.9, rw, 1.6, ["When a European startup pastes its code, its business plan or customer data into an American or Chinese AI tool, the terms decide what the vendor may do with it. Few teams read them before they start."], size=16)
col_title(s, "What we found in real terms", rx, 6.35, rw)
end = rows(s, rx, 7.2, rw, ["Tool", "What the terms allow"], [
    ["Character.AI", "A perpetual, irrevocable licence on users' content"],
    ["Snapchat My AI", "A worldwide, sublicensable licence on content"],
    ["ChatGPT", "Use of content worldwide to develop its services, unless you opt out"],
    ["DeepSeek", "Terms of use silent on where the data goes"],
], [0.3, 0.7], size=15, row_h=[0.66, 0.66, 0.9, 0.66], head_size=15)
tb(s, rx, end + 0.1, rw, 1.0, ["Aucteva flags these clauses before a tool is adopted. In 2027, our own reading model, hosted in Europe, will keep the contracts we read in Europe too."], size=15, bold=True, color=PURPLE)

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
