# AGENTS.md — WowUserScript

給 AI agent 與新進維護者的專案指南。**動手改任何檔案前先讀完本檔。**

## 這是什麼

一組把英文 WoW 工具網站在地化成**正體中文（zh-TW）** 的 UserScript（Tampermonkey / Violentmonkey）。
沒有 build step、沒有套件管理、沒有測試框架 — 原始檔即成品，直接被瀏覽器載入執行。
唯一的產生器是 `tools/generate-game-names.mjs`，見〈遊戲資料譯名〉。

## 檔案地圖

| 檔案 | 角色 |
|---|---|
| `libs/wowhead-tw-helper.js` | 共用函式庫（UMD），所有 `.user.js` 透過 `@require` 載入 |
| `libs/game-names-tw.js` | **generated** — 副本／團本／首領／種族／職業／專精的官方繁中譯名 |
| `tools/generate-game-names.mjs` | 產生上面那支；資料來自 wago.tools 的 client DB2，**不要手改產出檔** |
| `tools/inject-proxy.py` | 驗證用反向代理：把目標站轉到 127.0.0.1 並注入本機 lib 與 userscript（內建瀏覽器沒有 Tampermonkey 時用） |
| `raidbots-zh-hant.user.js` | raidbots.com 全站翻譯 + Wowhead 連結修補（最大宗） |
| `archon-zh-hant.user.js` | archon.gg 翻譯 |
| `bloodmallet-zh-hant-wowhead.user.js` | bloodmallet.com 翻譯 + zh-hant 語言選項注入 |
| `keystoneloot-zh-hant.user.js` | keystoneloot.io 翻譯 + Wowhead 連結修補 |
| `libs/keystoneloot-tw.js` | **site-specific dictionary** — KeystoneLoot 自有 UI 字串 |
| `docs/keystoneloot-translation-prep.md` | KeystoneLoot 瀏覽器掃描、共用邊界與待驗證項目 |
| `wowhead-dual-language-title.user.js` | Wowhead 雙語標題 + 中英跨語搜尋（獨立，不使用 helper） |
| `wowhead-tooltip-zh-hant.user.js` | 第三方網站的 Wowhead 提示繁中化, 可從腳本選單翻譯文章連結的遊戲名稱, 以及啟用測試服的正式服繁中資料 (獨立, 不使用 helper) |

## 遊戲資料譯名 — 本專案最重要的一條規則

> **遊戲內資料的譯名一律不手寫。有 ID 就用 ID 去拿官方譯名。**

手寫字典會隨改版漂移。實測稽核 82 個副本／團本，**29 個（35%）與官方繁中不符** —
例如 `The Necrotic Wake` 官方是「死靈戰地」而非「瘟疫之歿」、`Manaforge Omega` 是
「法力熔爐歐美加」而非「法力靈爐歐米茄」。這不是筆誤，是無人維護的必然結果。

三條取得譯名的管道，依資料類型選用：

| 資料類型 | ID 來源 | 譯名來源 | 現況 |
|---|---|---|---|
| 物品／法術／附魔／通貨 | 頁面上的 Wowhead 連結 | Wowhead widget（`data-wh-rename-link="true"`） | **執行期自動**，無字典 |
| 副本／團本／首領 | DB2 `JournalInstance` / `JournalEncounter` | wago.tools `?locale=zhTW` | **產生器**，見下 |
| 種族／職業／專精／英雄天賦 | DB2 `ChrRaces` / `ChrClasses` / `ChrSpecialization` / `TraitSubTree` | 同上 | **產生器** |
| 鑲飾效果／系統名／屬性名（站方原樣印出、頁面上沒有 ID） | 產生器裡逐列登記 BaseTag／ID | 同上 | **產生器**，見〈逐列登記〉 |
| 站台自己的 UI 字串 | 無 ID | 只有這類才手寫 | 各腳本的 `EXACT_TW` 等 |

**絕對不要**為了翻譯一個副本、首領、種族或專精而新增字典項目。改跑產生器。

### 逐列登記（`LABEL_TABLES`）— 沒有 ID 可查的遊戲字串

有些遊戲字串站方是直接印成純文字的，頁面上找不到任何 ID：raidbots 會在品名下面
印鑲飾效果名（`Venomcursed Mastery`），Top Gear 的面板標題是 Midnight 的系統名
（`Omnium Folio`）。這類字串既不是站台自創的 UI 文字，也沒有連結可以讓 Wowhead
widget 改名。

解法不是手寫譯名，是**在產生器裡登記「哪一列」**：

```js
// tools/generate-game-names.mjs
const LABEL_TABLES = [
  { db2: 'GlobalStrings', column: 'TagText_lang', key: 'BaseTag',
    values: ['MIDNIGHT_LANDING_PAGE_TITLE', 'ITEM_MOD_CR_AVOIDANCE_SHORT', ...] },
  { db2: 'SpellName', column: 'Name_lang', key: 'ID',
    values: ['1307922' /* Venomcursed Mastery */, ...] },
];
```

登記的是 BaseTag 或 ID，中文一樣由 client 資料提供，改版重跑就會跟著更新。
整張表帶不動（SpellName 上百萬列），所以 wago.tools 的 CSV 端點用 `filter` 一列
一個請求：`/db2/SpellName/csv?locale=zhTW&filter[ID]=1307922`。
**`filter` 是模糊比對**（`ITEM_MOD_VERSATILITY` 也會掃到 `..._SHORT`），所以產生器
會自己挑出完全相等的那一列。

查新字串的 ID：wago.tools 的 DB2 瀏覽器可以反查，例如用英文名在 `SpellName`
的 `Name_lang` 上過濾。產出掛在 `window.WowGameNamesTw.lookupLabel(en)`。

### 重跑產生器（每次遊戲改版）

```sh
node tools/generate-game-names.mjs
```

**不需要任何憑證或 API key。** 資料來自 wago.tools 匯出的 WoW client DB2 表
（`https://wago.tools/db2/<Table>/csv?locale=zhTW`），同一張表換 `locale` 就能拿到
enUS 與 zhTW，依 `ID` 欄配對即可。新副本／新首領會自動出現，不需要人工登記 ID。

