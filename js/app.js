/* app.js：畫出所有頁面、翻頁、網址、字級、記住讀到哪裡。

   位置的規則：程式永遠記「目前是全書第幾頁」（cur），存檔時換成「課 id＋該課第幾頁」。
   捲動距離只是結果。所以轉向、改視窗大小、換字級之後，都可以重新捲回同一頁。 */
(function () {
  "use strict";
  const HB = window.HB;
  const { el, hi, mixed } = HB;
  const $ = (id) => document.getElementById(id);
  const bookEl = $("book");

  let lessons = []; // [{ id, title, status, pages: [頁] }]
  let pages = []; // 全書的頁，依序；不含最後補的空白頁
  let cur = 0; // 目前這一頁（從 0 開始）
  let layout = ""; // 上次對齊時的版面，用來發現版面變了

  /* ==================== 1. 產生頁面內容 ==================== */

  // 發音按鈕先藏著，確定音檔存在才出現（見 checkAudio）
  const player = new Audio();
  function audioButton(word) {
    if (!word.audio) return null;
    const b = el("button", { type: "button", class: "play", "data-audio": word.audio, hidden: true, "aria-label": "播放發音：" + (word.hi || ""), onclick: play }, "▶ 播放發音");
    async function play() {
      try {
        if (player.getAttribute("src") !== word.audio) player.setAttribute("src", word.audio);
        player.currentTime = 0;
        await player.play();
      } catch (err) {
        if (err.name === "AbortError") return; // 連點時上一次播放被中斷，不是錯誤
        b.hidden = true;
        HB.log("音檔不能播放：" + word.audio + "（" + err.message + "）");
      }
    }
    return b;
  }
  async function checkAudio(page) {
    for (const b of page.el.querySelectorAll(".play[data-audio]")) {
      const path = b.dataset.audio;
      b.removeAttribute("data-audio"); // 每個按鈕只檢查一次
      if (await HB.data.fileExists(path)) b.hidden = false;
      else HB.log("找不到音檔，不顯示播放按鈕：" + path);
    }
  }

  // 整篇課文的錄音：用瀏覽器內建的播放器。讀不到檔案時收起來
  function audioPlayer(p) {
    if (!p.audio) return null;
    const audio = el("audio", { controls: true, preload: "metadata", src: p.audio, "aria-label": "課文錄音：" + (p.title || "") });
    const box = el("div", { class: "listen" }, el("p", {}, "🎧 聽整篇對話"), audio);
    audio.addEventListener("error", () => (box.hidden = true)); // 錯誤訊息由 ui.js 記到除錯面板
    return box;
  }

  // 教材出處和授權
  function renderSource(s) {
    if (!s) return null;
    const link = (url, text) => /^https:\/\//.test(url || "") && el("a", { href: url, target: "_blank", rel: "noopener" }, text);
    return el("p", { class: "source" }, mixed(s.text), " ", link(s.url, "原始網頁"), " ", link(s.license_url, "授權條款"));
  }

  function renderLine(x) {
    return el("div", { class: "line" }, x.speaker && el("span", { class: "speaker" }, mixed(x.speaker)), el("div", {}, hi("p", "sentence", x.hi), el("p", { class: "roman" }, x.roman || ""), el("p", { class: "zh" }, mixed(x.zh))));
  }

  function renderWord(w) {
    const kind = [w.pos, w.gender && w.gender + "性"].filter(Boolean).join("・");
    return el(
      "li",
      { class: "word", "data-id": w.id },
      el("p", { class: "word-head" }, hi("span", "word-hi", w.hi), " ", el("span", { class: "roman" }, w.roman || ""), " ", kind && el("span", { class: "pos" }, kind), audioButton(w)),
      el("p", { class: "zh" }, mixed(w.zh)),
      (w.ex_hi || w.ex_zh) && el("div", { class: "example" }, hi("p", "", w.ex_hi), el("p", { class: "zh" }, mixed(w.ex_zh)))
    );
  }

  const renderers = {
    text: (p) => [audioPlayer(p), ...(p.lines || []).map(renderLine), p.lines && p.words && p.words.length && el("h3", {}, "詞彙"), p.words && p.words.length && el("ul", { class: "words" }, p.words.map(renderWord)), renderSource(p.source)],
    grammar: (p) =>
      (p.notes || []).map((n) =>
        el("div", { class: "note" }, el("p", {}, mixed(n.zh)), (n.examples || []).map((x) => el("div", { class: "example" }, hi("p", "", x.hi), el("p", { class: "roman" }, x.roman || ""), el("p", { class: "zh" }, mixed(x.zh)))))
      ),
    verbs: (p) => HB.renderVerbs(p),
    quiz: (p) => HB.renderQuiz(p)
  };

  function pageTitle(p) {
    if (p && p.title) return p.title;
    if (p && p.type === "verbs") return "動詞：" + (p.zh || p.verb || "");
    return "（沒有標題）";
  }

  function problem(title, detail) {
    return el("div", { class: "problem", role: "alert" }, el("b", {}, title), el("p", {}, detail));
  }

  function renderContent(p) {
    const render = p && renderers[p.type];
    if (!render) return problem("這一頁畫不出來", "不認識的頁面類型：" + (p && p.type));
    try {
      return render(p);
    } catch (err) {
      HB.log("頁面畫不出來：" + (err.stack || err));
      return problem("這一頁畫不出來", err.message);
    }
  }

  // 一頁＝頁首（課名）＋內容（太長就在頁內上下捲動）＋頁碼
  function pageShell(lesson, n, title, content) {
    const first = n === 1;
    const draft = lesson.status === "draft" && el("span", { class: "badge" }, "草稿，尚未校對");
    const head = first ? el("header", { class: "head first" }, el("h1", {}, mixed(lesson.title)), draft) : el("header", { class: "head" }, el("span", {}, mixed(lesson.title)), draft);
    const no = pages.length + 1;
    return el("section", { class: "page", "data-lesson": lesson.id, "aria-label": "第 " + no + " 頁" }, head, el("div", { class: "body", tabindex: "-1" }, el("div", { class: "inner" }, title && el("h2", {}, mixed(title)), content)), el("footer", { class: "foot" }, String(no)));
  }

  function build(source) {
    lessons = [];
    pages = [];
    for (const src of source) {
      const lesson = { id: String(src.id), title: src.title || src.id, status: src.status, pages: [] };
      const add = (title, content) => {
        const page = { lesson, n: lesson.pages.length + 1, index: pages.length, title: title || "讀取失敗" };
        page.el = pageShell(lesson, page.n, title, content);
        pages.push(page);
        lesson.pages.push(page);
      };
      if (src.error) {
        HB.log(src.error.message + "：" + src.error.detail);
        add("", problem(src.error.message, src.error.detail));
      } else {
        src.data.pages.forEach((p) => add(pageTitle(p), renderContent(p)));
      }
      lessons.push(lesson);
    }
    const nodes = pages.map((p) => p.el);
    // 全書是奇數頁時，最後補一張空白頁。只有雙頁模式看得到（style.css）
    if (pages.length % 2) nodes.push(el("div", { class: "page filler", "aria-hidden": "true" }));
    bookEl.replaceChildren(...nodes);
  }

  /* ==================== 2. 版面與翻頁 ==================== */

  // 一次幾頁由 style.css 的 media query 決定，這裡只讀結果，規則才不會寫兩份
  const perView = () => (parseInt(getComputedStyle(bookEl).getPropertyValue("--per-view"), 10) === 2 ? 2 : 1);
  const viewWidth = () => bookEl.getBoundingClientRect().width;
  const layoutKey = () => Math.round(viewWidth()) + "x" + perView();
  const viewStart = (index, per) => index - (index % per); // 那一組最左邊的頁
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 把 cur 那一頁捲到畫面上
  function align(smooth) {
    if (!pages.length) return;
    layout = layoutKey();
    const target = pages[viewStart(cur, perView())].el;
    const left = bookEl.scrollLeft + target.getBoundingClientRect().left - bookEl.getBoundingClientRect().left;
    bookEl.scrollTo({ left, behavior: smooth && !calm() ? "smooth" : "auto" });
  }

  function goTo(index, options) {
    const { smooth = false, history = "replace", focus = false } = options || {};
    cur = Math.max(0, Math.min(index, pages.length - 1));
    align(smooth);
    arrived(history);
    if (focus) pages[cur].el.querySelector(".body").focus({ preventScroll: true });
  }

  function turn(step, focus) {
    const per = perView();
    const next = viewStart(cur, per) + step * per;
    if (next < 0 || next >= pages.length) return;
    goTo(next, { smooth: true, focus });
  }

  // 手指滑動停下來之後，看看停在哪一頁
  function settled() {
    if (!pages.length) return;
    if (layoutKey() !== layout) return align(); // 版面剛變過：捲回原本那頁，不要相信現在的捲動位置
    const per = perView();
    const start = Math.min(Math.round(bookEl.scrollLeft / viewWidth()) * per, viewStart(pages.length - 1, per));
    if (start === viewStart(cur, per)) return; // 還在同一組，保留原本記住的那一頁
    cur = start;
    arrived("replace");
  }

  // 到了新的一頁：更新按鈕、頁碼、網址，並記住位置
  function arrived(history) {
    const per = perView();
    const page = pages[cur];
    const start = viewStart(cur, per);
    const end = Math.min(start + per, pages.length);
    $("now").textContent = page.lesson.title;
    $("where").textContent = (end - start === 2 ? start + 1 + "–" + end : String(start + 1)) + " / " + pages.length;
    $("btn-prev").setAttribute("aria-disabled", String(start === 0));
    $("btn-next").setAttribute("aria-disabled", String(end >= pages.length));
    for (let i = start - per; i < end + per; i++) if (pages[i]) checkAudio(pages[i]);
    HB.store.set("position", { lesson: page.lesson.id, page: page.n });
    writeUrl(page, history);
  }

  /* ==================== 3. 網址：#L05 是第 5 課第 1 頁，#L05-3 是第 5 課第 3 頁 ==================== */

  function writeUrl(page, how) {
    if (how === "none") return;
    const hash = "#" + encodeURIComponent(page.lesson.id) + (page.n > 1 ? "-" + page.n : "");
    if (hash === location.hash) return;
    const url = location.pathname + location.search + hash; // 保留 ?preview=1、?debug=1
    try {
      if (how === "push") history.pushState(null, "", url);
      else history.replaceState(null, "", url); // 翻頁不新增瀏覽紀錄
    } catch (err) {
      HB.log("網址沒有更新：" + err.message); // Safari 限制短時間內更新網址的次數
    }
  }

  function findPage(lessonId, n) {
    const lesson = lessons.find((x) => x.id === lessonId);
    if (!lesson) return null;
    return lesson.pages[Math.max(1, Math.min(n || 1, lesson.pages.length)) - 1].index;
  }

  function pageFromHash() {
    let hash = location.hash.slice(1);
    try {
      hash = decodeURIComponent(hash);
    } catch (err) {
      /* 網址裡有不完整的 % 編碼：照原樣找 */
    }
    if (!hash) return null;
    const whole = findPage(hash, 1); // 先當成完整的課 id
    if (whole !== null) return whole;
    const m = /^(.+)-(\d+)$/.exec(hash);
    const found = m ? findPage(m[1], Number(m[2])) : null;
    if (found === null) toast("找不到「" + hash + "」這一課，可能還沒發布。");
    return found;
  }

  function pageFromStore() {
    const saved = HB.store.get("position", null);
    return saved ? findPage(saved.lesson, saved.page) : null;
  }

  function firstPage() {
    // 從 iPhone 主畫面打開時，網址停在「加入主畫面」當時那一頁，所以改用記住的位置
    const standalone = navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
    const order = standalone ? [pageFromStore, pageFromHash] : [pageFromHash, pageFromStore];
    for (const find of order) {
      const index = find();
      if (index !== null) return index;
    }
    return 0;
  }

  let toastTimer = 0;
  function toast(message) {
    const t = $("toast");
    t.textContent = message;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 6000);
  }

  /* ==================== 4. 字體大小 ==================== */

  const SIZES = [0.85, 1, 1.2, 1.45, 1.75];
  let size = HB.store.get("font", 1);
  if (!Number.isInteger(size) || size < 0 || size >= SIZES.length) size = 1;
  function setSize(next) {
    if (next < 0 || next >= SIZES.length) return;
    size = next;
    document.documentElement.style.setProperty("--fs", SIZES[size]);
    $("btn-smaller").setAttribute("aria-disabled", String(size === 0));
    $("btn-bigger").setAttribute("aria-disabled", String(size === SIZES.length - 1));
    HB.store.set("font", size);
    align();
  }

  /* ==================== 5. 啟動 ==================== */

  function listen() {
    $("btn-prev").addEventListener("click", () => turn(-1));
    $("btn-next").addEventListener("click", () => turn(1));
    $("btn-smaller").addEventListener("click", () => setSize(size - 1));
    $("btn-bigger").addEventListener("click", () => setSize(size + 1));

    document.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // Alt+← 是瀏覽器的上一頁
      if ($("toc").open) return;
      if (e.target instanceof HTMLMediaElement) return; // 焦點在播放器上時，左右鍵是快轉和倒轉
      e.preventDefault();
      turn(e.key === "ArrowRight" ? 1 : -1, true); // 焦點跟著過去，↑↓ 才能捲動新的一頁
    });

    let timer = 0;
    bookEl.addEventListener(
      "scroll",
      () => {
        clearTimeout(timer);
        timer = setTimeout(settled, 150);
      },
      { passive: true }
    );

    // 只有從目錄跳課會新增瀏覽紀錄；按「返回」時回到跳之前那頁
    window.addEventListener("popstate", () => {
      HB.toc.close();
      const index = pageFromHash();
      if (index !== null) goTo(index, { history: "none" });
    });

    // 轉向、改視窗大小
    const relayout = () => {
      if (layoutKey() === layout) return;
      align();
      arrived("none");
    };
    window.addEventListener("resize", relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(bookEl);
    // 字型載入完成
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => align());
  }

  async function start() {
    if (location.protocol === "file:") {
      bookEl.replaceChildren(problem("請用 Live Server 打開", "直接點兩下 index.html 時，瀏覽器不允許讀取課程檔。請在 VS Code 右下角按 Go Live。"));
      return;
    }
    let book;
    try {
      book = await HB.data.loadBook({ preview: HB.flags.preview });
    } catch (err) {
      HB.log(err.message + "：" + (err.detail || ""));
      bookEl.replaceChildren(problem(err.message, err.detail || "請檢查 content/book.json。"));
      return;
    }
    document.title = book.title;
    if (!book.lessons.length) {
      bookEl.replaceChildren(problem("目前還沒有已發布的課程", "老師校對完第一課之後，這裡就會出現。"));
      return;
    }
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    build(book.lessons);
    HB.toc.build(lessons, (index) => goTo(index, { history: "push", focus: true }));
    listen();
    setSize(size);
    goTo(firstPage());
    HB.log("載入完成：" + lessons.length + " 課、" + pages.length + " 頁；畫面 " + innerWidth + "×" + innerHeight + "，一次 " + perView() + " 頁");
  }

  HB.app = { current: () => cur, pageCount: () => pages.length, perView };
  HB.ready = start(); // 自我測試頁用它知道載入完成了
})();
