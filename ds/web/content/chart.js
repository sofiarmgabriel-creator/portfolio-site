// Bar chart. Spec: components/chart/README.md · Styles: chart.css
//   renderBarChart(figure, { categories, series: [{ name, values }], highlight, orientation, stack, format })
// Call it again with new data (a period switch) and the bars grow to their new sizes.
// Names and labels are inserted as text (never as HTML), so data from an API or a CSV can't inject markup.

const OTHER = 'Other';

// Clean axis steps: 0, 500, 1,000… (about 4 lines)
function niceTicks(max, count = 4) {
  if (!(max > 0)) return [0, 1];
  const raw = max / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => +(i * step).toFixed(10));
}

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

// ---- Shared by the bar and line charts ----

// Series colors in order (theme first, then helpers); past the theme's distinct colors the rest fold into "Other",
// so a color is never invented or reused. One series gets no color here (each chart decides: tint, or series 1).
function prepareSeries(figure, input = [], categories) {
  const maxSeries = parseInt(getComputedStyle(figure).getPropertyValue('--chart-series-max'), 10) || 6;
  let series = input.map((s) => ({ name: String(s.name), values: s.values.map((v) => (v == null ? null : Number(v))) }));
  if (series.length > 1 && series.length > maxSeries) {
    const keep = series.slice(0, maxSeries - 1), rest = series.slice(maxSeries - 1);
    series = [...keep, { name: OTHER, other: true, values: categories.map((_, i) => rest.reduce((sum, s) => sum + (s.values[i] || 0), 0)) }];
  }
  const single = series.length === 1;
  series.forEach((s, i) => { s.color = single ? null : s.other ? 'var(--color-chart-other)' : `var(--color-chart-series-${i + 1})`; });
  return series;
}

// The header with its Table / Chart toggle
function ensureHeader(figure) {
  let header = figure.querySelector('.ds-chart__header');
  if (!header) { header = el('figcaption', 'ds-chart__header'); figure.prepend(header); }
  if (header.querySelector('.ds-chart__toggle')) return;
  const toggle = el('button', 'ds-button ds-chart__toggle');
  toggle.type = 'button'; toggle.dataset.variant = 'ghost'; toggle.dataset.size = 'sm';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.append(el('span', 'ds-button__label', 'Table'));
  toggle.addEventListener('click', () => {
    const on = figure.dataset.view !== 'table';
    if (on) figure.dataset.view = 'table'; else delete figure.dataset.view;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.querySelector('.ds-button__label').textContent = on ? 'Chart' : 'Table';
  });
  header.append(toggle);
}

// Legend: for 2+ series only. Bars get a square swatch, lines a short line (the key mirrors the mark)
function buildLegend(series, kind = 'bar') {
  const legend = el('ul', 'ds-chart__legend');
  legend.setAttribute('aria-label', 'Legend');
  series.forEach((s) => { const li = el('li'); const sw = el('span', kind === 'line' ? 'ds-chart__key' : 'ds-chart__swatch'); sw.style.setProperty('--c', s.color); li.append(sw, document.createTextNode(s.name)); legend.append(li); });
  return legend;
}

// Table view: the same numbers as a real table (row and column headers, the title as caption)
function buildTable(title, categoryLabel, categories, series, fmt, totals) {
  const wrap = el('div', 'ds-chart__table-wrap');
  const table = el('table', 'ds-chart__table');
  table.append(el('caption', null, title));
  const thead = el('thead'), hr = el('tr');
  hr.append(el('th', null, categoryLabel ?? ''), ...series.map((s) => el('th', null, s.name)));
  if (totals) hr.append(el('th', null, 'Total'));
  hr.querySelectorAll('th').forEach((th) => th.setAttribute('scope', 'col'));
  thead.append(hr);
  const tbody = el('tbody');
  categories.forEach((c, ci) => {
    const tr = el('tr'); const th = el('th', null, c); th.setAttribute('scope', 'row');
    tr.append(th, ...series.map((s) => el('td', null, s.values[ci] == null ? '–' : fmt(s.values[ci]))));
    if (totals) tr.append(el('td', null, fmt(totals[ci])));
    tbody.append(tr);
  });
  table.append(thead, tbody); wrap.append(table);
  return wrap;
}

