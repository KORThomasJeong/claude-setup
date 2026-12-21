"""cslide — 컨설팅 슬라이드 규준(04-design-standard.md)대로 편집 가능한 pptx를 만드는 도우미.

좌표와 글자 크기는 모두 1920x1080 캔버스의 px로 넘긴다. 내부에서 px/2 = pt로 바꾼다.
주인공 색은 테마 accent1에 연결되므로, 만든 뒤에도 PowerPoint의 [디자인 > 색]에서
accent1 하나만 바꾸면 전 페이지가 따라온다.

    from cslide import Deck
    d = Deck(main="1976D2", font="Malgun Gothic")
    s = d.slide(section, head, chart_title)       # 섹션명·헤드·도표 제목을 규정 위치에
    d.title_y(s)                                   # 도표 제목 y (그림이 2개면 각각 d.chart_title로)
    d.text(s, x, y, w, h, "글", size=20, bold=False, color="text", align="l", anchor="t", wrap=True)
    d.rect(s, x, y, w, h, fill="g2", line=None, dash=None, text=None, ...)
    d.line(s, x1, y1, x2, y2, color="rule", width=2, dash=None|"dash"|"dot", arrow=False)
    d.table(s, x, y, col_w=[...], rows=[[...], ...], header=True, row_h=None, size=20)
    d.columns(s, x, y, w, h, labels, values, colors=None, vmax=None, fmt="{:,}")
    d.issue_box(s, "~의 가부")                     # 결정을 요구하는 페이지만
    d.footer(s, note="주: …", source="출처: …", label="형02")
    d.save("deck.pptx")

색 이름: main(=accent1) g1 g2 g3(계조, 흰색 28/52/75% 혼합) panel rule text note white accent
또는 "RRGGBB" 16진.
"""
from __future__ import annotations

import re
import zipfile
import shutil
import os
import tempfile

from pptx import Presentation
from pptx.util import Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.dml import MSO_THEME_COLOR, MSO_LINE_DASH_STYLE
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.oxml.ns import qn

# ---- 규준 (px) ----
W, H = 1920, 1080
ML, MR, MT, MB = 86, 86, 62, 62
Y_SECTION, Y_HEAD, Y_TITLE = 69, 131, 236
Y_NOTE, Y_SOURCE = 993, 1031
BODY_BOTTOM = Y_NOTE - 20
FIXED = {
    "panel": "EEF3F6", "rule": "D9DEE3", "text": "222222", "note": "6B7C85",
    "white": "FFFFFF", "accent": "D97706",
}
TINT = {"g1": 0.28, "g2": 0.52, "g3": 0.75}


def px(v: float) -> Emu:
    return Pt(v / 2)


def disp_width(s: str) -> float:
    """표시 폭: 전각(한글·한자·가나·전각기호)=1, 반각=0.5"""
    w = 0.0
    for ch in s:
        o = ord(ch)
        if (0x1100 <= o <= 0x11FF or 0x2E80 <= o <= 0x9FFF or 0xAC00 <= o <= 0xD7AF
                or 0xF900 <= o <= 0xFAFF or 0xFF00 <= o <= 0xFF60 or 0x3000 <= o <= 0x303F
                or o in (0x25B2, 0x25A0, 0x27A2, 0x2192, 0x2190)):
            w += 1
        else:
            w += 0.5
    return w


