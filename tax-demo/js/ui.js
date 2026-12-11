/* Shared UI primitives: icons, formatting, overlays, popovers, date picker, filters, toasts. */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/* Prototype switches: ?fail forces failure toasts, ?large simulates more than 5,000 deposits. */
const FLAGS = new URLSearchParams(location.search);

const PATHS = {
  home: 'M2.8 9.6L12 2.5l9.2 7.1V20a1.5 1.5 0 01-1.5 1.5H4.3A1.5 1.5 0 012.8 20zM8.7 21.5V12h6.6v9.5',
  activity: 'M12 2a10 10 0 100 20 10 10 0 000-20zM2.5 12h5l3.2-4.5 3.1 9 2.6-4.5h5.1',
  chart: 'M2.5 21h19M4.5 21v-8.5a1 1 0 011-1h4M9.500 21V4a1 1 0 011-1h3.500a1 1 0 011 1v17M15 6.500h3.500a1 1 0 011 1V21',
  code: 'M6 3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6a3 3 0 013-3zM10.6 8l-3.8 4 3.8 4M13.4 8l3.8 4-3.8 4',
  gear: 'M12.00 1.55L12.67 1.75L13.28 2.31L13.78 3.07L14.18 3.86L14.55 4.49L14.97 4.84L15.51 4.89L16.21 4.70L17.06 4.43L17.95 4.24L18.77 4.28L19.39 4.61L19.72 5.23L19.76 6.05L19.57 6.94L19.30 7.79L19.11 8.49L19.16 9.03L19.51 9.45L20.14 9.82L20.93 10.22L21.69 10.72L22.25 11.33L22.45 12.00L22.25 12.67L21.69 13.28L20.93 13.78L20.14 14.18L19.51 14.55L19.16 14.97L19.11 15.51L19.30 16.21L19.57 17.06L19.76 17.95L19.72 18.77L19.39 19.39L18.77 19.72L17.95 19.76L17.06 19.57L16.21 19.30L15.51 19.11L14.97 19.16L14.55 19.51L14.18 20.14L13.78 20.93L13.28 21.69L12.67 22.25L12.00 22.45L11.33 22.25L10.72 21.69L10.22 20.93L9.82 20.14L9.45 19.51L9.03 19.16L8.49 19.11L7.79 19.30L6.94 19.57L6.05 19.76L5.23 19.72L4.61 19.39L4.28 18.77L4.24 17.95L4.43 17.06L4.70 16.21L4.89 15.51L4.84 14.97L4.49 14.55L3.86 14.18L3.07 13.78L2.31 13.28L1.75 12.67L1.55 12.00L1.75 11.33L2.31 10.72L3.07 10.22L3.86 9.82L4.49 9.45L4.84 9.03L4.89 8.49L4.70 7.79L4.43 6.94L4.24 6.05L4.28 5.23L4.61 4.61L5.23 4.28L6.05 4.24L6.94 4.43L7.79 4.70L8.49 4.89L9.03 4.84L9.45 4.49L9.82 3.86L10.22 3.07L10.72 2.31L11.33 1.75zM12 8.6a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8z',
  share: 'M18 3a3 3 0 100 6 3 3 0 000-6zM6 9a3 3 0 100 6 3 3 0 000-6zm12 6a3 3 0 100 6 3 3 0 000-6zM8.600 10.500l6.800-3.500M8.600 13.500l6.800 3.500',
  minus: 'M6 12h12', warning: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4.500v5.500m0 3v.01',
  help: 'M12 3a9 9 0 100 18 9 9 0 000-18zm-2.500 6.500a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2.500m0 2.500v.5',
  dots: 'M12 6v.01M12 12v.01M12 18v.01', more: 'M6 12v.01M12 12v.01M18 12v.01', x: 'M6 6l12 12M18 6L6 18',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', download: 'M12 4v11m-4-4l4 4 4-4M5 16v4h14v-4', upload: 'M12 16V5m-4 4l4-4 4 4M5 15v4h14v-4',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zm5 12l4 4', filter: 'M4 7h16M7 12h10M10 17h4', sort: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', plus: 'M12 5v14M5 12h14',
  check: 'M5 12l5 5 9-10', checkCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zm-4 9l3 3 5-6', alert: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5m0 3v.01',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 8v5m0-8v.01', external: 'M14 4h6v6m0-6l-9 9M18 14v6H4V6h6',
  calendar: 'M7 4h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V8a4 4 0 014-4zM3 10h18M8 2v4m8-4v4', dollar: 'M12 3a9 9 0 100 18 9 9 0 000-18zm2.500 6.500c-1-1.500-5-1.500-5 .8s5 1.400 5 3.600-4 2.400-5.200.7M12 6.500v11',
  trash: 'M5 7h14M9 7V4h6v3m-8 0l1 13h8l1-13', history: 'M16.5 19.8A9 9 0 1121 12M18.4 10.2L21 12.8l2.4-2.8M12 7v5l3.2 2', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  plusCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 5v8m-4-4h8', minusCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zm-4 9h8',
  user: 'M12 5a3 3 0 100 6 3 3 0 000-6zM6 20c0-8 12-8 12 0', building: 'M5 21V4h9v17m0-11h5v11M3 21h18M8 8h3m-3 4h3m-3 4h3',
};
const icon = (name, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'dots' || name === 'more' ? 3 : name === 'calendar' ? 2 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

/* Formatting */
const parseDay = iso => new Date(iso + 'T00:00:00');
const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => toIso(new Date());
const longDate = iso => parseDay(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const shortDate = iso => parseDay(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const usDate = iso => iso ? `${iso.slice(5, 7)}/${iso.slice(8)}/${iso.slice(0, 4)}` : '';
const num = n => n.toLocaleString('en-US', { maximumFractionDigits: 8 });
const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function saveFile(name, text, type = 'text/csv') {
  const a = el(`<a download="${esc(name)}"></a>`);
  a.href = URL.createObjectURL(new Blob([text], { type }));
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const toCsv = rows => rows.map(r => r.map(v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n');

/* Toasts: bottom-left, 24px. */
function toast(title, { text, error, action, onAction, ms = 6000 } = {}) {
  const t = el(`<div class="toast ${error ? 'error' : ''}" role="status">${icon(error ? 'alert' : 'checkCircle', 20)}
    <div class="grow"><strong>${esc(title)}</strong>${text ? esc(text) : ''}</div>
    ${action ? `<button class="btn" data-act>${esc(action)}</button>` : ''}
    <button class="icon-btn" aria-label="Dismiss">${icon('x')}</button></div>`);
  $('[aria-label=Dismiss]', t).onclick = () => t.remove();
  if (action) $('[data-act]', t).onclick = () => { t.remove(); onAction(); };
  $('#toasts').append(t);
  setTimeout(() => t.remove(), action ? ms * 2 : ms);
}

/* Dialogs are as tall as their content. When the content changes (a step, a revealed section, an error banner) ease the height instead of jumping. */
function easeHeight(modal) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.ResizeObserver) return;
  let last = null, busy = false, win = innerHeight;
  new ResizeObserver(() => {
    if (busy || !modal.isConnected) return;
    const to = modal.getBoundingClientRect().height, from = last;
    last = to;
    if (from === null || innerHeight !== win || Math.abs(to - from) < 2) { win = innerHeight; return; }
    busy = true;
    modal.style.transition = 'none'; modal.style.height = from + 'px'; modal.style.overflow = 'hidden';
    modal.offsetHeight; // commit the starting height before animating
    modal.style.transition = 'height .55s cubic-bezier(.45,.05,.2,1)'; modal.style.height = to + 'px';
    const done = e => {
      if (e && e.propertyName !== 'height') return;
      modal.removeEventListener('transitionend', done);
      modal.style.transition = modal.style.height = modal.style.overflow = '';
      busy = false; last = modal.getBoundingClientRect().height;
    };
    modal.addEventListener('transitionend', done);
  }).observe(modal);
}

/* Animates a block from its previous height to its new one, so swapping its content doesn't snap. */
function easeBlock(node, from) {
  if (!node || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = node.getBoundingClientRect().height;
  if (Math.abs(to - from) < 2) return;
  node.style.transition = 'none'; node.style.height = from + 'px'; node.style.overflow = 'hidden';
  node.offsetHeight;
  node.style.transition = 'height .55s cubic-bezier(.45,.05,.2,1)'; node.style.height = to + 'px';
  const done = e => { if (e && e.propertyName !== 'height') return; node.removeEventListener('transitionend', done); node.style.transition = node.style.height = node.style.overflow = ''; };
  node.addEventListener('transitionend', done);
}

/* Tab changes: the old content slides out and fades, then the new content slides in from the side of the tab that was picked. */
const tabMotion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
function slideOut(el, dir) {
  if (!el || !tabMotion()) return Promise.resolve();
  const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 48}px)` }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
  return a.finished.catch(() => {}).then(() => a.cancel());
}
function slideIn(el, dir) {
  if (el && tabMotion()) el.animate([{ opacity: 0, transform: `translateX(${dir * 48}px)` }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.22,.8,.24,1)' });
}
/* apply() redraws the panel (and may return the element to animate in, when it replaces it). */
let swapping = false;
async function swapPanel(el, dir, apply) {
  if (swapping) return;
  swapping = true;
  await slideOut(el, dir);
  const next = apply() || el;
  slideIn(next, dir);
  swapping = false;
}

/* Keeps something in view while the dialog grows: now, and again once the height animation has finished. */
function keepInView(find) {
  const go = () => find()?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  go(); setTimeout(go, 600);
}

/* Modal / drawer on a backdrop. Returns { el, body, foot, close }. */
const overlays = [];
function openOverlay({ type = 'modal', size = '', title, sub, lead = '', body = '', foot = '' }) {
  closePop();
  const node = el(`<div class="backdrop ${type === 'drawer' ? 'side' : ''}">
    <section class="${type} ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
      <header class="ov-head">${lead}<div class="grow"><h3>${esc(title)}</h3>${sub ? `<div class="small muted" data-sub>${esc(sub)}</div>` : ''}</div>
        <button class="icon-btn" data-close aria-label="Close">${icon('x', 18)}</button></header>
      <div class="ov-body">${body}</div>${foot ? `<footer class="ov-foot">${foot}</footer>` : ''}
    </section></div>`);
  const opener = document.activeElement;
  const api = {
    el: node, body: $('.ov-body', node), foot: $('.ov-foot', node),
    close() {
      closePop(); hideTip();
      overlays.splice(overlays.indexOf(api), 1);
      node.classList.add('closing');
      setTimeout(() => node.remove(), 140);
      opener?.focus?.();
    },
  };
  node.addEventListener('click', e => { if (e.target === node || e.target.closest('[data-close]')) api.close(); });
  /* Scrolling inside the dialog never moves the page behind it, even once its own content has run out. */
  node.addEventListener('wheel', e => {
    if (e.target === node) return;
    for (let n = e.target; n && n !== node; n = n.parentElement) {
      if (n.scrollHeight <= n.clientHeight || !/auto|scroll/.test(getComputedStyle(n).overflowY)) continue;
      if (e.deltaY < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1) return;
    }
    e.preventDefault();
  }, { passive: false });
  $('#layers').append(node);
  overlays.push(api);
  node.firstElementChild.focus();
  if (type === 'modal') easeHeight(node.firstElementChild);
  return api;
}

/* Popover anchored to an element. */
let pop = null;
function closePop() { pop?.el.remove(); pop = null; }
function openPop(anchor, html, { width, still } = {}) {
  const same = pop?.anchor === anchor;
  closePop();
  if (same) return null;
  const node = el(`<div class="pop">${html}</div>`);
  if (width) node.style.width = width + 'px';
  if (still) node.style.animation = 'none'; // refreshing an open list: no fade, so it doesn't flicker
  document.body.append(node);
  pop = { el: node, anchor };
  placePop();
  return node;
}
function placePop() {
  if (!pop) return;
  const r = pop.anchor.getBoundingClientRect(), n = pop.el;
  const left = r.left + n.offsetWidth > innerWidth - 8 ? r.right - n.offsetWidth : r.left;
  // Open downwards unless there is clearly more room above, so a list that shrinks never flips sides.
  const roomBelow = innerHeight - 8 - r.bottom - 4, roomAbove = r.top - 8 - 4;
  const below = n.offsetHeight <= roomBelow || roomBelow >= roomAbove;
  n.style.maxHeight = Math.min(320, below ? roomBelow : roomAbove) + 'px';
  n.style.left = Math.max(8, left) + 'px';
  n.style.top = (below ? r.bottom + 4 : Math.max(8, r.top - n.offsetHeight - 4)) + 'px';
}
document.addEventListener('mousedown', e => { if (pop && !pop.el.contains(e.target) && !pop.anchor.contains(e.target)) closePop(); }, true);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (pop) closePop(); else overlays.at(-1)?.close();
});
addEventListener('scroll', e => { if (pop && !pop.el.contains(e.target)) closePop(); }, true);

/* items: [{label, onClick, head}] */
function openMenu(anchor, items) {
  const node = openPop(anchor, items.map((it, i) => it.head
    ? `<div class="item head">${esc(it.label)}</div>`
    : `<button class="item" data-i="${i}">${esc(it.label)}</button>`).join(''));
  node?.addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    closePop(); items[+b.dataset.i].onClick();
  });
}

/* Shown on anything the prototype can't do. */
const UNAVAILABLE = 'This information is confidential and isn’t available in this prototype';

/* Tooltips: any element (or wrapper of a disabled button) with data-tip. */
let tipEl = null;
function hideTip() { tipEl?.remove(); tipEl = null; }
document.addEventListener('mouseover', e => {
  const t = e.target.closest('[data-tip]');
  hideTip();
  if (!t || !t.dataset.tip) return;
  tipEl = el(`<div id="tooltip" role="tooltip">${esc(t.dataset.tip)}</div>`);
  document.body.append(tipEl);
  const r = t.getBoundingClientRect();
  tipEl.style.left = Math.min(innerWidth - tipEl.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tipEl.offsetWidth / 2)) + 'px';
  const above = r.top - tipEl.offsetHeight - 8;
  tipEl.style.top = (above < 8 ? r.bottom + 8 : above) + 'px';
});

/* Date picker. range: pick a start then an end. */
function datePicker(anchor, { value, range, max, min, onPick }) {
  const node = openPop(anchor, '<div class="cal"></div>');
  if (!node) return;
  let view = parseDay(value?.from || value || (max && max < today() ? max : today()));
  let from = value?.from, to = value?.to;
  const draw = () => {
    const y = view.getFullYear(), m = view.getMonth();
    const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
    let cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<span class="muted">${d}</span>`).join('');
    const weeks = Math.ceil((new Date(y, m, 1).getDay() + new Date(y, m + 1, 0).getDate()) / 7);
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const iso = toIso(d);
      const sel = range ? iso === from || iso === to : iso === value;
      const cls = [d.getMonth() !== m && 'out', iso === today() && 'today', range && from && to && iso > from && iso < to && 'range', sel && 'sel'].filter(Boolean).join(' ');
      cells += `<button type="button" class="${cls}" data-d="${iso}" ${(max && iso > max) || (min && iso < min) ? 'disabled' : ''}>${d.getDate()}</button>`;
    }
    $('.cal', node).innerHTML = `<div class="row between"><button type="button" class="icon-btn" data-m="-1" aria-label="Previous month">${icon('left')}</button>
      <select class="month" data-month aria-label="Month">${Array.from({ length: 12 }, (_, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${new Date(2000, i).toLocaleDateString('en-US', { month: 'long' })}</option>`).join('')}</select>
      <select class="month" data-year aria-label="Year">${Array.from({ length: 41 }, (_, i) => y - 20 + i).map(n => `<option ${n === y ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button type="button" class="icon-btn" data-m="1" aria-label="Next month">${icon('right')}</button></div>
      <div class="cal-grid">${cells}</div>`;
  };
  node.addEventListener('change', () => {
    view = new Date(+$('[data-year]', node).value, +$('[data-month]', node).value, 1); draw();
  });
  node.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'), d = e.target.closest('[data-d]');
    if (m) { view = new Date(view.getFullYear(), view.getMonth() + +m.dataset.m, 1); draw(); }
    if (!d || d.disabled) return;
    const iso = d.dataset.d;
    if (!range) { closePop(); onPick(iso); return; }
    if (!from || to) { from = iso; to = null; draw(); return; }
    [from, to] = iso < from ? [iso, from] : [from, iso];
    closePop(); onPick({ from, to });
  });
  draw(); placePop();
}

