# 干涉與繞射　線上教材

高一物理「干涉與繞射」3 節課的線上教材，由 `../02_已填寫參考範例/` 的 10 份表格（01–08、10）整合而成。內容型表格（正文、學習單、延伸資源、核心題、學習困難）直接放上網頁；串接型表格（教案、雙向細目表、素材清單、需求腳本、數位整合規劃）決定網頁的骨架、順序、揭示規則、AI 追問與學習紀錄。

## 線上版

- 網址：<https://myrtlema.github.io/interference-diffraction-courseware/>
- 原始碼：<https://github.com/myrtlema/interference-diffraction-courseware>（公開）
- 線上版的作答紀錄一樣存在使用者自己的瀏覽器裡，不會上傳到 GitHub。
- 更新方式：修改後 `git add -A && git commit -m "說明" && git push`，GitHub Pages 約 1 分鐘後自動更新。

## 怎麼開

在 Finder 雙擊 `index.html`，或執行：

```bash
open index.html
```

- 不需要安裝、伺服器或網路。只有延伸資源頁的外部連結需要連網。
- 建議使用 Chrome、Edge 或 Safari 的新版本。
- 第一次進入節次頁會要求輸入學生代碼。作答存在這台電腦的瀏覽器裡，換電腦或換瀏覽器不會跟著走。

## 學生與教師

| | 學生模式（預設） | 教師模式 |
|---|---|---|
| 切換 | — | 右上角按「學生模式」，輸入 PIN（預設 `0000`，改在 `js/config.js`） |
| 看得到 | 正文、學習單作答、素材、核心問題、AI 追問、延伸資源、評量說明、自己的紀錄 | 另外看到教案時間表、教學指引、參考答案、常見錯誤、成功規準、困難速查與提示階梯、雙向細目表、需求腳本、08 驗收情境、素材授權總表、「教師總覽」頁 |
| 實拍與模擬 | 交出預測後才顯示 | 一律顯示 |
| 畫圖題 | 可以畫，也可以改用下方的文字描述（擇一即可，方便只用鍵盤的學生） | 同左 |

PIN 只用來避免學生誤開教師模式，不是資安措施。教師內容在學生模式下不會放進頁面原始碼。

## 頁面

| 檔案 | 內容 |
|---|---|
| `index.html` | 單元首頁：核心問題、三節入口、知識節點順序、學習目標與評量對應 |
| `lesson1.html`–`lesson3.html` | 三節課，依 02 教案時間軸排列；左側時間軸可跳段 |
| `assessment.html` | 前測、隨堂、後測（教師模式顯示雙向細目表） |
| `extension.html` | 三階段學習進程與延伸資源 |
| `teacher.html` | 教師總覽（只在教師模式出現在選單） |
| `record.html` | 我的紀錄：匯出 JSON／CSV、清除本機紀錄；教師可匯入全班 JSON 合併 |

## 資料夾結構

```
線上教材_干涉與繞射/
├── index.html … record.html   8 個頁面（只是外殼，內容由 js 依資料產生）
├── content/                   所有內容（換單元只改這裡）
│   ├── unit.json              單元基本資料、目標、評量規劃、附件（01、02）
│   ├── nodes.json             知識節點正文（01）
│   ├── lessons.json           三節時間表與教學指引（02）
│   ├── worksheets.json        學習單題目與教師欄（03；第1、3節為草擬）
│   ├── core_questions.json    核心題目卡（05）
│   ├── assessment.json        雙向細目表（06）
│   ├── assets.json            素材清單、作者與授權（07A）
│   ├── media_scripts.json     圖、動畫、模擬需求腳本（07B）
│   ├── digital_plan.json      數位流程、AI、紀錄、驗收（08）
│   ├── difficulties.json      學習困難與 L1–L3 提示階梯（10）
│   ├── extension.json         延伸資源（04）
│   ├── layout.json            串接設定：每段放哪些正文、題目、素材、核心題；素材怎麼呈現
│   ├── ai_rules.json          AI 追問的比對規則
│   └── template_hints.json    範本提示（不上網站，覆蓋率檢查會扣除）
├── js/
│   ├── data.js                由 content/*.json 自動產生，勿手改
│   ├── config.js              教師 PIN、真實 AI 設定
│   ├── app.js  forms.js  ai.js  pages.js  sims.js
├── css/style.css
├── assets/photos/             14 張 Wikimedia Commons 照片（依各自授權）
├── assets/sketches/           07B、08 原檔內嵌的草圖
├── _source/                   10 份 docx 轉出的 Markdown（比對用）
├── tools/                     build_data.py、coverage.py、crosscheck.py、dump_text.js、a11y_check.js
├── MAP.md  CONFLICTS.md  PLAN.md  COVERAGE.md  TEST.md  HANDOFF.md
└── test_screens/              驗收截圖
```

