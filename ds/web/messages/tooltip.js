// Tooltip behavior. Spec: components/tooltip/README.md
// Any element with data-tooltip gets one: after 500ms of pointing, immediately on keyboard focus, hidden with Esc.
// Pointing at the bubble keeps it open (WCAG 1.4.13). On touch screens a long-press shows it for 1.5s.
// Usage: <script type="module" src="tooltip.js"></script> (works for elements added later too).

const SHOW_DELAY = 500;
let tip = null, current = null, showTimer = 0, hideTimer = 0, warm = false, warmTimer = 0;

function bubble() {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'ds-tooltip';
    tip.id = 'ds-tooltip';
    tip.hidden = true;
    tip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    tip.addEventListener('pointerleave', () => hide(150));
    document.body.append(tip);
  }
  return tip;
}

const textOf = (el) => el.getAttribute('data-tooltip') || el.getAttribute('aria-label') || '';

function place(el) {
  const t = bubble(), r = el.getBoundingClientRect(), gap = 8;
  t.style.left = '0px'; t.style.top = '0px';
  const w = t.offsetWidth, h = t.offsetHeight;
  const above = r.top - gap - h >= 4;
  t.dataset.side = above ? 'top' : 'bottom';
  t.style.top = `${above ? r.top - gap - h : r.bottom + gap}px`;
  t.style.left = `${Math.min(Math.max(4, r.left + r.width / 2 - w / 2), window.innerWidth - w - 4)}px`;
}

function show(el) {
  clearTimeout(showTimer); clearTimeout(hideTimer);
  const text = textOf(el);
  if (!text) return;
  const t = bubble();
  current = el;
  t.textContent = text;
  // Only extra information is linked for screen readers; a name the element already has isn't read twice
  if (el.getAttribute('data-tooltip') && el.getAttribute('data-tooltip') !== el.getAttribute('aria-label')) {
    t.setAttribute('role', 'tooltip'); t.removeAttribute('aria-hidden');
    const ids = new Set((el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)); ids.add(t.id);
    el.setAttribute('aria-describedby', [...ids].join(' '));
  } else { t.removeAttribute('role'); t.setAttribute('aria-hidden', 'true'); }
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  place(el);
  warm = true; clearTimeout(warmTimer);
}

function hide(delay = 0) {
  clearTimeout(showTimer);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (tip) tip.hidden = true;
    if (current?.getAttribute('aria-describedby')) {
      const ids = current.getAttribute('aria-describedby').split(/\s+/).filter((i) => i !== 'ds-tooltip');
      if (ids.length) current.setAttribute('aria-describedby', ids.join(' ')); else current.removeAttribute('aria-describedby');
    }
    current = null;
    warmTimer = setTimeout(() => { warm = false; }, 400); // moving to a nearby tooltip soon after shows it at once
  }, delay);
}

const target = (e) => e.target.closest?.('[data-tooltip]');

if (typeof document !== 'undefined') {
  document.addEventListener('pointerover', (e) => {
    const el = target(e);
    if (!el || e.pointerType === 'touch' || el === current) return;
    clearTimeout(showTimer); clearTimeout(hideTimer);
    showTimer = setTimeout(() => show(el), warm ? 0 : SHOW_DELAY);
  });
  document.addEventListener('pointerout', (e) => {
    const el = target(e);
    if (!el || el.contains(e.relatedTarget) || tip?.contains(e.relatedTarget)) return;
    hide(150);
  });
  document.addEventListener('focusin', (e) => { const el = target(e); if (el && el.matches(':focus-visible')) show(el); });
  document.addEventListener('focusout', (e) => { if (target(e)) hide(0); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) hide(0); });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && current) hide(0); });
  // Touch: a long-press shows it for a moment
  let press = 0;
  document.addEventListener('touchstart', (e) => {
    const el = target(e); if (!el) return;
    press = setTimeout(() => { show(el); hide(1500); }, 500);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => document.addEventListener(ev, () => clearTimeout(press), { passive: true }));
  window.addEventListener('scroll', () => current && hide(0), true);
}
