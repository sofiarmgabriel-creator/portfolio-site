// Select and Menu behavior (shared dropdown panel). Specs: components/select/README.md, components/menu/README.md
// - Desktop: the panel opens under its trigger (or above when there's no room) and scrolls if long.
// - Phones (under 600px): it becomes a bottom sheet with a scrim.
// - Keyboard as people expect from a select / a menu: arrows, Home/End, typing a letter, Enter, Esc, Tab.
// Usage: <script type="module" src="popover.js"></script>. A Select fires a "change" event with detail.value;
// a menu item fires a normal "click".

const isSheet = () => matchMedia('(max-width: 599px)').matches;
let open = null; // { trigger, panel, kind, items, active, close }
let scrim = null;

function getScrim() {
  if (!scrim) {
    scrim = document.createElement('div');
    scrim.className = 'ds-scrim';
    scrim.hidden = true;
    scrim.addEventListener('click', () => open?.close(true));
    document.body.append(scrim);
  }
  return scrim;
}

function place(trigger, panel, { matchWidth }) {
  panel.removeAttribute('data-sheet');
  if (isSheet()) { panel.setAttribute('data-sheet', ''); panel.style.cssText = ''; return; }
  const r = trigger.getBoundingClientRect();
  const gap = 6;
  panel.style.minWidth = matchWidth ? `${Math.max(200, r.width)}px` : '';
  panel.style.left = '0px'; panel.style.top = '0px';
  const ph = panel.offsetHeight, pw = panel.offsetWidth;
  const below = window.innerHeight - r.bottom - gap, above = r.top - gap;
  const up = ph > below && above > below;
  panel.dataset.side = up ? 'top' : 'bottom';
  panel.style.top = `${up ? Math.max(8, r.top - gap - ph) : r.bottom + gap}px`;
  // Edge alignment, never in between: the panel lines up with the trigger's left edge (start),
  // or with its right edge (end) when data-align="end" is set or the start doesn't fit.
  const startFits = r.left + pw <= window.innerWidth - 8, endFits = r.right - pw >= 8;
  const end = panel.dataset.align === 'end' ? endFits || !startFits : !startFits && endFits;
  panel.dataset.edge = end ? 'end' : 'start';
  const x = end ? r.right - pw : r.left;
  panel.style.left = `${Math.min(Math.max(8, x), window.innerWidth - pw - 8)}px`;   // only a panel wider than the screen gets nudged
}

const enabled = (items) => items.filter((i) => i.getAttribute('aria-disabled') !== 'true' && !i.disabled);
const label = (i) => (i.querySelector('.ds-option__label')?.textContent || i.textContent).trim().toLowerCase();

function openPanel(trigger, panel, kind, startAt) {
  open?.close(false);
  const items = [...panel.querySelectorAll('.ds-option')];
  const state = { trigger, panel, kind, items, active: -1 };
  const setActive = (i) => {
    items.forEach((x) => x.removeAttribute('data-active'));
    state.active = i;
    const el = items[i];
    if (!el) return;
    if (kind === 'select') { el.setAttribute('data-active', ''); trigger.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
    else el.focus();
  };
  state.setActive = setActive;
  state.close = (restoreFocus) => {
    if (panel.matches?.(':popover-open')) panel.hidePopover();
    panel.hidden = true;
    panel.removeAttribute('data-open');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    getScrim().hidden = true;
    document.removeEventListener('pointerdown', outside, true);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);
    if (open === state) open = null;
    if (restoreFocus) trigger.focus();
  };
  const outside = (e) => { if (!panel.contains(e.target) && !trigger.contains(e.target) && e.target !== scrim) state.close(false); };
  const reposition = () => { if (!isSheet()) place(trigger, panel, { matchWidth: kind === 'select' }); };

  panel.hidden = false;
  // Open in the browser's top layer, so no container (a card with overflow or a glass blur) can clip or trap it
  if (panel.showPopover) { if (!panel.hasAttribute('popover')) panel.setAttribute('popover', 'manual'); panel.showPopover(); }
  place(trigger, panel, { matchWidth: kind === 'select' });
  panel.setAttribute('data-open', '');
  trigger.setAttribute('aria-expanded', 'true');
  if (panel.hasAttribute('data-sheet')) getScrim().hidden = false;
  document.addEventListener('pointerdown', outside, true);
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, true);
  open = state;

  const usable = enabled(items);
  const selected = items.findIndex((i) => i.getAttribute('aria-selected') === 'true');
  const first = items.indexOf(usable[0]), last = items.indexOf(usable[usable.length - 1]);
  setActive(startAt === 'last' ? last : selected >= 0 ? selected : first);
}

function move(delta, to) {
  const { items, active, setActive } = open;
  const usable = enabled(items);
  if (!usable.length) return;
  if (to === 'first') return setActive(items.indexOf(usable[0]));
  if (to === 'last') return setActive(items.indexOf(usable[usable.length - 1]));
  const pos = usable.indexOf(items[active]);
  setActive(items.indexOf(usable[(pos + delta + usable.length) % usable.length]));
}