不連網的模板驗證：

```sh
node tools/generate-game-names.mjs --self-test
```

### 已評估並否決的兩條路，不要再走回去

1. **Wowhead tooltip 端點解析副本／首領。**
   `nether.wowhead.com/tooltip/{type}/{id}` 雖然帶 `Access-Control-Allow-Origin: *`，
   但只認 `item` / `spell` / `npc` / `zone` / `quest` / `currency` / `object` /
   `achievement` / `item-set`，**沒有 journal / encounter 類型**。
   而且要用它就得先有一張「頁面英文名 → Wowhead zone id」的表，那張表一樣要每次
   改版手動加，維護成本跟直接寫譯名沒有差別 —— 是繞路，不是解法。
2. **暴雪 Game Data API。**
   有官方 `zh_TW`，但需要 OAuth client credentials，secret 無法放進公開 userscript，
   也讓產生器多一道申請手續。wago.tools 直接給同樣的 client 資料且免憑證。

## 驗證：沒有 Tampermonkey 怎麼看腳本跑起來的樣子

桌面版內建瀏覽器沒有 userscript manager，也擋外站對 localhost 的請求。用
`tools/inject-proxy.py` 把目標站整站轉到 127.0.0.1 並注入本機 lib 與 userscript
（用法與限制見檔頭）。掃描方式：用 TreeWalker 列出頁面上仍是英文、或中英夾雜的
文字節點，排除 Wowhead anchor（那些歸 widget）。**中英夾雜是最重要的訊號**——
代表通用規則搶在 widget 前面動了連結文字，或是站方把句子拆成好幾個節點而字典只
比對到其中一段。

站方改版是常態（2026-09 一次掃描就抓到 keystoneloot／bloodmallet／raidbots 三站的
標籤改字），使用者回報某處變英文時先跑一次掃描，再決定是字典漏字還是結構變了。

## 架構

### `WowheadTwHelper`（`libs/wowhead-tw-helper.js`）

1. **全域語系覆寫** — `setupGlobalLocale()` 覆寫 `window.Locale`（`getId() → 10`）與
   `window.whTooltips`（`domain: 'tw'`, `locale: 'zhtw'`），讓 Wowhead `power.js`
   widget 產出繁中 tooltip。
   **只在建立實例時觸發**（constructor 的 `autoInit`，預設 true），刻意不在函式庫載入時
   自動執行 —— 否則使用者關掉翻譯仍會被強制切成 zh-TW。呼叫端若讀完偏好設定決定不翻譯，
   就不要建立實例。
2. **連結正規化** — `toTwWowheadUrl()` 轉成 `tw.wowhead.com`（保留 `classic`/`ptr`/`beta`
   subdomain），並清掉路徑殘留的語系前綴。`data-wh-rename-link="true"` 讓 Wowhead widget
   自動把連結文字改寫成繁中物品名。
3. **SPA 監聽** — `start()` 掛 `MutationObserver` + 攔截 `history.pushState`/`replaceState`，
   節點進 `pendingRoots`，160ms debounce 後批次 flush，flush 時呼叫 `options.onScan(root)`。
4. **遊戲名稱查表** — `registerGameNameLookup(fn)` 接一個 `(englishName) => string|null`，
   由 `libs/game-names-tw.js` 提供。同時用於 linkify 守門（副本／首領名不可被當成裝備名）。

5. **探針式改名**（`enableIconLinkRename`，預設關閉） — 見下。

各站腳本的翻譯邏輯一律掛在 `onScan` / `onUrlChange` callback 上，**不要**自己再開 observer。

#### 站方重繪會把譯文換回去，而 debounce 的長度就是閃爍的長度

`queueRoot()` 有 160ms 的 debounce，用來把 SPA 換頁那種一次幾百筆的變動批次化。
但站方的小重繪（archon 在 toolbar hover 時會把整條麵包屑換回英文）也會吃到這
160ms —— 使用者看到的就是一次明顯的英文閃爍，而且滑一次閃一次。

`syncSmallMutations`（預設關閉）讓小批變動同步處理。MutationObserver 的 callback
在瀏覽器繪製前就跑完，所以英文那一幀根本不會被畫出來。

**門檻看的是「這批帶進來多少 DOM」，不是變動的型別。** 實測 archon：

| 情境 | addedWeight |
|---|---|
| toolbar hover 重繪 | ~10 |
| 路由切換主批次 | 961（807 筆記錄） |
| 路由切換後續小批 | 1 |

50 這個門檻把兩者分得很開。用型別分辨會完全失效 —— 見下。

#### 量測陷阱：只收一種 mutation type，會得出相反的結論

第一次查這個閃爍時，記錄器裡寫了 `if (m.type === 'characterData')`，childList 被
自己過濾掉。結果看到的全是「英文 → 中文」（我們自己的寫入），於是結論成「站方是
就地改文字」，照這個結論寫出來的快車道條件是「沒有結構變動才同步」——**正好把唯一
需要它的情況排除掉，一次都沒觸發**。

archon 是**換掉節點**，不是改文字。查這類問題時 `childList`、`characterData`、
`attributes` 三種要一起收，而且要記 `characterDataOldValue`，否則分不出哪一筆是
站方寫的、哪一筆是自己寫的。

#### 跳過規則要查到 root 的祖先, 不是只查到 root

`walkTextNodes` 的 `acceptNode` 從文字節點往上檢查 `shouldSkipElement`, 到批次的
root 就停。編輯器自己重繪時, 那一批的 root 是編輯器**裡面**的一行, 外層的
`.cm-editor` 在 root 之上 —— 跳過規則永遠看不到它。raidbots 報告頁展開「原始插件
輸入」後, 我們把 `hunter` 翻成獵人、CodeMirror 6 立刻寫回 `hunter`、observer 再翻,
每秒 75 次 (2026-10-18)。另外 CM6 的 class 是 `cm-*`, 不是 CM5 的 `CodeMirror`, 而
唯讀模式的 `isContentEditable` 是 false, 原本兩道防線都沒擋到。

#### `refreshLinks(true)` 不是免費的：只在動到連結時才叫

