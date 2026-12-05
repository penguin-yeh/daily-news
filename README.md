# daily-news

Penguin 每日報報的網頁版（GitHub Pages）。

**產生任何頁面前，請先讀 [STYLE.md](STYLE.md) 並照做**：「晨間電訊」風格、全部行內 CSS、Top N 方格卡片（有原文圖片就附圖）。

## 發佈方式

每天的新聞內容不再寄 email，改成直接發佈在 GitHub Pages：<https://penguin-yeh.github.io/daily-news/>

1. 當天內容整理成 `YYYY-MM-DD.html`（風格見 `STYLE.md`），再複製成 `index.html`（永遠是最新一天）。
2. commit 並 push 到 `main`（GitHub Pages 是 legacy 模式，從 main 根目錄直接部署，push 後會自動重新發布）。
3. 若產生頁面的 session 只能 push 到 `claude/*` 分支，`.github/workflows/sync-main.yml` 會自動把最新一天同步進 `main`，不需要手動操作或寄信通知。

## 日期切換（前一天／選單／後一天）

每個日期頁面與 `index.html` 最上方都有導覽列。它由 `scripts/add_nav.py` 產生（冪等、行內 CSS）：**每次產生新頁面後必須執行 `python3 scripts/add_nav.py`**，舊頁面的「後一天」才會連到新頁面。`sync-main.yml` 也會在 push 後自動跑一次，所以即使漏跑也會補上。

## 手機閱讀模式（`mobile.js`）

手機（≤768px）上，領域導言、評語會先收成三行，點「看全文」再展開。**文章卡片（摘要、新舊比較、圖片）與小額外閱讀維持完整顯示，不做展開。** 桌面（>768px）與沒有 JS 時，頁面與原本完全相同。沒有「精簡／完整」總開關：每段散文自己有按鈕。

- **不用改產生頁面的流程。** `scripts/add_nav.py`（每次產生頁面後本來就要跑；`sync-main.yml` 也會自動跑）會在每個日期頁與 `index.html` 的 `</body>` 前加上 `<!--m--><script src="mobile.js" defer></script><!--/m-->`，冪等。
- `mobile.js` 是依 STYLE.md 的版面（領域導言、評語）自動辨識元素，所以**只要照 STYLE.md 的結構產生頁面就會自動套用**；版型大改時要一起檢查 `mobile.js`。
- 不要手動刪除 `<!--m-->…<!--/m-->`，也不要在頁面裡自己加 `<script>`／`<style>` 來做手機版。

## 診斷說明框不顯示

「已排除內容」與「⚠️ 來源抓取失敗」這兩種頁首診斷框（以及同樣用途的來源狀態說明）**在桌面與手機都不顯示**。產生頁面的流程不用改，框仍可寫進 HTML；`scripts/add_nav.py` 會給這些框加上 `class="dn-notice"`，並在 `<head>` 注入 `<!--n--><style>.dn-notice{display:none!important}</style><!--/n-->`，所以不用等 JS、也不會閃一下。`sync-main.yml` 每次 push 後也會跑，漏跑會補上。不要手動刪除 `<!--n-->…<!--/n-->`。「今日 30 秒重點」、領域導言、評語、卡片、來源統計圖與頁尾一行統計都維持顯示。
