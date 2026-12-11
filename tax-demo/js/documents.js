/* Documents tab, tax document viewer, sharing and delivery lists. */
const Documents = (() => {
  const state = { year: 'All', filters: {}, sort: { key: 'year', dir: -1 }, selected: new Set(), page: 0 };
  const DEFS = [
    { key: 'type', label: 'Type', type: 'multi', options: ['1099 DA', '1099 MISC'] },
    { key: 'account', label: 'Account', type: 'multi', options: [...new Set(DATA.documents.map(d => d.account))], search: true },
  ];
  const typeTag = t => `<span class="tag ${t === '1099 DA' ? 'blue' : 'green'}">${t}</span>`;
  let root;

  const rows = () => DATA.documents.filter(d =>
    (state.year === 'All' || String(d.year) === state.year) &&
    (!state.filters.type?.length || state.filters.type.includes(d.type)) &&
    (!state.filters.account?.length || state.filters.account.includes(d.account))).sort(compareBy(state.sort));

  function render(host) {
    root = host;
    const years = ['All', '2026', '2025', '2024'];
    const other = !years.includes(state.year);
    host.innerHTML = `<div class="card">
      <div class="row between"><div class="seg" data-lock>${years.map(y => `<button data-year="${y}" class="${state.year === y ? 'on' : ''}">${y}</button>`).join('')}
        <button data-other class="${other ? 'on' : ''}">${other ? state.year : 'Other'} ${icon('down', 14)}</button></div>
      <div class="bulk off" data-bulk></div></div>
      <div class="row" data-filters data-lock style="margin:8px 0"></div>
      <div class="table-scroll"><table class="compact"><thead></thead><tbody></tbody></table></div><div data-after></div></div>`;
    filterBar($('[data-filters]', host), { defs: DEFS, state: state.filters, onChange: () => { state.page = 0; draw(); } });
    draw();

    host.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const pick = year => { state.year = year; state.page = 0; render(host); };
      if (b.dataset.year) pick(b.dataset.year);
      else if ('other' in b.dataset) openMenu(b, ['2023', '2022'].map(y => ({ label: y, onClick: () => pick(y) })));
      else if (b.dataset.sort) { toggleSort(state.sort, b.dataset.sort); draw(); }
      else if ('bulkDownload' in b.dataset) download(selection());
      else if ('bulkShare' in b.dataset) shareDialog(selection().length);
      else if (b.dataset.sel) {
        const ids = b.dataset.sel === 'all' ? rows().map(d => d.id) : [b.dataset.sel];
        const all = ids.every(id => state.selected.has(id));
        ids.forEach(id => state.selected[all ? 'delete' : 'add'](id));
        draw();
      }
      else if (b.dataset.menu) {
        const doc = DATA.documents.find(d => d.id === b.dataset.menu);
        openMenu(b, [
          { label: 'View', onClick: () => window.open(`${location.pathname}${location.search}#/document/${doc.id}`, '_blank') },
          { label: 'Download', onClick: () => download([doc]) },
          { label: 'Share', onClick: () => shareDialog(1) },
        ]);
      }
      else if (b.dataset.page) { state.page += +b.dataset.page; draw(); }
    };
  }

  const selection = () => DATA.documents.filter(d => state.selected.has(d.id));
  const box = (id, on, mixed) => `<button class="check ${on || mixed ? 'on' : ''}" role="checkbox" aria-checked="${mixed ? 'mixed' : on}" aria-label="Select ${id === 'all' ? 'all documents' : 'document'}" data-sel="${id}">${on ? icon('check', 12) : mixed ? icon('minus', 12) : ''}</button>`;

  function draw() {
    const list = rows(), pages = pageCount(list.length);
    const visible = pageOf(list, state.page);
    const count = state.selected.size;
    const every = list.length > 0 && list.every(d => state.selected.has(d.id));
    // Quick filters and filters stay in place but are disabled while documents are selected.
    $$('[data-lock]', root).forEach(n => { n.inert = count > 0; n.classList.toggle('locked', count > 0); });
    $('[data-bulk]', root).classList.toggle('off', !count);
    $('[data-bulk]', root).innerHTML = `<button class="btn text" data-bulk-download>${icon('download')} Download (${count})</button><button class="btn text" data-bulk-share>${icon('share')} Share (${count})</button>`;
    $('thead', root).innerHTML = `<tr><th style="width:48px">${box('all', every, !every && count > 0)}</th>
      ${sortHead('Tax year', 'year', state.sort)}${sortHead('Type', 'type', state.sort)}${sortHead('Issued date', 'issued', state.sort)}${sortHead('Account', 'account', state.sort)}<th></th></tr>`;
    $('tbody', root).innerHTML = visible.map(d => `<tr class="${state.selected.has(d.id) ? 'selected' : ''}"><td>${box(d.id, state.selected.has(d.id))}</td><td>${d.year}</td><td>${typeTag(d.type)}</td>
      <td>${longDate(d.issued)}</td><td>${d.account}</td><td class="right"><button class="icon-btn" data-menu="${d.id}" aria-label="Document actions">${icon('more', 18)}</button></td></tr>`).join('');
    $('[data-after]', root).innerHTML = !list.length
      ? '<div class="empty"><h2>No results found</h2><p class="muted">There are no results that match your filters</p></div>'
      : pager(state.page, pages);
  }

  const noun = n => n > 1 ? `${n} tax documents` : 'Tax document';

  function download(docs) {
    if (FLAGS.has('fail')) return toast(`Sorry, we couldn’t download your tax document${docs.length > 1 ? 's' : ''}`, { error: true, text: 'Please try again' });
    docs.forEach(doc => saveFile(`Form-${doc.type.replace(' ', '-')}_${doc.year}_${doc.account.replace(/\s/g, '-')}.html`, `<!doctype html><meta charset="utf-8"><style>body{font:13px sans-serif;max-width:700px;margin:40px auto}div{border:1px solid;padding:8px}</style>${sheet(doc)}`, 'text/html'));
    toast(`${noun(docs.length)} downloaded`);
  }

  const sheet = doc => `<h1>Form ${doc.type.replace(' ', '-')} — ${doc.year}</h1>
    <p>${doc.type === '1099 DA' ? 'Digital Asset Proceeds From Broker Transactions' : 'Miscellaneous Information'} · Sample document, not for filing</p>
    <div class="boxes">
      <div class="box">PAYER’S name<b>Anchorage Digital Bank N.A.</b></div><div class="box">PAYER’S TIN<b>XX-XXX0000</b></div>
      <div class="box">RECIPIENT’S name<b>${esc(doc.account)}</b></div><div class="box">RECIPIENT’S TIN<b>XX-XXX1234</b></div>
      ${(doc.type === '1099 DA'
        ? [['1a. Code for digital asset', 'BTC'], ['1b. Name of digital asset', 'Bitcoin'], ['1c. Number of units', '1.25000000'], ['1f. Proceeds', '$82,166.99'], ['1g. Cost or other basis', '$61,204.10'], ['4. Federal income tax withheld', '$0.00']]
        : [['3. Other income', '$4,812.40'], ['4. Federal income tax withheld', '$0.00']]).map(([k, v]) => `<div class="box">${k}<b>${v}</b></div>`).join('')}
      <div class="box wide">Issued<b>${longDate(doc.issued)}</b></div>
    </div>`;

  /* ---------- Recipient rows (share dialog and delivery drawer) ---------- */
  const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
  const userOf = name => DATA.users.find(u => u.name === name);
  const complete = r => userOf(r.name) || (r.name.trim() && emailOk(r.email));

  /* Combobox: pick an existing user, or type a new name. */
  function userPicker(anchor, taken, onPick) {
    const node = openPop(anchor, '', { width: Math.max(260, anchor.offsetWidth) });
    if (!node) return;
    node.innerHTML = `<label class="field"><input placeholder="Search or type a new name" aria-label="Recipient name">${icon('search')}</label><div></div>`;
    const input = $('input', node), list = node.lastElementChild;
    const draw = () => {
      const q = input.value.trim();
      list.innerHTML = DATA.users.filter(u => !taken.includes(u.name) && u.name.toLowerCase().includes(q.toLowerCase()))
        .map(u => `<button class="item" data-n="${esc(u.name)}">${esc(u.name)}</button>`).join('') +
        (q && !userOf(q) ? `<button class="item" data-n="${esc(q)}">${icon('plus', 14)} Add “${esc(q)}”</button>` : '');
      placePop();
    };
    input.oninput = draw;
    input.onkeydown = e => { if (e.key === 'Enter') $('[data-n]', list)?.click(); };
    list.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { closePop(); onPick(b.dataset.n); } };
    draw(); input.focus();
  }

  function shareDialog(count) {
    const many = count > 1;
    const rows = [{ name: '', email: '' }];
    const ov = openOverlay({
      title: `Share tax document${many ? 's' : ''}`, sub: `Select users or add recipients for ${many ? 'these tax documents' : 'this tax document'}`,
      body: '<div data-rows></div><button class="btn text" data-add>' + icon('plus', 16) + ' Add recipient</button>',
      foot: `<button class="btn text" data-close>Cancel</button><div class="row"><button class="btn link" data-manage>Share and manage delivery</button><button class="btn blue" data-share>Share</button></div>`,
    });
    const host = $('[data-rows]', ov.el);
    const validate = () => {
      const ok = rows.every(complete);
      $$('[data-add], [data-share], [data-manage]', ov.el).forEach(b => b.disabled = !ok);
    };
    const draw = () => {
      host.innerHTML = rows.map((r, i) => {
        const known = userOf(r.name);
        return `<div class="row" style="margin-bottom:12px">
          <button class="field" data-pick="${i}" style="flex:1"><span class="grow ${r.name ? '' : 'ph'}">${esc(r.name) || 'Select or type to add new recipient'}</span>${icon('down')}</button>
          <div class="field ${known || !r.name ? 'disabled' : ''}" style="flex:1"><input type="email" data-email="${i}" aria-label="Email" placeholder="${known ? known.email : 'Email'}" value="${known ? '' : esc(r.email)}" ${known || !r.name ? 'disabled' : ''}>
            ${!known && r.email ? `<button data-clear="${i}" aria-label="Clear email">${icon('x', 12)}</button>` : ''}</div>
          <button class="icon-btn" data-remove="${i}" aria-label="Remove recipient" style="${rows.length === 1 ? 'visibility:hidden' : ''}">${icon('x', 18)}</button></div>`;
      }).join('');
      validate();
    };
    ov.el.addEventListener('input', e => { if (e.target.dataset.email) { rows[e.target.dataset.email].email = e.target.value; validate(); } });
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.pick) {
        const i = +b.dataset.pick;
        userPicker(b, rows.map(r => r.name), name => { rows[i] = { name, email: '' }; draw(); if (!userOf(name)) $(`[data-email="${i}"]`, host).focus(); });
      }
      else if (b.dataset.clear) { rows[b.dataset.clear].email = ''; draw(); }
      else if (b.dataset.remove) { rows.splice(+b.dataset.remove, 1); draw(); }
      else if ('add' in b.dataset) { rows.push({ name: '', email: '' }); draw(); ov.body.scrollTop = ov.body.scrollHeight; }
      else if ('share' in b.dataset || 'manage' in b.dataset) {
        ov.close();
        if (FLAGS.has('fail')) return toast(`Sorry, we couldn’t share your tax document${many ? 's' : ''}`, { error: true, text: 'Please try again' });
        toast(`${noun(count)} shared`);
        if ('manage' in b.dataset) manageDialog(rows.map(r => userOf(r.name) || r), count);
      }
    });
    draw();
  }

  function manageDialog(people, count) {
    const open = people.filter(p => !DATA.onDeliveryList.includes(p.email));
    const chosen = new Set();
    const check = (id, on, disabled) => `<button class="check ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" data-c="${esc(id)}" ${disabled ? 'disabled' : ''}>${on ? icon('check', 12) : ''}</button>`;
    const ov = openOverlay({
      title: 'Manage tax document delivery',
      body: '', foot: '<button class="btn text" data-close>Cancel</button><button class="btn blue" data-go>Add to delivery list</button>',
    });
    const draw = () => {
      ov.body.innerHTML = `<div class="banner success" style="margin-bottom:16px">${icon('checkCircle', 20)}<div>${noun(count)} shared</div></div>
        <p style="margin-bottom:16px">You can now add these users to the tax document delivery list. This ensures they’ll automatically receive future tax documents.</p>
        <label class="row" style="margin-bottom:12px">${check('all', open.length > 0 && chosen.size === open.length, !open.length)} Select all (${open.length})</label>
        ${people.map(p => {
          const listed = !open.includes(p);
          return `<label class="row" style="margin-bottom:12px;align-items:flex-start">${check(p.email, chosen.has(p.email), listed)}
            <span class="${listed ? 'muted' : ''}">${esc(p.name)} - ${esc(p.email)}${listed ? '<span class="hint" style="display:block;color:var(--dim)">Already on delivery list</span>' : ''}</span></label>`;
        }).join('')}`;
      $('[data-go]', ov.el).disabled = !chosen.size;
    };
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.c === 'all') {
        if (chosen.size === open.length) chosen.clear(); else open.forEach(p => chosen.add(p.email));
        draw();
      } else if (b.dataset.c) { chosen[chosen.has(b.dataset.c) ? 'delete' : 'add'](b.dataset.c); draw(); }
      else if ('go' in b.dataset) {
        ov.close();
        if (FLAGS.has('fail')) return toast('Sorry, we couldn’t add recipients to the delivery list', { error: true, text: 'Please try again' });
        DATA.onDeliveryList.push(...chosen);
        toast('Recipients added to delivery list');
      }
    });
    draw();
  }

  /* ---------- Delivery drawer (header menu) ---------- */
  const blank = () => ({ name: '', email: '' });
  let delivery = { mode: 'all', all: [blank()], per: Object.fromEntries(DATA.ACCOUNTS.map(a => [a, [blank()]])) };

  function deliveryDrawer() {
    const draft = structuredClone(delivery);
    const openAccounts = new Set([DATA.ACCOUNTS[0]]);
    const ov = openOverlay({ type: 'drawer', title: 'Tax documents', foot: '<button class="btn text" data-close>Cancel</button><button class="btn blue" data-save>Save</button>' });
    const listOf = key => key === 'all' ? draft.all : draft.per[key];
    const activeRows = () => draft.mode === 'all' ? draft.all : Object.values(draft.per).flat();
    const filled = r => r.name.trim() || r.email.trim();
    const validate = () => {
      const used = activeRows().filter(filled);
      $('[data-save]', ov.el).disabled = !used.length || !used.every(r => r.name.trim() && emailOk(r.email));
    };
    const rowsHtml = key => listOf(key).map((r, i) => `<div class="row" style="margin-bottom:12px">
        <div class="grow"><button class="field" data-pick="${esc(key)}|${i}"><span class="grow ${userOf(r.name) ? '' : 'ph'}">${userOf(r.name) ? esc(r.name) : 'Select user'}</span>${icon('down')}</button>
          <div class="row" style="margin-top:8px;gap:8px"><div class="field"><input data-f="${esc(key)}|${i}|name" placeholder="Name" aria-label="Name" value="${esc(r.name)}"></div>
          <div class="field"><input type="email" data-f="${esc(key)}|${i}|email" placeholder="Email" aria-label="Email" value="${esc(r.email)}"></div></div></div>
        <button class="icon-btn" data-trash="${esc(key)}|${i}" aria-label="Remove recipient">${icon('trash', 18)}</button></div>`).join('') +
      `<button class="btn link" data-add="${esc(key)}">Add recipient</button>`;
    const option = (mode, title, text) => `<button class="row" data-mode="${mode}" role="radio" aria-checked="${draft.mode === mode}" style="align-items:flex-start;text-align:left;margin:16px 0 12px">
      <span class="radio ${draft.mode === mode ? 'on' : ''}"></span><span>${title}<span class="muted" style="display:block">${text}</span></span></button>`;
    const accountCard = a => {
      const open = openAccounts.has(a);
      return `<div class="panel"><button class="head row between" data-acc="${esc(a)}" aria-expanded="${open}">${a}${icon(open ? 'up' : 'down', 18)}</button>
        ${open ? `<div style="margin-top:12px">${rowsHtml(a)}</div>` : ''}</div>`;
    };
    const draw = () => {
      ov.body.innerHTML = `<h2 style="font-size:14px">Recipients</h2>
        ${option('all', 'Same recipient for all tax documents', 'All tax documents will be sent to these email addresses for this organization')}
        ${draft.mode === 'all' ? rowsHtml('all') : ''}
        ${option('per', 'Set per account', 'Define unique email recipients for each legal entity')}
        ${draft.mode === 'per' ? DATA.ACCOUNTS.map(accountCard).join('') : ''}`;
      validate();
    };
    ov.el.addEventListener('input', e => {
      if (!e.target.dataset.f) return;
      const [key, i, f] = e.target.dataset.f.split('|');
      listOf(key)[i][f] = e.target.value; validate();
    });
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.mode) { draft.mode = b.dataset.mode; draw(); }
      else if (b.dataset.acc) { openAccounts[openAccounts.has(b.dataset.acc) ? 'delete' : 'add'](b.dataset.acc); draw(); }
      else if (b.dataset.pick) {
        const [key, i] = b.dataset.pick.split('|');
        userPicker(b, listOf(key).map(r => r.name), name => { listOf(key)[i] = { ...(userOf(name) || { name, email: '' }) }; draw(); });
      }
      else if (b.dataset.add) { listOf(b.dataset.add).push(blank()); draw(); }
      else if (b.dataset.trash) {
        const [key, i] = b.dataset.trash.split('|');
        listOf(key).splice(+i, 1);
        if (!listOf(key).length) listOf(key).push(blank());
        draw();
      }
      else if ('save' in b.dataset) {
        ov.close();
        if (FLAGS.has('fail')) return toast('Sorry, we couldn’t add recipients to the delivery list', { error: true, text: 'Please try again' });
        // Keep only filled lines; a list with none goes back to a single empty line.
        const tidy = list => { const used = list.filter(filled); return used.length ? used : [blank()]; };
        draft.all = tidy(draft.all);
        Object.keys(draft.per).forEach(a => draft.per[a] = tidy(draft.per[a]));
        delivery = draft;
        toast('Recipients added to delivery list');
      }
    });
    draw();
  }

  return { render, sheet, deliveryDrawer, typeTag };
})();
