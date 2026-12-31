# 외부 저작물 고지

`skills/`의 일부 스킬은 아래 MIT 라이선스 프로젝트에서 복사한 것입니다.
원본 레포에서 이름이 바뀌었거나 삭제된 버전을 보관하는 용도이며, 각 저작권은 원저작자에게 있습니다.

| 스킬 | 원본 | 저작권 |
|---|---|---|
| caveman, design-an-interface, diagnose, edit-article, obsidian-vault, qa, request-refactor-plan, resolving-merge-conflicts, review, to-issues, to-prd, ubiquitous-language, write-a-skill, writing-great-skills, zoom-out | https://github.com/mattpocock/skills | Copyright (c) 2026 Matt Pocock |
| ss-a11y, ss-audit, ss-component, ss-copy, ss-feedback, ss-flow, ss-lint, ss-motion, ss-page, ss-pattern, ss-review, ss-score, ss-setup, ss-tokens, ss-update, styleseed-design-review | https://github.com/bitjaru/styleseed | Copyright (c) 2026 StyleSeed Contributors |
| reverse-engineer-anything | https://github.com/morluto/rea (npm `rea-agents`) | Copyright (c) 2026 morluto |

`herdr/mods/grid-agents`, `herdr/mods/grid-spaces`는 [herdr](https://herdr.dev) 0.1.16의 기본 mod `agents`, `spaces`를 복제해 수정한 것입니다(Apache License 2.0). 바꾼 내용은 각 `main.js` 맨 위에 적혀 있고, 라이선스 전문은 [herdr/LICENSE-herdr](herdr/LICENSE-herdr)에 있습니다.

`skills/consult-slide-maker`는 うちた(note @uchita_success)의 기사 「AIで資料作成を終わらす。コンサル品質を求めて辿り着いた究極プロンプト×見本61枚」(https://note.com/uchita_success/n/na5babdc58b0e)에서 무료 공개된 방법론을 한국어로 재구성한 것입니다. 원작자의 파일(견본 pptx, 기사 이미지, 원문 프롬프트)은 이 레포에 포함하지 않으며, `scripts/fetch_assets.py`가 설치한 PC에서 원본 기사로부터 직접 받습니다(`.localonly`로 레포에서 제외). 방법론의 저작권은 원작자에게 있습니다. `scripts/`의 코드는 이 레포에서 새로 작성했습니다.

`manifest.json`이 설치하는 플러그인과 스킬 패키지는 이 레포에 포함되지 않으며, 설치할 때 각 원본에서 받아옵니다.

`tech-diagram`은 [coder-xieshijie/dev-skills](https://github.com/coder-xieshijie/dev-skills)에서 `npx skills`로 받는 스킬 패키지입니다. 이 레포에는 스킬 파일을 복사하지 않고, `manifest.json`의 `skillPackages`에 `tech-diagram`만 적어 둡니다. 같은 원본의 다른 스킬은 설치하지 않습니다. 확인한 원본은 태그 `v0.27.0`, 커밋 `15d5adfe9e79a1df8eb5ffd6755698b12b29ad8d`입니다. 설치·업데이트는 다른 스킬 패키지와 같이 원본의 최신 기본 브랜치를 받습니다.

원본 라이선스는 MIT입니다.

```text
MIT License

Copyright (c) 2026 Xie Shijie

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

`tech-diagram` 안의 제3자 고지는 원본 [THIRD_PARTY_NOTICES.md](https://github.com/coder-xieshijie/dev-skills/blob/15d5adfe9e79a1df8eb5ffd6755698b12b29ad8d/THIRD_PARTY_NOTICES.md)에 있습니다. 시각 유형 참고는 cathrynlavery/diagram-design(MIT, Copyright (c) 2025 Cathryn Lavery), 손그림 도우미·예제·draft 템플릿은 TrentChou/handdrawn-diagram(MIT, Copyright (c) 2026 TrentChou), `assets/vendor/rough.js`는 rough.js 4.6.6(MIT, Copyright (c) 2019 Preet Shihn)입니다. `draft` 스타일이 참조하는 Noto Serif SC는 SIL Open Font License 1.1이며 스킬에 포함되어 있지 않습니다.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
