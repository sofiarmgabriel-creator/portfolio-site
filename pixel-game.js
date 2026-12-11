/* Pixel Collector: a short catch game. Self-contained.
   const game = mountPixelCollector(element);   game.destroy() removes every listener, observer and loop.
   A clean run takes about 16 seconds. */
function mountPixelCollector(root, { onSkip, runIn = false } = {}) {
  const GOAL = 10;      // pixels per game; the game ends once all of them have fallen
  const FALL = 2.1;        // seconds from top to floor
  const EVERY = 1.5;       // seconds between pixels
  const SPEED = 0.85;      // player speed, game widths per second
  // colours come from the theme around the game
  const css = getComputedStyle(root), token = (n, fallback) => css.getPropertyValue(`--color-${n}`).trim() || fallback;
  const PRIMARY = token('background-primary', '#90b6c9'), ACCENT = token('background-accent', '#accede');
  const TEXT = token('text-primary', '#f6f7f8'), MUTED = token('text-secondary', '#b7babb');
  const COLORS = [ACCENT, PRIMARY, ACCENT, PRIMARY, TEXT];
  // the character: long brown hair, black jacket, like the minifigure above
  const SPRITE = [
    '...HHHHH...',
    '..HHHHHHH..',
    '.HHSSSSSHH.',
    '.HHSESESHH.',
    '.HHSSSSSHH.',
    '.HHSSMSSHH.',
    '.HHHSSSHHH.',
    '.HHJWWWJHH.',
    '..JJWWWJJ..',
    '.SJJJWJJJS.',
    '...JJ.JJ...',
  ];
  // her open purse, held up over her head while a game is on
  const PURSE = [
    '....KKK....',
    '..KK...KK..',
    'RRRRRRRRRRR',
    '.RRRRYRRRR.',
    '.RRRRRRRRR.',
    '..RRRRRRR..',
  ];
  const PURSE_INK = { K: '#E8A0A8', R: '#B8434E', Y: '#E8B53A' };
  const RIM = 4;   // rows from her head up to the purse's opening
  // result by score: [lowest score, headline, message, emoji]
  const RESULTS = [
    [GOAL, 'Pixel perfection!', 'Someone knows what they\u2019re doing!', '\u{1F3C6}'],
    [7, 'Pretty close!', 'A few pixels slipped away. Nobody\u2019s perfect, right?', '\u{1F44F}'],
    [4, 'Back to the drawing board!', 'Every good design takes a few iterations.', '\u270F\uFE0F'],
    [0, 'Well, that didn\u2019t quite click.', 'Maybe pixels aren\u2019t your thing. Yet.', '\u{1F648}'],
  ];
  const INK = { H: '#8A5232', S: '#FFD23F', E: '#14121F', M: '#B8434E', J: '#3A3752', W: '#FFFFFF' };

  root.classList.add('pxg');
  root.innerHTML = `
    <div class="pxg-top">
      <h2 class="pxg-title">Pixel Collector</h2>
      <p class="pxg-score"><span class="pxg-sr">Score </span><b data-score>0/${GOAL}</b></p>
    </div>
    <div class="pxg-stage" tabindex="-1" aria-label="Game area. Move with the left and right arrow keys, or A and D.">
      <canvas aria-hidden="true"></canvas>
      <div class="pxg-panel">
        <p class="pxg-brand">Pixel Collector</p>
        <span class="pxg-emoji" aria-hidden="true" hidden></span>
        <h3 class="pxg-head" hidden></h3>
        <p class="pxg-msg">Catch ${GOAL} falling pixels.</p>
        <button type="button" class="ds-button pxg-btn" data-variant="primary" data-play><span class="ds-button__label">Play</span></button>
      </div>
    </div>
    <div class="pxg-touch">
      <button type="button" class="ds-button ds-icon-button" data-variant="secondary" data-dir="-1" aria-label="Move left"><span class="ds-icon ds-button__icon" data-icon="arrow-left" aria-hidden="true"></span></button>
      <button type="button" class="ds-button ds-icon-button" data-variant="secondary" data-dir="1" aria-label="Move right"><span class="ds-icon ds-button__icon" data-icon="arrow-right" aria-hidden="true"></span></button>
    </div>
    <p class="pxg-help"><span class="pxg-keys">Move with <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> · <kbd>Esc</kbd> to stop</span><span class="pxg-fingers">Use the arrows, or drag across the game</span></p>
    ${onSkip ? '<button type="button" class="ds-button pxg-skip" data-variant="secondary" data-skip><span class="ds-button__label">Scroll to skip <span aria-hidden="true">&darr;</span></span></button>' : ''}
    <p class="pxg-sr" role="status" data-live></p>`;

  const q = (s) => root.querySelector(s);
  const stage = q('.pxg-stage'), canvas = q('canvas'), g = canvas.getContext('2d');
  const panel = q('.pxg-panel'), msg = q('.pxg-msg'), head = q('.pxg-head'), emoji = q('.pxg-emoji'), playBtn = q('[data-play]'), live = q('[data-live]');
  const ac = new AbortController(), on = (el, type, fn, opt) => el.addEventListener(type, fn, { ...opt, signal: ac.signal });

  let W = 0, H = 0, unit = 4, raf = 0, last = 0, state = 'idle';
  let x = 0.5, score = 0, dropped = 0, wait = 0, spawnX = 0.5, pixels = [], sparks = [];
  const held = new Set();
  let dragX = null, visible = true;
  // runIn: she isn't there yet when the game appears; she runs in from the right and takes her place
  const arrives = runIn && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let entering = false;
  const away = () => { if (arrives) { entering = false; x = -0.2; } };

  const pw = () => SPRITE[0].length * unit, ph = () => SPRITE.length * unit, size = () => unit * 4;

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    unit = W < 480 ? 3 : W < 900 || H < 460 ? 4 : 6;
    const d = devicePixelRatio || 1;
    canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    draw();
  }
  function hud() {
    q('[data-score]').textContent = `${score}/${GOAL}`;
  }
  // each catch makes the counter pop
  function cheer() {
    const box = q('.pxg-score');
    box.classList.remove('is-hit'); void box.offsetWidth; box.classList.add('is-hit');
  }
  function spawn() {
    // never further than the player can travel before it lands
    spawnX = Math.min(0.94, Math.max(0.06, spawnX + (Math.random() * 1.1 - 0.55)));
    pixels.push({ x: spawnX, t: 0, c: COLORS[Math.floor(Math.random() * COLORS.length)] });
  }
  function burst(px, py, c) {
    for (let i = 0; i < 8; i++) sparks.push({ x: px, y: py, vx: (Math.random() - 0.5) * 180, vy: -Math.random() * 160, life: 0.45, c });
  }
  // a finished round makes room for the page's header: the section gets shorter and lines up under it (see CSS)
  const section = () => root.closest('section') || root;
  const over = (on) => section().classList.toggle('pxg-over', on);
  function start() {
    over(false); entering = false; score = 0; dropped = 0; x = 0.5; spawnX = 0.5; wait = 0.2; pixels = []; sparks = []; held.clear(); dragX = null;
    state = 'playing'; panel.hidden = true; root.classList.remove('pxg-landing'); hud(); live.textContent = 'Game started';
    stage.focus({ preventScroll: true }); run();
    fit(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  // the game's section is exactly one window tall, so lining up its top puts the whole game on screen
  function fit(smooth) {
    window.scrollTo({ top: section().getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(section()).scrollMarginTop) || 0), behavior: smooth ? 'smooth' : 'instant' });
  }
  function end(won) {
    state = won ? 'won' : 'lost'; held.clear(); dragX = null; pixels = [];
    const [, title, text, face] = RESULTS.find(([min]) => score >= min);
    emoji.textContent = face; emoji.hidden = false;
    head.textContent = title; head.hidden = false; msg.textContent = text;
    playBtn.firstElementChild.textContent = won ? 'Replay' : 'Try again';
    panel.hidden = false; live.textContent = `${score} of ${GOAL}. ${title} ${text}`; playBtn.focus({ preventScroll: true });
    over(true); fit(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function stop() {
    over(false);
    state = 'idle'; pixels = []; sparks = []; held.clear(); score = 0; dropped = 0; hud();
    head.hidden = true; emoji.hidden = true; msg.textContent = `Catch ${GOAL} falling pixels.`; playBtn.firstElementChild.textContent = 'Play'; panel.hidden = false;
    playBtn.focus({ preventScroll: true }); draw();
  }

  function step(dt) {
    const dir = (held.has(1) ? 1 : 0) - (held.has(-1) ? 1 : 0);
    if (dir) x += dir * SPEED * dt;
    else if (dragX !== null) x += Math.sign(dragX - x) * Math.min(Math.abs(dragX - x), SPEED * 1.3 * dt);
    const half = pw() / 2 / W;
    x = Math.min(1 - half, Math.max(half, x));

    wait -= dt;
    if (wait <= 0 && dropped < GOAL) { spawn(); dropped++; wait = EVERY; }

    const floor = H - 8, headY = floor - ph() - RIM * unit;   // caught at the purse's opening
    for (let i = pixels.length - 1; i >= 0; i--) {
      const p = pixels[i];
      p.t += dt / FALL;
      const px = p.x * W, py = p.t * (floor - size());
      if (py + size() >= headY && Math.abs(px - x * W) < (pw() + size()) / 2) {
        pixels.splice(i, 1); score++; burst(px, headY, p.c); hud(); cheer(); live.textContent = `${score} of ${GOAL}`;
      } else if (p.t >= 1) {
        pixels.splice(i, 1); burst(px, floor, MUTED); live.textContent = 'Missed one';
      }
    }
    // the result only appears when the last pixel has been caught or has reached the floor
    if (dropped >= GOAL && !pixels.length) end(score >= GOAL);
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.05)';
    for (let gx = 12; gx < W; gx += 24) for (let gy = 12; gy < H - 12; gy += 24) g.fillRect(gx, gy, 2, 2);
    g.fillStyle = PRIMARY; g.fillRect(0, H - 8, W, 8);
    const floor = H - 8;
    for (const p of pixels) {
      const s = size(), px = Math.round(p.x * W - s / 2), py = Math.round(p.t * (floor - s));
      g.fillStyle = p.c; g.globalAlpha = 0.25; g.fillRect(px + s / 4, py - s, s / 2, s / 2); g.globalAlpha = 1;
      g.fillRect(px, py, s, s);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(px, py, s / 4, s / 4);
    }
    const left = Math.round(x * W - pw() / 2), top = floor - ph();
    const stride = entering && Math.floor(x * W / 18) % 2;
    SPRITE.forEach((row, r) => [...(r === 10 && stride ? '..JJ...JJ..' : row)].forEach((c, i) => {
      if (c !== '.') { g.fillStyle = INK[c]; g.fillRect(left + i * unit, top + r * unit, unit, unit); }
    }));
    if (state !== 'idle') {
      const sprite = (rows, inks, x0, y0) => rows.forEach((row, r) => [...row].forEach((c, i) => { if (inks[c]) { g.fillStyle = inks[c]; g.fillRect(x0 + i * unit, y0 + r * unit, unit, unit); } }));
      // her arms reach up the sides to hold it
      for (let r = -1; r < 8; r++) { g.fillStyle = r < 0 ? INK.S : INK.J; g.fillRect(left, top + r * unit, unit, unit); g.fillRect(left + 10 * unit, top + r * unit, unit, unit); }
      sprite(PURSE, PURSE_INK, left, top - PURSE.length * unit);
    }
    for (const s of sparks) { g.globalAlpha = Math.max(0, s.life / 0.45); g.fillStyle = s.c; g.fillRect(s.x, s.y, 5, 5); }
    g.globalAlpha = 1;
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (state === 'playing') step(dt);
    if (entering) { x = Math.min(0.5, x + 0.45 * dt); entering = x < 0.5; }
    sparks = sparks.filter((s) => (s.life -= dt) > 0);
    sparks.forEach((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; });
    draw();
    if (visible && !document.hidden && (state === 'playing' || entering || sparks.length)) run();
  }
  function run() { if (!raf) { raf = requestAnimationFrame(frame); } }
  // time spent paused (off screen or in another tab) is not counted
  function resume() { last = performance.now(); if (visible && !document.hidden && (state === 'playing' || entering)) run(); }

  const KEYS = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
  on(window, 'keydown', (e) => {
    // keys are only taken while a game is running and on screen, so the page behaves normally otherwise
    if (state !== 'playing' || !visible || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { stop(); return; }
    if (!KEYS[e.key]) return;
    e.preventDefault();
    // a quick tap still takes a step; holding the key keeps moving
    if (!held.has(KEYS[e.key])) x += KEYS[e.key] * 0.035;
    held.add(KEYS[e.key]);
  });
  on(window, 'keyup', (e) => { if (KEYS[e.key]) held.delete(KEYS[e.key]); });
  on(window, 'blur', () => held.clear());
  on(document, 'visibilitychange', resume);
  on(playBtn, 'click', start);
  on(window, 'resize', () => { if (state === 'playing') fit(false); });   // a resized or turned screen keeps the game in view
  if (onSkip) on(q('[data-skip]'), 'click', onSkip);

  root.querySelectorAll('[data-dir]').forEach((b) => {
    const d = Number(b.dataset.dir), release = () => held.delete(d);
    on(b, 'pointerdown', (e) => { e.preventDefault(); held.add(d); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => on(b, t, release));
    on(b, 'contextmenu', (e) => e.preventDefault());
  });
  const drag = (e) => { const r = stage.getBoundingClientRect(); dragX = (e.clientX - r.left) / r.width; };
  on(stage, 'pointerdown', (e) => { if (state === 'playing') drag(e); });
  on(stage, 'pointermove', (e) => { if (dragX !== null) drag(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => on(stage, t, () => { dragX = null; }));

  // the landing page: title, goal and Play; she runs in from the left and waits for you
  function land() { head.hidden = true; emoji.hidden = true; msg.textContent = `Catch ${GOAL} falling pixels.`; playBtn.firstElementChild.textContent = 'Play'; panel.hidden = false; root.classList.add('pxg-landing'); }
  const arrive = new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.6) {
      if (arrives && state === 'idle' && x < 0.5) { entering = true; last = performance.now(); run(); }
    } else if (!e.isIntersecting && state === 'idle') { land(); away(); draw(); }   // the next visit starts at the landing page
  }, { threshold: [0, 0.6] });
  arrive.observe(root);

  const io = new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0.35; held.clear(); resume(); }, { threshold: [0, 0.35, 0.36, 1] });
  io.observe(stage);
  const ro = new ResizeObserver(resize); ro.observe(stage);
  away(); hud(); land(); resize();

  return {
    // read-only snapshot, used for testing
    snapshot: () => ({ state, score, dropped, x, pixels: pixels.map((p) => ({ x: p.x, t: p.t })) }),
    destroy() { over(false); arrive.disconnect(); cancelAnimationFrame(raf); raf = 0; ac.abort(); io.disconnect(); ro.disconnect(); root.innerHTML = ''; root.classList.remove('pxg', 'pxg-landing'); },
  };
}
