/* Home, featured projects while the site is locked: the text and the button of a card are there from the start, and the product screen
   plays a tiny round of the game (pixel-game.js) by itself. The screen starts under the same pixel field as the hero (home.js),
   each square in the colour of the part of the product it covers. Two pixels fall, one after the other, and each one she catches makes the
   field sink. Once the screen is fully visible (the sneak peek) the field rises again and locks it.
   The button and the locked screen are one action: same lock, same words, they light up together and both open the password pop-up.
   Plays once per card, the first time it is on screen; a click skips to the end. With Reduce motion the screen is simply covered. */
window.mountPeek = (card, { href }) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CATCHES = 2, FALL = 850, EVERY = 800;   // pixels to catch, and in milliseconds: how long one falls, time between two
  const PEEK = 1000, CLEAR = 950, RISE = 1300;  // the screen fully visible, the field sinking away, the field rising again

  // everything happens inside the product screen. Stills only: nothing plays or loads behind the blur
  const screen = card.querySelector('.pj-shot'), button = card.querySelector('.pj-copy a[href]'), original = screen.innerHTML;
  const poster = href === '#work-anchorage-tax' ? 'img/proto/tax-demo-hero.jpg' : screen.querySelector('video').getAttribute('poster');
  screen.innerHTML = `<img src="${poster}" alt="">`;
  const content = screen.firstChild;
  screen.classList.add('hm-locked', 'is-cover');

  const veil = document.createElement('div');
  veil.className = 'hm-veil';
  veil.innerHTML = `<canvas aria-hidden="true"></canvas>
    <div class="hm-lock"><span class="hm-lock-ic"><span class="ds-icon" data-icon="lock-simple" aria-hidden="true"></span></span>
    <p class="hm-lock-t">${still ? 'This project is locked' : 'That was your sneak peek'}</p><p class="hm-lock-d">Unlock to read the case study</p></div>`;
  screen.append(veil);
  const canvas = veil.querySelector('canvas'), x = canvas.getContext('2d'), off = new AbortController();
  const ask4it = () => window.siteGate.ask(href, button);
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', (e) => { e.preventDefault(); ask4it(); }, { signal: off.signal });
  // pointing at one lights up both
  const hot = (on) => { card.classList.toggle('is-hot', on); if (on && !still && phase === 'done' && !hop) { hop = 690; ask(); } };
  for (const el of [button, veil]) {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && screen.classList.contains('is-ready')) hot(true); }, { signal: off.signal });
    el.addEventListener('pointerleave', () => hot(false), { signal: off.signal });
  }
  // the screen locks and the button takes the same lock, at the same moment
  const icon = button.querySelector('.ds-button__icon'), arrow = icon.dataset.icon;
  const lock = () => { screen.classList.add('is-ready'); icon.dataset.icon = 'lock-simple'; button.classList.add('hm-locks'); };

  /* ---- the scene ---- */
  let W = 0, H = 0, U = 9, cols = {}, art = null, raf = 0, wait = 0, last = 0;
  let phase = 'cover', clock = 0, played = false, hop = 0, pop = 0, purseLift = 0, sparks = [], landed = 0;
  const clamp = (v) => Math.min(1, Math.max(0, v)), soft = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  const SPRITE = ['...HHHHH...', '..HHHHHHH..', '.HHSSSSSHH.', '.HHSESESHH.', '.HHSSSSSHH.', '.HHSSMSSHH.', '.HHHSSSHHH.', '.HHJWWWJHH.', '..JJWWWJJ..', '.SJJJWJJJS.', '...JJ.JJ...'];
  const RAISED = [...SPRITE.slice(0, 8), 'JJJJWWWJJJJ', '...JJWJJ...'];   // both arms raised: no hands at her sides
  const PURSE = ['....KKK....', '..KK...KK..', 'RRRRRRRRRRR', '.RRRRYRRRR.', '.RRRRRRRRR.', '..RRRRRRR..'];
  const INK = { H: '#8A5232', S: '#FFD23F', E: '#14121F', M: '#B8434E', J: '#3A3752', W: '#FFFFFF', K: '#E8A0A8', R: '#B8434E', Y: '#E8B53A' };

  // drawn once each, so she can glide by fractions of a pixel without seams
  function picture(rows, arms) {
    const d = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 11 * U * d; c.height = (rows.length + 1) * U * d; g.scale(d, d);
    rows.forEach((row, r) => [...row].forEach((ch, k) => { if (INK[ch]) { g.fillStyle = INK[ch]; g.fillRect(k * U, (r + 1) * U, U, U); } }));
    if (arms) for (let r = 0; r < 9; r++) { g.fillStyle = r ? INK.J : INK.S; g.fillRect(0, r * U, U, U); g.fillRect(10 * U, r * U, U, U); }
    return c;
  }

  function build() {
    if (W && phase === 'play') shut();   // resized half-way: go straight to the end
    W = veil.clientWidth; H = veil.clientHeight; if (!W || !H) return;
    U = H < 230 ? 4 : W < 560 ? 5 : 7;
    const d = Math.min(2, devicePixelRatio || 1); canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    const css = getComputedStyle(document.querySelector('#v-home .hm-play')), token = (t) => css.getPropertyValue(`--color-${t}`).trim();   // the game's own light blues
    cols = { pixel: [token('background-accent'), token('background-primary')] };
    sow();
    const legs = (row) => picture([...RAISED, row], true);
    art = { up: [legs('...JJ.JJ...'), legs('..JJ...JJ..'), legs('...JJ.JJ...'), legs('....JJJ....')], down: picture(SPRITE), purse: picture(PURSE) };
    ask();
  }

  /* the round, in milliseconds from the start */
  const caughtAt = (i) => FALL + i * EVERY, placeOf = (i) => W * [0.25, 0.82][i];
  const BACK = caughtAt(CATCHES - 1) + CLEAR + PEEK, END = BACK + RISE;   // the field starts to rise again; the end
  function where(t) {
    // under each pixel just before it lands
    const stops = [[0, -7 * U]];
    for (let i = 0; i < CATCHES; i++) stops.push([caughtAt(i) - 140, placeOf(i)], [caughtAt(i) + 40, placeOf(i)]);
    const k = stops.findIndex((s, i) => i && s[0] > t);
    if (k < 0) return stops.at(-1)[1];
    const [t0, a] = stops[k - 1], [t1, b] = stops[k];
    return mix(a, b, soft((t - t0) / (t1 - t0)));
  }
  /* one hop, u from 0 to 1. She always stays upright and keeps her shape */
  const jump = (u) => (u > 0 && u < 1 ? Math.pow(Math.sin(u * Math.PI), 1.4) : 0);
  function pixel(px, py, k) {   // the same pixel as in the game: a faint trail above, a glint in the corner
    const s = U * 4; x.fillStyle = cols.pixel[k % 2];
    x.globalAlpha = 0.25; x.fillRect(px - s / 4, py - s, s / 2, s / 2);
    x.globalAlpha = 1; x.fillRect(px - s / 2, py, s, s);
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(px - s / 2, py, s / 4, s / 4);
  }
  function burst(px, py, k) { for (let i = 0; i < 6; i++) sparks.push({ x: px, y: py, vx: (i - 2.5) * 44, vy: -90 - (i * 37 % 60), life: 1, fill: cols.pixel[k % 2] }); }

  /* the pixel field of the hero. Every square has its own moment (noise) to grow or shrink, so the field thins out into loose squares
     at its edge. Each one has the average colour of what it covers, a little brighter: enough to sense the product, not to read it */
  let S = 16, cells = [], calm = 0, mean = [40, 43, 46];
  function sow() {
    S = W < 480 ? 12 : 16;
    const nx = Math.ceil(W / S), ny = Math.ceil(H / S); let tint = null;
    if (content.naturalWidth) {
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = nx * 4; c.height = ny * 4;
      g.imageSmoothingQuality = 'high'; g.drawImage(content, 0, 0, c.width, c.height);
      try {
        const d = g.getImageData(0, 0, c.width, c.height).data;
        tint = Array.from({ length: nx * ny }, (_, n) => {
          const sum = [0, 0, 0];
          for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const at = ((Math.floor(n / nx) * 4 + j) * c.width + n % nx * 4 + i) * 4; for (let k = 0; k < 3; k++) sum[k] += d[at + k] / 16; }
          return sum;
        });
        mean = [0, 1, 2].map((k) => tint.reduce((a, v) => a + v[k], 0) / tint.length);
      } catch { tint = null; }
    }
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    cells = [];
    for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) {
      const cx = ((i + 0.5) * S - W / 2) / (W * 0.46), cy = ((r + 0.5) * S - H / 2) / (H * 0.4);
      const k = rnd(), tone = k < 0.012 ? 0.3 : k > 0.55 ? 0.09 : 0.14;   // two tones and a few stronger squares, as in the hero
      const lit = (v) => mix(Math.min(255, v * 1.5), 255, tone);
      cells.push({ x: i * S, y: H - (ny - r) * S, up: (ny - 1 - r) / ny, noise: rnd(), k, rgb: (tint ? tint[r * nx + i] : mean).map(lit), flat: mean.map((v) => mix(v, 255, tone * 0.7)), near: 1 - soft((Math.hypot(cx, cy) - 0.55) / 0.6) });
    }
  }
  const flow = (u) => (u <= 0 ? 0 : Math.min(1, (1 - Math.exp(-5.4 * u) * (1 + 5.4 * u)) * 1.04));   // easing in and out; u in seconds
  // how high the field stands, from 0 (gone) to 1 (the whole screen)
  const level = () => {
    if (phase !== 'play') return 1;
    if (clock >= BACK) return soft((clock - BACK) / RISE);
    return 1 - 0.46 * flow((clock - caughtAt(0)) / 1000) - 0.54 * flow((clock - caughtAt(1)) / 1000);
  };
  function field(dt) {
    const FADE = 0.5, at = level(); if (at <= 0) return;
    calm += ((screen.classList.contains('is-ready') ? 1 : 0) - calm) * (still ? 1 : 1 - Math.exp(-dt / 220));   // quieter behind the message
    for (const o of cells) {
      const density = clamp((at * (1 + FADE) - o.up) / FADE) * 1.25, t = clamp((density - o.noise) * 4);
      if (t <= 0) { if (o.k > 0.975 && at < 1 && density > 0) { x.fillStyle = `rgb(${o.rgb.map(Math.round)})`; x.fillRect(o.x + S * 0.3, o.y + S * 0.3, S * 0.4, S * 0.4); } continue; }
      const sz = (S + 0.5) * t * (t < 1 ? 0.9 : 1), px = o.x + (S - sz) / 2, py = o.y + (S - sz) / 2;
      const quiet = calm * o.near * 0.75;
      x.fillStyle = `rgb(${o.rgb.map((v, c) => Math.round(mix(v, o.flat[c], quiet)))})`; x.fillRect(px, py, sz, sz);
    }
    x.globalAlpha = 1;
  }
  function draw(now) {
    raf = 0; if (!art) return;
    const dt = Math.max(0, Math.min(34, now - last)); last = now;   // a hiccup slows the scene down for a moment, it never makes it jump
    x.clearRect(0, 0, W, H); x.globalAlpha = 1;
    const base = H, size = U * 4;
    if (phase === 'play') {
      clock += dt;
      if (landed < CATCHES && clock >= caughtAt(landed)) { burst(placeOf(landed), base - 15 * U, landed); pop = 1; landed++; }
      if (landed === CATCHES && clock >= BACK) { landed++; }
      if (clock >= BACK + RISE * 0.66) lock();
      if (clock >= END) { phase = 'done'; screen.classList.add('is-cover'); }
    }

    field(dt);

    if (phase !== 'cover') {
      const at = phase === 'done' ? placeOf(CATCHES - 1) : where(clock), speed = phase === 'play' ? (where(clock + 16) - at) / 16 : 0, pace = clamp(Math.abs(speed) / 0.25);
      let lift = Math.abs(Math.sin(at / (U * 6))) * U * 0.5 * pace;
      const cheer = phase === 'play' ? (clock - caughtAt(CATCHES - 1) - 260) / 620 : 0;   // one happy hop once it is all uncovered
      if (cheer > 0 && cheer < 1) lift = jump(cheer) * 4.5 * U;
      if (hop > 0) { hop = Math.max(0, hop - dt); lift = jump(1 - hop / 690) * 3.5 * U; }
      purseLift += (lift - purseLift) * (1 - Math.exp(-dt / 45)); pop *= Math.exp(-dt / 110);

      // falling pixels, one after the other
      if (phase === 'play') {
        for (let i = landed; i < CATCHES; i++) { const f = (clock - i * EVERY) / FALL; if (f > 0) pixel(placeOf(i), mix(-size * 2, base - 15 * U - size / 2, f), i); }
      }

      const down = phase === 'done' ? 1 : soft((clock - BACK - 100) / 500);   // the purse goes away once it is over
      x.save();
      x.translate(at, base - lift);
      if (down < 0.5) x.drawImage(art.up[pace > 0.15 ? Math.floor(Math.abs(at) / (U * 4.5)) & 3 : 0], -5.5 * U, -12 * U, 11 * U, 12 * U);
      else x.drawImage(art.down, -5.5 * U, -12 * U, 11 * U, 12 * U);   // her arms drop once the purse is gone
      if (down < 0.5) { const w = 11 * U * (1 + pop * 0.12); x.globalAlpha = 1 - down * 2; x.drawImage(art.purse, -w / 2, -18 * U + pop * U * 0.8 + Math.max(-U, Math.min(U, lift - purseLift)), w, 7 * U); }
      x.restore();
    }
    sparks = sparks.filter((s) => (s.life -= dt / 450) > 0);
    for (const s of sparks) { s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; s.vy += 420 * dt / 1000; x.globalAlpha = s.life; x.fillStyle = s.fill; x.fillRect(s.x - U / 2, s.y, U * 0.8, U * 0.8); }
    x.globalAlpha = 1;
    if (phase === 'play' || hop > 0 || sparks.length || (phase === 'done' && calm < 0.99)) ask();
  }
  function ask() { if (!raf) raf = requestAnimationFrame(draw); }

  /* straight to the end: closed for good */
  function shut() { cancelAnimationFrame(wait); played = true; phase = 'done'; sparks = []; screen.classList.add('is-cover'); lock(); ask(); }
  function play() {
    if (played) return;
    played = true; if (still) return shut();
    clock = 0; phase = 'play'; last = 0; screen.classList.remove('is-cover'); draw(performance.now());
  }
  /* starts once the page and the carousel have stopped moving and the picture is ready, so nothing competes with the scene */
  let ready = false; 
  Promise.race([content.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]).then(() => { ready = true; if (W && phase !== 'play') { sow(); ask(); } });
  function settle() {
    cancelAnimationFrame(wait); let calm = 0, px = NaN, py = NaN;
    const look = () => {
      const r = screen.getBoundingClientRect();
      calm = ready && Math.abs(r.left - px) < 0.5 && Math.abs(r.top - py) < 0.5 ? calm + 1 : 0; px = r.left; py = r.top;
      if (calm > 8) play();
      else wait = requestAnimationFrame(look);
    };
    wait = requestAnimationFrame(look);
  }

  veil.addEventListener('click', () => { if (screen.classList.contains('is-ready')) ask4it(); else if (played) shut(); });

  const size = new ResizeObserver(build); size.observe(veil);
  const seen = new IntersectionObserver(([e]) => {
    const box = e.boundingClientRect, on = e.intersectionRect;   // on a short screen the picture can be taller than the window
    if (on.width >= box.width * 0.6 && on.height >= Math.min(box.height, innerHeight) * 0.6 && !played) settle();
    else if (!played) cancelAnimationFrame(wait);
    else if (!e.isIntersecting && played && !screen.classList.contains('is-ready')) shut();   // scrolled away half-way
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] });
  seen.observe(screen);
  if (still) shut();

  return { remove() {
    size.disconnect(); seen.disconnect(); off.abort(); cancelAnimationFrame(raf); cancelAnimationFrame(wait); veil.remove();
    screen.innerHTML = original; button.removeAttribute('aria-haspopup'); button.classList.remove('hm-locks'); icon.dataset.icon = arrow; card.classList.remove('is-hot');
    screen.classList.remove('hm-locked', 'is-ready', 'is-cover');
  } };
};
