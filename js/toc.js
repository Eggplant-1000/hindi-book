/* toc.js：目錄。手機全螢幕、桌機側邊面板（樣式在 style.css），Esc 可以關閉。 */
(function () {
  "use strict";
  const HB = window.HB;
  const { el, mixed } = HB;
  const dialog = document.getElementById("toc");
  const list = document.getElementById("toc-list");

  HB.toc = {
    // lessons: [{ title, status, pages: [{ index, title }] }]；onJump(頁的索引)
    build(lessons, onJump) {
      const jump = (index) => () => {
        dialog.close();
        onJump(index);
      };
      list.replaceChildren(
        ...lessons.map((lesson) =>
          el(
            "section",
            {},
            el(
              "h3",
              {},
              el("button", { type: "button", class: "toc-lesson", onclick: jump(lesson.pages[0].index) }, el("span", {}, mixed(lesson.title)), lesson.status === "draft" && el("span", { class: "badge" }, "草稿"), lesson.status === "test" && el("span", { class: "badge" }, "測試"))
            ),
            el(
              "ol",
              {},
              lesson.pages.map((p) => el("li", {}, el("button", { type: "button", class: "toc-page", "data-index": p.index, onclick: jump(p.index) }, el("span", {}, mixed(p.title)), el("span", { class: "toc-no" }, String(p.index + 1)))))
            )
          )
        )
      );
      document.getElementById("btn-toc").addEventListener("click", () => HB.toc.open());
      document.getElementById("btn-toc-close").addEventListener("click", () => dialog.close());
      // 點面板外面的暗色區域也關閉
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
    },
    open() {
      const current = HB.app.current();
      let here = null;
      for (const b of list.querySelectorAll(".toc-page")) {
        const on = Number(b.dataset.index) === current;
        if (on) here = b;
        if (on) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      }
      dialog.showModal();
      if (here) {
        here.focus({ preventScroll: true });
        here.scrollIntoView({ block: "center" });
      }
    },
    close() {
      if (dialog.open) dialog.close();
    }
  };
})();
