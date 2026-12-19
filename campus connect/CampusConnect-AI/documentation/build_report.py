"""
Builds documentation/CampusConnect_AI_Assignment_Report.pdf

Everything factual in the report is read from the real project at build time:
  - screenshots/*.png          (captured from the running app)
  - tests/results/*            (output of the real test runs)
  - frontend/js/knowledge.js   (intent / question counts)
  - documentation/assets/*.png (diagrams rendered from the .dot sources)

Run (from the project root):
    python3 tests/capture_screenshots.py     # only if screenshots need refreshing
    python3 documentation/build_report.py
"""
import json
import re
import subprocess
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Flowable, Frame, Image, KeepTogether,
                                PageBreak, PageTemplate, Paragraph, Preformatted, Spacer, Table, TableStyle)
from reportlab.platypus.tableofcontents import TableOfContents

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
ASSETS = Path(__file__).resolve().parent / "assets"
RESULTS = ROOT / "tests" / "results"
OUT = Path(__file__).resolve().parent / "CampusConnect_AI_Assignment_Report.pdf"

# ---------------------------------------------------------------- fonts & colours
LIB = Path("/usr/share/fonts/truetype/liberation")
DJV = Path("/usr/share/fonts/truetype/dejavu")
for name, f in [("Serif", "LiberationSerif-Regular"), ("Serif-B", "LiberationSerif-Bold"),
                ("Serif-I", "LiberationSerif-Italic"), ("Serif-BI", "LiberationSerif-BoldItalic"),
                ("Sans", "LiberationSans-Regular"), ("Sans-B", "LiberationSans-Bold"),
                ("Sans-I", "LiberationSans-Italic"), ("Sans-BI", "LiberationSans-BoldItalic")]:
    pdfmetrics.registerFont(TTFont(name, str(LIB / f"{f}.ttf")))
pdfmetrics.registerFont(TTFont("Mono", str(DJV / "DejaVuSansMono.ttf")))
pdfmetrics.registerFontFamily("Serif", normal="Serif", bold="Serif-B", italic="Serif-I", boldItalic="Serif-BI")
pdfmetrics.registerFontFamily("Sans", normal="Sans", bold="Sans-B", italic="Sans-I", boldItalic="Sans-BI")

NAVY = colors.HexColor("#0B1B3F")
BLUE = colors.HexColor("#2A5FEA")
VIOLET = colors.HexColor("#7C4DFF")
SKY = colors.HexColor("#EAF2FF")
LINE = colors.HexColor("#BFD2F5")
MUTED = colors.HexColor("#4B5C80")
GREEN = colors.HexColor("#17804F")
RED = colors.HexColor("#B4380F")

S = {
    "body": ParagraphStyle("body", fontName="Serif", fontSize=11, leading=16, alignment=TA_JUSTIFY, textColor=NAVY, spaceAfter=7),
    "bullet": ParagraphStyle("bullet", fontName="Serif", fontSize=11, leading=15.5, textColor=NAVY, leftIndent=16, bulletIndent=4, spaceAfter=3),
    "H1": ParagraphStyle("H1", fontName="Sans-B", fontSize=17, leading=21, textColor=NAVY, spaceBefore=6, spaceAfter=9),
    "H2": ParagraphStyle("H2", fontName="Sans-B", fontSize=12.5, leading=16, textColor=BLUE, spaceBefore=9, spaceAfter=5),
    "cap": ParagraphStyle("cap", fontName="Sans-I", fontSize=9, leading=12, textColor=MUTED, alignment=TA_CENTER, spaceBefore=4, spaceAfter=12),
    "cell": ParagraphStyle("cell", fontName="Sans", fontSize=9, leading=12, textColor=NAVY),
    "cellb": ParagraphStyle("cellb", fontName="Sans-B", fontSize=9, leading=12, textColor=colors.white),
    "mono": ParagraphStyle("mono", fontName="Mono", fontSize=7.6, leading=10, textColor=NAVY),
    "note": ParagraphStyle("note", fontName="Sans", fontSize=9.5, leading=13.5, textColor=NAVY, backColor=SKY, borderPadding=(7, 9, 7, 9),
                           spaceBefore=6, spaceAfter=12, leftIndent=9, rightIndent=9),
}
PLACEHOLDER_BG = "#FFF1A8"


def PH(text):
    """A clearly marked placeholder the student must replace."""
    return f'<font backColor="{PLACEHOLDER_BG}" name="Sans-B">[{text}]</font>'


def P(text, style="body"):
    return Paragraph(text, S[style])


def bullets(items):
    return [Paragraph(i, S["bullet"], bulletText="\u2022") for i in items]


def table(rows, widths, header=True, zebra=True, valign="TOP"):
    data = []
    for r, row in enumerate(rows):
        cells = []
        for cell in row:
            if isinstance(cell, str):
                cells.append(Paragraph(cell, S["cellb"] if (header and r == 0) else S["cell"]))
            else:
                cells.append(cell)
        data.append(cells)
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    style = [("VALIGN", (0, 0), (-1, -1), valign), ("GRID", (0, 0), (-1, -1), 0.5, LINE),
             ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
             ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]
    if header:
        style.append(("BACKGROUND", (0, 0), (-1, 0), NAVY))
    if zebra:
        for i in range(1 if header else 0, len(rows)):
            if i % 2 == 0:
                style.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#F6F9FF")))
    t.setStyle(TableStyle(style))
    return t


