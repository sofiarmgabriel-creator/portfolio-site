// Toast. Spec: components/toast/README.md
//   import { showToast } from './toast.js';
//   showToast({ message: 'Payment sent', icon: 'check-circle' });
//   showToast({ message: 'Ana removed', action: 'Undo', onAction: () => restore() });
//   showToast({ message: '€250.00 sent to Ana Silva', tone: 'success' });   tone: success | info | warning | error (gets its icon)
// One at a time (a new one replaces the old). Pauses while pointed at or focused.
// How long it stays depends on its length: 50ms per character, between 4 and 7 seconds.
// It stays until closed when it has an action (Undo) or more than 140 characters (pass duration: 0 for that too).
// Where: top right on desktop, top center on phones, always just under the sticky header.
// Screen readers hear it politely, without losing their place.

let region = null, live = null, urgent = null, current = null;
const TONE_ICON = { info: 'info', success: 'check-circle', warning: 'warning', error: 'warning-circle' };

function ensureRegion() {
  if (!region) {
    region = document.createElement('div');
    region.className = 'ds-toast-region';
    // A separate, always-present live region, so the announcement is reliable
    live = document.createElement('div');
    live.className = 'ds-visually-hidden';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    // Warnings and errors interrupt (assertive), like an Alert banner with role="alert"
    urgent = document.createElement('div');
    urgent.className = 'ds-visually-hidden';
    urgent.setAttribute('role', 'alert');
    document.body.append(region, live, urgent);
  }
  return region;
}

// Reading time: 50ms per character, at least 4s (time to notice it) and at most 7s
export const toastDuration = (message = '', action) => (action || message.length > 140 ? 0 : Math.min(7000, Math.max(4000, message.length * 50)));

// Sit just under a sticky or fixed header, so the toast never covers Back, the profile or the menu
function placeUnderHeader() {
  let top = 0;
  for (const h of document.querySelectorAll('.ds-header, [data-toast-below]')) {
    const pos = getComputedStyle(h).position;
    if (pos !== 'sticky' && pos !== 'fixed') continue;
    const r = h.getBoundingClientRect();
    if (r.top <= 1 && r.bottom > top) top = r.bottom;
  }
  region.style.setProperty('--toast-top', `${Math.round(top)}px`);
}

export function hideToast(toast = current) {
  if (!toast || toast.dataset.leaving !== undefined) return;
  clearTimeout(toast._timer);
  toast.dataset.leaving = '';
  const done = () => { toast.remove(); if (current === toast) current = null; };
  toast.addEventListener('animationend', done, { once: true });
  setTimeout(done, 900); // in case animations are off
}

export function showToast({ message, icon, tone, action, onAction, duration } = {}) {
  ensureRegion();
  if (current) { clearTimeout(current._timer); current.remove(); }
  const t = document.createElement('div');
  t.className = 'ds-toast';
  if (TONE_ICON[tone]) { t.dataset.tone = tone; icon = icon || TONE_ICON[tone]; }
  t.innerHTML = `${icon ? `<span class="ds-icon" data-icon="${icon}" aria-hidden="true"></span>` : ''}<p class="ds-toast__message"></p>${
    action ? '<button class="ds-toast__action" type="button"></button>' : ''}<button class="ds-toast__close" type="button" aria-label="Close"><span class="ds-icon" data-icon="x" aria-hidden="true"></span></button>`;
  t.querySelector('.ds-toast__message').textContent = message;
  if (action) {
    const b = t.querySelector('.ds-toast__action');
    b.textContent = action;
    b.addEventListener('click', () => { onAction?.(); hideToast(t); });
  }
  t.querySelector('.ds-toast__close').addEventListener('click', () => hideToast(t));
  placeUnderHeader();
  region.append(t);
  current = t;
  const out = tone === 'warning' || tone === 'error' ? urgent : live;
  live.textContent = ''; urgent.textContent = '';
  setTimeout(() => { out.textContent = action ? `${message}. ${action} available.` : message; }, 50);

  const ms = duration ?? toastDuration(message, action);
  const start = () => { clearTimeout(t._timer); if (ms > 0) t._timer = setTimeout(() => hideToast(t), ms); };
  const pause = () => clearTimeout(t._timer);
  t.addEventListener('pointerenter', pause);
  t.addEventListener('pointerleave', () => { if (!t.contains(document.activeElement)) start(); });
  t.addEventListener('focusin', pause);
  t.addEventListener('focusout', (e) => { if (!t.contains(e.relatedTarget)) start(); });
  start();
  return t;
}
