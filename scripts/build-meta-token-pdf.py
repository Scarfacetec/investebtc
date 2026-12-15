"""Build the downloadable PDF from the React guide export, without account data.

Run export-meta-token-guide.mjs first, then this script with Python/reportlab.
The generated PDF is a static site asset; production needs no Python or PDF API.
"""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import CondPageBreak, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "tmp/pdfs/meta-token-guide.html"
OUTPUT = ROOT / "output/pdf/guia-tokens-facebook-instagram.pdf"
PUBLIC = ROOT / "public/downloads/guia-tokens-facebook-instagram.pdf"


@dataclass
class Node:
    tag: str
    attrs: dict = field(default_factory=dict)
    children: list = field(default_factory=list)

    def text(self):
        if self.attrs.get("data-pdf-exclude") or self.tag == "svg":
            return ""
        return " ".join(child.text() if isinstance(child, Node) else child for child in self.children)


class GuideParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root")
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, dict(attrs))
        self.stack[-1].children.append(node)
        if tag not in {"br", "img", "hr", "input", "meta", "link", "path"}:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, dict(attrs)))

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                self.stack = self.stack[:index]
                break

    def handle_data(self, text):
        self.stack[-1].children.append(text)


def walk(node):
    yield node
    for child in node.children:
        if isinstance(child, Node):
            yield from walk(child)


def register_fonts():
    choices = [
        (Path("C:/Windows/Fonts/arial.ttf"), Path("C:/Windows/Fonts/arialbd.ttf")),
        (Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"), Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")),
    ]
    regular, bold = next(pair for pair in choices if all(path.exists() for path in pair))
    pdfmetrics.registerFont(TTFont("Guide", str(regular)))
    pdfmetrics.registerFont(TTFont("GuideBold", str(bold)))
    pdfmetrics.registerFontFamily("Guide", normal="Guide", bold="GuideBold", italic="Guide", boldItalic="GuideBold")


register_fonts()
NAVY, ORANGE = colors.HexColor("#071525"), colors.HexColor("#f58a17")
BODY = ParagraphStyle("Body", fontName="Guide", fontSize=10.1, leading=14.2, spaceAfter=7, textColor=NAVY, splitLongWords=True)
SMALL = ParagraphStyle("Small", parent=BODY, fontSize=8.4, leading=11.7, textColor=colors.HexColor("#526071"))
TITLE = ParagraphStyle("Title", parent=BODY, fontName="GuideBold", fontSize=22, leading=27, spaceAfter=10, keepWithNext=True)
HEADING = ParagraphStyle("Heading", parent=BODY, fontName="GuideBold", fontSize=13.3, leading=17.5, spaceBefore=15, spaceAfter=8, keepWithNext=True)
TERM = ParagraphStyle("Term", parent=BODY, fontName="GuideBold", spaceBefore=5, spaceAfter=3, keepWithNext=True)
CODE = ParagraphStyle("Code", parent=BODY, fontName="Courier", fontSize=8.7, leading=12, backColor=colors.HexColor("#f1f4f7"), borderPadding=7, spaceBefore=5, spaceAfter=11)
CELL = ParagraphStyle("Cell", parent=BODY, fontSize=8.7, leading=12, spaceAfter=0)
CELL_HEADER = ParagraphStyle("CellHeader", parent=CELL, fontName="GuideBold", textColor=colors.white)
WIDTH = A4[0] - 36 * mm


def inline(node):
    if isinstance(node, str):
        return escape(node)
    if node.attrs.get("data-pdf-exclude") or node.tag == "svg":
        return ""
    value = "".join(inline(child) for child in node.children)
    if node.tag in {"strong", "b"}:
        return f"<b>{value}</b>"
    if node.tag == "code":
        return f'<font name="Courier" size="8.5">{value}</font>'
    if node.tag == "a":
        return f'<link href="{escape(node.attrs["href"], quote=True)}" color="#a94b00"><u>{value}</u></link>'
    if node.tag == "br":
        return "<br/>"
    return value


def block_node(node):
    return isinstance(node, Node) and (node.tag in {"section", "header", "div", "p", "h2", "h3", "ol", "table", "dl", "dt", "dd"}
        or node.tag == "code" and "block" in node.attrs.get("class", ""))


def blocks(children):
    result, pending = [], []

    def flush():
        text = "".join(pending).strip()
        if text:
            result.append(Paragraph(text, BODY))
        pending.clear()

    for child in children:
        if block_node(child):
            flush()
            result.extend(flow(child))
        else:
            pending.append(inline(child))
    flush()
    return result


