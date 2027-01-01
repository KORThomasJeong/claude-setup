#!/usr/bin/env node
// Claude Code 플러그인·스킬 동기화 스크립트
//
//   node setup.mjs install [--with-optional] [--dry-run]   manifest.json 기준으로 설치·업데이트
//   node setup.mjs export  [--push] [--dry-run]            현재 PC 상태를 manifest.json / skills/ 에 반영
//                          [--overwrite 이름... | --overwrite-all]  레포에 이미 있는 스킬을 이 PC 버전으로 교체
//   node setup.mjs status                                   manifest와 현재 PC 차이만 보기
//   node setup.mjs check                                    올리기 전 비밀값 검사(manifest·skills/·plugins/·.claude-plugin/)
//   node setup.mjs herdr   [--reset-layout] [--dry-run]     herdr 에이전트 그리드(herdr/)만 설치·업데이트
//   node setup.mjs herdr export                             이 PC의 그리드 mod 수정본을 레포 herdr/ 로 가져오기
//   node setup.mjs update-skills [이름...] [--ref 이름] [--dry-run]
//                                                          고정해 둔 스킬을 원본에서 다시 받아 skills/vendor 와 skills.lock.json 을 갱신
//
// 원칙: 추가만 한다. manifest에서 빠진 항목을 PC에서 지우거나, PC에 없는 항목을 manifest에서 지우지 않는다.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLock, updateSkills, vendoredSkills } from './vendor.mjs';

const REPO = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST = path.join(REPO, 'manifest.json');
const REPO_SKILLS = path.join(REPO, 'skills');
const HOME = os.homedir();
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude');
const USER_SKILLS = path.join(CLAUDE_DIR, 'skills');
const AGENTS_LOCK = path.join(HOME, '.agents', '.skill-lock.json');
const IS_WIN = process.platform === 'win32';
const REPO_HERDR = path.join(REPO, 'herdr');
const HERDR_HOME = process.env.HERDR_APP_HOME || path.join(HOME, '.config', 'herdr-app');
const GRID_MODS = ['grid-bar', 'grid-cell', 'grid-picker', 'grid-agents', 'grid-spaces'];
// 이 레포 자체가 마켓플레이스(claude-setup)다. hq 플러그인은 본부 MCP 토큰을 환경 변수로만 받는다
const HQ_PLUGIN = 'hq@claude-setup';
const HQ_TOKEN_ENV = 'HQ_MCP_TOKEN';
export const HQ_MARK = '<!-- hq-plugin -->';
export const HQ_LINE = `${HQ_MARK} 오래 걸리는 GitHub 저장소 코드 작업은 hq:delegate 스킬로 본부 일꾼 풀에 맡길 수 있다(HQ_MCP_TOKEN 필요).`;

// 네이티브 설치본(~/.local/bin/claude)이 PATH에 없는 셸(ssh 비로그인 등)에서도 찾도록
{
  const localBin = path.join(HOME, '.local', 'bin');
  const sep = IS_WIN ? ';' : ':';
  if (fs.existsSync(path.join(localBin, IS_WIN ? 'claude.exe' : 'claude')) &&
      !(process.env.PATH || '').split(sep).includes(localBin)) {
    process.env.PATH = localBin + sep + (process.env.PATH || '');
  }
}

const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (f) => argv.includes(f);
const DRY = flag('--dry-run');

const log = (...a) => console.log(...a);
const warn = (...a) => console.log('  [경고]', ...a);