class Deck:
    def __init__(self, main: str = "1976D2", font: str = "Malgun Gothic"):
        self.main = main.lstrip("#").upper()
        self.font = font
        self.prs = Presentation()
        self.prs.slide_width = Emu(12192000)   # 13.333in = 960pt = 1920px/2
        self.prs.slide_height = Emu(6858000)   # 7.5in = 540pt
        self._blank = self.prs.slide_layouts[6]
        self._n = 0

    # ---------- 색 ----------
    def _apply_color(self, color_fmt, color):
        if color in ("main",) or color in TINT:
            color_fmt.theme_color = MSO_THEME_COLOR.ACCENT_1
            if color in TINT:
                color_fmt.brightness = TINT[color]
        else:
            hexv = FIXED.get(color, color).lstrip("#")
            color_fmt.rgb = RGBColor.from_string(hexv.upper())

    # ---------- 기본 도형 ----------
    def text(self, s, x, y, w, h, text, size=20, bold=False, color="text", align="l",
             anchor="t", wrap=True, line_spacing=None, name=None):
        tb = s.shapes.add_textbox(px(x), px(y), px(w), px(h))
        if name:
            tb.name = name
        self._fill_tf(tb.text_frame, text, size, bold, color, align, anchor, wrap, line_spacing)
        return tb

    def _fill_tf(self, tf, text, size, bold, color, align, anchor, wrap, line_spacing=None):
        tf.word_wrap = wrap
        tf.auto_size = MSO_AUTO_SIZE.NONE
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = {"t": MSO_ANCHOR.TOP, "m": MSO_ANCHOR.MIDDLE, "b": MSO_ANCHOR.BOTTOM}[anchor]
        # text: str (줄바꿈=문단) 또는 [[(글, {옵션}), ...], ...] (문단별 런)
        paras = text if isinstance(text, list) else [[(t, {})] for t in str(text).split("\n")]
        for i, runs in enumerate(paras):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.alignment = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER, "r": PP_ALIGN.RIGHT}[align]
            if line_spacing:
                p.line_spacing = line_spacing
            if isinstance(runs, str):
                runs = [(runs, {})]
            for t, opt in runs:
                r = p.add_run()
                r.text = t
                _set_lang(r, t)
                f = r.font
                f.size = px(opt.get("size", size))
                f.bold = opt.get("bold", bold)
                self._apply_color(f.color, opt.get("color", color))

    def rect(self, s, x, y, w, h, fill=None, line=None, dash=None, line_w=2, text=None,
             size=20, bold=False, color="text", align="c", anchor="m", name=None, pad=None):
        shp = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, px(x), px(y), px(w), px(h))
        if name:
            shp.name = name
        _no_shadow(shp)
        if fill:
            shp.fill.solid()
            self._apply_color(shp.fill.fore_color, fill)
        else:
            shp.fill.background()
        if line:
            shp.line.width = px(line_w)
            self._apply_color(shp.line.color, line)
            if dash:
                shp.line.dash_style = MSO_LINE_DASH_STYLE.DASH if dash == "dash" else MSO_LINE_DASH_STYLE.ROUND_DOT
        else:
            shp.line.fill.background()
        if text is not None:
            self._fill_tf(shp.text_frame, text, size, bold, color, align, anchor, True)
            tf = shp.text_frame
            tf.margin_left = tf.margin_right = px(pad if pad is not None else (8 if align == "c" else 16))
            tf.margin_top = tf.margin_bottom = px(4)
        else:
            shp.text_frame.text = ""
        return shp

    def line(self, s, x1, y1, x2, y2, color="rule", width=2, dash=None, arrow=False):
        c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, px(x1), px(y1), px(x2), px(y2))
        _no_shadow(c)
        c.line.width = px(width)
        self._apply_color(c.line.color, color)
        if dash:
            c.line.dash_style = MSO_LINE_DASH_STYLE.DASH if dash == "dash" else MSO_LINE_DASH_STYLE.ROUND_DOT
        if arrow:
            ln = c.line._get_or_add_ln()
            tail = ln.makeelement(qn("a:tailEnd"), {"type": "triangle", "w": "med", "len": "med"})
            ln.append(tail)
        return c

    # ---------- 페이지 틀 ----------
    def slide(self, section, head, chart_title=None):
        s = self.prs.slides.add_slide(self._blank)
        self._n += 1
        self.text(s, ML, Y_SECTION, W - ML - MR, 30, section, size=28, bold=True, color="main", wrap=False, name="section")
        two = disp_width(head) > 36
        hs = 44 if two else 48
        hh = int(hs * 1.3 * 2) if two else 48
        self.text(s, ML, Y_HEAD, W - ML - MR, hh, head, size=hs, bold=True, color="text", wrap=two, name="head",
                  line_spacing=1.1 if two else None)
        s._cs_title_y = Y_HEAD + hh + 44 if two else Y_TITLE
        if chart_title:
            self.chart_title(s, ML, s._cs_title_y, W - ML - MR, chart_title)
        return s

    def title_y(self, s):
        """도표 제목 y(px). 헤드가 2줄이면 아래로 밀린다"""
        return s._cs_title_y

    def body_top(self, s):
        """도표 제목 아래 본체 시작 y(px)"""
        return s._cs_title_y + 24 + 20

    def chart_title(self, s, x, y, w, text):
        return self.text(s, x, y, w, 26, text, size=24, bold=True, wrap=False, name="chart_title")

    def footer(self, s, note=None, source=None, label=None):
        if note:
            self.text(s, ML, Y_NOTE, W - ML - MR, 20, note, size=18, color="note", wrap=False, name="note")
        if source:
            self.text(s, ML, Y_SOURCE, 1500, 22, source, size=20, color="note", wrap=False, name="source")
        lab = label if label is not None else f"{self._n}"
        self.text(s, W - MR - 200, Y_SOURCE, 200, 22, lab, size=20, color="note", align="r", wrap=False, name="page")

    def issue_box(self, s, text, label="논점"):
        y = Y_NOTE - 20 - 58
        self.rect(s, ML, y, W - ML - MR, 58, fill="panel", name="issue_box")
        self.text(s, ML + 26, y + 15, 90, 28, label, size=24, bold=True, color="main", wrap=False)
        self.text(s, ML + 130, y + 15, W - ML - MR - 160, 28, text, size=24, bold=True, wrap=False)
        return y  # 본체는 이 y - 20 까지

    # ---------- 복합 요소 ----------
    def table(self, s, x, y, col_w, rows, header=True, row_h=None, size=20, head_size=18,
              first_bold=True, highlight=(), wrap=True):
        """괘선형 표. rows[0]이 머리글(header=True). highlight: 패널색을 깔 행 번호(본문 기준 0부터)"""
        tw = sum(col_w)
        cy = y
        body = rows[1:] if header else rows
        if header:
            cx = x
            for j, cell in enumerate(rows[0]):
                self.text(s, cx + 8, cy, col_w[j] - 16, 26, cell, size=head_size, color="note", wrap=False)
                cx += col_w[j]
            cy += 32
            self.line(s, x, cy, x + tw, cy, color="main", width=2)
        rh = row_h or 80
        for i, row in enumerate(body):
            if i in highlight:
                self.rect(s, x, cy, tw, rh, fill="panel")
            cx = x
            for j, cell in enumerate(row):
                b = first_bold and j == 0
                self.text(s, cx + 8, cy + 10, col_w[j] - 16, rh - 20, cell, size=size, bold=b, anchor="m", wrap=wrap)
                cx += col_w[j]
            cy += rh
            self.line(s, x, cy, x + tw, cy, color="rule", width=2)
        return cy

    def columns(self, s, x, y, w, h, labels, values, colors=None, vmax=None, fmt="{:,}",
                label_size=20, value_size=22, gap_ratio=0.45):
        """세로 막대(0 시작, 높이 비례, 모든 막대에 값 라벨, 눈금선 없음)"""
        n = len(values)
        vmax = vmax or max(values)
        slot = w / n
        bw = slot * (1 - gap_ratio)
        base = y + h - 34
        plot_h = h - 34 - 34
        for i, v in enumerate(values):
            bh = plot_h * (v / vmax) if vmax else 0
            bx = x + slot * i + (slot - bw) / 2
            c = (colors[i] if colors else "main")
            self.rect(s, bx, base - bh, bw, bh, fill=c)
            self.text(s, bx - 20, base - bh - 32, bw + 40, 28, fmt.format(v), size=value_size, bold=True, align="c", wrap=False)
            self.text(s, x + slot * i, base + 8, slot, 26, labels[i], size=label_size, align="c", wrap=False)
        self.line(s, x, base, x + w, base, color="note", width=2)
        return base

    # ---------- 저장 ----------
    def save(self, path):
        self.prs.save(path)
        _patch_theme(path, self.main, self.font)
        return path


