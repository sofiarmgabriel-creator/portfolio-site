/* Tax settings tab: cost basis method (default and overrides), history and certifications. */
const Settings = (() => {
  // A method with a future effective date is kept in `next` until it applies.
  const state = { current: 'HIFO', since: '2026-07-21', next: null, overrides: [], changed: false, open: false, query: '', page: 0 };
  const expanded = new Set(DATA.certifications.filter(c => c.open).map(c => c.account));
  let root;

  const tags = o => `<span class="tag blue">${o.current}</span>${o.next ? ` <span class="tag plain">${o.next.method} from ${shortDate(o.next.date)}</span>` : ''}`;

  /* Screen #6 until something changes, then the "With overrides" variant of the same card. */
  function methodCard() {
    const n = state.overrides.length;
    const pristine = !state.changed;
    const add = `<button class="btn text" data-add style="margin-top:12px">${icon('plus', 16)} Override ${pristine ? 'an ' : ''}account</button>`;
    return `<div class="card">
      <div class="row between"><div class="row"><h2>Cost basis method</h2><span class="tag blue">In effect ${shortDate(state.since)}</span></div>
        <button class="btn text" data-history>${icon('history', 14)} View history</button></div>
      <p class="row" style="gap:8px;margin-top:8px">${icon('info', 16)} A method change applies from its effective date forward. Dispositions before that date keep the method that was in effect when they occurred.</p>
      <div class="method"><div><div class="muted small" style="margin-bottom:6px">Default for all accounts</div>${pristine ? `<div style="font-size:16px">${state.current}</div>` : tags(state)}</div>
        <div class="row">${state.next ? '<button class="btn text" data-cancel-change>Cancel change</button>' : ''}<button class="btn grey" data-edit-default>Edit default${pristine ? '' : ' method'}</button></div></div>
      ${n ? `<div class="panel"><button class="head row between" data-toggle-overrides aria-expanded="${state.open}">
          <span>Account overrides (${n})<span class="small muted" style="display:block">Accounts with a method different from the default</span></span>${icon(state.open ? 'up' : 'down', 18)}</button>
        ${state.open ? state.overrides.map((o, i) => `<div class="inner cols"><div>${o.account}<div class="small muted">Anchorage Digital Bank</div></div>
          <div style="grid-column:2 / 4"><div class="small muted" style="margin-bottom:4px">Method in effect</div>${tags(o)}</div>
          <div class="row"><button class="btn text" data-remove="${i}" style="color:var(--red)">Remove</button><button class="btn text" data-edit="${i}">Edit</button></div></div>`).join('') + add : ''}</div>` : add}
    </div>`;
  }

  // Most urgent first: this is also the display order.
  const STATUS = [['Not complete', 'red'], ['Needs attention', 'amber'], ['Valid', 'green']];
  const certStatus = x => !x.expires ? 0 : x.invalid.length || x.expires <= today() ? 1 : 2;
  const accountStatus = c => Math.min(...c.certs.map(certStatus));
  const statusTag = i => `<span class="tag ${STATUS[i][1]}">${STATUS[i][0]}</span>`;
  const downloadBtn = (c, x) => x.expires
    ? `<button class="btn text" data-download="${c.account}|${x.type}">Download</button>`
    : '<span data-tip="No certification on file yet"><button class="btn text" disabled>Download</button></span>';

  const certList = () => {
    const list = DATA.certifications.filter(c => c.account.toLowerCase().includes(state.query.trim().toLowerCase()))
      .sort((a, b) => accountStatus(a) - accountStatus(b));
    const pages = pageCount(list.length);
    state.page = Math.min(state.page, pages - 1);
    return pageOf(list, state.page).map(c => {
      const open = expanded.has(c.account);
      return `<div class="panel"><button class="head cols" data-cert="${c.account}" aria-expanded="${open}">
          <div>${c.account}<div class="small muted">${c.entity}</div></div>
          <div><div class="small muted">Status</div>${statusTag(accountStatus(c))}</div>
          <div><div class="small muted">Certifications</div>${c.certs.length}</div>${icon(open ? 'up' : 'down', 20)}</button>
        ${open ? [...c.certs].sort((a, b) => certStatus(a) - certStatus(b)).map(x => `<div class="inner cols"><div><div class="muted" style="margin-bottom:4px">${x.type === 'CARF' ? x.type : 'US tax certification'}</div>
          <div class="row" style="gap:8px">${statusTag(certStatus(x))}${x.type !== 'CARF' && x.expires ? `<span style="font-size:16px">${x.type}</span>` : ''}</div></div>
          <div style="grid-column:2 / 4"><div class="small muted">Expires on</div>${x.expires ? shortDate(x.expires) : '—'}</div>
          <div class="row">${downloadBtn(c, x)}<span class="divider"></span><span data-tip="${UNAVAILABLE}"><button class="btn text" disabled>Update</button></span></div></div>`).join('') : ''}</div>`;
    }).join('') + (list.length ? pager(state.page, pages) : '<div class="empty"><h2>No results found</h2><p class="muted">No account matches your search</p></div>');
  };

  function render(host) {
    root = host;
    host.innerHTML = `${methodCard()}
      <div class="card" id="tax-certification"><div class="row between" style="align-items:flex-start">
        <div><h2>Tax certification</h2><p style="max-width:900px;margin-top:8px">We're required by tax authorities to collect tax forms from our customers—you can provide or update yours here. If a valid form isn't on file, we may need to restrict services or apply backup withholding. <a href="${LINKS.certFaq}" target="_blank" rel="noopener">Tax certification FAQs</a></p></div>
        <label class="field search"><input data-search placeholder="Search account" aria-label="Search account" value="${esc(state.query)}">${icon('search')}</label></div>
        <div data-certs style="margin-top:24px">${certList()}</div></div>`;
    $('[data-search]', host).oninput = e => { state.query = e.target.value; state.page = 0; $('[data-certs]', host).innerHTML = certList(); };
    host.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if ('editDefault' in d) methodDialog({ target: state, kind: 'default' });
      else if ('add' in d) methodDialog({ kind: 'add' });
      else if (d.edit) methodDialog({ target: state.overrides[d.edit], kind: 'edit' });
      else if (d.remove) removeDialog(+d.remove);
      else if ('history' in d) historyDrawer();
      else if ('cancelChange' in d) {
        log('Default method', 'change cancelled', state.next.date, state.current, state.next.method);
        state.next = null; render(host);
      }
      else if ('toggleOverrides' in d) { state.open = !state.open; render(host); }
      else if (d.cert) { expanded[expanded.has(d.cert) ? 'delete' : 'add'](d.cert); $('[data-certs]', host).innerHTML = certList(); }
      else if (d.page) { state.page += +d.page; $('[data-certs]', host).innerHTML = certList(); }
      else if (d.download) downloadCert(...d.download.split('|'));
    };
  }

  const log = (kind, verb, effective, next, prev, account) =>
    DATA.history.unshift({ kind, verb, account, date: today(), effective: effective > today() ? effective : null, next, prev });

  function downloadCert(account, type) {
    if (FLAGS.has('fail')) return toast('Sorry, we couldn’t download your tax certification', { error: true, text: 'Please try again' });
    saveFile(`${type}_${account.replace(/\s/g, '-')}.txt`, `Sample ${type} tax certification\nAccount: ${account}\nNot for filing.`, 'text/plain');
    toast('Tax certification downloaded');
  }

  const select = (name, text, placeholder) => `<button type="button" class="field" data-select="${name}" style="max-width:300px"><span class="grow ${text ? '' : 'ph'}">${esc(text || placeholder)}</span>${icon('down')}</button>`;

  /* kind: 'default' | 'add' | 'edit' */
  function methodDialog({ target, kind }) {
    // An override has to differ from the default, so the default method isn't offered.
    const methods = Object.keys(DATA.methods).filter(k => kind === 'default' || k !== state.current);
    const used = target?.next?.method || target?.current;
    const draft = { account: kind === 'edit' ? target.account : '', method: methods.includes(used) ? used : methods[0], date: today() };
    const ov = openOverlay({
      size: 'sm tall',
      title: { default: 'Edit default method', add: 'Override account', edit: `Edit method for ${draft.account}` }[kind],
      sub: kind === 'default' ? 'Applies to all accounts without an override' : '',
      foot: '<button class="btn text" data-close>Cancel</button><button class="btn blue" data-save>Save</button>',
    });
    const draw = () => {
      ov.body.innerHTML = `<p style="margin-bottom:16px">The new method applies from its effective date forward. Dispositions before that date keep the method that was in effect when they occurred.</p>
        ${kind === 'add' ? `<span class="label">Account</span><label class="field" style="max-width:300px;margin-bottom:16px"><input data-account role="combobox" aria-label="Account" autocomplete="off" placeholder="Select an account to override" value="${esc(draft.account)}">${icon('down')}</label>` : ''}
        <span class="label">Method</span><div style="margin-bottom:16px">${select('method', DATA.methods[draft.method])}</div>
        <span class="label">Effective date</span><button type="button" class="field" data-date style="max-width:300px"><span class="grow">${usDate(draft.date)}</span>${icon('calendar', 24)}</button>`;
      $('[data-save]', ov.el).disabled = kind === 'add' && !draft.account;
    };
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.select === 'method') openMenu(b, methods.map(k => ({ label: DATA.methods[k], onClick: () => { draft.method = k; draw(); } })));
      else if ('date' in b.dataset) datePicker(b, { value: draft.date, min: today(), onPick: iso => { draft.date = iso; draw(); } });
      else if ('save' in b.dataset) { save(kind, target, draft); ov.close(); render(root); }
    });
    // Account autocomplete: suggestions narrow as you type; Save needs a listed account.
    const free = () => DATA.overrideAccounts.filter(a => !state.overrides.some(o => o.account === a));
    let list = null;
    const choose = name => {
      draft.account = name;
      $('[data-account]', ov.el).value = name;
      $('[data-save]', ov.el).disabled = false;
      closePop();
    };
    const suggest = input => {
      const typed = input.value.trim().toLowerCase();
      const q = free().some(a => a.toLowerCase() === typed) ? '' : typed; // a chosen account shows the full list again
      if (!list?.isConnected) {
        closePop();
        list = openPop(input.parentElement, '', { width: input.parentElement.offsetWidth });
        list.onclick = e => { const o = e.target.closest('[data-n]'); if (o) choose(o.dataset.n); };
      }
      list.innerHTML = free().filter(a => a.toLowerCase().includes(q)).map(a => `<button type="button" class="item" data-n="${esc(a)}">${esc(a)}</button>`).join('')
        || '<div class="item head">No accounts found</div>';
      placePop();
    };
    ov.el.addEventListener('focusin', e => { if ('account' in e.target.dataset) suggest(e.target); });
    ov.el.addEventListener('click', e => { if ('account' in e.target.dataset) suggest(e.target); });
    ov.el.addEventListener('input', e => {
      if (!('account' in e.target.dataset)) return;
      draft.account = free().find(a => a.toLowerCase() === e.target.value.trim().toLowerCase()) || '';
      $('[data-save]', ov.el).disabled = !draft.account;
      suggest(e.target);
    });
    ov.el.addEventListener('keydown', e => {
      if (!('account' in e.target.dataset)) return;
      if (e.key === 'Enter') { const first = list?.isConnected && $('[data-n]', list); if (first) choose(first.dataset.n); }
      else if (e.key === 'Tab') closePop();
    });
    draw();
  }

  function save(kind, target, { account, method, date }) {
    const later = date > today();
    if (kind === 'add') {
      target = { account, current: later ? state.current : method, next: null };
      state.overrides.push(target);
      state.open = true;
      log('Override', 'added for', date, method, null, account);
    } else {
      if (method === (target.next?.method || target.current)) return;
      log(kind === 'default' ? 'Default method' : 'Override', kind === 'default' ? 'changed' : 'changed for', date, method, target.current, target.account);
    }
    if (later) target.next = { method, date };
    else {
      target.current = method; target.next = null;
      if (kind === 'default') state.since = date;
    }
    state.changed = true;
    toast(kind === 'add' ? 'Account override added' : 'Cost basis method updated');
  }

  function removeDialog(i) {
    const o = state.overrides[i];
    const ov = openOverlay({
      size: 'sm', title: `Remove override for ${o.account}?`,
      body: `<p>${o.account} will use the default method (${state.current}) from today. Dispositions before today keep the method that was in effect when they occurred.${o.next ? ` The scheduled change to ${o.next.method} will also be discarded.` : ''}</p>`,
      foot: '<span></span><div class="row"><button class="btn danger" data-confirm>Remove override</button><button class="btn outline" data-close>Keep override</button></div>',
    });
    $('[data-confirm]', ov.el).onclick = () => {
      state.overrides.splice(i, 1);
      log('Override', 'removed for', today(), state.current, o.current, o.account);
      ov.close(); toast('Override removed'); render(root);
    };
  }

  function historyDrawer() {
    let year = String(new Date().getFullYear());
    const ov = openOverlay({ type: 'drawer', size: 'narrow', title: 'Cost basis method history' });
    ov.el.classList.add('history');
    const draw = () => {
      const events = DATA.history.filter(h => h.date.startsWith(year));
      ov.body.innerHTML = `<p class="intro">All changes to your default cost basis method and per-account overrides for the selected tax year</p>
        <span class="label">Tax year</span><div>${select('year', year)}</div>
        <div class="timeline">${events.map(h => `<div class="event">
          <div class="row" style="gap:6px">${icon(h.account ? 'user' : 'building', 16)}<span>${h.account ? `${h.kind} ${h.verb} <strong>${h.account}</strong>` : `<strong>${h.kind}</strong> ${h.verb}`}</span>
            ${h.effective ? '<span class="tag plain">Upcoming</span>' : ''}</div>
          <div class="muted">${shortDate(h.date)} | ${DATA.actor}</div>
          <div class="new">${icon('plusCircle', 16)}<span>${h.next}${h.effective ? `<div class="when">Effective ${shortDate(h.effective)}</div>` : ''}</span></div>
          ${h.prev ? `<div class="old">${icon('minusCircle', 16)}<span>${h.prev}</span></div>` : ''}</div>`).join('') || '<p class="muted">No changes in this tax year</p>'}</div>`;
    };
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('[data-select]');
      if (!b) return;
      const years = [new Date().getFullYear(), 2025].filter((y, i, a) => a.indexOf(y) === i);
      openMenu(b, years.map(y => ({ label: String(y), onClick: () => { year = String(y); draw(); } })));
    });
    draw();
  }

  // Accounts that are not fully valid, for the page-level banner.
  const pendingAccounts = () => DATA.certifications.filter(c => accountStatus(c) < 2).length;

  return { render, pendingAccounts };
})();
