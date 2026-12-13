// Clean Search Pro - Content Script v2
// Search engine filtering + ad blocking

const ENGINE = (() => {
  const h = location.hostname, search = location.pathname.startsWith('/search');
  if (/(^|\.)google\.[a-z.]+$/.test(h) && search) return 'google';
  if (/(^|\.)bing\.com$/.test(h) && search) return 'bing';
  if (h === 'search.yahoo.com') return 'yahoo';
  if (/(^|\.)duckduckgo\.com$/.test(h)) return 'ddg';
  return 'other';
})();

// Ad slots hidden on every site
const SITE_ADS = [
  'ins.adsbygoogle', '[id^="google_ads_iframe"]', '[id^="div-gpt-ad"]',
  'iframe[src*="safeframe.googlesyndication"]', 'iframe[src*="amazon-adsystem"]',
  '.adunitwrapper', '.adhesion_wrapper', '.mv-ad-box', '.mv-outstream-container',
  '#universalPlayer_wrapper', '[id^="taboola-"]', '.OUTBRAIN'
];

// ─── SELECTOR MAPS ───────────────────────────────────────────────────────────

const SELECTORS = {
  google: {
    aiOverview:       ['.M8OgIe', '.YzccDd', '[data-initq]', 'div[jscontroller="MF7rlf"]', '.cUnQKe', '.ox4aPc', '.gy3krd'],
    sponsoredAds:     ['.uEierd', '.commercial-unit-desktop-top', '.commercial-unit-desktop-rhs', '[data-text-ad]', '.ads-ad', '.cu-container', '#tads', '#tadsb', '#bottomads'],
  },
  bing: {
    aiOverview:       ['#b_sydCR', '.b_ans.b_mop', '#cib-action-bar-main', '.cib-chat-turn'],
    sponsoredAds:     ['.b_ad', '#b_results .b_adBottom'],
  },
  yahoo: {
    aiOverview:       ['.Wow', '[data-wf="aiassist"]'],
    sponsoredAds:     ['#main .Ads', '.AdvertisingModule'],
  },
  ddg: {
    aiOverview:       ['[data-area="answer"]', '.ai-results-container'],
    sponsoredAds:     ['.result--ad', '.badge--ad'],
  },
  other: {}
};

// ─── STATE ────────────────────────────────────────────────────────────────────

let settings = {
  enabled: true,
  features: { blockAiOverview: true, blockSponsoredAds: true }
};

let blockedCount = 0;
let injectedStyle = null;
let mainObserver = null;

// ─── SEARCH ENGINE BLOCKING (unchanged) ──────────────────────────────────────

function buildCSS() {
  const s = SELECTORS[ENGINE] || {};
  let rules = [];
  const { features } = settings;

  if (features.blockAiOverview && s.aiOverview) rules.push(...s.aiOverview);
  if (features.blockSponsoredAds && s.sponsoredAds) rules.push(...s.sponsoredAds);
  if (features.blockSponsoredAds) rules.push(...SITE_ADS);

  if (rules.length === 0) return '';
  return rules.map(r => r + ' { display: none !important; }').join('\n');
}

function injectCSS() {
  removeCSS();
  const css = buildCSS();
  if (!css) return;
  injectedStyle = document.createElement('style');
  injectedStyle.id = 'csp-blocker-style';
  injectedStyle.textContent = css;
  (document.head || document.documentElement).appendChild(injectedStyle);
}

function removeCSS() {
  injectedStyle?.remove(); injectedStyle = null;
  document.getElementById('csp-blocker-style')?.remove();
}

function scanAndHide() {
  if (!settings.enabled) return;
  const s = SELECTORS[ENGINE] || {};
  const { features } = settings;
  let newBlocks = 0;

  function hideGroup(selectors) {
    selectors?.forEach(sel => {
      try {
        document.querySelectorAll(sel).forEach(el => {
          if (!el.dataset.cspHidden) {
            el.style.setProperty('display', 'none', 'important');
            el.dataset.cspHidden = 'true';
            newBlocks++;
          }
        });
      } catch(e) {}
    });
  }

  if (features.blockAiOverview && ENGINE !== 'other') {
    hideGroup(s.aiOverview);
    // text-based detection
    document.querySelectorAll('h2, h3, [role="heading"]').forEach(el => {
      const txt = el.textContent.trim();
      if (['AI Overview','AI-generated content','Generative AI is experimental'].includes(txt)) {
        let p = el.parentElement, d = 0;
        while (p && d < 8) {
          if (p.offsetHeight > 80 && !p.dataset.cspHidden) {
            p.style.setProperty('display', 'none', 'important');
            p.dataset.cspHidden = 'true';
            newBlocks++;
            break;
          }
          p = p.parentElement; d++;
        }
      }
    });
  }
  if (features.blockSponsoredAds) {
    hideGroup(s.sponsoredAds);
    hideGroup(SITE_ADS);
  }

  if (newBlocks > 0) {
    blockedCount += newBlocks;
    chrome.runtime.sendMessage({ action: 'blocked', count: newBlocks });
  }
}

function restoreAll() {
  document.querySelectorAll('[data-csp-hidden="true"]').forEach(el => {
    el.style.removeProperty('display');
    delete el.dataset.cspHidden;
  });
  removeCSS();
}

// ─── OBSERVERS ────────────────────────────────────────────────────────────────

function startObservers() {
  if (mainObserver) mainObserver.disconnect();
  let queued = false;
  const run = () => {
    queued = false;
    if (!settings.enabled) return;
    scanAndHide();
  };
  mainObserver = new MutationObserver(() => {
    if (!queued) { queued = true; setTimeout(run, 250); }
  });
  mainObserver.observe(document.documentElement, { childList: true, subtree: true });
}

function stopObservers() {
  mainObserver?.disconnect(); mainObserver = null;
}

// ─── INIT ─────────────────────────────────────────────────────────────────────

function applySettings() {
  if (settings.enabled) {
    injectCSS();
    scanAndHide();
    startObservers();
  } else {
    stopObservers();
    restoreAll();
  }
}

chrome.storage.sync.get(['enabled', 'features'], (result) => {
  settings.enabled  = result.enabled !== false;
  if (result.features) settings.features = { ...settings.features, ...result.features };
  applySettings();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateSettings') {
    settings = { ...settings, ...message.settings };
    if (message.settings.features) settings.features = { ...settings.features, ...message.settings.features };
    applySettings();
    sendResponse({ success: true, engine: ENGINE });
  }
  if (message.action === 'getStatus') {
    sendResponse({ enabled: settings.enabled, engine: ENGINE, blockedCount });
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (settings.enabled) scanAndHide();
  });
} else {
  if (settings.enabled) scanAndHide();
}
