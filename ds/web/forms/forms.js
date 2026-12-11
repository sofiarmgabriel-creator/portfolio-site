// Form helpers. Spec: components/input/README.md
// Textareas grow as people type. New browsers do it with CSS (field-sizing); this covers the others (Safari, Firefox).
// Usage: <script type="module" src="forms.js"></script>

const supportsFieldSizing = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');

function grow(el) {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

export function enhanceForms(root = document) {
  if (supportsFieldSizing) return;
  root.querySelectorAll('.ds-input[data-multiline] textarea').forEach((el) => {
    if (el.dataset.dsGrow) return;
    el.dataset.dsGrow = '';
    el.addEventListener('input', () => grow(el));
    grow(el);
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceForms());
  else enhanceForms();
}
