# claude-setup

Claude Code 플러그인과 스킬을 여러 PC·서버에 한 번에 설치하고, 계속 맞춰 두는 레포입니다.

## 개요

- 설치할 목록은 `manifest.json`에 있습니다. 마켓플레이스와 플러그인이 들어 있습니다.
- 원본에서 받아 고정한 스킬은 `skills/vendor/<owner>__<repo>/<스킬>/`에 있습니다. 커밋, 라이선스, 받은 날은 `skills.lock.json`에 있습니다.
- 직접 만든 스킬과 원본에서 사라졌거나 이름이 바뀐 스킬은 `skills/<이름>/`에 있습니다.
- 설치 명령을 다시 실행하면 PC의 플러그인과, 레포에 고정한 스킬 사본이 맞춰집니다. 원본 스킬의 새 버전은 아래 스킬 업데이트로 레포에 받은 뒤에 따라옵니다.
- 어느 PC에서 새로 설치한 플러그인과 직접 만든 스킬은 `export` 한 번으로 레포에 올리고, 다른 PC에서 다시 설치하면 따라옵니다.

제 개인 구성이지만 공개해 두었으니 그대로 쓰거나, 포크해서 `manifest.json`만 바꿔 써도 됩니다. ([포크해서 쓰기](#포크해서-쓰기))

## 설치

필요한 것: [Claude Code](https://claude.com/claude-code), `git`, `node`(18 이상)

**Windows (PowerShell)**
```powershell
irm https://raw.githubusercontent.com/KORThomasJeong/claude-setup/main/install.ps1 | iex
```

**Linux / macOS**
```sh
curl -fsSL https://raw.githubusercontent.com/KORThomasJeong/claude-setup/main/install.sh | sh
```

레포가 `~/.claude-setup`에 받아지고 설치가 진행됩니다. 끝나면 Claude Code를 다시 시작하세요.

clone해서 직접 실행해도 같습니다.
```sh
git clone https://github.com/KORThomasJeong/claude-setup.git ~/.claude-setup
sh ~/.claude-setup/install.sh                 # Windows: & $HOME\.claude-setup\install.ps1
```

| 옵션 | Windows | Linux / macOS |
|---|---|---|
| 선택 항목(telegram 등)까지 설치 | `-WithOptional` | `--with-optional` |
| 바꾸지 않고 할 일만 보기 | `-DryRun` | `--dry-run` |
| herdr 에이전트 그리드만 설치 | `-HerdrOnly` | `--herdr-only` |
| 그리드 칸 구성을 빈 그리드로 초기화 | `-ResetLayout` | `--reset-layout` |

설치 명령을 다시 실행하면 됩니다.

```powershell
& $HOME\.claude-setup\install.ps1      # Windows
```
```sh
sh ~/.claude-setup/install.sh          # Linux / macOS
```

하는 일은 순서대로 이렇습니다.

1. 이 레포를 `git pull`
2. 마켓플레이스 갱신 → 설치된 플러그인은 `update`, 새로 들어온 플러그인은 `install`
3. `skills/vendor/`에 고정한 스킬을 `~/.claude/skills`에 복사. 설치할 때 원본 레포에는 접속하지 않음
4. `skills/`의 직접 만든 스킬과 사본을 `~/.claude/skills`에 복사. 내용이 다르면 기존 것을 `~/.claude/skills-backup/<시각>/`에 백업하고 교체
5. herdr가 있으면 `herdr/`의 그리드 mod를 `~/.config/herdr-app`에 복사. 바뀐 mod는 `grid-backup/<시각>/`에 백업하고 교체하며, 이미 있는 `layouts/grid.json`(칸 구성)은 건드리지 않음
6. hq 플러그인을 설치했으면 `~/.claude/CLAUDE.md`에 안내 한 줄을 맞춤

manifest에서 빠진 항목을 PC에서 지우지는 않습니다.

## 스킬 업데이트

레포에 고정한 스킬을 원본에서 다시 받으려면 레포 안에서 실행합니다.

```sh
node setup.mjs update-skills              # 전부. 원본 기본 브랜치
node setup.mjs update-skills tech-diagram # 이름만
node setup.mjs update-skills --ref v0.27.0 tech-diagram
```

바뀐 파일과 이전 커밋 → 새 커밋을 스킬마다 출력하고, `skills.lock.json`과 아래 스킬 목록을 맞춥니다. 라이선스가 재배포를 허용하지 않으면 고정하지 않습니다.

매주 월요일 GitHub Actions가 같은 명령을 돌리고, 바뀐 것이 있으면 PR 하나만 엽니다. 자동으로 병합하지 않습니다.

다른 PC에 반영하려면, 그 PR을 병합한 뒤 설치 명령을 다시 실행하면 됩니다.

## 스킬 목록

<!-- skill-list:start -->
고정한 스킬 33개입니다. `skills.lock.json`과 각 `SKILL.md`의 description으로 만듭니다.

### [awslabs/agent-plugins](https://github.com/awslabs/agent-plugins)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| aws-architecture-diagram | Generate validated AWS architecture diagrams as draw.io XML using official AWS4 icon libraries. Use this skill whenever the user wants to create, generate, or design AWS architecture diagrams, cloud infrastructure diagrams, or system design visuals. Also triggers for requests to visualize existing infrastructure from CloudFormation, CDK, or Terraform code. Supports two modes: analyze an existing codebase to auto-generate diagrams, or brainstorm interactively from scratch. Exports .drawio files with optional PNG/SVG/PDF export via draw.io desktop CLI. | Apache-2.0 |

### [coder-xieshijie/dev-skills](https://github.com/coder-xieshijie/dev-skills)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| tech-diagram | Plans and draws MiniMax Sketch technical-pen hand-drawn diagrams (plus opt-in MiniMax Engineering rounded SVG, Morandi Blueprint 9-role SVG, and Draft Sketch serif modes) across 56 visual types (architecture, architecture delta, flows, sequences, state machines, swimlanes, ER/DB schemas, packet bit layouts, Wardley maps, trees, Kanban, story maps, fishbones, SBGN, Sankey, waterfall, radar, polar, treemaps, axonometric views and statistical charts) as a self-contained HTML source and a layout-checked PNG. Use when asked to draw, redraw, plan or fix technical diagrams, architecture figures, workflows or quantitative charts for design docs, PRs, reviews, posts and slides. | MIT |

### [mattpocock/skills](https://github.com/mattpocock/skills)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| ask-matt | Ask which skill or flow fits your situation. A router over the skills in this repo. | MIT |
| claude-handoff | Hand the current conversation off to a fresh background agent that picks up the work immediately. | MIT |
| code-review | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow this repo's documented coding standards?) and Spec (does the code match what the originating issue/spec asked for?). Runs both reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\". | MIT |
| codebase-design | Shared vocabulary for designing deep modules. Use when the user wants to design or improve a module's interface, find deepening opportunities, decide where a seam goes, make code more testable or AI-navigable, or when another skill needs the deep-module vocabulary. | MIT |
| diagnosing-bugs | Diagnosis loop for hard bugs and performance regressions. Use when the user says "diagnose"/"debug this", or reports something broken/throwing/failing/slow. | MIT |
| domain-modeling | Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a GLOSSARY.md, or recording or editing an ADR. | MIT |
| git-guardrails-claude-code | Set up Claude Code hooks to block dangerous git commands (push, reset --hard, clean, branch -D, etc.) before they execute. Use when user wants to prevent destructive git operations, add git safety hooks, or block git push/reset in Claude Code. | MIT |
| grill-me | A relentless interview to sharpen a plan or design. | MIT |
| grill-with-docs | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. | MIT |
| grilling | Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases. | MIT |
| handoff | Compact the current conversation into a handoff document for another agent to pick up. | MIT |
| implement | Implement a piece of work based on a spec or set of tickets. | MIT |
| improve-codebase-architecture | Scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through whichever one you pick. | MIT |
| loop-me | Grill me about specs for the workflows I want to build, within this workspace. | MIT |
| migrate-to-shoehorn | Migrate test files from `as` type assertions to @total-typescript/shoehorn. Use when user mentions shoehorn, wants to replace `as` in tests, or needs partial test data. | MIT |
| prototype | Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, or explore what a UI should look like. | MIT |
| research | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent. | MIT |
| scaffold-exercises | Create exercise directory structures with sections, problems, solutions, and explainers that pass linting. Use when user wants to scaffold exercises, create exercise stubs, or set up a new course section. | MIT |
| setup-matt-pocock-skills | Configure this repo for the engineering skills: set up its issue tracker, triage label vocabulary, and domain doc layout. Run once before first use of the other engineering skills. | MIT |
| setup-ts-deep-modules | Wire dependency-cruiser into a TypeScript repo so each package is a deep module, with implementation hidden in subfolders and reachable only through its entry-point files. User-invoked. | MIT |
| tdd | Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests. | MIT |
| teach | Teach the user a new skill or concept, within this workspace. | MIT |
| to-spec | Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed. | MIT |
| to-tickets | Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published to the configured tracker (edges as text in one file per ticket locally, or native blocking links on a real tracker). | MIT |
| triage | Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs. | MIT |
| wayfinder | Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on your issue tracker, and resolve them one at a time until the way to the destination is clear. | MIT |
| wizard | Generate an interactive bash wizard that walks a human through steps only they can perform. Use when provisioning infrastructure, setting up credentials or CI secrets, walking an unfamiliar third-party dashboard, or running a one-off migration or cutover. Don't invoke this for steps the agent can perform itself. | MIT |
| writing-beats | Writing, exploit; assemble raw material into a journey of beats, grounding each term before a beat leans on it. | MIT |
| writing-fragments | Writing, explore: mine raw fragments, no structure yet. | MIT |
| writing-shape | Writing, exploit: shape raw material into an article, paragraph by paragraph. | MIT |

### [vercel-labs/skills](https://github.com/vercel-labs/skills)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| find-skills | Helps users discover and install agent skills. Use when the user asks to find or install a skill, or asks whether one exists for a task. Skip ordinary how-to questions that need no new capability. | MIT |

### 레포 `skills/`에 들어 있는 스킬

직접 만든 스킬과, 원본에서 사라졌거나 이름이 바뀐 스킬의 사본입니다.

#### 이 레포

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| consult-slide-maker | 컨설팅 품질 슬라이드(경영회의에서 "읽고 끝"이 아니라 "결정하고 끝"나는 자료)를 5공정(단언→논리→형 선택→규준 묘화→계측 검증)으로 설계하고 설계도·HTML·편집 가능한 pptx로 낸다. 48가지 도해 형과 견본 10장, 헤드·레이아웃 기계 검사 스크립트 포함. "컨설팅 슬라이드", "경영회의 자료", "제안서 슬라이드", "회의록으로 제안 자료", "BCG/맥킨지 스타일 장표", "헤드 메시지", "우치타식" 요청에 쓴다. | MIT |
| g-c-design-system | 컴포넌트 디자인 시스템 구축 (샘플 화면 포함) | MIT |
| lookbook | design-lookbook 프리셋을 현재 프로젝트에 적용한다. "3번으로 만들어줘", "3-a로 대시보드 짜줘", "3-r212로 만들어줘"처럼 번호(선택적 변형)로 디자인 컨셉을 지정하는 요청을 처리한다. 소비 전용 — 프리셋 추가·수정은 하지 않는다. | MIT |
| research-sources | API 기반 1차 자료 수집 플레이북 라우터. 국내 논문(KCI·ScienceON), 해외 색인(OpenAlex·Crossref·Semantic Scholar), 건설·EPC 회색문헌(CODIL·공공데이터포털·ENR)을 WebSearch가 아니라 API/WebFetch로 정확하게 긁어올 때 사용. 트리거 — "KCI에서 찾아줘", "국내 논문 API로 수집", "이 DOI 서지 확정", "인용 네트워크 확장", "CODIL 자료", "발주 동향 자료", "학술 검색 한도 아껴서". /research-prompter:design·:run 파이프라인이 도메인 프로토콜을 부착할 때도 이 스킬을 읽는다. | MIT |

#### [bitjaru/styleseed](https://github.com/bitjaru/styleseed)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| ss-a11y | Audit a component or page for accessibility issues and fix them | MIT |
| ss-audit | Audit screens for UX issues using Nielsen's heuristics and modern mobile UX best practices | MIT |
| ss-component | Generate a new UI component following the StyleSeed design conventions | MIT |
| ss-copy | Generate UX microcopy (button labels, error messages, empty states, toasts) following a casual-but-polite voice and tone | MIT |
| ss-feedback | Add appropriate user feedback states (loading, success, error, empty) to a component or page | MIT |
| ss-flow | Design user flows and navigation structure following proven UX patterns | MIT |
| ss-lint | Quick automated lint — detects common design system violations in seconds | MIT |
| ss-motion | Apply a named StyleSeed motion to a component — either one of the 5 personality seeds (Spring/Silk/Snap/Float/Pulse × entrance/exit/hover/press/layout) or a distinctive keyword move from the motion library (toggle-flip, toggle-curtain, reveal-blur, pop-in, shimmer, …). Translates vibe words into framer-motion code from one source of truth. | MIT |
| ss-page | Scaffold a new mobile page/screen using the StyleSeed layout patterns | MIT |
| ss-pattern | Generate a composed UI pattern (card layout, list, form section, grid, etc.) using design system primitives | MIT |
| ss-review | Review UI code for design system compliance, accessibility, and best practices | MIT |
| ss-score | Score a UI file's design quality 0-100 against StyleSeed's design language — per-category breakdown, the worst offenders, and a prioritized fix list. A quantified version of /ss-review. | MIT |
| ss-setup | Interactive setup wizard — guides you step-by-step to configure the design system for your project | MIT |
| ss-tokens | View, add, or modify design tokens in the StyleSeed design system | MIT |
| ss-update | Update StyleSeed engine in your project — analyzes what's outdated and updates safely | MIT |
| styleseed-design-review | Reviews UI/frontend code and tells you exactly why it "looks AI-generated" — then how to fix it. Use it when a React/Tailwind/HTML interface looks off, generic, or unfinished, when you want a design score before shipping, or when asked to make UI look more professional, polished, or "designed, not generated." Self-contained; based on the open-source StyleSeed design engine. | MIT |

#### [mattpocock/skills](https://github.com/mattpocock/skills)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| caveman | Ultra-compressed communication mode. Cuts token usage ~75% by dropping filler, articles, and pleasantries while keeping full technical accuracy. Use when user says "caveman mode", "talk like caveman", "use caveman", "less tokens", "be brief", or invokes /caveman. | MIT |
| design-an-interface | Generate multiple radically different interface designs for a module using parallel sub-agents. Use when user wants to design an API, explore interface options, compare module shapes, or mentions "design it twice". | MIT |
| diagnose | Disciplined diagnosis loop for hard bugs and performance regressions. Reproduce → minimise → hypothesise → instrument → fix → regression-test. Use when user says "diagnose this" / "debug this", reports a bug, says something is broken/throwing/failing, or describes a performance regression. | MIT |
| edit-article | Edit and improve articles by restructuring sections, improving clarity, and tightening prose. Use when user wants to edit, revise, or improve an article draft. | MIT |
| obsidian-vault | Search, create, and manage notes in the Obsidian vault with wikilinks and index notes. Use when user wants to find, create, or organize notes in Obsidian. | MIT |
| qa | Interactive QA session where user reports bugs or issues conversationally, and the agent files GitHub issues. Explores the codebase in the background for context and domain language. Use when user wants to report bugs, do QA, file issues conversationally, or mentions "QA session". | MIT |
| request-refactor-plan | Create a detailed refactor plan with tiny commits via user interview, then file it as a GitHub issue. Use when user wants to plan a refactor, create a refactoring RFC, or break a refactor into safe incremental steps. | MIT |
| resolving-merge-conflicts | Use when you need to resolve an in-progress git merge/rebase conflict. | MIT |
| review | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes — Standards (does the code follow this repo's documented coding standards?) and Spec (does the code match what the originating issue/PRD asked for?). Runs both reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X". | MIT |
| to-issues | Break a plan, spec, or PRD into independently-grabbable issues on the project issue tracker using tracer-bullet vertical slices. Use when user wants to convert a plan into issues, create implementation tickets, or break down work into issues. | MIT |
| to-prd | Turn the current conversation context into a PRD and publish it to the project issue tracker. Use when user wants to create a PRD from the current context. | MIT |
| ubiquitous-language | Extract a DDD-style ubiquitous language glossary from the current conversation, flagging ambiguities and proposing canonical terms. Saves to UBIQUITOUS_LANGUAGE.md. Use when user wants to define domain terms, build a glossary, harden terminology, create a ubiquitous language, or mentions "domain model" or "DDD". | MIT |
| write-a-skill | Create new agent skills with proper structure, progressive disclosure, and bundled resources. Use when user wants to create, write, or build a new skill. | MIT |
| writing-great-skills | Reference for writing and editing skills well — the vocabulary and principles that make a skill predictable. | MIT |
| zoom-out | Tell the agent to zoom out and give broader context or a higher-level perspective. Use when you're unfamiliar with a section of code or need to understand how it fits into the bigger picture. | MIT |

#### [morluto/rea](https://github.com/morluto/rea)

| 스킬 | 설명 | 라이선스 |
|---|---|---|
| reverse-engineer-anything | Reverse engineer native, managed, Electron/JavaScript, packaged, firmware, and browser targets with REA. Use shipped-artifact or requested runtime evidence to explain features, compare versions, decompile code, or guide a reconstruction. Skip REA for ordinary source-repository architecture analysis. | MIT |
<!-- skill-list:end -->

**tech-diagram**
[Xie Shijie](https://github.com/coder-xieshijie)의 기술 다이어그램 스킬입니다. 설계 문서·PR·발표용 그림을 편집 가능한 HTML과 레이아웃을 검사한 PNG로 그립니다. 스타일은 네 가지입니다.
- `sketch` (기본): MiniMax 손그림. 점무늬 따뜻한 종이 바탕, 산호색 초점, 빗금 그림자
- `minimax`: MiniMax 엔지니어링. 같은 색의 둥근 벡터 SVG. 기술 보고서와 수치 비교에 맞음
- `morandi`: 모란디 블루프린트. 저채도 9색 역할 구분과 모듈 번호. 모듈이 많은 시스템 구성도에 맞음
- `draft`: 초안 손그림. 아이보리 바탕의 굵은 직각 선과 세리프. 화이트보드·논문 삽화 느낌

## 플러그인

| 플러그인 | 마켓플레이스 |
|---|---|
| superpowers, frontend-design | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) |
| claude-hud | [jarrodwatts/claude-hud](https://github.com/jarrodwatts/claude-hud) |
| hwpx-plugin | [airmang/hwpx-skill](https://github.com/airmang/hwpx-skill) |
| security-audit | [KORThomasJeong/claude-security-audit](https://github.com/KORThomasJeong/claude-security-audit) |
| ph | [KORThomasJeong/planning-helper-kit](https://github.com/KORThomasJeong/planning-helper-kit) |
| research-prompter | [KORThomasJeong/claude-research-prompter](https://github.com/KORThomasJeong/claude-research-prompter) |
| impeccable | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) |
| ui-ux-pro-max | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| kordoc | [chrisryugj/kordoc](https://github.com/chrisryugj/kordoc) (MCP 서버까지 쓰려면 `npx -y kordoc setup` 따로 실행) |
| hq | 이 레포(`.claude-plugin/marketplace.json`, `plugins/hq`) — 아래 [hq 플러그인](#hq-플러그인본부에-맡기기) |
| telegram (선택) | anthropics/claude-plugins-official (봇 토큰을 PC마다 따로 설정) |

플러그인은 설치할 때 각 마켓플레이스에서 받습니다. 스킬처럼 레포에 고정하지 않습니다.

**`herdr/`에 든 것**
- herdr 에이전트 그리드: 레이아웃 `grid.json`(빈 템플릿)과 mod 5개(`grid-bar`, `grid-cell`, `grid-picker`, `grid-agents`, `grid-spaces`)

**일부러 뺀 것**
- `mattpocock-skills` 플러그인: 레포에 고정한 mattpocock 스킬과 겹침
- `context7`, `loop-runner` 플러그인: 쓰지 않아 제외
- `c-monitor` 플러그인·마켓플레이스: 상태줄 연결을 끊어 제외
- 특정 프로젝트 전용 스킬: 그 프로젝트의 `.claude/skills`에 두는 것이 맞음
- claude.ai 계정 스킬(`~/.claude/skills/synced`): 같은 계정으로 로그인하면 자동으로 들어옴
- `settings.json`, 토큰, MCP 서버 설정: PC마다 다르거나 비밀값이 있음 (hq 플러그인의 MCP 서버는 주소만 들어 있고 토큰은 환경 변수)

## herdr 에이전트 그리드

[herdr](https://herdr.dev) 앱에서 여러 서버의 에이전트를 한 화면에 바둑판처럼 모아 보는 레이아웃입니다. 전체 설치를 하면 함께 깔리고, 그리드만 따로 설치할 수도 있습니다(Claude Code 없어도 됨).

```powershell
# Windows (PowerShell)
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/KORThomasJeong/claude-setup/main/install.ps1))) -HerdrOnly
```
```sh
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/KORThomasJeong/claude-setup/main/install.sh | sh -s -- --herdr-only
```

설치 후 herdr 창에서 `ctrl-shift-l`로 바꿉니다. 사용법과 고치는 법은 [herdr/README.md](herdr/README.md)에 있습니다.

## 새 플러그인·스킬을 추가해서 다른 PC에도 퍼뜨리기

어느 PC에서든 평소처럼 설치한 뒤 `export`로 레포에 올리면 됩니다.

```sh
# 1) 평소처럼 설치
claude plugin marketplace add owner/repo
claude plugin install 이름@마켓플레이스
# 또는 ~/.claude/skills/새스킬/SKILL.md 를 직접 만들기
# 원본 스킬을 레포에 고정하려면 manifest.json 에 원본과 스킬 이름을 적은 뒤
# node setup.mjs update-skills

# 2) 레포에 반영
cd ~/.claude-setup
node setup.mjs status              # 이 PC에만 있는 것 미리 보기
node setup.mjs export --push       # manifest.json·skills/ 갱신 → 커밋 → 푸시

# 3) 다른 PC에서는 설치 명령을 다시 실행
```

`export`는 이 PC의 상태를 이렇게 나눠 담습니다.

| 이 PC에 있는 것 | 레포에 들어가는 곳 |
|---|---|
| GitHub/git 마켓플레이스 | `manifest.json` → `marketplaces` |
| user 범위로 설치한 플러그인 | `manifest.json` → `plugins` |
| 직접 만든 스킬 | `skills/<이름>/`에 원본 복사 |
| `skills.lock.json`에 있는 고정 스킬 | 넣지 않음. 갱신은 `node setup.mjs update-skills` |

- **추가만 합니다.** 어떤 PC에서 지운 것이 manifest에서 빠지지 않습니다. 빼려면 `manifest.json`이나 `skills/`를 직접 고치고, 다시 들어오지 않게 `ignorePlugins`/`ignoreSkills`에 넣으세요.
- **공개 레포라서 비밀값을 검사합니다.** GitHub·Anthropic·OpenAI·AWS·Slack·텔레그램 토큰이나 개인키 형식의 문자열이 있으면 커밋·푸시를 멈춥니다. 그래도 스킬 안에 내부 주소나 개인 정보가 없는지는 직접 확인하세요.

### 직접 만든 스킬을 고쳤을 때

`skills/`에 이미 있는 스킬은 export해도 덮어쓰지 않습니다. PC마다 버전이 다를 수 있어서, 그냥 두면 마지막에 export한 쪽이 이기기 때문입니다. 고친 PC에서 명시해서 올리세요.

```sh
node setup.mjs export --overwrite 스킬이름 --push     # 여러 개 가능, 전부는 --overwrite-all
```

레포의 `skills/스킬이름/`을 직접 고쳐서 커밋해도 됩니다.

## manifest.json 형식

```jsonc
{
  "marketplaces": [{ "name": "마켓플레이스 이름", "repo": "owner/repo" }],   // git 주소는 "url"
  "plugins": [
    { "id": "플러그인@마켓플레이스" },
    { "id": "...", "optional": true, "note": "기본 설치에서 빠지는 이유" }
  ],
  "skillPackages": [],   // 라이선스 때문에 고정하지 못한 스킬만 설치 때 받음. 지금은 비어 있음
  "ignorePlugins": ["export 때 무시할 플러그인"],
  "ignoreMarketplaces": ["export 때 무시할 마켓플레이스"],
  "ignoreSkills": ["export 때 무시할 스킬"]
}
```

## 포크해서 쓰기

1. 이 레포를 포크하거나 새 레포로 복사합니다.
2. `manifest.json`과 `skills/`를 내 구성으로 바꿉니다. 이미 쓰고 있는 PC가 있다면 `manifest.json`을 비운 뒤 그 PC에서 `node setup.mjs export`를 실행하면 채워집니다.
3. 설치할 때 레포 주소를 바꿔 줍니다. `install.ps1`·`install.sh`의 `REPO_URL` 기본값을 고치거나, 환경변수로 넘기면 됩니다.

```sh
CLAUDE_SETUP_REPO=https://github.com/나/claude-setup.git sh install.sh
```

받는 위치는 `CLAUDE_SETUP_DIR`로 바꿀 수 있습니다 (기본 `~/.claude-setup`).

## hq 플러그인(본부에 맡기기)

이 레포는 그 자체로 마켓플레이스(`claude-setup`)이기도 합니다. 여기에 든 `hq` 플러그인은 개인 본부(hq)의 일꾼 풀에 오래 걸리는 GitHub 저장소 코드 작업을 맡기고, 끝나면 PR 주소와 SHA를 받아 옵니다.

- MCP 서버 `hq`(`https://hq-mcp.heerak.kr/mcp`): 도구 `delegate`·`wait_result`·`list_delegations`. Claude Code에서는 `mcp__plugin_hq_hq__…`로 보입니다.
- 스킬 `hq:delegate`: 맡기기 → `.hq/delegations.json`에 기록 → `wait_result` 되풀이 → `gh pr view`로 PR·SHA 확인. 새 세션에서는 `.hq/delegations.json`이나 `list_delegations`로 회수합니다.
- 설치 마지막 단계가 `~/.claude/CLAUDE.md`에 `<!-- hq-plugin -->` 표식이 붙은 한 줄을 넣습니다(파일이 없으면 만들고, 몇 번을 실행해도 한 줄).

**토큰은 레포에 넣지 않습니다.** `plugins/hq/.mcp.json`은 `Authorization: Bearer ${HQ_MCP_TOKEN}`처럼 환경 변수 이름만 적혀 있고, 값은 PC마다 OS 환경 변수로 넣습니다. 본부 **설정 › 봇·MCP 토큰**에서 PC마다 하나씩 만드세요.

```powershell
setx HQ_MCP_TOKEN "<토큰>"        # Windows: 새 터미널·Claude Code부터 보입니다
```
```sh
echo "export HQ_MCP_TOKEN='<토큰>'" >> ~/.zshrc   # macOS·Linux: 쓰는 셸의 rc 파일
```

토큰이 없으면 설치가 경고만 하고 넘어갑니다(hq 도구가 붙지 않을 뿐 다른 것은 그대로). 서버(VPS)에는 넣지 않습니다.

## 올리기 전 검사

공개 레포라서 `export`가 커밋 전에 비밀값 형식(GitHub·Anthropic·AWS·텔레그램 토큰, 개인 키, 본부 `hqm_`/`hqb_`/`hqc_`/`hqd_` 토큰)을 찾고, 있으면 멈춥니다. 직접 고친 뒤에는 따로 돌려 볼 수 있습니다.

```sh
node setup.mjs check          # manifest.json·skills.lock.json·skills/·plugins/·.claude-plugin/ 검사, 있으면 exit 1
node --test test/*.mjs        # setup.mjs 와 스킬 고정 시험. 고정한 스킬 안의 시험은 같이 돌리지 않음
```

## 주의

- `reverse-engineer-anything`은 `rea` MCP 서버(`npx -y rea-agents@6.7.0 mcp`)가 있어야 동작합니다. MCP 서버는 이 레포가 설치하지 않습니다.
- `consult-slide-maker`는 `python-pptx`가 필요합니다. 원작자의 견본 pptx·이미지는 레포에 없으니, 설치한 PC에서 `python ~/.claude/skills/consult-slide-maker/scripts/fetch_assets.py`를 한 번 실행해 스킬의 `assets/`에 받으세요.
- 스킬 폴더의 `.localonly`에 적힌 경로(예: `assets/`)는 그 PC 전용입니다. `install`은 지우지 않고, `export`는 레포로 가져오지 않습니다.
- `research-sources`는 `KCI_API_KEY`, `SCIENCEON_TOKEN` 같은 키를 환경변수에서 읽습니다.
- `tech-diagram`의 PNG 렌더에는 Google Chrome 또는 Chromium이 필요합니다. 경로가 기본 위치가 아니면 `CHROME`에 실행 파일을 넣습니다. 원본 레포는 Node.js 24 이상을 요구합니다. `draft` 스타일의 한자 세리프(Noto Serif SC)는 글꼴이 없으면 Google Fonts에서 받습니다. Chrome·Node 24·글꼴은 이 레포가 설치하지 않습니다.
- Windows에서는 일부 마켓플레이스의 경로가 260자를 넘어서, `install.ps1`이 `git config --global core.longpaths true`를 켭니다.
- 스킬은 에이전트 권한으로 실행됩니다. 남의 구성을 설치하기 전에 내용을 한 번 훑어보세요.

## 라이선스

이 레포의 스크립트와 직접 만든 스킬은 [MIT](LICENSE)입니다. 다른 프로젝트에서 가져온 스킬의 출처와 저작권은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있습니다. 고정한 스킬 폴더에도 원본 LICENSE와, 있으면 NOTICE·THIRD_PARTY_NOTICES를 함께 둡니다.
