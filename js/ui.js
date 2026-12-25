/* ui.js：各支程式共用的小工具。
   1. 錯誤收集和 ?debug=1 除錯面板（所以這支要最先載入）
   2. 建立網頁元素、替天城體加上 lang="hi"
   3. 安全地讀寫 localStorage（讀不到也不會出錯） */
(function () {
  "use strict";
  const HB = (window.HB = window.HB || {});

  /* ---------- 網址參數 ---------- */
  const params = new URLSearchParams(location.search);
  HB.flags = {
    preview: params.get("preview") === "1", // 顯示草稿課
    debug: params.get("debug") === "1" // 顯示除錯面板
  };

  /* ---------- 除錯面板 ---------- */
  const lines = [];
  let box = null;
  function paint() {
    if (!HB.flags.debug || !document.body) return;
    if (!box) {
      box = document.createElement("pre");
      box.id = "debug";
      box.setAttribute("aria-label", "除錯面板");
      document.body.appendChild(box);
    }
    box.textContent = "除錯面板（把這裡的文字貼給 Claude Code）\n" + lines.join("\n");
    box.scrollTop = box.scrollHeight;
  }
  HB.log = function (message) {
    lines.push(new Date().toTimeString().slice(0, 8) + "  " + message);
    if (lines.length > 200) lines.shift();
    paint();
  };
  window.addEventListener(
    "error",
    function (e) {
      const t = e.target;
      if (t && t !== window && (t.src || t.href)) HB.log("檔案載入失敗：" + (t.src || t.href));
      else HB.log("JavaScript 錯誤：" + e.message + "（" + (e.filename || "").split("/").pop() + " 第 " + e.lineno + " 行）");
    },
    true // 圖片、程式檔載入失敗的事件不會往上傳，要在捕獲階段接
  );
  window.addEventListener("unhandledrejection", function (e) {
    HB.log("未處理的錯誤：" + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason));
  });
  document.addEventListener("DOMContentLoaded", paint);
  HB.log("瀏覽器：" + navigator.userAgent);

  /* ---------- 建立元素 ---------- */
  // el("p", { class: "zh" }, "文字", 另一個元素)
  HB.el = function (tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const key in attrs || {}) {
      const value = attrs[key];
      if (value === undefined || value === null || value === false) continue;
      if (key === "onclick") node.addEventListener("click", value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child === undefined || child === null || child === false) continue;
      node.append(child); // 字串一律當純文字放進去，不會被當成 HTML
    }
    return node;
  };

  // 天城體的 Unicode 範圍（含吠陀擴充和擴充 A 區）
  HB.hasDevanagari = (s) => /[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF]/.test(s || "");

  // 印地語欄位：整個元素標成 lang="hi"。佔位文字〔…〕是中文，不標。
  HB.hi = function (tag, cls, text) {
    return HB.el(tag, { class: "hi " + (cls || ""), lang: HB.hasDevanagari(text) ? "hi" : null }, text || "");
  };

  // 中印夾雜的文字（題目、選項、解說）：只把天城體那幾段包成 lang="hi"
  HB.mixed = function (text) {
    const run = /[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D]+(?:[ ,.!?\-]+[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D]+)*/g;
    const out = [];
    const s = String(text === undefined || text === null ? "" : text);
    let last = 0;
    for (const m of s.matchAll(run)) {
      if (m.index > last) out.push(s.slice(last, m.index));
      out.push(HB.el("span", { class: "hi", lang: "hi" }, m[0]));
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push(s.slice(last));
    return out;
  };

  /* ---------- localStorage ---------- */
  // 同一個 GitHub 帳號的網站共用 localStorage，所以名字前面加上 hindi-book:
  const PREFIX = "hindi-book:";
  HB.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        const value = raw === null ? null : JSON.parse(raw);
        return value === null ? fallback : value;
      } catch (err) {
        return fallback; // 無痕模式、被清掉或內容壞掉：當作沒有
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
      } catch (err) {
        HB.log("無法儲存設定：" + err.message);
      }
    }
  };
})();