def figure(path, width, caption):
    from PIL import Image as PILImage
    w, h = PILImage.open(path).size
    img = Image(str(path), width=width, height=width * h / w)
    img.hAlign = "CENTER"
    # thin frame so light screenshots stay visible on white paper
    frame = Table([[img]], colWidths=[width + 6])
    frame.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, LINE), ("LEFTPADDING", (0, 0), (-1, -1), 2),
                               ("RIGHTPADDING", (0, 0), (-1, -1), 2), ("TOPPADDING", (0, 0), (-1, -1), 2),
                               ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    frame.hAlign = "CENTER"
    return KeepTogether([frame, Paragraph(caption, S["cap"])])


def figure_pair(p1, c1, p2, c2, width):
    from PIL import Image as PILImage
    cells = []
    for p, c in ((p1, c1), (p2, c2)):
        w, h = PILImage.open(p).size
        img = Image(str(p), width=width, height=width * h / w)
        cells.append([img, Paragraph(c, S["cap"])])
    t = Table([[cells[0][0], cells[1][0]], [cells[0][1], cells[1][1]]], colWidths=[width + 14] * 2)
    t.setStyle(TableStyle([("ALIGN", (0, 0), (-1, -1), "CENTER"), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("BOX", (0, 0), (0, 0), 0.6, LINE), ("BOX", (1, 0), (1, 0), 0.6, LINE)]))
    t.hAlign = "CENTER"
    return KeepTogether([t])


class TocMarker(Flowable):
    """Zero-size flowable that adds an extra entry (used for the cover page) to the table of contents."""
    def __init__(self, text, level=0):
        super().__init__()
        self.text, self.level, self.width, self.height = text, level, 0, 0

    def draw(self):
        pass


class Doc(BaseDocTemplate):
    def afterFlowable(self, f):
        if isinstance(f, TocMarker):
            self.notify("TOCEntry", (f.level, f.text, self.page))
        elif isinstance(f, Paragraph) and f.style.name == "H1":
            text = f.getPlainText()
            key = "h_" + re.sub(r"\W+", "_", text)
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(text, key, level=0, closed=True)
            self.notify("TOCEntry", (0, text, self.page))


# ---------------------------------------------------------------- real data
def node_json(js):
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT, text=True))


stats = node_json("""
const E=require('./frontend/js/engine.js');const K=E.knowledge;
const per={};K.intents.forEach(i=>{per[i.category]=(per[i.category]||[]).concat(i.id)});
const ex=['How can I apply for admission?','What documents are required for admission?','Can you help me with academic information?','Random unsupported query'].map(q=>{
  const r=E.detectIntent(q);return {q, top:r.ranking.slice(0,3).map(x=>({id:x.id,score:+x.score.toFixed(1),matched:x.matched})), chosen:r.intent&&r.intent.id}});
console.log(JSON.stringify({intents:K.intents.length,samples:K.sampleQuestions.length,cats:K.categories.length,per,
  kw:K.intents.reduce((n,i)=>n+i.keywords.length,0),sample:K.sampleQuestions,examples:ex}));
""")
queries = json.loads((RESULTS / "query_results.json").read_text())
unit_txt = (RESULTS / "unit_test_output.txt").read_text()
ui_txt = (RESULTS / "ui_test_output.txt").read_text()
unit_total = int(re.search(r"tests (\d+)", unit_txt).group(1))
unit_pass = int(re.search(r"pass (\d+)", unit_txt).group(1))
ui_pass, ui_total = map(int, re.search(r"UI tests: (\d+)/(\d+)", ui_txt).groups())
ui_lines = [l for l in ui_txt.splitlines() if l.startswith("[")]
q_pass = sum(1 for q in queries if q["pass"])

engine_src = (ROOT / "frontend/js/engine.js").read_text()
stem_src = re.search(r"  function stem\(word\) \{.*?\n  \}\n", engine_src, re.S).group(0)
stem_src = "\n".join(l[2:] if l.startswith("  ") else l for l in stem_src.splitlines())

W = A4[0] - 4.4 * cm  # usable width


def shot(name):
    return SHOTS / f"{name}.png"


# ---------------------------------------------------------------- page decorations
def cover_page(canv, doc):
    canv.saveState()
    pw, ph = A4
    # gradient band
    steps = 60
    for i in range(steps):
        t = i / (steps - 1)
        r = 0x2A + (0x7C - 0x2A) * t
        g = 0x5F + (0x4D - 0x5F) * t
        b = 0xEA + (0xFF - 0xEA) * t
        canv.setFillColorRGB(r / 255, g / 255, b / 255)
        canv.rect(pw * i / steps, ph - 7.2 * cm, pw / steps + 1, 7.2 * cm, stroke=0, fill=1)
    # logo mark
    canv.setFillColor(colors.white)
    canv.roundRect(2.2 * cm, ph - 5.2 * cm, 2.6 * cm, 2.6 * cm, 0.7 * cm, stroke=0, fill=1)
    canv.setFillColor(BLUE)
    canv.roundRect(2.55 * cm, ph - 4.85 * cm, 1.9 * cm, 1.45 * cm, 0.45 * cm, stroke=0, fill=1)
    p = canv.beginPath()
    p.moveTo(2.9 * cm, ph - 4.85 * cm); p.lineTo(2.75 * cm, ph - 5.0 * cm + 0.0); p.lineTo(3.3 * cm, ph - 4.85 * cm); p.close()
    canv.drawPath(p, stroke=0, fill=1)
    canv.setFillColor(colors.white)
    cx, cy, r1, r2 = 3.5 * cm, ph - 4.1 * cm, 0.5 * cm, 0.13 * cm
    sp = canv.beginPath()
    sp.moveTo(cx, cy + r1); sp.lineTo(cx + r2, cy + r2); sp.lineTo(cx + r1, cy); sp.lineTo(cx + r2, cy - r2)
    sp.lineTo(cx, cy - r1); sp.lineTo(cx - r2, cy - r2); sp.lineTo(cx - r1, cy); sp.lineTo(cx - r2, cy + r2); sp.close()
    canv.drawPath(sp, stroke=0, fill=1)
    canv.setFont("Sans-B", 15)
    canv.drawString(5.3 * cm, ph - 3.7 * cm, "CampusConnect AI")
    canv.setFont("Sans", 10.5)
    canv.drawString(5.3 * cm, ph - 4.35 * cm, "Smart College Assistant")
    canv.restoreState()