function readJson(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
}
function writeJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}
function run(bin, args, { quiet = false, allowFail = true } = {}) {
  if (DRY) { log(`  (dry-run) ${bin} ${args.join(' ')}`); return { status: 0, stdout: '' }; }
  const opts = { encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit', env: process.env };
  // Windows에서는 npx.cmd 등을 찾기 위해 셸 경유. 인자는 직접 따옴표로 감싸 한 줄로 넘긴다.
  const r = IS_WIN
    ? spawnSync([bin, ...args.map((a) => (/[\s*&|<>^"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a))].join(' '), { ...opts, shell: true })
    : spawnSync(bin, args, opts);
  if (r.status !== 0 && !allowFail) throw new Error(`${bin} ${args.join(' ')} 실패 (exit ${r.status})`);
  return r;
}
function has(bin) {
  const r = IS_WIN
    ? spawnSync(`where ${bin}`, { encoding: 'utf8', shell: true })
    : spawnSync('which', [bin], { encoding: 'utf8' });
  return r.status === 0;
}

// ---------------------------------------------------------------------------
// 현재 PC 상태 읽기
// ---------------------------------------------------------------------------
function localMarketplaces() {
  const j = readJson(path.join(CLAUDE_DIR, 'plugins', 'known_marketplaces.json'), {});
  const out = {};
  for (const [name, v] of Object.entries(j)) {
    const s = v.source || {};
    if (s.source === 'github' && s.repo) out[name] = { name, repo: s.repo };
    else if (s.source === 'git' && s.url) out[name] = { name, url: s.url };
    // directory(로컬 경로) 마켓플레이스는 다른 PC에서 의미가 없어 제외
  }
  return out;
}
function localPlugins() {
  const j = readJson(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), { plugins: {} });
  const ids = [];
  for (const [id, entries] of Object.entries(j.plugins || {})) {
    if ((entries || []).some((e) => e.scope === 'user')) ids.push(id);
  }
  return ids;
}
function localLock() {
  return readJson(AGENTS_LOCK, { skills: {} }).skills || {};
}
function isRealDir(p) {
  try { const st = fs.lstatSync(p); return st.isDirectory() && !st.isSymbolicLink(); } catch { return false; }
}
function resolveSkillDir(name) {
  // ~/.claude/skills/<name> 이 링크면 실제 위치를 따라간다
  const p = path.join(USER_SKILLS, name);
  try { return fs.realpathSync(p); } catch { return null; }
}

// ---------------------------------------------------------------------------
// 파일 유틸
// ---------------------------------------------------------------------------
function listFiles(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p, base));
    else if (e.isFile()) out.push(path.relative(base, p));
  }
  return out.sort();
}
// 스킬 폴더의 .localonly 에 적힌 경로(한 줄에 하나, 예: assets/)는 "이 PC 전용"이다.
// 비교·교체·export에서 빼고, 설치할 때 지우지 않는다. 남의 저작물처럼 공개 레포에 올리면 안 되는 파일용.
function localOnly(...dirs) {
  const pre = [];
  for (const d of dirs) {
    const f = path.join(d, '.localonly');
    if (!fs.existsSync(f)) continue;
    for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const s = l.trim().replace(/\\/g, '/');
      if (s && !s.startsWith('#')) pre.push(s);
    }
  }
  return (rel) => pre.some((p) => rel.replace(/\\/g, '/').startsWith(p));
}
function sameTree(a, b) {
  if (!fs.existsSync(a) || !fs.existsSync(b)) return false;
  const lo = localOnly(a, b);
  const fa = listFiles(a).filter((f) => !lo(f)), fb = listFiles(b).filter((f) => !lo(f));
  if (fa.join('\n') !== fb.join('\n')) return false;
  return fa.every((f) => fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f))));
}
// 스킬 복사: .localonly 경로는 src에서 가져가지 않고, dst에 있던 것은 남긴다
function copySkill(src, dst) {
  const lo = localOnly(src, dst);
  if (fs.existsSync(dst)) {
    for (const f of listFiles(dst)) if (!lo(f)) fs.rmSync(path.join(dst, f), { force: true });
  }
  fs.mkdirSync(dst, { recursive: true });
  for (const f of listFiles(src)) {
    if (lo(f)) continue;
    fs.mkdirSync(path.dirname(path.join(dst, f)), { recursive: true });
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
}
function copyTree(src, dst, skip = () => false) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(dst, { recursive: true });
  for (const f of listFiles(src)) {
    if (skip(f)) continue;
    fs.mkdirSync(path.dirname(path.join(dst, f)), { recursive: true });
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
}

// ---------------------------------------------------------------------------
// herdr 에이전트 그리드 (repo herdr/ → ~/.config/herdr-app)
// ---------------------------------------------------------------------------
// herdr가 mod 폴더에 써 두는 타입 파일(*.d.ts)은 레포에 넣지도, 비교하지도 않는다.
const herdrSkip = (f) => f.endsWith('.d.ts');
function sameMod(a, b) {
  if (!fs.existsSync(a) || !fs.existsSync(b)) return false;
  const fa = listFiles(a).filter((f) => !herdrSkip(f)), fb = listFiles(b).filter((f) => !herdrSkip(f));
  if (fa.join('\n') !== fb.join('\n')) return false;
  return fa.every((f) => fs.readFileSync(path.join(a, f)).equals(fs.readFileSync(path.join(b, f))));
}
function herdrInstall() {
  const out = { ok: [], skip: [] };
  if (!fs.existsSync(HERDR_HOME)) {
    log(`  herdr 앱 폴더(${HERDR_HOME})가 없어 건너뜁니다. herdr를 한 번 실행한 뒤 다시 하세요.`);
    out.skip.push('herdr 그리드');
    return out;
  }
  const backupRoot = path.join(HERDR_HOME, 'grid-backup', new Date().toISOString().replace(/[:.]/g, '-'));
  const backup = (p, name) => {
    if (DRY) return;
    fs.mkdirSync(backupRoot, { recursive: true });
    fs.cpSync(p, path.join(backupRoot, name), { recursive: true });
  };
  for (const name of GRID_MODS) {
    const src = path.join(REPO_HERDR, 'mods', name);
    const dst = path.join(HERDR_HOME, 'mods', name);
    if (!fs.existsSync(src)) { warn(`레포에 herdr/mods/${name} 이 없습니다.`); continue; }
    if (sameMod(src, dst)) { log(`  - mods/${name}: 변경 없음`); continue; }
    if (fs.existsSync(dst)) { backup(dst, name); log(`  - mods/${name}: 기존 것을 백업하고 교체`); }
    else log(`  - mods/${name}: 복사`);
    if (!DRY) copyTree(src, dst, herdrSkip);
    out.ok.push(name);
  }
  // 레이아웃은 칸 구성(터미널 주소)이 PC마다 달라서 이미 있으면 건드리지 않는다.
  const lsrc = path.join(REPO_HERDR, 'layouts', 'grid.json');
  const ldst = path.join(HERDR_HOME, 'layouts', 'grid.json');
  if (fs.existsSync(ldst) && !flag('--reset-layout')) {
    log('  - layouts/grid.json: 이미 있어 그대로 둠 (칸 구성 유지, 초기화는 --reset-layout)');
  } else {
    if (fs.existsSync(ldst)) { backup(ldst, 'grid.json'); log('  - layouts/grid.json: 기존 것을 백업하고 빈 그리드로 초기화'); }
    else log('  - layouts/grid.json: 복사 (빈 그리드)');
    if (!DRY) { fs.mkdirSync(path.dirname(ldst), { recursive: true }); fs.copyFileSync(lsrc, ldst); }
    out.ok.push('layouts/grid.json');
  }
  if (fs.existsSync(backupRoot)) log(`  백업 위치: ${backupRoot}`);
  log('  herdr 창에서 ctrl-shift-l 로 "에이전트 그리드"로 바꾸세요 (또는: herdr-app do layout.switch --name grid)');
  return out;
}
function herdrExport() {
  const changed = [];
  for (const name of GRID_MODS) {
    const src = path.join(HERDR_HOME, 'mods', name);
    const dst = path.join(REPO_HERDR, 'mods', name);
    if (!fs.existsSync(src)) { warn(`이 PC에 mods/${name} 이 없습니다.`); continue; }
    if (sameMod(src, dst)) continue;
    changed.push(name);
    if (!DRY) copyTree(src, dst, herdrSkip);
  }
  if (!changed.length) { log('레포의 herdr/mods 와 이 PC의 그리드 mod가 같습니다.'); return; }
  log(`가져온 mod: ${changed.join(', ')}`);
  log('layouts/grid.json 은 이 PC의 터미널 주소가 들어 있어 가져오지 않습니다.');
  log(`확인 후 올리려면:  git -C "${REPO}" diff -- herdr  →  커밋·푸시`);
}

// 스킬 패키지(GitHub 레포)에 실제로 있는 스킬 이름 목록. 얕은 clone 후 SKILL.md의 name: 을 읽는다.
const upstreamCache = {};
function upstreamSkills(source) {
  if (upstreamCache[source]) return upstreamCache[source];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-src-'));
  const url = /^https?:|^git@/.test(source) ? source : `https://github.com/${source}.git`;
  const r = spawnSync('git', ['clone', '--depth', '1', '-q', url, tmp], { encoding: 'utf8' });
  const names = new Set();
  if (r.status === 0) {
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.name === '.git' || e.name === 'node_modules') continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name === 'SKILL.md') {
          const m = fs.readFileSync(p, 'utf8').match(/^name:\s*["']?([^"'\r\n]+)/m);
          names.add(m ? m[1].trim() : path.basename(d));
        }
      }
    };
    walk(tmp);
  } else {
    warn(`${source} 를 받아오지 못했습니다. 이 패키지의 스킬 분류는 건너뜁니다.`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return (upstreamCache[source] = r.status === 0 ? names : null);
}

// ---------------------------------------------------------------------------
// install / update
// ---------------------------------------------------------------------------
function install() {
  const m = readJson(MANIFEST);
  const withOptional = flag('--with-optional');
  if (!has('claude')) {
    log('claude 명령이 없습니다. 먼저 Claude Code를 설치하세요: https://claude.com/claude-code');
    process.exit(1);
  }
  const summary = { ok: [], fail: [], skip: [] };

  log('\n[1/6] 마켓플레이스');
  const known = localMarketplaces();
  for (const mk of m.marketplaces) {
    const src = mk.repo || mk.url;
    if (known[mk.name]) {
      log(`  - ${mk.name}: 갱신`);
      run('claude', ['plugin', 'marketplace', 'update', mk.name]);
    } else {
      log(`  - ${mk.name}: 추가 (${src})`);
      const r = run('claude', ['plugin', 'marketplace', 'add', src]);
      if (r.status !== 0) summary.fail.push(`마켓플레이스 ${mk.name}`);
    }
  }

  log('\n[2/6] 플러그인');
  const installed = new Set(localPlugins());
  for (const p of m.plugins) {
    if (p.optional && !withOptional) {
      log(`  - ${p.id}: 선택 항목이라 건너뜀${p.note ? ` (${p.note})` : ''}`);
      summary.skip.push(p.id);
      continue;
    }
    const verb = installed.has(p.id) ? 'update' : 'install';
    log(`  - ${p.id}: ${verb === 'install' ? '설치' : '업데이트'}`);
    const r = run('claude', ['plugin', verb, p.id, '-s', 'user']);
    (r.status === 0 ? summary.ok : summary.fail).push(p.id);
  }

  log('\n[3/7] 고정한 스킬 (repo skills/vendor → ~/.claude/skills)');
  const backupRoot = path.join(CLAUDE_DIR, 'skills-backup', new Date().toISOString().replace(/[:.]/g, '-'));
  const installOne = (name, src) => {
    const dst = path.join(USER_SKILLS, name);
    let linked = false;
    try { linked = fs.lstatSync(dst).isSymbolicLink(); } catch { /* 없음 */ }
    if (!linked && sameTree(src, dst)) { log(`  - ${name}: 변경 없음`); return; }
    if ((linked || fs.existsSync(dst)) && !DRY) {
      fs.mkdirSync(backupRoot, { recursive: true });
      fs.cpSync(dst, path.join(backupRoot, name), { recursive: true, dereference: true });
      if (linked) fs.rmSync(dst, { force: true });
      log(`  - ${name}: 기존 것을 ${backupRoot} 에 백업하고 교체`);
    } else log(`  - ${name}: 복사`);
    if (!DRY) { fs.mkdirSync(USER_SKILLS, { recursive: true }); copySkill(src, dst); }
    summary.ok.push(name);
  };
  let vendored = [];
  try { vendored = vendoredSkills(REPO); } catch (e) {
    summary.fail.push('skills.lock.json');
    warn(e.message);
  }
  for (const s of vendored) {
    if (!fs.existsSync(path.join(s.dir, 'SKILL.md'))) {
      summary.fail.push(s.name);
      warn(`레포에 ${s.vendorPath || s.name} 이 없습니다. node setup.mjs update-skills ${s.name} 로 다시 받으세요.`);
      continue;
    }
    installOne(s.name, s.dir);
  }

  log('\n[4/7] 설치 때 받는 스킬 패키지 (npx skills)');
  const pending = (m.skillPackages || []).filter((pkg) => pkg.skills === '*' || pkg.skills?.length);
  if (!pending.length) log('  없음');
  else if (!has('npx')) {
    warn('npx가 없어 스킬 패키지를 건너뜁니다. Node.js를 설치한 뒤 다시 실행하세요.');
    summary.skip.push('스킬 패키지 전체');
  } else {
    for (const pkg of pending) {
      const args = ['-y', 'skills', 'add', pkg.source, '-g', '-y', '-a', 'claude-code'];
      if (pkg.skills === '*') args.push('-s', '*');
      else for (const s of pkg.skills) args.push('-s', s);
      log(`  - ${pkg.source}: ${pkg.skills === '*' ? '전체' : pkg.skills.length + '개'}`);
      const r = run('npx', args, { quiet: true });
      if (r.status === 0) summary.ok.push(pkg.source);
      else { summary.fail.push(pkg.source); warn((r.stderr || r.stdout || '').slice(-400)); }
    }
  }

  log('\n[5/7] 직접 만든 스킬 (repo skills/ → ~/.claude/skills)');
  if (fs.existsSync(REPO_SKILLS)) {
    for (const name of fs.readdirSync(REPO_SKILLS)) {
      if (name === 'vendor') continue;
      const src = path.join(REPO_SKILLS, name);
      if (!isRealDir(src)) continue;
      installOne(name, src);
    }
  }

  log('\n[6/7] herdr 에이전트 그리드 (repo herdr/ → ~/.config/herdr-app)');
  const hr = herdrInstall();
  summary.ok.push(...hr.ok); summary.skip.push(...hr.skip);

  log('\n[7/7] hq 플러그인 (~/.claude/CLAUDE.md 한 줄·HQ_MCP_TOKEN)');
  const hq = m.plugins.find((p) => p.id === HQ_PLUGIN);
  if (!hq || (hq.optional && !withOptional)) log('  hq 플러그인을 설치하지 않아 건너뜁니다.');
  else {
    const file = path.join(CLAUDE_DIR, 'CLAUDE.md');
    const r = ensureClaudeMdLine(file, { dry: DRY });
    const said = { created: '파일을 만들고 한 줄 넣음', added: '한 줄 더함', updated: '표식 줄을 새 글로 바꿈', same: '이미 있음' }[r];
    log(`  - ${file}: ${said}${DRY && r !== 'same' ? ' (dry-run, 쓰지 않음)' : ''}`);
    if (!process.env[HQ_TOKEN_ENV]) {
      warn(`환경 변수 ${HQ_TOKEN_ENV}이 없습니다. 본부 설정 › 봇·MCP 토큰에서 토큰을 만들어 넣어야 hq 도구가 붙습니다.`);
      if (IS_WIN) log(`    Windows:  setx ${HQ_TOKEN_ENV} "<토큰>"   (새 터미널·Claude Code부터 보입니다)`);
      else log(`    macOS·Linux:  셸 rc(~/.zshrc 또는 ~/.bashrc)에  export ${HQ_TOKEN_ENV}='<토큰>'  을 넣고 새 셸을 여세요`);
      summary.skip.push(`${HQ_TOKEN_ENV} 설정`);
    }
  }

  log('\n=== 완료 ===');
  if (summary.fail.length) log('실패:', summary.fail.join(', '));
  if (summary.skip.length) log('건너뜀:', summary.skip.join(', '));
  log('Claude Code를 다시 시작해야 플러그인 변경이 반영됩니다.');
  if (summary.fail.length) process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// export: 현재 PC → manifest.json / skills/
// ---------------------------------------------------------------------------
function collectDiff() {
  const m = readJson(MANIFEST);
  const ignoreSkills = new Set(m.ignoreSkills || []);
  const ignorePlugins = new Set(m.ignorePlugins || []);
  const ignoreMarketplaces = new Set(m.ignoreMarketplaces || []);
  const changes = [];

  // 마켓플레이스
  const haveMk = new Set(m.marketplaces.map((x) => x.name));
  for (const mk of Object.values(localMarketplaces())) {
    if (!haveMk.has(mk.name) && !ignoreMarketplaces.has(mk.name)) { m.marketplaces.push(mk); changes.push(`+ 마켓플레이스 ${mk.name} (${mk.repo || mk.url})`); }
  }
  const mkNames = new Set(m.marketplaces.map((x) => x.name));

  // 플러그인
  const havePl = new Set(m.plugins.map((x) => x.id));
  for (const id of localPlugins()) {
    if (havePl.has(id) || ignorePlugins.has(id)) continue;
    if (!mkNames.has(id.split('@')[1])) { warn(`${id}: 마켓플레이스를 알 수 없어 건너뜀`); continue; }
    m.plugins.push({ id }); changes.push(`+ 플러그인 ${id}`);
  }

  // 스킬 패키지 (npx skills 잠금 파일 기준). 레포에 고정한 스킬은 export 로 다시 넣지 않는다.
  const vendoredNames = new Set(readLock(path.join(REPO, 'skills.lock.json')).skills.map((s) => s.name));
  const pkgBySource = Object.fromEntries(m.skillPackages.map((p) => [p.source, p]));
  const lock = localLock();
  const vendor = []; // 원본 레포에서 사라진 스킬 → repo skills/ 로 보관
  for (const [name, info] of Object.entries(lock)) {
    if (ignoreSkills.has(name) || vendoredNames.has(name)) continue;
    const source = info.source;
    if (!source) continue;
    const up = upstreamSkills(source);
    if (up && !up.has(name)) { vendor.push({ name, why: `${source}에서 사라짐` }); continue; }
    let pkg = pkgBySource[source];
    if (!pkg) { pkg = pkgBySource[source] = { source, skills: [] }; m.skillPackages.push(pkg); changes.push(`+ 스킬 패키지 ${source}`); }
    if (pkg.skills !== '*' && !pkg.skills.includes(name)) { pkg.skills.push(name); changes.push(`+ 스킬 ${name} (${source})`); }
  }

  // ~/.claude/skills 에 있는 실제 폴더(링크 아님) → 직접 만든 스킬 후보
  const custom = [...vendor];
  if (fs.existsSync(USER_SKILLS)) {
    for (const name of fs.readdirSync(USER_SKILLS)) {
      if (name === 'synced' || name === 'vendor' || name.startsWith('.') || ignoreSkills.has(name) || lock[name] || vendoredNames.has(name)) continue;
      const p = path.join(USER_SKILLS, name);
      if (!isRealDir(p) || !fs.existsSync(path.join(p, 'SKILL.md'))) continue;
      // 패키지 스킬을 복사해 둔 것이면 패키지 쪽으로 분류
      const owner = m.skillPackages.find((pkg) => upstreamSkills(pkg.source)?.has(name));
      if (owner) {
        if (owner.skills !== '*' && !owner.skills.includes(name)) { owner.skills.push(name); changes.push(`+ 스킬 ${name} (${owner.source}, 복사본이 있었음)`); }
        continue;
      }
      custom.push({ name, why: '로컬 전용 스킬' });
    }
  }
  // 이미 레포에 있는 스킬은 기본적으로 덮어쓰지 않는다 (PC마다 버전이 달라 마지막 export가 이기는 문제 방지).
  // 이 PC의 것으로 바꾸려면 --overwrite <이름>... 또는 --overwrite-all
  const owIdx = argv.indexOf('--overwrite');
  const overwrite = new Set(owIdx >= 0 ? argv.slice(owIdx + 1).filter((a) => !a.startsWith('--')) : []);
  const overwriteAll = flag('--overwrite-all');
  const differs = [];
  for (const { name, why } of custom) {
    const src = resolveSkillDir(name) || path.join(HOME, '.agents', 'skills', name);
    if (!src || !fs.existsSync(src)) { warn(`${name}: 원본 폴더를 찾지 못함`); continue; }
    const dst = path.join(REPO_SKILLS, name);
    if (sameTree(src, dst)) continue;
    const exists = fs.existsSync(dst);
    if (exists && !overwriteAll && !overwrite.has(name)) { differs.push(name); continue; }
    changes.push(`${exists ? '~' : '+'} skills/${name} (${why})`);
    if (!DRY && cmd === 'export') copySkill(src, dst);
  }
  if (differs.length) {
    log(`레포와 내용이 다른 스킬 ${differs.length}개는 그대로 두었습니다: ${differs.join(', ')}`);
    log('  이 PC 버전으로 올리려면:  node setup.mjs export --overwrite ' + differs[0] + '   (전부는 --overwrite-all)');
  }
  for (const pkg of m.skillPackages) if (Array.isArray(pkg.skills)) pkg.skills.sort();
  return { m, changes };
}

// ~/.claude/CLAUDE.md에 hq 한 줄을 넣는다(표식 주석으로 한 번만, 파일이 없으면 만든다).
// 돌려주는 값: created(파일을 만듦) | added(끝에 더함) | updated(표식 줄 글을 바꿈) | same(그대로)
export function ensureClaudeMdLine(file, { dry = false, line = HQ_LINE, mark = HQ_MARK } = {}) {
  let text = null;
  try { text = fs.readFileSync(file, 'utf8'); } catch { /* 없음 */ }
  let next, result;
  if (text === null) {
    next = line + '\n'; result = 'created';
  } else {
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const at = lines.findIndex((l) => l.includes(mark));
    if (at >= 0) {
      if (lines[at] === line) return 'same';
      lines[at] = line; next = lines.join(eol); result = 'updated';
    } else {
      const sep = text === '' || /\r?\n$/.test(text) ? '' : eol;
      next = text + sep + line + eol; result = 'added';
    }
  }
  if (!dry) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, next, 'utf8');
  }
  return result;
}

