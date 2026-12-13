// Closes cookie banners and newsletter popups. Leaves alone anything the visitor opened.
(() => {
  const REJECT_IDS = [
    '#onetrust-reject-all-handler', '#CybotCookiebotDialogBodyButtonDecline', '#didomi-notice-disagree-button',
    '.osano-cm-denyAll', '.cky-btn-reject', '.cmplz-deny', '#truste-consent-required'
  ].join();
  const CANDIDATES = [
    'dialog[open]', '[role="dialog"]', '[role="alertdialog"]', '[aria-modal="true"]',
    ...['modal', 'popup', 'newsletter', 'overlay', 'cookie', 'consent', 'gdpr'].flatMap(w => [`[class*="${w}" i]`, `[id*="${w}" i]`]),
    'body > div'
  ].join();
  const REJECT_TEXT = /^(reject( all)?( cookies)?|decline( all)?( cookies)?|deny( all)?|(use )?(only )?(strictly )?(necessary|essential)( cookies)?( only)?|continue without accepting)$/i;
  const CLOSE_TEXT = /^(×|✕|✖|x|close|no,? thanks?|not now|maybe later|dismiss)$/i;
  const COOKIE = /cookies?\b|consent/i;
  const SIGNUP = /newsletter|subscribe|mailing list|sign ?up (for|to|and)|join our|\d+% off your (first|next)/i;
  const KEEP = 'input[type="password"], input[autocomplete^="cc-"], iframe[src*="stripe"], iframe[src*="paypal"], nav, main';
  const SENSITIVE_PATH = /checkout|cart|log-?in|sign-?in|account|subscribe|newsletter|sign-?up/i;

  let on = false, observer = null, queued = false, lastInput = -1e9;
  const allowed = new WeakSet();

  ['pointerdown', 'keydown'].forEach(type => addEventListener(type, e => {
    if (e.isTrusted) lastInput = performance.now();
  }, true));

  const visible = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' &&
      r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };

  // The floating box an element belongs to, if any
  function floatingRoot(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const p = getComputedStyle(el).position;
      if (p === 'fixed' || p === 'sticky' || el.matches('dialog[open], [aria-modal="true"]')) return el;
    }
    return null;
  }

  function pressable(box, pattern) {
    return [...box.querySelectorAll('button, [role="button"], a, input[type="button"]')].find(b => {
      const link = b.getAttribute('href');
      if (b.tagName === 'A' && link && !link.startsWith('#') && !link.startsWith('javascript:')) return false;
      const label = (b.innerText || b.value || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      return pattern.test(label) && visible(b);
    });
  }

  function unlockScroll() {
    for (const el of [document.documentElement, document.body]) {
      if (getComputedStyle(el).overflowY === 'hidden') {
        el.style.setProperty('overflow', 'auto', 'important');
        el.dataset.cspUnlocked = 'true';
      }
    }
  }

  function hide(el) {
    el.style.setProperty('display', 'none', 'important');
    el.dataset.cspPopup = 'true';
  }

  // Empty full-screen shades left behind after a popup closes
  function hideBackdrops() {
    document.querySelectorAll('body > div, [class*="backdrop" i], [class*="overlay" i]').forEach(el => {
      const r = el.getBoundingClientRect();
      if (getComputedStyle(el).position === 'fixed' && r.width >= innerWidth * .95 && r.height >= innerHeight * .95 &&
          el.innerText.trim().length < 3 && !el.querySelector('input, video, canvas, iframe, img')) hide(el);
    });
  }

  function dismiss(box, button) {
    allowed.add(box);
    if (button) button.click(); else hide(box);
    setTimeout(() => {
      if (!on) return;
      if (button && box.isConnected && visible(box)) hide(box);
      hideBackdrops();
      unlockScroll();
    }, 400);
    chrome.runtime.sendMessage({ action: 'blocked', count: 1 });
  }

  function check(box) {
    if (allowed.has(box) || !visible(box)) return;
    // Shown right after a click or key press: the visitor asked for it
    if (performance.now() - lastInput < 1500) { allowed.add(box); return; }
    if (box.matches(KEEP) || box.querySelector(KEEP)) return;
    const text = box.innerText.trim();
    if (!text || text.length > 5000) return;
    if (COOKIE.test(text)) {
      dismiss(box, box.querySelector(REJECT_IDS) || pressable(box, REJECT_TEXT));
      return;
    }
    const modal = box.matches('dialog, [role="dialog"], [aria-modal="true"], [class*="modal" i], [class*="popup" i], [id*="popup" i]');
    const email = box.querySelector('input[type="email"], input[name*="email" i]');
    if (SIGNUP.test(text) && (modal || email) && !SENSITIVE_PATH.test(location.pathname)) {
      dismiss(box, box.querySelector('[aria-label*="close" i], [class*="close" i]:is(button)') || pressable(box, CLOSE_TEXT));
    }
  }

  function scan() {
    queued = false;
    if (!on || !document.body) return;
    const boxes = new Set();
    document.querySelectorAll(CANDIDATES).forEach(el => {
      const root = floatingRoot(el);
      if (root) boxes.add(root);
    });
    boxes.forEach(check);
  }

  function queue() {
    if (!queued) { queued = true; setTimeout(scan, 300); }
  }

  function apply(value) {
    if (value === on) return;
    on = value;
    observer?.disconnect();
    if (on) {
      observer = new MutationObserver(queue);
      observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'open', 'hidden'] });
      queue();
      addEventListener('load', () => setTimeout(queue, 1000), { once: true });
    } else {
      document.querySelectorAll('[data-csp-popup]').forEach(el => {
        el.style.removeProperty('display');
        delete el.dataset.cspPopup;
      });
      document.querySelectorAll('[data-csp-unlocked]').forEach(el => {
        el.style.removeProperty('overflow');
        delete el.dataset.cspUnlocked;
      });
    }
  }

  function load() {
    chrome.storage.sync.get(['enabled', 'features'], r => apply(r.enabled !== false && r.features?.blockPopups !== false));
  }
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'sync') load(); });
  load();
})();