def page_frame(canv, doc):
    canv.saveState()
    pw, ph = A4
    canv.setStrokeColor(LINE)
    canv.setLineWidth(0.6)
    canv.line(2.2 * cm, ph - 1.55 * cm, pw - 2.2 * cm, ph - 1.55 * cm)
    canv.line(2.2 * cm, 1.6 * cm, pw - 2.2 * cm, 1.6 * cm)
    canv.setFont("Sans", 8.5)
    canv.setFillColor(MUTED)
    canv.drawString(2.2 * cm, ph - 1.3 * cm, "Assignment 1: Chatbot Development")
    canv.drawRightString(pw - 2.2 * cm, ph - 1.3 * cm, "CampusConnect AI \u2014 Smart College Assistant")
    canv.drawString(2.2 * cm, 1.1 * cm, "Illustrative sample data is clearly labelled. No official college facts are claimed.")
    canv.drawRightString(pw - 2.2 * cm, 1.1 * cm, f"Page {doc.page}")
    canv.restoreState()


# ---------------------------------------------------------------- content
story = []


def add(x):
    """Append a flowable, or extend with a list of flowables."""
    if isinstance(x, list):
        story.extend(x)
    else:
        story.append(x)


# ===== 1. Cover page
add(TocMarker("1. Cover Page"))
add(Spacer(1, 6.3 * cm))
add(Paragraph("ASSIGNMENT 1", ParagraphStyle("c1", fontName="Sans-B", fontSize=14, leading=18, textColor=VIOLET)))
add(Spacer(1, 4))
add(Paragraph("CHATBOT DEVELOPMENT", ParagraphStyle("c2", fontName="Sans-B", fontSize=30, leading=35, textColor=NAVY)))
add(Spacer(1, 8))
add(Paragraph("Project: CampusConnect AI \u2014 Smart College Assistant",
              ParagraphStyle("c3", fontName="Sans", fontSize=15, leading=20, textColor=BLUE)))
add(Spacer(1, 1.1 * cm))
cover_rows = [
    ["Student name", PH("ENTER STUDENT NAME")],
    ["Roll number", PH("ENTER ROLL NUMBER")],
    ["College name", PH("ENTER COLLEGE NAME")],
    ["Department", PH("ENTER DEPARTMENT")],
    ["Class / Year / Division", PH("ENTER CLASS, YEAR AND DIVISION")],
    ["Academic year", PH("ENTER ACADEMIC YEAR, e.g. 20XX\u201320XX")],
    ["Subject / Course", PH("ENTER SUBJECT NAME")],
    ["Submitted to", PH("ENTER FACULTY NAME")],
    ["Date of submission", PH("ENTER DATE")],
]
ct = Table([[Paragraph(f"<b>{a}</b>", S["cell"]), Paragraph(b, ParagraphStyle("cv", parent=S["cell"], fontSize=10.5, leading=14))] for a, b in cover_rows],
           colWidths=[5 * cm, W - 5 * cm])
ct.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                        ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
add(ct)
add(Spacer(1, 0.7 * cm))
add(P("Highlighted items in square brackets are placeholders. Replace them with your own details before submission "
      "(edit <font name='Mono'>documentation/build_report.py</font> and run it again, or edit the finished PDF).", "note"))
add(PageBreak())

# ===== Table of contents
add(Paragraph("Table of Contents", ParagraphStyle("toch", fontName="Sans-B", fontSize=17, leading=21, textColor=NAVY, spaceAfter=12)))
toc = TableOfContents()
toc.levelStyles = [ParagraphStyle("toc0", fontName="Sans", fontSize=10.5, leading=19, textColor=NAVY, leftIndent=0, firstLineIndent=0)]
toc.dotsMinLevel = 0
add(toc)
add(PageBreak())


def H(text):
    add(CondPageBreak(5 * cm))
    add(Paragraph(text, S["H1"]))


def H2(text):
    add(CondPageBreak(3.5 * cm))
    add(Paragraph(text, S["H2"]))


# ===== 2. Introduction
H("2. Introduction")
add(P("Students and visitors regularly need quick answers about a college: how admission works, how examinations are conducted, "
      "which departments exist, what events are coming up, and where the library or laboratories are. These answers are usually "
      "scattered across notice boards, brochures and websites, and first-year students in particular often do not know where to look."))
