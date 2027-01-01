// node --test test/  — skills.lock.json 읽기와 update-skills 고정 로직
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { detectLicense, diffTrees, formatSummary, parseLock, renderSkillList, skillDescription, syncSkillList, updateSkills, SKILL_LIST_START, SKILL_LIST_END } from '../vendor.mjs';

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'claude-setup-vendor-'));

const MIT = `MIT License

Copyright (c) 2026 Example

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
`;

function git(cwd, args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
}

function makeUpstream(licenseText) {
  const root = tmpDir();
  git(root, ['init', '-q']);
  git(root, ['config', 'user.email', 'test@example.com']);
  git(root, ['config', 'user.name', 'test']);
  fs.writeFileSync(path.join(root, 'LICENSE'), licenseText);
  fs.mkdirSync(path.join(root, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\ndescription: demo\n---\n\nhello\n');
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', 'init']);
  return root;
}

function makeRepo(source) {
  const root = tmpDir();
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({
    skillPackages: [{ source, skills: ['demo'] }],
  }, null, 2) + '\n');
  return root;
}

test('parseLock: 올바른 잠금 파일을 읽고, 빠진 필드와 겹친 이름은 거절한다', () => {
  const sha = 'a'.repeat(40);
  const ok = parseLock(JSON.stringify({
    version: 1,
    skills: [{ name: 'demo', source: 'owner/repo', path: 'skills/demo', commit: sha, license: 'MIT', fetchedAt: '2027-01-01' }],
  }));
  assert.equal(ok.skills[0].name, 'demo');
  assert.throws(() => parseLock('{'), /읽을 수 없습니다/);
  assert.throws(() => parseLock(JSON.stringify({ version: 1, skills: [{ name: 'demo' }] })), /source/);
  assert.throws(() => parseLock(JSON.stringify({
    version: 1,
    skills: [
      { name: 'demo', source: 'owner/repo', path: 'a', commit: sha, license: 'MIT', fetchedAt: '2027-01-01' },
      { name: 'demo', source: 'owner/other', path: 'b', commit: sha, license: 'MIT', fetchedAt: '2027-01-01' },
    ],
  })), /겹칩니다/);
});

test('detectLicense: MIT 와 Apache-2.0 은 알아보고, 라이선스 없는 글은 비운다', () => {
  assert.equal(detectLicense(MIT), 'MIT');
  assert.equal(detectLicense('Apache License\nVersion 2.0, January 2004\n'), 'Apache-2.0');
  assert.equal(detectLicense('All rights reserved. Do not copy.'), null);
});

test('updateSkills: MIT 스킬을 고정하고, 다시 받으면 바뀐 파일만 요약한다', () => {
  const upstream = makeUpstream(MIT);
  const repo = makeRepo(upstream);
  const first = updateSkills({ repoRoot: repo, today: '2027-01-01' });
  assert.equal(first.failed, false);
  assert.match(first.summary, /demo: 새로 고정/);
  const lock = parseLock(fs.readFileSync(path.join(repo, 'skills.lock.json'), 'utf8'));
  assert.equal(lock.skills.length, 1);
  assert.equal(lock.skills[0].license, 'MIT');
  assert.equal(lock.skills[0].path, 'skills/demo');
  assert.equal(lock.skills[0].fetchedAt, '2027-01-01');
  assert.match(lock.skills[0].commit, /^[0-9a-f]{40}$/);
  const vendored = path.join(repo, 'skills', 'vendor', upstream.replace(/\//g, '__'), 'demo');
  // 절대 경로 source 는 키에 슬래시가 밑줄로 바뀐다
  const key = upstream.replace(/\\/g, '/').replace(/\//g, '__');
  const dir = path.join(repo, 'skills', 'vendor', key, 'demo');
  assert.equal(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').includes('hello'), true);
  assert.equal(fs.existsSync(path.join(dir, 'LICENSE')), true);
  const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.skillPackages, []);

  fs.writeFileSync(path.join(upstream, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\ndescription: demo\n---\n\nhello again\n');
  fs.writeFileSync(path.join(upstream, 'skills', 'demo', 'extra.md'), 'new\n');
  git(upstream, ['add', '-A']);
  git(upstream, ['commit', '-q', '-m', 'change']);
  const second = updateSkills({ repoRoot: repo, today: '2027-01-02' });
  assert.match(second.summary, /demo: 갱신/);
  assert.match(second.summary, /\+ extra\.md/);
  assert.match(second.summary, /~ SKILL\.md/);
  assert.match(second.summary, /→/);
  const lock2 = parseLock(fs.readFileSync(path.join(repo, 'skills.lock.json'), 'utf8'));
  assert.equal(lock2.skills[0].fetchedAt, '2027-01-02');
  assert.notEqual(lock2.skills[0].commit, lock.skills[0].commit);

  const third = updateSkills({ repoRoot: repo, names: ['demo'], today: '2027-01-03' });
  assert.match(third.summary, /demo: 변경 없음/);
  const lock3 = parseLock(fs.readFileSync(path.join(repo, 'skills.lock.json'), 'utf8'));
  assert.equal(lock3.skills[0].fetchedAt, '2027-01-02');
  fs.rmSync(upstream, { recursive: true, force: true });
  fs.rmSync(repo, { recursive: true, force: true });
  void vendored;
});

test('updateSkills: 라이선스가 없으면 고정하지 않고 skillPackages 에 남긴다', () => {
  const upstream = makeUpstream('All rights reserved.\n');
  const repo = makeRepo(upstream);
  const result = updateSkills({ repoRoot: repo, today: '2027-01-01' });
  assert.match(result.summary, /demo: 설치 때 받음/);
  assert.equal(fs.existsSync(path.join(repo, 'skills.lock.json')), true);
  const lock = parseLock(fs.readFileSync(path.join(repo, 'skills.lock.json'), 'utf8'));
  assert.equal(lock.skills.length, 0);
  const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.skillPackages, [{ source: upstream, skills: ['demo'] }]);
  fs.rmSync(upstream, { recursive: true, force: true });
  fs.rmSync(repo, { recursive: true, force: true });
});

test('diffTrees 와 formatSummary: 추가·삭제·변경을 한 줄씩 보여 준다', () => {
  const a = tmpDir();
  const b = tmpDir();
  fs.writeFileSync(path.join(a, 'keep.md'), '1');
  fs.writeFileSync(path.join(a, 'gone.md'), '1');
  fs.writeFileSync(path.join(b, 'keep.md'), '2');
  fs.writeFileSync(path.join(b, 'new.md'), '1');
  const diff = diffTrees(a, b);
  assert.deepEqual(diff.added, ['new.md']);
  assert.deepEqual(diff.removed, ['gone.md']);
  assert.deepEqual(diff.changed, ['keep.md']);
  const text = formatSummary([{ name: 'demo', status: '갱신', oldCommit: 'aaa', commit: 'bbb', ...diff }]);
  assert.match(text, /demo: 갱신 \(aaa → bbb\)/);
  assert.match(text, /\+ new\.md/);
  assert.match(text, /- gone\.md/);
  assert.match(text, /~ keep\.md/);
  fs.rmSync(a, { recursive: true, force: true });
  fs.rmSync(b, { recursive: true, force: true });
});

test('skillDescription: 한 줄 설명과 접힌 설명을 읽고, 표의 세로줄은 이스케이프한다', () => {
  assert.equal(skillDescription('---\nname: demo\ndescription: Ask which skill fits.\n---\n'), 'Ask which skill fits.');
  assert.equal(skillDescription('---\nname: demo\ndescription: "quoted | pipe"\n---\n'), 'quoted | pipe');
  assert.equal(skillDescription('---\nname: demo\ndescription: >\n  first line\n  second line\n---\n'), 'first line second line');
});

test('syncSkillList: lock 과 SKILL.md 로 README 표시 구간을 다시 쓴다', () => {
  const repo = tmpDir();
  const sha = 'b'.repeat(40);
  fs.mkdirSync(path.join(repo, 'skills', 'vendor', 'owner__repo', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'skills', 'vendor', 'owner__repo', 'demo', 'SKILL.md'), '---\nname: demo\ndescription: Draw a diagram.\n---\n');
  fs.mkdirSync(path.join(repo, 'skills', 'research-sources'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'skills', 'research-sources', 'SKILL.md'), '---\nname: research-sources\ndescription: Collect papers.\n---\n');
  fs.writeFileSync(path.join(repo, 'skills.lock.json'), JSON.stringify({
    version: 1,
    skills: [{
      name: 'demo', source: 'owner/repo', path: 'skills/demo',
      vendorPath: 'skills/vendor/owner__repo/demo', commit: sha, license: 'MIT', fetchedAt: '2027-01-01',
    }],
  }));
  fs.writeFileSync(path.join(repo, 'README.md'), `# demo\n\n${SKILL_LIST_START}\nold\n${SKILL_LIST_END}\n`);
  assert.equal(syncSkillList(repo), true);
  const readme = fs.readFileSync(path.join(repo, 'README.md'), 'utf8');
  assert.match(readme, /\[owner\/repo\]\(https:\/\/github.com\/owner\/repo\)/);
  assert.match(readme, /\| demo \| Draw a diagram\. \| MIT \|/);
  assert.match(readme, /\| research-sources \| Collect papers\. \| MIT \|/);
  assert.equal(readme.includes('old'), false);
  assert.equal(syncSkillList(repo), false);
  const rendered = renderSkillList(repo);
  assert.match(rendered, /고정한 스킬 1개/);
  fs.rmSync(repo, { recursive: true, force: true });
});
