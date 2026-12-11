/* Shell, routing, header menu and the document page that opens in a new browser tab. */
const LINKS = {
  faq: 'https://docs.anchorage.com/knowledge-base/platform/users/web-dashboard/cost-basis-faq',
  costBasis: 'https://docs.anchorage.com/knowledge-base/platform/users/web-dashboard/tax-center#cost-basis',
  api: 'https://docs.anchorage.com/knowledge-base/platform/developers/tax/cost-basis',
  docs: 'https://docs.anchorage.com/',
  certFaq: 'https://docs.anchorage.com/knowledge-base/platform/users/web-dashboard/tax-certification-faq',
};

const App = (() => {
  const TABS = { 'cost-basis': ['Cost basis', CostBasis], documents: ['Documents', Documents], settings: ['Tax settings', Settings] };
  const app = $('#app');

  const logo = '<svg class="logo" width="32" height="27" viewBox="0 0 33.2 27.6" fill="#fff"><path d="M16.6 0l6.8 4.4-6.8 4.4-6.8-4.4zM6.8 12.6l6.8 4.4-6.8 4.4L0 17zM26.4 12.6l6.8 4.4-6.8 4.4-6.8-4.4zM16.6 18.8l6.8 4.4-6.8 4.4-6.8-4.4z"/></svg>';
  const rail = active => `<nav class="rail" aria-label="Main">${logo}${['home', 'activity', 'chart', 'code', 'gear']
    .map(n => `<span class="${n === active ? 'on' : 'unavailable'}" ${n === active ? '' : `data-tip="${UNAVAILABLE}"`}>${icon(n, 20)}</span>`).join('')}</nav>`;

  /* Shown above the tabs while any account is missing a valid tax certification. */
  function certBanner() {
    const n = Settings.pendingAccounts();
    if (!n) return '';
    return `<div class="banner warning" role="status">${icon('warning', 22)}<div class="grow"><strong>Tax certification needs attention</strong>
      <p>${n} account${n === 1 ? ' needs' : 's need'} a valid tax certification on file. Without one, we may restrict services or apply backup withholding.</p></div>
      <button class="btn text" data-go-cert>Go to tax certification</button></div>`;
  }

  function goToCertification() {
    const scroll = () => $('#tax-certification')?.scrollIntoView({ behavior: 'smooth' });
    if (location.hash.startsWith('#/settings')) return scroll();
    addEventListener('hashchange', () => setTimeout(scroll), { once: true });
    location.hash = '#/settings';
  }

  function shell(tab) {
    if (!$('.topbar', app)) {
      app.innerHTML = `${rail('chart')}
        <aside class="subnav"><h4>Reporting</h4><span class="unavailable" data-tip="${UNAVAILABLE}">Statements</span><span class="unavailable" data-tip="${UNAVAILABLE}">Reports</span><span class="on" aria-current="page">Tax center</span></aside>
        <div class="main"><header class="topbar"><span>Tax center</span><div class="row" style="gap:20px"><span class="org unavailable" data-tip="${UNAVAILABLE}">{Org name}</span><span class="help unavailable" data-tip="${UNAVAILABLE}">${icon('help', 22)}</span><span class="avatar unavailable" data-tip="${UNAVAILABLE}">AB</span></div></header>
          <main class="page"><div class="row between"><h1>Tax center</h1><button class="icon-btn" data-more aria-label="More options">${icon('dots', 18)}</button></div>
            <p>We're working on new Tax center features. Want to join the beta? <a class="unavailable" aria-disabled="true" tabindex="0" data-tip="${UNAVAILABLE}">Contact your account team</a></p>
            <div data-cert-banner></div>
            <nav class="tabs"></nav><div id="tab"></div></main></div>`;
      $('.tabs', app).addEventListener('click', e => {
        const a = e.target.closest('a[href^="#/"]');
        if (!a || a.classList.contains('on') || !tabMotion() || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        const keys = Object.keys(TABS), dir = Math.sign(keys.indexOf(a.getAttribute('href').slice(2)) - keys.indexOf(location.hash.split('/')[1] || 'cost-basis'));
        $('.tabs .on', app)?.classList.remove('on'); a.classList.add('on');
        slideOut($('#tab', app), dir).then(() => { addEventListener('hashchange', () => slideIn($('#tab', app), dir), { once: true }); location.hash = a.getAttribute('href'); });
      });
      $('[data-cert-banner]', app).onclick = e => { if (e.target.closest('[data-go-cert]')) goToCertification(); };
      $('[data-more]', app).onclick = e => openMenu(e.currentTarget, [
        { label: 'Manage tax document delivery', onClick: Documents.deliveryDrawer },
        { label: 'View tax resources', head: true },
        { label: 'View expected document dates', onClick: expectedDates },
        { label: 'Read Cost Basis FAQ', onClick: () => window.open(LINKS.faq, '_blank', 'noopener') },
      ]);
    }
    $('[data-cert-banner]', app).innerHTML = certBanner();
    $('.tabs', app).innerHTML = Object.entries(TABS).map(([k, [label]]) => `<a href="#/${k}" class="${k === tab ? 'on' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${label}</a>`).join('');
    const host = el('<div id="tab"></div>');
    $('#tab', app).replaceWith(host);
    TABS[tab][1].render(host);
  }

  function expectedDates() {
    openOverlay({
      size: 'sm', title: 'Expected tax document issue dates', sub: 'These dates are estimates and actual availability may vary',
      body: `<table class="compact static"><thead><tr><th>Document type</th><th>Expected issued date</th></tr></thead><tbody>
        ${['1099 DA', '1099 MISC'].map(t => `<tr><td>${Documents.typeTag(t)}</td><td>January 31</td></tr>`).join('')}</tbody></table>`,
    });
  }

  function documentPage(id) {
    const doc = DATA.documents.find(x => x.id === id) || DATA.documents[0];
    document.title = `Form ${doc.type} ${doc.year}`;
    app.innerHTML = `<div class="doc-page"><article class="sheet">${Documents.sheet(doc)}</article></div>`;
  }

  function route() {
    const [, page = 'cost-basis', id] = location.hash.split('/');
    closePop(); hideTip();
    while (overlays.length) { const o = overlays.pop(); o.el.remove(); }
    if (page === 'document') return documentPage(id);
    document.title = 'Tax center - Anchorage Digital';
    shell(TABS[page] ? page : 'cost-basis');
    scrollTo(0, 0);
  }

  addEventListener('hashchange', route);
  route();

  /* Re-render the current tab in place (keeps scroll position). */
  return { refresh: () => { const tab = location.hash.split('/')[1] || 'cost-basis'; if (TABS[tab]) { const y = scrollY; shell(tab); scrollTo(0, y); } } };
})();