/*
 * Two-step filter bar: "Add filter" -> field -> value, shown as removable chips.
 * defs: [{ key, label, type: 'date' | 'multi', options, search }]
 */
function filterBar(host, { defs, state, onChange, disabled }) {
  // Whole values only: as many as fit the tag (always at least one), then "+x" for the rest.
  const summary = v => {
    let shown = 1;
    while (shown < v.length && v.slice(0, shown + 1).join(', ').length <= 24) shown++;
    return v.slice(0, shown).join(', ') + (shown < v.length ? ` +${v.length - shown}` : '');
  };
  const valueText = (d, v) => d.type === 'date' ? `${usDate(v.from)} - ${usDate(v.to)}` : summary(v);
  const active = () => defs.filter(d => state[d.key]?.length || state[d.key]?.from);
  const render = () => {
    host.innerHTML = `<div class="filters">${active().map(d => `<span class="chip"><button type="button" class="chip-edit" data-edit="${d.key}" aria-haspopup="true" aria-label="Edit ${d.label} filter" ${disabled ? 'disabled' : ''}>${d.label}: ${esc(valueText(d, state[d.key]))}</button>
        <button type="button" data-rm="${d.key}" aria-label="Remove ${d.label} filter">${icon('x', 12)}</button></span>`).join('')}
      <button type="button" class="add-filter" data-add ${disabled || active().length === defs.length ? 'disabled' : ''}>${icon('filter', 14)} Add filter</button></div>
      <button type="button" class="btn text sm" data-clear ${active().length ? '' : 'disabled'}>Clear all filters</button>`;
  };
  const changed = () => { render(); onChange(); };
  // Opens the value list for one filter, from "Add filter" or from that filter's chip (to change its values).
  const step2 = (def, anchor = $('[data-add]', host)) => {
    const anchorOf = () => $(`[data-edit="${def.key}"]`, host) || $('[data-add]', host);
    const chosen = state[def.key] || [];
    if (def.type === 'date') {
      datePicker(anchor, { range: true, value: state[def.key], onPick: v => { state[def.key] = v; changed(); } });
      return;
    }
    const node = openPop(anchor, `${def.search ? `<label class="field search" style="width:100%">
        <input placeholder="Search ${def.label.toLowerCase()}">${icon('search')}</label>` : ''}
      <div class="item head">${def.label}</div>${def.options.map(o => `<label class="item" data-o="${esc(o)}">
      <button type="button" class="check ${chosen.includes(o) ? 'on' : ''}" role="checkbox" aria-checked="${chosen.includes(o)}" data-v="${esc(o)}">${chosen.includes(o) ? icon('check', 12) : ''}</button>${esc(o)}</label>`).join('')}`);
    node.addEventListener('input', e => $$('[data-o]', node).forEach(r => r.hidden = !r.dataset.o.toLowerCase().includes(e.target.value.toLowerCase())));
    node.addEventListener('click', e => {
      const box = e.target.closest('[data-v]');
      if (!box) return;
      const on = box.classList.toggle('on');
      box.setAttribute('aria-checked', on); box.innerHTML = on ? icon('check', 12) : '';
      state[def.key] = $$('.check.on', node).map(b => b.dataset.v);
      render(); onChange();
      pop.anchor = anchorOf(); // the bar re-rendered; keep the popover open
    });
  };
  host.onclick = e => {
    const rm = e.target.closest('[data-rm]'), edit = e.target.closest('[data-edit]');
    if (rm) { delete state[rm.dataset.rm]; changed(); }
    else if (edit) { if (!edit.disabled) step2(defs.find(d => d.key === edit.dataset.edit), edit); }
    else if (e.target.closest('[data-clear]')) { Object.keys(state).forEach(k => delete state[k]); changed(); }
    else if (e.target.closest('[data-add]')) {
      openMenu($('[data-add]', host), defs.filter(d => !active().includes(d)).map(d => ({ label: d.label, onClick: () => step2(d) })));
    }
  };
  render();
}

/* Tables show 12 rows per page; the pager appears only when there is more than one. Buttons carry data-page="-1" / "1". */
const PAGE_SIZE = 12;
const pageCount = total => Math.max(1, Math.ceil(total / PAGE_SIZE));
const pageOf = (list, page) => list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
const pager = (page, pages) => pages < 2 ? '' : `<nav class="pager" aria-label="Pagination">
  <button class="icon-btn" data-page="-1" aria-label="Previous page" ${page > 0 ? '' : 'disabled'}>${icon('left')}</button>
  <button class="icon-btn" data-page="1" aria-label="Next page" ${page < pages - 1 ? '' : 'disabled'}>${icon('right')}</button></nav>`;

const sortHead = (label, key, sort, cls = '') => `<th class="${cls}" aria-sort="${sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">
  <span class="th">${label}<button class="sort" data-sort="${key}" aria-label="Sort by ${label}">${icon('sort')}</button></span></th>`;
const toggleSort = (sort, key) => { sort.dir = sort.key === key ? -sort.dir : 1; sort.key = key; };
const compareBy = sort => (a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir;
