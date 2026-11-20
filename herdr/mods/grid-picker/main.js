// 에이전트 그리드에 넣을 터미널 고르기 (팝업).
// props: { mode: "add" } 칸 추가 / { mode: "replace", terminal } 그 칸을 바꾸기.

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, theme, terminals, panes, layout, closeOverlay } from "herdr";
import { gridCells, gridSet } from "./grid.js";

const STATUS = { working: "작업 중", blocked: "응답 필요", done: "완료", idle: "대기" };
const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };

function machineOf(a) { return a.includes("/") ? a.split("/")[0] : "로컬"; }
function short(cwd) {
  if (!cwd) return "";
  return cwd.replace(/^\/home\/[^/]+/, "~").replace(/^C:\\Users\\[^\\]+/i, "~");
}

export default class GridPicker extends View {
  render() {
    const t = theme();
    const pr = props() ?? {};
    const cells = gridCells(layout());
    const all = panes();
    const list = terminals()
      .filter((x) => x.address && x.state !== "finished")
      .map((x) => {
        const p = all.find((q) => q.terminal === x.address);
        const prog = x.program ?? p?.program;
        return {
          address: x.address, prog, status: x.status ?? p?.status ?? null,
          agent: Boolean(prog?.agent) || Boolean(x.status),
          name: (prog?.agent || prog?.shell) ? prog.name : (p?.title || prog?.name || x.address),
          cwd: short(p?.cwd ?? x.cwd ?? ""), shown: cells.includes(x.address),
        };
      })
      .sort((a, b) => (b.agent - a.agent) || ((RANK[a.status] ?? 9) - (RANK[b.status] ?? 9)) || a.address.localeCompare(b.address));

    const close = () => closeOverlay(pr.overlay);
    const pick = (addr) => {
      if (pr.mode === "replace") gridSet(cells.map((c) => (c === pr.terminal ? addr : c)).filter((c, i, s) => s.indexOf(c) === i));
      else gridSet([...cells, addr]);
      close();
    };
    const missingAgents = list.filter((x) => x.agent && !x.shown).map((x) => x.address);

    const row = (x) => {
      const sc = x.status && x.status !== "idle" ? t[x.status] : null;
      const disabled = x.shown;
      return h_flex().id(`gp-${x.address}`).flex_none().h(44).px(10).gap(10).items_center().rounded(8)
        .when(!disabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click(() => pick(x.address)))
        .when(disabled, (el) => el.opacity(0.45))
        .child(div().flex_none().size(26).rounded(7).bg(x.prog?.tile ?? t.raised).flex().items_center().justify_center()
          .when(Boolean(x.prog?.icon), (el) => el.child(x.prog.tint
            ? svg(x.prog.icon).size(15).text_color(x.prog.color ?? t.foreground)
            : image(x.prog.icon).w(15).h(15))))
        .child(v_flex().flex_1().min_w(0).gap(1)
          .child(h_flex().gap(6).items_center()
            .child(div().flex_none().font_medium().text_color(t.foreground).child(x.name))
            .child(div().flex_none().px(5).h(16).rounded(4).bg(t.raised).flex().items_center()
              .text_size(10).font_semibold().text_color(t.muted).child(machineOf(x.address))))
          .child(div().truncate().text_size(11.5).text_color(t.dim).child(x.cwd || x.address)))
        .when(Boolean(sc), (el) => el.child(div().flex_none().px(7).h(20).rounded(6).flex().items_center()
          .bg(sc + "22").text_size(10.5).font_semibold().text_color(sc).child(STATUS[x.status])))
        .when(disabled, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child("표시 중")));
    };

    const agents = list.filter((x) => x.agent);
    const shells = list.filter((x) => !x.agent);
    const section = (title) => div().flex_none().px(10).pt(10).pb(4).text_size(11).font_semibold().text_color(t.dim).child(title);

    return v_flex().id("grid-picker").w_full().bg(t.surface).text_color(t.foreground).text_size(13)
      .child(h_flex().flex_none().h(48).px(14).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().font_semibold().child(pr.mode === "replace" ? "이 칸에 보여줄 터미널" : "그리드에 추가할 터미널"))
        .when(pr.mode !== "replace" && missingAgents.length > 1, (el) => el.child(
          div().id("gp-all").flex_none().px(10).h(28).rounded(7).flex().items_center().cursor_pointer()
            .bg(t.accent).text_color("#ffffff").text_size(12).font_medium()
            .hover((s) => s.opacity(0.9))
            .on_click(() => { gridSet([...cells, ...missingAgents]); close(); })
            .child(`에이전트 ${missingAgents.length}개 모두 추가`))))
      .child(v_flex().id("gp-list").max_h(560).p(6).overflow_y_scrollbar()
        .when(agents.length > 0, (el) => el.child(section("에이전트")).children(agents.map(row)))
        .when(shells.length > 0, (el) => el.child(section("셸")).children(shells.map(row))));
  }
}
