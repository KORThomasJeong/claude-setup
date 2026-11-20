// 에이전트 그리드 상단 바: 제목, 상태 요약, 칸 추가, 기본 화면으로, 창 버튼.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { run, theme, terminals, layout, openOverlay, window as win } from "herdr";
import { gridCells, gridFont, gridFontSize } from "./grid.js";

const ICON = "mods/grid-cell";

// 끌기 가능한 바 안의 컨트롤: 누름이 창으로 가지 않게.
function own(el) {
  return el.on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_mouse_down("right", (_e, cx) => cx.stop_propagation());
}

export default class GridBar extends View {
  render() {
    const t = theme();
    const w = win() ?? {};
    const cells = gridCells(layout());
    const shown = terminals().filter((x) => cells.includes(x.address));
    const count = (s) => shown.filter((x) => x.status === s).length;

    const chip = (n, label, color) => h_flex().flex_none().gap(6).px(9).h(24).rounded(7).items_center()
      .bg(color + "1f").text_size(11.5).font_medium().text_color(color)
      .child(div().size(6).rounded_full().bg(color)).child(`${label} ${n}`);

    const button = (id, icon, label, onClick, primary) => own(h_flex()).id(id).flex_none().gap(6).px(10).h(28)
      .rounded(8).items_center().cursor_pointer().text_size(12.5).font_medium()
      .when(primary, (el) => el.bg(t.accent).text_color("#ffffff").hover((s) => s.opacity(0.9)))
      .when(!primary, (el) => el.bg(t.raised).text_color(t.muted).hover((s) => s.text_color(t.foreground)))
      .on_click(onClick)
      .child(svg(`${ICON}/${icon}.svg`).size(14)).child(label);

    const winBtn = (id, icon, command) => own(div()).id(id).flex_none().size(28).rounded(8)
      .flex().items_center().justify_center().text_color(t.dim).cursor_pointer()
      .hover((s) => s.bg(t.raised).text_color(t.foreground))
      .on_click(() => run(command))
      .child(svg(`mods/terminals-bar/${icon}.svg`).size(14));

    return h_flex().size_full().px(6).gap(10).items_center()
      .when(w.platform === "macos" && w.titlebar === "none" && !w.fullscreen, (el) => el.pl(76))
      .child(svg(`${ICON}/grid.svg`).size(16).text_color(t.accent))
      .child(div().flex_none().text_size(13.5).font_semibold().text_color(t.foreground).child("에이전트 그리드"))
      .child(div().flex_none().text_size(12).text_color(t.dim).child(`${cells.length}칸`))
      .when(count("blocked") > 0, (el) => el.child(chip(count("blocked"), "응답 필요", t.blocked)))
      .when(count("working") > 0, (el) => el.child(chip(count("working"), "작업 중", t.working)))
      .when(count("done") > 0, (el) => el.child(chip(count("done"), "완료", t.done)))
      .child(div().flex_1())
      .child(own(h_flex()).id("gb-font").flex_none().h(28).px(4).gap(2).rounded(8).items_center().bg(t.raised)
        .tooltip("그리드 전체 터미널 글꼴 크기")
        .child(div().px(6).text_size(11.5).text_color(t.dim).child("글꼴"))
        .child(own(div()).id("gb-font-dn").size(22).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => gridFont(-1)).child("−"))
        .child(div().w(26).text_center().text_size(12).font_medium().text_color(t.foreground).child(String(gridFontSize())))
        .child(own(div()).id("gb-font-up").size(22).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => gridFont(1)).child("+")))
      .child(button("gb-add", "plus", "칸 추가", () =>
        openOverlay({ mod: "grid-picker", kind: "popup", width: 560, height: 0.7, props: { mode: "add" } }), true))
      .child(button("gb-main", "back", "기본 화면", () => run("layout.switch", { name: "main" }), false))
      .when(Boolean(w.buttons), (el) => el.child(h_flex().flex_none().pl(4).gap(2)
        .child(winBtn("gb-min", "win-min", "window.minimize"))
        .child(winBtn("gb-max", w.maximized ? "win-restore" : "win-max", "window.maximize"))
        .child(winBtn("gb-close", "win-close", "window.close"))));
  }
}
