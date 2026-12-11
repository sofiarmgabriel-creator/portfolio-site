// Stat: count a number up or down to its new value. Spec: components/stat/README.md
//   animateStat(document.querySelector('#bal .ds-stat__value'), 12480.2, (n) => '€' + n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
// Screen readers hear only the final value (the element is aria-live only if you add it), and with
// Reduce motion on the value just changes.
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animateStat(el, to, format = (n) => String(Math.round(n)), duration = 600) {
  const from = Number(el.dataset.value ?? to);
  el.dataset.value = to;
  if (reduce() || from === to) { el.textContent = format(to); return; }
  const start = performance.now();
  const ease = (t) => 1 - (1 - t) ** 3;
  cancelAnimationFrame(el._statRaf);
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    el.textContent = format(from + (to - from) * ease(t));
    if (t < 1) el._statRaf = requestAnimationFrame(tick);
  };
  el._statRaf = requestAnimationFrame(tick);
}
