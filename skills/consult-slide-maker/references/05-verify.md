# 공정 5｜계측으로 검증한다

> 상사의 가르침: 올바른 기술은 필요조건에 불과하다. 사람을 움직여야 비로소 의미가 있다.

눈이 아니라 숫자로 확인한다. 고치기는 **한 바퀴만**. 수렴하지 않으면 구현이 아니라 설계(공정 1~3)로 돌아간다.

## 기계 검사 2종

```bash
# 헤드 검사 (텍스트 파일: 한 줄에 헤드 하나, 또는 pptx에서 자동 추출)
python scripts/head_check.py heads.txt
python scripts/head_check.py deck.pptx

# 레이아웃 검사 (pptx)
python scripts/layout_check.py deck.pptx
```

### head_check (헤드)

두 문장 구성 / 요소 세기 / 수치 과다 / 판단어 / 완전문 / 표시 폭 / 자기 언급·대시 / 문형 3연속. 자세한 기준은 `01-headline.md`.

### layout_check (보기)

| 항목 | 기준 |
|---|---|
| 최소 글자 | 9pt(18px) 미만 금지 |
| 대시 | "——" "—" "―" 0개 |
| 텍스트 폭 어림 | 줄바꿈 없는 상자의 글자 폭이 상자 폭을 넘지 않는다 (SVG 텍스트 폭 어림과 같은 방식) |
| 슬라이드 밖 | 도형이 캔버스를 벗어나지 않는다 |
| 텍스트 겹침 | 글자가 든 상자끼리 겹치지 않는다 |
| 최대 빈 직사각형 | 본체 영역의 12% 이하 |

## 사람이 보는 항목 (기계로 못 잡는 것)

- **수치**: 헤드의 숫자 = 본체의 합계. 모든 숫자에 출처나 시산 전제. 없는 숫자는 `xx`
- **증거**: 헤드의 각 절 → 본체의 어느 요소가 증명하는가 (글자 주석만으로 받치는 절을 남기지 않는다)
- **논리**: 헤드를 세로로 읽어 맥이 통하는가 / 나열 요소는 자르는 축 하나·입도 통일
- **보기**: 넘침·겹침·1~2글자 고립 줄바꿈·라벨 빠짐. 선 종류와 채움의 뜻이 모든 페이지에서 같은가

## 렌더링해서 눈으로 확인 (Windows + PowerPoint)

```powershell
$pp = New-Object -ComObject PowerPoint.Application
$p = $pp.Presentations.Open("C:\path\deck.pptx", $true, $false, $false)
$p.SaveAs("C:\path\png", 18)   # 18 = PNG, 슬라이드마다 1장
$p.Close(); $pp.Quit()
```

LibreOffice가 있으면 `soffice --headless --convert-to pdf deck.pptx` 도 된다 (글꼴 대체로 폭이 달라질 수 있음).
