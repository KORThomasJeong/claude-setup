# claude-setup

Claude Code 플러그인과 스킬을 여러 PC·서버에 한 번에 설치하고, 계속 맞춰 두는 레포입니다.

- 설치할 목록은 `manifest.json` 한 파일에 있습니다 (마켓플레이스, 플러그인, 라이선스 때문에 설치 때 받는 스킬).
- 원본에서 받아 고정한 스킬은 `skills/vendor/<owner>__<repo>/<스킬>/`에 있고, 커밋·라이선스·받은 날은 `skills.lock.json`에 있습니다.
- 직접 만든 스킬과 원본 레포에서 사라진 스킬은 `skills/<이름>/`에 원본째 들어 있습니다.
- 설치 명령을 다시 실행하면 PC의 플러그인과, 레포에 고정한 스킬 사본이 맞춰집니다. 원본 스킬의 새 버전은 `update-skills`로 레포에 받은 뒤에 따라옵니다.
- 어느 PC에서 새로 설치한 것은 `export` 한 번으로 레포에 올리고, 다른 PC에서 다시 설치하면 따라옵니다.

제 개인 구성이지만 공개해 두었으니 그대로 쓰거나, 포크해서 `manifest.json`만 바꿔 써도 됩니다. ([포크해서 쓰기](#포크해서-쓰기))

## 빠른 설치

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

## 업데이트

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
4. `skillPackages`에 남은 스킬만 `npx skills add`로 받음. 지금은 비어 있음
5. `skills/`의 직접 만든 스킬과 사라진 스킬 사본을 `~/.claude/skills`에 복사. 내용이 다르면 기존 것을 `~/.claude/skills-backup/<시각>/`에 백업하고 교체
6. herdr가 있으면 `herdr/`의 그리드 mod를 `~/.config/herdr-app`에 복사. 바뀐 mod는 `grid-backup/<시각>/`에 백업하고 교체하며, 이미 있는 `layouts/grid.json`(칸 구성)은 건드리지 않음
7. hq 플러그인을 설치했으면 `~/.claude/CLAUDE.md`에 안내 한 줄을 맞춤

manifest에서 빠진 항목을 PC에서 지우지는 않습니다.

## 새 플러그인·스킬을 추가해서 다른 PC에도 퍼뜨리기

어느 PC에서든 평소처럼 설치한 뒤 `export`로 레포에 올리면 됩니다.

```sh
# 1) 평소처럼 설치
claude plugin marketplace add owner/repo
claude plugin install 이름@마켓플레이스
# 또는 ~/.claude/skills/새스킬/SKILL.md 를 직접 만들기
# 원본 스킬을 레포에 고정하려면 manifest.json 의 skillPackages 에 적은 뒤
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
| `npx skills add`로 설치한 스킬 (`~/.agents/.skill-lock.json`) | `manifest.json` → `skillPackages` |
| 패키지 스킬을 손으로 복사해 둔 폴더 (원본 레포에 같은 이름이 있음) | `skillPackages`에 이름만 추가 |
| 원본 레포에서 사라진 스킬, 직접 만든 스킬 | `skills/<이름>/`에 원본 복사 |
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
  "skillPackages": [{ "source": "owner/repo", "skills": ["이름", "..."] }],   // 설치 때 받는 스킬. 고정에 성공하면 여기서 빠짐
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

## 지금 들어 있는 것

**플러그인**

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

**고정한 스킬** (`skills/vendor/`, 설치할 때 레포 사본만 복사)
- [mattpocock/skills](https://github.com/mattpocock/skills) 30개 (MIT)
- [vercel-labs/skills](https://github.com/vercel-labs/skills): find-skills (MIT)
- [awslabs/agent-plugins](https://github.com/awslabs/agent-plugins): aws-architecture-diagram (Apache-2.0)
- [coder-xieshijie/dev-skills](https://github.com/coder-xieshijie/dev-skills): tech-diagram만 (MIT). 같은 레포의 나머지 스킬은 넣지 않음

원본을 다시 받아 고정본을 바꾸려면:

```sh
node setup.mjs update-skills              # 전부. 원본 기본 브랜치
node setup.mjs update-skills tech-diagram # 이름만
node setup.mjs update-skills --ref v0.27.0 tech-diagram
```

바뀐 파일과 이전 커밋 → 새 커밋을 스킬마다 출력합니다. 라이선스가 재배포를 허용하지 않으면 고정하지 않고 `skillPackages`에 남겨, 설치할 때만 받습니다. 매주 월요일 GitHub Actions가 같은 명령을 돌리고, 바뀐 것이 있으면 PR 하나만 엽니다. 자동으로 병합하지 않습니다.

**tech-diagram**
[Xie Shijie](https://github.com/coder-xieshijie)의 기술 다이어그램 스킬입니다. 설계 문서·PR·발표용 그림(아키텍처, 흐름, 시퀀스, 상태 기계, 스키마, 정량 차트 등)을 편집 가능한 HTML과 레이아웃을 검사한 PNG로 그립니다. 스타일은 네 가지입니다.
- `sketch` (기본): MiniMax 손그림. 점무늬 따뜻한 종이 바탕, 산호색 초점, 빗금 그림자
- `minimax`: MiniMax 엔지니어링. 같은 색의 둥근 벡터 SVG. 기술 보고서와 수치 비교에 맞음
- `morandi`: 모란디 블루프린트. 저채도 9색 역할 구분과 모듈 번호. 모듈이 많은 시스템 구성도에 맞음
- `draft`: 초안 손그림. 아이보리 바탕의 굵은 직각 선과 세리프. 화이트보드·논문 삽화 느낌

**`skills/`에 든 것**
- 직접 만든 스킬: research-sources(국내외 논문·건설 자료 API 수집), lookbook(design-lookbook 프리셋 적용), g-c-design-system, consult-slide-maker(우치타식 컨설팅 슬라이드 설계·pptx 생성·헤드/레이아웃 검사)
- 원본에서 사라졌거나 이름이 바뀐 스킬의 사본: mattpocock 옛 스킬(caveman, diagnose, to-prd, setup-pre-commit 등), styleseed(ss-*, styleseed-design-review), reverse-engineer-anything

**`herdr/`에 든 것**
- herdr 에이전트 그리드: 레이아웃 `grid.json`(빈 템플릿)과 mod 5개(`grid-bar`, `grid-cell`, `grid-picker`, `grid-agents`, `grid-spaces`)

**일부러 뺀 것**
- `mattpocock-skills` 플러그인: 레포에 고정한 mattpocock 스킬과 겹침
- `context7`, `loop-runner` 플러그인: 쓰지 않아 제외
- `c-monitor` 플러그인·마켓플레이스: 상태줄 연결을 끊어 제외
- 특정 프로젝트 전용 스킬: 그 프로젝트의 `.claude/skills`에 두는 것이 맞음
- claude.ai 계정 스킬(`~/.claude/skills/synced`): 같은 계정으로 로그인하면 자동으로 들어옴
- `settings.json`, 토큰, MCP 서버 설정: PC마다 다르거나 비밀값이 있음 (hq 플러그인의 MCP 서버는 주소만 들어 있고 토큰은 환경 변수)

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