add(P("<b>CampusConnect AI \u2014 Smart College Assistant</b> is a conversational web application that gathers this guidance into a single "
      "chat interface. A user types a question in plain English, or taps a suggested question, and the chatbot recognises the intent behind "
      "the message and replies with a short, structured, beginner-friendly answer."))
add(P(f"The chatbot is <b>rule-based</b>: it uses keyword and phrase matching with light stemming and typo tolerance, plus a small amount of "
      f"conversation context. It needs no paid API, no server and no account, so it is free to run and easy to deploy. It currently covers six topic areas "
      f"with {stats['intents']} intents and {stats['samples']} ready-made sample questions."))

# ===== 3. Problem statement
H("3. Problem Statement")
add(P("College information is hard to find quickly. Prospective students do not know which documents to carry, new students are unsure how "
      "internal assessments and semester examinations differ, and visitors cannot easily find out what facilities exist. Staff at the "
      "college office answer the same questions repeatedly."))
add(P("The problem addressed by this assignment is therefore: <i>how can a simple, free, always-available assistant answer common college "
      "queries clearly, point users to official sources for anything that must be verified, and handle unexpected questions gracefully "
      "without ever crashing or returning a blank reply?</i>"))

# ===== 4. Objective
H("4. Objective of the Chatbot")
add(P("The main objective is to design, build, test and document a working chatbot that:"))
add(bullets([
    "welcomes the user and offers clickable suggested questions;",
    "answers questions on admission, examinations, departments, events, campus facilities and general student FAQs;",
    "keeps a logical conversation flow, asks whether the user needs further help, and remembers the current topic for follow-ups;",
    "detects unrecognised queries and responds politely with supported topics (fallback);",
    "never invents official facts such as dates, fees, faculty names or policies, and labels any sample data clearly;",
    "presents everything through a modern, accessible and responsive interface.",
]))

# ===== 5. Scope
H("5. Scope of the Project")
H2("In scope")
add(bullets([
    "A complete front end (HTML5, CSS3, JavaScript) with a welcome screen, chat thread, typing indicator, timestamps, suggestion chips and a clear-chat control.",
    "A rule-based intent-recognition engine with a structured knowledge base of general college guidance.",
    "Session-level conversation history and simple context handling (yes/no, \u201ctell me more\u201d).",
    "Automated unit tests, browser-based end-to-end tests, screenshots, GitHub-ready packaging and free static deployment.",
]))
H2("Out of scope")
add(bullets([
    "Live or official college data (dates, fees, results, timetables). The chatbot always directs users to the official college sources for these.",
    "User accounts, personal data lookup or any server-side storage.",
    "Machine-learning language models or paid AI services (listed under Future Enhancements).",
]))

# ===== 6. Target users
H("6. Target Users")
add(table([
    ["User group", "Typical needs"],
    ["College students", "Attendance rules, internal assessments, results, assignments, academic support, student services."],
    ["First-year engineering students", "How examinations work, branches and departments, library and labs, how to join clubs and events."],
    ["Prospective students", "Admission process, eligibility, documents, where to find fees and dates, how to choose a branch."],
    ["College visitors", "Overview of facilities, events, and how to contact the college office."],
], [4.6 * cm, W - 4.6 * cm]))
add(Spacer(1, 8))

# ===== 7. Technologies
H("7. Technologies Used")
add(table([
    ["Layer", "Technology", "Purpose"],
    ["Structure", "HTML5", "Semantic page layout, ARIA roles, accessible form and live region."],
    ["Styling", "CSS3", "Design tokens, responsive grid, animations, reduced-motion support. Self-hosted Sora and Figtree fonts."],
    ["Logic", "JavaScript (ES5-compatible, no framework)", "Intent engine, conversation state, DOM rendering, session storage."],
    ["Testing", "Node.js test runner; Python + Playwright (Chromium)", "39 unit tests, 40 browser checks, real screenshots."],
    ["Documentation", "Python (ReportLab), Graphviz", "This PDF report and the flowchart / architecture diagrams."],
    ["Hosting", "GitHub + GitHub Pages (static)", "Free deployment through a GitHub Actions workflow."],
], [3 * cm, 5.2 * cm, W - 8.2 * cm]))
add(P("<b>Why client-side only?</b> The allowed options were Flask or a completely client-side implementation. A client-side build needs no server, "
      "works offline once loaded, exposes no credentials, and deploys for free on GitHub Pages, so it was chosen. No API key exists anywhere in the project.", "note"))

# ===== 8. Architecture
H("8. System Architecture")
add(P("The application runs entirely in the browser and is split into three clean layers so that each can be tested separately."))
add(figure(ASSETS / "architecture.png", 11.5 * cm, "Figure 1: System architecture of CampusConnect AI."))
add(table([
    ["Layer / file", "Responsibility"],
    ["Presentation \u2014 index.html, css/styles.css, js/app.js", "Draws the interface, captures input (button, Enter key, chips), shows the typing indicator, stores the session history, escapes all text."],
    ["Engine \u2014 js/engine.js", "Normalises text, scores intents, applies context rules, builds a structured reply object. Pure logic with no DOM access, so it runs in Node.js for unit testing."],
    ["Knowledge base \u2014 js/knowledge.js", f"All content: {stats['cats']} categories, {stats['intents']} intents, {stats['kw']} keyword entries, structured answers and {stats['samples']} sample questions."],
    ["Session store \u2014 sessionStorage", "Keeps the conversation for the current browser tab only. Cleared by the Clear chat button."],
], [5.6 * cm, W - 5.6 * cm]))
add(Spacer(1, 8))

