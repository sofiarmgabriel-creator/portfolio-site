// Alert behavior. Spec: components/alert/README.md
// - Show more: toggles the details, updates aria-expanded and the label ("Show more" ↔ "Show less").
// - ✕: fires a cancelable "ds-alert-dismiss" event on the alert, then removes it and moves focus to what comes next.
// Usage: <script type="module" src="alert.js"></script> (works for alerts added later too).

document.addEventListener('click', (e) => {
  const more = e.target.closest('.ds-alert__more');
  if (more) {
    const details = document.getElementById(more.getAttribute('aria-controls'));
    if (!details) return;
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(open));
    details.hidden = !open;
    const label = more.querySelector('.ds-alert__more-label');
    if (label) label.textContent = open ? (more.dataset.lessLabel || 'Show less') : (more.dataset.moreLabel || 'Show more');
    return;
  }
  const close = e.target.closest('.ds-alert__close');
  if (close && !close.hasAttribute('data-manual')) {
    const alert = close.closest('.ds-alert');
    if (!alert || !alert.dispatchEvent(new CustomEvent('ds-alert-dismiss', { bubbles: true, cancelable: true }))) return;
    const next = alert.nextElementSibling?.querySelector('a, button, input, [tabindex]') || alert.parentElement;
    alert.remove();
    if (next && next.focus) { if (!next.matches('a, button, input, [tabindex]')) next.setAttribute('tabindex', '-1'); next.focus({ preventScroll: true }); }
  }
});