def flow(node):
    if node.attrs.get("data-pdf-exclude"):
        return []
    if node.tag in {"h2", "h3", "p", "dt", "dd", "code"}:
        style = {"h2": TITLE, "h3": HEADING, "dt": TERM, "code": CODE}.get(node.tag, SMALL if "text-xs" in node.attrs.get("class", "") else BODY)
        paragraph = Paragraph("".join(inline(child) for child in node.children), style)
        return [CondPageBreak(90), paragraph] if node.tag == "h3" else [paragraph]
    if node.tag == "ol":
        items = []
        for child in node.children:
            if not isinstance(child, Node) or child.tag != "li":
                continue
            parts = blocks(child.children)
            if any(isinstance(item, Node) and item.tag == "code" and "block" in item.attrs.get("class", "") for item in child.children):
                # One short table row keeps the instruction with its query.
                # KeepTogether inside ListFlowable can emit invalid frame breaks.
                group = Table([[parts]], colWidths=[WIDTH - 30])
                group.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
                parts = [group]
            items.append(ListItem(parts, leftIndent=0))
        return [ListFlowable(items, bulletType="1", start=int(node.attrs.get("start", "1")), leftIndent=18, bulletFontName="Guide", bulletFontSize=10.1, spaceAfter=7)]
    if node.tag == "table":
        captions = [Paragraph(inline(child), TERM) for child in node.children if isinstance(child, Node) and child.tag == "caption"]
        rows = [[Paragraph(inline(cell), CELL_HEADER if cell.tag == "th" else CELL) for cell in tr.children if isinstance(cell, Node) and cell.tag in {"td", "th"}] for tr in walk(node) if tr.tag == "tr"]
        table = Table(rows, colWidths=[WIDTH * .43, WIDTH * .17, WIDTH * .4], repeatRows=1, hAlign="LEFT")
        table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), NAVY), ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f1f4f7"), colors.white]), ("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8), ("LINEBELOW", (0, 0), (-1, 0), 2, ORANGE)]))
        return [*captions, table, Spacer(1, 10)]
    return blocks(node.children)


def main():
    parser = GuideParser()
    parser.feed(SOURCE.read_text(encoding="utf8"))
    source_text = parser.root.text()
    reviewed = re.search(r"conferida em (\d{2}/\d{2}/\d{4})", source_text).group(1)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=25*mm, bottomMargin=20*mm,
        title="Guia de tokens do Facebook e Instagram", author="InvesteBTC", subject=f"Guia administrativo - Revisão {reviewed}")

    def page_frame(canvas, _document):
        canvas.saveState()
        canvas.setFillColor(NAVY)
        canvas.rect(0, A4[1]-17*mm, A4[0], 17*mm, fill=1, stroke=0)
        canvas.setFont("GuideBold", 12)
        canvas.setFillColor(colors.white)
        canvas.drawString(18*mm, A4[1]-11*mm, "InvesteBTC")
        canvas.setFont("Guide", 9)
        canvas.drawRightString(A4[0]-18*mm, A4[1]-11*mm, "Publicação nas redes")
        canvas.setStrokeColor(ORANGE)
        canvas.setLineWidth(2)
        canvas.line(0, A4[1]-17*mm, A4[0], A4[1]-17*mm)
        canvas.setFont("Guide", 8)
        canvas.setFillColor(colors.HexColor("#526071"))
        canvas.drawString(18*mm, 11*mm, f"investebtc.com.br  |  Revisão: {reviewed}")
        canvas.drawRightString(A4[0]-18*mm, 11*mm, f"Página {canvas.getPageNumber()}")
        canvas.restoreState()

    story = blocks(parser.root.children)
    story.append(Paragraph("Links oficiais da Meta", HEADING))
    links = {}
    for node in walk(parser.root):
        if node.tag == "a" and not node.attrs.get("data-pdf-exclude"):
            links.setdefault(node.attrs["href"], node.text())
    for number, (url, label) in enumerate(links.items(), 1):
        story.append(Paragraph(f'<b>{number}. {escape(label)}</b><br/><link href="{escape(url)}" color="#a94b00">{escape(url)}</link>', SMALL))
    doc.build(story, onFirstPage=page_frame, onLaterPages=page_frame)

    reader = PdfReader(str(OUTPUT))
    text = " ".join(page.extract_text() for page in reader.pages)
    words = lambda value: Counter(re.findall(r"\w+", value.lower()))
    missing = words(source_text) - words(text)
    assert not missing, f"Guide text missing from PDF: {missing}"
    assert "Baixar passo a passo em PDF" not in text
    assert "instagram_content_publish" in text
    annotations = [annotation.get_object() for page in reader.pages for annotation in page.get("/Annots", [])]
    assert any(item.get("/A", {}).get("/URI", "").startswith("https://developers.facebook.com/") for item in annotations)
    PUBLIC.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(OUTPUT, PUBLIC)
    print(f"PDF generated and text checked: {len(reader.pages)} pages, {OUTPUT.stat().st_size} bytes; official links retained.")


if __name__ == "__main__":
    main()
