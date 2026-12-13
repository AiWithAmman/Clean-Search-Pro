const state = { enabled: true, features: { blockAiOverview: true, blockSponsoredAds: true, blockPopups: true } };
const $ = id => document.getElementById(id);

function render() {
  $('master-toggle').checked = state.enabled;
  $('master-label').textContent = state.enabled ? 'ON' : 'OFF';
  $('status-dot').className = 'status-dot' + (state.enabled ? '' : ' off');
  document.body.classList.toggle('is-disabled', !state.enabled);
  document.querySelectorAll('input[data-key]').forEach(i => i.checked = state.features[i.dataset.key]);
}

function withTab(fn) {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => { if (tabs[0]) fn(tabs[0]); });
}

function save() {
  chrome.storage.sync.set({ enabled: state.enabled, features: state.features });
  withTab(tab => chrome.tabs.sendMessage(tab.id, { action: 'updateSettings', settings: state }, () => {
    $('reload-note').classList.toggle('show', !!chrome.runtime.lastError);
  }));
}

function loadStats() {
  chrome.storage.local.get(['sessionBlocks', 'totalBlocks'], r => {
    const total = r.totalBlocks || 0;
    $('session-count').textContent = r.sessionBlocks || 0;
    $('total-count').textContent = total >= 1000 ? (total / 1000).toFixed(1) + 'k' : total;
  });
}

function reloadTab() {
  withTab(tab => { chrome.tabs.reload(tab.id); window.close(); });
}

$('master-toggle').addEventListener('change', e => { state.enabled = e.target.checked; render(); save(); });
document.querySelectorAll('input[data-key]').forEach(i => i.addEventListener('change', () => {
  state.features[i.dataset.key] = i.checked;
  save();
}));
$('reload-btn').addEventListener('click', reloadTab);
$('reload-link').addEventListener('click', reloadTab);

chrome.storage.sync.get(['enabled', 'features'], r => {
  if (r.enabled !== undefined) state.enabled = r.enabled;
  for (const k in state.features) if (r.features?.[k] !== undefined) state.features[k] = r.features[k];
  render();
  withTab(tab => { if (tab.url) $('engine-label').textContent = new URL(tab.url).hostname.replace(/^www\./, ''); });
  loadStats();
  setInterval(loadStats, 1500);
});