widget 的強制重掃會把頁面上**每一條**連結重新改名、重新掛圖示，每條各產生一次
childList + attributes 變動。如果 `queueWowheadRefresh()` 掛在「每次 DOM 變動」的
路徑上（onScan、自己開的 MutationObserver），就是一個自我維持的迴圈：重掃 → 65 條
連結變動 → observer → 再重掃。bloodmallet 實測每秒 8～27 輪，滑鼠下的連結不斷被
換掉，Wowhead tooltip 跟著閃（使用者回報「tooltip 會閃爍」，2026-09-21）。

規則：呼叫端只在自己**真的改了**連結（href 換成 tw、補上 `data-wowhead` domain、
新掛 `data-wh-rename-link`）時才排程重掃；helper 的 `patchWowheadLinks` 本來就是
這樣做的（`touched` 才 queue）。查這類問題的方法：在 body 上掛一個 MutationObserver
數 4 秒閒置時的變動數，正常應該是 0。

#### 為什麼有些連結不能直接掛 `data-wh-rename-link`

Wowhead widget 改名的方式是**把整個 `innerHTML` 換成 `<span>名稱</span>`**。連結裡如果
還裝著別的東西，會一起消失。archon 的符文列就是這種：

```html
<a href="/spell=1286970">
  <div><img></div>                            圖示
  <div class="percentage_badge">82.9%</div>   使用率
  <span>Rune of Unleashed Fire</span>         名稱
</a>
```

`patchWowheadLinks()` 的 `!hasImage` 條件就是在擋這個，**不是疏漏，不要拿掉**。

`renameIconLinksByProbe()` 的解法是不讓 widget 碰原連結：另外造一個移到畫面外的隱藏
連結（探針）掛上改名標記，widget 改寫探針，讀出譯名後只寫回原連結裡放名稱的那個文字
節點，最後移除探針。原連結全程不掛 `data-wh-rename-link`。

三個實作細節：

- 探針**不能用 `display:none`**，widget 會略過不算數的節點；要用 `position:absolute`
  移到畫面外。
- 逾時的探針一定要移除並清掉 `data-tw-icon-renamed`，否則探針會在 DOM 裡累積，而那些
  連結會被永久標記成已處理。
- **widget 會先把連結文字改寫成字串 `undefined`**，tooltip 資料回來之後才換成真正的
  名稱。探針只看「文字變了沒」的話，第一輪就會收下 `undefined` 並寫進畫面 ——
  2026-10-17 在同一份 Droptimizer 報告上 11 筆品名有 6 筆變成 `undefined`，重新整理
  又正常，所以這是競態不是資料缺漏（那幾件的 zhTW 名稱 Wowhead 都有）。
  `INVALID_PROBE_TEXTS` 把 `undefined` / `null` 當成「還沒好」繼續重試。

#### 連結裡「看不見的文字」也會被改名 —— 然後就變得看得見

`patchWowheadLinks` 原本只問「這個連結有沒有文字」。raidbots 圖表上的圓點是這樣的:

```html
<a href="/item=271495" style="position:absolute; width:8px; height:8px; border-radius:50%">
  <span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">
    Skulking Viper's Scuteplate            給螢幕閱讀器的品名，畫面上看不到
  </span>
</a>
```

有文字、沒有圖示 -> 掛上改名標記 -> widget 把整個 `innerHTML` 換掉 -> **連隱藏用的
那層樣式一起沒了**，譯名就直接長在 8px 的圓點裡，一個字一行往下排，整張圖被中文蓋住
(使用者回報「看起來還是怪怪的」, 2026-10-18)。

所以判斷條件是 `hasVisibleLinkText()`，不是 `textContent`: 直接掛在連結底下的文字節點
算數，包在元素裡的要先問 `isVisuallyHiddenElement()`(`display:none`、`visibility:hidden`、
`clip: rect(0,0,0,0)`、`clip-path: inset(50%)`、絕對定位的 1px 方塊)。
**看到 `aria-label` 和內文重複的連結就要警覺** —— 那通常代表內文是 sr-only 的。

`whTooltips.renameLinks` 是**全域**旗標，設成 true 會讓 widget 改寫頁面上每一個連結 ——
包含上面那種，圖示和數據一起沒。`setupGlobalLocale()` 刻意不設它，raidbots 還明確設成
`false`。目前只有 bloodmallet 設 true，因為那邊的連結裡只有文字。**測試時不要順手加上
它**，會得出「探針破壞了圖示」的錯誤結論（實際上是這個旗標幹的）。

#### 附魔的圖示是附魔卷軸, 譯名會多帶一段前綴

raidbots 最佳配裝清單的附魔標籤只印附魔名 (`Empowered Rune of Avoidance`), 旁邊的
圖示卻是附魔卷軸 (`item=244007`, Wowhead 名稱 `Enchant Helm - Empowered Rune of
Avoidance`)。探針拿卷軸的 zhTW 名回寫, 畫面就變成「附魔頭盔 - 強化迴避符文」。
`collectRenameProbes` 在原文沒有 ` - ` 時把 `附魔… - ` 前綴拿掉 (helper v1.10.3)。
購物清單本來就印全名, 原文帶 ` - `, 不受影響。

#### 一段文字要配哪一個圖示 -- 配錯比沒翻更糟

`findNearestWowheadIconLink()` 幫沒有連結的純文字找「它自己的」圖示, 探針再用那個
圖示的 href 去 Wowhead 拿繁中名回寫。配錯的代價不是漏翻, 是**整欄換成別件裝備的
名字, 而且看起來完全合理** -- 2026-10-17 的 Top Gear 報告頁就是這樣: 每件裝備的
品名都被改成它自己那條附魔的名字, 項鍊變成鑲在上面的寶石名。使用者沒有任何線索
知道那是錯的。

所以這個函式的每一條規則都是「寧可不配對」, 不是「盡量配到」:

