// 원본 스킬을 레포 skills/vendor/ 에 고정하고, skills.lock.json 으로 커밋·라이선스를 기록한다.
// 설치는 이 사본만 복사한다. 원본을 다시 받는 것은 update-skills 뿐이다.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PERMISSIVE = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD']);

const NOTICE_NAMES = ['NOTICE', 'NOTICE.md', 'NOTICE.txt', 'THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES'];

export function vendorKey(source) {
  return String(source).replace(/\\/g, '/').replace(/\.git$/, '').replace(/\//g, '__');
}

export function parseLock(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) {
    throw new Error(`skills.lock.json 을 읽을 수 없습니다: ${e.message}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('skills.lock.json 은 객체여야 합니다');
  if (data.version !== 1) throw new Error('skills.lock.json version 은 1 이어야 합니다');
  if (!Array.isArray(data.skills)) throw new Error('skills.lock.json skills 는 배열이어야 합니다');
  const names = new Set();
  for (const s of data.skills) {
    if (!s || typeof s !== 'object') throw new Error('skills.lock.json 항목이 객체가 아닙니다');
    for (const k of ['name', 'source', 'path', 'commit', 'license', 'fetchedAt']) {
      if (typeof s[k] !== 'string' || !s[k]) throw new Error(`skills.lock.json 항목에 ${k} 가 없습니다`);
    }
    if (!/^[0-9a-f]{40}$/.test(s.commit)) throw new Error(`${s.name}: commit 은 40자 SHA 여야 합니다`);
    if (names.has(s.name)) throw new Error(`skills.lock.json 에 스킬 이름이 겹칩니다: ${s.name}`);
    names.add(s.name);
  }
  return data;
}

export function readLock(file) {
  if (!fs.existsSync(file)) return { version: 1, skills: [] };
  return parseLock(fs.readFileSync(file, 'utf8'));
}

export function writeLock(file, lock) {
  const skills = [...lock.skills].sort((a, b) => a.name.localeCompare(b.name) || a.source.localeCompare(b.source));
  fs.writeFileSync(file, JSON.stringify({ version: 1, skills }, null, 2) + '\n', 'utf8');
}

export function detectLicense(text) {
  const t = String(text || '');
  if (/Apache License/i.test(t) && /Version 2\.0/i.test(t)) return 'Apache-2.0';
  if (/Permission is hereby granted, free of charge/i.test(t) && /MIT License|The MIT License/i.test(t)) return 'MIT';
  if (/Permission is hereby granted, free of charge/i.test(t) && /copyright/i.test(t) && !/Apache License/i.test(t)) return 'MIT';
  if (/Redistribution and use in source and binary forms/i.test(t)) {
    return /Neither the name/i.test(t) ? 'BSD-3-Clause' : 'BSD-2-Clause';
  }
  if (/ISC License/i.test(t) && /Permission to use, copy, modify/i.test(t)) return 'ISC';
  if (/Zero-Clause BSD|0BSD/i.test(t)) return '0BSD';
  return null;
}

export function licenseAllowed(spdx) {
  return PERMISSIVE.has(spdx);
}

function listFiles(dir, base = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p, base));
    else if (e.isFile()) out.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return out.sort();
}

export function diffTrees(beforeDir, afterDir) {
  const before = new Set(listFiles(beforeDir));
  const after = new Set(listFiles(afterDir));
  const added = [...after].filter((f) => !before.has(f));
  const removed = [...before].filter((f) => !after.has(f));
  const changed = [...after].filter((f) => before.has(f) && !fs.readFileSync(path.join(beforeDir, f)).equals(fs.readFileSync(path.join(afterDir, f))));
  return { added, removed, changed };
}

function skillNameOf(dir) {
  const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
  const m = text.match(/^name:\s*["']?([^"'\r\n]+)/m);
  return m ? m[1].trim() : path.basename(dir);
}

export function findSkillDir(root, name) {
  const hits = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (!e.isDirectory()) continue;
      if (fs.existsSync(path.join(p, 'SKILL.md')) && skillNameOf(p) === name) hits.push(p);
      walk(p);
    }
  };
  walk(root);
  if (hits.length > 1) throw new Error(`${name}: 원본에 같은 이름 폴더가 ${hits.length}개입니다`);
  return hits[0] || null;
}

function findLicenseFile(skillDir, repoRoot) {
  for (const dir of [skillDir, repoRoot]) {
    for (const name of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING']) {
      const p = path.join(dir, name);
      if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
    }
  }
  return null;
}

function copyDir(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(dst, { recursive: true });
  for (const f of listFiles(src)) {
    fs.mkdirSync(path.dirname(path.join(dst, f)), { recursive: true });
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
}

function attachNotices(skillDir, repoRoot, licenseFile) {
  if (licenseFile && !fs.existsSync(path.join(skillDir, 'LICENSE'))) {
    fs.copyFileSync(licenseFile, path.join(skillDir, 'LICENSE'));
  }
  for (const name of NOTICE_NAMES) {
    const src = path.join(repoRoot, name);
    if (fs.existsSync(src) && fs.statSync(src).isFile() && !fs.existsSync(path.join(skillDir, name))) {
      fs.copyFileSync(src, path.join(skillDir, name));
    }
  }
}

function git(args, cwd) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} 실패: ${(r.stderr || r.stdout || '').trim()}`);
  return (r.stdout || '').trim();
}

export function remoteUrl(source) {
  if (path.isAbsolute(source) || source.startsWith('file:') || source.startsWith('https://') || source.startsWith('git@')) return source;
  return `https://github.com/${source}.git`;
}

export function checkoutSource(source, ref, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const url = remoteUrl(source);
  if (!ref) {
    git(['clone', '--depth', '1', '-q', url, dest]);
  } else if (/^[0-9a-f]{40}$/.test(ref)) {
    git(['init', '-q', dest]);
    git(['remote', 'add', 'origin', url], dest);
    git(['fetch', '--depth', '1', '-q', 'origin', ref], dest);
    git(['checkout', '-q', 'FETCH_HEAD'], dest);
  } else {
    git(['clone', '--depth', '1', '-q', '--branch', ref, url, dest]);
  }
  return git(['rev-parse', 'HEAD'], dest);
}

function summarize(entry) {
  const lines = [];
  const sha = entry.oldCommit && entry.oldCommit !== entry.commit ? `${entry.oldCommit} → ${entry.commit}` : (entry.commit || entry.oldCommit || '');
  lines.push(`${entry.name}: ${entry.status}${sha ? ` (${sha})` : ''}`);
  if (entry.reason) lines.push(`  ${entry.reason}`);
  for (const f of entry.added || []) lines.push(`  + ${f}`);
  for (const f of entry.removed || []) lines.push(`  - ${f}`);
  for (const f of entry.changed || []) lines.push(`  ~ ${f}`);
  return lines.join('\n');
}

export function formatSummary(results) {
  if (!results.length) return '업데이트할 스킬이 없습니다.';
  return results.map(summarize).join('\n');
}

function wantedSkills(manifest, lock, names) {
  const fromLock = lock.skills.map((s) => ({ name: s.name, source: s.source, locked: s }));
  const locked = new Set(fromLock.map((s) => s.name));
  const fromManifest = [];
  for (const pkg of manifest.skillPackages || []) {
    if (pkg.skills === '*') throw new Error(`${pkg.source}: skills "*" 는 고정 사본으로 옮길 수 없습니다. 이름을 적어 주세요`);
    for (const name of pkg.skills || []) {
      if (!locked.has(name)) fromManifest.push({ name, source: pkg.source, locked: null });
    }
  }
  const all = [...fromLock, ...fromManifest];
  if (!names.length) return all;
  const want = new Set(names);
  const picked = all.filter((s) => want.has(s.name));
  const missing = names.filter((n) => !picked.some((s) => s.name === n));
  if (missing.length) throw new Error(`목록에 없는 스킬: ${missing.join(', ')}`);
  return picked;
}

function dropFromManifest(manifest, vendoredNames) {
  const next = [];
  for (const pkg of manifest.skillPackages || []) {
    if (pkg.skills === '*') { next.push(pkg); continue; }
    const skills = (pkg.skills || []).filter((n) => !vendoredNames.has(n));
    if (skills.length) next.push({ ...pkg, skills });
  }
  manifest.skillPackages = next;
}

export function updateSkills({
  repoRoot,
  names = [],
  ref = null,
  dry = false,
  today = new Date().toISOString().slice(0, 10),
  log = () => {},
} = {}) {
  const manifestPath = path.join(repoRoot, 'manifest.json');
  const lockPath = path.join(repoRoot, 'skills.lock.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const lock = readLock(lockPath);
  const targets = wantedSkills(manifest, lock, names);
  const bySource = new Map();
  for (const t of targets) {
    if (!bySource.has(t.source)) bySource.set(t.source, []);
    bySource.get(t.source).push(t);
  }

  const results = [];
  const nextLock = new Map(lock.skills.map((s) => [s.name, s]));
  const vendoredNow = new Set();
  let failed = false;

  for (const [source, group] of bySource) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-vendor-'));
    let commit;
    try {
      commit = checkoutSource(source, ref, tmp);
    } catch (e) {
      failed = true;
      for (const t of group) results.push({ name: t.name, status: '실패', reason: e.message, oldCommit: t.locked?.commit });
      fs.rmSync(tmp, { recursive: true, force: true });
      continue;
    }
    try {
      for (const t of group) {
        const oldCommit = t.locked?.commit || null;
        let skillDir;
        try { skillDir = findSkillDir(tmp, t.name); } catch (e) {
          failed = true;
          results.push({ name: t.name, status: '실패', reason: e.message, oldCommit, commit });
          continue;
        }
        if (!skillDir) {
          failed = true;
          results.push({ name: t.name, status: '원본에 없음', reason: `${source} ${commit} 에 ${t.name} 이 없습니다`, oldCommit, commit });
          continue;
        }
        const upstreamPath = path.relative(tmp, skillDir).replace(/\\/g, '/');
        const licenseFile = findLicenseFile(skillDir, tmp);
        const spdx = licenseFile ? detectLicense(fs.readFileSync(licenseFile, 'utf8')) : null;
        if (!licenseAllowed(spdx)) {
          const reason = spdx ? `라이선스 ${spdx} 는 재배포 허용 목록에 없습니다` : '라이선스를 확인할 수 없습니다';
          results.push({ name: t.name, status: '설치 때 받음', reason, oldCommit, commit });
          log(`  - ${t.name}: ${reason}. 설치 때 받는 목록에 둡니다.`);
          continue;
        }
        const vendorPath = path.join('skills', 'vendor', vendorKey(source), t.name);
        const dest = path.join(repoRoot, vendorPath);
        const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-stage-'));
        copyDir(skillDir, staging);
        attachNotices(staging, tmp, licenseFile);
        const diff = fs.existsSync(dest) ? diffTrees(dest, staging) : { added: listFiles(staging), removed: [], changed: [] };
        const filesChanged = diff.added.length + diff.removed.length + diff.changed.length > 0;
        const shaChanged = oldCommit !== commit;
        const status = !t.locked ? '새로 고정' : (filesChanged || shaChanged ? '갱신' : '변경 없음');
        if (!dry && (filesChanged || !fs.existsSync(dest))) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          copyDir(staging, dest);
        }
        fs.rmSync(staging, { recursive: true, force: true });
        const fetchedAt = (!t.locked || filesChanged || shaChanged) ? today : t.locked.fetchedAt;
        nextLock.set(t.name, {
          name: t.name,
          source,
          path: upstreamPath,
          vendorPath: vendorPath.replace(/\\/g, '/'),
          commit,
          license: spdx,
          fetchedAt,
        });
        vendoredNow.add(t.name);
        results.push({
          name: t.name, status, oldCommit, commit,
          added: diff.added, removed: diff.removed, changed: diff.changed,
        });
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  if (!dry) {
    dropFromManifest(manifest, vendoredNow);
    // 라이선스 때문에 못 옮긴 스킬은 skillPackages 에 남긴다. 이미 빠져 있으면 다시 넣는다.
    for (const r of results) {
      if (r.status !== '설치 때 받음') continue;
      const t = targets.find((x) => x.name === r.name);
      let pkg = (manifest.skillPackages || []).find((p) => p.source === t.source);
      if (!pkg) { pkg = { source: t.source, skills: [] }; manifest.skillPackages.push(pkg); }
      if (pkg.skills !== '*' && !pkg.skills.includes(t.name)) pkg.skills.push(t.name);
      if (Array.isArray(pkg.skills)) pkg.skills.sort();
    }
    writeLock(lockPath, { version: 1, skills: [...nextLock.values()] });
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    syncSkillList(repoRoot);
  }

  const summary = formatSummary(results);
  return { results, summary, failed };
}

export function vendoredSkills(repoRoot) {
  const lock = readLock(path.join(repoRoot, 'skills.lock.json'));
  return lock.skills.map((s) => ({
    ...s,
    dir: path.join(repoRoot, s.vendorPath || path.join('skills', 'vendor', vendorKey(s.source), s.name)),
  }));
}

export const SKILL_LIST_START = '<!-- skill-list:start -->';
export const SKILL_LIST_END = '<!-- skill-list:end -->';

// skills/ 바로 아래 사본의 출처. 고정 스킬의 출처는 skills.lock.json 에 있다.
const LOCAL_SKILL_SOURCE = {
  caveman: 'mattpocock/skills',
  'design-an-interface': 'mattpocock/skills',
  diagnose: 'mattpocock/skills',
  'edit-article': 'mattpocock/skills',
  'obsidian-vault': 'mattpocock/skills',
  qa: 'mattpocock/skills',
  'request-refactor-plan': 'mattpocock/skills',
  'resolving-merge-conflicts': 'mattpocock/skills',
  review: 'mattpocock/skills',
  'to-issues': 'mattpocock/skills',
  'to-prd': 'mattpocock/skills',
  'ubiquitous-language': 'mattpocock/skills',
  'write-a-skill': 'mattpocock/skills',
  'writing-great-skills': 'mattpocock/skills',
  'zoom-out': 'mattpocock/skills',
  'ss-a11y': 'bitjaru/styleseed',
  'ss-audit': 'bitjaru/styleseed',
  'ss-component': 'bitjaru/styleseed',
  'ss-copy': 'bitjaru/styleseed',
  'ss-feedback': 'bitjaru/styleseed',
  'ss-flow': 'bitjaru/styleseed',
  'ss-lint': 'bitjaru/styleseed',
  'ss-motion': 'bitjaru/styleseed',
  'ss-page': 'bitjaru/styleseed',
  'ss-pattern': 'bitjaru/styleseed',
  'ss-review': 'bitjaru/styleseed',
  'ss-score': 'bitjaru/styleseed',
  'ss-setup': 'bitjaru/styleseed',
  'ss-tokens': 'bitjaru/styleseed',
  'ss-update': 'bitjaru/styleseed',
  'styleseed-design-review': 'bitjaru/styleseed',
  'reverse-engineer-anything': 'morluto/rea',
};

export function skillDescription(skillMd) {
  const m = String(skillMd).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return '';
  const fm = m[1];
  const block = fm.match(/^description:\s*[>|][-+]?\s*\r?\n((?:[ \t]+.*(?:\r?\n|$))*)/m);
  if (block) {
    return block[1].split(/\r?\n/).map((l) => l.replace(/^[ \t]+/, '')).join(' ').replace(/\s+/g, ' ').trim();
  }
  const line = fm.match(/^description:\s*(.*)$/m);
  if (!line) return '';
  let v = line[1].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  return v.replace(/\s+/g, ' ').trim();
}

function cell(text) {
  return String(text || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function sourceLink(source) {
  if (!source || source === '이 레포') return '이 레포';
  if (/^https?:\/\//.test(source)) return `[${source}](${source})`;
  return `[${source}](https://github.com/${source})`;
}

function readSkillDescription(dir) {
  const file = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(file)) return '';
  return skillDescription(fs.readFileSync(file, 'utf8'));
}

export function renderSkillList(repoRoot) {
  const lock = readLock(path.join(repoRoot, 'skills.lock.json'));
  const bySource = new Map();
  for (const s of lock.skills) {
    if (!bySource.has(s.source)) bySource.set(s.source, []);
    const dir = path.join(repoRoot, s.vendorPath || path.join('skills', 'vendor', vendorKey(s.source), s.name));
    bySource.get(s.source).push({
      name: s.name,
      description: readSkillDescription(dir),
      license: s.license,
    });
  }

  const lines = [];
  lines.push(`고정한 스킬 ${lock.skills.length}개입니다. \`skills.lock.json\`과 각 \`SKILL.md\`의 description으로 만듭니다.`);
  lines.push('');
  for (const source of [...bySource.keys()].sort()) {
    const rows = bySource.get(source).sort((a, b) => a.name.localeCompare(b.name));
    lines.push(`### ${sourceLink(source)}`);
    lines.push('');
    lines.push('| 스킬 | 설명 | 라이선스 |');
    lines.push('|---|---|---|');
    for (const r of rows) lines.push(`| ${cell(r.name)} | ${cell(r.description)} | ${cell(r.license)} |`);
    lines.push('');
  }

  const skillsRoot = path.join(repoRoot, 'skills');
  const local = fs.existsSync(skillsRoot)
    ? fs.readdirSync(skillsRoot).filter((name) => name !== 'vendor' && fs.existsSync(path.join(skillsRoot, name, 'SKILL.md'))).sort()
    : [];
  if (local.length) {
    const groups = new Map();
    for (const name of local) {
      const source = LOCAL_SKILL_SOURCE[name] || '이 레포';
      if (!groups.has(source)) groups.set(source, []);
      groups.get(source).push({
        name,
        description: readSkillDescription(path.join(skillsRoot, name)),
        license: 'MIT',
      });
    }
    lines.push('### 레포 `skills/`에 들어 있는 스킬');
    lines.push('');
    lines.push('직접 만든 스킬과, 원본에서 사라졌거나 이름이 바뀐 스킬의 사본입니다.');
    lines.push('');
    for (const source of [...groups.keys()].sort((a, b) => (a === '이 레포' ? -1 : b === '이 레포' ? 1 : a.localeCompare(b)))) {
      lines.push(`#### ${sourceLink(source)}`);
      lines.push('');
      lines.push('| 스킬 | 설명 | 라이선스 |');
      lines.push('|---|---|---|');
      for (const r of groups.get(source)) lines.push(`| ${cell(r.name)} | ${cell(r.description)} | ${cell(r.license)} |`);
      lines.push('');
    }
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function syncSkillList(repoRoot, { dry = false } = {}) {
  const readmePath = path.join(repoRoot, 'README.md');
  if (!fs.existsSync(readmePath)) return false;
  const text = fs.readFileSync(readmePath, 'utf8');
  const start = text.indexOf(SKILL_LIST_START);
  const end = text.indexOf(SKILL_LIST_END);
  if (start < 0 || end < 0 || end < start) throw new Error('README.md 에 skill-list 표시가 없습니다');
  const next = text.slice(0, start + SKILL_LIST_START.length) + '\n' + renderSkillList(repoRoot) + text.slice(end);
  if (next === text) return false;
  if (!dry) fs.writeFileSync(readmePath, next, 'utf8');
  return true;
}
