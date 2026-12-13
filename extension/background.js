// Background Service Worker - Clean Search Pro v2

async function updateBadge(tabId) {
  const result = await chrome.storage.local.get(['sessionBlocks']);
  const count = result.sessionBlocks || 0;
  const display = count > 99 ? '99+' : count > 0 ? String(count) : '';
  try {
    chrome.action.setBadgeText({ text: display, tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#ff4444', tabId });
  } catch(e) {}
}

// Network-level ad blocking follows the two popup switches
function syncRules() {
  chrome.storage.sync.get(['enabled', 'features'], (r) => {
    const on = r.enabled !== false && r.features?.blockSponsoredAds !== false;
    chrome.declarativeNetRequest.updateEnabledRulesets(
      on ? { enableRulesetIds: ['ads'] } : { disableRulesetIds: ['ads'] });
  });
}
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'sync') syncRules(); });
syncRules();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'blocked') {
    chrome.storage.local.get(['sessionBlocks', 'totalBlocks'], (result) => {
      const sessionBlocks = (result.sessionBlocks || 0) + message.count;
      const totalBlocks   = (result.totalBlocks   || 0) + message.count;
      chrome.storage.local.set({ sessionBlocks, totalBlocks });
      if (sender.tab?.id) updateBadge(sender.tab.id);
    });
  }
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.set({ sessionBlocks: 0 });
});