// 공개 레포라서 올리기 전에 흔한 키 형식을 검사한다
const SECRET_PATTERNS = [
  /gh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{30,}/, /sk-ant-[A-Za-z0-9_-]{20,}/,
  /sk-(proj-)?[A-Za-z0-9]{32,}/, /AKIA[0-9A-Z]{16}/, /xox[abpr]-[A-Za-z0-9-]{10,}/,
  /AIza[0-9A-Za-z_-]{35}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/, // 텔레그램 봇 토큰
  /\bhq[mbcd]_[A-Za-z0-9]{24,}/, // 본부 MCP·봇·확인기·기기 토큰(플러그인은 ${HQ_MCP_TOKEN} 치환만 쓴다)
];
// 검사 대상: manifest.json, skills/, plugins/, .claude-plugin/. 결과에는 파일과 형식만(원문은 싣지 않는다)
export function findSecrets(root = REPO) {
  const hits = [];
  const under = (dir) => (fs.existsSync(dir) ? listFiles(dir).map((f) => path.join(dir, f)) : []);
  const files = [path.join(root, 'manifest.json'), path.join(root, 'skills.lock.json'), ...['skills', 'plugins', '.claude-plugin'].flatMap((d) => under(path.join(root, d)))];
  for (const f of files) {
    let text; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
    for (const re of SECRET_PATTERNS) if (re.test(text)) { hits.push(`${path.relative(root, f)} (${re.source.slice(0, 20)}…)`); break; }
  }
  return hits;
}

