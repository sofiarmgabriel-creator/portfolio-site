/* Cost basis tab: deposit table, edit dialog, bulk CSV update and its result banners. */
const CostBasis = (() => {
  const state = { tab: 'missing', filters: {}, search: '', sort: { key: 'date', dir: -1 }, page: 0, banner: null, errorLog: null };
  const DEFS = [
    { key: 'date', label: 'Deposit date', type: 'date' },
    { key: 'account', label: 'Account', type: 'multi', options: DATA.ACCOUNTS, search: true },
  ];
  const STATUS = { key: 'status', label: 'Basis status', type: 'multi', options: ['Missing basis', 'Client-provided basis'] };
  const statusOf = d => d.lots.length ? 'Client-provided basis' : 'Missing basis';
  const busy = () => state.banner?.kind === 'checking';
  let root;

  const matches = (d, f) =>
    (!f.date?.from || (d.date >= f.date.from && d.date <= f.date.to)) &&
    (!f.account?.length || f.account.includes(d.account)) &&
    (!f.status?.length || f.status.includes(statusOf(d)));

  const rows = () => DATA.deposits
    .filter(d => (state.tab === 'all' || (state.tab === 'missing') === !d.lots.length) && matches(d, state.filters) && d.id.toLowerCase().includes(state.search.trim().toLowerCase()))
    .map(d => ({ d, date: d.date, asset: DATA.ASSETS[d.asset].symbol, account: d.account, status: statusOf(d) }))
    .sort(compareBy(state.sort)).map(r => r.d);

  const coin = asset => ({
    ETH: '<svg class="coin" viewBox="0 0 20 20"><path d="M10 1l5.500 9L10 13 4.500 10zM4.500 11.500L10 15l5.500-3.500L10 19z" fill="#c9cad0"/></svg>',
    SOL: '<svg class="coin" viewBox="0 0 20 20"><path d="M4 3h14l-3 3H1zM1 8.500h14l3 3H4zM4 14h14l-3 3H1z" fill="#fff"/></svg>',
    BTC: '<svg class="coin" viewBox="0 0 20 20"><text x="10" y="16" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">₿</text></svg>',
  }[asset]);

  /* ---------- Page ---------- */
  function render(host) {
    root = host;
    const missing = DATA.deposits.filter(d => !d.lots.length).length;
    // Nothing left to complete: the Missing basis view is empty and its controls are disabled.
    const done = state.tab === 'missing' && !missing;
    const off = busy() || done ? 'disabled' : '';
    host.innerHTML = `
      <div class="row between" style="align-items:flex-start;gap:24px;margin-bottom:24px">
        <div class="grow"><h2>Deposit cost basis</h2>
          <p class="small">Providing <a href="${LINKS.costBasis}" target="_blank" rel="noopener">cost basis</a> is optional. If not provided, we assume a default value of $0.00. Update cost basis for individual deposits or upload a CSV to update in bulk. For larger sets, use the <a href="${LINKS.api}" target="_blank" rel="noopener">API</a>.</p></div>
        <button class="btn white" data-update ${off}>Update cost basis</button>
      </div>
      ${bannerHtml()}
      <div class="card">
        <div class="row between toolbar">
          <div class="seg">${[['all', 'All deposits'], ['missing', `Missing basis${missing ? ` (${missing})` : ''}`], ['client', `Client-provided basis (${DATA.deposits.length - missing})`]]
            .map(([k, l]) => `<button data-tab="${k}" class="${state.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <div class="row"><span data-tip="Downloads are limited to a maximum of 5,000 deposits">
              <button class="icon-btn" data-download aria-label="Download report" ${off}>${icon('download', 20)}</button></span>
            <label class="field search"><input data-search placeholder="Search deposit ID" value="${esc(state.search)}" aria-label="Search deposit ID" ${done ? 'disabled' : ''}>${icon('search')}</label></div>
        </div>
        <div class="row" data-filters style="margin:8px 0"></div>
        <div class="table-scroll"><table class="deposits"><thead></thead><tbody></tbody><tfoot aria-hidden="true"></tfoot></table></div><div data-after></div>
      </div>`;
    filterBar($('[data-filters]', host), { defs: DEFS, state: state.filters, disabled: done, onChange: () => { state.page = 0; drawRows(); } });
    drawRows();

    host.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) { state.tab = b.dataset.tab; state.page = 0; render(host); }
      else if (b.dataset.sort) { toggleSort(state.sort, b.dataset.sort); state.page = 0; drawRows(); }
      else if (b.dataset.page) { state.page += +b.dataset.page; drawRows(); }
      else if (b.dataset.open) depositDrawer(DATA.deposits.find(d => d.id === b.dataset.open));
      else if (b.dataset.edit) editDialog(DATA.deposits.find(d => d.id === b.dataset.edit));
      else if ('update' in b.dataset) uploadDialog();
      else if ('download' in b.dataset) download(rows());
      else if ('dismiss' in b.dataset) { state.banner = null; render(host); }
      else if ('log' in b.dataset) saveFile(state.errorLog.name, state.errorLog.csv);
    };
    $('[data-search]', host).oninput = e => { state.search = e.target.value; state.page = 0; drawRows(); };
  }

  const assetCell = key => {
    const a = DATA.ASSETS[key];
    return `<div class="row">${coin(key)}<div>${a.name.length > 14 ? a.name.slice(0, 13) + '...' : a.name}<div class="small muted">${a.network}</div></div></div>`;
  };

  /* An invisible row holding the widest value of every column, so the widths stay the same in every view. */
  function sizerRow() {
    const lines = values => values.map(v => `<div>${v}</div>`).join('');
    const longest = values => values.reduce((a, b) => b.length > a.length ? b : a, '');
    return `<tr class="sizer"><td><span class="dep-id">${'0'.repeat(30)}</span></td>
      <td>${lines(Array.from({ length: 12 }, (_, m) => longDate(`2026-${String(m + 1).padStart(2, '0')}-28`)))}</td>
      <td>${lines(Object.keys(DATA.ASSETS).map(assetCell))}</td>
      <td class="right">${longest(DATA.deposits.map(d => num(d.qty)))}</td>
      <td>${lines(DATA.ACCOUNTS)}</td>
      <td>${lines(['Missing basis', 'Client-provided'].map(t => `<span class="dot"></span>${t}`))}</td>
      <td><div class="icon-btn"></div></td></tr>`;
  }

  function drawRows() {
    const list = rows(), pages = pageCount(list.length);
    $('tfoot', root).innerHTML = sizerRow();
    state.page = Math.min(state.page, pages - 1);
    $('thead', root).innerHTML = `<tr><th>Deposit ID</th>${sortHead('Deposit date', 'date', state.sort)}${sortHead('Asset', 'asset', state.sort)}
      <th class="right">Asset quantity</th>${sortHead('Account', 'account', state.sort)}${sortHead('Basis status', 'status', state.sort)}<th></th></tr>`;
    $('tbody', root).innerHTML = pageOf(list, state.page).map(d => {
      return `<tr><td><button class="dep-id" data-open="${d.id}">${d.id}</button></td>
        <td>${longDate(d.date)}</td>
        <td>${assetCell(d.asset)}</td>
        <td class="right">${num(d.qty)}</td><td>${d.account}</td>
        <td><span class="dot ${d.lots.length ? 'ok' : ''}"></span>${d.lots.length ? 'Client-provided' : 'Missing basis'}</td>
        <td class="right"><button class="icon-btn" data-edit="${d.id}" aria-label="Edit cost basis" ${busy() ? 'disabled' : ''}>${icon('pencil', 18)}</button></td></tr>`;
    }).join('');
    $('[data-after]', root).innerHTML = !list.length ? emptyState() : pager(state.page, pages);
  }

  const emptyState = () => `<div class="empty">
    <svg width="120" height="100" viewBox="0 0 120 100" fill="none" stroke="#fff" stroke-width="1.500"><path d="M16 14a10 10 0 1010 14 8 8 0 01-10-14zM4 66h44c-4-9-14-3-16-8-8-3-12 8-28 8zM80 20h30M86 15h18"/>
    <circle cx="66" cy="38" r="24" stroke="#5b7ff0" stroke-width="6"/><path d="M52 38q14-14 28 0-14 14-28 0z" fill="#fff"/><circle cx="66" cy="38" r="4" fill="#17181a"/><path d="M80 58l12 24" stroke="#5b7ff0" stroke-width="8"/><path d="M84 96c0-16 20-12 16-30"/></svg>
    <h2>No results found</h2><p class="muted">There are no results matching your filter criteria</p></div>`;

  /* ---------- Deposit details drawer ---------- */
  function depositDrawer(d) {
    const a = DATA.ASSETS[d.asset];
    const from = `${a.network.split(' ')[0]} Regnet Wallet 50`, to = from.replace('50', '52');
    const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><div>${v}</div></div>`;
    const wallet = (name, addr) => `${name}<div class="muted">${addr}</div><div style="color:#7fd6c2">Anchorage Digital vault</div>`;
    const ov = openOverlay({
      type: 'drawer', title: 'Deposit', sub: `${num(d.qty)} ${a.symbol} from “${from}” to “${to}”`,
      body: `<div class="tabs" style="margin:0 0 8px"><a class="on"><span class="tl">Details</span></a><a class="unavailable" data-tip="${UNAVAILABLE}"><span class="tl">Operation</span></a></div>
        ${kv('Amount', `<div class="row" style="gap:6px">${coin(d.asset)} ${num(d.qty)} ${a.symbol}</div><div class="muted">${money(d.qty * a.price)} @ ${money(a.price)}/${a.symbol}</div><a href="${LINKS.docs}" target="_blank" rel="noopener">Price disclosure</a>`)}
        ${kv('Network', a.network)}${kv('From', wallet(from, '2NDemoSampleAddrQ5rUqhjkk6gXZWX00'))}${kv('Into', wallet(to, '2NDemoSampleAddrQ5rUqhjkk6gKCZ001'))}
        ${kv('Vault', 'Main testing vault')}${kv('Account', d.account)}
        ${kv('Transaction ID', `<div class="row">${d.id} <button class="icon-btn" data-copy aria-label="Copy transaction ID">${icon('copy', 16)}</button></div>`)}`,
    });
    ov.el.addEventListener('click', e => {
      if (e.target.closest('[data-copy]')) navigator.clipboard?.writeText(d.id).then(() => toast('Transaction ID copied'));
    });
  }

  /* ---------- Report download ---------- */
  const HEADER = ['TaxAccountID(DoNotEdit)', 'DepositID(DoNotEdit)', 'DepositDate/Time(DoNotEdit)', 'AssetType(DoNotEdit)', 'DepositQuantity(DoNotEdit)', 'LotQuantity', 'LotCostBasis(USD)', 'LotAcquisitionDate/Time(YYYY-MM-DDThh:mm:ssZ)'];
  const stamp = iso => iso + 'T00:00:00Z';
  // Demo shortcut: deposits with no basis come pre-filled with one valid lot, so the file can be uploaded as downloaded.
  const sampleLot = d => {
    const bought = parseDay(d.date);
    bought.setDate(bought.getDate() - 30);
    return { qty: d.qty, cost: Math.round(d.qty * DATA.ASSETS[d.asset].price * 0.8 * 100) / 100, date: toIso(bought) };
  };
  const reportRows = list => list.flatMap(d => (d.lots.length ? d.lots : [sampleLot(d)]).map(l =>
    [d.account, d.id, stamp(d.date), DATA.ASSETS[d.asset].symbol, d.qty, l.qty, l.cost, stamp(l.date)]));

  function download(list, offset = 0) {
    if (FLAGS.has('fail')) return toast('Download failed', { error: true, text: 'We encountered an issue while downloading your report. Try downloading it again. If the issue persists, contact support.' });
    if (!list.length) return toast('Download failed', { error: true, text: 'The selected filters returned no results. Adjust your filters or download the full report.' });
    saveFile(`Anchorage-Digital-deposits_${today()}.csv`, toCsv([HEADER, ...reportRows(list.slice(offset, offset + 5000))]));
    const total = FLAGS.has('large') && !offset ? 7500 : list.length - offset;
    if (total > 5000) {
      // With ?large there is no real second batch, so confirm it directly.
      const nextBatch = () => FLAGS.has('large') ? toast('Report downloaded') : download(list, offset + 5000);
      return toast('First 5,000 deposits downloaded', { text: 'To include the remaining data, download the next batch', action: 'Download next batch', onAction: nextBatch });
    }
    toast('Report downloaded');
  }

  /* ---------- Edit cost basis ---------- */
  const EPS = 1e-8;
  const toNumber = s => Number(String(s).trim().replace(',', '.'));

  // Messages follow the "Error messages" table in the design.
  function numberError(raw, field) {
    const s = String(raw).trim();
    const qty = field === 'qty';
    if (!s) return '';
    if (/^-?\d*[.,]?\d+e[+-]?\d+$/i.test(s)) return `Invalid number format. Enter the lot ${qty ? 'quantity' : 'cost basis'} as standard numbers only`;
    if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return qty ? 'Enter the lot quantity using numbers only' : 'Enter the lot cost basis in USD using numbers only';
    if (qty && toNumber(s) <= 0) return 'Lot quantity must be greater than 0';
    if (!qty && toNumber(s) < 0) return 'Lot cost basis must be equal to or greater than 0';
    return '';
  }
  function parseUsDate(s) {
    const m = String(s).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return null;
    const iso = `${m[3]}-${m[1]}-${m[2]}`, d = parseDay(iso);
    return !isNaN(d) && toIso(d) === iso ? iso : null;
  }
  function dateError(raw, depositDate) {
    if (!raw.trim()) return '';
    const iso = parseUsDate(raw);
    if (!iso) return 'Use a valid date';
    return iso > depositDate ? 'Acquisition date must be on or before the deposit date' : '';
  }

  function editDialog(dep) {
    const asset = dep.asset;
    const blank = () => ({ qty: '', cost: '', date: '' });
    const lots = dep.lots.length ? dep.lots.map(l => ({ qty: String(l.qty), cost: String(l.cost), date: usDate(l.date) })) : [blank()];
    const ov = openOverlay({
      title: 'Update cost basis', sub: ' ', lead: coin(dep.asset),
      body: `<p>If this deposit was acquired at different times, add a tax lot for each acquisition</p><div class="lots"></div>
        <span data-add-tip style="display:inline-block"><button class="btn link" data-add>${icon('plus', 14)} Add tax lot</button></span>`,
      foot: '<button class="btn text" data-close>Cancel</button><button class="btn blue" data-save>Save cost basis</button>',
    });
    const grid = $('.lots', ov.el);

    const allocated = () => lots.reduce((sum, l) => sum + (l.qty && !numberError(l.qty, 'qty') ? toNumber(l.qty) : 0), 0);
    const isBlank = l => !l.qty.trim() && !l.cost.trim() && !l.date.trim();
    const errorsOf = l => ({ qty: numberError(l.qty, 'qty'), cost: numberError(l.cost, 'cost'), date: dateError(l.date, dep.date) });
    const isComplete = l => l.qty.trim() && l.cost.trim() && l.date.trim() && !Object.values(errorsOf(l)).some(Boolean);

    const cell = (i, key, label, value, extra) => `<div data-cell="${i}-${key}">
      <div class="field">${key === 'cost' ? icon('dollar', 18) : ''}
        <input data-i="${i}" data-k="${key}" value="${esc(value)}" aria-label="${label}, lot ${i + 1}" placeholder="${key === 'date' ? 'Select date' : '0.00'}" inputmode="${key === 'date' ? 'numeric' : 'decimal'}">${extra}</div>
      <div class="msg"></div></div>`;
    const clearBtn = (i, key) => `<button type="button" data-clear="${i}-${key}" aria-label="Clear">${icon('x', 12)}</button>`;

    function drawRows() {
      grid.innerHTML = '<span>Tax lot quantity</span><span>Tax lot cost basis</span><span>Tax lot acquisition date</span><span></span>' +
        lots.map((l, i) => cell(i, 'qty', 'Tax lot quantity', l.qty, clearBtn(i, 'qty')) + cell(i, 'cost', 'Tax lot cost basis', l.cost, clearBtn(i, 'cost')) +
          cell(i, 'date', 'Tax lot acquisition date', l.date, `<button type="button" data-cal="${i}" aria-label="Open calendar">${icon('calendar', 24)}</button>`) +
          `<button class="icon-btn" data-remove="${i}" aria-label="Remove tax lot" style="margin-top:6px;${lots.length === 1 ? 'visibility:hidden' : ''}">${icon('x')}</button>`).join('');
      validate();
    }

    // Updates messages and buttons without rebuilding inputs, so focus is kept.
    function validate() {
      const total = allocated(), remaining = dep.qty - total, full = Math.abs(remaining) < EPS, over = remaining < -EPS;
      $('[data-sub]', ov.el).textContent = `${num(total)} of ${num(dep.qty)} ${asset} allocated | Deposit date: ${longDate(dep.date)}`;
      lots.forEach((l, i) => {
        const errs = errorsOf(l);
        if (over && l.qty && !errs.qty) errs.qty = 'Lot quantities exceed the deposit quantity';
        if (full && !isBlank(l)) for (const k of ['qty', 'cost', 'date']) if (!l[k].trim()) errs[k] = 'Complete this field';
        for (const key of ['qty', 'cost', 'date']) {
          const box = $(`[data-cell="${i}-${key}"]`, grid);
          $('.field', box).classList.toggle('error', !!errs[key]);
          const clear = $('[data-clear]', box);
          if (clear) clear.hidden = !l[key];
          let html = errs[key] ? `<div class="error-text">${errs[key]}</div>` : '';
          if (!html && key === 'qty' && !l.qty && total > 0 && remaining > EPS) {
            html = `<div class="hint">${num(remaining)} ${asset} remaining. <button type="button" data-fill="${i}" style="text-decoration:underline;font-weight:600">Add remaining</button></div>`;
          }
          const msg = $('.msg', box);
          if (msg.innerHTML !== html) msg.innerHTML = html;
        }
      });
      const tip = full ? 'The full deposit quantity has been allocated' : lots.every(isComplete) ? '' : 'Complete or correct all fields before adding a new tax lot';
      $('[data-add-tip]', ov.el).dataset.tip = tip;
      $('[data-add]', ov.el).disabled = !!tip;
      const used = lots.filter(l => !isBlank(l));
      $('[data-save]', ov.el).disabled = !(full && used.length && used.every(isComplete));
    }

    ov.el.addEventListener('input', e => {
      const { i, k } = e.target.dataset;
      if (k) { lots[i][k] = e.target.value; validate(); }
    });
    ov.el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const set = (i, k, v) => { lots[i][k] = v; $(`[data-i="${i}"][data-k="${k}"]`, grid).value = v; validate(); };
      if (b.dataset.clear) { const [i, k] = b.dataset.clear.split('-'); set(i, k, ''); }
      else if (b.dataset.fill) set(b.dataset.fill, 'qty', String(+(dep.qty - allocated()).toFixed(8)));
      else if (b.dataset.cal) datePicker(b, { value: parseUsDate(lots[b.dataset.cal].date) || '', max: dep.date, onPick: iso => set(b.dataset.cal, 'date', usDate(iso)) });
      else if (b.dataset.remove) { lots.splice(+b.dataset.remove, 1); drawRows(); }
      else if ('add' in b.dataset) { lots.push(blank()); drawRows(); $(`[data-i="${lots.length - 1}"]`, grid).focus(); }
      else if ('save' in b.dataset) {
        dep.lots = lots.filter(l => !isBlank(l)).map(l => ({ qty: toNumber(l.qty), cost: toNumber(l.cost), date: parseUsDate(l.date) }));
        ov.close(); toast('Cost basis updated'); App.refresh();
      }
    });
    drawRows();
  }

  /* ---------- Bulk update (CSV) ---------- */
  function uploadDialog() {
    const filters = {};
    let file = null;
    const ov = openOverlay({
      title: 'Update cost basis', sub: 'Download your deposit report, update the cost basis, and upload the updated file', size: 'tall',
      body: `<div class="step"><i>1</i><div>Download deposits<div class="muted">Use filters to select specific deposits or download the full report</div></div></div>
        <div class="row" style="margin:0 0 24px 46px"><div class="filter-box grow" data-filters></div><button class="btn link" data-report>Download report</button></div>
        <div class="step"><i>2</i><div>Upload updated file<div class="muted">If the file has errors, you'll receive a report with instructions on how to fix them. Review the <a href="${LINKS.faq}" target="_blank" rel="noopener">cost basis reporting guide</a>.</div></div></div>
        <div class="dropzone">${icon('upload', 28)}<div>Drag and drop your <strong>CSV</strong> file here, or browse for files</div><div class="muted small">Maximum file size is 10MB</div>
          <button class="btn grey" data-browse style="margin-top:12px">Browse for files</button><input type="file" accept=".csv,text/csv" hidden></div>
        <div data-file></div>`,
      foot: '<button class="btn text" data-close>Cancel</button><button class="btn blue" data-submit disabled>Update cost basis</button>',
    });
    filterBar($('[data-filters]', ov.el), { defs: [...DEFS, STATUS], state: filters, onChange() {} });
    const zone = $('.dropzone', ov.el), input = $('input[type=file]', ov.el);

    function take(f) {
      if (!f) return;
      const ok = /\.csv$/i.test(f.name) && f.size <= 10 * 1024 * 1024 && f.size > 0 && !FLAGS.has('fail');
      file = ok ? f : null;
      const size = f.size >= 1e6 ? (f.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1e3)) + ' KB';
      $('[data-file]', ov.el).innerHTML = `<div class="row between" style="margin-top:8px"><div>${esc(f.name)}
        ${ok ? `<div class="row" style="color:var(--green);gap:4px">File uploaded: ${size} ${icon('check', 14)}</div>`
          : '<div style="color:var(--red)">Upload failed. Try uploading your file again or contact support for help.</div>'}</div>
        <button class="icon-btn" data-remove-file aria-label="Remove file">${icon('x', 18)}</button></div>`;
      $('[data-submit]', ov.el).disabled = !ok;
    }
    input.onchange = () => take(input.files[0]);
    zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); };
    zone.ondragleave = () => zone.classList.remove('over');
    zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); take(e.dataTransfer.files[0]); };
    ov.el.addEventListener('click', async e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if ('browse' in b.dataset) input.click();
      else if ('report' in b.dataset) download(DATA.deposits.filter(d => matches(d, filters)));
      else if ('removeFile' in b.dataset) { file = null; input.value = ''; $('[data-file]', ov.el).innerHTML = ''; $('[data-submit]', ov.el).disabled = true; }
      else if ('submit' in b.dataset) { b.disabled = true; const text = await file.text(); ov.close(); check(file.name, text); }
    });
  }

  // Splits on commas that are outside quotes.
  const parseCsv = text => text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).map(line =>
    line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"')));

  /* One message per row of a deposit ('' when the row is valid). */
  function errorsFor(dep, list) {
    const sum = list.reduce((s, r) => s + (toNumber(r[5]) || 0), 0);
    return list.map(r => {
      if (!dep) return 'Deposit ID not found';
      const when = (r[7] || '').trim().slice(0, 10);
      const out = [];
      if (!r[5]?.trim() || numberError(r[5], 'qty')) out.push('Lot quantity has an invalid value');
      else if (Math.abs(sum - dep.qty) > EPS) out.push('Lot quantities must add up to the deposit quantity');
      if (!r[6]?.trim() || numberError(r[6], 'cost')) out.push('Lot cost basis ($USD) has an invalid value');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(when) || isNaN(parseDay(when))) out.push('Acquisition date has an invalid format');
      else if (when > dep.date) out.push("The acquisition date can't be later than the deposit date");
      return out.join('; ');
    });
  }

  /* Demo behaviour: the first upload of a valid file comes back with a few errors, so that flow can be seen.
     Reloading the page starts over. */
  let firstUpload = true;
  function addDemoErrors(groups) {
    const find = id => DATA.deposits.find(d => d.id === id);
    if (groups.some(([id, list]) => errorsFor(find(id), list).some(Boolean))) return; // the file has its own errors
    const breakers = [
      r => { r[6] = `$${r[6]}`; },
      r => { r[7] = usDate(r[7].slice(0, 10)); },
      (r, dep) => { r[7] = stamp(`${+dep.date.slice(0, 4) + 1}${dep.date.slice(4)}`); },
    ];
    const count = Math.max(1, Math.min(breakers.length, groups.length - 1)); // leave at least one success
    groups.slice(0, count).forEach(([id, list], i) => breakers[i](list[0], find(id)));
  }

  /* Returns the result of validating an uploaded report, applying the valid deposits. */
  function applyCsv(name, text) {
    const [head, ...body] = parseCsv(text);
    if (!head || HEADER.some((h, i) => head[i]?.trim() !== h)) return { kind: 'unreadable' };
    const groups = new Map();
    body.forEach(r => {
      if (![r[5], r[6], r[7]].some(v => v?.trim())) return; // untouched rows are ignored
      groups.set(r[1], [...(groups.get(r[1]) || []), r]);
    });
    if (!groups.size) return { kind: 'unreadable' };
    const log = [];
    let updated = 0, failed = 0;
    // Deposits whose lots already match the file don't count as updates (unless nothing else changed).
    const unchanged = ([id, list]) => {
      const lots = DATA.deposits.find(d => d.id === id)?.lots || [];
      return lots.length === list.length && list.every((r, i) => toNumber(r[5]) === lots[i].qty && toNumber(r[6]) === lots[i].cost && r[7].trim().slice(0, 10) === lots[i].date);
    };
    const changed = [...groups].filter(g => !unchanged(g));
    const todo = changed.length ? changed : [...groups];
    if (firstUpload) { firstUpload = false; addDemoErrors(todo); }
    for (const [id, list] of todo) {
      const dep = DATA.deposits.find(d => d.id === id);
      const errors = errorsFor(dep, list);
      if (errors.some(Boolean)) {
        failed++;
        list.forEach((r, i) => log.push([...HEADER.map((_, c) => r[c] ?? ''), 'Fail', errors[i]]));
      } else {
        updated++;
        dep.lots = list.map(r => ({ qty: toNumber(r[5]), cost: toNumber(r[6]), date: r[7].trim().slice(0, 10) }));
      }
    }
    if (failed) state.errorLog = { name: name.replace(/\.csv$/i, '') + '_error-log.csv', csv: toCsv([[...HEADER, 'ValidationStatus', 'DetailError'], ...log]) };
    return { kind: !failed ? 'success' : updated ? 'partial' : 'failed', updated, failed };
  }

  function check(name, text) {
    state.banner = { kind: 'checking' };
    App.refresh(); scrollTo(0, 0);
    toast('Report uploaded', { text: 'We’re checking your file for errors and will notify you when it’s ready' });
    setTimeout(() => { state.banner = applyCsv(name, text); App.refresh(); }, 4000);
  }

  function bannerHtml() {
    const b = state.banner;
    if (!b) return '';
    const n = c => `${c} deposit${c === 1 ? '' : 's'}`;
    const guide = `<a href="${LINKS.faq}" target="_blank" rel="noopener">cost basis user guide</a>`;
    const dismiss = `<span class="divider"></span><button class="icon-btn" data-dismiss aria-label="Dismiss">${icon('x', 18)}</button>`;
    const log = '<button class="btn text" data-log style="font-size:14px">Download error log</button>';
    const when = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    b.when ||= when;
    const [cls, ico, title, body, action] = {
      checking: ['', 'info', 'Checking for errors', 'You cannot download reports or edit cost basis until this check is complete', ''],
      success: ['success', 'checkCircle', `Cost basis was updated for ${n(b.updated)}`, `Updated on ${b.when}`, dismiss],
      partial: ['', 'info', `${n(b.updated)} updated — ${b.failed} failed to upload`, `Download the error log to review, correct, and re-upload your CSV. Use the ${guide} if you need help. If errors persist, contact support.`, log],
      failed: ['error', 'alert', `${n(b.failed)} failed to upload`, `We couldn’t process these deposits due to errors. Download the error log to fix and re-upload your CSV, or use the ${guide} if you need help. If errors persist, contact support.`, log],
      unreadable: ['error', 'alert', 'Couldn’t check file for errors', 'Try uploading your file again or contact support for help', dismiss],
    }[b.kind];
    return `<div class="banner ${cls}" role="status">${icon(ico, 22)}<div class="grow"><strong>${title}</strong><p>${body}</p></div>${action}</div>`;
  }

  return { render, coin };
})();
