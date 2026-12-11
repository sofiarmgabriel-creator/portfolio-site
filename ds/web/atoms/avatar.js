// Avatar helper. Spec: components/avatar/README.md
// For every .ds-avatar with data-name: writes the initials (up to 2 letters), picks a color from the name
// (the same name always gets the same color), and if the photo fails to load, removes it so the initials show.
// Usage: <script type="module" src="avatar.js"></script>, or import { enhanceAvatars } and call it after adding avatars.

export const initials = (name) =>
  name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').slice(0, 2);

export function colorFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return String((h % 5) + 1);
}

export function enhanceAvatars(root = document) {
  root.querySelectorAll('.ds-avatar[data-name]').forEach((el) => {
    const name = el.dataset.name;
    if (!el.dataset.color) el.dataset.color = colorFor(name);
    let text = el.querySelector('.ds-avatar__initials');
    if (!text) {
      text = document.createElement('span');
      text.className = 'ds-avatar__initials';
      text.setAttribute('aria-hidden', 'true');
      text.textContent = initials(name);
      el.prepend(text);
    }
    const img = el.querySelector('img');
    if (img) {
      const drop = () => {
        img.remove();
        if (!el.hasAttribute('aria-label') && img.alt) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', img.alt); }
      };
      if (img.complete && img.naturalWidth === 0) drop();
      else img.addEventListener('error', drop, { once: true });
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceAvatars());
  else enhanceAvatars();
}
