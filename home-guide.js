/* Home: the minifigure from the game walks the AI steps and the skills, builds each pixel picture and acts it out. */
(() => {
  const home = document.getElementById('v-home'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPRITE = ['...HHHHH...', '..HHHHHHH..', '.HHSSSSSHH.', '.HHSESESHH.', '.HHSSSSSHH.', '.HHSSMSSHH.', '.HHHSSSHHH.', '.HHJWWWJHH.', '..JJWWWJJ..', '.SJJJWJJJS.', '...JJ.JJ...'];
  const STRIDE = '..JJ...JJ..';
  const INK = { H: '#8A5232', S: '#FFD23F', E: '#14121F', M: '#B8434E', J: '#3A3752', W: '#FFFFFF' };
  // the figure sits inside a larger grid, so there is room for what it holds
  const PX = 4, SIZE = 11 * PX, COLS = 19, ROWS = 17, OX = 4, OY = 6;

  function guide(host, stops, acts, before, pace = { walk: 340, run: 420, hold: 2.4 }) {
    let onGone = () => {};
    const me = document.createElement('canvas');
    me.className = 'gd-me'; me.setAttribute('aria-hidden', 'true'); me.width = COLS * PX; me.height = ROWS * PX;
    host.classList.add('gd-host'); host.prepend(me);
    const g = me.getContext('2d'), css = getComputedStyle(host), token = (n) => css.getPropertyValue(`--color-${n}`).trim();
    const built = new Set();
    let x = -SIZE, y = 0, tx = -SIZE, ty = 0, active = -1, raf = 0, last = 0, since = 0;

    const cell = (c, r, w = 1, h = 1, colour) => { if (colour) g.fillStyle = colour; g.fillRect(c * PX, r * PX, w * PX, h * PX); };
    const map = (rows, c, r, colour) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') cell(c + i, r + j, 1, 1, colour); }));
    const arm = (side) => { const s = side > 0 ? 13 : 5; cell(s + side, 14, 1, 1, INK.J); cell(s + side * 2, 13, 1, 1, INK.J); cell(s + side * 2, 12, 1, 1, INK.S); };

    // what the figure does at each stop; t is seconds since it started
    const ACTS = {
      // reads the domain through a magnifying glass
      lens(t) { const d = Math.round(Math.sin(t * 4)); map(['.###.', '#...#', '#...#', '#...#', '.###.'], 14 + d, 8, token('text-primary')); cell(14, 14, 1, 1); cell(13, 15, 1, 1); },
      // sends pixels up into the screen
      place(t) { arm(1); for (let k = 0; k < 3; k++) { const p = (t * 1.2 + k / 3) % 1; cell(15 + (k % 2), Math.round(11 - p * 11), 2, 2, k === 1 ? token('background-accent') : token('background-primary')); } },
      // hammers it together
      hammer(t) {
        const down = Math.floor(t * 5) % 2, wood = '#C98B4F', steel = token('text-primary');
        arm(1);
        if (down) { cell(15, 13, 3, 1, wood); cell(17, 11, 2, 5, steel); cell(18, 9, 1, 1, token('background-primary')); cell(16, 8, 1, 1); }
        else { cell(15, 8, 1, 4, wood); cell(13, 6, 5, 2, steel); }
      },
      // little sparks of AI help
      spark(t) { [[1, 8], [16, 5], [16, 12]].forEach(([c, r], k) => { const on = Math.sin(t * 5 + k * 2) > -0.2; g.fillStyle = k === 1 ? token('background-accent') : token('background-primary'); if (on) { cell(c + 1, r, 1, 3); cell(c, r + 1, 3, 1); } else cell(c + 1, r + 1); }); },
      // passes a task from one step to the next
      flow(t) {
        cell(0, 9, 3, 3, token('background-primary')); cell(16, 9, 3, 3);
        const path = [[3, 9], [4, 7], [6, 5], [8, 4], [10, 4], [12, 5], [14, 7], [15, 9]], n = Math.floor(t * 9) % (path.length + 2);
        path.forEach(([c, r], k) => cell(c, r, 1, 1, k === n ? token('text-primary') : token('background-accent')));
      },
      // asks and listens
      talk(t) { const ink = token('text-primary'); map(['.######.', '#......#', '#......#', '.######.', '.#......'], 11, 0, ink); for (let k = 0; k < Math.floor(t * 3) % 4; k++) cell(13 + k * 2, 1.5, 1, 1, token('background-primary')); },
      // stacks components into a system
      stack(t) { arm(1); const n = Math.min(4, 1 + Math.floor(t * 2.5)); for (let k = 0; k < n; k++) cell(16, 14 - k * 3, 3, 2.5, k % 2 ? token('background-accent') : token('background-primary')); },
      // runs the workshop: arms up, sticky notes everywhere
      cheer(t) { arm(1); arm(-1); [[0, 8], [16, 7], [8, 1], [0, 2], [15, 1]].forEach(([c, r], k) => { if (t > k * 0.25) cell(c, r + Math.round(Math.sin(t * 4 + k) / 2), 3, 3, k % 2 ? INK.S : token('background-accent')); }); },
    };

    function draw(t, walking) {
      g.clearRect(0, 0, me.width, me.height);
      const blink = !walking && (t % 2.6) > 2.45, leg = walking && Math.floor(t * 8) % 2;
      SPRITE.forEach((row, r) => [...(r === 10 && leg ? STRIDE : row)].forEach((ch, c) => { const k = ch === 'E' && blink ? 'S' : ch; if (INK[k]) cell(OX + c, OY + r, 1, 1, INK[k]); }));
      if (!walking && active >= 0 && (still || t > 0.45)) ACTS[acts[active]](still ? 1.7 : Math.min(t - 0.45, 4));   // acts for a few seconds, then holds the pose
    }
    const place = (lift) => { me.style.transform = `translate(${Math.round(x) - OX * PX}px, ${Math.round(y - lift) - OY * PX}px)`; };
    function build(i) { if (!built.has(i)) { built.add(i); window.pxPictures.get(stops[i]).play(); } }
    // where it stands for a given picture: centred under it
    function spot(i) {
      const h = host.getBoundingClientRect(), c = stops[i].querySelector('canvas').getBoundingClientRect();
      return { x: c.left - h.left + c.width / 2 - SIZE / 2, y: c.bottom - h.top + 8 };
    }
    const offLeft = () => -host.getBoundingClientRect().left - SIZE - 12;
    const row = () => Math.abs(spot(0).y - spot(stops.length - 1).y) < 2;
    const HOLD = pace.hold;   // seconds spent on each action before moving to the next
    let arrived = 0, gone = false, leaving = false, done = false;   // done: the one round is over, from here on it only moves when asked
    const visited = new Set();
    // standing still: put it back at its point without any motion
    function rest() { if (gone) { me.style.opacity = 0; return; } const s = spot(active); x = tx = s.x; y = ty = s.y; me.style.opacity = 1; draw(still ? 0 : 4.45, false); place(0); }
    function go(i) { active = i; arrived = 0; const s = spot(i); tx = s.x; ty = s.y; }
    /* scrolling on during the round finishes it (see pager.js): every picture built, the figure resting */
    let hurried = null;
    const finishRound = () => { if (done) return; done = true; stops.forEach((_, k) => build(k)); active = stops.length - 1; if (row()) gone = true; leaving = false; stop(); rest(); onGone(); };
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      const s = spot(active); tx = s.x; ty = s.y; y = ty;
      // the run towards the game: off the right side of the screen
      if (leaving) {
        x += pace.run * dt; draw(now / 1000, true); place(Math.floor(now / 90) % 2 * 3);
        if (x > innerWidth - host.getBoundingClientRect().left + SIZE) { leaving = false; stop(); rest(); onGone(); }
        return;
      }
      const dx = tx - x, step = pace.walk * dt;
      x = Math.abs(dx) <= step ? tx : x + Math.sign(dx) * step;
      if (x !== tx) { draw(now / 1000, true); place(Math.floor(now / 120) % 2 * 2); return; }
      if (!arrived) arrived = now;
      since = arrived;
      const t = (now - arrived) / 1000;
      if (t > 0.18) build(active);   // the jump bumps the picture into being
      draw(t, false); place(t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 22 : 0);
      visited.add(active);
      if (!done && active === stops.length - 1 && t > HOLD && (row() || visited.size === stops.length)) { done = gone = leaving = true; hurried?.(); return; }
      // the first round: side by side it carries on by itself, stacked it follows the scroll
      if (!done && t > HOLD) {
        if (row() && active < stops.length - 1) go(active + 1);
        else if (row() || visited.size === stops.length) { done = true; hurried?.(); }
      }
      if (done && t > 4.5) { stop(); rest(); }
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    // leaving before the round is over starts it again next time; after it, everything stays built
    function reset() { stop(); if (done) return; built.forEach((i) => window.pxPictures.get(stops[i]).reset()); built.clear(); visited.clear(); active = -1; me.style.opacity = 0; }
    function update() {
      if (home.hidden || !host.offsetWidth) return stop();
      const h = host.getBoundingClientRect(), vh = innerHeight;
      if (h.bottom < 0 || h.top > vh) return reset();
      const side = row();
      host.classList.toggle('gd-row', side);
      host.style.setProperty('--gd-floor', `${spot(0).y + SIZE}px`);
      if (still) { done = true; if (active < 0) active = stops.length - 1; stops.forEach((_, k) => build(k)); return rest(); }
      if (done) { if (!raf) rest(); return; }
      if (side) {
        // starts once the whole row, floor included, is on screen
        if (active < 0) {
          if (h.top + spot(0).y + SIZE > vh - 8 || before?.busy()) return;   // one girl: wait for her to arrive from above
          go(0); x = offLeft(); me.style.opacity = 1;
        }
      } else {
        // stacked: it goes to the picture nearest the middle of the screen
        const near = stops.map((_, k) => Math.abs(h.top + spot(k).y - vh * 0.5));
        const k = near.indexOf(Math.min(...near));
        if (near[k] > vh * 0.45) return;
        if (k !== active) { if (active < 0 && before?.busy()) return; const first = active < 0; go(k); x = first ? offLeft() : tx - 56; me.style.opacity = 1; }
      }
      run();
      if (!done && !hurried) hurried = window.hurry?.add({ el: host, rush: () => { finishRound(); hurried?.(); } });
    }
    // click, tap or press Enter on any point to see that one again
    function show(k) {
      done = true; gone = leaving = false;
      stops.forEach((_, i) => build(i));
      if (still) { active = k; return rest(); }
      if (active < 0 || me.style.opacity === '0') { active = k; const s = spot(k); x = s.x - 56; me.style.opacity = 1; }
      window.pxPictures.get(stops[k]).play();
      go(k); run();
    }
    stops.forEach((el, k) => {
      el.tabIndex = 0;
      el.addEventListener('click', () => show(k));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(k); } });
    });
    me.addEventListener('click', () => show(active));
    addEventListener('scroll', update, { passive: true });
    addEventListener('hashchange', update);
    new ResizeObserver(update).observe(host);
    update();
    return {
      // still on its round, with the floor it walks on in view
      busy: () => !!raf && (leaving || !done) && host.getBoundingClientRect().top + spot(stops.length - 1).y > 72,
      then(fn) { onGone = fn; },
      update,
    };
  }
  const ai = guide(home.querySelector('.hm-build'), [...home.querySelectorAll('.hm-step')], ['lens', 'place', 'hammer']);
  const expertise = guide(home.querySelector('.hm-skills'), [...home.querySelectorAll('.hm-skill')], ['spark', 'flow', 'talk', 'stack', 'cheer'], ai, { walk: 560, run: 700, hold: 1.3 });
  ai.then(expertise.update);
})();
