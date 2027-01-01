# 외부 저작물 고지

`skills/`의 일부 스킬은 아래 MIT 라이선스 프로젝트에서 복사한 것입니다.
원본 레포에서 이름이 바뀌었거나 삭제된 버전을 보관하는 용도이며, 각 저작권은 원저작자에게 있습니다.

| 스킬 | 원본 | 저작권 |
|---|---|---|
| caveman, design-an-interface, diagnose, edit-article, obsidian-vault, qa, request-refactor-plan, resolving-merge-conflicts, review, setup-pre-commit, to-issues, to-prd, ubiquitous-language, write-a-skill, writing-great-skills, zoom-out | https://github.com/mattpocock/skills | Copyright (c) 2026 Matt Pocock |
| ss-a11y, ss-audit, ss-component, ss-copy, ss-feedback, ss-flow, ss-lint, ss-motion, ss-page, ss-pattern, ss-review, ss-score, ss-setup, ss-tokens, ss-update, styleseed-design-review | https://github.com/bitjaru/styleseed | Copyright (c) 2026 StyleSeed Contributors |
| reverse-engineer-anything | https://github.com/morluto/rea (npm `rea-agents`) | Copyright (c) 2026 morluto |

`herdr/mods/grid-agents`, `herdr/mods/grid-spaces`는 [herdr](https://herdr.dev) 0.1.16의 기본 mod `agents`, `spaces`를 복제해 수정한 것입니다(Apache License 2.0). 바꾼 내용은 각 `main.js` 맨 위에 적혀 있고, 라이선스 전문은 [herdr/LICENSE-herdr](herdr/LICENSE-herdr)에 있습니다.

`skills/consult-slide-maker`는 うちた(note @uchita_success)의 기사 「AIで資料作成を終わらす。コンサル品質を求めて辿り着いた究極プロンプト×見本61枚」(https://note.com/uchita_success/n/na5babdc58b0e)에서 무료 공개된 방법론을 한국어로 재구성한 것입니다. 원작자의 파일(견본 pptx, 기사 이미지, 원문 프롬프트)은 이 레포에 포함하지 않으며, `scripts/fetch_assets.py`가 설치한 PC에서 원본 기사로부터 직접 받습니다(`.localonly`로 레포에서 제외). 방법론의 저작권은 원작자에게 있습니다. `scripts/`의 코드는 이 레포에서 새로 작성했습니다.

`manifest.json`이 설치하는 플러그인은 이 레포에 포함되지 않으며, 설치할 때 각 원본에서 받아옵니다. 플러그인은 Claude Code 마켓플레이스 설치라서, 스킬 폴더를 복사하는 방식과 같지 않습니다.

아래 스킬은 원본에서 받아 `skills/vendor/`에 고정했습니다. 각 스킬 폴더에 원본 LICENSE를 넣었고, 원본에 NOTICE나 THIRD_PARTY_NOTICES가 있으면 그것도 넣었습니다. 커밋과 받은 날은 `skills.lock.json`에 있습니다.

| 스킬 | 원본 | 라이선스 | 고정한 커밋 |
|---|---|---|---|
| ask-matt, claude-handoff, code-review, codebase-design, diagnosing-bugs, domain-modeling, git-guardrails-claude-code, grill-me, grill-with-docs, grilling, handoff, implement, improve-codebase-architecture, loop-me, migrate-to-shoehorn, prototype, research, scaffold-exercises, setup-matt-pocock-skills, setup-ts-deep-modules, tdd, teach, to-spec, to-tickets, triage, wayfinder, wizard, writing-beats, writing-fragments, writing-shape | https://github.com/mattpocock/skills | MIT, Copyright (c) 2026 Matt Pocock | `558baad362af1352fb24c7998d758ba15ed8d581` |
| find-skills | https://github.com/vercel-labs/skills | MIT, Copyright (c) 2026 Vercel, Inc. | `d39719a60cc463f507bec94c362b15b2bdd08a4e` |
| aws-architecture-diagram | https://github.com/awslabs/agent-plugins | Apache-2.0. NOTICE: Agent Plugins for AWS, Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved. | `166915af63c9d3eb7e966c810845cb14e599eb3b` |
| tech-diagram | https://github.com/coder-xieshijie/dev-skills | MIT, Copyright (c) 2026 Xie Shijie | `15d5adfe9e79a1df8eb5ffd6755698b12b29ad8d` |

`setup-pre-commit`은 mattpocock/skills에서 삭제되어, 마지막으로 들어 있던 커밋 `321658273cb1d20b76026717d027d505790106d4`의 사본을 `skills/setup-pre-commit/`에 두었습니다. 라이선스는 MIT입니다.

`tech-diagram`의 제3자 고지 전문은 그 스킬 폴더의 `THIRD_PARTY_NOTICES.md`에 있습니다. 시각 유형 참고는 cathrynlavery/diagram-design(MIT, Copyright (c) 2025 Cathryn Lavery), 손그림 도우미·예제·draft 템플릿은 TrentChou/handdrawn-diagram(MIT, Copyright (c) 2026 TrentChou), `assets/vendor/rough.js`는 rough.js 4.6.6(MIT, Copyright (c) 2019 Preet Shihn)입니다. `draft` 스타일이 참조하는 Noto Serif SC는 SIL Open Font License 1.1이며 스킬에 포함되어 있지 않습니다.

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
