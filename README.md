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

手機（≤768px）上，評語會先收成三行，點「看全文」再展開。領域若有 `.dn-mobile-summary`（見下節），手機只顯示短摘要，長導言整段藏在「看全文／收起」後面；沒有摘要的舊頁面（或漏加）則維持三行截斷加「看全文」。**文章卡片（摘要、新舊比較、圖片）與小額外閱讀維持完整顯示，不做展開。** 桌面（>768px）不顯示短摘要，長導言完整顯示，與原本完全相同。沒有 JS 時，手機看得到短摘要，長導言也不會被收合。沒有「精簡／完整」總開關：每段散文自己有按鈕。

- **不用改產生頁面的流程。** `scripts/add_nav.py`（每次產生頁面後本來就要跑；`sync-main.yml` 也會自動跑）會在每個日期頁與 `index.html` 的 `</body>` 前加上 `<!--m--><script src="mobile.js" defer></script><!--/m-->`，冪等。
- `mobile.js` 是依 STYLE.md 的版面（領域導言、評語）自動辨識元素，所以**只要照 STYLE.md 的結構產生頁面就會自動套用**；版型大改時要一起檢查 `mobile.js`。
- 不要手動刪除 `<!--m-->…<!--/m-->`，也不要在頁面裡自己加 `<script>`／`<style>` 來做手機版。

## 診斷說明框不顯示

「已排除內容」與「⚠️ 來源抓取失敗」這兩種頁首診斷框（以及同樣用途的來源狀態說明）**在桌面與手機都不顯示**。產生頁面的流程不用改，框仍可寫進 HTML；`scripts/add_nav.py` 會給這些框加上 `class="dn-notice"`，並在 `<head>` 注入 `<!--n--><style>…</style><!--/n-->`（同時負責手機短摘要的顯示規則，見下節），所以不用等 JS、也不會閃一下。`sync-main.yml` 每次 push 後也會跑，漏跑會補上。不要手動刪除 `<!--n-->…<!--/n-->`。「今日 30 秒重點」、領域導言、評語、卡片、來源統計圖與頁尾一行統計都維持顯示。

## 手機短摘要（`.dn-mobile-summary`）

從下一期起，每個領域的**長導言正前方**放一個只在手機顯示的短摘要（桌面為 `display:none`，由 `add_nav.py` 注入的 CSS 處理，不會閃一下）。長導言一定要保留，不可刪掉或改成只剩短點。格式：

```html
<div class="dn-mobile-summary"><ul>
  <li>短點一</li>
  <li>短點二</li>
</ul></div>
```

- 放在領域標籤表格之後、長導言（`Georgia` 那一段）**正前方**，不要插入別的元素。
- 2–3 則，每則大約 40 個字以內（中英混排時英文專有名詞、協議名、產品名維持原文，不要硬翻）。
- 這段標記由產生當日頁面的流程寫入；`add_nav.py` 不代寫摘要內容。舊頁面沒有這段時，手機導言維持三行截斷。