_HANGUL = re.compile(r"[\uac00-\ud7af]")
_KANA = re.compile(r"[\u3040-\u30ff]")


def _set_lang(run, text):
    """런 언어 태그. ko-KR이어야 PowerPoint가 한국어를 단어(어절) 단위로 줄바꿈한다
    (en-US면 "절/차"처럼 글자 중간에서 끊김. 2026-12 PowerPoint 실측)"""
    rPr = run._r.get_or_add_rPr()
    if _HANGUL.search(text):
        rPr.set("lang", "ko-KR")
        rPr.set("altLang", "en-US")
    elif _KANA.search(text):
        rPr.set("lang", "ja-JP")
        rPr.set("altLang", "en-US")


def _no_shadow(shp):
    """테마 효과(그림자) 참조를 끊는다: <a:effectLst/>를 명시하고 style의 effectRef를 0으로"""
    spPr = shp._element.spPr
    if spPr.find(qn("a:effectLst")) is None:
        eff = spPr.makeelement(qn("a:effectLst"), {})
        # effectLst는 ln 뒤, scene3d/sp3d 앞
        ln = spPr.find(qn("a:ln"))
        if ln is not None:
            ln.addnext(eff)
        else:
            spPr.append(eff)
    style = shp._element.find(qn("p:style"))
    if style is not None:
        er = style.find(qn("a:effectRef"))
        if er is not None:
            er.set("idx", "0")


def _patch_theme(path, main_hex, font):
    """테마 accent1 = 주인공 색, 제목/본문 글꼴(latin·ea·Hang·Jpan) = font"""
    tmp = tempfile.mktemp(suffix=".pptx")
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if re.match(r"ppt/theme/theme\d+\.xml$", item.filename):
                x = data.decode("utf-8")
                x = re.sub(r"(<a:accent1>)\s*<a:(srgbClr|sysClr)[^>]*?(/>|>.*?</a:\2>)", r"\1" + f'<a:srgbClr val="{main_hex}"/>', x, flags=re.S)
                x = re.sub(r'(<a:(?:major|minor)Font>\s*)<a:latin typeface="[^"]*"', rf'\1<a:latin typeface="{font}"', x)
                x = re.sub(r'(<a:(?:major|minor)Font>(?:(?!</a:(?:major|minor)Font>).)*?)<a:ea typeface="[^"]*"', rf'\1<a:ea typeface="{font}"', x, flags=re.S)
                x = re.sub(r'<a:font script="(Hang|Jpan)" typeface="[^"]*"', rf'<a:font script="\1" typeface="{font}"', x)
                data = x.encode("utf-8")
            zout.writestr(item, data)
    shutil.move(tmp, path)