function check() {
  const leaks = findSecrets();
  if (!leaks.length) { log('비밀값으로 보이는 문자열이 없습니다 (manifest·skills/·plugins/·.claude-plugin/).'); return; }
  log('비밀값으로 보이는 문자열이 있습니다 (공개 레포라 올리면 안 됩니다):');
  for (const l of leaks) log('  ' + l);
  process.exitCode = 1;
}

function exportState() {
  const { m, changes } = collectDiff();
  if (!changes.length) { log('manifest와 현재 PC가 같습니다. 추가할 것이 없습니다.'); return; }
  log('추가·변경 항목:'); for (const c of changes) log('  ' + c);
  if (DRY) { log('\n(dry-run) 파일은 바꾸지 않았습니다.'); return; }
  writeJson(MANIFEST, m);
  log('\nmanifest.json 과 skills/ 를 갱신했습니다.');
  const leaks = findSecrets();
  if (leaks.length) {
    log('\n[중단] 비밀값으로 보이는 문자열이 있어 커밋·푸시하지 않았습니다 (공개 레포):');
    for (const l of leaks) log('  ' + l);
    log('해당 파일을 고치거나 그 스킬을 ignoreSkills에 넣은 뒤 다시 실행하세요.');
    process.exitCode = 1;
    return;
  }
  if (flag('--push')) {
    const host = os.hostname();
    run('git', ['-C', REPO, 'add', '-A'], { allowFail: false });
    run('git', ['-C', REPO, 'commit', '-m', `export: ${host}에서 ${changes.length}건 추가`], { allowFail: false });
    run('git', ['-C', REPO, 'pull', '--rebase', '-q'], { allowFail: false });
    run('git', ['-C', REPO, 'push', '-q'], { allowFail: false });
    log('커밋하고 푸시했습니다.');
  } else {
    log(`확인 후 올리려면:  git -C "${REPO}" diff  →  node setup.mjs export --push`);
  }
}