let typed = '', typedTimer = 0;
function typeahead(ch) {
  clearTimeout(typedTimer);
  typed += ch.toLowerCase();
  typedTimer = setTimeout(() => { typed = ''; }, 600);
  const usable = enabled(open.items);
  const start = usable.indexOf(open.items[open.active]);
  const order = [...usable.slice(start + 1), ...usable.slice(0, start + 1)];
  const hit = order.find((i) => label(i).startsWith(typed)) || (typed.length === 1 ? null : order.find((i) => label(i).startsWith(typed[0])));
  if (hit) open.setActive(open.items.indexOf(hit));
}

/* ---------- Select ---------- */
function choose(trigger, panel, item) {
  const items = [...panel.querySelectorAll('.ds-option')];
  items.forEach((i) => i.setAttribute('aria-selected', String(i === item)));
  const value = trigger.querySelector('.ds-select__value');
  value.textContent = item.querySelector('.ds-option__label')?.textContent || item.textContent.trim();
  value.removeAttribute('data-placeholder');
  const hidden = trigger.parentElement.querySelector(`input[type="hidden"][data-for="${trigger.id}"]`) || trigger.parentElement.querySelector('input[type="hidden"]');
  if (hidden) hidden.value = item.dataset.value ?? '';
  trigger.removeAttribute('aria-invalid');
  trigger.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: item.dataset.value } }));
  trigger.closest('.ds-field')?.dispatchEvent(new Event('input', { bubbles: true })); // lets Form field clear an error
}

let uid = 0;
export function enhanceSelect(trigger) {
  if (trigger.dataset.dsReady) return;
  trigger.dataset.dsReady = '';
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  if (!panel) return;
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  panel.querySelectorAll('.ds-option').forEach((o) => {
    o.id ||= `ds-opt-${++uid}`;
    if (!o.querySelector('.ds-option__check')) o.insertAdjacentHTML('beforeend', '<span class="ds-icon ds-option__check" data-icon="check" aria-hidden="true"></span>');
    if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
  });
  // Sheet title on phones = the field's label
  if (!panel.querySelector('.ds-popover__title')) {
    const lab = document.getElementById((trigger.getAttribute('aria-labelledby') || '').split(' ')[0]);
    if (lab) panel.insertAdjacentHTML('afterbegin', `<li class="ds-popover__title" role="presentation">${lab.textContent}</li>`);
  }
  const isOpen = () => open?.panel === panel;
  trigger.addEventListener('click', () => (isOpen() ? open.close(true) : openPanel(trigger, panel, 'select')));
  trigger.addEventListener('keydown', (e) => {
    if (!isOpen()) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openPanel(trigger, panel, 'select'); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0, 'first'); }
    else if (e.key === 'End') { e.preventDefault(); move(0, 'last'); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const it = open.items[open.active]; if (it) choose(trigger, panel, it); open.close(true); }
    else if (e.key === 'Escape') { e.preventDefault(); open.close(true); }
    else if (e.key === 'Tab') open.close(false);
    else if (e.key.length === 1) typeahead(e.key);
  });
  panel.addEventListener('click', (e) => {
    const it = e.target.closest('.ds-option');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    choose(trigger, panel, it);
    open?.close(true);
  });
  panel.addEventListener('pointermove', (e) => { const it = e.target.closest('.ds-option'); if (it && isOpen() && enabled([it]).length) open.setActive(open.items.indexOf(it)); });
}

/* ---------- Menu ---------- */
export function enhanceMenu(trigger) {
  if (trigger.dataset.dsMenuReady) return;
  trigger.dataset.dsMenuReady = '';
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  if (!panel) return;
  trigger.setAttribute('aria-expanded', 'false');
  panel.querySelectorAll('.ds-option').forEach((o) => { o.tabIndex = -1; });
  const title = trigger.getAttribute('aria-label') || trigger.textContent.trim();
  if (!panel.querySelector('.ds-popover__title')) panel.insertAdjacentHTML('afterbegin', `<div class="ds-popover__title" role="presentation">${title}</div>`);
  const isOpen = () => open?.panel === panel;
  trigger.addEventListener('click', () => (isOpen() ? open.close(true) : openPanel(trigger, panel, 'menu')));
  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openPanel(trigger, panel, 'menu', e.key === 'ArrowUp' ? 'last' : 'first'); }
  });
  panel.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0, 'first'); }
    else if (e.key === 'End') { e.preventDefault(); move(0, 'last'); }
    else if (e.key === 'Escape') { e.preventDefault(); open.close(true); }
    else if (e.key === 'Tab') { e.preventDefault(); open.close(true); }
    else if (e.key.length === 1 && e.key !== ' ') typeahead(e.key);
  });
  panel.addEventListener('click', (e) => {
    const it = e.target.closest('.ds-option');
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    if (it.getAttribute('role') === 'menuitemradio') {
      const group = it.closest('[role="group"]') || panel;
      group.querySelectorAll('[role="menuitemradio"]').forEach((r) => r.setAttribute('aria-checked', String(r === it)));
    }
    open?.close(true);
  });
  panel.addEventListener('pointermove', (e) => { const it = e.target.closest('.ds-option'); if (it && isOpen() && enabled([it]).length && document.activeElement !== it) open.setActive(open.items.indexOf(it)); });
}

export function enhancePopovers(root = document) {
  root.querySelectorAll('.ds-select[aria-controls]').forEach(enhanceSelect);
  root.querySelectorAll('[aria-haspopup="menu"][aria-controls]').forEach(enhanceMenu);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhancePopovers());
  else enhancePopovers();
}
