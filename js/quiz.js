/* quiz.js：互動測驗。
   - 點選項立刻標示對錯（符號＋文字＋顏色），並顯示解說。
   - 答錯可以再選，直到答對；分數只算第一次就答對的題數。
   - 每題選過哪些選項存在讀者自己的瀏覽器：{ "L05-q1": [0, 2] }           */
(function () {
  "use strict";
  const HB = window.HB;
  const { el, mixed } = HB;
  const KEY = "quiz";

  function load(q) {
    const all = HB.store.get(KEY, {});
    const picks = q.id && Array.isArray(all[q.id]) ? all[q.id] : [];
    return picks.filter((i) => Number.isInteger(i) && i >= 0 && i < (q.options || []).length);
  }
  function save(q, picks) {
    if (!q.id) return;
    const all = HB.store.get(KEY, {});
    if (picks.length) all[q.id] = picks;
    else delete all[q.id];
    HB.store.set(KEY, all);
  }

  function question(q, number, onChange) {
    let picks = load(q);
    const feedback = el("p", { class: "feedback", role: "status" }); // role=status：螢幕閱讀器會念出來
    const buttons = (q.options || []).map((text, i) =>
      el("button", { type: "button", class: "option", onclick: () => pick(i) }, el("span", { class: "option-text" }, mixed(text)), el("span", { class: "mark" }))
    );

    function pick(i) {
      if (picks.includes(q.answer) || picks.includes(i)) return; // 已答對，或這個選過了
      picks.push(i);
      save(q, picks);
      paint();
      onChange();
    }
    function paint() {
      const solved = picks.includes(q.answer);
      buttons.forEach((b, i) => {
        const picked = picks.includes(i);
        const right = picked && i === q.answer;
        b.classList.toggle("right", right);
        b.classList.toggle("wrong", picked && !right);
        b.querySelector(".mark").textContent = right ? "✓ 答對了" : picked ? "✗ 再想想" : "";
        // 用 aria-disabled 而不是 disabled，鍵盤焦點才不會突然消失
        b.setAttribute("aria-disabled", String(solved || picked));
      });
      feedback.replaceChildren();
      if (picks.length) feedback.append(el("b", {}, solved ? "✓ 答對了。" : "✗ 再想想。"), ...mixed(q.explain));
    }
    paint();

    const label = "第 " + number + " 題";
    return {
      node: el("li", { class: "question", "data-id": q.id }, el("div", { role: "group", "aria-label": label }, el("p", { class: "q" }, el("span", { class: "q-no" }, number + ". "), mixed(q.q)), buttons, feedback)),
      answered: () => picks.length > 0,
      firstTry: () => picks[0] === q.answer,
      reset() {
        picks = [];
        save(q, picks);
        paint();
      }
    };
  }

  HB.renderQuiz = function (page) {
    const score = el("p", { class: "score", role: "status" });
    const redo = el("button", { type: "button", class: "redo", onclick: reset }, "重做");
    const items = (page.questions || []).map((q, i) => question(q, i + 1, update));

    function update() {
      const done = items.filter((x) => x.answered()).length;
      const good = items.filter((x) => x.firstTry()).length;
      score.textContent = done === items.length ? "全部答完：第一次就答對 " + good + " 題，共 " + items.length + " 題。" : done ? "已作答 " + done + " / " + items.length + " 題" : "";
      redo.hidden = done === 0;
    }
    function reset() {
      items.forEach((x) => x.reset());
      update();
      const first = items[0] && items[0].node.querySelector("button");
      if (first) first.focus();
    }
    update();
    return [el("ol", { class: "quiz" }, items.map((x) => x.node)), el("div", { class: "quiz-end" }, score, redo)];
  };
})();
