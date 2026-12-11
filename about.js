/* The About page. It reads its text from the markup in #v-about (index.html), updates some of it here, and draws the page. */
(() => {
  const V = 'b', view = document.getElementById('v-about');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // content comes from the current page, so nothing is retyped
  const roles = [...view.querySelectorAll('.path > li')].map((li) => {
    const [title, company] = [li.querySelector('h3').textContent.split(', ')[0], li.querySelector('h3').textContent.split(', ').slice(1).join(', ')];
    return { years: li.querySelector('.yr').textContent, title, company, summary: li.querySelector('h3 + p').textContent,
      tags: [...li.querySelectorAll('.chip')].map((c) => `<li><span class="ds-badge" data-tone="primary">${c.innerHTML}</span></li>`).join(''), details: li.querySelector('.more-in')?.innerHTML || '' };
  });
  const text = (el) => el.innerHTML.replace(/<br>/g, ' ');
  const found = [...view.querySelectorAll('.values .sk')].map((el) => ({ title: text(el.querySelector('h3')), p: el.querySelector('p').textContent }));
  found[4].title = 'Let evidence guide decisions';
  found[1].p = 'Use tools like Claude and Figma AI to learn new domains, explore and prototype ideas, build front-end code and automate repetitive tasks.';
  const ORDER = [2, 0, 1, 3, 4, 5];   // how the six points read; each keeps its own picture
  const values = ORDER.map((i) => found[i]);
  const skills = [...view.querySelectorAll('.sgrid .sk')].map((el) => ({ title: text(el.querySelector('h3')), list: el.querySelector('ul').innerHTML }));
  const edu = [...view.querySelectorAll('.edu .sk')].map((el) => ({ years: el.querySelector('.yrs').textContent, title: text(el.querySelector('h3')), school: el.querySelector('h3 + p').textContent }));
  const hobbies = [...view.querySelectorAll('.hob li > span:last-child')].map((el) => el.textContent);
  const HOB = ['lego', 'swim', 'nature', 'yoga', 'spark', 'travel', 'cinema', 'book', 'eco'];
  // little pixel pictures for the six principles
  const ICON = [['..###..', '.#...#.', '.#...#.', '.#...#.', '..###..', '..###..', '...#...'], ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'], ['##.....', '##.....', '.#.....', '.#####.', '.....#.', '.....##', '.....##'], ['.###...', '#...#..', '#..###.', '#.#.#.#', '.###..#', '..#...#', '...###.'], ['......#', '......#', '...#..#', '...#..#', '#..#..#', '#..#..#', '#######'], ['######.', '#....#.', '#.##.#.', '#....#.', '######.', '.#.....', '#......']];
  const icon = (rows) => `<svg class="ab-icon" viewBox="0 0 28 28" aria-hidden="true">${rows.map((row, y) => [...row].map((c, x) => (c === '#' ? `<rect x="${x * 4}" y="${y * 4}" width="3" height="3"/>` : '')).join('')).join('')}</svg>`;
  const headed = (label, title) => `<header class="ab-head"><span class="ab-label">${label}</span><h2>${title}</h2></header>`;
  const bio = [
    'Senior Product Designer with 8+ years of experience across B2B, FinTech and enterprise, improving complex operations and shaping new services.',
    'I start with research, talking to and observing the people who use the product. I partner with Product and Engineering to shape roadmaps and deliver measurable impact.',
    'I use AI throughout the design process, from learning new domains to prototyping and building front-end code. I also turn these practices into tools that help the wider design team work more effectively.',
  ].map((t) => `<p>${t}</p>`).join('');
  const ME_P = [['..YYY..', '.YYYYY.', '.YYYYY.', '.YYYYY.', '..YYY..', '..KKK..', '...K...'], ['...B...', '...B...', '..BBB..', 'BBBBBBB', '..BBB..', '...B...', '...B...'], ['BB.....', 'BB.....', '.A.....', '.AAAAA.', '.....A.', '.....BB', '.....BB'], ['.BBB...', 'B...B..', 'B..AAA.', 'B.A.B.A', '.BBA..A', '..A...A', '...AAA.'], ['......G', '......G', '...B..G', '...B..G', 'A..B..G', 'A..B..G', 'KKKKKKK'], ['BBBBBB.', 'BWWWWB.', 'BWKKWB.', 'BWWWWB.', 'BBBBBB.', '.BB....', '.B.....']];
  // what to know about me, as small pixel objects: [label, how it moves, picture]
  const ME = [
    ['Based in Lisbon', 'drive', ['....R.........R....', '....R.........R....', '...RRR.......RRR...', '..R.R.R.....R.R.R..', '.R..R..R...R..R..R.', 'R.R.R.R.RRR.R.R.R.R', 'RRRRRRRRRRRRRRRRRRR', '....R.........R....', '....R.........R....', '.AA.R.AA..AA..R.AA.', 'A..AA..AA..AA.AA..A']],
    ['Building LEGO', 'hop', ['...Y.Y.......', '..YYYYY......', '..YYYYY......', '.R.R.R.R.....', 'RRRRRRRRR....', 'RRRRRRRRR....', '.B.B.B.B.B.B.', 'BBBBBBBBBBBBB', 'BBBBBBBBBBBBB']],
    ['Ocean swims', 'waves', ['......YYY.........', '.....YYYYY........', '......YYY.........', '.AA....AA....AA...', 'A..A..A..A..A..A..', '....AA....AA....AA', '.BB....BB....BB...', 'B..B..B..B..B..B..', '....BB....BB....BB']],
    ['Hiking', 'flag', ['..........KRRR.......', '..........KRRR.......', '..........K..........', '.........AAA.........', '........AAAAA........', '.......AABABAA.......', '......BBBBBBBBB......', '.....BBBBBBBBBBB.....', '....BBBBBBBBBBBBB....', '...BBBBBBBBBBBBBBB...', '..GGBBBBBBBBBBBBBGG..', '.GGGGGBBBBBBBBBGGGGG.', 'GGGGGGGGGGGGGGGGGGGGG']],
    ['Yoga', 'breathe', ['.......P.......', '......PPP......', '..P..PPPPP..P..', '..PP.PPPPP.PP..', '..PPP.PPP.PPP..', 'P..PPP.P.PPP..P', 'PPP.PPPPPPP.PPP', '.PPPPP...PPPPP.', '..GGGGGGGGGGG..']],
    ['Travelling', 'fly', ['.........B........', '.........BB.......', '.........BBB......', '....B....BBBB.....', 'A.A.BB...BBBBB....', '....BBBBBBBBBBBBBB', 'A.A.BB...BBBBB....', '....B....BBBB.....', '.........BBB......', '.........BB.......', '.........B........']],
    ['AI tools', 'twinkle', ['....B........', '....B........', '...BBB.......', 'BBBBBBBBB....', '...BBB....A..', '....B....AAA.', '....B.....A..', '.............', '.Y...........', 'YYY..........', '.Y...........']],
    ['Books', 'flip', ['.BBBB...BBBB.', 'BWWWWB.BWWWWB', 'BWAAWWBWWAAWB', 'BWWWWWBWWWWWB', 'BWAAWWBWWAAWB', 'BWWWWWBWWWWWB', '.BBBBBBBBBBB.']],
    ['Movies', 'hop', ['KK..KK..KK.', '..KK..KK..K', 'KKKKKKKKKKK', 'BBBBBBBBBBB', 'BBBBWBBBBBB', 'BBBBWWBBBBB', 'BBBBWWWBBBB', 'BBBBWWBBBBB', 'BBBBWBBBBBB', 'BBBBBBBBBBB']],
    ['Mountain', 'breathe', ['.....TT..........', '....TTTH.........', '....TTHHH...TT...', '...TTTHHHH.TTHH..', '..TTTHHHHHTTTHHH.', '.TTTTHHHHTTTHHHHH', 'TTTTHHHHHTTHHHHHH', 'GGGGGGGGGGGGGGGGG']],
    ['Environment', 'breathe', ['.......GGGG', '.....GGGGGG', '...GGGGGAGG', '..GGGGGAGGG', '.GGGGAGGGG.', '.GGGAGGGG..', '.GGAGGGG...', '..AGGG.....', '.A.........']],
    ['Sun', 'spin', ['....Y....', '.Y..Y..Y.', '..YYYYY..', '..YYYYY..', 'YYYYYYYYY', '..YYYYY..', '..YYYYY..', '.Y..Y..Y.', '....Y....']],
  ];
  const idx = (name) => ME.findIndex((m) => m[0] === name);
  const rise = (html) => `<span class="ab-w"><span>${html}</span></span>`;
  // a phrase, then its picture: the last word and the picture never separate
  const phrase = ([text, ...pics]) => {
    const words = text.split(' ').map(rise);
    if (pics.length) words.push(`<span class="ab-keep">${words.pop()}${pics.map((pic) => rise(`<span class="ab-pi" data-i="${idx(pic)}"><canvas aria-hidden="true"></canvas></span>`)).join('')}</span>`);
    return words.join(' ');
  };
  const STORY = [
    [['I love building LEGO', 'Building LEGO'], ['and discovering great movies and series', 'Movies']],
    [['Being in the sun is my happy place', 'Sun']],
    [['I\u00a0love spending time outdoors, whether swimming in the ocean', 'Ocean swims'], null, ['walking in nature', 'Mountain'], ['or traveling the world', 'Travelling']],
    [['I care about the planet'], ['and try to make sustainable choices in my everyday life', 'Environment']],
  ];
  // always two lines: break where the longer of the two comes out shortest
  const twoLines = (title) => {
    const w = title.split(' ');
    if (w.length < 2) return title;
    const cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]);
    const longest = (c) => Math.max(c[0].length, c[1].length);
    return cuts.sort((a, b) => longest(a) - longest(b))[0].join(' <br>');
  };
  const about = () => `<div class="ab-story">${STORY.map((p) => `<p>${p.map((x) => (x ? phrase(x) : '<br>')).join(' ')}</p>`).join('')}</div>`;
  const ACT = ['stack', 'stack', 'stack', 'stack'];   // one animation for every company

  const SPRITE = ['...HHHHH...', '..HHHHHHH..', '.HHSSSSSHH.', '.HHSESESHH.', '.HHSSSSSHH.', '.HHSSMSSHH.', '.HHHSSSHHH.', '.HHJWWWJHH.', '..JJWWWJJ..', '.SJJJWJJJS.', '...JJ.JJ...'];
  const INK = { H: '#8A5232', S: '#FFD23F', E: '#14121F', M: '#B8434E', J: '#3A3752', W: '#FFFFFF' };
  function figure(px) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 19 * px; c.height = 17 * px; c.className = 'ab-me'; c.setAttribute('aria-hidden', 'true');
    const cell = (x, y, w = 1, h = 1, f) => { if (f) g.fillStyle = f; g.fillRect(x * px, y * px, w * px, h * px); };
    c.draw = (act, t = 0, walking = false) => {
      const css = getComputedStyle(c), tk = (n) => css.getPropertyValue(`--color-${n}`).trim();
      const ink = tk('text-primary'), blue = tk('background-primary'), pale = tk('background-accent');
      g.clearRect(0, 0, c.width, c.height);
      const leg = (walking || act === 'nature') && Math.floor(t * 8) % 2, blink = !walking && t % 2.6 > 2.45;
      SPRITE.forEach((row, r) => [...(r === 10 && leg ? '..JJ...JJ..' : row)].forEach((ch, i) => { const k = ch === 'E' && blink ? 'S' : ch; if (INK[k]) cell(4 + i, 6 + r, 1, 1, INK[k]); }));
      if (walking) return;
      const arm = (hi = 0) => { cell(14, 14, 1, 1, INK.J); cell(15, 13, 1, 1, INK.J); cell(15, 12 - hi, 1, 1, INK.S); };
      if (act === 'wave') arm(Math.floor(t * 5) % 2);
      if (act === 'pin') { const y = 4 + (Math.floor(t * 3) % 2); ['.###.', '#####', '##.##', '#####', '.###.', '..#..', '..#..'].forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && cell(14 + i, y + j, 1, 1, '#B8434E'))); }
      const flip = Math.floor(t * 4) % 2, left = () => { cell(4, 14, 1, 1, INK.J); cell(3, 13, 1, 1, INK.J); cell(3, 12, 1, 1, INK.S); };
      if (act === 'lego') { arm(); const n = Math.min(5, 1 + Math.floor(t * 2)); [blue, '#FFD23F', '#B8434E', pale, blue].slice(0, n).forEach((f, k) => { cell(15, 15 - k * 2, 4, 2, f); cell(16, 14.5 - k * 2, 1, 0.5); cell(18, 14.5 - k * 2, 1, 0.5); }); }
      if (act === 'swim') { arm(flip * 2); if (!flip) left(); for (let x = 0; x < 19; x++) cell(x, 13 + ((x + Math.floor(t * 6)) % 4 < 2 ? 0 : 1), 1, 4, x % 3 ? blue : pale); }
      if (act === 'nature') { cell(16, 12, 2, 5, '#8A5232'); cell(15, 7, 4, 5, '#4E9A6A'); cell(16, 6, 2, 1); cell(0, 15, 1, 2); cell(1, 14, 1, 3); }
      if (act === 'yoga') { arm(Math.floor(t * 1.5) % 2); left(); cell(2, 17 - 0.5, 15, 0.5, blue); }
      if (act === 'spark') { [[1, 8], [16, 5], [16, 12]].forEach(([x, y], k) => { g.fillStyle = k === 1 ? pale : blue; if (Math.sin(t * 5 + k * 2) > -0.2) { cell(x + 1, y, 1, 3); cell(x, y + 1, 3, 1); } else cell(x + 1, y + 1); }); }
      if (act === 'travel') { arm(); cell(15, 13, 4, 4, '#B8434E'); cell(16, 12, 2, 1, ink); const x = Math.floor(t * 3) % 15; cell(x, 2, 4, 1, ink); cell(x + 1, 1, 1, 3); }
      if (act === 'cinema') { arm(); cell(15, 13, 4, 4, '#B8434E'); cell(16, 13, 1, 4, '#FFFFFF'); cell(15, 12, 4, 1, '#FFD23F'); cell(16, 11 - flip * 2, 1, 1); cell(18, 11 - (1 - flip) * 2, 1, 1); }
      if (act === 'book') { cell(5, 13, 9, 4, blue); cell(6, 13, 3, 3, '#FFFFFF'); cell(10, 13, 3, 3); if (flip) cell(9, 11, 1, 2); }
      if (act === 'eco') { arm(); const h = Math.min(5, Math.floor(t * 2)); cell(15, 15, 4, 2, '#B8434E'); cell(16.5, 15 - h, 1, h, '#4E9A6A'); if (h > 2) { cell(15, 12, 1.5, 1); cell(17.5, 11, 1.5, 1); } if (h > 4) cell(16, 9, 2, 1.5, '#FFD23F'); }
      if (act === 'stack') { arm(); const n = Math.min(4, 1 + Math.floor(t * 2.5)); for (let k = 0; k < n; k++) cell(16, 14 - k * 3, 3, 2.5, k % 2 ? pale : blue); }
      if (act === 'hammer') { arm(); const down = Math.floor(t * 5) % 2; if (down && t < 4) { cell(15, 13, 3, 1, '#C98B4F'); cell(17, 11, 2, 5, ink); } else { cell(15, 8, 1, 4, '#C98B4F'); cell(13, 6, 5, 2, ink); } }
      if (act === 'talk') { ['.######.', '#......#', '#......#', '.######.', '.#......'].forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && cell(11 + i, j, 1, 1, ink))); for (let k = 0; k < Math.floor(t * 3) % 4; k++) cell(13 + k * 2, 1.5, 1, 1, blue); }
      if (act === 'paint') { arm(); cell(16, 9, 1, 3, '#C98B4F'); cell(15.5, 7, 2, 2, blue); [[0, 9], [1, 5], [16, 2], [11, 1]].forEach(([x, y], k) => { if (t > k * 0.4) cell(x, y, 2, 2, [blue, pale, '#FFD23F', '#B8434E'][k]); }); }
    };
    return c;
  }
  // play an action for a few seconds, then hold
  function play(c, act, loop) {
    cancelAnimationFrame(c.raf);
    if (still) return c.draw(act, 1.7);
    const t0 = performance.now();
    const tick = (now) => { const t = (now - t0) / 1000; if (!loop || c.getClientRects().length) c.draw(act, loop ? t % 4.3 : Math.min(t, 4.3)); if (loop || t < 4.3) c.raf = requestAnimationFrame(tick); };
    c.raf = requestAnimationFrame(tick);
  }

  const intro = `<p>I’ve been designing for 8+ years, mostly for complex work: tax and billing at Anchorage Digital, aircraft maintenance and cloud services at Hitachi Vantara, and public-sector and telecom products before that. I started out in graphic design and moved into product design.</p>
    <p>I like to watch how people really work, then make it simpler together with Product and Engineering. AI is now part of how I do that, from learning a new domain to building front-end code.</p>
    <p>Outside work, I build LEGO, swim in the ocean and travel.</p>`;
  const see = `<button class="ds-button ab-see" data-variant="primary" type="button">See my experience</button>`;
  const photo = `<img src="img/sofia-color.jpg" alt="Portrait of Sofia Gabriel" width="1000" height="978">`;
  const CHEV = '<svg class="ab-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const body = (r) => `<h3>${r.title}</h3><p class="ab-co">${r.company}</p><p>${r.summary}</p><ul class="ab-tags">${r.tags}</ul>${r.details ? `<details><summary class="ds-button" data-variant="ghost"><span class="ab-closed">Show details</span><span class="ab-open">Hide details</span>${CHEV}</summary>${r.details}</details>` : ''}`;
  const head = `<header class="ab-head"><span class="ab-label">Timeline</span><h2>My path so far</h2></header>`;

  view.innerHTML = `<div class="ab ab-${V}" data-theme="bluechip" data-mode="light" data-surface="clay">` + (V === 'a'
    ? `<section class="ab-sec"><div class="ab-grid ab-intro">
         <figure class="ab-photo">${photo}<span class="ab-floor"></span></figure>
         <div class="ab-text"><span class="ab-label">About</span><h1>Sofia Gabriel</h1>${intro}${see}</div>
       </div></section>
       <section class="ab-sec ab-alt" id="ab-path"><div class="ab-grid">${head}
         <ol class="ab-path">${roles.map((r) => `<li><p class="ab-years">${r.years}</p><span class="ab-rail"></span><div class="ab-body">${body(r)}</div></li>`).join('')}</ol>
       </div></section>`
    : `<section class="ab-sec"><div class="ab-grid ab-intro">
         <div class="ab-text"><div class="ab-namebox"><h1>${rise('Sofia Gabriel')}</h1><p class="ab-where">${phrase(['Based in Lisbon', 'Based in Lisbon'])}</p></div>${about()}</div>
         <div class="ab-duo"><figure class="ab-photo">${photo}</figure><span class="ab-floor"></span></div>
       </div><div class="ab-field" aria-hidden="true"><canvas class="ab-grass"></canvas></div></section>
       <section class="ab-sec ab-work"><div class="ab-grid">
         <header class="ab-head ab-mid"><h2>About me</h2></header>
         <div class="ab-bio">${bio}</div>
       </div></section>
       <section class="ab-sec ab-alt"><div class="ab-grid">
         <header class="ab-head ab-mid"><span class="ab-label">Principles</span><h2>How I work</h2></header>
         <ul class="ab-values">${values.map((v, i) => `<li><button type="button" class="ds-button ds-icon-button ab-block" data-variant="ghost" data-i="${i}" aria-label="Open the block for ${v.title}"><canvas aria-hidden="true"></canvas></button><span class="ab-ground"></span><h3>${twoLines(v.title)}</h3><p>${v.p}</p></li>`).join('')}</ul>
       </div></section>
       <section class="ab-sec" id="ab-path"><div class="ab-grid">${head}
         <div class="ab-level">${roles.map((r, i) => `<button type="button" class="ds-button" data-variant="ghost" aria-pressed="false" data-i="${i}"><span class="ab-years">${r.years}</span><span class="ab-name">${r.company}</span></button>`).join('')}</div>
         <div class="ab-panel ab-body" aria-live="polite"></div>
       </div></section>
       <section class="ab-sec ab-alt"><div class="ab-grid">${headed('Toolkit', 'Skills and technologies')}
         ${skills.map((s) => `<div class="ab-skill"><span class="ab-skillpi" aria-hidden="true"><canvas></canvas></span><h3>${s.title}</h3><ul>${s.list}</ul></div>`).join('')}
         <div class="ab-edu"><h3>Education</h3><ul>${edu.map((e) => `<li><span class="ab-label">${e.years}</span><p>${e.title}</p><p class="ab-co">${e.school}</p></li>`).join('')}</ul></div>
       </div></section>`) + `</div>`;
  const $ = (s) => view.querySelector(s);

  // the figure in the intro builds the photo out of pixels, then waves; click either to see it again
  const hello = figure(6);
  const duo = $(V === 'a' ? '.ab-photo' : '.ab-duo'), img = duo.querySelector('img');
  const sheet = document.createElement('canvas'); sheet.className = 'ab-build'; sheet.setAttribute('aria-hidden', 'true');
  const field = $('.ab-field');
  duo.append(sheet); (field || duo).append(hello);
  let building = 0, safety = 0, ended = () => {};
  let photoShown; const photoDone = new Promise((r) => { photoShown = r; });
  setTimeout(photoShown, 6000);   // the text can never stay hidden
  let follow = () => {};
  function finish() {
    cancelAnimationFrame(building); clearTimeout(safety); building = 0; img.style.opacity = 1; photoShown(); ended(); ended = () => {};
    // clear the flying pixels, so only the rounded photo is left
    sheet.getContext('2d').clearRect(0, 0, sheet.width, sheet.height); play(hello, 'wave'); follow();
  }
  const tiles = [...view.querySelectorAll('.ab-pi')];
  // each object falls into place pixel by pixel, moves for a moment, then rests
  function picture(btn) {
    const [, move, rows] = ME[btn.dataset.i], c = btn.querySelector('canvas'), g = c.getContext('2d'), P = 6;
    const W = Math.max(...rows.map((r) => r.length)) + 2, H = rows.length + 2;
    c.width = W * P; c.height = H * P;
    c.draw = (t) => {
      const css = getComputedStyle(c), tk = (n) => css.getPropertyValue(`--color-${n}`).trim();
      const ink = { B: tk('background-primary'), A: tk('background-accent'), K: tk('text-primary'), W: '#FFFFFF', R: '#B8434E', Y: '#E8B53A', G: '#4E9A6A', P: '#C97A8C', H: '#8A5232', T: '#B98255' };
      g.clearRect(0, 0, c.width, c.height);
      const on = t > 0.8 && t < 3.2, s = t - 0.8;   // the moving part
      // the sun makes one full turn about its centre and lands upright
      g.save();
      if (move === 'spin' && on) { g.translate(c.width / 2, c.height / 2); g.rotate((s / 2.4) * Math.PI * 2); g.translate(-c.width / 2, -c.height / 2); }
      rows.forEach((row, r) => [...row].forEach((ch, i) => {
        if (!ink[ch]) return;
        let x = i + 1, y = r + 1, a = 1;
        const land = Math.min(1, Math.max(0, (t - ((rows.length - r) / rows.length) * 0.2 - ((i * 7) % 5) * 0.015) / 0.25));
        if (!land) return;
        y -= (1 - land) * (r + 3);
        if (on) {
          if (move === 'bounce' && r < rows.length - 1) y -= Math.abs(Math.sin(s * 5)) * 1;
          if (move === 'hop' && r < 3) y -= Math.abs(Math.sin(s * 5)) * 1;
          if (move === 'waves' && r > 2) x = ((i + Math.floor(s * (r > 5 ? 8 : 5))) % row.length) + 1;
          if (move === 'flag' && ch === 'R') y += Math.floor(s * 6 + i) % 2 ? 0.5 : 0;
          if (move === 'breathe' && ch === 'P') y -= Math.max(0, Math.sin(s * 3)) * (1 - r / rows.length);
          if (move === 'fly') { if (ch === 'B') x += Math.sin(s * 3) * 1; else a = Math.floor(s * 8 + i) % 2 ? 1 : 0.25; }
          if (move === 'twinkle') a = Math.sin(s * 8 + (ch === 'A' ? 2 : ch === 'Y' ? 4 : 0)) > -0.4 ? 1 : 0.25;
        }
        g.globalAlpha = a; g.fillStyle = move === 'drive' && on && r === 5 && Math.abs(i - Math.floor(s * 9)) < 2 ? ink.Y : ink[ch]; g.fillRect(x * P, y * P, P - 0.6, P - 0.6); g.globalAlpha = 1;
      }));
      g.restore();
    };
    return c;
  }
  tiles.forEach((btn) => { btn.pic = picture(btn); });
  function act(btn) {
    const c = btn.pic;
    cancelAnimationFrame(c.raf); clearTimeout(c.safe);
    if (still) return c.draw(9);
    const t0 = performance.now();
    const tick = (now) => { const t = (now - t0) / 1000; c.draw(t); if (t < 3.2) c.raf = requestAnimationFrame(tick); };
    c.raf = requestAnimationFrame(tick);
    c.safe = setTimeout(() => c.draw(9), 4000);   // never left half built
  }
  // a build that starts by itself can be finished early by scrolling on (see pager.js)
  const actNow = (el, btn = el) => { act(btn); if (still) return; const done = window.hurry?.add({ el, rush: () => { cancelAnimationFrame(btn.pic.raf); clearTimeout(btn.pic.safe); btn.pic.draw(9); } }); if (done) setTimeout(done, 900); };   // built by then; what moves after is just movement
  setTimeout(() => tiles.forEach((b) => b.pic.draw(still ? 9 : 0)), 0);
  tiles.forEach((btn) => {
    btn.addEventListener('click', () => act(btn));
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') act(btn); });
  });
  const story = $('.ab-b .ab-text');
  if (story && !still) {
    story.classList.add('ab-wait');
    new IntersectionObserver((e, io) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      photoDone.then(() => {
      // one sentence at a time, its pictures building as it lands; the title comes first
      const STEP = 0.45, paras = [...story.querySelectorAll('.ab-where, .ab-story p')];
      for (const w of story.querySelectorAll('.ab-w')) {
        const n = paras.indexOf(w.closest('p')) + 1;
        w.style.setProperty('--l', n);
        const pic = w.querySelector('.ab-pi');
        if (pic) setTimeout(() => actNow(pic), (n * STEP + 0.1) * 1000);
      }
      story.classList.replace('ab-wait', 'ab-in');
      });
    }, { threshold: 0.2 }).observe(story);
  } else tiles.forEach(act);
  function build() {
    if (building || view.hidden) return;
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', build, { once: true }); return; }
    const box = duo.getBoundingClientRect(), pic = img.getBoundingClientRect(), W = box.width, H = box.height;
    const N = 24, w = pic.width, h = pic.height, s = w / N, rows = Math.ceil(h / s), left = pic.left - box.left, top = pic.top - box.top;
    const ground = field?.getBoundingClientRect(), dx = ground ? box.left - ground.left : 0;   // the field is wider than the photo
    const foot = ground ? ground.top - box.top + 40 : H - 36, SH = Math.max(H, foot + 12);
    const fw = hello.width, from = left + dx, to = from + w - fw;   // from one side of the photo to the other
    if (still) { place(to); return finish(); }
    const d = devicePixelRatio || 1; sheet.width = W * d; sheet.height = SH * d; sheet.style.width = `${W}px`; sheet.style.height = `${SH}px`;
    const g = sheet.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const k0 = Math.max(w / img.naturalWidth, h / img.naturalHeight), pos = parseFloat(getComputedStyle(img).objectPosition) / 100 || 0.5;
    const ox = (img.naturalWidth - w / k0) * pos, oy = (img.naturalHeight - h / k0) / 2;
    const BUILD = 1, FLY = 0.3, tiles = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < N; c++) tiles.push({ c, r, at: ((rows - 1 - r) / rows) * (BUILD - FLY - 0.2) + Math.random() * 0.2 });
    const walkX = (t) => from + (to - from) * Math.min(1, t / (BUILD - FLY));
    // the pixels are cut from a copy of the photo that already has the rounded corners
    const cut = document.createElement('canvas'); cut.width = w * d; cut.height = h * d;
    const cg = cut.getContext('2d'); cg.scale(d, d);
    cg.beginPath(); cg.roundRect(0, 0, w, h, parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0); cg.clip();
    cg.drawImage(img, ox, oy, w / k0, h / k0, 0, 0, w, h);
    img.style.opacity = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      if (t >= BUILD) { place(to); return finish(); }
      g.clearRect(0, 0, W, SH);
      for (const p of tiles) {
        const k = Math.min(1, (t - p.at) / FLY); if (k <= 0) continue;
        const e = 1 - (1 - k) ** 3, hx = walkX(p.at) - dx + fw * 0.5, hy = foot;
        const x = hx + (left + p.c * s - hx) * e, y = hy + (top + p.r * s - hy) * e - Math.sin(k * Math.PI) * 24, size = s * (0.45 + 0.55 * e) + 0.6;
        const th = Math.min(s, h - p.r * s);
        g.drawImage(cut, p.c * s * d, p.r * s * d, s * d, th * d, x, y, size, size * th / s);
      }
      place(walkX(t)); hello.draw('', t, t < BUILD - FLY);
      building = requestAnimationFrame(tick);
    };
    building = requestAnimationFrame(tick);
    safety = setTimeout(() => { place(to); finish(); }, 3500);   // never leave the photo half built
    ended(); ended = window.hurry?.add({ el: duo, rush: () => { place(to); finish(); } }) || (() => {});
  }
  hello.onclick = img.onclick = build;
  // the field: wherever the cursor is on screen, she walks left or right to stand under it
  let here = 0, goal = 0, walkRaf = 0, walkAt = 0;
  function place(x) { here = x; hello.style.transform = `translateX(${Math.round(x)}px)`; }
  if (field) {
    const walk = (now) => {
      const d = goal - here, step = 420 * Math.min(0.05, (now - walkAt) / 1000 || 0.016); walkAt = now;
      if (Math.abs(d) <= step) { place(goal); hello.draw('', 0); walkRaf = 0; return; }
      place(here + Math.sign(d) * step); hello.draw('', now / 1000, true); walkRaf = requestAnimationFrame(walk);
    };
    let cursor = null;
    follow = () => {
      if (cursor === null || building || view.hidden) return;
      const r = field.getBoundingClientRect(), mid = hello.width / 2;   // her middle sits under the cursor
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      goal = Math.min(r.width - mid - 36, Math.max(-24, cursor - r.left - mid));
      if (Math.abs(goal - here) < 1) return;
      cancelAnimationFrame(hello.raf);
      if (still) { place(goal); return hello.draw('', 0); }
      if (!walkRaf) { walkAt = performance.now(); walkRaf = requestAnimationFrame(walk); }
    };
    const point = (e) => { cursor = e.clientX; follow(); };
    addEventListener('pointermove', point, { passive: true });
    addEventListener('pointerdown', point, { passive: true });

    // grass, tufts and a few flowers, in the same square pixels as her
    const grass = field.querySelector('.ab-grass'), g = grass.getContext('2d'), P = 6;
    new ResizeObserver(() => {
      const W = field.clientWidth, H = field.clientHeight, d = devicePixelRatio || 1;
      if (!W) return;
      grass.width = W * d; grass.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const cell = (x, y, f, w = 1, h = 1) => { g.fillStyle = f; g.fillRect(x * P, H - y * P, w * P, h * P); };
      for (let i = 0; i * P < W; i++) {
        cell(i, 3, i % 5 === 2 || i % 7 === 3 ? '#7DBB8A' : '#4E9A6A');
        cell(i, 2, rnd() < 0.3 ? '#4E9A6A' : '#8A5232'); cell(i, 1, rnd() < 0.2 ? '#A9714A' : '#8A5232');
        const k = rnd();
        if (k < 0.22) cell(i, 4, '#7DBB8A');
        if (k < 0.08) cell(i, 5, '#7DBB8A');
        if (k > 0.94) { const petal = ['#E8B53A', '#C97A8C', '#FFFFFF', '#90B6C9'][Math.floor(rnd() * 4)]; cell(i, 4, '#4E9A6A'); cell(i, 5, '#4E9A6A'); cell(i, 7, petal); cell(i - 1, 6, petal, 3); cell(i, 6, '#E8B53A'); }
      }
    }).observe(field);
  }
  const me = figure(4);
  let at = -1, timer = 0;
  if (V === 'a') {
    // it walks down the rail to the role you are reading
    const list = $('.ab-path'), rows = [...list.children];
    list.append(me);
    const move = () => {
      if (view.hidden) return;
      const mid = innerHeight * 0.55;
      const i = rows.reduce((n, li, k) => (li.getBoundingClientRect().top < mid ? k : n), 0);
      const rail = rows[i].querySelector('.ab-rail');
      me.style.transform = `translate(${rail.offsetLeft + rail.offsetWidth / 2 - me.offsetWidth / 2}px, ${rows[i].offsetTop - 24}px)`;
      if (i === at) return;
      at = i; clearTimeout(timer); cancelAnimationFrame(me.raf);
      let n = 0; const walk = () => { me.draw(ACT[i], n++ / 16, true); if (n < 10 && !still) timer = setTimeout(walk, 60); else play(me, ACT[i]); }; walk();
    };
    addEventListener('scroll', move, { passive: true });
    new ResizeObserver(() => { move(); }).observe(list);
  } else {
    // a level to walk, newest on the left: she comes in from the left, then goes wherever you click
    const level = $('.ab-level'), stops = [...level.children], panel = $('.ab-panel');
    level.append(me);
    const spot = (b) => ({ x: b.offsetLeft - 16, y: b.offsetTop - 62 });
    let pos = null, raf = 0;
    const walkTo = (b) => {
      const i = Number(b.dataset.i);
      const to = spot(b), from = pos || to, t0 = performance.now(), dur = still ? 0 : Math.abs(to.x - from.x) * 2.5;
      cancelAnimationFrame(raf); cancelAnimationFrame(me.raf);
      const step = (now) => {
        const k = dur ? Math.min(1, (now - t0) / dur) : 1;
        pos = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
        me.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
        if (k < 1) { me.draw(ACT[i], now / 1000, true); raf = requestAnimationFrame(step); } else play(me, ACT[i], true);
      };
      raf = requestAnimationFrame(step);
    };
    const show = (b) => {
      at = Number(b.dataset.i);
      stops.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
      panel.innerHTML = body(roles[at]);
      me.style.opacity = 1; walkTo(b);
    };
    const chosen = () => stops.find((s) => Number(s.dataset.i) === at);
    let inside = false;
    stops.forEach((b) => { b.onclick = () => { inside = true; show(b); }; });
    if (!still) {
      me.style.opacity = 0;
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !inside) {
          inside = true; me.style.opacity = 1;
          pos = { x: -level.getBoundingClientRect().left - me.width, y: spot(chosen()).y };
          walkTo(chosen());
        }
      }, { threshold: 0.8 }).observe(level);
    }
    panel.innerHTML = body(roles[0]);
    at = 0; stops[0].setAttribute('aria-pressed', 'true');
    setTimeout(() => me.draw('', 0), 0);
    new ResizeObserver(() => { if (at >= 0) { pos = spot(stops.find((s) => Number(s.dataset.i) === at)); me.style.transform = `translate(${pos.x}px, ${pos.y}px)`; } }).observe(level);
  }
  // How I work: the figure runs along, jumps into each block and its picture comes out
  const list = $('.ab-values');
  if (list) {
    const Q = ['KKKKKKKKKKK', 'KYYYYYYYYYK', 'KYYKKKKKYYK', 'KYKKYYYKKYK', 'KYYYYYYKKYK', 'KYYYYKKKYYK', 'KYYYYKKYYYK', 'KYYYYYYYYYK', 'KYYYYKKYYYK', 'KYYYYYYYYYK', 'KKKKKKKKKKK'];
    const PIC = [['bounce', ME_P[0]], ['twinkle', ME_P[1]], ['hop', ME_P[2]], ['breathe', ME_P[3]], ['flag', ME_P[4]], ['bounce', ME_P[5]]];
    const pics = ORDER.map((i) => PIC[i]);
    const blocks = [...list.querySelectorAll('.ab-block')], base = ME.length;
    pics.forEach(([move, rows], k) => ME.push([`p${k}`, move, rows]));
    blocks.forEach((b, k) => {
      b.dataset.i = base + k;
      if (still) { b.pic = picture(b); b.pic.draw(9); return; }
      const c = b.querySelector('canvas'), g = c.getContext('2d'); c.width = Q[0].length * 5; c.height = Q.length * 5;
      Q.forEach((row, y) => [...row].forEach((ch, x) => { g.fillStyle = ch === 'K' ? '#8A5232' : '#E8B53A'; g.fillRect(x * 5, y * 5, 5, 5); }));
    });
    const man = figure(2); man.classList.add('ab-runner'); list.append(man);
    const open = (b) => { b.pic = b.pic || picture(b); act(b); };
    // where it stands: centred on the ground under a block
    const spot = (b) => { const s = b.parentElement.querySelector('.ab-ground'); return { x: s.offsetLeft + s.offsetWidth / 2 - man.width / 2, y: s.offsetTop - man.height }; };
    let hop = 0, running = false, touched = false, started = false, shown = () => {};
    let legs = 0;
    // after the last point it runs off the right side of the screen
    const leave = () => {
      const from = spot(blocks.at(-1)), x = innerWidth - list.getBoundingClientRect().left + 16, ms = Math.max(500, (x - from.x) * 2.4);
      let n = 0; clearInterval(legs); legs = setInterval(() => man.draw('', n++ / 8, true), 120);
      man.style.transition = `transform ${ms}ms linear`; man.style.transform = `translate(${x}px, ${from.y}px)`;
      hop = setTimeout(() => { clearInterval(legs); man.style.opacity = 0; }, ms); shown();   // all six are out
    };
    const goTo = (b, then) => {
      const to = spot(b);
      clearTimeout(hop); clearInterval(legs); man.style.transition = '';
      if (b === blocks.at(-1)) then = () => { hop = setTimeout(leave, 1200); }; man.draw('', performance.now() / 1000, true);
      man.style.opacity = 1; man.style.transform = `translate(${to.x}px, ${to.y}px)`;
      hop = setTimeout(() => {
        man.draw('wave', 0.2);
        man.animate([{ translate: '0 0' }, { translate: '0 -10px', offset: 0.5 }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' });
        hop = setTimeout(() => { open(b); b.animate([{ translate: '0 0' }, { translate: '0 -8px', offset: 0.4 }, { translate: '0 0' }], { duration: 260 }); hop = setTimeout(then || (() => {}), 450); }, 150);
      }, 420);
    };
    const run = (k) => { if (touched || k >= blocks.length) return; goTo(blocks[k], () => run(k + 1)); };
    blocks.forEach((b) => b.addEventListener('click', () => { if (still) return; touched = true; shown(); goTo(b); }));
    // side by side it runs the whole set once; stacked it visits each block as you reach it
    let waiting = null;
    if (!still) blocks.forEach((b, k) => new IntersectionObserver((e, io) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      if (blocks[0].parentElement.offsetTop !== blocks[1].parentElement.offsetTop) { if (waiting && !waiting.pic) open(waiting); waiting = b; goTo(b); }
      else if (k === 0 && !started) {
        started = true; run(0);
        // scrolling on while it runs: every picture finished, the runner gone
        shown = window.hurry?.add({ el: list, rush: () => { touched = true; clearTimeout(hop); clearInterval(legs); man.style.opacity = 0; blocks.forEach((x) => { x.pic = x.pic || picture(x); cancelAnimationFrame(x.pic.raf); clearTimeout(x.pic.safe); x.pic.draw(9); }); } }) || shown;
      }
    }, { threshold: 1 }).observe(b));
  }
  // one pixel icon per skills group: a pencil, two people, a laptop with code
  const SKILL = [
    ['........RR.', '.......YRRR', '......YYYR.', '.....YYYY..', '....YYYY...', '...YYYY....', '..YYYY.....', '.TYYY......', '.TTY.......', 'KTT........', 'KK.........'],
    ['..BBB.....YYY..', '.BBBBB...YYYYY.', '..BBB.....YYY..', '...............', '.BBBBB...YYYYY.', 'BBBBBBB.YYYYYYY', 'BBBBBBB.YYYYYYY', 'BBBBBBB.YYYYYYY'],
    ['..KKKKKKKKKKK..', '..KWWWWWWWWWK..', '..KWWBWWWBWWK..', '..KWBWWWWWBWK..', '..KWWBWWWBWWK..', '..KWWWWWWWWWK..', '..KKKKKKKKKKK..', 'KKKKKKKKKKKKKKK'],
  ];
  view.querySelectorAll('.ab-skillpi').forEach((el, k) => {
    el.dataset.i = ME.push([`skill${k}`, 'bounce', SKILL[k]]) - 1;
    el.pic = picture(el);
    setTimeout(() => el.pic.draw(still ? 9 : 0), 0);
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') act(el); });
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); act(el); } }, { threshold: 1 }).observe(el);
  });
  // under the work text she types at her computer for as long as she is on screen
  const work = $('.ab-work .ab-grid');
  if (work) {
    const px = 6, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 25 * px; c.height = 18 * px; c.className = 'ab-desk'; c.setAttribute('aria-hidden', 'true');
    const cell = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x * px, y * px, w * px, h * px); };
    const draw = (t, typing) => {
      const css = getComputedStyle(c), tk = (n) => css.getPropertyValue(`--color-${n}`).trim();
      const ink = tk('text-primary'), blue = tk('background-primary'), pale = tk('background-accent');
      const beat = typing ? Math.floor(t * 8) % 2 : 0, blink = t % 2.6 > 2.45;
      g.clearRect(0, 0, c.width, c.height);
      SPRITE.slice(0, 9).forEach((row, r) => [...row].forEach((ch, i) => { const k = ch === 'E' && blink ? 'S' : ch; if (INK[k]) cell(7 + i, 1 + r + (typing && r < 7 ? Math.floor(t * 1.5) % 2 * 0.25 : 0), 1, 1, INK[k]); }));
      cell(7, 10, 1, 2, INK.J); cell(17, 10, 1, 2, INK.J);                    // arms
      cell(6, 12 - beat, 2, 1, INK.S); cell(17, 12 - (typing ? 1 - beat : 0), 2, 1, INK.S);   // hands
      cell(8, 9, 9, 4, blue); cell(12, 10.5, 1, 1, typing && Math.floor(t * 2) % 2 ? '#FFFFFF' : pale);   // laptop lid
      cell(7, 13, 11, 1, ink);
      cell(1, 14, 23, 1, '#8A5232'); cell(2, 15, 1, 3, '#8A5232'); cell(22, 15, 1, 3, '#8A5232');   // desk
      cell(2, 12, 2, 2, '#B8434E'); cell(4, 12.5, 0.5, 1, '#B8434E');          // mug
      if (!typing) return;
      cell(2 + beat * 0.5, 10.5, 0.5, 1, pale); cell(3 - beat * 0.5, 9, 0.5, 1, pale);   // steam
      [0, 1, 2].forEach((k) => { const p = (t * 0.8 + k / 3) % 1; g.globalAlpha = 1 - p; cell(20 + k % 2 * 2, 10 - p * 8, k % 2 ? 1 : 2, 1, k % 2 ? blue : pale); g.globalAlpha = 1; });
    };
    let raf = 0;
    const type = () => {
      cancelAnimationFrame(raf);
      if (still) return draw(0, false);
      const t0 = performance.now();
      const tick = (now) => { draw((now - t0) / 1000, true); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    };
    work.append(c);
    setTimeout(() => draw(0, false), 0);
    new IntersectionObserver((e) => { if (e.at(-1).isIntersecting) type(); else cancelAnimationFrame(raf); }).observe(c);
  }
  // one scroll, one section: the browser's own snapping (see about.css), as on Projects.
  // the last section leaves exactly the footer's height free, so the end is a stop too
  const wide = matchMedia('(min-width: 768px)');
  const fitLast = () => {
    const all = view.querySelectorAll('.ab-sec'), last = all[all.length - 1];
    if (!last || view.hidden) return;
    last.style.minHeight = '';
    if (!wide.matches) return;
    const bar = document.querySelector('header')?.offsetHeight || 64;
    const below = document.documentElement.scrollHeight - (last.getBoundingClientRect().bottom + scrollY);
    last.style.setProperty('min-height', `${Math.max(0, Math.round(innerHeight - bar - below))}px`, 'important');
  };
  addEventListener('resize', fitLast);
  addEventListener('hashchange', () => setTimeout(fitLast, 100));
  setTimeout(fitLast, 300);
  // build once when the page is first shown
  img.style.opacity = still ? 1 : 0;
  new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); build(); } }, { threshold: 0.4 }).observe(duo);
})();
