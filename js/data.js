/* data.js：讀課程資料。電子書和以後的多人遊戲頁（game.html）共用這一支。
   這裡只讀資料，不碰畫面。

   const book = await HB.data.loadBook({ preview: true });
   book.lessons  → [{ id, title, file, status, data, error }]
   book.find("L05-w1") → { kind: "word", item, lessonId }                       */
(function () {
  "use strict";
  const HB = (window.HB = window.HB || {});
  const BASE = "content/"; // 相對路徑，不要以 / 開頭

  class DataError extends Error {
    constructor(kind, file, detail) {
      const name = file.split("/").pop();
      super(kind === "missing" ? name + " 讀不到" : name + " 格式錯誤");
      this.kind = kind; // "missing" 讀不到；"format" 格式錯誤
      this.file = file;
      this.detail = detail || "";
    }
  }

  // JSON 壞掉時，盡量說出是第幾行
  function whereIsIt(text, err) {
    let m = /line (\d+)/i.exec(err.message);
    if (m) return "大約在第 " + m[1] + " 行。" + err.message;
    m = /position (\d+)/i.exec(err.message);
    if (m) return "大約在第 " + text.slice(0, Number(m[1])).split("\n").length + " 行。" + err.message;
    return err.message;
  }

  async function readJson(file) {
    let text;
    try {
      const res = await fetch(BASE + file, { cache: "no-cache" });
      if (!res.ok) throw new Error("伺服器回應 " + res.status);
      text = await res.text();
    } catch (err) {
      throw new DataError("missing", file, err.message);
    }
    try {
      return JSON.parse(text);
    } catch (err) {
      throw new DataError("format", file, whereIsIt(text, err));
    }
  }

  async function readLesson(entry) {
    const lesson = Object.assign({}, entry, { data: null, error: null });
    const file = String(entry.file || "（book.json 沒有填 file）");
    try {
      const data = await readJson(file);
      if (!data || !Array.isArray(data.pages) || !data.pages.length) {
        throw new DataError("format", file, "找不到 pages 陣列，或裡面沒有任何一頁。");
      }
      lesson.data = data;
    } catch (err) {
      lesson.error = err instanceof DataError ? err : new DataError("format", file, err.message);
    }
    return lesson;
  }

  // 把每個詞彙、動詞表、題目依 id 建成索引，遊戲只要傳 id 就能找到題目
  function buildIndex(lessons) {
    const index = new Map();
    const add = (kind, item, lessonId) => {
      if (item && item.id && !index.has(item.id)) index.set(item.id, { kind, item, lessonId });
    };
    for (const lesson of lessons) {
      if (!lesson.data) continue;
      for (const page of lesson.data.pages) {
        if (!page) continue;
        if (Array.isArray(page.words)) page.words.forEach((w) => add("word", w, lesson.id));
        if (page.type === "verbs") add("verb", page, lesson.id);
        if (Array.isArray(page.questions)) page.questions.forEach((q) => add("question", q, lesson.id));
      }
    }
    return index;
  }

  // published 和 test 一律顯示；draft 只有 preview 時才顯示
  const isVisible = (entry, preview) => entry.status === "published" || entry.status === "test" || (preview && entry.status === "draft");

  HB.data = {
    DataError,
    // preview: 是否包含草稿課；all: 連 status 填錯的課也讀（check.html 用）
    async loadBook(options) {
      const { preview = false, all = false } = options || {};
      const book = await readJson("book.json");
      if (!book || !Array.isArray(book.lessons)) throw new DataError("format", "book.json", "找不到 lessons 陣列。");
      const entries = book.lessons.filter((x) => x && (all || isVisible(x, preview)));
      const lessons = await Promise.all(entries.map(readLesson)); // 一課壞掉不影響其他課
      const index = buildIndex(lessons);
      return { title: book.title || "印地語電子書", lessons, find: (id) => index.get(id) || null };
    },
    // 檔案存不存在（只問，不下載內容）
    async fileExists(path) {
      try {
        return (await fetch(path, { method: "HEAD", cache: "no-cache" })).ok;
      } catch (err) {
        return false;
      }
    }
  };
})();
