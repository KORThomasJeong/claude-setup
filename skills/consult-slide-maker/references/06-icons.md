# 아이콘 규정 (추가 옵션)

필요한 장면에만 아이콘을 넣고 싶을 때 쓴다. 세련된 인상은 그대로 두고 아이콘만 더한다. 원문은 HTML 전용 규정이다 (pptx 직출은 원작자도 스킬판 전용이라고 함). pptx에서는 같은 규칙으로 Material Symbols SVG를 PNG로 바꿔 넣는다.

예시 이미지: `assets/example-icons-stakeholder.png` (형 48 이해관계자 상관 맵에 주체 아이콘)

## 쓰는 것

Google **Material Symbols (Outlined · 굵기 400 · 채움 없음)** 만. 이모지·이미지·다른 아이콘 세트 금지.

```html
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0,0" rel="stylesheet">
<style>
.material-symbols-outlined{font-size:32px;line-height:1;color:#1976D2;font-variation-settings:'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 32}
</style>
<span class="material-symbols-outlined">factory</span>
```

## 이름은 아래 목록에서만 (목록 밖 사용 금지)

| 분류 | 이름 (뜻) |
|---|---|
| 사람 | person(사람·담당자·개인 고객) groups(팀·여러 사람) badge(사원) engineering(기술자) support_agent(콜센터·CS) supervisor_account(관리자·상사) manage_accounts(인사) account_box(회원·사용자) person_pin(현장 담당자) contact_page(고객 대장) family_restroom(가족·세대) school(학교) |
| 조직·거점 | corporate_fare(기업·본사) domain(사업소·법인 고객) apartment(부동산·공동주택) home(가정·개인 주택) storefront(점포) store(판매점·대리점) local_mall(상업시설·양판점) factory(공장) warehouse(창고·물류 거점) account_balance(은행·행정) local_atm(ATM·금융 창구) local_hospital(병원) local_pharmacy(약국) medical_services(의료 서비스) stethoscope(의사·진료) hotel(숙박) restaurant(음식) local_police(경찰) local_post_office(우체국) meeting_room(회의체) agriculture(농업·생산자) real_estate_agent(부동산 업자) newspaper(미디어) cell_tower(통신사) solar_power(발전 사업자) construction(건설사) work(법인 고객·직장) business_center(오피스) shield(보증·보험) umbrella(보험) health_and_safety(안전보건) policy(규제 당국·감사) |
| 설비·수송 | precision_manufacturing(제조 라인) conveyor_belt(반송 라인) forklift(하역) local_shipping(트럭·물류사) directions_boat(배·해운) flight(항공) train(철도) directions_bus(버스) directions_car(자동차) point_of_sale(계산대·POS) |
| 시스템 | router(네트워크 기기) database(DB) storage(스토리지) dns(서버) cloud(클라우드) lan(사내 네트워크) computer(PC) devices(단말 묶음) memory(반도체) smart_toy(AI) api(API 연계) hub(플랫폼) network_node(노드) |
| 채널 | shopping_cart(EC) shopping_bag(구매자) |

목록에 없는 주체는 가장 가까운 이름을 쓴다 (예: 항구→directions_boat, 조합→groups). 가까운 것이 없으면 그 주체에는 아이콘을 두지 않는다. **이름을 지어내지 않는다.**

## 두는 법

- 두는 곳은 **"주체"(사람·조직·거점·설비·시스템·고객) 노드뿐.** 공정·단계·KPI·표·그래프·제목·글머리에는 두지 않는다. 가부는 도형으로 그리고, 체크·화살표 아이콘은 쓰지 않는다
- 크기 32px (빽빽한 레인은 24px, 그때 opsz도 24). 라벨 왼쪽에 12px 띄워 가로로. 원이나 채운 면 안에 넣지 않는다. 한 장에서는 한 크기
- 색은 주인공 색 1색. 주인공 색으로 칠한 면 위에서만 흰색. 강조색은 아이콘에 쓰지 않는다
- 한 장의 개수 = 주체의 수 (전부 두거나, 안 둔다). 상한 7
- 아이콘 있는 페이지는 자료의 3할까지. 종류는 자료 전체에서 8까지. 같은 주체에는 같은 아이콘 (**주체→이름 사전을 먼저 정하고** 자료 끝까지 지킨다)
- 아이콘 때문에 형이나 주체 수를 바꾸지 않는다. 아이콘을 다 지워도 자료가 성립해야 한다
- 주체가 나오지 않는 자료(그래프·표·공정 중심)는 0개가 정답. 그때는 "아이콘 없음을 권하는 이유"를 1문장으로 돌려주고, 넣는다면 "주체가 나오는 형으로 1장만 바꾸는" 안을 보인다

## 안전판 (HTML에 반드시 넣는다)

없는 이름이 섞이면 아이콘 자리에 영문자가 보인다. `</body>` 바로 앞에:

```html
<script>document.fonts.ready.then(function(){document.querySelectorAll('.material-symbols-outlined').forEach(function(e){var w=e.getBoundingClientRect().width,h=parseFloat(getComputedStyle(e).fontSize);if(w>h*1.3){e.setAttribute('data-invalid-icon',e.textContent.trim());e.textContent='';}});});</script>
```

## 보고

출력 끝에 1줄: "아이콘: n개·m종·p/N페이지 (주체 사전: 공장=factory, 양판점=storefront …)". 목록 밖 이름을 쓰지 않았다는 것도 덧붙인다.
