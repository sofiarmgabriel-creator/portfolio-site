// Tabs behavior. Spec: components/tabs/README.md
// - The indicator flows to the new tab like liquid: it stretches to reach it, then lets go of the old one.
// - Keyboard: ← → move between tabs and show them, Home / End jump. Only the current tab is in the Tab order.
// - Each tab shows its panel (aria-controls) and hides the others; a "change" event says which tab is on.
// Usage: <script type="module" src="tabs.js"></script>

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const liquid = () => getComputedStyle(document.documentElement).getPropertyValue('--easing-liquid').trim() || 'cubic-bezier(0.32, 0.72, 0, 1)';

function box(list, tab) {
  // The indicator spans the whole tab, the same width as its hover area
  return { left: tab.offsetLeft, width: tab.offsetWidth };
}

function moveIndicator(list, tab, animate) {
  const ind = list.querySelector('.ds-tabs__indicator');
  const to = box(list, tab);
  const from = { left: parseFloat(ind.style.left) || to.left, width: parseFloat(ind.style.width) || to.width };
  ind.style.left = `${to.left}px`;
  ind.style.width = `${to.width}px`;
  if (!animate || reduced() || (from.left === to.left && from.width === to.width)) return;
  const l = Math.min(from.left, to.left), r = Math.max(from.left + from.width, to.left + to.width);
  ind.getAnimations().forEach((a) => a.cancel());
  ind.animate([
    { left: `${from.left}px`, width: `${from.width}px` },
    { left: `${l}px`, width: `${r - l}px`, offset: 0.45 },   // stretched across both tabs
    { left: `${to.left}px`, width: `${to.width}px` },
  ], { duration: 400, easing: liquid() });
}

export function selectTab(tab, { focus = false, animate = true } = {}) {
  const list = tab.closest('[role="tablist"]');
  list.querySelectorAll('[role="tab"]').forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls'));
    if (panel) panel.hidden = !on;
  });
  if (focus) tab.focus();
  tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  moveIndicator(list, tab, animate);
  list.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { tab, id: tab.id } }));
}

export function enhanceTabs(root = document) {
  root.querySelectorAll('.ds-tabs[role="tablist"]').forEach((list) => {
    if (list.dataset.dsReady) return;
    list.dataset.dsReady = '';
    if (!list.querySelector('.ds-tabs__indicator')) list.insertAdjacentHTML('beforeend', '<span class="ds-tabs__indicator" aria-hidden="true"></span>');
    const tabs = () => [...list.querySelectorAll('[role="tab"]:not(:disabled)')];
    const current = () => list.querySelector('[role="tab"][aria-selected="true"]') || tabs()[0];
    tabs().forEach((t) => { t.tabIndex = t === current() ? 0 : -1; const p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = t !== current(); });
    requestAnimationFrame(() => moveIndicator(list, current(), false));
    list.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t && !t.disabled) selectTab(t); });
    list.addEventListener('keydown', (e) => {
      const all = tabs(), i = all.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: all[(i + 1) % all.length], ArrowLeft: all[(i - 1 + all.length) % all.length], Home: all[0], End: all[all.length - 1] }[e.key];
      if (next) { e.preventDefault(); selectTab(next, { focus: true }); }
    });
    new ResizeObserver(() => moveIndicator(list, current(), false)).observe(list);
    document.fonts?.ready.then(() => moveIndicator(list, current(), false));
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceTabs());
  else enhanceTabs();
}
