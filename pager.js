/* One scroll, one section (mouse wheel, trackpad and arrow/page/space keys).
   - A section that fits on the screen: one gesture moves to the next or previous one.
   - A section taller than the screen scrolls normally (slightly softened) inside itself and stops at its edge;
     the next gesture there moves on. Going back lands at the end of the previous section.
   - Case studies: only the hero steps. From the introduction down it is the browser's own scrolling.
   - Going down while something is still being revealed (window.hurry) finishes it first, once. Projects never waits.
   - Touch, the scrollbar and links stay as they were. Reduce motion: normal scrolling. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(pointer: fine)'), root = document.documentElement;
  const off = () => calm.matches || root.classList.contains('gated') || document.body.classList.contains('demo-mode');
  const mark = () => root.classList.toggle('paged', fine.matches && !off());
  const view = () => [...document.querySelectorAll('[id^="v-"]')].find((v) => !v.hidden && v.getClientRects().length);
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  const bottom = (el) => el.getBoundingClientRect().bottom + scrollY;
  const max = () => root.scrollHeight - innerHeight;
  const clamp = (y) => Math.min(max(), Math.max(0, Math.round(y)));

  /* what covers the top of the screen after a move in this direction (on case studies the site nav hides going down) */
  const cover = (v, dir) => {
    const nav = document.querySelector('header.appbar')?.offsetHeight || 64;
    if (v.id !== 'v-case') return nav;
    const bar = document.querySelector('.d-header .ds-header__bar')?.offsetHeight || 56;
    return dir > 0 ? bar : bar + nav;
  };

  /* the case study hero ends where the introduction sits under the header; from there on scrolling is the browser's own */
  function hero(v) {
    const stage = v.querySelector('.d-stage');
    const intro = stage && (document.getElementById('introduction') || v.querySelector('.d-lightlayer section[id]'));
    const lab = intro && (intro.querySelector('.sec-label') || intro);
    return { stage, land: lab ? Math.max(0, Math.round(top(lab) - cover(v, 1) - 32)) : 0 };
  }
  const natural = (dir) => {
    const v = view(); if (!v || v.id !== 'v-case') return false;
    const { land } = hero(v);
    return dir > 0 ? scrollY >= land - 8 : scrollY > land + 8;
  };

  /* every stop of the current page, as scroll positions for the direction of travel, and the sections that are
     taller than the screen. `at` is the position used to compare with where we are (the same in both directions). */
  function layout(dir) {
    const v = view(); if (!v) return { list: [], tall: [] };
    const list = [], tall = [];
    const fixed = (y, keep) => list.push({ at: y, y, keep });   // an exact scroll position
    fixed(0);
    let secs = [];
    if (v.id === 'v-home') secs = [...v.querySelectorAll('.hm > *')];
    else if (v.id === 'v-about') secs = [...v.querySelectorAll('.ab-sec')];
    else if (v.id === 'v-projects') secs = [...v.querySelectorAll('.pj-band')].slice(1);
    else if (v.id === 'v-case') {
      /* the pinned hero only: its first screen, the end of it, then the introduction under the header */
      const { stage, land } = hero(v);
      if (stage) {
        const dark = stage.querySelector('.d-stage-dark'), cue = stage.querySelector('.d-scrollcue');
        if (cue && dark) {
          let y = 0; for (let n = cue; n && n !== dark; n = n.offsetParent) y += n.offsetTop;
          const seen = top(stage) + y + cue.offsetHeight - innerHeight + 24;
          if (seen > 100 && seen < land - 100) { for (let p = innerHeight * 0.8; p < seen - 100; p += innerHeight * 0.8) fixed(p); fixed(seen); }
        }
        if (land > 0) fixed(land);
      }
    }
    for (const s of secs) {
      if (!s.getClientRects().length) continue;
      /* sections with their own scroll margin (the game) line up with it, as the game itself does */
      const margin = parseFloat(getComputedStyle(s).scrollMarginTop) || 0;
      if (s.matches('.hm-play')) { fixed(top(s) - margin, true); continue; }
      const start = top(s);   // what should sit under the header
      const down = start - cover(v, 1);
      list.push({ at: down, y: start - cover(v, dir) });
      let end = clamp(bottom(s) - innerHeight);   // its bottom level with the bottom of the screen
      if (end - down > 24) {
        if (max() - end < 100) end = max();
        list.push({ at: end, y: end, keep: true });
        tall.push({ down: clamp(down), up: clamp(start - cover(v, -1)), end });
      }
    }
    if (v.id !== 'v-case') fixed(max());
    const out = [];
    for (const p of list.map((p) => ({ keep: p.keep, at: clamp(p.at), y: clamp(p.y) })).sort((a, b) => a.at - b.at)) {
      const prev = out[out.length - 1];
      if (!prev || p.at - prev.at >= 100 || ((prev.keep || p.keep) && p.at - prev.at > 20)) out.push(p);
      else if (p.at >= max() - 1) out[out.length - 1] = p;
    }
    return { list: out, tall };
  }
  const stops = (dir) => layout(dir).list;

  /* inside a tall section with more of it to see this way: how far the normal scroll may go */
  function room(dir, y) {
    for (const r of layout(dir).tall) {
      if (dir > 0 && y >= r.up - 8 && y < r.end - 2) return r.end;
      if (dir < 0 && y > r.down + 8 && y <= r.end + 8) return r.up;
    }
    return null;
  }

  let moving = 0;
  const cancel = () => { cancelAnimationFrame(moving); moving = 0; };
  function glide(to, done) {
    const from = scrollY, d = to - from, T = Math.min(950, 520 + Math.abs(d) * 0.22), t0 = performance.now();
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const end = () => { clearTimeout(safe); cancel(); scrollTo({ top: to, behavior: 'instant' }); done?.(); };
    const safe = setTimeout(() => { if (moving) end(); }, T + 400);
    const tick = (now) => { const p = Math.min(1, (now - t0) / T); if (p >= 1) return end(); scrollTo({ top: from + d * ease(p), behavior: 'instant' }); moving = requestAnimationFrame(tick); };
    moving = requestAnimationFrame(tick);
  }

  /* normal scrolling inside a tall section: follows the fingers, with the edges rounded off */
  let soft = 0, aim = 0, cur = 0, seen = 0;
  const drop = () => { cancelAnimationFrame(soft); soft = 0; };
  function follow(now) {
    const k = 1 - Math.exp(-Math.max(1, now - seen) / 90); seen = now;
    cur += (aim - cur) * k;
    if (Math.abs(aim - cur) < 1) cur = aim;
    scrollTo({ top: cur, behavior: 'instant' });
    soft = cur === aim ? 0 : requestAnimationFrame(follow);
  }
  /* returns true once the edge is reached */
  function nudge(dy, limit) {
    if (!soft) { cur = aim = scrollY; seen = performance.now(); }
    aim = dy > 0 ? Math.min(limit, aim + dy) : Math.max(limit, aim + dy);
    if (!soft) soft = requestAnimationFrame(follow);
    return aim === limit;
  }
  const where = () => (soft ? aim : scrollY);

  let held = null;   // the place that has already waited once
  function step(dir) {
    if (moving) return;
    drop();
    const v = view();
    if (dir > 0 && v && v.id !== 'v-projects' && held !== Math.round(scrollY) && window.hurry?.now()) { held = Math.round(scrollY); return; }   // finish what is being revealed
    held = null;
    const list = stops(dir);
    const next = dir > 0 ? list.find((p) => p.at > scrollY + 8) : [...list].reverse().find((p) => p.at < scrollY - 8);
    const y = next ? next.y : dir > 0 ? max() : 0;
    if (Math.abs(y - scrollY) < 2) return;
    /* going back, a section is shown finished */
    glide(y, dir < 0 && v?.id !== 'v-projects' ? () => [120, 450].forEach((ms) => setTimeout(() => window.hurry?.now(), ms)) : null);
  }

  const popup = () => [...document.querySelectorAll('dialog[open]')].some((d) => d.getClientRects().length);   // one that is on screen
  /* leave alone: pop-ups, and anything under the pointer that can still scroll by itself */
  const own = (el, dy) => {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.matches('dialog[open], .gate, [role="dialog"]')) return true;
      if (el.scrollHeight - el.clientHeight > 4 && /auto|scroll/.test(getComputedStyle(el).overflowY)
        && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2)) return true;
    }
    return false;
  };

  /* A gesture either scrolls inside a tall section or moves one step, never both. A trackpad keeps sending a swipe
     for a second or two, so only a NEW push counts: a pause, a change of direction, a clear speed-up while the last
     one is coasting, or the steady notches of a mouse wheel. */
  let last = 0, since = 0, sign = 0, recent = [], limit = null, free = null;   // free: this gesture is the browser's
  addEventListener('wheel', (e) => {
    if (off() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || popup() || own(e.target, e.deltaY)) return;
    const t = e.timeStamp, px = e.deltaY * (e.deltaMode === 1 ? 16 : 1), d = Math.abs(px), dir = Math.sign(px);
    const notches = d >= 40 && recent.length > 2 && recent.every((x) => x === d) && t - since > 800;
    if (t - last > 180 || dir !== sign) free = null;
    const fresh = d >= 4 && (t - last > 180 || dir !== sign || notches || (t - since > 650 && recent.length > 1 && d > Math.min(...recent) * 2.5 + 15));
    if (d >= 4) { last = t; sign = dir; }
    recent = fresh ? [d] : [...recent.slice(-5), d];
    if (fresh || free === null) free = !moving && natural(dir);
    if (free) { drop(); limit = null; if (fresh) since = t; return; }   // case study content: untouched
    e.preventDefault();
    if (fresh) {
      since = t;
      limit = moving ? null : room(dir, where());
      if (limit === null) step(dir);
    }
    if (limit !== null && dir === sign && nudge(px, limit)) { limit = null; since = t; }   // at the edge: the rest of this swipe is spent
  }, { passive: false, capture: true });

  addEventListener('keydown', (e) => {
    if (off() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || popup()) return;
    const t = e.target.closest ? e.target : null;
    if (t?.closest('input, textarea, select, [contenteditable], [role="tablist"], [role="menu"], [role="dialog"]')) return;
    if (e.key === ' ' && t?.closest('button, a, summary, [tabindex="0"]')) return;
    const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1
      : e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!dir || (!moving && natural(dir))) return;
    e.preventDefault();
    if (moving) return;
    const inside = room(dir, where());
    if (inside !== null) nudge(dir * (e.key.startsWith('Arrow') ? 80 : innerHeight * 0.85), inside);
    else if (!e.repeat) step(dir);
  });

  /* a click, a touch or a new page takes over from a move that is under way */
  ['pointerdown', 'touchstart', 'hashchange'].forEach((n) => addEventListener(n, () => { cancel(); drop(); limit = null; held = null; }, { passive: true, capture: true }));
  [calm, fine].forEach((m) => m.addEventListener('change', mark));
  new MutationObserver(mark).observe(root, { attributes: true, attributeFilter: ['class'] });
  addEventListener('hashchange', () => setTimeout(mark, 0));
  addEventListener('load', mark);
  mark();
  window.pager = { stops, step, room, natural };   // for checking
})();
