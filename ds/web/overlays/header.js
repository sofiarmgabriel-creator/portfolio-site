// Header behavior. Spec: components/header/README.md
// - Shows the line under the header only once the page has scrolled (data-scrolled).
// - Large title: when it scrolls out of view, the small title flows into the bar (data-collapsed).
// Usage: <script type="module" src="header.js"></script>

export function enhanceHeaders(root = document) {
  root.querySelectorAll('.ds-header').forEach((h) => {
    if (h.dataset.dsReady) return;
    h.dataset.dsReady = '';
    // The page scrolls, or a container marked data-scroll-container (e.g. an app pane)
    const box = h.closest('[data-scroll-container]');
    const target = box || window;
    const onScroll = () => h.toggleAttribute('data-scrolled', (box ? box.scrollTop : window.scrollY) > 2);
    target.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    // The large title sits right after the header; when it scrolls under the bar, the bar's title takes over
    const large = h.nextElementSibling?.matches('.ds-header__large') ? h.nextElementSibling : null;
    if (large) {
      const check = () => h.toggleAttribute('data-collapsed', large.getBoundingClientRect().bottom < h.getBoundingClientRect().bottom + 4);
      target.addEventListener('scroll', check, { passive: true });
      check();
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceHeaders());
  else enhanceHeaders();
}