| 規則 | 為什麼 |
|---|---|
| 圖示被別的名稱認領過就不算 (`isIconLinkClaimedByOtherName`) | 附魔／寶石是自成一組的小單元 (圖示 + 自己的名稱)。外層的品名撿走裡面的圖示就會變成附魔名 |
| 名稱自己那一塊裡的圖示只有第 1 步能用 (`excludeWithin`) | 品名底下那一行掛的是這件裝備的寶石與附魔, 比裝備本體的圖示更近 |
| 第 1 步要求圖示排在名稱前面 (`requirePrecedes`) | 小單元一律圖示在左。**只在這一層成立** -- 裝備清單右欄是鏡像排版, 圖示在文字後面 |
| 容器裡排第二的名稱一律不配 (`isFirstNameTextIn`) | 一個圖示只配一段名稱。品名後面還會掛沒有自己圖示的附加文字 (鑲飾效果 Venomcursed Mastery), 那段抓到的會是同一個圖示 |
| 物品卡片內超過兩件不同物品就不配 | 一件裝備最多兩個連結 (主物品 + 催化前的原始掉落物)。Top Gear 的比較列每列是 13 件裝備, 卻和 Droptimizer 的單件列共用 `data-test="actor-compare-row"` |

`isNameTextLeaf()` 會把**已經翻好的**名稱也算成名稱 (看自己蓋的 `data-tw-*` 記號)。
少了這一條就會有順序相依的 bug: 附魔翻成中文之後, `isLikelyItemOrEnchantName` 說它
不是名稱, 它的圖示變成「沒有主人」, 同一塊裡排在後面的附加文字就接手把自己改成
附魔名 -- 重整一次好一次壞。

#### Summary 面板: 不是整塊跳過, 而是只放行「一列一件裝備」的列

`excludedPanelKeywords` (summary / 總覽 / bonus roll / 好運符…) 原本讓探針整塊跳過
標題含這些字的面板。擋掉的東西是對的 -- 好運符列與 Droptimizer 的首領總覽列, 文字
是首領或地城名, 右邊掛著那一場的一整排掉落物圖示, 配起來就是「看起來完全合理的
錯誤資訊」。但同一條排除也擋掉了 Top Gear 的「寶庫 總覽」, 那裡每一列是真的
一件裝備, 於是整個頁面只有這一塊停在英文。

`isSingleItemRow()` 把排除從「看面板標題」改成「看列的形狀」, 三條都成立才放行:

| 條件 | 擋掉什麼 |
|---|---|
| 圖示必須是 `item=` 連結, 且真的在 DOM 裡 (不是從 `img.src` 猜出來的合成連結) | 從圖示網址猜來源時無法驗證列形狀 |
| 圖示排在名稱**前面** | summary 列的掉落物圖示帶掛在名稱後面 |
| 名稱往上**兩層內**第一個裝著圖示的祖先裡只有一件物品, 且這段是裡面第一個名稱 | 好運符列的圖示另外掛一個通貨徽章 (兩個目標); 總覽列一列好幾件 |

兩層這個上限不是隨手寫的。裝備列是「圖示盒 + 名稱盒」並排, 圖示就在第 2 層;
再往上就會抓到整列, 而 Droptimizer 總覽列的右邊還掛著欄位標籤。`Best` / `Priority`
/ `Sort` 有在字典裡 (所以「字典翻得動就不是裝備名」保得住), 但賭博類來源的
`Gamble` / `Buy` 沒有 -- 那一列如果剛好只掉一件裝備, 這些標籤就會被改成那件裝備
的名字。

列不符合就維持站方原文: 改版長出新形狀時, 最壞的結果是「沒翻」而不是「翻錯」。

2026-10-17 在一份 Bonus Roll Droptimizer 報告 (`好運符 總覽` 面板) 上實測, 整個
面板 0 筆改名。值得記下的是那一頁有兩段**英文**名稱 `Kith'ix` 與
`The Unbinding of Kith'ix` -- `game-names-tw.js` 裡查不到這兩筆 (產生器還沒跟上
新團本), 所以「副本／首領名不是裝備名」那道守門**對它們沒有生效**; 真正擋下它們
的是這裡的形狀規則 (圖示排在名稱後面、同一層 4 件不同物品)。只靠譯名表會漏, 就是
這個樣子。

#### 字典翻得動的字串, 一律不是裝備名

`registerNonItemNameCheck(fn)` 讓站台腳本把自己的 `translateText` 傳進來。原本只有
`registerNonItemNames(Object.keys(EXACT_TW))`, 逐字列舉, 帶數字的樣板一定漏 --
「3 variations hidden」就漏了 (字典只列了 `1 variation hidden`), 於是整欄被改成
裝備名。探針跑在翻譯**之前** (`flushPendingRoots` 的順序), 漏一個就等於譯文永遠
沒機會上。

### 各站腳本的共同形狀

```
Object.freeze({ ... })  站台 UI 字串字典（不含遊戲資料）
translateText(raw)      字串 → 譯文 or null
walkTextNodes(root)     TreeWalker 掃文字節點，用 WeakMap 去重避免重複翻譯
new WowheadTwHelper({ onScan, onUrlChange })
```

`translatedNodeText` 是 `WeakMap<TextNode, string>` 快取；URL 變更時**必須**重建
（`translatedNodeText = new WeakMap()`），否則 SPA 換頁後舊節點被誤判為已翻譯。

#### 站方把一句話拆成好幾個文字節點時

React 的 `{n} variation{s} hidden` 在 DOM 裡是四個文字節點: `"3"` / `" variation"` /
`"s"` / `" hidden"`。逐節點比字典永遠比不到, 使用者看到的就是中英夾雜。raidbots 的
`translateSplitTextElements()` 把**相鄰的**文字節點 2~4 個一組合起來再查一次字典,
譯文寫回該組第一個節點, 其餘清空。

**不要刪節點** -- 節點數量要保持原樣, 否則 React 之後要更新時找不到自己的節點會炸。
這也讓整件事是冪等的: 合起來已經是中文, `translateText` 回 null, 不會再動。

有了這個機制, 像 `'« Back to'`、`'boss target'` 那種為了對付拆節點而硬塞的碎片字典
條目就是最後手段, 不是第一選擇。

### 能從網址算出來的東西，不要等 DOM

預設的做法是被動的：等站方把英文寫進 DOM，我們掃到再翻。這在站方每次都會更新
DOM 時沒問題，但站方一旦沒更新，被動模式會產生**比原生更糟的結果**。

