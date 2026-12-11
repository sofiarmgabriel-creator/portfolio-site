// Button behavior: liquid press, loading and success. Spec: components/button/README.md
// Usage: <script type="module" src="button.js"></script>, then every .ds-button on the page is enhanced.
//   import { setLoading, setSuccess } from './button.js';
//   setLoading(button, true);  … setSuccess(button);
//
// The press is the system's "wow" detail: the button flattens and widens like a drop under a finger,
// then springs back. How much it settles comes from the theme's motion personality (CSS variables
// --motion-feedback-* and --motion-move-*), so the same button feels different per theme.

const SQUASH_Y = 0.08; // how much it flattens (8%)
const SQUASH_X = 0.03; // how much it widens (3%)

const reducedMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  getComputedStyle(document.documentElement).getPropertyValue('--motion-reduced').trim() === '1';

function springOf(el, job) {
  const cs = getComputedStyle(el);
  const n = (k, d) => parseFloat(cs.getPropertyValue(`--motion-${job}-${k}`)) || d;
  return { stiffness: n('stiffness', 300), damping: n('damping', 25), mass: n('mass', 1) };
}

function spring(state, to, { stiffness, damping, mass }, onUpdate) {
  cancelAnimationFrame(state.raf);
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.064, (now - last) / 1000);
    last = now;
    for (let i = 0; i < 4; i++) {
      const a = (-stiffness * (state.x - to) - damping * state.v) / mass;
      state.v += (a * dt) / 4;
      state.x += (state.v * dt) / 4;
    }
    onUpdate(state.x);
    if (Math.abs(state.v) < 0.01 && Math.abs(state.x - to) < 0.001) return onUpdate((state.x = to));
    state.raf = requestAnimationFrame(step);
  };
  state.raf = requestAnimationFrame(step);
}

const blocked = (btn) => btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.getAttribute('aria-busy') === 'true';

function enhance(btn) {
  if (btn.dataset.dsReady) return;
  btn.dataset.dsReady = '';
  if (!btn.querySelector('.ds-button__spinner')) {
    btn.insertAdjacentHTML('beforeend',
      '<span class="ds-button__spinner" aria-hidden="true"></span>' +
      '<svg class="ds-button__check" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  }
  // Disabled buttons stay focusable (aria-disabled) but must not act
  btn.addEventListener('click', (e) => { if (blocked(btn)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  const s = { x: 0, v: 0, raf: 0 };
  const draw = (p) => { btn.style.transform = p === 0 ? '' : `scale(${1 + SQUASH_X * p}, ${1 - SQUASH_Y * p})`; };
  const down = () => {
    if (blocked(btn) || reducedMotion()) return;
    btn.setAttribute('data-pressed', '');
    spring(s, 1, springOf(btn, 'feedback'), draw);
  };
  const up = () => {
    btn.removeAttribute('data-pressed');
    if (reducedMotion()) return draw((s.x = 0));
    spring(s, 0, springOf(btn, 'move'), draw); // the settle (weighty overshoots a little)
  };
  btn.addEventListener('pointerdown', (e) => { if (e.button === 0) down(); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((ev) => btn.addEventListener(ev, up));
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(); });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });
}

/** Show or hide the loading spinner. The width stays the same. */
export function setLoading(btn, on) {
  enhance(btn);
  btn.removeAttribute('data-state');
  if (on) btn.setAttribute('aria-busy', 'true');
  else btn.removeAttribute('aria-busy');
}

/** Draw a check for a moment, then return to the label. */
export function setSuccess(btn, { duration = 1400 } = {}) {
  enhance(btn);
  btn.removeAttribute('aria-busy');
  btn.setAttribute('data-state', 'success');
  const live = btn.querySelector('.ds-button__label');
  if (live) live.setAttribute('aria-live', 'polite');
  clearTimeout(btn._dsSuccess);
  btn._dsSuccess = setTimeout(() => btn.removeAttribute('data-state'), duration);
}

export function enhanceAll(root = document) {
  root.querySelectorAll('.ds-button').forEach(enhance);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceAll());
  else enhanceAll();
}
