# 印地語電子書專案規則

- 只用純 HTML、CSS、JavaScript。不用框架、npm、建置工具或外部 JavaScript 函式庫。
- 所有檔案路徑一律用相對路徑，例如 content/book.json，不要以 / 開頭。網站放在 GitHub Pages 的 /hindi-book/ 底下，開頭有斜線的路徑在線上會 404。
- 檔名一律小寫、用連字號，例如 lesson-05.json。GitHub Pages 分大小寫，Windows 不分。
- 讀 JSON 一律用 fetch(路徑, { cache: "no-cache" })。讀取或解析失敗時，在頁面上顯示是哪一個檔案出錯，其他課照常顯示。
- 我（作者）不懂印地語。印地語內容一律來自老師提供的範本，一字不改照抄，文字統一成 Unicode NFC。有任何印地語疑問，整理成「要問老師的問題」清單給我轉交，不要問我對不對，也不要自己改或補。
- 不要自己編印地語。需要範例時一律用〔天城體〕這類明顯的佔位文字。羅馬拼音照 content/FORMAT.md 的規則。
- 產生印地語文字的元素都加上 lang="hi"。
- 每個詞彙、動詞表和題目都有全書不重複的 id（例如 L01-q1）；讀課程資料的程式只放在 js/data.js，以後的多人遊戲頁會共用。
- 不可以用 user-scalable=no 關掉縮放；按鈕要有文字標籤；尊重「減少動態效果」設定。
- 用 history.replaceState 或 pushState 更新網址時，保留原本的查詢字串（例如 ?preview=1、?debug=1）。
- 只做我這一次要求的事，不要改其他課的內容。
- 我是新手：執行任何指令前，先用中文說明它會做什麼，等我同意。完成後告訴我改了哪些檔案、怎麼確認結果。

## 目前狀態（第一版，2026-12-24 在雲端寫好）

- 施工圖 2a、3a、3b、4a、4b、4c、5、6 的程式都已經寫好，不要從頭重做。還沒做：git 和 GitHub（2b、2c）、真機檢查（7）、上線前檢查（8）。
- 第一版只用模擬的方式測過程式邏輯，還沒有在真的瀏覽器裡跑過。請先用 Live Server 打開 selftest.html，有紅字就先修紅字。
- 改完 js/ 或 css/ 裡的任何檔案，都請我再打開一次 selftest.html。改完課程內容，請我打開 check.html。

## 程式分工

- js/ui.js：錯誤收集和 ?debug=1 面板、建立元素、lang="hi"、localStorage。最先載入。
- js/data.js：讀課程資料、用 id 找詞彙或題目。不碰畫面，以後 game.html 共用。
- js/verbs.js、js/quiz.js、js/toc.js：動詞表、測驗、目錄。
- js/app.js：畫頁面、翻頁、網址、字級、記住位置。最後載入。
- css/style.css：一次顯示一頁或兩頁只寫在這裡的 media query（--per-view），app.js 只讀結果。
- #book 裡面只能放 .page，因為雙頁模式靠「第奇數個子元素」對齊。
- 目前位置一律記「課 id＋該課第幾頁」，不要存捲動距離或全書頁碼。
- 網址 #L05 是第 5 課第 1 頁，#L05-3 是第 5 課第 3 頁。