## 修改內容

1. 改 `content/` 裡對應的 JSON。每筆資料的 `src` 欄位標出它來自哪份原檔的哪一段。
2. 重新產生資料檔：

```bash
python3 tools/build_data.py
```

3. 重新整理瀏覽器。

## 換成別的單元

1. 依新單元的 01–10 表格，改寫 `content/` 裡的 JSON，欄位結構照舊。
2. 改 `content/layout.json`：每節有幾段（要和 `lessons.json` 的時間表段數相同），每段依序放哪些區塊。可用的區塊有：`text`（節點段落）、`cond`（成立條件）、`q`（題目）、`revise`（回頭修訂前一節的題目）、`asset`（素材，可加 `gate` 設定交出哪一題後才顯示）、`compare`、`gallery`、`core`（核心題）、`ladder`（提示階梯，教師用）、`anim`（動畫）。
3. 改 `content/ai_rules.json`：每題要比對的錯誤類型與關鍵詞。
4. 執行 `python3 tools/build_data.py`，再執行 `python3 tools/crosscheck.py`，確認題號、素材、節次都對得上。
5. **要另外處理的部分**：`js/sims.js` 裡的模擬（繩波、水波、雙狹縫、單狹縫、薄膜）是這個單元專用的；新單元要在 `layout.json` 的 `asset_render` 改用照片，或在 `sims.js` 新增模擬。頂端條紋帶的樣式也在 `sims.js`。

## 檢查工具

| 指令 | 作用 |
|---|---|
| `python3 tools/crosscheck.py` | 題號、素材編號、節次、授權的交叉檢查 |
| `python3 tools/coverage.py` | 逐句覆蓋檢查，產生 `COVERAGE.md`。要先更新網站全文：在教師模式逐頁開啟，於瀏覽器主控台執行 `tools/dump_text.js` 的內容，把結果存成 `tools/_site_text/<頁名>.json` |
| `tools/a11y_check.js` | 在學生模式的主控台執行：教師欄位是否外露、替代文字、橫向溢出 |

## AI 追問

- 預設用離線規則，不需要金鑰，也不會連網。規則依 10 的 L1→L2→L3 階梯：一次只問一個問題，不給答案；同一錯誤連續兩層提示後仍在，就顯示「請舉手找老師」。
- 要接真實 AI：在 `js/config.js` 設 `ai.enabled: true`，填入 `endpoint`、`apiKey`、`model`。目前的請求格式是通用寫法，要依實際服務的 API 調整 `js/ai.js` 的 `remoteNext`。金鑰寫在前端檔案裡，任何拿到檔案的人都看得到，正式使用時應改由學校的伺服器轉送。連線失敗時，畫面會提供重試、改用離線提示、略過。

## 學習紀錄與隱私

- 紀錄存在瀏覽器的 localStorage，鍵名是 `idr:v1:rec:<學生代碼>`。
- 欄位依 08：學生代碼、活動、題號、初稿、修訂與理由、操作紀錄、AI 對話與提示歷程、轉教師標記、揭圖時間、教材版本。
- 共用電腦請在下課前下載，再到「我的紀錄」按「清除這台電腦上的紀錄」。保管人、保存期限與刪除方式由授課教師決定（08）。

## 來源與授權

- 原教材設計：江長屹（台師大科教所），範例 v1.0，115.09.04。
- 照片依 Wikimedia Commons 各自的授權（CC BY、CC BY-SA、CC0、Public Domain），作者與來源頁顯示在每張照片下方，也列在教師總覽的素材授權總表。
- 標「本整合重製」的圖與模擬：原檔未附，依 07A 的用途與 07B 的規格重新製作。

## 已知限制

詳見 `TEST.md` 第五節。重點如下：

- 只在 Chrome 測過。
- 真實 AI 沒有接過實際服務。
- 第1、3節的題目是草擬的，需要教師確認。