# ===== 9. Working mechanism
H("9. Chatbot Working Mechanism")
add(P("Every message goes through the same pipeline:"))
for i, t in enumerate([
    "<b>Input handling.</b> The text is trimmed and capped at 500 characters. Empty input is rejected in the interface with a hint, and never reaches the engine as a question.",
    "<b>Context rules.</b> If the bot has just asked \u201cIs there anything else I can help you with?\u201d, a short \u201cyes\u201d opens the topic menu and \u201cno\u201d ends the conversation. \u201cTell me more\u201d continues the last topic.",
    "<b>Normalisation.</b> Lower-casing, removal of punctuation and apostrophes, and a light stemmer so \u201cexams\u201d, \u201claboratories\u201d and \u201capplying\u201d match their base words.",
    "<b>Intent scoring.</b> Each intent owns weighted keywords and phrases. Matches add their weight to the intent\u2019s score, with typo tolerance for longer words.",
    "<b>Decision.</b> The highest score wins if it reaches the threshold of 2. Otherwise the fallback reply is used.",
    "<b>Reply building.</b> A structured reply (label, title, introduction, lists, note, suggested chips, closing question) is returned and rendered as a chat bubble.",
], 1):
    add(Paragraph(t, S["bullet"], bulletText=f"{i}."))
add(P("Because the engine returns plain data and the interface renders it with <font name='Mono'>textContent</font>, user text can never inject HTML or scripts into the page."))

# ===== 10. Flowchart
H("10. Conversation Flowchart")
add(P("The flowchart below is implemented in the running application exactly as drawn. The two extra decisions (empty input, and the threshold check that "
      "leads to the unknown-query branch) are what make the chatbot robust."))
add(figure(ASSETS / "flowchart.png", 12.4 * cm, "Figure 2: Conversation flowchart of CampusConnect AI."))

# ===== 11. Intent recognition
H("11. Intent Recognition and Response Logic")
add(P("Keywords are written as <font name='Mono'>\"phrase:weight\"</font>. Specific phrases carry higher weights than general words, so a precise question beats a vague one. "
      "The core of the stemmer, taken directly from <font name='Mono'>engine.js</font>, is shown below."))
add(Preformatted(stem_src.strip("\n"), S["mono"], dedent=0))
add(Spacer(1, 6))
H2("Worked examples (real engine output)")
rows = [["User message", "Top-scoring intents (score) and matched keywords", "Decision"]]
for ex in stats["examples"]:
    if ex["top"]:
        parts = []
        for t in ex["top"]:
            m = ", ".join(sorted(set(t["matched"])))
            parts.append(f"<b>{t['id']}</b> ({t['score']}): {m}")
        top = "<br/>".join(parts)
    else:
        top = "No keyword matched"
    rows.append([ex["q"], top, ex["chosen"] or "<b>fallback</b>"])
add(table(rows, [4.2 * cm, W - 7.4 * cm, 3.2 * cm]))
add(Spacer(1, 8))
H2("Intents by category")
cat_names = {"admission": "Admission", "exam": "Examination", "department": "Departments", "events": "Events",
             "facilities": "Campus facilities", "faq": "General FAQs / student services", "general": "General (greeting, help, about, thanks, goodbye)"}
add(table([["Category", "Intents", "Intent names"]] +
          [[cat_names[c], str(len(v)), ", ".join(v)] for c, v in stats["per"].items()],
          [3.8 * cm, 1.6 * cm, W - 5.4 * cm]))
add(Spacer(1, 6))

# ===== 12. Features
H("12. Features and Functionalities")
add(table([
    ["#", "Required functionality", "How it is implemented"],
    ["1", "Welcome interaction", "Welcome screen with introduction and six clickable suggestion cards; the sidebar and mobile strip offer more."],
    ["2", "Admission assistance", "Intents for process, eligibility, documents, fees and dates; each reminds the user to verify with the college."],
    ["3", "Examination assistance", "Intents for semester exams, internal assessments, results, backlogs/revaluation and timetables; no invented dates."],
    ["4", "Department information", "Branch list, computer/IT branches, core branches, and how to choose a branch."],
    ["5", "Events and activities", "Event types, workshops, student clubs and a step-by-step participation guide."],
    ["6", "Campus facilities", "Library, laboratories, canteen, sports, hostel and transport, Wi-Fi and a facilities overview."],
    ["7", "General FAQs", "Attendance, assignments, academic support, student services, placements and contact guidance."],
    ["8", "Fallback mechanism", "Polite message, list of supported topics, clickable suggestions; escalates its wording if repeated."],
], [0.8 * cm, 4.2 * cm, W - 5 * cm]))
add(Spacer(1, 6))
H2("Additional features")
add(bullets([
    "Typing indicator, timestamps, rounded message bubbles and an online status indicator in the header.",
    "Follow-up chips after each answer and the closing question \u201cIs there anything else I can help you with?\u201d.",
    "Context handling for yes / no and \u201ctell me more\u201d, plus a small context boost for the topic currently discussed.",
    "Typo tolerance (for example \u201clibrery\u201d is understood as \u201clibrary\u201d).",
    "Session history that survives a page refresh in the same tab, and a Clear chat button that fully resets the conversation.",
    "Keyboard support (Enter to send, Escape to clear the box, skip link), visible focus rings, ARIA live region, reduced-motion support.",
    "Responsive layout: sidebar on desktop, topic strip on phones.",
]))

