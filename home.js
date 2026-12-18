/* Home: the waving figure, the pixel edge under the hero, the one-scroll jumps to the game and the work,
   and the featured projects (the Projects page's own bands). */
(() => {
  const home = document.getElementById('v-home'), $ = (s) => home.querySelector(s);
  const hero = $('.hm-top'), canvas = $('.hm-pix'), x = canvas.getContext('2d'), play = $('.hm-play');
  const wave = $('.hm-wave img'), waveBtn = $('.hm-wavebtn'), header = document.querySelector('header.appbar');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GO = 'img/home-wave.png', STOP = 'img/home-wave-still.png';

  /* featured projects: the same full-width bands as the Projects page, with the same live recordings */
  // the button under the hero takes you to the featured projects, clear of the header
  $('.hm-invite').addEventListener('click', () => window.scrollTo({ top: $('.hm-work').getBoundingClientRect().top + scrollY - 64, behavior: still ? 'auto' : 'smooth' }));
  const featured = $('#hm-featured'), count = $('.hm-count'), arrows = [...home.querySelectorAll('[data-step]')];
  const picks = ['anchorage-tax', 'anchorage-invoices'].map((id) => cases.find((c) => c.id === id));
  featured.innerHTML = picks.map((c) => pjCard(c, 0)).join('').replaceAll('"pj-anchorage', '"hm-pj-anchorage');
  const slides = [...featured.children];
  slides.forEach((el, i) => { el.setAttribute('role', 'group'); el.setAttribute('aria-roledescription', 'slide'); });

  /* two slides side by side: the arrows, a swipe or a trackpad move between them */
  let current = -1;
  function mark(i) {
    if (i === current) return;
    current = i;
    count.textContent = `${i + 1} of ${slides.length}`;
    arrows.forEach((b) => { b.disabled = i + Number(b.dataset.step) < 0 || i + Number(b.dataset.step) >= slides.length; });
  }
  function show(i) {
    const to = Math.min(slides.length - 1, Math.max(0, i));
    mark(to);
    featured.scrollTo({ left: slides[to].offsetLeft - slides[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  featured.addEventListener('scroll', () => {
    const max = featured.scrollWidth - featured.clientWidth;
    if (max > 0) mark(Math.round((featured.scrollLeft / max) * (slides.length - 1)));
  }, { passive: true });
  // only the arrow that leads somewhere is shown, so focus moves to it once the other one goes
  arrows.forEach((b) => b.addEventListener('click', () => { show(current + Number(b.dataset.step)); arrows.find((a) => !a.disabled)?.focus({ preventScroll: true }); }));
  // a mouse has no sideways swipe, so the cards can also be dragged
  let drag = null, dragged = false;
  const rest = () => { featured.style.scrollSnapType = ''; };
  featured.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a, button')) return;
    drag = { x: e.clientX, left: featured.scrollLeft, from: current };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 6) return;
    dragged = true; featured.classList.add('is-dragging'); featured.style.scrollSnapType = 'none';
    featured.scrollLeft = drag.left - dx;
  });
  const drop = (e) => {
    if (!drag) return;
    const { x: x0, from } = drag, dx = e.clientX - x0; drag = null; featured.classList.remove('is-dragging');
    if (!dragged) return;
    show(from + (Math.abs(dx) > 60 ? -Math.sign(dx) : 0));
    setTimeout(rest, 700);   // snapping comes back once the card has arrived
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  featured.addEventListener('dragstart', (e) => e.preventDefault());
  // letting go after a drag is not a click on the card
  featured.addEventListener('click', (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  mark(0);
  // locked: the product screens show a sneak peek, then blur (home-peek.js). The live recordings only start once the password is in
  const live = () => { pjDemo(slides[0].querySelector('.pj-shot')); pjVideos(featured); };
  if (window.siteGate.open) live();
  else {
    const veils = slides.map((el, i) => mountPeek(el, { href: `#work-${picks[i].id}` }));
    document.addEventListener('gate:open', () => { veils.forEach((v) => v.remove()); live(); }, { once: true });
  }
  featured.addEventListener('click', (e) => { const shot = e.target.closest('.pj-shot'); if (shot && !e.target.closest('button')) shot.querySelector('.pj-play')?.click(); });

  const visible = () => !home.hidden && home.getClientRects().length > 0;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let game = null, paused = false, measured = false, raf = 0, W = 0, H = 0, cells = [], t0 = performance.now();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // pixel colours come from the theme's tokens
  const css = getComputedStyle(home.querySelector('.hm')), token = (n) => css.getPropertyValue(`--color-${n}`).trim();
  let tone = {};
  const S = 16;
  // how full each row is above the figure's base: a slow fade out of the hero instead of a hard first line
  const FADE = [0.03, 0.07, 0.13, 0.22, 0.34, 0.48];
  let figL = 0, figR = 0;   // where the figure's base is

  /* the pixel field fills whatever is left of the first screen, under the hero */
  function build() {
    if (!visible()) return;
    tone = { accent: token('background-accent'), primary: token('background-primary'), link: token('text-link') };
    W = canvas.clientWidth;
    // the field starts right at the figure's base (it has no empty margin), or under the text if that reaches lower
    const bottom = hero.getBoundingClientRect().bottom + scrollY;
    const edge = Math.max(wave.getBoundingClientRect().bottom, $('.hm-contact').getBoundingClientRect().bottom + 8) + scrollY - 2;
    $('.hm-pixwrap').style.marginTop = Math.round(edge - FADE.length * S - bottom) + 'px';
    H = Math.max(144, Math.round(innerHeight - edge)) + FADE.length * S;
    canvas.style.height = H + 'px';
    const fig = wave.getBoundingClientRect();   // the base spans these shares of the picture
    figL = fig.left + fig.width * (71 / 436); figR = fig.left + fig.width * (367 / 436);
    const d = devicePixelRatio || 1; canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    seed = 7; cells = [];
    for (let r = 0; r * S < H; r++) for (let i = 0; i * S < W; i++) cells.push({ x: i * S, y: (Math.ceil(H / S) - 1 - r) * S, r, noise: rnd(), k: rnd() });
    ask();
  }
  function draw() {
    raf = 0;
    if (!visible()) return;
    const load = still ? 1 : clamp((performance.now() - t0) / 1400), p = still ? 0 : clamp(scrollY / (H * 0.8)), rows = Math.ceil(H / S);
    x.clearRect(0, 0, W, H);
    for (const o of cells) {
      // rows counted from the top: loose, faint specks that thicken towards the figure's base, then fill towards the bottom
      const top = rows - 1 - o.r, h = o.r / rows, rise = Math.min(1, (top + 1) / (FADE.length + 1));
      let density = FADE[top] ?? Math.max(o.r < 2 ? 1 : Math.pow(1 - h, 2.6), top === FADE.length ? 0.6 : 0.42);
      // above the base, keep the figure mostly clear: only a few pixels drift over it
      if (top < FADE.length && o.x + S > figL && o.x < figR) density *= 0.35;
      const t = (density + p * 1.35 * rise - o.noise) * 5 * load;
      if (t <= 0) { if (o.k > 0.985 && h < 0.8) { x.globalAlpha = 0.45 * load * rise; x.fillStyle = tone.accent; x.fillRect(o.x + 5, o.y + 5, 6, 6); x.globalAlpha = 1; } continue; }
      const solid = rise, sz = (S + 0.5) * clamp(t) * (0.35 + 0.65 * solid);
      // [colour, strength]: mostly pale accent, with a few stronger pixels that fade as the field fills
      const [fill, strength] = h > 0.15 && o.k < 0.1 * (1 - p)
        ? (o.k < 0.022 ? [tone.link, 0.55] : o.k < 0.04 ? [tone.primary, 1] : [tone.accent, 1])
        : [tone.accent, o.k > 0.55 ? 0.24 : 0.42];
      x.globalAlpha = (0.25 + 0.75 * solid) * strength; x.fillStyle = fill;
      x.fillRect(o.x + (S - sz) / 2, o.y + (S - sz) / 2, sz, sz);
      x.globalAlpha = 1;
    }
    // the header steps aside so the game gets the whole screen, and comes back when a round ends
    const g = play.getBoundingClientRect();
    header.classList.toggle('hm-away', !play.classList.contains('pxg-over') && g.top < header.offsetHeight + 8 && g.bottom > innerHeight * 0.4 && !header.contains(document.activeElement));
    const r = waveBtn.getBoundingClientRect(), want = !still && !paused && r.bottom > r.height * 0.6 ? GO : STOP;
    if (wave.getAttribute('src') !== want) wave.src = want;
    if (load < 1) ask();
  }
  function ask() { if (!raf) raf = requestAnimationFrame(draw); }

  waveBtn.addEventListener('click', () => { paused = !paused; waveBtn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation'); ask(); });

  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', build);
  header.addEventListener('focusin', () => header.classList.remove('hm-away'));
  document.fonts?.ready.then(build);
  wave.addEventListener('load', () => { if (!measured) { measured = true; build(); } });

  /* arriving on Home sets everything up; leaving it removes the game and its listeners */
  let shown = null;
  function sync() {
    const now = !home.hidden;
    if (now === shown) return;
    shown = now;
    if (now) {
      game = mountPixelCollector(document.getElementById('hm-game'), { runIn: true });
      t0 = performance.now(); requestAnimationFrame(build);
    } else {
      game?.destroy(); game = null; header.classList.remove('hm-away'); wave.src = STOP;
    }
  }
  new MutationObserver(sync).observe(home, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('hashchange', sync);
  sync();
})();
