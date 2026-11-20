// 에이전트 그리드의 칸 제목 줄 (layouts/grid.json).
// props: { terminal, index } 칸 하나의 제목 / { empty: true } 빈 칸("+ 추가").
// 칸 목록은 레이아웃 트리 자체가 정본이다: terminal 블록을 순서대로 읽고,
// 바꾸면 layout.set 으로 트리를 통째로 다시 만든다.

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, run, theme, terminals, panes, layout, openOverlay } from "herdr";
import { gridCells, gridSet } from "./grid.js";

const ICON = "mods/grid-cell";


const STATUS = { working: "작업 중", blocked: "응답 필요", done: "완료", idle: "대기" };

function machineOf(a) { return a.includes("/") ? a.split("/")[0] : "로컬"; }
function short(cwd) {
  if (!cwd) return "";
  return cwd.replace(/^\/home\/[^/]+/, "~").replace(/^C:\\Users\\[^\\]+/i, "~");
}

function glyph(p, t) {
  if (!p?.icon) return div().size(8).rounded_full().bg(t.dim);
  return p.tint ? svg(p.icon).size(13).text_color(p.color ?? t.foreground) : image(p.icon).w(13).h(13);
}

export default class GridCell extends View {
  init() { this.hovered = false; }

  btn(t, id, icon, tip, onClick) {
    return div().id(id).flex_none().p(4).rounded(6).text_color(t.dim).cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); onClick(); })
      .tooltip(tip)
      .child(svg(`${ICON}/${icon}.svg`).size(14));
  }

  empty(t) {
    return v_flex().id("grid-empty").size_full().items_center().justify_center().gap(8)
      .rounded(12).cursor_pointer().text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click(() => openOverlay({ mod: "grid-picker", kind: "popup", width: 560, height: 0.7, props: { mode: "add" } }))
      .child(div().size(36).rounded_full().border_1().border_color(t.border).flex().items_center().justify_center()
        .child(svg(`${ICON}/plus.svg`).size(16)))
      .child(div().text_size(12.5).child("칸에 에이전트 추가"));
  }

  render() {
    const t = theme();
    const pr = props() ?? {};
    if (pr.empty) return this.empty(t);
    const addr = pr.terminal;
    if (!addr) return div();
    const term = terminals().find((x) => x.address === addr);
    const pane = panes().find((p) => p.terminal === addr);
    const prog = term?.program ?? pane?.program;
    const status = term?.status ?? pane?.status ?? null;
    const cwd = pane?.cwd ?? term?.cwd ?? "";
    const name = (prog?.agent || prog?.shell) ? prog.name : (pane?.title || prog?.name || addr);
    const cells = gridCells(layout());
    const i = cells.indexOf(addr);
    const move = (d) => {
      const j = i + d;
      if (i < 0 || j < 0 || j >= cells.length) return;
      [cells[i], cells[j]] = [cells[j], cells[i]];
      gridSet(cells);
    };
    const gone = !term || term.state === "finished";
    const sc = status && t[status];

    return h_flex().id(`gh-${addr}`).size_full().px(10).gap(8).items_center()
      .border_b(1).border_color(t.border).text_size(12)
      .on_hover((h, cx) => { this.hovered = h; cx.notify(); })
      .on_click(() => run("pane.focus", { terminal: addr }))
      .child(div().flex_none().size(22).rounded(6).bg(prog?.tile ?? t.raised).flex().items_center().justify_center().child(glyph(prog, t)))
      .child(div().flex_none().px(6).h(18).rounded(5).bg(t.raised).flex().items_center()
        .text_size(10.5).font_semibold().text_color(t.muted).child(machineOf(addr)))
      .child(div().flex_none().max_w(200).truncate().font_medium().text_color(t.foreground).child(name))
      .child(div().flex_1().min_w(0).truncate().text_color(t.dim).child(gone ? "종료됨" : short(cwd)))
      .when(Boolean(sc) && status !== "idle", (el) => el.child(
        h_flex().flex_none().gap(5).px(7).h(20).rounded(6).items_center().bg(sc + "22")
          .text_size(10.5).font_semibold().text_color(sc)
          .child(div().size(6).rounded_full().bg(sc))
          .child(STATUS[status] ?? status)))
      .when(this.hovered, (el) => el
        .child(this.btn(t, `gl-${i}`, "left", "앞으로", () => move(-1)))
        .child(this.btn(t, `gr-${i}`, "right", "뒤로", () => move(1)))
        .child(this.btn(t, `gz-${i}`, "expand", "크게 보기", () => openOverlay({
          kind: "dialog", width: 0.92, height: 0.9,
          layout: { id: "zoom", type: "block", background: "background", content: { terminal: addr } },
        })))
        .child(this.btn(t, `gs-${i}`, "swap", "다른 터미널로 바꾸기", () => openOverlay({
          mod: "grid-picker", kind: "popup", width: 560, height: 0.7, props: { mode: "replace", terminal: addr },
        })))
        .child(this.btn(t, `gx-${i}`, "close", "그리드에서 빼기 (터미널은 계속 실행)", () => gridSet(cells.filter((c) => c !== addr)))));
  }
}