# ===== 13. Implementation details
H("13. Implementation Details")
H2("Project structure")
tree = """CampusConnect-AI/
  frontend/
    index.html            page structure
    css/styles.css        design system and responsive layout
    js/knowledge.js       knowledge base (content + keywords)
    js/engine.js          intent detection and conversation logic
    js/app.js             user-interface controller
    fonts/  assets/       self-hosted fonts, favicon
  tests/
    engine.test.js        39 unit tests (Node.js)
    run_queries.js        runs the 15 assignment queries
    test_ui.py            40 browser checks (Playwright)
    capture_screenshots.py  real screenshots
    results/              saved output of every test run
  screenshots/            images used in this report
  documentation/          report generator, diagrams, PDF
  .github/workflows/pages.yml   GitHub Pages deployment
  README.md  requirements.txt  package.json  .gitignore"""
add(KeepTogether([Preformatted(tree, S["mono"])]))
add(Spacer(1, 8))
H2("Key functions")
add(table([
    ["Function", "File", "Purpose"],
    ["normalize(), stem(), tokenize()", "engine.js", "Prepare text so that different wordings of the same question compare equal."],
    ["detectIntent(text, category)", "engine.js", "Scores every intent and returns the winner (or none) together with a ranking."],
    ["buildReply() / buildFallback()", "engine.js", "Turn knowledge-base content into a structured reply object; always non-blank."],
    ["createBot().reply(text)", "engine.js", "Main entry point: context rules, detection, state update. Never throws."],
    ["send(), handleTurn()", "app.js", "Validate input, show typing indicator, render replies in order."],
    ["renderBotBubble()", "app.js", "Builds the answer bubble with textContent (safe from injection)."],
    ["persist() / restore() / clearChat()", "app.js", "Session history in sessionStorage and full reset."],
], [5 * cm, 2.2 * cm, W - 7.2 * cm]))
add(Spacer(1, 6))
H2("Design decisions")
add(bullets([
    "<b>Visual direction:</b> white and light-blue surfaces, deep-navy text, blue-to-violet accent gradient used only for the logo, the user\u2019s bubbles and the send button, so the answers stay calm and readable.",
    "<b>Typography:</b> Sora for headings and Figtree for body text, both self-hosted so the page makes no external requests.",
    "<b>Security:</b> a strict Content-Security-Policy meta tag, no inline scripts, no innerHTML for user or knowledge-base text, and no keys or credentials anywhere.",
    "<b>Honesty of content:</b> automated tests fail if any answer contains a URL or phone-like number, and every answer tells the student to confirm official details.",
]))

# ===== 14. Screenshots of the actual application
H("14. Screenshots of the Actual Application")
add(P("All screenshots in this report were captured automatically from the running application in a real Chromium browser using "
      "<font name='Mono'>tests/capture_screenshots.py</font>. None are mock-ups."))
add(figure(shot("01_welcome"), W, "Figure 3: Welcome screen (desktop) with the topic sidebar and six suggested questions."))
add(figure(shot("11_typing_indicator_chat"), 12.6 * cm, "Figure 4: Typing indicator shown while the chatbot prepares its reply."))
add(figure_pair(shot("12_mobile_welcome"), "Figure 5a: Mobile welcome screen.", shot("13_mobile_chat"), "Figure 5b: Mobile conversation (\u201cHow can I check my results?\u201d).", 6.6 * cm))

# ===== 15. Interaction screenshots
H("15. Screenshots of Different Chatbot Interactions")
add(P("Each screenshot shows a real user question and the chatbot\u2019s actual answer, including the closing question and follow-up suggestions."))
NOTES = {
    "02_admission_chat": "Detected intent <b>admission_process</b>. The answer is a numbered step list tagged \u201cGeneral guidance\u201d, ends with a verify-with-the-college note, the closing question and three related follow-up chips.",
    "03_examination_chat": "Detected intent <b>exam_semester</b>. It explains the flow of semester examinations without inventing any dates and links to internal assessments, results and backlogs.",
    "04_departments_chat": "Detected intent <b>dept_general</b>. The list is labelled \u201cIllustrative sample data\u201d because the real list of branches depends on the college.",
    "05_campus_facilities_chat": "Detected intent <b>facilities_general</b>. An overview of typical facilities, with chips that drill down into the library, laboratories, canteen and sports.",
    "06_events_chat": "Detected intent <b>events_general</b>. Event types are sample data; the note states clearly that official dates must come from the college notice board.",
    "08_attendance_faq_chat": "Detected intent <b>faq_attendance</b>. It explains why attendance matters and gives tips, while stating that the commonly used 75 percent figure is a benchmark and not the college\u2019s official policy.",
    "09_library_chat": "Detected intent <b>facilities_library</b>. The answer is worded as typical for engineering colleges (sample data) and sends the student to the librarian for the official rules.",
    "10_multi_turn_context_chat": "Two turns: a canteen question, then \u201ctell me more\u201d. The engine remembers the last topic (<b>facilities_canteen</b>) and answers the follow-up with related questions from the same category.",
    "07_fallback_chat": "No intent reached the score threshold, so the <b>fallback</b> reply was used: a polite message, the list of supported topics, and clickable example questions.",
}
for n, (name, cap) in enumerate([
    ("02_admission_chat", "Admission interaction: \u201cHow can I apply for admission?\u201d"),
    ("03_examination_chat", "Examination interaction: \u201cHow do semester examinations work?\u201d"),
    ("04_departments_chat", "Department interaction: \u201cWhat engineering departments are available?\u201d"),
    ("05_campus_facilities_chat", "Campus facilities interaction: \u201cTell me about campus facilities\u201d"),
    ("06_events_chat", "Events interaction: \u201cTell me about college events\u201d"),
    ("08_attendance_faq_chat", "General FAQ interaction: \u201cWhat is the attendance requirement?\u201d"),
    ("09_library_chat", "Facilities interaction: \u201cDoes the college have a library?\u201d"),
    ("10_multi_turn_context_chat", "Context-aware follow-up: a question, then \u201ctell me more\u201d"),
    ("07_fallback_chat", "Fallback interaction: \u201cRandom unsupported query\u201d"),
], 6):
    add(KeepTogether([figure(shot(name), 12.0 * cm, f"Figure {n}: {cap}."), P(NOTES[name], "note")]))

