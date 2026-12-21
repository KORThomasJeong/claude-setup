"""head_check — 헤드 메시지 기계 검사 (references/01-headline.md 의 8항목)

사용:
    python head_check.py heads.txt       # 한 줄에 헤드 하나 (빈 줄·#줄 무시)
    python head_check.py deck.pptx       # 슬라이드마다 위쪽의 가장 큰 굵은 글자를 헤드로 추출
    python head_check.py "문장 하나"      # 문장을 직접

결과: 헤드마다 OK / WARN / FAIL 과 이유. FAIL이 하나라도 있으면 종료 코드 1.
한국어·일본어 지원 (한글이 있으면 한국어 규칙).
"""
from __future__ import annotations

import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")


def disp_width(s: str) -> float:
    w = 0.0
    for ch in s:
        o = ord(ch)
        if (0x1100 <= o <= 0x11FF or 0x2E80 <= o <= 0x9FFF or 0xAC00 <= o <= 0xD7AF
                or 0xF900 <= o <= 0xFAFF or 0xFF00 <= o <= 0xFF60 or 0x3000 <= o <= 0x303F
                or o in (0x25B2, 0x25A0, 0x2192, 0x2190)):
            w += 1
        else:
            w += 0.5
    return w


HANGUL = re.compile(r"[\uac00-\ud7af]")
DASH = re.compile(r"[\u2014\u2015]|──|--")
SELF_KO = re.compile(r"본\s?(페이지|슬라이드|장표)|이\s?(페이지|슬라이드|장표|한\s?장)")
SELF_JA = re.compile(r"本ページ|このページ|この1枚|この一枚|本スライド|このスライド")
ENUM_KO = re.compile(r"\d+\s*가지|\d+\s*(개|단계|공정|항목|요소)(의)?\s*\S*\s*중(에서)?\b|(과제|요인|문제|이유|포인트)는\s*\d+\s*(개|가지)")
ENUM_JA = re.compile(r"\d+つ|\d+\S{0,4}のうち|(課題|要因|問題|理由|ポイント)は\d+")
NUM = re.compile(r"(?<![A-Za-z\d])[▲△+\-−]?\d[\d,\.]*")
JUDGE_KO = re.compile(r"해야|필요|그친|가치가|좌우|아니라|불과|기대|수 있|충분|바람직|한정|뿐이|요한다|막을|앞당|미룰|우선|집중")
JUDGE_JA = re.compile(r"べき|限られ|値する|左右し|ではなく|すぎ|見込め|でき|必要|要る|られる|[えけげせてねべめれ]る$|防げ|集中")
FORM_KO = [("기인", r"아니라"), ("역접", r"(지만|는데|으나).*문제는|지만,"), ("조건", r"(으면|하면|면),?\s"),
           ("평가", r"범위"), ("인과", r"(므로|때문에|이어서|여서|라서|해서|으로써|함으로써|이니|니|이라|라),\s"), ("제언", r"(해야 한다|해야한다)$")]
FORM_JA = [("起因", r"ではなく"), ("逆接", r"だが|が、問題は"), ("条件", r"(ば|たら)、"), ("評価", r"範囲"),
           ("因果", r"(ため|ので|から)、"), ("提言", r"べきだ$")]


def classify(h, ko):
    for name, pat in (FORM_KO if ko else FORM_JA):
        if re.search(pat, h):
            return name
    return "기타" if ko else "その他"


def check(h: str):
    ko = bool(HANGUL.search(h))
    h = h.strip()
    fails, warns = [], []
    body = h.rstrip("。.．")
    # 1 두 문장
    if re.search(r"[。．]|\.\s", body):
        fails.append("두 문장 구성(문장 중간 마침표)")
    if h != body:
        fails.append("끝에 마침표")
    # 2 요소 세기
    if (ENUM_KO if ko else ENUM_JA).search(h):
        fails.append("요소 세기(\"3가지\"·\"~중\" 등)")
    # 3 수치
    nums = NUM.findall(h)
    if len(nums) > 2:
        fails.append(f"실질 수치 {len(nums)}개 (최대 2)")
    # 4 판단어
    if not (JUDGE_KO if ko else JUDGE_JA).search(h):
        warns.append("판단어가 안 보임 (역테스트: 본체만 보고 같은 문장을 쓸 수 있나?)")
    # 5 완전문
    last = body[-1:] if body else ""
    if ko:
        if last not in ("다", "요"):
            fails.append("완전문 아님(명사 종결 의심)")
    else:
        if not re.match(r"[\u3041-\u309f]", last):
            fails.append("体言止め(완전문 아님)")
    # 6 폭
    w = disp_width(h)
    if w > 56:
        fails.append(f"표시 폭 {w:g} > 56 (설계로 돌아간다)")
    elif w > 36:
        warns.append(f"표시 폭 {w:g} > 36 → 2줄(44px). 근거 절을 도표 제목으로 옮겨 1줄을 먼저 시도")
    if len(h) < 20:
        warns.append(f"{len(h)}자: 슬로건 압축 의심 (30~60자)")
    # 7 자기 언급·대시
    if (SELF_KO if ko else SELF_JA).search(h):
        fails.append("자기 언급")
    if DASH.search(h):
        fails.append("대시")
    return ko, w, classify(h, ko), fails, warns


def heads_from_pptx(path):
    from pptx import Presentation
    prs = Presentation(path)
    out = []
    for i, s in enumerate(prs.slides, 1):
        best = None
        for sh in s.shapes:
            if not sh.has_text_frame or not sh.text_frame.text.strip():
                continue
            if sh.top is None or sh.top.pt > 140:
                continue
            sizes = [r.font.size.pt for p in sh.text_frame.paragraphs for r in p.runs if r.font.size]
            bold = any(r.font.bold for p in sh.text_frame.paragraphs for r in p.runs)
            if not sizes or not bold:
                continue
            sz = max(sizes)
            if best is None or sz > best[0]:
                best = (sz, sh.text_frame.text.replace("\n", "").replace("\v", ""))
        if best and best[0] >= 20:
            out.append((f"p{i}", best[1]))
    return out


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    arg = argv[1]
    if arg.lower().endswith(".pptx") and os.path.exists(arg):
        items = heads_from_pptx(arg)
    elif os.path.exists(arg):
        lines = [l.strip() for l in open(arg, encoding="utf-8") if l.strip() and not l.startswith("#")]
        items = [(f"{i}", l) for i, l in enumerate(lines, 1)]
    else:
        items = [("1", " ".join(argv[1:]))]
    nfail = 0
    forms = []
    for key, h in items:
        ko, w, form, fails, warns = check(h)
        forms.append(form)
        st = "FAIL" if fails else ("WARN" if warns else "OK")
        nfail += bool(fails)
        print(f"[{st}] {key} ({form}, 폭 {w:g}) {h}")
        for f in fails:
            print(f"    x {f}")
        for wv in warns:
            print(f"    ! {wv}")
    # 8 문형 3연속
    for i in range(len(forms) - 2):
        if forms[i] == forms[i + 1] == forms[i + 2] and forms[i] not in ("기타", "その他"):
            print(f"[WARN] {items[i][0]}~{items[i+2][0]}: 문형 '{forms[i]}' 3연속 → 흩뜨린다")
    print(f"\n헤드 {len(items)}개, FAIL {nfail}개")
    return 1 if nfail else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
