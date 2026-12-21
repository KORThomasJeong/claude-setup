"""fetch_assets — 원작자(うちた)의 무료 공개 자료를 note에서 받아 자료 폴더에 둔다.

원작자의 파일(견본 pptx·기사 이미지·일본어 원문 프롬프트)은 공개 레포에 올리지 않으므로
(스킬의 .localonly), 새 PC에서는 설치 후 한 번 이 스크립트로 받는다.

    python fetch_assets.py              # 기본: 이 스킬의 assets/
    python fetch_assets.py --dest DIR   # 다른 곳에
    python fetch_assets.py --force      # 이미 있어도 다시 받기

받는 것 (모두 기사의 무료 공개 부분):
    original-prompt-ja.md   궁극 프롬프트·아이콘 규정·루틴 프롬프트 원문
    article.md              기사 본문 텍스트
    samples10_v2.pptx       견본 10장 (기사 첨부)
    samples10_text.md       그 텍스트 (python-pptx가 있을 때)
    *.png                   기사 이미지 8장 (overview-5-steps.png = 전체 구조 그림)
"""
from __future__ import annotations

import html
import json
import os
import re
import sys
import urllib.request

sys.stdout.reconfigure(encoding="utf-8")

NOTE_KEY = "na5babdc58b0e"
API = f"https://note.com/api/v3/notes/{NOTE_KEY}"
UA = {"User-Agent": "Mozilla/5.0"}
IMAGES = {
    "1788863413-y2HwKWUzseip3bQCnXcVDdTA.png": "example-proposal-4p.png",
    "1788863458-2ghSDxNe0IQ8EknAbL4oW7am.png": "overview-5-steps.png",
    "1788863545-S8LUrpCdJB1z3AgijDvXybhH.png": "samples61-part1.png",
    "1788863552-UwVQIugq5KCH82haMLylFtXA.png": "samples61-part2.png",
    "1788863615-gBtAlucqxHJaOPiE6Zw42XR7.png": "example-input.png",
    "1790074581-Jh3G2YTBAxQjsKm5rp8IEk9O.png": "example-icons-stakeholder.png",
    "1788863888-vE8UpNJYSCLy0234gODRPGtF.png": "samples10-list.png",
    "1788864469-qe2kMI13CuhXAmEy076bOvDg.png": "pattern-toc.png",
}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def to_text(body):
    t = re.sub(r"<br ?/?>", "\n", body)
    t = re.sub(r"</(p|h\d|li|pre|figure|div)>", "\n", t)
    t = re.sub(r"<[^>]+>", "", t)
    t = html.unescape(t)
    return re.sub(r"\n{3,}", "\n\n", t)


def cut(t, a, b):
    i = t.find(a)
    j = t.find(b, i + 1) if i >= 0 else -1
    return t[i:j].strip() if i >= 0 and j > i else None


def main():
    dest = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
    if "--dest" in sys.argv:
        dest = sys.argv[sys.argv.index("--dest") + 1]
    force = "--force" in sys.argv
    os.makedirs(dest, exist_ok=True)

    def need(name):
        return force or not os.path.exists(os.path.join(dest, name))

    print("기사 본문 받는 중:", API)
    data = json.loads(get(API).decode("utf-8"))["data"]
    body = data.get("body") or ""
    t = to_text(body)
    if need("article.md"):
        open(os.path.join(dest, "article.md"), "w", encoding="utf-8").write(f"# {data.get('name')}\n\nhttps://note.com/uchita_success/n/{NOTE_KEY}\n\n{t}")
    if need("original-prompt-ja.md"):
        main_p = cut(t, "# タスク", "アイコンを入れるバージョン")
        icons = cut(t, "## アイコン規定（追加）", "打合せメモを貼るだけで")
        routine = cut(t, "打合せの文字起こしから提案資料を作るルーティン", "精度を上げるコツ")
        parts = [f"<!-- 출처: https://note.com/uchita_success/n/{NOTE_KEY} 무료 공개 부분 원문 -->"]
        for title, p in (("うちた式コンサルスライドメーカー（究極プロンプト）", main_p), ("アイコン規定（追加）", icons), ("ルーティン用プロンプト", routine)):
            parts.append(f"# {title}\n\n{p if p else '(본문 구조가 바뀌어 잘라 내지 못함. article.md 참고)'}")
        open(os.path.join(dest, "original-prompt-ja.md"), "w", encoding="utf-8").write("\n\n---\n\n".join(parts) + "\n")
        print("  original-prompt-ja.md", "(일부 못 찾음)" if not (main_p and icons and routine) else "")

    for src, name in IMAGES.items():
        if not need(name):
            continue
        url = f"https://assets.st-note.com/img/{src}"
        if src not in body:
            print("  ! 기사에서 이미지가 사라짐:", name)
        try:
            open(os.path.join(dest, name), "wb").write(get(url))
            print("  ", name)
        except Exception as e:  # noqa: BLE001
            print("  ! 실패", name, e)

    pptx = os.path.join(dest, "samples10_v2.pptx")
    if need("samples10_v2.pptx"):
        m = re.search(r"https://note\.com/api/v2/attachments/download/[0-9a-f]+", body)
        if m:
            open(pptx, "wb").write(get(m.group(0)))
            print("   samples10_v2.pptx")
        else:
            print("  ! 첨부 pptx 링크를 찾지 못함")
    if os.path.exists(pptx) and need("samples10_text.md"):
        try:
            from pptx import Presentation
            out = []
            for i, s in enumerate(Presentation(pptx).slides, 1):
                out.append(f"<!-- Slide number: {i} -->")
                for sh in s.shapes:
                    if sh.has_text_frame and sh.text_frame.text.strip():
                        out.append(sh.text_frame.text)
                out.append("")
            open(os.path.join(dest, "samples10_text.md"), "w", encoding="utf-8").write("\n".join(out))
            print("   samples10_text.md")
        except ImportError:
            print("  (python-pptx 없음: samples10_text.md 생략)")
    print("완료:", dest)


if __name__ == "__main__":
    main()
