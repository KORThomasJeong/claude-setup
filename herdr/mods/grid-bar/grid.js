// 그리드 트리 공통 코드: grid-cell / grid-picker / grid-bar / grid-agents / grid-spaces 에 같은 사본이 있다.
// 칸 목록의 정본은 보이는 레이아웃 트리다(terminal 블록 순서). 바꿀 땐 layout.set 으로 통째로 다시 만든다.
import { run, layout, settings } from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const c of node?.children ?? []) { const f = find(c, id); if (f) return f; }
  return null;
}

export function gridCells(node, out = []) {
  if (!node) return out;
  if (node.content?.terminal) out.push(node.content.terminal);
  for (const c of node.children ?? []) gridCells(c, out);
  return out;
}

// 기본 화면(main)과 같은 사이드바: 스페이스 + 에이전트, 접으면 좁은 레일.
export const SIDEBAR = {
  id: "sidebar", type: "column", size: { px: 268 }, min: 44, max: 480, background: "chrome", resizable: false,
  children: [
    { id: "brand", type: "block", size: { px: 46 }, window_drag: true, content: { mod: "workspace-chrome" } },
    { id: "sidebar-lists", type: "column", children: [
      { id: "spaces", type: "block", size: { weight: 1 }, min: 90, content: { mod: "grid-spaces" } },
      { id: "agents", type: "block", size: { weight: 1 }, min: 90, content: { mod: "grid-agents" } },
    ] },
    { id: "sidebar-footer", type: "block", size: { px: 69 }, content: { mod: "workspace-chrome", props: { footer: true } } },
  ],
};

export function gridDefaultSize() { return Number(settings()?.font_size) || 14; }

export function gridBuild(cells, sidebar = SIDEBAR, look = {}) {
  const n = cells.length;
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const slots = Math.max(1, Math.ceil(n / cols) * cols);
  const card = (i, children) => ({
    id: `cell-${i}`, type: "column", background: "background", radius: 12,
    border: { width: 1, color: "border" }, focus: { border: { width: 1, color: "accent" } },
    shadow: "sm", children,
  });
  const nodes = [];
  for (let i = 0; i < slots; i++) {
    const a = cells[i];
    nodes.push(a
      ? card(i, [
          { id: `head-${i}`, type: "block", size: { px: 36 }, content: { mod: "grid-cell", props: { terminal: a, index: i } } },
          { id: `term-${i}`, type: "block", content: { terminal: a } },
        ])
      : card(i, [{ id: `empty-${i}`, type: "block", content: { mod: "grid-cell", props: { empty: true } } }]));
  }
  const rows = [];
  for (let r = 0; r * cols < slots; r++)
    rows.push({ id: `row-${r}`, type: "row", gap: 10, children: nodes.slice(r * cols, (r + 1) * cols) });
  return {
    ...look,
    id: "root", type: "row", titlebar: "none", traffic_lights: [12, 16],
    background: "canvas", terminal_padding: [10, 12], divider: { width: 1, color: "border" },
    children: [
      sidebar,
      { id: "work", type: "column", resizable: false, padding: 10, gap: 10, children: [
        { id: "bar", type: "block", size: { px: 32 }, window_drag: true, content: { mod: "grid-bar" } },
        { id: "body", type: "column", gap: 10, children: rows },
      ] },
    ],
  };
}

// 지금 사이드바(접힘·폭)와 root의 look(테마 선택, 글꼴 크기 등)은 그대로 두고 칸만 다시 짠다.
function lookOf(root) {
  const { children, id, type, ...rest } = root ?? {};
  return rest;
}
export function gridSet(cells, lookPatch = {}) {
  const cur = layout();
  const look = { ...lookOf(cur), ...lookPatch };
  for (const k of Object.keys(look)) if (look[k] === undefined) delete look[k];
  run("layout.set", { layout: gridBuild(cells, find(cur, "sidebar") ?? SIDEBAR, look) });
}

// 그리드 전체 터미널 글꼴 크기 (8~32px). herdr는 아직 root의 look만 적용해서 칸별 크기는 안 된다.
export function gridFontSize() { return Number(layout()?.font_size) || gridDefaultSize(); }
export function gridFont(delta) {
  const next = Math.min(32, Math.max(8, gridFontSize() + delta));
  gridSet(gridCells(layout()), { font_size: next === gridDefaultSize() ? undefined : next });
}
// 사이드바에서 누른 터미널: 그리드에 있으면 그 칸으로, 없으면 칸을 추가.
export function gridOpen(addr) {
  const cells = gridCells(layout());
  if (cells.includes(addr)) run("pane.focus", { terminal: addr });
  else gridSet([...cells, addr]);
}