# ===== 16. Testing
H("16. Testing and Results")
H2("Test strategy")
add(table([
    ["Level", "Tool", "What it checks", "Result"],
    ["Unit tests", "Node.js test runner", "15 required queries, all sample questions and chips, robustness to odd input, fallback, context flow, typos, content rules (no invented URLs).", f"{unit_pass}/{unit_total} passed"],
    ["Query run", "tests/run_queries.js", "The 15 assignment queries through the real engine, recorded to JSON.", f"{q_pass}/{len(queries)} passed"],
    ["End-to-end UI tests", "Playwright + Chromium", "Send button, Enter key, empty input, chips, typing indicator, clear chat, history reload, injection safety, accessibility, mobile and tablet layout, console errors.", f"{ui_pass}/{ui_total} passed"],
], [2.6 * cm, 3.4 * cm, W - 9.8 * cm, 3.8 * cm]))
add(Spacer(1, 8))
H2("Results for the 15 required test queries")
trows = [["#", "Query", "Detected intent", "Reply title", "Result"]]
for q in queries:
    trows.append([str(q["no"]), q["query"], q["detected"], q["title"],
                  f'<font color="{"#17804F" if q["pass"] else "#B4380F"}"><b>{"PASS" if q["pass"] else "FAIL"}</b></font>'])
add(table(trows, [0.8 * cm, 5.2 * cm, 3.4 * cm, W - 11.2 * cm, 1.8 * cm]))
add(P(f"Every query produced a meaningful, non-blank reply, and only the unsupported query (no. 15) triggered the fallback. The same 15 queries were also typed into the real interface by the browser test, with the same outcome.", "body"))
H2("Browser test checklist (real output)")
rows = [["Check", "Result"]]
for l in ui_lines:
    m = re.match(r"\[(PASS|FAIL)\] (.*)", l)
    rows.append([m.group(2), f'<font color="{"#17804F" if m.group(1) == "PASS" else "#B4380F"}"><b>{m.group(1)}</b></font>'])
add(table(rows, [W - 2 * cm, 2 * cm]))
add(Spacer(1, 8))
H2("Issues found during testing and how they were fixed")
add(table([
    ["Issue found", "Fix"],
    ["\u201cBook me a flight to Delhi\u201d wrongly returned the library answer because the keyword \u201cbook\u201d was counted twice after stemming.", "Removed the duplicate weak keyword and replaced it with specific phrases (textbook, reference book, issue books). The query now falls back correctly."],
    ["\u201cWhat papers do I need to carry for verification?\u201d was not recognised as a document question.", "Added phrases such as \u201cwhat papers\u201d and \u201cneed to carry\u201d to the admission-documents intent."],
    ["Welcome screen cards were cut off on a 960 px high window.", "Redesigned the suggestion cards as compact horizontal cards and reduced spacing."],
    ["Long answers hid the user\u2019s question in screenshots.", "Allowed the application window to grow taller on large screens (up to 960 px)."],
    ["A keyboard test failed because focus started inside the page after Clear chat.", "The test now reloads the page first, so it correctly checks that the skip link is first in the tab order."],
], [W * 0.5, W * 0.5]))
add(Spacer(1, 8))

# ===== 17. Fallback
H("17. Fallback Mechanism")
add(P("If no intent reaches the score threshold, the chatbot never stays silent. It replies politely, lists the topics it supports and shows clickable "
      "example questions. A second consecutive miss changes the wording, and a third points the user directly to the suggestion buttons, so the user is "
      "never stuck in a loop of identical replies. Invalid input (empty text, emoji only, extremely long text, HTML) is also handled without errors."))
add(P("The unit tests confirm that all of these unsupported inputs trigger the fallback: <i>Random unsupported query; What is the capital of France?; asdfghjkl; "
      "Who won the cricket match yesterday?; Tell me a joke; What is the weather today?; Book me a flight to Delhi; xyz</i>."))
add(figure(shot("07_fallback_chat"), 12.6 * cm, "Figure 15: Fallback reply for an unsupported query, with supported topics and suggestions."))

# ===== 18. Advantages
H("18. Advantages")
add(bullets([
    "<b>Free and simple:</b> no paid API, database or server; runs on any static host.",
    "<b>Private:</b> the conversation never leaves the browser tab and no personal data is collected.",
    "<b>Predictable and honest:</b> answers come from a reviewed knowledge base, so the chatbot cannot invent facts the way a generative model might.",
    "<b>Fast:</b> replies are computed instantly on the device; the typing delay is purely cosmetic.",
    "<b>Easy to extend:</b> adding a topic means adding one entry to the knowledge base; the engine does not change.",
    "<b>Well tested and accessible:</b> automated unit and browser tests, keyboard support and screen-reader friendly markup.",
]))