function status() {
  const { changes } = collectDiff();
  if (!changes.length) log('이 PC에 있는데 manifest에 없는 항목: 없음');
  else { log('이 PC에 있는데 manifest에 없는 항목:'); for (const c of changes) log('  ' + c); }
  const m = readJson(MANIFEST);
  const inst = new Set(localPlugins());
  const missing = m.plugins.filter((p) => !inst.has(p.id)).map((p) => p.id + (p.optional ? ' (선택)' : ''));
  log(missing.length ? `\nmanifest에 있는데 이 PC에 없는 플러그인:\n  ${missing.join('\n  ')}` : '\nmanifest의 플러그인은 모두 설치되어 있습니다.');
}

// 시험(test/)이 함수만 가져다 쓸 때는 명령을 돌리지 않는다
function isMain() {
  if (!process.argv[1]) return false;
  const norm = (p) => { try { p = fs.realpathSync(p); } catch { /* 그대로 */ } return IS_WIN ? p.toLowerCase() : p; };
  return norm(path.resolve(process.argv[1])) === norm(fileURLToPath(import.meta.url));
}

if (!isMain()) { /* 가져다 쓰는 쪽(시험) */ }
else if (cmd === 'install' || cmd === 'update') install();
else if (cmd === 'export') exportState();
else if (cmd === 'status') status();
else if (cmd === 'check') check();
else if (cmd === 'herdr') {
  if (argv[1] === 'export') herdrExport();
  else { log('herdr 에이전트 그리드 설치·업데이트'); herdrInstall(); }
}
else if (cmd === 'update-skills') {
  const names = [];
  let ref = null;
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--ref') { ref = argv[++i]; continue; }
    if (argv[i] === '--dry-run') continue;
    if (argv[i].startsWith('--')) { log(`모르는 옵션: ${argv[i]}`); process.exit(1); }
    names.push(argv[i]);
  }
  if (ref === '') { log('--ref 뒤에 브랜치·태그·커밋을 적으세요'); process.exit(1); }
  try {
    const { summary, failed } = updateSkills({ repoRoot: REPO, names, ref, dry: DRY, log });
    log(summary);
    if (DRY) log('\n(dry-run) 파일은 바꾸지 않았습니다.');
    if (failed) process.exitCode = 1;
  } catch (e) {
    log(e.message);
    process.exitCode = 1;
  }
}
else {
  log('사용법: node setup.mjs <install|update|export|status|check|update-skills|herdr [export]> [--with-optional] [--push] [--dry-run] [--ref 이름]');
  process.exit(cmd ? 1 : 0);
}
