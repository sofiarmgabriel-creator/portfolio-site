// Segmented control behavior. Spec: components/segmented-control/README.md
// The thumb slides to the chosen option and stretches like a drop while it travels. The options are real radios,
// so the keyboard (← →) and screen readers work without extra code.
// Usage: <script type="module" src="segmented.js"></script>

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const liquid = () => getComputedStyle(document.documentElement).getPropertyValue('--easing-liquid').trim() || 'cubic-bezier(0.32, 0.72, 0, 1)';

function place(group, animate) {
  const thumb = group.querySelector('.ds-segmented__thumb');
  const seg = group.querySelector('.ds-segment__input:checked')?.closest('.ds-segment');
  if (!thumb) return;
  if (!seg) { thumb.style.opacity = '0'; return; }
  thumb.style.opacity = '';
  const to = { left: seg.offsetLeft, width: seg.offsetWidth };
  const from = { left: parseFloat(thumb.style.left) || to.left, width: parseFloat(thumb.style.width) || to.width };
  thumb.style.left = `${to.left}px`;
  thumb.style.width = `${to.width}px`;
  if (!animate || reduced() || from.left === to.left) return;
  const l = Math.min(from.left, to.left), r = Math.max(from.left + from.width, to.left + to.width);
  thumb.getAnimations().forEach((a) => a.cancel());
  thumb.animate([
    { left: `${from.left}px`, width: `${from.width}px`, transform: 'scaleY(1)' },
    { left: `${l + (r - l) * 0.15}px`, width: `${(r - l) * 0.7}px`, transform: 'scaleY(0.86)', offset: 0.5 }, // a drop, mid-flight
    { left: `${to.left}px`, width: `${to.width}px`, transform: 'scaleY(1)' },
  ], { duration: 380, easing: liquid() });
}

export function enhanceSegmented(root = document) {
  root.querySelectorAll('.ds-segmented').forEach((group) => {
    if (group.dataset.dsReady) return;
    group.dataset.dsReady = '';
    if (!group.querySelector('.ds-segmented__thumb')) group.insertAdjacentHTML('afterbegin', '<span class="ds-segmented__thumb" aria-hidden="true"></span>');
    requestAnimationFrame(() => place(group, false));
    group.addEventListener('change', () => place(group, true));
    new ResizeObserver(() => place(group, false)).observe(group);
    document.fonts?.ready.then(() => place(group, false));
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceSegmented());
  else enhanceSegmented();
}
