"""예제: 형 02(서머리) · 형 07(폭포 분해 + 대책 표) · 형 37(페이즈 간트 + 논점 박스) 3장.
숫자는 모두 가상 모델 값(원작 견본의 가상 회사 "알타이르 정기"를 한국어로 옮김).

    python example_build.py out.pptx
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cslide import Deck, ML, MR, W, Y_TITLE  # noqa: E402

out = sys.argv[1] if len(sys.argv) > 1 else "example.pptx"
SRC = "출처: 알타이르 정기 경영기획부 정리 (숫자는 모두 가상의 모델 값)"
d = Deck(main="1976D2")

# ---------- 1. 형 02 이그제큐티브 서머리 ----------
s = d.slide("이그제큐티브 서머리",
            "절감으로 만든 재원이 성장 투자를 받치므로, 4건은 일괄 승인이 필요하다",
            "논점과 결정 사항 (금액은 FY2026-2030 누계, 억 원)")
rows = [
    ["논점", "요구하는 결정", "주요 근거", "참조"],
    [[[("① 포트폴리오 재배분", {"color": "main"})]], "차량·의료·Care에 성장 투자 420억 원을 재배분한다",
     "2030년 시장은 차량 +1.2조 원, 의료·서비스 +1.0조 원. 매출 58%가 FA에 치우쳐 성장을 놓친다", "2장"],
    [[[("② 원가 구조 개혁", {"color": "main"})]], "제조원가를 68억 원(지수 100→90) 줄여서 ①의 재원으로 돌린다",
     "재료와 간접비가 제조원가의 58%. 집중구매·모델 축소·자동화에 절감 여지가 있다", "3장"],
    [[[("③ 서비스 모델 전환", {"color": "main"})]], "Care 매출을 80억 원에서 300억 원(FY2030)으로 키운다",
     "Care 이익률 11%는 전사 6.2%의 약 1.8배. 반복 매출로 ①의 회수 확도가 오른다", "4장"],
    [[[("④ 조직·프로세스 개혁", {"color": "main"})]], "7→5계층, 리드타임 42일→21일로 줄인다",
     "리드타임 42일 중 실작업은 9일뿐. 대기 33일의 주원인은 계층과 결재 절차", "5장"],
]
d.table(s, ML, 290, [360, 620, 680, 88], rows, row_h=140, highlight=(0,))
d.footer(s, note="주: 번호 ①~④는 마지막 장 \"클로징 결정\"의 결정 사항과 대응. 참조는 본 자료의 장 번호", source=SRC, label="형02")

# ---------- 2. 형 07 폭포 분해 + 대책 표 ----------
s = d.slide("폭포 분해 × 대책",
            "원가의 58%인 재료와 간접비에 대책을 모으면, 절감 목표의 7할이 기대된다")
d.chart_title(s, ML, d.title_y(s), 840, "제조원가 내역 (FY2025, 원가 680억 원 = 100 지수)")
d.chart_title(s, 1000, d.title_y(s), 834, "대책과 절감 폭 (중기계획 원가 구조 개혁, 지수)")
d.text(s, ML, 290, 120, 24, "(지수)", size=20, color="note", wrap=False)
items = [("제조원가 계", 100, "g2"), ("재료", 38, "main"), ("가공", 22, "g3"), ("조립", 12, "g3"), ("물류", 8, "g3"), ("간접", 20, "main")]
base, top = 900, 340
k = (base - top) / 100
slot, bw, x0 = 140, 92, ML + 20
cum = 0
prev_y = None
for i, (lab, v, col) in enumerate(items):
    bx = x0 + i * slot
    if i == 0:
        y0, y1 = top, base
    else:
        y0 = top + cum * k
        y1 = y0 + v * k
        cum += v
    d.rect(s, bx, y0, bw, y1 - y0, fill=col)
    if i > 0:  # 단 사이 연결은 파선
        d.line(s, bx - (slot - bw), y0, bx, y0, color="note", width=2, dash="dash")
    tc = "white" if col in ("main", "g2") else "text"
    d.text(s, bx, y0 + (y1 - y0) / 2 - 14, bw, 28, f"{v}", size=22, bold=True, color=tc, align="c", wrap=False)
    d.text(s, bx - 24, base + 10, bw + 48, 26, lab, size=20, align="c", wrap=False)
d.line(s, x0 - 10, base, x0 + 6 * slot - (slot - bw) + 10, base, color="note", width=2)
# 재료+간접 강조 주석
d.rect(s, x0 + 2 * slot - 10, 420, 4 * slot - 20, 76, fill="panel",
       text=[[("재료 + 간접 = 58", {"bold": True, "size": 22})], [("원가의 약 6할이 두 항목에 몰려 있다", {"size": 18})]], color="main", align="l")
# 오른쪽 대책 표
rows = [
    ["항목", "절감 방향", "현행", "절감 후", "절감 폭"],
    ["재료", "집중구매와 VA/VE 설계 재검토", "38", "34", "▲4"],
    ["가공", "준비 교체 시간 절반", "22", "21", "▲1"],
    ["조립", "셀 생산 방식으로 전환", "12", "11", "▲1"],
    ["물류", "출하 3거점을 1거점으로", "8", "7", "▲1"],
    ["간접", "생산관리 업무 자동화", "20", "17", "▲3"],
]
yy = d.table(s, 1000, 290, [90, 424, 100, 110, 110], rows, row_h=80, highlight=(0, 4))
d.rect(s, 1000, yy + 24, 834, 96, fill="main",
       text=[[("합계 100 → 90  ▲10% = ▲68억 원", {"bold": True, "size": 24})],
             [("그중 재료와 간접비가 ▲7, 절감 목표의 7할", {"size": 20})]],
       color="white", align="l")
d.footer(s, note="주: 지수는 FY2025 제조원가 680억 원을 100으로 둔 값. ▲10%는 중기계획 원가 절감 목표 ▲68억 원에 해당", source=SRC, label="형07")

# ---------- 3. 형 37 페이즈 간트 + 논점 박스 ----------
s = d.slide("페이즈별 공정표",
            "페이즈 3으로 넘어가려면, FY27 상반기까지 ▲18억 원을 먼저 확정해야 한다",
            "ALTAIR 2030 실행 공정 (FY2026~FY2028, 분기) | 현재: FY2026 Q3 말")
LX, TX, TW = ML, 420, W - MR - 420
Q = TW / 12
# 범례 (도표 제목 줄 오른쪽)
lx = W - MR - 520
d.rect(s, lx, 242, 36, 20, fill="main"); d.text(s, lx + 44, 238, 80, 26, "완료", size=20, wrap=False)
d.rect(s, lx + 130, 242, 36, 20, line="main"); d.text(s, lx + 174, 238, 80, 26, "계획", size=20, wrap=False)
d.line(s, lx + 270, 240, lx + 270, 264, color="accent", width=3); d.text(s, lx + 282, 238, 80, 26, "현재", size=20, wrap=False)
d.line(s, lx + 360, 240, lx + 360, 264, color="note", width=2, dash="dash"); d.text(s, lx + 372, 238, 150, 26, "페이즈 이행점", size=20, wrap=False)
# 시간축
for yi, fy in enumerate(["FY2026", "FY2027", "FY2028"]):
    d.rect(s, TX + yi * 4 * Q, 290, 4 * Q - 4, 30, fill="panel", text=fy, size=20, bold=True)
    for q in range(4):
        d.text(s, TX + (yi * 4 + q) * Q, 326, Q, 24, f"Q{q+1}", size=18, color="note", align="c", wrap=False)
phases = [
    ("페이즈 1", "진단·구상", [("현상 진단·과제 정리", 0, 2, True), ("중기계획 ALTAIR 2030 수립", 1, 4, True)]),
    ("페이즈 2", "퀵 윈", [("집중구매 전환 (▲12억)", 3, 6, False), ("Care 요금 개정 (+6억)", 3, 6, False)]),
    ("페이즈 3", "구조 개혁 실행", [("모델 축소 1,200→800", 6, 10, False), ("견적 프로세스 재설계", 6, 9, False)]),
    ("페이즈 4", "전사 전개", [("차량 라인 C3 양산", 9, 12, False), ("새 인사제도 전사 적용", 10, 12, False)]),
]
y = 362
row_gap = 8
bar_h = 44
# 경과 기간(FY26 Q1~Q3)을 패널색으로 깔아 "지금"을 면으로 보인다
total_h = sum(len(t_) * (bar_h + 10) + 14 + row_gap for _, _, t_ in phases) - row_gap
d.rect(s, TX, y - 6, 3 * Q, total_h + 12, fill="panel")
for name, sub, tasks in phases:
    rh = len(tasks) * (bar_h + 10) + 14
    d.rect(s, LX, y, TX - LX - 20, rh, fill="main",
           text=[[(name, {"bold": True, "size": 20})], [(sub, {"size": 18})]], color="white")
    ty = y + 10
    for t, a, b, done in tasks:
        if done:
            d.rect(s, TX + a * Q + 2, ty, (b - a) * Q - 4, bar_h, fill="main", text=t, size=18, color="white", align="l")
        else:
            d.rect(s, TX + a * Q + 2, ty, (b - a) * Q - 4, bar_h, line="main", text=t, size=18, color="main", align="l")
        ty += bar_h + 10
    y += rh + row_gap
cur_x = TX + 3 * Q
d.line(s, cur_x, 322, cur_x, y, color="accent", width=3)
d.line(s, TX + 6 * Q, 322, TX + 6 * Q, y, color="note", width=2, dash="dash")
d.rect(s, TX + 6 * Q + 14, 376, 5.5 * Q, 92, fill="panel",
       text=[[("페이즈 3 이행 조건 (FY27 Q2 말)", {"bold": True, "size": 20})], [("집중구매 ▲12억 원 + Care 요금 +6억 원 = ▲18억 원 선행 확정", {"size": 18})]],
       color="main", align="l")
d.issue_box(s, "집중구매 전환(▲12억 원)을 이번 분기 안에 착수하는 것의 가부")
d.footer(s, source=SRC, label="형37")

d.save(out)
print("saved", out)
