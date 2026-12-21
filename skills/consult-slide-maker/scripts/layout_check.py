"""layout_check — pptx 레이아웃 기계 검사 (references/05-verify.md)

사용:
    python layout_check.py deck.pptx [--empty 0.12]

검사:
    FAIL  슬라이드 밖으로 나간 도형 / 9pt(18px) 미만 글자 / 대시(— ―)
    WARN  도형 밖으로 넘치는 글자 / 줄바꿈 상자의 높이 초과 어림 /
          글자 상자끼리 겹침 / 글자를 위에서 덮는 면 / 좌우 여백(43pt, 허용 15pt) 침범 / 본체의 최대 빈 직사각형 > 12%
FAIL이 있으면 종료 코드 1.
"""
from __future__ import annotations

import sys

sys.stdout.reconfigure(encoding="utf-8")

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

DASH = ("\u2014", "\u2015")
MIN_PT = 9.0
ML_PT = 43.0


def char_w(ch):
    o = ord(ch)
    if (0x1100 <= o <= 0x11FF or 0x2E80 <= o <= 0x9FFF or 0xAC00 <= o <= 0xD7AF
            or 0xF900 <= o <= 0xFAFF or 0xFF00 <= o <= 0xFF60 or 0x3000 <= o <= 0x303F):
        return 1.0
    if ch == " ":
        return 0.3
    if ch.isdigit():
        return 0.56
    if ch.isupper():
        return 0.64
    return 0.52


def flatten(shapes, dx=0, dy=0):
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            yield from flatten(sh.shapes)
        else:
            yield sh


def text_width(sh):
    """줄바꿈 없는 상자의 실제 글자 폭 어림(pt). 해당 없으면 None"""
    if not getattr(sh, "has_text_frame", False) or sh.text_frame.word_wrap is not False:
        return None
    best = 0.0
    for p in sh.text_frame.paragraphs:
        psz = max([r.font.size.pt for r in p.runs if r.font.size] or [0])
        best = max(best, sum(char_w(c) for c in p.text) * psz)
    return best or None


def visible_box(sh):
    """채움이나 테두리가 보이는 도형인가 (글자를 가리거나 감싸는 면)"""
    if sh.shape_type not in (MSO_SHAPE_TYPE.AUTO_SHAPE, MSO_SHAPE_TYPE.PICTURE, MSO_SHAPE_TYPE.TABLE):
        return False
    if sh.shape_type != MSO_SHAPE_TYPE.AUTO_SHAPE:
        return True
    try:
        if sh.fill.type == 1:  # SOLID
            return True
    except Exception:
        pass
    try:
        ln = sh.line
        return ln.fill.type == 1
    except Exception:
        return False


def bbox(sh):
    """보이는 범위. 줄바꿈 없는 글상자는 상자 대신 글자 폭(정렬 반영)으로 좁힌다"""
    if sh.left is None or sh.width is None:
        return None
    x, y, w, h = sh.left.pt, sh.top.pt, sh.width.pt, sh.height.pt
    tw = text_width(sh)
    if tw is not None and sh.shape_type == MSO_SHAPE_TYPE.TEXT_BOX:
        al = sh.text_frame.paragraphs[0].alignment
        a = str(al) if al is not None else "LEFT"
        if "RIGHT" in a:
            x = x + w - tw
        elif "CENTER" in a:
            x = x + (w - tw) / 2
        w = tw
    return (x, y, w, h)


def max_empty_rect(grid):
    """0=빈칸, 1=점유. 히스토그램 방식 최대 빈 직사각형 → (넓이, 행0, 열0, 행수, 열수)"""
    if not grid:
        return (0, 0, 0, 0, 0)
    cols = len(grid[0])
    hist = [0] * cols
    best = (0, 0, 0, 0, 0)
    for ri, row in enumerate(grid):
        for j in range(cols):
            hist[j] = hist[j] + 1 if row[j] == 0 else 0
        stack = []
        for j in range(cols + 1):
            hgt = hist[j] if j < cols else 0
            start = j
            while stack and stack[-1][1] >= hgt:
                st, sh_ = stack.pop()
                area = sh_ * (j - st)
                if area > best[0]:
                    best = (area, ri - sh_ + 1, st, sh_, j - st)
                start = st
            stack.append((start, hgt))
    return best