實際事故：archon 用篩選列的下拉選單切換職業，網址已經是
`/wow/builds/preservation/evoker/`，畫面上的職業、專精、標題卻全都停在
「秘法 法師」。原生站不會這樣，停用腳本就正常，但查不出 React 為什麼不重寫那些
節點 —— 沒有拋任何例外（console 乾淨）、`translatedNodeText` 每次 URL 變更都重建、
改用麵包屑連結導航連續三次都正確。react-select 的選單只吃可信事件，自動化打不開，
所以那個手勢重現不了。

重點不在那個 bug 本身，而在它的形狀：

> 原生使用者看到的是**過期的英文**，一眼就知道不對。
> 我們的使用者看到的是**過期但完全合理的中文** ——
> 「武器 戰士」底下配著治療者的 HPS 數據，沒有任何線索顯示這是錯的。

被動翻譯把「站方更新失敗」轉成了「看起來正確的錯誤資訊」。這比漏翻嚴重得多。

所以：**只要網址裡已經有的資訊，就從網址算，不要等 DOM。**

```
/wow/builds/<專精>/<職業>/<內容>/...        archon
/chart/<職業>/<專精>/<類型>/<戰鬥風格>       bloodmallet
```

兩支腳本現在都這樣做（archon 的 `getUrlSpecAndClass()`、bloodmallet 的
`getChartPathParts()`）。這類同步要排在翻譯**之後**，網址算出來的值優先。

一個必須注意的邊界：選單裡列的是**所有**選項，不是目前這個。archon 的麵包屑專精
選單和標題用同一個 `span.do-not-change-color-on-hover`，無差別覆寫會把 13 個專精
全部變成同一個。用 `closest()` 排除選單容器，並要求文字是「專精 職業」的組合
（選單項目是單字，沒有空格）。

### 生成檔的介面

`libs/game-names-tw.js` 掛在 `window.WowGameNamesTw`：

| 成員 | 用途 |
|---|---|
| `lookup(en)` | 副本／團本／首領 → 官方繁中，查不到回 `null` |
| `lookupUnit(en)` | 種族／職業／專精／英雄天賦 → 官方繁中 |
| `lookupLabel(en)` | 逐列登記的字串（鑲飾效果／系統名／屬性名）→ 官方繁中。**完全比對**，不推導別名 |
| `UNIT_LISTS` | 各分類的官方**英文**名清單，供前綴比對／CSS class 偵測 |

`UNIT_LISTS` 的用途：archon 要把「Frost Mage」拆成專精 + 職業，
bloodmallet 要從 `translate_death_knight` 這種 CSS class 認出職業 —— 兩者都需要
英文名清單，那是英文資料不是翻譯。

查詢會正規化（轉小寫、去掉非英數），所以 `death_knight`、`Death Knight`、
`DEATH-KNIGHT` 都命中同一筆。另外會自動推導 `The X` ↔ `X`、以及逗號前的短寫法
（`Ara-Kara, City of Echoes` → 也接受 `Ara-Kara`），不需要為短名另開字典。

三支腳本都對生成檔缺席做了安全降級（查不到就當作沒有譯名），不會整支壞掉。

## 發版流程（重要，容易漏）

改 `libs/wowhead-tw-helper.js` 時，**三處要同步更新**：

1. `libs/wowhead-tw-helper.js` 的 JSDoc `@version`
2. 每一支 `.user.js` 的 `@require ...wowhead-tw-helper.js?v=X.Y.Z`
3. **那幾支 `.user.js` 自己的 `@version`**

`?v=` 是 cache buster — 使用者的 userscript manager 以完整 URL 當 `@require` 的快取 key，
不改 query string 就永遠拿到舊版函式庫。重跑產生器後也要 bump
`game-names-tw.js?v=`。目前無自動檢查，改完自己 grep 比對：

```sh
grep -n '@version\|?v=' libs/wowhead-tw-helper.js *.user.js
```

### 第 3 步漏掉會讓前兩步完全無效

manager 是**比對 `@version`** 決定要不要重新下載腳本的。只改 `@require` 的 `?v=` 而不動
腳本自己的 `@version`，manager 看到版本一樣就什麼都不做 —— 新的 `?v=` 那行永遠不會
下載到使用者端，函式庫當然也就停在舊版。

實際事故（2026-10-18）：raidbots v1.9.2 發出去時 `@require` 還指著 helper `?v=1.10.1`；
十分鐘後 helper 修好發 `?v=1.10.2`，只改了 `@require` 那行沒有 bump 腳本版本。使用者
在這中間更新到 1.9.2，於是**永久卡在舊 helper**：管理面板顯示 1.9.2（最新版沒錯），
畫面卻還是壞的，查到最後才發現腳本根本沒再下載過。修法是把四支的 `@version` 都 bump
一次（v1.9.3 等），使用者再更新一次就會吃到。

> 一句話：**動到 `@require` 那一行，就一定要 bump 該檔的 `@version`。**
> 要確認使用者端到底在跑哪一版，不要只看管理面板的版本號，請他在頁面 console 驗行為。

### push 完的 5 分鐘：叫使用者按更新之前先說這件事

`raw.githubusercontent.com` 回 `Cache-Control: max-age=300`。使用者如果在 push **之前**
查過一次更新，那個「沒有新版」的回應就躺在他瀏覽器的 HTTP 快取裡五分鐘 —— 接下來怎麼
按都一樣，請求根本沒出門。(2026-10-18 就是這樣卡住的，而前幾次之所以「按了馬上有」，
是因為我 push 完立刻 curl 驗證，順手把 CDN 節點的快取換成了新檔案。)

所以 push 完要嘛請他等五分鐘，要嘛直接給一條繞開快取的安裝連結 —— 裝完之後的更新仍走
檔案裡宣告的乾淨 `@updateURL`：

```
https://raw.githubusercontent.com/mcc1/WowUserScript/master/<script>.user.js?nocache=1
```

改單一站台腳本時只 bump 該檔的 `@version`（版本已刻意 decouple，見 commit `2b76205`）。

`@require` / `@updateURL` / `@downloadURL` 全部指向
`raw.githubusercontent.com/mcc1/WowUserScript/master/...` —
**push 到 master 等於對所有使用者發版**，沒有 staging。改動要當成 production release 看待。