export function renderBarChart(figure, opts) {
  const { categories = [], highlight, orientation = 'vertical', stack = false } = opts;
  const fmt = opts.format ?? ((v) => new Intl.NumberFormat().format(v));
  const horizontal = orientation === 'horizontal';

  const series = prepareSeries(figure, opts.series, categories);
  const single = series.length === 1;

  const totals = categories.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] || 0), 0));
  const peak = stack ? Math.max(0, ...totals) : Math.max(0, ...series.flatMap((s) => s.values));
  const ticks = niceTicks(peak), top = ticks.at(-1) || 1;
  const pct = (v) => `${(Math.max(0, v) / top) * 100}%`;
  const compact = top >= 10000 ? new Intl.NumberFormat(undefined, { notation: 'compact' }) : null;
  const tickLabel = opts.formatAxis ?? ((v) => (compact ? compact.format(v) : new Intl.NumberFormat().format(v)));

  // Remember the old sizes, so a re-render animates from them instead of from zero
  const prev = figure._chartSizes;
  const before = prev && prev.length === categories.length * series.length ? prev : null;
  figure.querySelectorAll(':scope > :is(.ds-chart__frame, .ds-chart__legend, .ds-chart__table-wrap)').forEach((n) => n.remove());
  figure.dataset.orientation = orientation;
  figure.toggleAttribute('data-stack', !!stack && !single);

  ensureHeader(figure);

  // ---- Frame ----
  const frame = el('div', 'ds-chart__frame');
  const plot = el('ul', 'ds-chart__plot');
  const title = figure.querySelector('.ds-chart__title')?.textContent ?? 'Chart';
  plot.setAttribute('aria-label', `${title}. Use the arrow keys to go through the ${horizontal ? 'rows' : 'columns'}.`);
  const tip = el('div', 'ds-chart__tooltip'); tip.hidden = true; tip.setAttribute('aria-hidden', 'true');

  ticks.forEach((t, i) => {
    const line = el('span', 'ds-chart__line'); line.style.setProperty('--p', pct(t));
    if (i === 0) line.dataset.base = '';
    plot.append(line);
  });
  const axis = el('div', horizontal ? 'ds-chart__xh' : 'ds-chart__y');
  axis.setAttribute('aria-hidden', 'true');
  ticks.forEach((t) => { const s = el('span', null, tickLabel(t)); s.style.setProperty('--p', pct(t)); axis.append(s); });

  const sizes = [];
  const cols = categories.map((cat, ci) => {
    const col = el('li', 'ds-chart__col');
    col.tabIndex = ci === (highlight ?? categories.length - 1) ? 0 : -1;
    const parts = series.map((s) => `${s.name} ${fmt(s.values[ci] ?? 0)}`);
    col.setAttribute('aria-label', single ? `${cat}: ${fmt(series[0].values[ci] ?? 0)}` : `${cat}: ${parts.join(', ')}${stack ? `, total ${fmt(totals[ci])}` : ''}`);
    const marks = el('span', 'ds-chart__marks'); marks.setAttribute('aria-hidden', 'true');
    series.forEach((s, si) => {
      const bar = el('i', 'ds-chart__bar');
      const v = s.values[ci] ?? 0;
      // Stacked segments: each sits on the one below with a 2px surface gap taken out of its own height
      const size = stack && !single ? `calc(${pct(v)}${si ? ' - 2px' : ''})` : pct(v);
      sizes.push(size);
      bar.style.setProperty('--v', before?.[sizes.length - 1] ?? '0%');
      bar.dataset.v = size;
      if (s.color) bar.style.setProperty('--c', s.color);
      if (single && ci === highlight) bar.dataset.highlight = '';
      marks.append(bar);
    });
    col.append(marks);
    if (single && ci === highlight) {
      const pill = el('span', 'ds-chart__pill', fmt(series[0].values[ci] ?? 0));
      pill.setAttribute('aria-hidden', 'true');
      pill.style.setProperty('--v', before?.pill ?? '0%');
      pill.dataset.v = pct(series[0].values[ci] ?? 0);
      col.append(pill);
    }
    // Tooltip: the value leads, the series name follows; one tooltip lists every series
    const show = () => {
      tip.replaceChildren(el('span', 'ds-chart__tooltip-head', cat));
      series.forEach((s) => {
        const row = el('span', 'ds-chart__tooltip-row');
        const key = el('span', 'ds-chart__key'); key.style.setProperty('--c', s.color ?? (ci === highlight ? 'var(--color-chart-bar-highlight)' : 'var(--color-chart-bar)'));
        row.append(key, el('b', null, fmt(s.values[ci] ?? 0)), el('span', null, s.name));
        tip.append(row);
      });
      if (stack && !single) { const row = el('span', 'ds-chart__tooltip-row'); row.append(el('b', null, fmt(totals[ci])), el('span', null, 'Total')); tip.append(row); }
      const f = frame.getBoundingClientRect(), r = col.getBoundingClientRect(), m = marks.getBoundingClientRect();
      if (horizontal) { tip.style.setProperty('--x', `${m.right - f.left + 8}px`); tip.style.setProperty('--y', `${r.top - f.top + r.height / 2}px`); tip.style.translate = '0 -50%'; }
      else { tip.style.setProperty('--x', `${r.left - f.left + r.width / 2}px`); tip.style.setProperty('--y', `${Math.min(m.top, r.bottom - 4) - f.top}px`); tip.style.translate = ''; }
      tip.hidden = false;
      // keep it inside the chart
      const t = tip.getBoundingClientRect();
      if (t.left < f.left) tip.style.setProperty('--x', `${parseFloat(tip.style.getPropertyValue('--x')) + (f.left - t.left)}px`);
      if (t.right > f.right) tip.style.setProperty('--x', `${parseFloat(tip.style.getPropertyValue('--x')) - (t.right - f.right)}px`);
      // too tall a column: drop the tooltip so its top sits at the top of the chart (cards clip anything above)
      if (!horizontal && t.top < f.top) tip.style.setProperty('--y', `${t.height + 8}px`);
    };
    const hide = () => { tip.hidden = true; };
    col.addEventListener('pointerenter', show);
    col.addEventListener('pointerleave', () => { if (document.activeElement !== col) hide(); });
    col.addEventListener('focus', show);
    col.addEventListener('blur', hide);
    plot.append(col);
    return col;
  });
  sizes.pill = cols.length && single && highlight != null ? pct(series[0].values[highlight] ?? 0) : null;
  figure._chartSizes = sizes;

  // Arrow keys move between columns (one tab stop for the whole chart)
  plot.addEventListener('keydown', (e) => {
    const i = cols.indexOf(document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: cols.length - 1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    const n = cols[Math.max(0, Math.min(cols.length - 1, next))];
    cols.forEach((c) => (c.tabIndex = -1)); n.tabIndex = 0; n.focus();
  });
  plot.addEventListener('keydown', (e) => { if (e.key === 'Escape') tip.hidden = true; });

  // Category labels
  const labels = el('div', horizontal ? 'ds-chart__names' : 'ds-chart__x');
  labels.setAttribute('aria-hidden', 'true');
  categories.forEach((c, i) => { const s = el('span', null, c); if (single && i === highlight) s.dataset.highlight = ''; labels.append(s); });

  if (horizontal) {
    // Grouped rows: thinner bars (12px each) so a row of several series doesn't get too tall
    const grouped = !stack && !single;
    figure.style.setProperty('--_bh', grouped ? '12px' : 'var(--_bw)');
    figure.style.setProperty('--_row', grouped ? `calc(${series.length} * 12px + ${series.length - 1} * 2px)` : 'var(--_bw)');
    plot.querySelectorAll('.ds-chart__col').forEach((c) => (c.style.minHeight = 'var(--_row)'));
    frame.append(labels, plot, axis, tip);
  } else frame.append(axis, plot, labels, tip);
  figure.append(frame);

  if (!single) figure.append(buildLegend(series));

  figure.append(buildTable(title, opts.categoryLabel, categories, series, fmt, stack && !single ? totals : null));

  // Grow the bars on the next frame (CSS animates the change; Reduce motion turns the animation off)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    figure.querySelectorAll('.ds-chart__bar, .ds-chart__pill').forEach((b) => b.style.setProperty('--v', b.dataset.v));
  }));
  return figure;
}

