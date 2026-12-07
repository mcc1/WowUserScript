// ==UserScript==
// @name         Wowhead 跨站提示繁中化
// @namespace    https://github.com/mcc1/WowUserScript
// @version      0.2.0
// @description  將第三方網站的 Wowhead 魔獸世界浮窗切換為繁中, 並可翻譯連結中的遊戲名稱.
// @match        *://*/*
// @exclude      *://wowhead.com/*
// @exclude      *://*.wowhead.com/*
// @exclude      *://raidbots.com/*
// @exclude      *://www.raidbots.com/*
// @exclude      *://bloodmallet.com/*
// @exclude      https://www.archon.gg/wow
// @exclude      https://www.archon.gg/wow?*
// @exclude      https://www.archon.gg/wow/*
// @exclude      https://keystoneloot.io/en
// @exclude      https://keystoneloot.io/en?*
// @exclude      https://keystoneloot.io/en/*
// @updateURL    https://raw.githubusercontent.com/mcc1/WowUserScript/master/wowhead-tooltip-zh-hant.user.js
// @downloadURL  https://raw.githubusercontent.com/mcc1/WowUserScript/master/wowhead-tooltip-zh-hant.user.js
// @run-at       document-start
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      nether.wowhead.com
// ==/UserScript==

(function () {
  'use strict';

  const WOWHEAD_HOST = /^(?:[a-z0-9-]+\.)*wowhead\.com$/i;
  const LOCALE = /^(?:www|en|ko|fr|de|cn|es|ru|pt|it|tw|mx)$/i;
  const WOW_ENVIRONMENTS = new Set(['live', 'classic', 'tbc', 'wrath', 'wotlk', 'cata', 'mists', 'mop',
    'classicptr', 'classicplus', 'classicplusptr', 'ptr', 'ptr2', 'ptr-2', 'beta']);
  const PREVIEW_ENVIRONMENTS = new Set(['ptr', 'ptr2', 'ptr-2', 'beta']);
  const ENTITY_TYPE = '(achievement|adventure-combatant-ability|affix|azerite-essence(?:-power)?|battle-pet-ability|bfa-champion|building|champion|class|currency|decor|event|faction|follower|hunter-pet|icon|item|item-?set|mission(?:-ability)?|mount|npc|object|order-advancement|outfit|pet-?ability|profession-trait|quest|race|resource|skill|sound|spell|storyline|title|trading-post-activity|transmog-set|zone)';
  const ENTITY_PATH = new RegExp(`^${ENTITY_TYPE}(?:=|/(?:[\\w-]+-)?)(-?\\d+(?:\\.\\d+)?)(?:/|$)`, 'i');
  const ENTITY_PARAM = new RegExp(`(?:^|&)${ENTITY_TYPE}=(-?\\d+(?:\\.\\d+)?)(?:&|$)`, 'i');
  const PREVIEW_SETTING = 'previewOfficialTooltip';
  const NAME_SETTING = 'translateLinkNames';
  let previewEnabled = GM_getValue(PREVIEW_SETTING, false);
  let namesEnabled = GM_getValue(NAME_SETTING, false);
  const menuIds = [];
  let previewLink = null;
  const pendingRestorations = new WeakMap();
  const nameLookups = new Map();
  const renamedNodes = new Map();
  const pendingLinks = new Set();
  const linkSelector = 'a[href]';
  let nameScanTimer;
  let nameObserver;

  function updateMenu() {
    menuIds.splice(0).forEach(id => GM_unregisterMenuCommand(id));
    menuIds.push(GM_registerMenuCommand(previewEnabled ? '關閉測試服的正式服繁中提示' : '開啟測試服的正式服繁中提示', () => {
      previewEnabled = !previewEnabled;
      GM_setValue(PREVIEW_SETTING, previewEnabled);
      restartLinkNames();
      updateMenu();
    }));
    menuIds.push(GM_registerMenuCommand(namesEnabled ? '關閉文章連結名稱繁中化' : '開啟文章連結名稱繁中化', () => {
      namesEnabled = !namesEnabled;
      GM_setValue(NAME_SETTING, namesEnabled);
      restartLinkNames();
      updateMenu();
    }));
  }

  function getLinkEntity(url, options) {
    let environment = 'live';
    let entity;
    if (WOWHEAD_HOST.test(url.hostname)) {
      const hostParts = url.hostname.toLowerCase().split('.').slice(0, -2);
      if (LOCALE.test(hostParts[0])) hostParts.shift();
      environment = hostParts[0] || 'live';
      const pathParts = url.pathname.toLowerCase().slice(1).split('/');
      while (LOCALE.test(pathParts[0]) || WOW_ENVIRONMENTS.has(pathParts[0])) {
        const part = pathParts.shift();
        if (WOW_ENVIRONMENTS.has(part)) environment = part;
      }
      entity = pathParts.join('/').match(ENTITY_PATH) ||
        (pathParts[0] === '' && url.search.slice(1).match(ENTITY_PARAM));
      if (!WOW_ENVIRONMENTS.has(environment)) return null;
    }
    if (!entity || /\bignore-url\b/.test(options)) entity = options.match(ENTITY_PARAM);
    if (!entity) return null;

    const domain = [...new URLSearchParams(url.search).getAll('domain'),
      ...new URLSearchParams(options).getAll('domain')].at(-1);
    if (domain) {
      const parts = domain.toLowerCase().split('.');
      if (LOCALE.test(parts[0])) parts.shift();
      environment = parts[0] || 'live';
    }
    return WOW_ENVIRONMENTS.has(environment) ? { environment, type: entity[1].toLowerCase(), id: entity[2] } : null;
  }

  function getLinkOptions(link) {
    const pending = pendingRestorations.get(link);
    const current = link.getAttribute('data-wowhead');
    const original = pending && current === pending.changed ? pending.original : current;
    return original ?? link.getAttribute('rel') ?? '';
  }

  function getLink(target) {
    return target instanceof Element ? target.closest('a[href], area[href]') : null;
  }

  function getNameTextNode(link) {
    const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    let candidate = null;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || node.parentElement.closest('svg, script, style, [hidden], [aria-hidden="true"]')) continue;
      if (candidate) return null;
      candidate = node;
    }
    return candidate;
  }

  function requestName({ type, id }, environment, locale) {
    const aliases = { 'ptr-2': 'ptr2', wotlk: 'wrath', mop: 'mists' };
    const key = aliases[environment] ?? environment;
    const dataEnv = Object.keys(unsafeWindow.WH?.dataEnvKey ?? {}).find(number => unsafeWindow.WH.dataEnvKey[number] === key);
    if (!dataEnv) return Promise.resolve(null);
    const cacheKey = `${type}/${id}:${dataEnv}:${locale}`;
    if (!nameLookups.has(cacheKey)) {
      nameLookups.set(cacheKey, new Promise(resolve => {
        GM_xmlhttpRequest({
          method: 'GET',
          url: `https://nether.wowhead.com/tooltip/${type}/${id}?dataEnv=${dataEnv}&locale=${locale}`,
          anonymous: true,
          responseType: 'json',
          timeout: 8000,
          onload(response) {
            const name = response.response?.name;
            resolve(response.status === 200 && typeof name === 'string' ? name.trim() : null);
          },
          onerror: () => resolve(null),
          ontimeout: () => resolve(null),
          onabort: () => resolve(null),
        });
      }).catch(() => null));
    }
    return nameLookups.get(cacheKey);
  }

  function normalizeName(name) {
    return name.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'").toLowerCase();
  }

  async function translateLinkName(link, observer) {
    if (!link.isConnected) return;
    const node = getNameTextNode(link);
    if (!node) return;
    const options = getLinkOptions(link);
    const href = link.href;
    const previous = renamedNodes.get(node);
    if (previous && (previous.href !== href || previous.options !== options || previous.translated !== node.data)) {
      renamedNodes.delete(node);
      if (node.data === previous.translated) node.data = previous.original;
    }
    if (link.matches('[data-disable-wowhead-tooltip="true"], [data-wh-rename-link="false"]') ||
        link.dataset.simpleTooltip || !URL.canParse(href, document.baseURI)) return;
    if (/^np\b/.test(options)) return;
    const entity = getLinkEntity(new URL(href, document.baseURI), options);
    if (!entity) return;
    const preview = PREVIEW_ENVIRONMENTS.has(entity.environment);
    if (preview && !previewEnabled) return;
    if (!/[a-z]/i.test(node.data) || /\p{Script=Han}/u.test(node.data)) return;

    const original = node.data;
    const english = await requestName(entity, entity.environment, 0);
    if (!english || normalizeName(original) !== normalizeName(english) || nameObserver !== observer) return;
    const localized = await requestName(entity, preview ? 'live' : entity.environment, 10);
    if (!localized || !/\p{Script=Han}/u.test(localized) || nameObserver !== observer ||
        !link.isConnected || !link.contains(node) || link.href !== href ||
        getLinkOptions(link) !== options || node.data !== original) return;

    const translated = `${original.match(/^\s*/)[0]}${localized}${original.match(/\s*$/)[0]}`;
    renamedNodes.set(node, { original, translated, href, options });
    node.data = translated;
  }

  function queueNameScan(root) {
    const element = root.nodeType === Node.TEXT_NODE ? root.parentElement : root;
    if (!(element instanceof Element)) return;
    const link = element.closest(linkSelector);
    if (link) pendingLinks.add(link);
    else element.querySelectorAll(linkSelector).forEach(candidate => pendingLinks.add(candidate));
    if (!pendingLinks.size || nameScanTimer !== undefined) return;
    nameScanTimer = setTimeout(() => {
      nameScanTimer = undefined;
      for (const node of renamedNodes.keys()) {
        if (!node.isConnected) renamedNodes.delete(node);
      }
      for (const candidate of pendingLinks) void translateLinkName(candidate, nameObserver);
      pendingLinks.clear();
    }, 60);
  }

  function startLinkNames() {
    if (!namesEnabled || nameObserver || !document.body || typeof unsafeWindow.$WowheadPower?.refreshLinks !== 'function') return;
    nameObserver = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'childList') {
          record.addedNodes.forEach(queueNameScan);
          if (record.target instanceof Element && record.target.closest(linkSelector)) queueNameScan(record.target);
        } else {
          queueNameScan(record.target);
        }
      }
    });
    nameObserver.observe(document.body, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href', 'data-wowhead'],
    });
    queueNameScan(document.body);
  }

  function restartLinkNames() {
    nameObserver?.disconnect();
    nameObserver = undefined;
    clearTimeout(nameScanTimer);
    nameScanTimer = undefined;
    pendingLinks.clear();
    for (const [node, { original, translated }] of renamedNodes) {
      if (node.isConnected && node.data === translated) node.data = original;
    }
    renamedNodes.clear();
    startLinkNames();
  }

  function prepareTooltip(event) {
    const link = getLink(event.target);
    if (!link || typeof unsafeWindow.$WowheadPower?.refreshLinks !== 'function' ||
        link.getAttribute('data-disable-wowhead-tooltip') === 'true' ||
        (event.type === 'click' && link.dataset.hasWhTouchEvent !== 'true')) {
      previewLink = null;
      return;
    }

    const pending = pendingRestorations.get(link);
    if (pending && link.getAttribute('data-wowhead') === pending.changed) {
      previewLink = pending.preview ? link : null;
      return;
    }
    const original = link.getAttribute('data-wowhead');
    const options = getLinkOptions(link);
    if (/^np\b/.test(options) || link.dataset.simpleTooltip) {
      previewLink = null;
      return;
    }

    if (!URL.canParse(link.href, document.baseURI)) {
      previewLink = null;
      return;
    }
    const url = new URL(link.href, document.baseURI);
    const environment = getLinkEntity(url, options)?.environment;
    const preview = PREVIEW_ENVIRONMENTS.has(environment);
    previewLink = preview && previewEnabled ? link : null;
    if (!environment || (preview && !previewEnabled)) return;

    const domain = environment === 'live' || preview ? 'tw' : `tw.${environment}`;
    const parameters = options.split('&').filter(part => part && !/^domain=/i.test(part));
    parameters.push(`domain=${domain}`);
    const changed = parameters.join('&');
    if (changed === original) return;

    // 只在這次互動期間改語系, 避免站方預載時用繁中重寫正文.
    const restoration = { changed, original, preview };
    pendingRestorations.set(link, restoration);
    link.setAttribute('data-wowhead', changed);
    setTimeout(() => {
      if (pendingRestorations.get(link) !== restoration) return;
      pendingRestorations.delete(link);
      if (link.getAttribute('data-wowhead') !== changed) return;
      if (original === null) link.removeAttribute('data-wowhead');
      else link.setAttribute('data-wowhead', original);
    }, 0);
  }

  window.addEventListener('mouseover', prepareTooltip, true);
  window.addEventListener('click', prepareTooltip, true);
  document.addEventListener('DOMContentLoaded', startLinkNames, { once: true });
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLScriptElement) startLinkNames();
  }, true);
  document.addEventListener('show', event => {
    const tooltip = event.target;
    if (!previewLink?.isConnected || !(tooltip instanceof Element) ||
        !tooltip.matches('.wowhead-tooltip[data-game="wow"]')) return;

    const content = tooltip.querySelector(':scope > table > tbody > tr > td');
    if (!content || content.querySelector('[data-wowhead-tw-source]')) return;
    const source = document.createElement('div');
    source.dataset.wowheadTwSource = '';
    source.textContent = '正式服繁中 (原連結為測試服)';
    content.append(source);
  }, true);

  updateMenu();
  startLinkNames();
})();
