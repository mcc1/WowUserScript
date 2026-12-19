// ==UserScript==
// @name         Raidbots Traditional Chinese + Wowhead Patch
// @namespace    https://www.raidbots.com/
// @version      1.9.10
// @description  Translate Raidbots UI to Traditional Chinese and patch Wowhead links/tooltips for dynamic SPA pages.
// @author       mcc
// @match        https://www.raidbots.com/*
// @match        https://raidbots.com/*
// @require      https://raw.githubusercontent.com/mcc1/WowUserScript/master/libs/wowhead-tw-helper.js?v=1.10.3
// @require      https://raw.githubusercontent.com/mcc1/WowUserScript/master/libs/game-names-tw.js?v=6
// @updateURL    https://raw.githubusercontent.com/mcc1/WowUserScript/master/raidbots-zh-hant.user.js
// @downloadURL  https://raw.githubusercontent.com/mcc1/WowUserScript/master/raidbots-zh-hant.user.js
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const TW_PREF_KEY = 'tw-translation-enabled';

  function readTranslationPref() {
    try {
      const stored = localStorage.getItem(TW_PREF_KEY);
      return stored === null ? true : stored === 'true';
    } catch (err) {
      return true;
    }
  }

  function persistTranslationPrefAndReload(enabled, defer) {
    try {
      localStorage.setItem(TW_PREF_KEY, enabled ? 'true' : 'false');
    } catch (err) {}
    if (defer) {
      setTimeout(() => location.reload(), 80);
    } else {
      location.reload();
    }
  }

  const translationEnabled = readTranslationPref();

  function findRaidbotsLanguageMenu() {
    const menus = document.querySelectorAll('.Menu');
    for (const menu of menus) {
      const items = menu.querySelectorAll('.NavItem');
      for (const item of items) {
        const text = (item.textContent || '').trim();
        if (text === 'Deutsch' || text === 'Português (Brasil)') {
          return menu;
        }
      }
    }
    return null;
  }

  function bindRaidbotsLanguageItems(menu) {
    const items = menu.querySelectorAll('.NavItem:not([data-tw-lang-option])');
    for (const item of items) {
      if (item.dataset.twDisableListener === 'true') continue;
      item.dataset.twDisableListener = 'true';
      item.addEventListener('click', () => {
        if (!translationEnabled) return;
        persistTranslationPrefAndReload(false, true);
      });
    }
  }

  function setLanguageTriggerLabel(trigger) {
    if (!trigger) return;
    for (const node of trigger.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && (node.textContent || '').trim()) {
        if (node.textContent !== '正體中文') {
          node.textContent = '正體中文';
        }
        return;
      }
    }
    trigger.insertBefore(document.createTextNode('正體中文'), trigger.firstChild);
  }

  function injectTwLanguageOption() {
    const menu = findRaidbotsLanguageMenu();
    if (!menu) return false;
    bindRaidbotsLanguageItems(menu);

    if (translationEnabled) {
      const dropdown = menu.closest('.Dropdown');
      if (dropdown) {
        const trigger = dropdown.querySelector('a.NavItem');
        if (trigger) {
          setLanguageTriggerLabel(trigger);
        }
      }
    }

    if (menu.querySelector('[data-tw-lang-option="zhtw"]')) return true;

    const item = document.createElement('a');
    item.className = 'NavItem';
    item.dataset.twLangOption = 'zhtw';
    item.textContent = translationEnabled ? '✓ 正體中文' : '正體中文';
    item.title = translationEnabled
      ? '已啟用正體中文翻譯（點擊停用）'
      : '啟用正體中文翻譯';
    item.style.cssText = [
      'box-sizing: border-box',
      'font-size: 12px',
      'font-weight: 700',
      'line-height: 1rem',
      'text-decoration: none',
      'display: flex',
      'align-items: center',
      'align-self: stretch',
      'padding: 10px',
      'cursor: pointer',
      'text-transform: uppercase',
      'letter-spacing: 0.2em',
      'color: ' + (translationEnabled ? '#0f8' : '#fb3'),
    ].join('; ');
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      persistTranslationPrefAndReload(!translationEnabled, false);
    });
    menu.insertBefore(item, menu.firstChild);
    return true;
  }

  function startTwLanguageInjector() {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', startTwLanguageInjector, { once: true });
      return;
    }
    injectTwLanguageOption();
    setTimeout(injectTwLanguageOption, 500);
    setTimeout(injectTwLanguageOption, 2000);

    let injectScheduled = false;
    const scheduleInject = () => {
      if (injectScheduled) return;
      injectScheduled = true;
      requestAnimationFrame(() => {
        injectScheduled = false;
        injectTwLanguageOption();
      });
    };
    const observer = new MutationObserver(scheduleInject);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  startTwLanguageInjector();

  if (!translationEnabled) {
    return;
  }

  window.Locale = {
    getId: function () { return 10; },
    getName: function () { return 'zhtw'; },
  };

  if (typeof window.whTooltips === 'undefined') {
    window.whTooltips = {};
  }
  window.whTooltips.colorLinks = true;
  window.whTooltips.iconizeLinks = false;
  window.whTooltips.renameLinks = false;
  window.whTooltips.locale = 'zhtw';
  window.whTooltips.domain = 'tw';

  // 副本／團本／首領的譯名不寫在這裡 —— 由 libs/game-names-tw.js 提供，
  // 該檔由 tools/generate-game-names.mjs 依 wago.tools 的 client DB2（zhTW）產生。
  //
  // 以下只保留 DB2 沒有對應條目的 raidbots 自訂標籤（例如把 Mechagon 拆成
  // 工坊／廢料場、DOTI 與 Tazavesh 的分段）。新增副本請重跑產生器，不要加在這裡。
  const DUNGEON_TW_MAP = Object.freeze({
    // The War Within - Season 2 Dungeons (第 2 季地城)
    the_floodgate: '水閘行動',
    operation_mechagon_workshop: '機械岡行動 - 工坊',
    operation_mechagon_junkyard: '機械岡行動 - 廢料場',
    mechagon_workshop: '機械岡行動 - 工坊',
    mechagon_junkyard: '機械岡行動 - 廢料場',

    // The War Within - Delves (探究)
    mycomancers_cavern: '菌術師洞穴',

    // Classic / Previous Expansions Dungeons & Raids
    dotis_galakronds_fall: '永恆黎明：葛拉克朗殞命之地',
    dotis_murozonds_rise: '永恆黎明：姆多茲諾崛起',
    galakronds_fall: '葛拉克朗殞命之地',
    murozonds_rise: '姆多茲諾崛起',
    tazavesh_streets_of_wonder: '塔札維許：奇蹟街道',
    tazavesh_soleahs_gambit: '塔札維許：索利亞的計謀',
  });

  const EXACT_TW = Object.freeze({
    'Top Gear': '最佳配裝',
    'Quick Sim': '快速模擬',
    Droptimizer: '掉落最佳化',
    Advanced: '進階',
    More: '更多',
    Stats: '屬性',
    Gear: '裝備',
    Enhancements: '強化',
    Consumables: '消耗品',
    Talents: '天賦',
    Input: '輸入',
    Options: '選項',
    'Quick Nav:': '快速導覽：',
    'Load from SimC Addon': '從 SimC 插件載入',
    // 2026-09 站方把角色來源改成分頁：Quick / SimC Addon / Armory / History
    'Quick': '快速',
    'SimC Addon': 'SimC 插件',
    'Armory': '戰網檔案',
    'History': '歷史紀錄',
    'No character loaded': '尚未載入角色',
    // 「Paste input from the <a>SimulationCraft</a> addon.」被連結切成兩段
    'Paste input from the': '貼上來自',
    'addon.': '插件的輸入。',
    'Share Setup': '分享設定',
    'Create an account to save reports': '建立帳號以儲存報告',
    'Load your character from the Armory or SimC addon above': '請先從上方的戰網檔案或 SimC 插件載入角色',
    // 報表頁：站方把數字拆成獨立文字節點，整句字典比不到，只能翻剩下的碎片
    '« Back to': '« 返回',
    'boss target': '個首領目標',
    'boss targets': '個首領目標',
    'DPS compared to your current gear. Highlighted icons indicate': '與目前裝備相比的 DPS。高亮圖示代表',
    '% or better DPS increase.': '% 以上的 DPS 提升。',
    'Equipped gear was upgraded to the same level when possible': '已在可行時將已裝備的裝備升級至相同等級',
    'Show Full Tree': '顯示完整天賦樹',
    'Bonus Rolls': '好運符',
    // 免責聲明被 <a>dive into SimulationCraft</a> 切成三段，逐段翻
    'Results are only as good as the SimulationCraft model for your spec! Check other trusted sources to figure out if your spec is well supported and/or': '結果的準確度取決於 SimulationCraft 對你專精的模型！請參考其他可信來源確認你的專精是否有良好支援，也可以',
    'dive into SimulationCraft': '深入 SimulationCraft',
    'itself and get involved!': '本身並參與貢獻！',
    'Copy/paste the text from the SimulationCraft addon.': '貼上 SimulationCraft 插件輸出文字。',
    'How to install and use the SimC addon': '如何安裝與使用 SimC 插件',
    'Selection deleted': '已刪除選擇',
    'Item Sets': '套裝',
    'Minimum Set Bonus': '最低套裝效果',
    'Item Upgrade Currency': '裝備升級貨幣',
    'Show All': '全部顯示',
    'Max All': '全部最大化',
    'Upgrade Selected to Max Affordable': '將已選裝備升級至可負擔最高等級',
    'Catalyst Charges': '催化次數',
    'How many Catalyst charges do you want to use?': '你想使用幾次催化？',
    'Catalyze Selected Items': '轉化已選物品',
    'Item Search': '物品搜尋',
    Name: '名稱',
    'Item Level': '物品等級',
    'Crafted Item Stats': '製作裝備屬性',
    'Only Seasonal Item Levels': '僅季節物品等級',
    'Only Usable': '僅顯示可用物品',
    'Require Sparks/Crests for Crafted Items': '製作裝備需消耗火花/紋章',
    'Run Sim Again': '再次模擬',
    'Your Top Gear': '你的最佳配裝',
    'Prefer Equipped if Sidegrade': '同等結果時優先已裝備',
    'Changes from your equipped gear are highlighted': '與目前裝備的差異已高亮顯示',
    'Top Gear (DPS)': '最佳配裝 (DPS)',
    'Dungeon Summary': '副本總覽',
    Sort: '排序',
    Priority: '優先順序',
    'Expected Value': '期望值',
    // Top Gear 報表頁（2026-10 實地掃描補上的站台字串）
    // 官方 client 字串一律是「寶庫」（DELVES_GREAT_VAULT_LABEL、GREAT_VAULT_REWARDS「寶庫獎勵」）
    'Great Vault': '寶庫',
    'Vault Item': '寶庫物品',
    'Best Combination': '最佳組合',
    'Best Case': '最佳情況',
    Guaranteed: '保證獲得',
    'Guaranteed DPS': '保證獲得的 DPS',
    'No vault reward': '沒有寶庫獎勵',
    'Equipped Gear - Optimized': '目前裝備（最佳化）',
    'Prefer Fewest Changes if Sidegrade': '同等結果時優先更動最少',
    'Show Gem/Enchant Variations': '顯示寶石／附魔變體',
    'Shopping List': '購物清單',
    // 購物清單浮層（Gems 在下面的通用區已經有了）
    Enchants: '附魔',
    'Paste into Auctionator → Import': '貼到 Auctionator → 匯入',
    'Copy Shopping List': '複製購物清單',
    'Total upgrade cost:': '總升級花費：',
    'More Details': '更多細節',
    // 結果表上方那句被連結切成兩段。sidegrade 是站台自創術語（換了也差不多的
    // 裝備），暴雪沒有對應字串 —— 沿用本檔既有的「同等結果」說法。
    'Highlighted rows are': '標示的列是',
    sidegrades: '同等結果的替換',
    // 圖示按鈕的 title／aria-label（2026-10-18 掃描）
    'Average Item Level': '平均物品等級',
    'More Options': '更多選項',
    'Editor options': '編輯器選項',
    'Run Sim Again options': '重新執行模擬的選項',
    Fullscreen: '全螢幕',
    Close: '關閉',
    'Stat Weights': '屬性權重',
    'Run in Top Gear': '用最佳配裝執行',
    'Run in Droptimizer': '用掉落最佳化執行',
    'Run in Quick Sim': '用快速模擬執行',
    'Run in Stat Weights': '用屬性權重執行',
    'Copy the SimC input for this character': '複製這個角色的 SimC 輸入',
    'Enchants and gems to buy, as an Auctionator shopping list': '需要購買的附魔與寶石（Auctionator 購物清單格式）',
    'More info about Top Gear and sidegrades': '關於最佳配裝與同等結果替換的說明',
    // 副屬性警告句被物品連結切成好幾段，逐段翻
    'You have': '你的',
    'with a large secondary stat proc and': '有大量副屬性觸發效果，而本次模擬中有',
    'in this sim change your highest secondary stat (marked with a warning icon below) - this can cause surprising sim results!':
      '改變了你最高的副屬性（下方以警告圖示標記），這可能導致意外的模擬結果！',
    // 比較列的警告圖示 tooltip，後面接「Mastery → Haste」兩個屬性節點
    'Different highest secondary stat than equipped:': '最高副屬性與目前裝備不同：',
    Best: '最佳',
    'Show All Variations': '顯示所有變體',
    'Go to equipped': '跳到目前裝備',
    'Relative DPS': '相對 DPS',
    'Show Gear Differences From': '顯示裝備差異基準',
    'Current Gear': '目前裝備',
    'Show Smart Sim Stage': '顯示 Smart Sim 階段',
    'Raw Input': '原始輸入',
    'Original Addon Input': '原始插件輸入',
    // 「原始輸入」區的說明被 <a>SimulationCraft program</a> 切成兩段
    'This text is intended to be used with a downloaded version of the': '這段文字供下載版的',
    'SimulationCraft program': 'SimulationCraft 程式使用',
    'Results may differ - Raidbots uses a custom build that may differ from the SimulationCraft nightly build':
      '結果可能不同 - Raidbots 使用自訂建置，可能與 SimulationCraft 的每夜建置版不同',
    'Note! On Raidbots, this input will only work in the Advanced tool!': '注意！在 Raidbots 上，這段輸入只能用於進階模擬！',
    'Unable to fetch input': '無法取得輸入',
    'Original input from SimulationCraft addon': '來自 SimulationCraft 插件的原始輸入',
    'Simulation Details': '模擬細節',

    // libs/game-names-tw.js 的官方表處理 —— 那會譯成首領名而失去原意。
    Patchwerk: '木樁戰',
    Weekly: '每週',
    '5 minutes': '5 分鐘',
    '1 boss target': '1 個首領目標',
    'Sim Run': '模擬執行',
    'Margin of Error': '誤差範圍',
    'Number of simulated fights run': '已模擬戰鬥次數',
    Iterations: '迭代次數',
    Actors: '角色數',
    'Processing Time': '處理時間',
    'SimC Version': 'SimC 版本',
    'SimC Build Date': 'SimC 建置時間',
    'SimC Git Hash': 'SimC Git 雜湊',
    'Raw Files': '原始檔案',
    'Report disabled for large simulation': '大型模擬已停用報告',
    // 報告過期或網址錯誤時的頁面
    'Simulation not found': '找不到這份模擬',
    'Possible reasons for this message:': '可能的原因：',
    'Invalid URL': '網址無效',
    'Old sim has been removed': '舊的模擬已被移除',
    'Share Report URL': '分享報告連結',
    'Support / Help': '支援 / 說明',
    Developers: '開發者',
    'Blog Archive': '部落格存檔',
    Terms: '條款',
    'Terms of Use': '使用條款',
    'Privacy Policy': '隱私權政策',
    Contact: '聯絡我們',
    Etc: '其他',
    Reports: '報告',
    'Made by Seriallos': '由 Seriallos 製作',
    Copy: '複製',
    'Copy to Clipboard': '複製到剪貼簿',
    'Copy and Modify...': '複製並修改...',
    'Convert to Catalyst Item': '轉化為催化物品',
    'Add socket': '新增插槽',
    'Add socket (Great Vault)': '新增插槽（寶庫）',
    'Remove socket': '移除插槽',
    'Remove enchant': '移除附魔',
    '(Cannot afford)': '（無法負擔）',
    Equipped: '已裝備',
    Default: '預設',
    None: '無',
    Hero: '英雄',
    Champion: '勇士',
    Adventurer: '冒險者',
    // 升級軌道的官方名（ItemNameDescription 13284「精兵」），不是「老兵」
    Veteran: '精兵',
    Myth: '神話',
    // Droptimizer 輸入頁的來源面板（2026-10-18 掃描，Midnight 第 2 季）
    // Loot Spec 用官方 SELECT_LOOT_SPECIALIZATION「戰利品優先分配專精」
    'Loot Spec:': '戰利品優先分配專精：',
    'Loadout and loot spec': '天賦配置與戰利品優先分配專精',
    'Upgrade Level:': '升級等級：',
    'Equipped Items': '已裝備物品',
    'No changes': '不變更',
    'Preferred Stats:': '偏好屬性：',
    'You are already wearing this item or a better version': '你已經穿著這件物品或更好的版本',
    Dungeons: '地城',
    'All Dungeons': '所有地城',
    'Dungeon Level': '地城等級',
    'Requires Raidbots Premium': '需要 Raidbots Premium',
    // 探究級別用官方 RECENT_ALLY_DELVE_TIER_LABEL「級別%d」
    'Delve Tier': '探究級別',
    'Soul Fragments': '靈魂碎片',
    'Prey Difficulty': '狩獵難度',
    // 狩獵難度：普通／困難／夢魘。client 字串查不到，依使用者確認的遊戲內用語（2026-10-18）
    Hard: '困難',
    Nightmare: '夢魘',
    // 來源面板的鍛造標籤。client 只有 ItemNameDescription 14484「Ascendant Venomforged」
    // （卓越劇毒鍛造），沒有不帶 Ascendant 的列；依使用者決定先用「劇毒鍛造」（2026-10-18）
    Venomforged: '劇毒鍛造',
    'Bonus Roll Sources': '好運符來源',
    'Raid Only': '僅團隊副本',
    'M+ Only': '僅傳奇鑰石',
    'Simming all options is only available for Raidbots Premium members.': '模擬所有選項僅限 Raidbots Premium 會員。',
    'Sign up on your account page': '請到帳號頁面註冊',
    Profession: '專業',
    'Ignored options (Raidbots settings control these):': '已忽略的選項（由 Raidbots 設定控制）：',
    Edited: '已編輯',
    'Addon input has been edited. Raidbots tools are not guaranteed to work as expected.':
      '插件輸入已被編輯，Raidbots 工具不保證能正常運作。',
    // Droptimizer 首領欄：小怪掉落的物品。不在字典裡會被探針當成品名改寫
    'Trash Drop': '小怪掉落',
    // Top Gear 說明句被 [+] 按鈕切開：「Use the」[+]「Copy and Modify menu …」
    'Use the': '使用',
    Max: '最大',
    Lock: '鎖定',
    'Show all items': '顯示所有物品',
    'Show All Enhancements': '顯示所有強化',
    'Show All Consumables': '顯示所有消耗品',
    'This item may not be intended for your spec': '此物品可能不適用於你的專精',
    'In-game Loadout': '遊戲內配置',
    Login: '登入',
    Logout: '登出',
    Account: '帳號',
    Email: '電子郵件',
    Password: '密碼',
    'Create an account': '建立帳號',
    'Forgot password?': '忘記密碼？',
    'For item search and tooltips only': '僅用於物品搜尋與提示',
    'Sign up for Raidbots Premium!': '註冊 Raidbots Premium！',
    'Skip the line, run larger sims, and more!': '跳過排隊、執行更大規模模擬，還有更多功能！',
    Talent: '天賦',
    Instant: '瞬發',
    Passive: '被動',
    Active: '主動',
    'Choice Node': '選擇節點',
    Head: '頭部',
    Neck: '頸部',
    Shoulder: '肩部',
    Back: '背部',
    Chest: '胸部',
    Wrist: '手腕',
    Hands: '手部',
    Waist: '腰部',
    Legs: '腿部',
    Feet: '腳部',
    Rings: '戒指',
    Trinkets: '飾品',
    'Main Hand': '主手',
    'Off Hand': '副手',
    Crit: '致命',
    Haste: '加速',
    Mastery: '精通',
    Vers: '臨機',
    'Crit/Haste': '致命/加速',
    'Crit/Mastery': '致命/精通',
    'Crit/Vers': '致命/臨機',
    'Haste/Crit': '加速/致命',
    'Haste/Mastery': '加速/精通',
    'Haste/Vers': '加速/臨機',
    'Mastery/Crit': '精通/致命',
    'Mastery/Haste': '精通/加速',
    'Mastery/Vers': '精通/臨機',
    'Vers/Crit': '臨機/致命',
    'Vers/Haste': '臨機/加速',
    'Vers/Mastery': '臨機/精通',
    'This combination was run at low precision.': '此組合以低精度執行。',
    'Large margin of error - actual DPS may be lower/higher.': '誤差較大，實際 DPS 可能更低或更高。',
    'just now': '剛剛',
    yesterday: '昨天',
    'a week ago': '1 週前',
    'an hour ago': '1 小時前',
    'a day ago': '1 天前',
    'a month ago': '1 個月前',
    'a year ago': '1 年前',
    '« Back to Top Gear': '« 返回最佳配裝',
    'Top Gear - Raidbots': '最佳配裝 - Raidbots',
    'Raidbots - Optimize Your WoW Characters': 'Raidbots - 優化你的 WoW 角色',
    'Select additional options': '選擇附加選項',
    'Find Top Gear': '執行最佳配裝',
    'High Precision (2x more precise, 4x slower)': '高精度（精準度提升 2 倍，速度約慢 4 倍）',
    'Get Raidbots Premium': '取得 Raidbots Premium',
    'for increased iteration limits.': '以提高迭代上限。',
    'Simulation Options:': '模擬選項：',
    'Custom APL and SimC Options:': '自訂 APL 與 SimC 選項：',
    'SimC Defaults': 'SimC 預設值',
    'Report and Notification Options': '報告與通知選項',
    'Show Simc Input': '顯示 SimC 輸入',
    'Select...': '選擇...',
    'Replace Existing Gems/Enchants': '取代現有寶石／附魔',
    'Add up to': '最多加入',
    'prismatic sockets with': '個多色插槽，並使用',
    'Will add a socket and the selected gem to items that are unsocketed.': '會在尚未有插槽的物品上新增插槽並套用所選寶石。',
    'Gem options below will still be used for existing sockets.': '下方寶石選項仍會套用到既有插槽。',
    Limitations: '限制',
    'Item shown with the socket in the report is arbitrary': '報告中顯示帶插槽的物品可能是任意一件。',
    'Some items may be socketed that are not allowed in-game': '可能會對遊戲內無法插槽的物品進行插槽模擬。',
    'Be aware:': '注意：',
    'gem combinations can take a very long time!': '寶石組合可能需要很長時間！',
    'Current selection results in only 1 valid combination. Check items for warnings, select more options, and/or check gem settings.': '目前選擇僅產生 1 個有效組合。請檢查物品警告、增加選項，或調整寶石設定。',
    'By default, SimC varies fight length for each iteration to avoid overly specific results.': '預設情況下，SimC 會在每次迭代調整戰鬥長度，避免結果過度侷限。',
    'Top Gear will not change your prismatic gems': 'Top Gear 不會變更你的多色寶石',
    'Top Gear will use the global food setting': 'Top Gear 將使用全域食物設定',
    'Top Gear will use the global flask setting': 'Top Gear 將使用全域精煉藥劑設定',
    'Top Gear will use the global potion setting': 'Top Gear 將使用全域藥水設定',
    'Smart Sim, Patchwerk, 1 Boss, 5 minutes, SimC Weekly': 'Smart Sim、木樁戰、1 目標、5 分鐘、SimC 每週版',
    'Sets the upgrade level of the item and allows catalyst transformations': '設定物品升級等級，並允許催化轉化。',
    'Select multiple pieces of gear and Raidbots will generate all possible combinations and sim them': '選擇多件裝備後，Raidbots 會產生所有可能組合並進行模擬。',
    'Stats to apply to crafted items. Default determined by what is most common on your items': '套用到製作裝備的屬性。預設值依你目前裝備最常見屬性決定。',
    'Warning: Item Search is only intended for max level characters and may allow simming items that cannot be obtained in game.': '警告：物品搜尋僅針對滿等角色，且可能允許模擬遊戲中無法取得的物品。',
    'This will limit how many Catalyst items are included in a single combination. You must use the': '這會限制單一組合中可包含的催化物品數量。你必須使用',
    'Copy and Modify menu on items to convert an item.': '物品上的「複製並修改」選單來轉化物品。',
    'Copy and Modify menu to add an upgraded item to the sim.': '「複製並修改」選單把升級後物品加入模擬。',
    'Require having sparks/crests/etc available in the Item Upgrade Currency panel to use the item': '使用該物品時，要求在「裝備升級貨幣」面板中有可用火花／紋章等資源。',
    'Only show items intended for your spec (main stat, armor type, etc). Warning! Could crash your sim!': '僅顯示符合你專精的物品（主屬性、護甲類型等）。警告：可能導致模擬當機！',
    Ring: '戒指',
    Gems: '寶石',
    Food: '食物',
    Flask: '精煉藥劑',
    Potion: '藥水',
    'Only Max Colors': '僅最大顏色',
    'Always Use': '永遠使用',
    'Reset All Top Gear Settings': '重設所有最佳配裝設定',
    'Indecipherable Eversong Diamond': '難解的永歌鑽石',
    'Powerful Eversong Diamond': '強效永歌鑽石',
    'Telluric Eversong Diamond': '大地永歌鑽石',
    '50 Primary Stat': '50 主屬性',
    '64 Highest Secondary': '64 最高副屬性',
    '58 Versatility': '58 臨機應變',
    '58 Mastery': '58 精通',
    '58 Haste': '58 加速',
    '58 Crit': '58 致命',
    'Shattered Sun (Crit)': '破碎之日（致命）',
    'Blood Knights (Haste)': '血騎士（加速）',
    'Magisters (Mastery)': '博學者（精通）',
    'Thalassian Resistance (Vers)': '薩拉斯抗性（臨機）',
    'Boss Summary': '首領總覽',
    'Boss Order': '首領順序',
    Sources: '來源',
    'Show Previous Tiers': '顯示先前階段',
    'Raid Difficulty': '團隊副本難度',
    'Raid Finder': '團隊搜尋器',
    Normal: '普通',
    Heroic: '英雄',
    Mythic: '傳奇',
    'Items to Sim': '模擬物品',
    'Group By': '分組依據',
    'Item Slot': '物品欄位',
    Boss: '首領',
    'Main Hand Weapon': '主手武器',
    'Off Hand Weapon': '副手武器',
    FINGER: '手指',
    Finger: '手指',
    // Droptimizer 卡片會在物品等級旁標出「Finger 2」這種替換部位；不在字典裡就
    // 不會被登記為非物品名稱，純文字改名探針會把它當成物品名換成戒指名。
    'Finger 1': '手指 1',
    'Finger 2': '手指 2',
    Trinket: '飾品',
    'Trinket 1': '飾品 1',
    'Trinket 2': '飾品 2',
    'All items have been excluded. Please enable some to run Droptimizer': '所有物品均已被排除。請啟用部分物品以執行掉落最佳化',
    'Preferred Gem:': '偏好寶石：',
    'Notes / Limitations': '注意事項 / 限制',
    'Run Droptimizer': '執行掉落最佳化',
    'Load from Armory': '從戰網檔案匯入',
    Region: '地區',
    Realm: '伺服器',
    Character: '角色',

    // Droptimizer Sources & Seasons
    'BONUS ROLL SUMMARY': '好運符總覽',
    'Bonus Roll Summary': '好運符總覽',
    '好運符 SUMMARY': '好運符總覽',
    '好運符 Summary': '好運符總覽',
    'BONUS ROLL': '好運符',
    'Bonus Roll': '好運符',
    'Best Item': '最佳物品',
    'SimC Export': 'SimC 匯出',
    'Report Options': '報告選項',
    'More Info': '更多資訊',
    SUMMARY: '總覽',
    Summary: '總覽',
    'SimC Notifications': 'SimC 通知',
    'The sim generated some warning/error messages. Check the "SimC Notifications" section for more details.':
      '模擬產生了一些警告/錯誤訊息。請查看「SimC 通知」區塊以了解更多細節。',
    'Heroic Vault': '英雄寶庫',
    'Mythic Vault': '傳奇寶庫',
    'Normal Vault': '普通寶庫',
    'LFR Vault': '團隊搜尋器寶庫',
    '- Heroic Vault': '- 英雄寶庫',
    '- Mythic Vault': '- 傳奇寶庫',
    '- Normal Vault': '- 普通寶庫',
    '- LFR Vault': '- 團隊搜尋器寶庫',
    '1 variation hidden': '1 個變體已隱藏',
    'Midnight Raids': '至暗之夜團隊副本',
    'Midnight Dungeons': '至暗之夜地城',
    'Nymrissa': '奈姆莉莎',
    'Season 1 Raids': '第 1 季團隊副本',
    'Season 2 Raids': '第 2 季團隊副本',
    'Season 3 Raids': '第 3 季團隊副本',
    'The War Within Raids': '地心之戰團隊副本',
    'The War Within Dungeons': '地心之戰地城',
    'Season 1 Dungeons': '第 1 季地城',
    'Season 2 Dungeons': '第 2 季地城',
    'Season 3 Dungeons': '第 3 季地城',
    'Season 1 Mythic+ Dungeons': '第 1 季傳奇鑰石地城',
    'Season 2 Mythic+ Dungeons': '第 2 季傳奇鑰石地城',
    'Season 3 Mythic+ Dungeons': '第 3 季傳奇鑰石地城',
    'Mythic+ Dungeons': '傳奇鑰石地城',
    'Season 1 Normal Dungeons': '第 1 季普通地下城',
    'Season 2 Normal Dungeons': '第 2 季普通地下城',
    'Season 3 Normal Dungeons': '第 3 季普通地下城',
    'Normal Dungeons': '普通地下城',
    'World Bosses': '世界首領',
    'World Bosses (Midnight)': '世界首領（至暗之夜）',
    'World Bosses (The War Within)': '世界首領（地心之戰）',
    'World Bosses (Season 1)': '第 1 季世界首領',
    'World Bosses (Season 2)': '第 2 季世界首領',
    'World Bosses (Season 3)': '第 3 季世界首領',
    'Season 1': '第 1 季',
    'Season 2': '第 2 季',
    'Season 3': '第 3 季',
    'The Coiled Isle': '盤蛇島',
    'Coiled Isle': '盤蛇島',
    // 詞綴名本身 client 查不到；人名依 SpellName 1288103「烏拉特克的佈道」
    'Curse of Ula\'tek': '烏拉特克的詛咒',
    'Epic Profession Items': '史詩專業物品',
    'Rare Profession Items': '稀有專業物品',
    'PVP Profession Items': 'PVP 專業物品',
    'Catalyst Season 1': '第 1 季催化',
    'Catalyst Season 2': '第 2 季催化',
    'Catalyst Season 3': '第 3 季催化',
    'Delves Season 1': '第 1 季探究',
    'Delves Season 2': '第 2 季探究',
    'Delves Season 3': '第 3 季探究',
    'Prey Season 1': '第 1 季狩獵',
    'Prey Season 2': '第 2 季狩獵',
    'Prey Season 3': '第 3 季狩獵',
    'PVP Season 1 (Conquest)': '第 1 季 PVP（征服）',
    'PVP Season 2 (Conquest)': '第 2 季 PVP（征服）',
    'PVP Season 3 (Conquest)': '第 3 季 PVP（征服）',
    'PVP Season 1 (Bloody Tokens)': '第 1 季 PVP（血腥代幣）',
    'PVP Season 2 (Bloody Tokens)': '第 2 季 PVP（血腥代幣）',
    'PVP Season 3 (Bloody Tokens)': '第 3 季 PVP（血腥代幣）',
    'PVP Season 1 (Honor)': '第 1 季 PVP（榮譽）',
    'PVP Season 2 (Honor)': '第 2 季 PVP（榮譽）',
    'PVP Season 3 (Honor)': '第 3 季 PVP（榮譽）',

    // DB2 沒有收錄（新內容未進表，或 raidbots 用了不同的英文名）
    'Vexhul and Ithraz': '薇克修爾與伊斯拉茲',
    'Vexhul': '薇克修爾',
    'Ithraz': '伊斯拉茲',
    'High Evolutionist': '高階進化者',
    'Big Dahlia': '大達莉亞',

    // DB2 只有全名 Chrome King Gallywix，沒有這個短寫法
    'Gallywix': '加里維克斯',

    // raidbots 自己把機械岡拆成兩段，DB2 只有整座副本
    'Operation: Mechagon - Workshop': '機械岡行動 - 工坊',
    'Operation Mechagon - Workshop': '機械岡行動 - 工坊',
    'Operation: Mechagon - Junkyard': '機械岡行動 - 廢料場',
    'Operation Mechagon - Junkyard': '機械岡行動 - 廢料場',

    // ────────────────────────────────────────────────────────────────────
    'Include Off-Spec Items': '包含非主專精物品',
    'Catalyst': '催化',
    'Great Vault Item': '寶庫物品',
    'Upgraded Item': '升級物品',
    'Recraft': '重製',
    'Token': '代幣',
    'Runecarver Legendary': '符文雕刻師傳說',
    'Removed Enchant': '已移除附魔',
    'Removed Gems': '已移除寶石',
    'Added Socket': '已新增插槽',
    'Added Socket from Great Vault': '來自寶庫的新增插槽',
    'Modified Item': '已修改物品',
    'Top Gear Search': '最佳配裝搜尋',
    'Include Catalyst Items': '包含催化物品',
    'Add Vault Socket': '新增寶庫插槽',
    'Preferred Gem': '偏好寶石',
    'Upgrade up to:': '升級至：',
    'Upgrade All Equipped Gear to the Same Level': '將所有已裝備裝備升級至相同等級',
    'Base level, no upgrades': '基礎等級，無升級',
    'Click any row or item to toggle inclusion in the sim': '點擊任一列或物品以切換是否納入模擬',
    'Include All Items': '包含所有物品',
    'Exclude All Items': '排除所有物品',
    'Choose a source and Droptimizer will evaluate all Personal Loot against your currently equipped gear.':
      '選擇來源後，掉落最佳化會將所有個人戰利品與你目前裝備進行比較。',
    'More info on how Droptimizer works': '更多關於掉落最佳化的運作說明',
    'How does Droptimizer work?': '掉落最佳化如何運作？',
    // On Use 官方沒有名詞化的分類詞，沿用 bloodmallet 的「使用類」（非官方）。
    'How are double "On Use" trinkets handled?': '兩個「使用類」飾品如何處理？',
    'Highlighted icons indicate 0.05% or better DPS increase.': '高亮圖示代表 0.05% 以上的 DPS 提升。',
    'DPS compared to your current gear.': '與目前裝備相比的 DPS。',
    'These fields allow for a proper comparison to be made for main hand / off hand items when you have a two-hander equipped':
      '這些欄位讓你在裝備雙手武器時，能正確比較主手／副手物品。',
    'The enchant from your two-hander will be used on the main hand item to maintain consistency in the sim':
      '雙手武器的附魔會套用至主手物品，以維持模擬一致性。',
    'Your equipped weapons are used. To test Two Hand vs Main/Off Hand you will need to run multiple sims.':
      '使用你目前裝備的武器。若要測試雙手武器與主手／副手的差異，需執行多次模擬。',
    'Enchants are copied from your current items.': '附魔會沿用目前物品的設定。',
    'Necklace/rings sockets and gems are copied from your current neck or first ring.':
      '項鍊／戒指的插槽與寶石會沿用目前項鍊或第一只戒指。',
    'Rings and trinkets are tried in both slots (as long as a Unique-Equipped constraint is not violated).':
      '戒指與飾品會在兩個欄位都嘗試（除非違反唯一裝備限制）。',
    'Dual wield classes try weapons in both hands.': '雙持職業會在雙手都嘗試武器。',
    'Simulation time is slower when there are more potential upgrades.':
      '潛在升級越多，模擬時間越長。',
    'Droptimizer always uses Smart Sim': '掉落最佳化一律使用 Smart Sim',
    'Vantus Rune not used': '未使用萬塔斯符文',
    'First Aid': '急救',
    Blacksmithing: '鍛造',
    Leatherworking: '製皮',
    Alchemy: '鍊金術',
    Herbalism: '草藥學',
    Cooking: '烹飪',
    Mining: '採礦',
    Tailoring: '裁縫',
    Engineering: '工程學',
    Enchanting: '附魔',
    Fishing: '釣魚',
    Skinning: '剝皮',
    Jewelcrafting: '珠寶設計',
    Inscription: '銘文學',
    Archaeology: '考古學',
  });

  // raidbots 物品卡片上的徽章短碼（bundle 內的 shortName）。
  // 只做大小寫敏感的完全比對，不進 EXACT_TW：EXACT_TW_CI 會自動衍生小寫鍵，
  // 那會讓「Cat」（貓形態之類）這種普通字也被替換掉。
  const ITEM_BADGE_TW = Object.freeze({
    GV: '寶庫',    // Great Vault Item
    CAT: '催化',   // Catalyst
    UPG: '升級',   // Upgraded Item
    REC: '重製',   // Recraft
    TOK: '代幣',   // Token
    RL: '傳說',    // Runecarver Legendary
    MOD: '改造',   // Removed Enchant / Removed Gems / Added Socket / Modified Item
    TGS: '配裝',   // Top Gear Search
  });

  // 比較列的圖示下面標的是附魔／寶石簡碼：站方 JS 的 shortName（那條附魔或寶石
  // 加的屬性）接上同部位的第幾個選項 —— Avoid2、CritPct2、Pri2。
  // 對應到本檔既有的屬性短名：致命／加速／精通／臨機 是官方「致命一擊／加速／
  // 精通／臨機應變」的縮寫（全名在 game-names-tw.js 的 LABELS，取自 GlobalStrings
  // 的 ITEM_MOD_* 標籤），其餘本來就是官方全名。
  //
  // **一律兩個字**：那個格子寬 28px、字級 10px，`white-space: normal`，中文第三個
  // 字就換行，絕對定位的標籤會往下壓到下一列（實測「主屬性2」高 20px、「主屬2」
  // 高 10px，英文 Pri2 也是 10px）。所以寧可縮也不要照官方全名貼。
  //
  // 查不到的簡碼（Hashey、Apoc 這種拿附魔名縮寫的）整串保留英文 —— 自己編一套
  // 中文縮寫只會變成另一本會漂移的手寫字典。
  const ENCHANT_SHORT_TW = Object.freeze({
    Pri: '主屬',
    Str: '力量',
    Agi: '敏捷',
    Int: '智力',
    Sta: '耐力',
    Stam: '耐力',
    Crit: '致命',
    Haste: '加速',
    Mast: '精通',
    Vers: '臨機',
    Avoid: '迴避',
    Leech: '汲取',
    Speed: '速度',
    Armor: '護甲',
    Mana: '法力',
    C: '致命',
    H: '加速',
    M: '精通',
    V: '臨機',
  });

  const EXACT_TW_CI = Object.freeze(
    Object.fromEntries(
      Object.entries(EXACT_TW).map(([key, value]) => [key.toLowerCase(), value])
    )
  );

  const ENCHANT_SLOT_TW = Object.freeze({
    'main hand': '主手',
    'off hand': '副手',
    head: '頭部',
    shoulder: '肩部',
    chest: '胸部',
    legs: '腿部',
    feet: '腳部',
    ring: '戒指',
  });

  const STAT_LABEL_TW = Object.freeze({
    crit: '致命',
    haste: '加速',
    mast: '精通',
    mastery: '精通',
    vers: '臨機',
    versatility: '臨機',
    'primary stat': '主屬性',
    'highest secondary': '最高副屬性',
  });

  const RELATIVE_UNIT_TW = Object.freeze({
    second: '秒',
    minute: '分鐘',
    hour: '小時',
    day: '天',
    week: '週',
    month: '個月',
    year: '年',
  });

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
  // CodeMirror 6 的 class 是 cm-*，不是 CodeMirror 5 的 CodeMirror。唯讀模式下
  // isContentEditable 是 false 擋不到；不跳過的話 CM6 會把每個被翻掉的字寫回
  // 原文，observer 再翻一次 —— 報告頁「原始插件輸入」展開後每秒 75 次變動。
  const SKIP_CLASS_KEYWORDS = ['ace_', 'CodeMirror', 'cm-editor', 'monaco-editor'];
  const ATTRIBUTE_SELECTOR = '[aria-label],[title],[placeholder],input[type="button"][value],input[type="submit"][value],input[type="reset"][value]';
  const ATTRIBUTE_NAMES = ['aria-label', 'title', 'placeholder'];
  const MAX_TERM_WORDS = 5;

  // SPA 換頁時需重建（見 onUrlChange），避免舊節點被誤判為已翻譯
  let translatedNodeText = new WeakMap();

  // 由 @require 的 libs/game-names-tw.js 提供（暴雪 client DB2 的官方 zhTW），
  // 該檔尚未產生時安全降級為查不到。
  function gameNames() {
    return typeof window !== 'undefined' ? window.WowGameNamesTw : null;
  }

  /** 副本／團本／首領 */
  function lookupGameName(value) {
    const table = gameNames();
    if (!table || typeof table.lookup !== 'function' || !value) return null;
    try {
      return table.lookup(value);
    } catch (_) {
      return null;
    }
  }

  /** 站台直接印出的遊戲字串（鑲飾效果／系統名／屬性名），逐列登記在產生器裡 */
  function lookupGameLabel(value) {
    const table = gameNames();
    if (!table || typeof table.lookupLabel !== 'function' || !value) return null;
    try {
      return table.lookupLabel(value);
    } catch (_) {
      return null;
    }
  }

  /** 種族／職業／專精／英雄天賦 */
  function lookupGameUnit(value) {
    const table = gameNames();
    if (!table || typeof table.lookupUnit !== 'function' || !value) return null;
    try {
      return table.lookupUnit(value);
    } catch (_) {
      return null;
    }
  }

  function normalizeKey(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s-]+/g, '_');
  }

  // 職業／專精／種族／英雄天賦的譯名不手寫，一律取自 libs/game-names-tw.js
  function translateName(value) {
    return lookupGameUnit(value);
  }

  function translateDungeon(value) {
    // EXACT_TW 若有明確條目，代表那是 raidbots 自己的 UI 用語，必須勝過官方遊戲
    // 資料表。重複條目已清除，剩下的都是刻意覆寫（例如 Patchwerk 指模擬器的
    // 木樁戰，交給官方表會變成 Naxxramas 的首領「縫補者」）。
    const trimmed = String(value || '').trim();
    if (trimmed && Object.prototype.hasOwnProperty.call(EXACT_TW, trimmed)) {
      return EXACT_TW[trimmed];
    }

    const official = lookupGameName(value);
    if (official) return official;

    const key = normalizeKey(value);
    return DUNGEON_TW_MAP[key] || null;
  }

  function translateTermSequence(value) {
    const words = String(value || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) {
      return null;
    }

    const translated = [];
    let index = 0;
    while (index < words.length) {
      let matched = null;
      const maxWords = Math.min(MAX_TERM_WORDS, words.length - index);
      for (let size = maxWords; size >= 1; size -= 1) {
        const phrase = words.slice(index, index + size).join(' ');
        const tw = translateName(phrase);
        if (tw) {
          matched = { size, tw };
          break;
        }
      }
      if (!matched) {
        return null;
      }
      translated.push(matched.tw);
      index += matched.size;
    }

    return translated.join(' ');
  }

  function translateRelativeTime(value) {
    const lower = String(value || '').trim().toLowerCase();
    if (!lower) {
      return null;
    }

    const exact = EXACT_TW[lower];
    if (exact) {
      return exact;
    }

    const numberMatch = lower.match(/^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/);
    if (numberMatch) {
      return `${numberMatch[1]} ${RELATIVE_UNIT_TW[numberMatch[2]]}前`;
    }

    const singleMatch = lower.match(/^(a|an)\s+(second|minute|hour|day|week|month|year)\s+ago$/);
    if (singleMatch) {
      return `1 ${RELATIVE_UNIT_TW[singleMatch[2]]}前`;
    }

    return null;
  }

  const JOIN_AFTER_NUMBER = new Set([
    'in this sim change your highest secondary stat (marked with a warning icon below) - this can cause surprising sim results!',
  ]);

  function replaceTrimmed(original, trimmed, translated) {
    return original.replace(trimmed, translated);
  }

  const DIFFICULTY_TW = Object.freeze({
    'heroic vault': '英雄寶庫',
    'mythic vault': '傳奇寶庫',
    'normal vault': '普通寶庫',
    'lfr vault': '團隊搜尋器寶庫',
    'raid finder vault': '團隊搜尋器寶庫',
    heroic: '英雄',
    mythic: '傳奇',
    normal: '普通',
    lfr: '團隊搜尋器',
  });

  function translateSuffix(suffix) {
    const raw = String(suffix || '').trim();
    const lower = raw.toLowerCase();
    if (DIFFICULTY_TW[lower]) {
      return DIFFICULTY_TW[lower];
    }
    const plusVault = raw.match(/^\+(\d+)\s+Vault$/i);
    if (plusVault) {
      return `+${plusVault[1]} 寶庫`;
    }
    const plusDungeon = raw.match(/^Mythic\s+(\d+)$/i);
    if (plusDungeon) {
      return `傳奇 ${plusDungeon[1]}`;
    }
    const variationsMatch = raw.match(/^(\d+)\s+variations?\s+hidden$/i);
    if (variationsMatch) {
      return `${variationsMatch[1]} 個變體已隱藏`;
    }
    return raw;
  }

  const MONTH_TW = Object.freeze({
    jan: '1', feb: '2', mar: '3', apr: '4', may: '5', jun: '6',
    jul: '7', aug: '8', sep: '9', oct: '10', nov: '11', dec: '12',
  });

  function translateDate(dateStr) {
    const match = String(dateStr || '').trim().match(/^([A-Za-z]+)\s+(\d+)(?:st|nd|rd|th)?$/i);
    if (match) {
      const m = MONTH_TW[match[1].toLowerCase().slice(0, 3)];
      if (m) {
        return `${m} 月 ${match[2]} 日`;
      }
    }
    return dateStr;
  }

  /**
   * 附魔／寶石簡碼 -> 中文。整串都查得到才翻，否則保留英文。
   * @param {string} raw 例如 Avoid2、CritPct2、Pri/Armor
   * @returns {string|null}
   */
  function translateEnchantShortCode(raw) {
    // 複合簡碼（Pri/Armor、C/H 這種雙屬性寶石）不翻：英文斜線寫法塞得進 28px，
    // 中文版「主屬/護甲」一定換行，壓到下一列比沒翻還難看。
    const match = String(raw || '').trim().match(/^([A-Za-z]+)(\d*)$/);
    if (!match) return null;

    // 站方用 Pct 後綴區分同屬性的另一組附魔（CritPct = Eyes of the Eagle，
    // Crit = Nature's Fury）。中文只有兩個字的額度，標不下這個分別；尾數本來就
    // 是同一族的第幾個選項，同一個部位不會重複，所以併成同一個詞。
    const base = match[1].length > 3 && /Pct$/.test(match[1]) ? match[1].slice(0, -3) : match[1];
    const tw = ENCHANT_SHORT_TW[base];
    if (!tw) return null;
    return tw + match[2];
  }

  // 屬性下拉用的縮寫；全名見 game-names-tw.js 的 LABELS（ITEM_MOD_*）
  const STAT_LIST_TW = Object.freeze({
    sta: '耐力',
    str: '力量',
    agi: '敏捷',
    int: '智力',
  });

  const STAT_LIST_RE = /^\d+\s+[A-Za-z]+(?:\s*\/\s*\d+\s+[A-Za-z]+)*$/;

  /** 「10 Crit / 3 Haste」→「10 致命 / 3 加速」；有任何一項認不得就整串不動 */
  function translateStatList(text) {
    if (!STAT_LIST_RE.test(text)) return null;
    let ok = true;
    const translated = text.split('/').map((part) => {
      const match = part.trim().match(/^(\d+)\s+([A-Za-z]+)$/);
      const statTw = match && (translateStatLabel(match[2]) || STAT_LIST_TW[match[2].toLowerCase()]);
      if (!statTw) ok = false;
      return statTw ? `${match[1]} ${statTw}` : part.trim();
    });
    return ok ? translated.join(' / ') : null;
  }

  function translateStatLabel(label) {
    const key = String(label || '').trim().toLowerCase();
    return STAT_LABEL_TW[key] || null;
  }

  function translateText(rawText) {
    const text = String(rawText || '');
    const trimmed = text.trim();
    if (!trimmed) {
      return null;
    }

    const badgeTw = ITEM_BADGE_TW[trimmed];
    if (badgeTw && Object.prototype.hasOwnProperty.call(ITEM_BADGE_TW, trimmed)) {
      return replaceTrimmed(text, trimmed, badgeTw);
    }

    const exact = EXACT_TW[trimmed];
    if (exact) {
      // 前一個節點是數字（「15」），原文靠開頭的空格隔開；中文接在數字後面不要空格
      if (JOIN_AFTER_NUMBER.has(trimmed)) return exact;
      return replaceTrimmed(text, trimmed, exact);
    }

    const exactCaseInsensitive = EXACT_TW_CI[trimmed.toLowerCase()];
    if (exactCaseInsensitive) {
      return replaceTrimmed(text, trimmed, exactCaseInsensitive);
    }

    // 站方直接印出的遊戲字串（鑲飾效果名、Midnight 的系統名）。頁面上沒有 ID
    // 可查，所以在產生器裡逐列登記 BaseTag／SpellName ID，譯名一樣來自 client
    // 資料，不手寫。查不到就保留英文。
    const gameLabel = lookupGameLabel(trimmed);
    if (gameLabel) {
      return replaceTrimmed(text, trimmed, gameLabel);
    }

    // 報表資訊面板的執行時間：Oct 15, 12:15 am
    const timestampMatch = trimmed.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{1,2}):(\d{2})\s*(am|pm)$/i);
    if (timestampMatch) {
      const month = MONTH_TW[timestampMatch[1].toLowerCase().slice(0, 3)];
      if (month) {
        const meridiem = timestampMatch[5].toLowerCase() === 'am' ? '上午' : '下午';
        return replaceTrimmed(
          text,
          trimmed,
          `${month} 月 ${timestampMatch[2]} 日 ${meridiem} ${timestampMatch[3]}:${timestampMatch[4]}`
        );
      }
    }

    const hotfixMatch = trimmed.match(/^Raidbots is up-to-date with the latest (.+) hotfixes$/i);
    if (hotfixMatch) {
      const dateTw = translateDate(hotfixMatch[1]);
      return replaceTrimmed(text, trimmed, `Raidbots 已更新至最新的 ${dateTw} 線上修正`);
    }

    // 角色名旁的外部連結 title：「殘月雪 on WoW Armory」
    const profileLinkMatch = trimmed.match(/^(.+) on (WoW Armory|Warcraft Logs|Raider\.IO)$/);
    if (profileLinkMatch) {
      // 站名 Warcraft Logs／Raider.IO 不翻，英文前面留空格
      const siteTw = profileLinkMatch[2] === 'WoW Armory' ? EXACT_TW.Armory : ` ${profileLinkMatch[2]}`;
      return replaceTrimmed(text, trimmed, `${profileLinkMatch[1]} 的${siteTw}`);
    }

    // Droptimizer 來源面板的升級軌道與階數：Champion 1/6、Myth 6/6、Hero 1/6
    const trackTierMatch = trimmed.match(/^(Adventurer|Veteran|Champion|Hero|Myth) (\d+\/\d+)$/);
    if (trackTierMatch) {
      return replaceTrimmed(text, trimmed, `${EXACT_TW[trackTierMatch[1]]} ${trackTierMatch[2]}`);
    }

    // 寶庫層級：傳奇鑰石「M0 Vault」「+2-3 Vault」、探究「Vault 1」「Vault 8+」
    const keyVaultMatch = trimmed.match(/^(M\d+|\+\d+(?:-\d+)?) Vault$/);
    if (keyVaultMatch) {
      return replaceTrimmed(text, trimmed, `${keyVaultMatch[1]} ${EXACT_TW['Great Vault']}`);
    }
    const tierVaultMatch = trimmed.match(/^Vault (\d+\+?)$/);
    if (tierVaultMatch) {
      return replaceTrimmed(text, trimmed, `${EXACT_TW['Great Vault']} ${tierVaultMatch[1]}`);
    }

    // 狩獵的寶庫列：「Vault - Normal」「Vault - Hard」「Vault - Nightmare」
    const preyVaultMatch = trimmed.match(/^Vault - (Normal|Hard|Nightmare)$/);
    if (preyVaultMatch) {
      return replaceTrimmed(text, trimmed, `${EXACT_TW['Great Vault']} - ${EXACT_TW[preyVaultMatch[1]]}`);
    }

    // 「Venomforged (Hero)」「Venomforged (Myth)」：鍛造標籤帶升級軌道
    const forgedTrackMatch = trimmed.match(/^(Venomforged) \((Adventurer|Veteran|Champion|Hero|Myth)\)$/);
    if (forgedTrackMatch) {
      return replaceTrimmed(text, trimmed, `${EXACT_TW[forgedTrackMatch[1]]}（${EXACT_TW[forgedTrackMatch[2]]}）`);
    }

    // 探究級別：「Bountiful 3」是豐碩探究（DELVES_JOURNEY_TIP「豐碩探究」）的級別。
    // 「Trovehunter 4」是用寶箱獵人的獎賞（ItemSparse 274374）開的探究，沒有獨立的
    // client 字串，取物品名的前半。
    const delveTierMatch = trimmed.match(/^(Bountiful|Trovehunter) (\d+\+?)$/);
    if (delveTierMatch) {
      const kindTw = delveTierMatch[1] === 'Bountiful' ? '豐碩' : '寶箱獵人';
      return replaceTrimmed(text, trimmed, `${kindTw} ${delveTierMatch[2]}`);
    }

    // 好運符來源：「LFR + M0」「Heroic + M10」，下一行是「Raid 292 · M+ 302」。
    // 那一格寬約 125px，「團隊副本 292 · M+ 302」就會換行，所以縮成「團隊」、M+ 保留原文。
    const bonusRollSourceMatch = trimmed.match(/^(LFR|Normal|Heroic|Mythic) \+ (M\d+)$/);
    if (bonusRollSourceMatch) {
      return replaceTrimmed(text, trimmed, `${DIFFICULTY_TW[bonusRollSourceMatch[1].toLowerCase()]} + ${bonusRollSourceMatch[2]}`);
    }
    const bonusRollLevelMatch = trimmed.match(/^Raid (\d+)(?: · M\+ (\d+))?$/);
    if (bonusRollLevelMatch) {
      const raidPart = `團隊 ${bonusRollLevelMatch[1]}`;
      const keyPart = bonusRollLevelMatch[2] ? ` · M+ ${bonusRollLevelMatch[2]}` : '';
      return replaceTrimmed(text, trimmed, `${raidPart}${keyPart}`);
    }

    // 寶庫徽章 GV* 的 title 是組合字串：Great Vault Item & Upgraded Item & Catalyzed from <物品名>。
    // 每一段都翻得動才換，否則整串保留原文（屬性「10 Crit & 5 Haste」交給下面的規則）。
    // CAT 徽章只有「Catalyzed from <物品名>」一段，同一條規則處理。
    if (trimmed.includes(' & ') || trimmed.startsWith('Catalyzed from ')) {
      const pieces = trimmed.split(' & ').map((piece) => {
        const catalyzedMatch = piece.match(/^Catalyzed from (.+)$/);
        if (catalyzedMatch) {
          return `催化自 ${catalyzedMatch[1]}`;
        }
        return EXACT_TW[piece] || null;
      });
      if (pieces.every(Boolean)) {
        return replaceTrimmed(text, trimmed, pieces.join('、'));
      }
    }

    // 報表標題是站方用「 • 」串起來的：Droptimizer • Bonus Rolls • Heroic + M10 • Myth 6/6
    // Top Gear 的標題與寶庫列則是「 · 」：Top Gear · Great Vault、Vault Item · Chest
    const joiner = [' • ', ' · '].find((separator) => trimmed.includes(separator));
    if (joiner) {
      let changed = false;
      const pieces = trimmed.split(joiner).map((piece) => {
        const pieceTw = EXACT_TW[piece] || EXACT_TW_CI[piece.toLowerCase()];
        if (pieceTw) {
          changed = true;
          return pieceTw;
        }
        // 「Myth 6/6」是升級軌道（神話），不是 Mythic 難度（傳奇），兩個不能併在一起
        const trackMatch = piece.match(/^myth\b(.*)$/i);
        if (trackMatch) {
          changed = true;
          return `${EXACT_TW.Myth}${trackMatch[1]}`;
        }
        const difficultyMatch = piece.match(/^(heroic|mythic|normal|lfr)\b(.*)$/i);
        if (difficultyMatch) {
          changed = true;
          return `${DIFFICULTY_TW[difficultyMatch[1].toLowerCase()]}${difficultyMatch[2]}`;
        }
        return piece;
      });
      if (changed) {
        return replaceTrimmed(text, trimmed, pieces.join(joiner));
      }
    }

    const bossTargetMatch = trimmed.match(/^(\d+)\s+boss\s+targets?$/i);
    if (bossTargetMatch) {
      return replaceTrimmed(text, trimmed, `${bossTargetMatch[1]} 個首領目標`);
    }

    const resultCountMatch = trimmed.match(/^(\d+)\s+results?$/i);
    if (resultCountMatch) {
      return replaceTrimmed(text, trimmed, `${resultCountMatch[1]} 個結果`);
    }

    const variationHiddenMatch = trimmed.match(/^(\d+)\s+variations?\s+hidden$/i);
    if (variationHiddenMatch) {
      return replaceTrimmed(text, trimmed, `${variationHiddenMatch[1]} 個變體已隱藏`);
    }

    const summaryHeadingMatch = trimmed.match(/^(.+?)\s+(?:SUMMARY|Summary)$/);
    if (summaryHeadingMatch) {
      const prefix = summaryHeadingMatch[1].trim();
      const prefixTw = EXACT_TW[prefix] || EXACT_TW_CI[prefix.toLowerCase()] || prefix;
      return replaceTrimmed(text, trimmed, `${prefixTw} 總覽`);
    }

    const leadingDashMatch = trimmed.match(/^-\s*(.+)$/);
    if (leadingDashMatch) {
      const rest = leadingDashMatch[1].trim();
      const restTw = translateSuffix(rest) || EXACT_TW[rest] || EXACT_TW_CI[rest.toLowerCase()] || translateDungeon(rest);
      if (restTw && restTw !== rest) {
        return replaceTrimmed(text, trimmed, `- ${restTw}`);
      }
    }

    const topGearGlobalSettingMatch = trimmed.match(/^Top Gear will use the global (.+?) setting$/i);
    if (topGearGlobalSettingMatch) {
      const param = topGearGlobalSettingMatch[1].trim();
      const paramTw = EXACT_TW[param] || EXACT_TW_CI[param.toLowerCase()] || param;
      // 「food」可能已經先被逐節點翻成「食物」，中文詞前後不留空格
      const padded = /^[A-Za-z]/.test(paramTw) ? ` ${paramTw} ` : paramTw;
      return replaceTrimmed(text, trimmed, `Top Gear 將使用全域${padded}設定`);
    }

    const lowLevelHiddenMatch = trimmed.match(/^(\d+)\s+low\s+level\s+items?\s+hidden\.\s*(.+)$/i);
    if (lowLevelHiddenMatch) {
      const count = lowLevelHiddenMatch[1];
      const rest = lowLevelHiddenMatch[2].trim();
      const restTw = EXACT_TW[rest] || EXACT_TW_CI[rest.toLowerCase()] || rest;
      return replaceTrimmed(text, trimmed, `${count} 件低等級物品已隱藏。${restTw}`);
    }

    const ilvlEnchantMatch = trimmed.match(/^(\d+)\s+(.+)$/);
    if (ilvlEnchantMatch) {
      const ilvl = ilvlEnchantMatch[1];
      const rest = ilvlEnchantMatch[2].trim();
      const restTw = EXACT_TW[rest] || EXACT_TW_CI[rest.toLowerCase()] || translateName(rest);
      if (restTw && restTw !== rest) {
        return replaceTrimmed(text, trimmed, `${ilvl} ${restTw}`);
      }
    }

    const suffixDirect = translateSuffix(trimmed);
    if (suffixDirect && suffixDirect !== trimmed) {
      return replaceTrimmed(text, trimmed, suffixDirect);
    }

    const titleMatch = trimmed.match(/^Top Gear - (.+?) - ([\d,]+\s+DPS) - Raidbots$/);
    if (titleMatch) {
      return replaceTrimmed(text, trimmed, `最佳配裝 - ${titleMatch[1]} - ${titleMatch[2]} - Raidbots`);
    }

    const dungeonOnly = translateDungeon(trimmed);
    if (dungeonOnly) {
      return replaceTrimmed(text, trimmed, dungeonOnly);
    }

    const itemRowMatch = trimmed.match(/^(\d+)\s+(.+?)\s+(.+?)\s+-\s+(.+)$/);
    if (itemRowMatch) {
      const ilvl = itemRowMatch[1];
      const slot = itemRowMatch[2];
      const source = itemRowMatch[3];
      const suffix = itemRowMatch[4];
      const slotTw = translateTermSequence(slot) || translateName(slot) || slot;
      const sourceTw = translateDungeon(source) || EXACT_TW[source] || EXACT_TW_CI[source.toLowerCase()] || source;
      const suffixTw = translateSuffix(suffix);
      if (slotTw !== slot || sourceTw !== source || suffixTw !== suffix) {
        return replaceTrimmed(text, trimmed, `${ilvl} ${slotTw} ${sourceTw} - ${suffixTw}`);
      }
    }

    // 必須排在下面的泛用破折號分支之前，否則會先被切成「左 - 右」而拆散。
    const patchwerkHistory = trimmed.match(/^Patchwerk\s*-\s*Weekly\s*-\s*(.+)$/i);
    if (patchwerkHistory) {
      const rawRelative = patchwerkHistory[1].trim();
      const relativeTw = translateRelativeTime(rawRelative) || rawRelative;
      return replaceTrimmed(text, trimmed, `木樁戰 - 每週 - ${relativeTw}`);
    }

    const sourceWithSuffix = trimmed.match(/^(.+?)\s+-\s+(.+)$/);
    if (sourceWithSuffix) {
      const left = sourceWithSuffix[1].trim();
      const right = sourceWithSuffix[2].trim();
      const leftTw = translateDungeon(left) || EXACT_TW[left] || EXACT_TW_CI[left.toLowerCase()] || left;
      const rightTw = translateSuffix(right);
      // 只翻得動一邊就整串不動：「Vault - 普通」比原文更怪，而同一組的
      // Vault - Hard / Vault - Nightmare 還是英文
      // 站名 Raidbots 本來就不翻（分頁標題「掉落最佳化 - Raidbots」），不算卡住
      const isStuck = (raw, tw) => tw === raw && /[A-Za-z]{2,}/.test(raw) && raw !== 'Raidbots';
      const leftStuck = isStuck(left, leftTw);
      const rightStuck = isStuck(right, rightTw);
      if ((leftTw !== left || rightTw !== right) && !leftStuck && !rightStuck) {
        return replaceTrimmed(text, trimmed, `${leftTw} - ${rightTw}`);
      }
    }

    const direct = translateName(trimmed);
    if (direct) {
      return replaceTrimmed(text, trimmed, direct);
    }

    const sequence = translateTermSequence(trimmed);
    if (sequence && sequence !== trimmed) {
      return replaceTrimmed(text, trimmed, sequence);
    }

    const withCount = trimmed.match(/^([A-Za-z' -]+)(\s*:\s*\d+\s*\/\s*\d+)$/);
    if (withCount) {
      const translatedName = translateTermSequence(withCount[1]) || translateName(withCount[1]);
      if (translatedName) {
        return replaceTrimmed(text, trimmed, `${translatedName}${withCount[2]}`);
      }
    }

    const classSpecBanner = trimmed.match(/^-\s*([A-Za-z' -]+)\s*-\s*([A-Za-z' -]+)$/);
    if (classSpecBanner) {
      const left = classSpecBanner[1].trim();
      const right = classSpecBanner[2].trim();
      const leftTw = translateTermSequence(left) || translateName(left) || left;
      const rightTw = translateTermSequence(right) || translateName(right) || right;
      if (leftTw !== left || rightTw !== right) {
        return replaceTrimmed(text, trimmed, `- ${leftTw} - ${rightTw}`);
      }
    }

    const relativeOnly = translateRelativeTime(trimmed);
    if (relativeOnly) {
      return replaceTrimmed(text, trimmed, relativeOnly);
    }

    const upgradeMatch = trimmed.match(/^Upgrade to\s+(\d+)$/i);
    if (upgradeMatch) {
      return replaceTrimmed(text, trimmed, `升級至 ${upgradeMatch[1]}`);
    }

    const setMatch = trimmed.match(/^(\d+)\s+set$/i);
    if (setMatch) {
      return replaceTrimmed(text, trimmed, `${setMatch[1]} 件套`);
    }

    // 「Max」常先被逐節點翻成「最大」，合併節點後才看到後半句，兩種寫法都要認
    const fightLengthMatch = trimmed.match(/^In this sim, fight length varies from (\d+) to (\d+) seconds\.$/i);
    if (fightLengthMatch) {
      return replaceTrimmed(text, trimmed, `此模擬中，戰鬥長度會在 ${fightLengthMatch[1]} 到 ${fightLengthMatch[2]} 秒之間變動。`);
    }

    const maxSelectionMatch = trimmed.match(/^(?:Max|最大)\s+(\d+)\s+selections?$/i);
    if (maxSelectionMatch) {
      return replaceTrimmed(text, trimmed, `最多選擇 ${maxSelectionMatch[1]} 項`);
    }

    const hiddenItemMatch = trimmed.match(/^(\d+)\s+low level items? hidden\.$/i);
    if (hiddenItemMatch) {
      return replaceTrimmed(text, trimmed, `已隱藏 ${hiddenItemMatch[1]} 件低等級物品。`);
    }

    const levelSpecClassMatch = trimmed.match(/^(\d+)\s+([A-Za-z' -]+\s+[A-Za-z' -]+)$/);
    if (levelSpecClassMatch) {
      const translatedTail = translateTermSequence(levelSpecClassMatch[2]);
      if (translatedTail) {
        return replaceTrimmed(text, trimmed, `${levelSpecClassMatch[1]} ${translatedTail}`);
      }
    }

    const singleStatValue = trimmed.match(/^(\d+)\s+(Crit|Haste|Mast|Mastery|Vers|Versatility|Primary Stat|Highest Secondary)$/i);
    if (singleStatValue) {
      const statTw = translateStatLabel(singleStatValue[2]);
      if (statTw) {
        return replaceTrimmed(text, trimmed, `${singleStatValue[1]} ${statTw}`);
      }
    }

    // 寶石／食物下拉的屬性說明：「10 Crit / 3 Haste」「22 Haste / 22 Mastery」「18 Sta」。
    // 翻不動就會被探針當成品名，三個等級的寶石全部變成同一個寶石名。
    const statList = translateStatList(trimmed);
    if (statList) {
      return replaceTrimmed(text, trimmed, statList);
    }

    const dualStatValue = trimmed.match(
      /^(\d+)\s+(Crit|Haste|Mast|Mastery|Vers|Versatility)\s*&\s*(\d+)\s+(Crit|Haste|Mast|Mastery|Vers|Versatility)$/i
    );
    if (dualStatValue) {
      const leftTw = translateStatLabel(dualStatValue[2]);
      const rightTw = translateStatLabel(dualStatValue[4]);
      if (leftTw && rightTw) {
        return replaceTrimmed(text, trimmed, `${dualStatValue[1]} ${leftTw} & ${dualStatValue[3]} ${rightTw}`);
      }
    }

    const wontChangeEnchant = trimmed.match(/^Top Gear will not change any (.+) enchants$/i);
    if (wontChangeEnchant) {
      const slotRaw = wontChangeEnchant[1].trim().toLowerCase();
      const slotTw = ENCHANT_SLOT_TW[slotRaw] || wontChangeEnchant[1].trim();
      return replaceTrimmed(text, trimmed, `Top Gear 不會變更任何${slotTw}附魔`);
    }

    const globalSetting = trimmed.match(/^Top Gear will use the global (food|flask|potion) setting$/i);
    if (globalSetting) {
      const settingTw =
        globalSetting[1].toLowerCase() === 'food'
          ? '食物'
          : globalSetting[1].toLowerCase() === 'flask'
            ? '精煉藥劑'
            : '藥水';
      return replaceTrimmed(text, trimmed, `Top Gear 將使用全域${settingTw}設定`);
    }

    return null;
  }

  function shouldSkipElement(el) {
    if (SKIP_TAGS.has(el.tagName)) {
      return true;
    }

    if (el.isContentEditable) {
      return true;
    }

    const className = typeof el.className === 'string' ? el.className : '';
    if (className && SKIP_CLASS_KEYWORDS.some((keyword) => className.includes(keyword))) {
      return true;
    }

    return false;
  }

  function walkTextNodes(root) {
    const rootNode = root instanceof Document ? root.body : root;
    if (!(rootNode instanceof Node)) {
      return;
    }

    // 下面的 acceptNode 只往上查到 root 為止。編輯器自己重繪時，批次的 root 是
    // 編輯器裡的一行，外層的 .cm-editor 在 root 之上 —— root 的祖先也要查。
    for (let el = rootNode.nodeType === 1 ? rootNode : rootNode.parentElement; el; el = el.parentElement) {
      if (shouldSkipElement(el)) {
        return;
      }
    }

    const walker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) {
            return NodeFilter.FILTER_REJECT;
          }

          let current = parent;
          while (current) {
            if (shouldSkipElement(current)) {
              return NodeFilter.FILTER_REJECT;
            }
            if (current === rootNode) {
              break;
            }
            current = current.parentElement;
          }

          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    const updates = [];
    let node = walker.nextNode();
    while (node) {
      const original = node.textContent;
      if (translatedNodeText.get(node) === original) {
        node = walker.nextNode();
        continue;
      }

      const translated = translateText(original);
      if (translated && translated !== original) {
        updates.push({ node, translated });
      }
      node = walker.nextNode();
    }

    for (const { node: targetNode, translated } of updates) {
      targetNode.textContent = translated;
      translatedNodeText.set(targetNode, translated);
    }
  }

  // 一段相鄰的文字節點裡，找出合起來翻得動的那幾個。
  // 譯文寫回該段的第一個節點、其餘清空 —— 節點數量不變，React 之後要更新也
  // 還找得到自己的節點（刪節點會讓它找不到而炸掉）。
  // 「In this sim, fight length varies from 」「240」「 to 」「360」「 seconds.」是 5 個
  const MAX_JOINED_TEXT_NODES = 5;

  function translateTextNodeRun(nodes) {
    for (let size = Math.min(MAX_JOINED_TEXT_NODES, nodes.length); size >= 2; size -= 1) {
      for (let start = 0; start + size <= nodes.length; start += 1) {
        const window = nodes.slice(start, start + size);
        const joined = window.map((node) => node.nodeValue || '').join('');
        if (!joined.trim()) continue;

        const translated = translateText(joined);
        if (!translated || translated === joined) continue;

        window[0].nodeValue = translated;
        for (let index = 1; index < size; index += 1) {
          window[index].nodeValue = '';
        }
        return true;
      }
    }
    return false;
  }

  // 站方把一句話拆成好幾個文字節點 —— React 的 `{n} variation{s} hidden` 會切成
  // "3" / " variation" / "s" / " hidden"，逐節點比對永遠比不到字典，使用者看到的
  // 就是中英夾雜。相鄰的文字節點合起來再查一次字典。
  function translateSplitTextElements(root) {
    const scope = root instanceof Document ? root.body : root;
    if (!(scope instanceof Element)) {
      return;
    }

    const elements = [scope];
    for (const element of scope.querySelectorAll('p,span,div,td,th,li,label,button,a')) {
      elements.push(element);
    }

    for (const element of elements) {
      if (element.childNodes.length < 2) continue;
      if (shouldSkipElement(element)) continue;

      let run = [];
      for (const child of element.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          run.push(child);
          continue;
        }
        if (run.length > 1) translateTextNodeRun(run);
        run = [];
      }
      if (run.length > 1) translateTextNodeRun(run);
    }
  }

  const COMPARE_ROW_SELECTOR = '[data-test="actor-compare-row"]';

  // 簡碼只在比較列裡翻：C、V、M 這種單字母在頁面別處可能是完全不同的東西，
  // 放進 translateText 會波及整站。
  function translateEnchantShortCodes(root) {
    const scope = root instanceof Document ? root.body : root;
    if (!(scope instanceof Element)) {
      return;
    }

    const rows = new Set();
    if (typeof scope.matches === 'function' && scope.matches(COMPARE_ROW_SELECTOR)) rows.add(scope);
    if (typeof scope.closest === 'function') {
      const owner = scope.closest(COMPARE_ROW_SELECTOR);
      if (owner) rows.add(owner);
    }
    for (const row of scope.querySelectorAll(COMPARE_ROW_SELECTOR)) rows.add(row);

    for (const row of rows) {
      for (const leaf of row.querySelectorAll('p,span,div')) {
        if (leaf.childElementCount !== 0) continue;
        const original = (leaf.textContent || '').trim();
        if (!original) continue;
        const translated = translateEnchantShortCode(original);
        if (translated && translated !== original) {
          leaf.textContent = translated;
        }
      }
    }
  }

  function translateAttribute(element, name) {
    const value = element.getAttribute(name);
    if (!value) {
      return false;
    }
    const translated = translateText(value);
    if (translated && translated !== value) {
      element.setAttribute(name, translated);
      return true;
    }
    return false;
  }

  function translateInputValue(element) {
    if (!(element instanceof HTMLInputElement)) {
      return false;
    }
    const type = (element.type || '').toLowerCase();
    if (type !== 'button' && type !== 'submit' && type !== 'reset') {
      return false;
    }
    const value = element.getAttribute('value');
    if (!value) {
      return false;
    }
    const translated = translateText(value);
    if (translated && translated !== value) {
      element.setAttribute('value', translated);
      return true;
    }
    return false;
  }

  function translateElementAttributes(element) {
    let touched = false;
    for (const name of ATTRIBUTE_NAMES) {
      if (translateAttribute(element, name)) {
        touched = true;
      }
    }
    if (translateInputValue(element)) {
      touched = true;
    }
    return touched;
  }

  function translateAttributesInTree(root) {
    if (!(root instanceof Element)) {
      return;
    }

    translateElementAttributes(root);
    const elements = root.querySelectorAll(ATTRIBUTE_SELECTOR);
    for (const element of elements) {
      translateElementAttributes(element);
    }
  }

  function translateDocumentTitle() {
    const title = document.title;
    if (!title) {
      return;
    }

    const translated = translateText(title);
    if (translated && translated !== title) {
      document.title = translated;
      return;
    }

    // 標題是站方用「 - 」串起來的：Top Gear · Great Vault - 角色 - 194,805 DPS - Raidbots
    // 整串比不到字典，逐段翻再接回去。
    let changed = false;
    const segments = title.split(' - ').map((segment) => {
      const segmentTw = translateText(segment);
      if (segmentTw && segmentTw !== segment) {
        changed = true;
        return segmentTw;
      }
      return segment;
    });
    if (changed) {
      document.title = segments.join(' - ');
    }
  }

  // ── 啟動 Wowhead 共用庫與 DOM 監聽 ───────────────────────────────────────
  const whHelper = typeof WowheadTwHelper !== 'undefined'
    ? new WowheadTwHelper({
        enableRenameLinks: true,
        enableTextOnlyRename: true,
        excludedPanelKeywords: ['summary', '總覽', 'bonus roll', '好運符', 'boss summary', 'dungeon summary'],
        onScan: (root) => {
          translateAttributesInTree(root);
          walkTextNodes(root);
          translateSplitTextElements(root);
          translateEnchantShortCodes(root);
          translateDocumentTitle();
        },
        onUrlChange: () => {
          translatedNodeText = new WeakMap();
        },
      })
    : null;

  if (whHelper) {
    whHelper.registerNonItemNames(Object.keys(EXACT_TW));
    // 徽章短碼疊在裝備圖示上，絕不能被 linkify 成物品連結
    whHelper.registerNonItemNames(Object.keys(ITEM_BADGE_TW));
    // 附魔簡碼同樣疊在圖示上（沒有尾數的 Pri、Avoid 不會被函式庫的「單字接數字」
    // 規則擋下來），一併登記成非物品名稱
    whHelper.registerNonItemNames(Object.keys(ENCHANT_SHORT_TW));
    // 字典翻得動的字串都是站台 UI 文字，不是裝備名。純文字改名探針跑在翻譯
    // 之前（flushPendingRoots 的順序），不擋的話「3 variations hidden」這種
    // 帶數字、字典列不完的樣板會先被改寫成該列裝備的名稱，譯文永遠沒機會上。
    whHelper.registerNonItemNameCheck((text) => translateText(text) !== null);
    whHelper.registerDungeonMap(DUNGEON_TW_MAP);
    whHelper.registerGameNameLookup(lookupGameName);
    whHelper.start();
  } else {
    // 獨立 Fallback 監聽器，防止 @require 載入失敗或快取未就緒時翻譯失效
    const fallbackScan = (root) => {
      if (!root) return;
      translateAttributesInTree(root);
      walkTextNodes(root);
      translateSplitTextElements(root);
      translateEnchantShortCodes(root);
      translateDocumentTitle();
    };
    const startFallback = () => {
      fallbackScan(document.body);
      setTimeout(() => fallbackScan(document.body), 300);
      setTimeout(() => fallbackScan(document.body), 1000);
      setTimeout(() => fallbackScan(document.body), 2500);

      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'childList') {
            for (const n of m.addedNodes) {
              if (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) {
                fallbackScan(n.nodeType === Node.ELEMENT_NODE ? n : n.parentElement);
              }
            }
          } else if (m.type === 'characterData') {
            fallbackScan(m.target.parentElement || m.target);
          } else if (m.type === 'attributes') {
            if (m.target instanceof Element) {
              fallbackScan(m.target);
            }
          }
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['aria-label', 'title', 'placeholder', 'value'],
      });
    };

    if (!document.body) {
      document.addEventListener('DOMContentLoaded', startFallback, { once: true });
    } else {
      startFallback();
    }

    const rawPush = history.pushState.bind(history);
    history.pushState = function (...args) {
      const res = rawPush(...args);
      translatedNodeText = new WeakMap();
      setTimeout(() => fallbackScan(document.body), 200);
      return res;
    };
    window.addEventListener('popstate', () => {
      translatedNodeText = new WeakMap();
      setTimeout(() => fallbackScan(document.body), 200);
    });
  }
})();