// =====================================================================================================
// Line chart. Spec: components/line-chart/README.md
//   renderLineChart(figure, { categories, series: [{ name, values }], area, zero, format })
// One series: the series-1 color, a soft area wash under it, the last point marked with its value.
// Several: series colors in order, a legend, and a name at the end of each line when they don't collide.
// The crosshair finds the nearest point under the pointer; the tooltip lists every series at that point.
// =====================================================================================================

// Axis range that fits the data: from 0 when asked (or when values are close to 0), otherwise from a clean step below the minimum
function niceRange(min, max, zero, count = 4) {
  if (zero || min >= 0 && min < (max - min) * 0.5) min = Math.min(0, min);
  if (max === min) max = min + 1;
  const raw = (max - min) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(10));
}

const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function renderLineChart(figure, opts) {
  const { categories = [] } = opts;
  const fmt = opts.format ?? ((v) => new Intl.NumberFormat().format(v));
  const series = prepareSeries(figure, opts.series, categories);
  const single = series.length === 1;
  if (single) series[0].color = 'var(--color-chart-series-1)';
  const area = opts.area ?? single;                      // the soft wash: on for one series, off for several (they'd overlap)
  const n = categories.length;

  const all = series.flatMap((s) => s.values).filter((v) => v != null);
  const ticks = niceRange(Math.min(...all), Math.max(...all), opts.zero);
  const lo = ticks[0], hi = ticks.at(-1);
  const yPct = (v) => ((v - lo) / (hi - lo)) * 100;           // 0 = bottom, 100 = top
  const xPct = (i) => (n > 1 ? (i / (n - 1)) * 100 : 50);
  const compact = Math.max(Math.abs(lo), Math.abs(hi)) >= 10000 ? new Intl.NumberFormat(undefined, { notation: 'compact' }) : null;
  const tickLabel = opts.formatAxis ?? ((v) => (compact ? compact.format(v) : new Intl.NumberFormat().format(v)));

  const firstRender = !figure._lineDrawn;
  figure._lineDrawn = true;
  figure.querySelectorAll(':scope > :is(.ds-chart__frame, .ds-chart__legend, .ds-chart__table-wrap)').forEach((x) => x.remove());
  figure.dataset.kind = 'line';
  delete figure.dataset.orientation; figure.removeAttribute('data-stack');
  ensureHeader(figure);
  const title = figure.querySelector('.ds-chart__title')?.textContent ?? 'Chart';

  const frame = el('div', 'ds-chart__frame');
  const plot = el('div', 'ds-chart__plot');
  plot.tabIndex = 0;
  plot.setAttribute('role', 'group');
  plot.setAttribute('aria-roledescription', 'line chart');
  plot.setAttribute('aria-label', `${title}. ${n} points, from ${categories[0]} to ${categories[n - 1]}. Use the arrow keys to go through the points.`);
  const live = el('span', 'ds-visually-hidden'); live.setAttribute('aria-live', 'polite');

  ticks.forEach((t, i) => { const line = el('span', 'ds-chart__line'); line.style.setProperty('--p', `${yPct(t)}%`); if (i === 0 && lo === 0) line.dataset.base = ''; plot.append(line); });
  const axis = el('div', 'ds-chart__y'); axis.setAttribute('aria-hidden', 'true');
  ticks.forEach((t) => { const s = el('span', null, tickLabel(t)); s.style.setProperty('--p', `${yPct(t)}%`); axis.append(s); });

  // Lines (and the area wash) in one SVG stretched over the plot; the stroke keeps its 2px however it's stretched
  const svg = svgEl('svg', { class: 'ds-chart__svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const pts = (s) => s.values.map((v, i) => (v == null ? null : [xPct(i), 100 - yPct(v)]));
  // Split at gaps (missing values), so a missing month isn't drawn as a straight line across
  const runs = (p) => p.reduce((acc, q) => { if (q) acc.at(-1).push(q); else if (acc.at(-1).length) acc.push([]); return acc; }, [[]]).filter((r) => r.length);
  series.forEach((s, si) => {
    const p = pts(s);
    runs(p).forEach((run) => {
      const d = run.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
      if (area) svg.append(svgEl('path', { class: 'ds-chart__area', d: `${d} L${run.at(-1)[0]} 100 L${run[0][0]} 100 Z`, style: `--c:${s.color}` }));
      svg.append(svgEl('path', { class: 'ds-chart__path', d, style: `--c:${s.color}` }));
    });
  });
  if (firstRender && !reduceMotion()) svg.dataset.draw = '';   // the first time, the lines draw in from the left
  plot.append(svg);

  // The crosshair and the points it lands on (dots carry a 2px ring in the card's color)
  const cross = el('span', 'ds-chart__cross'); cross.hidden = true; plot.append(cross);
  const dots = series.map((s) => { const d = el('span', 'ds-chart__dot'); d.style.setProperty('--c', s.color); d.hidden = true; plot.append(d); return d; });

  // The last point of each series: marked with a dot; one series also shows its value, several show their names
  // at the line ends when they're far enough apart (otherwise the legend carries the names)
  const ends = series.map((s, si) => { let i = s.values.length - 1; while (i >= 0 && s.values[i] == null) i--; return { si, i, y: i >= 0 ? yPct(s.values[i]) : null }; }).filter((e) => e.i >= 0);
  ends.forEach(({ si, i, y }) => { const d = el('span', 'ds-chart__dot'); d.dataset.end = ''; d.style.setProperty('--c', series[si].color); d.style.setProperty('--x', `${xPct(i)}%`); d.style.setProperty('--y', `${y}%`); plot.append(d); });
  const sorted = [...ends].sort((a, b) => a.y - b.y);
  const apart = sorted.every((e, k) => k === 0 || e.y - sorted[k - 1].y >= 9);   // ~9% of the plot height ≈ one label
  if (single && ends[0]) {
    const pill = el('span', 'ds-chart__pill', fmt(series[0].values[ends[0].i]));
    pill.setAttribute('aria-hidden', 'true'); pill.dataset.line = '';
    pill.style.setProperty('--x', `${xPct(ends[0].i)}%`); pill.style.setProperty('--y', `${ends[0].y}%`);
    plot.append(pill);
  } else if (!single && series.length <= 4 && apart) {
    figure.dataset.endLabels = '';
    ends.forEach(({ si, y }) => { const t = el('span', 'ds-chart__end', series[si].name); t.setAttribute('aria-hidden', 'true'); t.style.setProperty('--y', `${y}%`); plot.append(t); });
  } else delete figure.dataset.endLabels;

  // x labels: at most ~7, evenly spaced and counted back from the latest point, which is always shown
  const labels = el('div', 'ds-chart__x'); labels.dataset.line = ''; labels.setAttribute('aria-hidden', 'true');
  const room = Math.max(3, Math.min(7, Math.floor((figure.clientWidth || 600) / 64)));   // about one label per 64px
  const every = Math.max(1, Math.ceil(n / room));
  categories.forEach((c, i) => {
    if ((n - 1 - i) % every) return;
    const s = el('span', null, c); s.style.setProperty('--x', `${xPct(i)}%`);
    if (i === 0) s.dataset.edge = 'start'; else if (i === n - 1) s.dataset.edge = 'end';
    labels.append(s);
  });

  const tip = el('div', 'ds-chart__tooltip'); tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  let current = null;
  const show = (i) => {
    current = i;
    cross.hidden = false; cross.style.setProperty('--x', `${xPct(i)}%`);
    series.forEach((s, si) => {
      const v = s.values[i];
      dots[si].hidden = v == null;
      if (v != null) { dots[si].style.setProperty('--x', `${xPct(i)}%`); dots[si].style.setProperty('--y', `${yPct(v)}%`); }
    });
    tip.replaceChildren(el('span', 'ds-chart__tooltip-head', categories[i]));
    // rows in the order the lines sit at this point (highest first), so the tooltip reads like the chart
    [...series].sort((p, q) => (q.values[i] ?? -Infinity) - (p.values[i] ?? -Infinity)).forEach((s) => {
      const row = el('span', 'ds-chart__tooltip-row'); const key = el('span', 'ds-chart__key'); key.style.setProperty('--c', s.color);
      row.append(key, el('b', null, s.values[i] == null ? '–' : fmt(s.values[i])), el('span', null, s.name)); tip.append(row);
    });
    const f = frame.getBoundingClientRect(), r = plot.getBoundingClientRect();
    const x = r.left - f.left + (r.width * xPct(i)) / 100;
    const topY = Math.max(...series.map((s) => (s.values[i] == null ? -1 : yPct(s.values[i]))));
    tip.hidden = false;
    tip.style.translate = '';
    tip.style.setProperty('--x', `${x}px`);
    tip.style.setProperty('--y', `${r.top - f.top + r.height * (1 - topY / 100) - 8}px`);
    const t = tip.getBoundingClientRect();
    if (t.top < f.top) {
      // no room above the highest point: sit beside the crosshair instead, so no point is covered
      const right = x + 12 + t.width <= f.width;
      tip.style.setProperty('--y', '0px');
      tip.style.translate = right ? '12px 0' : 'calc(-100% - 12px) 0';
    } else {
      if (t.left < f.left) tip.style.setProperty('--x', `${x + (f.left - t.left)}px`);
      if (t.right > f.right) tip.style.setProperty('--x', `${x - (t.right - f.right)}px`);
    }
    live.textContent = `${categories[i]}: ${series.map((s) => `${single ? '' : s.name + ' '}${s.values[i] == null ? 'no value' : fmt(s.values[i])}`).join(', ')}`;
  };
  const hide = () => { current = null; cross.hidden = true; dots.forEach((d) => (d.hidden = true)); tip.hidden = true; };
  const nearest = (clientX) => { const r = plot.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1)))); };
  plot.addEventListener('pointermove', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerdown', (e) => show(nearest(e.clientX)));
  plot.addEventListener('pointerleave', () => { if (document.activeElement !== plot) hide(); });
  plot.addEventListener('focus', () => show(current ?? n - 1));
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => {
    const i = current ?? n - 1;
    const next = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === 'Escape') { hide(); return; }
    if (next == null) return;
    e.preventDefault(); show(Math.max(0, Math.min(n - 1, next)));
  });

  frame.append(axis, plot, labels, tip, live);
  figure.append(frame);
  if (!single) figure.append(buildLegend(series, 'line'));
  figure.append(buildTable(title, opts.categoryLabel, categories, series, fmt, null));
  return figure;
}