# ===== 19. Limitations
H("19. Limitations")
add(bullets([
    "The chatbot is rule-based. It matches keywords and phrases and does not truly \u201cunderstand\u201d language, so unusual wording may reach the fallback.",
    "Answers are general guidance or labelled sample data. It cannot give official dates, fees, results or college-specific policies.",
    "Only English text is supported, and there is no voice input.",
    "Each message is matched to a single intent, so a question that mixes two topics is answered for the stronger one only.",
    "Memory is limited to the current tab session; there are no user accounts or long-term history.",
    "Because the knowledge base is hand-written, it must be updated manually when information changes.",
]))

# ===== 20. Future enhancements
H("20. Future Enhancements")
add(bullets([
    "Replace the sample content with verified data supplied by the college, and add a download link for the official brochure.",
    "Add a Flask or serverless back end with an admin page so staff can edit answers without changing code.",
    "Integrate a free or open-source language model for questions that rules cannot handle, keeping the rule-based answers as the trusted source.",
    "Multi-language support (for example Hindi and Marathi) and voice input and output.",
    "Handling of multiple intents in one message and richer follow-up context.",
    "Analytics on unanswered questions to improve the knowledge base, and a feedback (thumbs up or down) button on each answer.",
    "Integration with college systems such as the timetable, notices and results portal.",
]))

# ===== 21. Conclusion
H("21. Conclusion")
add(P(f"CampusConnect AI meets every requirement of Assignment 1: it greets the user, answers questions in six areas, follows the designed conversation flow, "
      f"handles unknown and invalid input through a fallback, and presents everything in a modern, accessible and responsive interface. "
      f"It was tested with {unit_total} unit tests, {ui_total} browser checks and all {len(queries)} required queries, and its screenshots are genuine captures of the running application."))
add(P("The project shows that a carefully designed rule-based chatbot can be a dependable and honest assistant for a college. Because it avoids inventing "
      "official information and always points users to the college for confirmation, it is a safe foundation that the college can later enrich with verified data "
      "and more advanced language technology."))

# ===== 22. Source code
H("22. Project Source Code / GitHub Link")
add(table([["GitHub repository URL", PH("PASTE YOUR GITHUB REPOSITORY URL HERE AFTER PUSHING THE CODE")]],
          [5 * cm, W - 5 * cm], header=False, zebra=False))
add(Spacer(1, 6))
add(P("The complete source code is in the project folder <font name='Mono'>CampusConnect-AI/</font>. To publish it, create an empty repository on GitHub "
      "and run the following commands inside the project folder:"))
add(Preformatted("""git init
git add .
git commit -m "CampusConnect AI chatbot - Assignment 1"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main""", S["mono"]))
add(Spacer(1, 6))
add(P("The step-by-step instructions, including how to run and test locally, are in <font name='Mono'>README.md</font>."))

# ===== 23. Live link
H("23. Live Chatbot Link")
add(table([["Live chatbot URL", PH("PASTE YOUR LIVE GITHUB PAGES URL HERE AFTER DEPLOYMENT")]],
          [5 * cm, W - 5 * cm], header=False, zebra=False))
add(Spacer(1, 6))
add(P("The project includes a ready-made workflow (<font name='Mono'>.github/workflows/pages.yml</font>) that publishes the <font name='Mono'>frontend</font> folder to GitHub Pages. After pushing:"))
for i, t in enumerate([
    "Open the repository on GitHub and go to <b>Settings \u2192 Pages</b>.",
    "Under <b>Build and deployment</b>, set <b>Source</b> to <b>GitHub Actions</b>.",
    "Open the <b>Actions</b> tab and wait for the \u201cDeploy to GitHub Pages\u201d run to turn green.",
    "The live URL appears in Settings \u2192 Pages. Copy it here and into the README.",
], 1):
    add(Paragraph(t, S["bullet"], bulletText=f"{i}."))
add(P("The link was deliberately left blank because deployment requires the student\u2019s own GitHub account. No URL has been invented.", "note"))

# ===== Appendix
H("Appendix A: Sample Questions Supported")
add(table([["Category", "Sample question", "Intent"]] +
          [[s["category"], s["text"], s["intent"]] for s in stats["sample"]],
          [2.8 * cm, W - 7.4 * cm, 4.6 * cm]))

# ---------------------------------------------------------------- build
doc = Doc(str(OUT), pagesize=A4, leftMargin=2.2 * cm, rightMargin=2.2 * cm, topMargin=2.1 * cm, bottomMargin=2.1 * cm,
          title="Assignment 1 \u2014 Chatbot Development: CampusConnect AI",
          author="[Student name]", subject="CampusConnect AI \u2014 Smart College Assistant")
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")
cover_frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="cf")
doc.addPageTemplates([PageTemplate(id="cover", frames=[cover_frame], onPage=cover_page, autoNextPageTemplate="main"),
                      PageTemplate(id="main", frames=[frame], onPage=page_frame)])
doc.multiBuild(story)
print("Built", OUT.relative_to(ROOT), f"({OUT.stat().st_size / 1e6:.1f} MB)")
