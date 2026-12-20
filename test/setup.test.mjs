// node --test test/  — setup.mjs의 비밀값 검사와 CLAUDE.md 한 줄 단계
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HQ_MARK, HQ_LINE, ensureClaudeMdLine, findSecrets } from '../setup.mjs';

const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'claude-setup-test-'));
// 가짜 토큰은 실행 때 만든다(이 파일에 원문 꼴이 남지 않게)
const fakeHqm = () => 'hqm_' + 'Ab3'.repeat(11).slice(0, 32);

test('findSecrets: 레포(plugins/·.claude-plugin/ 포함)에 비밀값이 없고, .mcp.json의 ${HQ_MCP_TOKEN}은 통과한다', () => {
  const mcp = fs.readFileSync(path.join(REPO, 'plugins', 'hq', '.mcp.json'), 'utf8');
  assert.match(mcp, /\$\{HQ_MCP_TOKEN\}/);
  assert.deepEqual(findSecrets(REPO), []);
});

test('findSecrets: plugins/ 아래 MCP 토큰 원문(hqm_…)을 잡는다', () => {
  const root = tmpDir();
  fs.writeFileSync(path.join(root, 'manifest.json'), '{}');
  fs.mkdirSync(path.join(root, 'plugins', 'hq'), { recursive: true });
  fs.writeFileSync(path.join(root, 'plugins', 'hq', '.mcp.json'), JSON.stringify({ hq: { headers: { Authorization: 'Bearer ${HQ_MCP_TOKEN}' } } }));
  assert.deepEqual(findSecrets(root), []);
  fs.writeFileSync(path.join(root, 'plugins', 'hq', '.mcp.json'), JSON.stringify({ hq: { headers: { Authorization: `Bearer ${fakeHqm()}` } } }));
  const hits = findSecrets(root);
  assert.equal(hits.length, 1);
  assert.match(hits[0], /plugins[\\/]hq[\\/]\.mcp\.json/);
  // 결과에 원문을 싣지 않는다
  assert.ok(!hits[0].includes(fakeHqm()));
  // .claude-plugin/도 본다
  fs.mkdirSync(path.join(root, '.claude-plugin'));
  fs.writeFileSync(path.join(root, '.claude-plugin', 'marketplace.json'), `{"x":"${fakeHqm()}"}`);
  assert.equal(findSecrets(root).length, 2);
  fs.rmSync(root, { recursive: true, force: true });
});

test('ensureClaudeMdLine: 없으면 파일을 만들고, 두 번 돌려도 한 줄', () => {
  const root = tmpDir();
  const file = path.join(root, 'sub', 'CLAUDE.md');
  assert.equal(ensureClaudeMdLine(file), 'created');
  assert.equal(ensureClaudeMdLine(file), 'same');
  const text = fs.readFileSync(file, 'utf8');
  assert.equal(text.split(HQ_MARK).length - 1, 1);
  assert.ok(text.includes(HQ_LINE));
  fs.rmSync(root, { recursive: true, force: true });
});

test('ensureClaudeMdLine: 있던 글은 두고 끝에 한 줄 더하며(CRLF 유지), 표식 줄 글이 바뀌면 그 줄만 바꾼다', () => {
  const root = tmpDir();
  const file = path.join(root, 'CLAUDE.md');
  fs.writeFileSync(file, '# 내 규칙\r\n- 한글로 쓰기\r\n');
  assert.equal(ensureClaudeMdLine(file), 'added');
  assert.equal(ensureClaudeMdLine(file), 'same');
  assert.equal(fs.readFileSync(file, 'utf8'), `# 내 규칙\r\n- 한글로 쓰기\r\n${HQ_LINE}\r\n`);
  fs.writeFileSync(file, `# 내 규칙\n${HQ_MARK} 옛 글\n- 끝\n`);
  assert.equal(ensureClaudeMdLine(file), 'updated');
  assert.equal(fs.readFileSync(file, 'utf8'), `# 내 규칙\n${HQ_LINE}\n- 끝\n`);
  // 끝 줄바꿈이 없던 파일
  fs.writeFileSync(file, '# 끝 줄바꿈 없음');
  assert.equal(ensureClaudeMdLine(file), 'added');
  assert.equal(fs.readFileSync(file, 'utf8'), `# 끝 줄바꿈 없음\n${HQ_LINE}\n`);
  // dry-run은 쓰지 않는다
  fs.writeFileSync(file, 'x\n');
  assert.equal(ensureClaudeMdLine(file, { dry: true }), 'added');
  assert.equal(fs.readFileSync(file, 'utf8'), 'x\n');
  fs.rmSync(root, { recursive: true, force: true });
});
