/* verbs.js：動詞活用表。每個時態一張表，欄位是人稱、陽性、陰性。 */
(function () {
  "use strict";
  const HB = window.HB;
  const { el, hi } = HB;

  function row(r) {
    const cell = (word, roman) => el("td", {}, hi("span", "form", word), el("span", { class: "roman" }, roman || ""));
    return el("tr", {}, el("th", { scope: "row" }, r.person || ""), cell(r.m, r.m_roman), cell(r.f, r.f_roman));
  }

  function tense(t) {
    return el(
      "div",
      { class: "table-box" }, // 表格太寬時只在這個框裡左右捲動
      el(
        "table",
        { class: "verb-table" },
        el("caption", {}, t.name || ""),
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "人稱"), el("th", { scope: "col" }, "陽性"), el("th", { scope: "col" }, "陰性"))),
        el("tbody", {}, (t.rows || []).map(row))
      )
    );
  }

  HB.renderVerbs = function (page) {
    return [
      el("p", { class: "verb-head" }, hi("span", "verb-name", page.verb), " ", el("span", { class: "roman" }, page.roman || ""), " ", el("span", { class: "zh" }, page.zh || "")),
      (page.tenses || []).map(tense)
    ].flat();
  };
})();