## 用語規則（非遊戲資料的部分）

- 一律使用**暴雪官方 zh-TW 譯名**，不用對岸（zh-CN）用語，也不自創。
- 已確認的易錯點：
  - Mythic 難度 = **傳奇**（不是「神話」，也不是 zh-CN 的「史詩」）。
    以 Wowhead 物品 tooltip 對照 `locale=0` / `locale=10` 驗證過。
  - Myth **裝備軌道** = 神話（與難度不同，勿一起改）。
  - Epic **品質** = 史詩。
  - Mythic+ = 傳奇鑰石；Raid Finder = 團隊搜尋器。
  - Power Infusion = **注入能量**（`spell=10060`）。不是「能量灌注」—— 官方是
    動詞在前，兩個字順序相反，憑印象填一定錯。
  - Great Vault = **寶庫**（`DELVES_GREAT_VAULT_LABEL`、`GREAT_VAULT_REWARDS`「寶庫獎勵」）。
    不是「大秘寶庫」—— 那是社群叫法，client 裡一次都沒出現過。
  - 升級軌道 Veteran = **精兵**（ItemNameDescription 13284「精兵」，不是「老兵」）；
    Adventurer = 冒險者、Champion = 勇士、Hero = 英雄、Myth = 神話。
  - Delves = **探究**（`DELVES_LABEL`）；Prey = **狩獵**（寶庫獎勵說明
    `GREAT_VAULT_REWARDS_WORLD_*`）；Prismatic socket = **多色插槽**（`EMPTY_SOCKET_PRISMATIC`）。
  - Phial = **藥瓶**（`item=191359` tooltip）；Potion = **藥水**（`item=191387`
    分類）；Enchanting = **附魔**（`spell=7411`）；專業分類作「專業法術」。
- 暴雪沒有對應字串的少數情況（bloodmallet 的圖表類型就有兩個）：
  - Secondary stats 沒有官方統稱，用台服社群通行的**副屬性**。
  - Talent Target Scaling 是站台自創術語，照語意譯。
  - On Use / Passive 官方 tooltip 只寫「使用：」「裝備：」，沒有名詞化分類詞，
    自行定為**使用類** / **被動類**。
  這類要在字典旁邊註明「非官方」，免得後人以為查得到出處。
- 不確定就用 ID 去查，不要憑印象填。
- **資料片／產品名是手寫的，而且每支腳本各寫一份 —— 會漂移。** 遊戲實體有
  產生器把關，資料片名沒有：archon 一度把 Midnight 寫成「午夜」，而 raidbots
  早就用對了「至暗之夜」（暴雪 zh-TW 商店頁的正式書名）。新增或修改這類名稱時
  先跨檔案 grep 一次：

  ```sh
  grep -rn '<英文名>\|<中文名>' --include='*.user.js' .
  ```

  注意別誤傷同名的遊戲實體 —— `game-names-tw.js` 裡的「午夜之落」是地城
  The Midnight Falls 的官方譯名，與資料片無關，不該一起改。

## 手動驗證（沒有自動測試框架）

```sh
node --check <file>                          # 語法檢查
node tools/generate-game-names.mjs --self-test   # 產生器模板
```

然後在瀏覽器實測（Tampermonkey 指向本機檔案或暫時貼上）：

- **raidbots**: Droptimizer 輸入頁 / 結果圖表 / Top Gear 卡片 / Vault 區塊 / 語言選單切換 /
  **Top Gear 報告頁**（`/simbot/report/<id>`：最佳配裝清單的品名與附魔、比較列的
  圖示下標、變體隱藏提示、「寶庫 總覽」每一列的品名）
- **archon**: build 頁的麵包屑、頁籤、天賦 tooltip
- **bloodmallet**: `/`（spec table）、`/chart/...`（圖表 + Character profile）、`/settings/general`
- **KeystoneLoot**: `/en/classes`、`/en/classes/warrior/arms`（職業／專精、站方 UI、裝備連結與 SPA 導航）
- **wowhead**: 物品頁雙語標題、搜尋框輸入中文與英文

重點確認：**沒有無限迴圈**（observer 改 DOM → 觸發自己）與**沒有把使用者輸入框內容翻掉**。

## Linkify 的陷阱（踩過一次，別再踩）

`enableSafeLinkify` 會把「看起來像裝備名的純文字」轉成 Wowhead 連結並標上
`data-wh-rename-link`，接著 Wowhead widget 會**把那段文字改寫成該物品的資料庫名稱**。
這代表任何被誤判的文字都會被整段換掉，而不只是被加上連結。

實際事故：raidbots 疊在裝備圖示左上角的徽章 `CAT` 被判定為裝備名，
`findNearestWowheadIconLink` 又從圖示的 `img[src*="/id/item/"]` 解出了物品，
於是徽章被改寫成套裝裝備的名稱。`UPG` 沒出事純屬巧合 —— 它早就在 `EXACT_TW` 裡，
而 `registerNonItemNames(Object.keys(EXACT_TW))` 剛好保護到它。

兩個必須記住的點：

1. **`flushPendingRoots` 裡 linkify 先跑、`onScan`（翻譯）後跑。**
   被 linkify 換掉的文字，翻譯階段永遠看不到。改字典救不了這種問題。
2. 新增任何疊在圖示上的短標籤時，要一併加進 `registerNonItemNames`。
   函式庫本身已擋掉「5 字元以內的全大寫字串」（真正的裝備名一定含小寫字母）。

## SPA 站的 `@match` 要涵蓋使用者「落地」的那一頁

userscript manager 只在**整頁載入**時比對 `@match`；之後站內 SPA 換頁不會再注入。
KeystoneLoot 原本只寫 `https://keystoneloot.io/en/*`，但打 `keystoneloot.io` 會被 307
導到 `/en`（沒有尾斜線），不符合 `/en/*` —— 腳本根本沒注入，點進職業頁一路都是英文，
直到使用者在 `/en/classes/...` 按重新整理才第一次注入（使用者回報「第一次打開都是英文
需要刷新一次」，2026-10-18，v0.6.2 修正）。archon 同時列 `/wow` 與 `/wow/*` 就是同一個
道理。新增站台時先 `curl -sS -o /dev/null -w '%{redirect_url}' <首頁>` 看落地網址。