def check(path, empty_limit=0.12):
    prs = Presentation(path)
    SW, SH = prs.slide_width.pt, prs.slide_height.pt
    nfail = 0
    for idx, s in enumerate(prs.slides, 1):
        fails, warns = [], []
        texts = []
        shapes = list(flatten(s.shapes))
        title_y = None
        note_y = None
        for sh in shapes:
            bb = bbox(sh)
            if not bb:
                continue
            x, y, w, h = bb
            name = sh.name
            if x < -1 or y < -1 or x + w > SW + 1 or y + h > SH + 1:
                fails.append(f"슬라이드 밖: {name} ({x:.0f},{y:.0f},{w:.0f},{h:.0f})")
            elif (x < ML_PT - 15 or x + w > SW - ML_PT + 15) and w > 2:
                warns.append(f"좌우 여백 침범: {name} x={x:.0f}~{x+w:.0f}pt")
            if not getattr(sh, "has_text_frame", False) or not sh.text_frame.text.strip():
                continue
            tf = sh.text_frame
            txt = tf.text
            if any(d in txt for d in DASH):
                fails.append(f"대시: {txt[:30]}")
            sizes = []
            est_lines = 0
            maxline = 0.0
            for p in tf.paragraphs:
                psz = max([r.font.size.pt for r in p.runs if r.font.size] or [0])
                for r in p.runs:
                    if r.font.size and r.font.size.pt < MIN_PT - 0.01:
                        fails.append(f"{r.font.size.pt:g}pt < 9pt: {r.text[:20]}")
                if psz:
                    sizes.append(psz)
                    lw = sum(char_w(c) for c in p.text) * psz
                    maxline = max(maxline, lw)
                    inner = w - (tf.margin_left.pt if tf.margin_left is not None else 7.2) - (tf.margin_right.pt if tf.margin_right is not None else 7.2)
                    est_lines += max(1, -(-lw // max(inner, 1)))
            if not sizes:
                continue
            sz = max(sizes)
            short = txt.replace("\n", "/")[:28]
            if tf.word_wrap is False:
                # 글상자는 bbox가 이미 글자 폭이라 겹침·여백·밖 검사로 잡힌다. 도형(칸·띠) 안 글자만 넘침 판정
                if visible_box(sh) and maxline > w * 1.04 + 2:
                    warns.append(f"도형 밖으로 글자 넘침 {maxline:.0f}>{w:.0f}pt: {short}")
            elif est_lines >= 2:
                need = est_lines * sz * 1.2
                if need > h * 1.15 + 2:
                    warns.append(f"높이 초과 어림 {est_lines:.0f}줄 {need:.0f}>{h:.0f}pt: {short}")
            texts.append((x, y, w, h, short, sh))
            if sz >= 11.5 and sz <= 12.5 and y > 90 and y < 150 and title_y is None:
                title_y = y + h
            if sz <= 9.5 and y > SH * 0.85:
                note_y = y if note_y is None else min(note_y, y)
        # 겹침: 글자끼리 조금이라도 겹치면, 글자와 면(채움·테두리 도형)이 "부분적으로" 겹치면 경고
        def inter(a, b):
            return min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]), min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])

        def inside(a, b, tol=2):
            return a[0] >= b[0] - tol and a[1] >= b[1] - tol and a[0] + a[2] <= b[0] + b[2] + tol and a[1] + a[3] <= b[1] + b[3] + tol
        for i in range(len(texts)):
            for j in range(i + 1, len(texts)):
                a, b = texts[i], texts[j]
                ox, oy = inter(a, b)
                if ox > 2 and oy > 2 and not (inside(a, b) and not text_width(b[5])) and not (inside(b, a) and not text_width(a[5])):
                    warns.append(f"글자 겹침: [{a[4]}] / [{b[4]}]")
        order = {id(sh): k for k, sh in enumerate(shapes)}
        faces = [bbox(sh) + (sh,) for sh in shapes if visible_box(sh) and bbox(sh)]
        for a in texts:
            for f in faces:
                if f[4] is a[5] or order[id(f[4])] < order[id(a[5])]:
                    continue  # 글자보다 아래(먼저 그린) 면은 배경이라 가리지 않는다
                ox, oy = inter(a, f)
                if ox > 2 and oy > 2 and not inside(a, f) and not inside(f, a):
                    warns.append(f"글자가 면에 걸침: [{a[4]}] / {f[4].name}")
        # 최대 빈 직사각형 (본체: 도표 제목 아래 ~ 주석 10pt 위, 좌우 여백 안)
        top = (title_y or 131) + 6
        bottom = (note_y or 496.5) - 10
        left, right = ML_PT, SW - ML_PT
        cell = 4.0
        rows = int((bottom - top) // cell)
        cols = int((right - left) // cell)
        if rows > 0 and cols > 0:
            grid = [[0] * cols for _ in range(rows)]
            for sh in shapes:
                bb = bbox(sh)
                if not bb:
                    continue
                x, y, w, h = bb
                if w * h > (right - left) * (bottom - top) * 0.9:
                    continue  # 배경 전체 판은 무시
                c0 = max(0, int((x - left) // cell)); c1 = min(cols - 1, int((x + max(w, 1) - left) // cell))
                r0 = max(0, int((y - top) // cell)); r1 = min(rows - 1, int((y + max(h, 1) - top) // cell))
                for r in range(r0, r1 + 1):
                    row = grid[r]
                    for c in range(c0, c1 + 1):
                        row[c] = 1
            area, r0, c0, nr, nc = max_empty_rect(grid)
            ratio = area / (rows * cols)
            if ratio > empty_limit:
                ex, ey = left + c0 * cell, top + r0 * cell
                warns.append(f"최대 빈 직사각형 {ratio:.0%} > {empty_limit:.0%} (주인 없는 빈 띠): "
                             f"x {ex*2:.0f}~{(ex+nc*cell)*2:.0f}px, y {ey*2:.0f}~{(ey+nr*cell)*2:.0f}px")
        st = "FAIL" if fails else ("WARN" if warns else "OK")
        nfail += bool(fails)
        print(f"[{st}] 슬라이드 {idx}")
        for f in fails:
            print(f"    x {f}")
        for wv in dict.fromkeys(warns):
            print(f"    ! {wv}")
    print(f"\n슬라이드 {len(prs.slides)}장, FAIL {nfail}장")
    return 1 if nfail else 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    lim = 0.12
    if "--empty" in sys.argv:
        lim = float(sys.argv[sys.argv.index("--empty") + 1])
    sys.exit(check(sys.argv[1], lim))
