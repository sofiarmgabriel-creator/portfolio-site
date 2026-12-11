/* Pixel pictures on Home: loose pixels fly into place when the tile comes into view, and again on hover.
   Runs once per visit (no endless loop). With Reduce motion the finished picture is simply there. */
(() => {
  const ART = {
    insight: ['....................', '......aaaaa.........', '....aa.....aa.......', '...a.........a......', '...a.......#.a......', '...a....#..#.a......', '...a.#..#..#.a......', '...a.#..#..#.a......', '....aa.....aa.......', '......aaaaa.aa......', '.............aaa....', '..............aaa...'],
    screen: ['####################', '#.y.m..............#', '####################', '#....#.............#', '#.oo.#.aaaaaaa.....#', '#....#.............#', '#.oo.#.ooooo.ooooo.#', '#....#.ooooo.ooooo.#', '#.oo.#.ooooo.ooooo.#', '#....#.............#', '#....#.........aaa.#', '####################'],
    code: ['....................', '....................', '.....aa....mm.aa....', '....aa.....mm..aa...', '...aa.....mm....aa..', '..aa......mm.....aa.', '..aa.....mm......aa.', '...aa....mm.....aa..', '....aa..mm.....aa...', '.....aa.mm....aa....', '....................', '....................'],
    ai: ['....#....', '....#....', '...###...', '..#####..', '#########', '..#####..', '...###...', '....#..m.', '....#.mmm'],
    flow: ['###......', '###aaa...', '###..a...', '.....a...', '....mmm..', '....mmmaa', '....mmm.a', '......yyy', '......yyy'],
    research: ['..aaaa...', '.a....a..', 'a..##..a.', 'a.####.a.', 'a..##..a.', '.a....a..', '..aaaaa..', '......aa.', '.......aa'],
    system: ['####.mmmm', '####.mmmm', '####.mmmm', '####.mmmm', '.........', 'aaaa.yyyy', 'aaaa.yyyy', 'aaaa.yyyy', 'aaaa.yyyy'],
    workshop: ['...yyy...', '...yyy...', '...yyy...', '.........', '.##...mm.', '.##...mm.', '####.mmmm', '####.mmmm', '####.mmmm'],
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const home = document.getElementById('v-home');

  function picture(canvas) {
    const rows = ART[canvas.dataset.art], cols = rows[0].length, x = canvas.getContext('2d');
    let W = 0, H = 0, S = 0, dots = [], raf = 0, start = 0, state = still ? 'done' : 'loose';

    function layout() {
      W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return false;
      const d = devicePixelRatio || 1; canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      S = Math.floor(Math.min(W / cols, H / rows.length));
      const left = (W - S * cols) / 2, top = (H - S * rows.length) / 2;
      const css = getComputedStyle(canvas), ink = css.color, token = (n) => css.getPropertyValue(`--color-${n}`).trim();
      const colour = { '#': ink, o: ink, a: token('background-accent'), m: token('background-primary'), y: token('border-default') };
      // in dark mode the accent is the ink itself, so the second tone steps back to primary
      if (colour.a.toLowerCase() === token('text-link').toLowerCase()) [colour.a, colour.m] = [colour.m, colour.a];
      dots = [];
      rows.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        dots.push({ x: left + c * S, y: top + r * S, c: colour[ch], a: ch === 'o' ? 0.45 : 1,
          fx: left + c * S, fy: -S - Math.random() * H, delay: ((rows.length - r) / rows.length) * 0.45 + Math.random() * 0.15 });
      }));
      return true;
    }
    // k runs from 0 (loose) to 1 (in place), with a small overshoot as each pixel lands
    const ease = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
    function paint(t) {
      x.clearRect(0, 0, W, H);
      for (const p of dots) {
        const k = state === 'done' ? 1 : state === 'loose' ? 0 : Math.min(1, Math.max(0, (t - p.delay) / 0.75)), e = ease(k);
        const size = (S * 0.64) * (0.55 + 0.45 * k);
        // small squares with air between them, and paler
        x.globalAlpha = p.a * (0.3 + 0.7 * k) * 0.75; x.fillStyle = p.c;
        x.fillRect(p.fx + (p.x - p.fx) * e, p.fy + (p.y - p.fy) * e, size, size);
      }
      x.globalAlpha = 1;
    }
    let ended = () => {};
    function tick(now) {
      const t = (now - start) / 1000;
      if (t < 1.45) { paint(t); raf = requestAnimationFrame(tick); } else { raf = 0; state = 'done'; paint(); ended(); }
    }
    return {
      draw() { if (layout()) paint(0); },
      play(wait = 0) {
        if (still || raf || !layout()) return;
        state = 'moving'; start = performance.now() + wait; raf = requestAnimationFrame(tick);
        const end = () => { if (state === 'moving') { cancelAnimationFrame(raf); raf = 0; state = 'done'; paint(); } };
        ended = window.hurry?.add({ el: x.canvas, rush: () => { end(); ended(); } }) || (() => {});
        setTimeout(() => { if (state === 'moving') { cancelAnimationFrame(raf); raf = 0; state = 'done'; paint(); } }, wait + 2500); // never stay half-built
      },
      reset() { if (still) return; cancelAnimationFrame(raf); raf = 0; state = 'loose'; if (layout()) paint(0); },
    };
  }

  const tiles = [...home.querySelectorAll('[data-px]')].map((el) => ({ el, art: picture(el.querySelector('canvas')) }));
  window.pxPictures = new Map(tiles.map((t) => [t.el, t.art]));
  new ResizeObserver(() => tiles.forEach((t) => t.art.draw())).observe(home);
})();