## raidbots Top Gear 比較列的 `Avoid2`：不是裝備名，而且只有兩個字的額度

比較列每個圖示下面那行小字 (`Avoid2`、`CritPct2`、`Pri2`) 是**附魔／寶石簡碼**:
站方 JS 裡每條附魔與寶石都有 `shortName` (那條附魔加的屬性), 後面接同部位的第幾個
選項。`CritPct` 對應的是 Eyes of the Eagle、`Avoid` 是 Rune of Avoidance 那一族。

兩件事:

1. **它不是裝備名。** 這些簡碼原本會被純文字改名探針整欄改成那一列主裝備的名字,
   蓋在圖示上 (使用者回報「報告頁面怪怪的」, 2026-10-17)。簡碼是列不完的 (改版會長
   出新的, 尾數也會變), 所以函式庫擋的是**形狀**: 單一個詞尾端接數字
   (`/^[A-Za-z]+\d+$/`) 不會是裝備名。沒有尾數的 `Pri`、`Avoid` 則靠腳本把
   `ENCHANT_SHORT_TW` 的 key 登記進 `registerNonItemNames`。

2. **譯文最多兩個字。** 那個格子寬 28px、字級 10px、`white-space: normal`, 標籤又是
   絕對定位的 —— 中文第三個字就換行, 直接壓到下一列。實測: `Pri2` 高 10px、
   `主屬2` 高 10px、`主屬性2` 高 20px。所以 `ENCHANT_SHORT_TW` 一律用兩個字
   (`主屬`、`致命`、`臨機`), 複合簡碼 (`Pri/Armor`、`C/H` 這種雙屬性寶石) **不翻**,
   英文斜線寫法塞得進去, 中文塞不進去。

   `CritPct` 與 `Crit` 併成同一個「致命」: 兩個字標不下這個分別, 而尾數本來就是同一
   族的第幾個選項, 同一個部位不會重複。

   查不到的簡碼 (`Hashey`、`Apoc` 這種拿附魔名縮寫的) 整串保留英文。自己編一套中文
   縮寫就是另一本會漂移的手寫字典, 寧可不翻。

屬性短名 (致命／加速／精通／臨機) 是官方「致命一擊／加速／精通／臨機應變」的縮寫,
全名在 `game-names-tw.js` 的 `LABELS` 裡 (GlobalStrings 的 `ITEM_MOD_*` 標籤), 要查
出處看那裡, 不要憑印象改。

## bloodmallet 的陷阱（踩過一次，別再踩）

站方在 2026-08 前後換掉了前端：`window.BmChartData` 不再存在，改成
`window.bmUtils`（`bm-utils.js`）加上 `bm-charts.js`，圖表是 `.bm-bar-chart` 底下
一堆 `.bm-row` 的 div，不是 SVG。舊腳本裡那段等 `BmChartData` 出現的 prototype
patch 因此空轉 12 秒後放棄，整段是死碼（v0.8.0 已移除）。

### 1. 站方語言表對未登記的值是「原樣穿透」，不是 fallback

`bmUtils.languageMap` 只有 `zh-hans → cn_CN`，沒有 `zh-hant`；
`bmUtils.wowheadSubdomains` 也沒有 `zh_TW`。而 `detectUserLanguage()` 查不到時
**不會**退回 `en_US`，是把原值直接往下傳：

```
'zh-hant' → 'zh-hant' → wowheadSubdomains['zh-hant'] === undefined → 整站英文
```

所以語言選單注入的 `zh-hant` 一旦真的送到伺服器，之後每次載入都是英文 ——
這不是我們的覆蓋層失效，是站方查表失敗。修法是把 zh-hant 登記進那兩張表
（`registerZhHantLanguageWhenReady()`）。

**必須在 IIFE 頂層呼叫，不能放進 `start()`。** setter 攔截要趕在 `bm-utils.js`
賦值之前；等到 DOMContentLoaded，`bmUtils` 早就掛好了，攔截點已經過去。

登記成 `cn_CN` 而不是 `zh_TW` 是刻意的：資料與品名仍走站方既有的 cn 管線，我們
在其上用 Wowhead zhTW 重寫，維持原本就會動的行為，只是讓 zh-hant 漏出去時不再
炸成英文。若日後確認站方資料支援 zh_TW，改 `BM_LANGUAGE_FALLBACK` 一個常數即可。

### 2. `data-bm-tooltip-text` 是屬性裡的 HTML 快照，widget 改不到

長條圖每一列的品名有兩份：

| 位置 | 形式 | Wowhead widget |
|---|---|---|
| `.bm-key` | `<a data-wh-rename-link>` 的文字節點 | 會改寫成 zhTW ✅ |
| `.bm-bar` | `data-bm-tooltip-text` 屬性裡的一段 HTML 字串 | 改不到 ❌ |

於是左邊品名是繁中、bar 的 tooltip 標題卻永遠停在站台語言（cn_CN → 简中）。
**這不是漏翻字典**，是屬性裡的快照沒人更新 —— 同一列正確的品名就在旁邊，回填即可，
不需要查表也不需要再打一次 Wowhead。

站方 `bm-tooltips.js` 的 `create_tooltip()` 是在 mouseover 當下才
`element.getAttribute(BmTooltipAttribute.TEXT)`、mouseleave 就把節點丟掉，
registration 階段只指派 id、不快取 HTML —— 所以改屬性下次 hover 就生效，
這是正確的介入點。

凡是站方把譯名序列化進屬性的地方都有同樣問題。看到 `data-*` 裡塞 HTML 就要警覺：
Wowhead widget 只碰文字節點。

## 已定案的行為，不要「修正」回去

- **catalyst（CAT）那一列顯示的是原始掉落裝備名，不是轉化後的套裝件名。**
  raidbots 原生顯示套裝件名，是我們的 Wowhead 改名蓋掉了它。
  使用者看過兩種版本後明確選擇保留現在這樣（2026-08-29）。這是刻意的，不是 bug。

## 尚未處理

