// Pagination: builds the page links. Spec: components/pagination/README.md
//   renderPagination(nav, { page: 3, total: 12, href: (p) => `?page=${p}`, onChange: (p) => load(p) })
// Shows the first and last page, the current one with its neighbours, and … for the gaps,
// so it never grows wider than 7 numbers. onChange (optional) handles clicks without leaving the page.
export function pageItems(page, total, around = 1) {
  const set = new Set([1, total]);
  for (let p = page - around; p <= page + around; p++) if (p >= 1 && p <= total) set.add(p);
  if (page <= 3) [2, 3, 4].forEach((p) => p <= total && set.add(p));
  if (page >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => p >= 1 && set.add(p));
  const list = [...set].sort((a, b) => a - b);
  const out = [];
  list.forEach((p, i) => { if (i && p - list[i - 1] > 1) out.push(p - list[i - 1] === 2 ? p - 1 : '…'); out.push(p); });
  return out;
}

const icon = (name) => `<span class="ds-icon ds-button__icon" data-icon="${name}" aria-hidden="true"></span>`;

/** The pagination's inner markup as a string (used by renderPagination and the docs sandbox). */
export function paginationHtml({ page, total, href = (p) => `?page=${p}` }) {
  const edge = (to, rel, name, text, off) => off
    ? `<a class="ds-button ds-icon-button" data-variant="ghost" aria-label="${text}" aria-disabled="true">${icon(name)}</a>`
    : `<a class="ds-button ds-icon-button" data-variant="ghost" href="${href(to)}" aria-label="${text}" rel="${rel}" data-page="${to}">${icon(name)}</a>`;
  return `${edge(page - 1, 'prev', 'caret-left', 'Previous page', page <= 1)}
  <ol class="ds-pagination__pages">
${pageItems(page, total).map((p) => (p === '…'
    ? '    <li><span class="ds-pagination__gap" aria-hidden="true">…</span></li>'
    : `    <li><a class="ds-pagination__page" href="${href(p)}" data-page="${p}"${p === page ? ' aria-current="page"' : ''}><span class="ds-visually-hidden">Page </span>${p}</a></li>`)).join('\n')}
  </ol>
  <span class="ds-pagination__status">Page ${page} of ${total}</span>
  ${edge(page + 1, 'next', 'caret-right', 'Next page', page >= total)}`;
}

export function renderPagination(nav, { page, total, href = (p) => `?page=${p}`, onChange, label = 'Pages' }) {
  nav.classList.add('ds-pagination');
  nav.setAttribute('aria-label', label);
  nav.innerHTML = paginationHtml({ page, total, href });
  if (onChange && !nav._dsPager) {
    nav._dsPager = true;
    nav.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-page]');
      if (!a) return;
      e.preventDefault();
      onChange(Number(a.dataset.page));
    });
  }
}
