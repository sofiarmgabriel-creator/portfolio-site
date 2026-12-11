// Search behavior. Spec: components/search/README.md
// Every .ds-search gets a ✕ clear button (shown when there's text), Esc to clear, and the ⌘K / Ctrl K shortcut
// when it has data-shortcut. For suggestions, call attachSearch():
//
//   import { attachSearch } from './search.js';
//   attachSearch(el, {
//     suggest: (q) => people.filter(…).map((p) => ({ label: p.name, hint: p.iban, icon: 'user', value: p.id })),  // can return a Promise
//     recent: ['Ana Silva', 'Lisbon Metro'],        // shown when the field is empty
//     onSelect: (item) => { … },
//     emptyText: (q) => `No one called "${q}". Try the last 4 digits of the IBAN.`,
//   });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = (name, cls = 'ds-icon') => `<span class="${cls}" data-icon="${name}" aria-hidden="true"></span>`;
let uid = 0;

function setup(search) {
  if (search.dataset.dsReady) return search._ds;
  search.dataset.dsReady = '';
  const box = search.querySelector('.ds-input');
  const input = search.querySelector('input');
  const id = (input.id ||= `ds-search-${++uid}`);
  box.insertAdjacentHTML('beforeend',
    `<span class="ds-spinner ds-search__spinner" data-size="sm" aria-hidden="true" hidden></span>` +
    `<button class="ds-button ds-icon-button ds-search__clear" data-variant="ghost" data-size="sm" type="button" aria-label="Clear search" hidden>${icon('x', 'ds-icon ds-button__icon')}</button>`);
  if (search.hasAttribute('data-shortcut')) {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    box.insertAdjacentHTML('beforeend', `<kbd class="ds-search__key" aria-hidden="true">${mac ? '⌘K' : 'Ctrl K'}</kbd>`);
    input.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
    document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.focus(); input.select(); } });
  }
  const live = document.createElement('span');
  live.className = 'ds-visually-hidden';
  live.setAttribute('aria-live', 'polite');
  search.append(live);
  const clear = box.querySelector('.ds-search__clear');
  const key = box.querySelector('.ds-search__key');
  const sync = () => { clear.hidden = !input.value; if (key) key.hidden = !!input.value || document.activeElement === input; };
  input.addEventListener('input', sync);
  input.addEventListener('focus', sync);
  input.addEventListener('blur', sync);
  clear.addEventListener('click', () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !search._ds?.isOpen?.() && input.value) { e.preventDefault(); clear.click(); }
  });
  sync();
  search._ds = { input, live, spinner: box.querySelector('.ds-search__spinner') };
  return search._ds;
}

export function enhanceSearch(root = document) { root.querySelectorAll('.ds-search').forEach(setup); }

export function attachSearch(search, { suggest, recent = [], onSelect, emptyText, max = 8 } = {}) {
  const ds = setup(search);
  const { input, live, spinner } = ds;
  const panel = document.createElement('ul');
  panel.className = 'ds-popover';
  panel.id = `${input.id}-list`;
  panel.setAttribute('role', 'listbox');
  panel.setAttribute('aria-label', input.getAttribute('aria-label') || 'Suggestions');
  panel.hidden = true;
  search.append(panel);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', panel.id);
  input.setAttribute('aria-expanded', 'false');
  let items = [], active = -1, token = 0, spinTimer = 0, quiet = false;

  const close = () => { panel.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  ds.isOpen = () => !panel.hidden;
  const highlight = (label, q) => {
    const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
    return i < 0 ? esc(label) : `${esc(label.slice(0, i))}<mark class="ds-search__match">${esc(label.slice(i, i + q.length))}</mark>${esc(label.slice(i + q.length))}`;
  };
  const setActive = (i) => {
    active = i;
    panel.querySelectorAll('.ds-option').forEach((o, k) => o.toggleAttribute('data-active', k === i));
    const el = panel.querySelectorAll('.ds-option')[i];
    if (el) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };
  const render = (q, list, isRecent) => {
    items = list.slice(0, max);
    if (!q && !items.length) return close();
    panel.innerHTML = (isRecent && items.length ? '<li class="ds-popover__label" role="presentation">Recent</li>' : '') +
      (items.length ? items.map((it, i) => `<li class="ds-option" role="option" id="${panel.id}-${i}" aria-selected="false">${it.icon ? icon(it.icon) : isRecent ? icon('clock') : ''}<span class="ds-option__label">${highlight(it.label, q)}</span>${it.hint ? `<span class="ds-option__hint">${esc(it.hint)}</span>` : ''}</li>`).join('')
        : `<li class="ds-search__empty" role="presentation">${esc(emptyText ? emptyText(q) : `No results for "${q}"`)}</li>`);
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
    if (q) live.textContent = items.length ? `${items.length} result${items.length === 1 ? '' : 's'}` : 'No results';
  };
  const run = async () => {
    if (quiet) { quiet = false; return; } // the field was filled by picking a suggestion, not by typing
    const q = input.value.trim();
    if (!q) return render('', recent.map((r) => (typeof r === 'string' ? { label: r, value: r } : r)), true);
    const mine = ++token;
    clearTimeout(spinTimer);
    spinTimer = setTimeout(() => { spinner.hidden = false; }, 150); // only show a spinner if it's slow
    const list = await suggest(q);
    clearTimeout(spinTimer); spinner.hidden = true;
    if (mine === token && document.activeElement === input) render(q, list || [], false);
  };
  const pick = (i) => {
    const it = items[i]; if (!it) return;
    input.value = it.label;
    quiet = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    close();
    if (typeof it.value === 'string' && !recent.some((r) => (r.label || r) === it.label)) recent.unshift(it);
    onSelect?.(it);
  };
  input.addEventListener('input', run);
  input.addEventListener('focus', run);
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', (e) => {
    if (panel.hidden) { if (e.key === 'ArrowDown') { e.preventDefault(); run(); } return; }
    const n = items.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); setActive((active - 1 + n) % n); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  panel.addEventListener('mousedown', (e) => { const o = e.target.closest('.ds-option'); if (o) { e.preventDefault(); pick([...panel.querySelectorAll('.ds-option')].indexOf(o)); } });
  panel.addEventListener('pointermove', (e) => { const o = e.target.closest('.ds-option'); if (o) setActive([...panel.querySelectorAll('.ds-option')].indexOf(o)); });
  return { close, refresh: run };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceSearch());
  else enhanceSearch();
}