- raidbots 的 `DUNGEON_TW_MAP` 還留 14 筆暴雪 Journal 沒有對應條目的
  raidbots 自訂標籤（把 Mechagon 拆成工坊／廢料場、DOTI 與 Tazavesh 的分段等）。
- `wowhead-dual-language-title.user.js` 仍完全獨立，沒有共用 helper。
- archon 迴圈頁 (選了戰鬥之後的起手/冷卻/傷害與治療細目/排名樣本) 已於 2026-10-18
  (v0.13.0) 在 DPS/坦克/治療三種專精與團本首領頁實地驗過。刻意沒翻的是站方逐場手寫的
  首領階段說明 (`Rav'i feeds at a bone pile …`) 與小怪名 —— 那是每個首領各一段的
  文案, 不是 UI 字串, 也沒有 ID 可查。
- archon 的副本／首領標籤是站方自己縮短的 (`Sentinels`、`Nymrissa`、`Sethraliss`),
  網址 slug 也是同一個短名, 所以 `game-names-tw.js` 查不到。`SHORT_GAME_NAMES` 是
  「短名 → Journal 英文全名」的英文對英文表, 中文仍由生成檔提供; 新增前先到 wago.tools
  的 JournalEncounter 確認全名只對應一筆 (`Sethraliss` 同時是副本與首領 Avatar of
  Sethraliss 的一部分, 模糊比對會配錯)。
- 站名 Archon 與牧師英雄天賦 Archon (御靈者) 同名。頁首 logo 與擋廣告提示是靠
  `SKIP_CLASS_KEYWORDS` 的 `rootBreadcrumb` / `fallback__content` 擋下來的, 天賦頁的
  英雄天賦照常翻。
- 「寶庫 總覽」已於 2026-10-17 (helper v1.10.0) 放行, 走 `isSingleItemRow()`
  的形狀守則。兩邊都實地驗過: Top Gear 報告 7 列品名全部正確 (以同一列長條圖連結
  的繁中名當對照), Bonus Roll Droptimizer 報告的 `好運符 總覽` 面板 0 筆改名。
  **還沒驗到的只剩一種列**: 帶好運符伴隨模擬時長在寶庫面板裡的好運符列 (名稱是
  首領名, 圖示另掛通貨徽章 -> 同一層兩個目標)。要驗它需要一份有 bonus roll
  companion 的 Top Gear 寶庫報告。
- raidbots 字典缺賭博類來源的 `Gamble` / `Buy` / `Gamble/Buy`, 以及好運符列的
  `Bonus Roll · N in pool`。補之前要先在有這些欄位的報告上看過上下文。
- `game-names-tw.js` 已於 2026-10-17 重跑 (`?v=3`), 補上 `Kith'ix` -> 克希斯 與
  `The Unbinding of Kith'ix` -> 克希斯的解放 (以及新專精 Traveler)。先前那兩筆查不到
  不是正規化的問題, 就是生成檔還沒跟上新團本 -- 看到英文的副本/首領名, 第一步永遠是
  重跑產生器, 不是加字典。
- bloodmallet 已於瀏覽器實地驗證（2026-08-29，v0.8.0）：語言表註冊、bar tooltip
  回填、`/index.html` 首頁翻譯三項都確認生效。
- 鑲飾效果只登記了 Midnight 的 Venomcursed 四條 (`LABEL_TABLES`)。使用者裝到別的
  鑲飾就會看到英文 —— 那時補登記 SpellName ID 即可。真正一勞永逸的做法是比對
  Wowhead 同一件物品的 enUS / zhTW tooltip (`nether.wowhead.com/tooltip/item/<id>`
  兩個 locale 逐行對位), 整類鑲飾都不用登記, 但那是另一套機制。
- 警告句裡的消耗品名 (`Potion of Recklessness`) 還是英文: 那句話是純文字, 沒有連結
  也沒有 ID。同上, 要嘛登記 ItemSparse ID, 要嘛等 tooltip 對位機制。
- `SimC 通知` 面板是模擬引擎輸出 (procs 假設之類), 不是站台 UI, 沒有翻。
- 升級軌道名只有 Adventurer／Veteran／Champion 在 client 資料裡單獨成列
  (ItemNameDescription 14528/13284/14156)。Hero 與 Myth 沒有, KeystoneLoot 字典裡的
  「英雄」「神話」取自同季紋章名 (CurrencyTypes 3440/3441) 去掉「迷霧紋章」。
  注意舊的 ItemNameDescription 14082 把 Myth 寫成「傳奇」, 那是舊季的字串。
- 狩獵 (Prey) 的 Hard／Nightmare 難度名在 client 字串裡找不到。使用者確認遊戲內的
  分級是「普通／困難／夢魘」(2026-10-18), raidbots (v1.9.8) 與 KeystoneLoot (v0.6.1)
  都照這個寫。
- raidbots 來源面板的 `Venomforged` 在 client 只有 `Ascendant Venomforged`
  (ItemNameDescription 14484「卓越劇毒鍛造」), 依使用者決定先寫「劇毒鍛造」。
- Ula'tek 的官方寫法是「烏拉特克」(SpellName 1288103「烏拉特克的佈道」)。
  raidbots 原本寫成「烏拉泰克的詛咒」, 已於 v1.9.6 改正。
- archon 英雄天賦排行的縮寫表 (`SPEC_ABBR`／`CLASS_ABBR`) 是照使用者回報的三列
  推出來的, 沒有在實際頁面上看過完整一欄。footer、廣告區塊、首頁字串也還沒掃 ——
  archon 擋 Cloudflare, 要請使用者在瀏覽器 console 跑掃描。

## 慣例

- 程式碼、識別字、commit message、檔名：**英文**。註解與本檔：**正體中文**。
- Commit 格式：Conventional Commits + scope，標題結尾附版本，例如
  `fix(bloodmallet): ... (v0.6.0)`、`feat(lib): ... (v1.6.0)`。
- 縮排 2 空格，單引號，`'use strict'`，整支包在 IIFE 內。
- 字典一律 `Object.freeze({ ... })`。
- **不要**引入 build tool / bundler / npm 依賴 — 這個專案刻意保持零工具鏈，
  `tools/` 底下只放無依賴的 Node 腳本。
