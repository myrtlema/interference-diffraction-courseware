# HANDOFF：干涉與繞射線上教材

- 最後更新：2026-11-27，Claude Code（Opus 5.5）
- 依據：`../vibe-coding-prompts.md` 的三步驟
- 狀態：**Prompt 1、2、3 全部完成。** 驗收結果見 TEST.md，覆蓋率見 COVERAGE.md，使用說明見 README.md。
- 衝突處理：使用者回覆「全照建議」，CONFLICTS.md 的 C1–C19 都照建議處理。

## 網站

- 線上版（GitHub Pages）：https://myrtlema.github.io/interference-diffraction-courseware/
- 公開 repo：https://github.com/myrtlema/interference-diffraction-courseware（main 分支即發布來源；本資料夾就是該 repo 的本機副本）

- 雙擊 `index.html` 就能開，不需要伺服器或網路（外部延伸資源連結除外）。
- 頁面：index、lesson1–3、assessment、extension、teacher（只在教師模式出現）、record。
- 教師模式 PIN：`0000`，在 `js/config.js` 修改。
- 真實 AI：預設關閉，用離線規則；`js/config.js` 的 `ai` 可開啟。

## 檔案結構

- `content/*.json`：所有內容。`layout.json` 是串接設定（每段放什麼）；`ai_rules.json` 是 AI 追問規則。
- 改完 content 後執行 `python3 tools/build_data.py`，會重新產生 `js/data.js`。
- `js/app.js`：核心、紀錄、模式、素材卡。`forms.js`：作答。`ai.js`：AI 追問。`pages.js`：各頁。`sims.js`：模擬與重製圖。
- `assets/photos/`：14 張 Wikimedia 照片（使用者同意後下載，1280px）。`assets/sketches/`：07B、08 原檔內嵌的草圖。

## 已實測（Chrome，file://）

- 揭圖閘門：預測沒填完就擋下；交出完整預測後才顯示實拍與模擬。
- AI：欄位不完整時按鈕停用；L1 → L2 → 轉教師；索取答案時引回觀察；修正後給 L3，再提示可收尾。
- 初稿與修訂分開保存；重新整理後作答還在；紀錄頁能匯出 JSON／CSV。
- 學生模式沒有教師區塊；教師模式第2節有 25 個教師區塊。
- 手機寬度 390px 沒有橫向溢出。主控台沒有錯誤。

## Prompt 3 結果

- 逐句覆蓋：1,154 句，100%（0 句遺漏；1 句簡體字替代文字列為不適合）。
- 08 的五個驗收情境全部通過；截圖在 `test_screens/`。
- 交叉檢查 0 個問題；學生版 8 頁都沒有教師欄位外露；手機版沒有溢出；替代文字齊全。
- 測試中修正了三處：Enter 放大照片會一開就關、水波模擬選點加上鍵盤按鈕、CSV 加上 08 的 ACT01 欄。
- 畫圖欄原本沒有鍵盤替代方式；使用者決定「改成可用文字」，已加文字描述欄（畫圖或文字擇一），純鍵盤複測通過。
- 未測：真實 AI 服務、Chrome 以外的瀏覽器與 iPad 觸控。

## 待教師確認

- 第1、3節的草擬題（標「草擬題」）與教師欄參考答案。
- 重製的模擬與示意圖（標「本整合重製」）是否符合原意。
- 08 的 T01 暫時對應雙狹縫架設示意（C9）。
