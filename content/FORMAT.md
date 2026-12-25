# 課程格式說明

每一課是一個 JSON 檔，放在 content/lessons/。書裡有哪幾課、順序如何，寫在 content/book.json。

## book.json

| 欄位 | 說明 |
|---|---|
| title | 書名 |
| lessons | 課程清單，照這個順序排進書裡 |
| lessons 裡的 id | 課號，例如 L05，全書不重複。網址加 #L05 就能直達這一課 |
| lessons 裡的 title | 課名，網頁上顯示的是這裡的課名 |
| lessons 裡的 file | 課程檔路徑，例如 lessons/lesson-05.json |
| lessons 裡的 status | 見下表 |

| status | 意思 | 誰看得到 |
|---|---|---|
| published | 老師校對過的正式課 | 所有人 |
| draft | 還沒校對的草稿 | 網址加 ?preview=1 才出現，頁首標「草稿，尚未校對」 |
| test | 你自己測試用的課 | 所有人都看得到，所以**上線前要全部刪掉** |

## 課程檔的開頭

| 欄位 | 必填 | 說明 |
|---|---|---|
| id | 是 | 和 book.json 的 id 一樣 |
| title | 是 | 和 book.json 的 title 一樣 |
| reviewed | 正式課必填 | 老師校對完的日期，格式 YYYY-MM-DD。不要寫老師的名字 |
| pages | 是 | 這一課的每一頁，照順序排 |

每一頁有一個 type，共四種。

### type 是 text：課文和詞彙

- title：這一頁的標題，會出現在目錄。
- lines：課文，每一項是一行。speaker（說話者，不是對話就不用寫）、hi（天城體）、roman（羅馬拼音）、zh（中文翻譯）。
- audio：整篇課文的錄音路徑，例如 assets/audio/l01-dialogue.mp3，沒有就不要寫。頁面最上方會出現播放器。
- source：教材出處，用了別人的開放授權教材才寫。text（說明）、url（原始網頁）、license_url（授權條款），兩個網址都要 https:// 開頭。
- words：詞彙，每一項是一個詞。
  - id：例如 L05-w1
  - hi、roman、zh：天城體、拼音、中文
  - pos：詞性，例如名詞、動詞、形容詞
  - gender：名詞要填「陽」或「陰」，其他詞性不用寫
  - ex_hi、ex_zh：例句和例句中文，可以都不寫，但不能只寫一個
  - audio：音檔路徑，例如 assets/audio/l05-w1.mp3，沒有錄音就不要寫這一欄

roman 在草稿和測試課可以先留空，check.html 會列為「尚未填寫」；正式課一定要填。

lines 和 words 可以只有其中一種。詞彙很多時，建議另外開一頁。

### type 是 grammar：文法

- title：標題。
- notes：每一項是一段說明。zh（中文說明）、examples（例句，每句有 hi、roman、zh，沒有例句可以不寫）。

### type 是 verbs：動詞活用表

- id：例如 L05-v1
- verb、roman、zh：原形、原形拼音、意思。
- tenses：每一項是一個時態。name（時態名稱）、rows（每個人稱一列）。
  - 每一列：person（人稱）、m（陽性形）、m_roman（陽性拼音）、f（陰性形）、f_roman（陰性拼音）。兩種形式相同時，兩欄填一樣。

### type 是 quiz：測驗

- title：標題。
- questions：每一項是一題。
  - id：例如 L05-q1
  - q：題目
  - options：選項，至少兩個，不能重複
  - answer：正確選項的位置，**從 0 開始數**。第一個選項是 0，第三個選項是 2
  - explain：解說。讀者一選就會看到，選錯時也會看到

改了選項的順序，記得一起改 answer。題目、選項、解說都是純文字，不要夾 HTML。

## 完整範例

```json
{
  "id": "L05",
  "title": "第 5 課：〔課名〕",
  "reviewed": "",
  "pages": [
    {
      "type": "text",
      "title": "課文",
      "lines": [
        { "speaker": "A", "hi": "〔天城體句子〕", "roman": "〔羅馬拼音〕", "zh": "〔中文翻譯〕" }
      ],
      "words": [
        { "id": "L05-w1", "hi": "〔天城體〕", "roman": "〔拼音〕", "pos": "名詞", "gender": "陰",
          "zh": "〔中文〕", "ex_hi": "〔天城體例句〕", "ex_zh": "〔例句中文〕",
          "audio": "assets/audio/l05-w1.mp3" }
      ]
    },
    {
      "type": "grammar",
      "title": "文法",
      "notes": [
        { "zh": "〔文法說明〕", "examples": [ { "hi": "〔天城體例句〕", "roman": "〔拼音〕", "zh": "〔中文〕" } ] }
      ]
    },
    {
      "type": "verbs",
      "id": "L05-v1", "verb": "〔原形〕", "roman": "〔拼音〕", "zh": "〔意思〕",
      "tenses": [
        { "name": "〔時態〕",
          "rows": [
            { "person": "我", "m": "〔陽性形〕", "m_roman": "〔陽性拼音〕", "f": "〔陰性形〕", "f_roman": "〔陰性拼音〕" }
          ] }
      ]
    },
    {
      "type": "quiz",
      "title": "小測驗",
      "questions": [
        { "id": "L05-q1", "q": "〔題目〕", "options": ["〔選項 1〕", "〔選項 2〕", "〔選項 3〕", "〔選項 4〕"],
          "answer": 2, "explain": "〔解說〕" }
      ]
    }
  ]
}
```

## 共同規則

- **檔名一律小寫**，用連字號，例如 lesson-05.json、l05-w1.mp3。
- **id 的編法**：課號加上 w（詞彙）、v（動詞表）、q（題目）和號碼，例如 L05-w1。全書不能重複。已經發布的 id 不要改，測驗紀錄和以後的多人遊戲都靠它。
- **〔 〕是佔位文字**，代表老師還沒填。draft 和 test 課裡只算「尚未填寫」；正式課裡有〔 〕算錯誤。
- **天城體統一成 Unicode NFC。** 看起來一樣的字，電腦可能當成不同的字，轉檔時請 Claude Code 處理。
- **印地語一字不改照抄**老師給的內容。

## 羅馬拼音：等老師選一種

> 狀態：**還沒決定**。請老師從下面選一種，選好後把另外兩種刪掉，全書照同一種寫。

| 寫法 | 長母音 | 捲舌音 ट ड ण 和一般的 त द न | 特點 |
|---|---|---|---|
| 學術式（IAST 或 ISO 15919） | 上面加橫線：ā、ī、ū | 分得出來：ṭ ḍ ṇ 和 t d n | 最精確，附加符號多，打字慢 |
| 印度官方式（Hunterian） | 上面加橫線：ā、ī、ū | 不分，都寫 t d n | 比較好讀，但看拼音分不出捲舌音 |
| 日常式（像傳訊息） | 重複字母：aa、ee、oo | 通常不分 | 最好打，每個人寫法不同，要先說好規則 |

這張表是給你和老師討論用的整理，細節以老師說的為準。

請老師一起決定：鼻音怎麼標、字尾不發音的 a 要不要寫。

## 測試課

T1、T2、T3 是測試課，沒有真正的課程內容。T1 第一行的天城體只是用來測試字型。**上線前要刪掉這些：**

- content/lessons/lesson-test-1.json、lesson-test-2.json、lesson-test-3.json
- book.json 裡 T1、T2、T3 那三行
- assets/audio/t1-w1.mp3（一聲嗶，不是印地語）
- selftest.html（它靠測試課運作）
