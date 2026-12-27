// Six degrees' picture of a chain: a line for each player showing the years they had at each Premier League club, one under the
// other on the same scale, with the time two neighbours shared marked from one line to the next.
import { esc } from './lib.js';
import { kit } from './shirts.js';

export const SHORT = { 'Arsenal': 'ARS', 'Aston Villa': 'AVL', 'Barnsley': 'BAR', 'Birmingham': 'BIR', 'Blackburn': 'BLB', 'Blackpool': 'BPL', 'Bolton': 'BOL', 'Bournemouth': 'BOU', 'Bradford': 'BRA', 'Brentford': 'BRE', 'Brighton': 'BHA', 'Burnley': 'BUR', 'Cardiff': 'CAR', 'Charlton': 'CHA', 'Chelsea': 'CHE', 'Coventry': 'COV', 'Crystal Palace': 'CRY', 'Derby': 'DER', 'Everton': 'EVE', 'Fulham': 'FUL', 'Huddersfield': 'HUD', 'Hull': 'HUL', 'Ipswich': 'IPS', 'Leeds': 'LEE', 'Leicester': 'LEI', 'Liverpool': 'LIV', 'Luton': 'LUT', 'Man City': 'MCI', 'Man United': 'MUN', 'Middlesbrough': 'MID', 'Newcastle': 'NEW', 'Norwich': 'NOR', "Nott'm Forest": 'NFO', 'Oldham': 'OLD', 'Portsmouth': 'POR', 'QPR': 'QPR', 'Reading': 'REA', 'Sheff United': 'SHU', 'Sheff Wed': 'SHW', 'Southampton': 'SOU', 'Stoke': 'STK', 'Sunderland': 'SUN', 'Swansea': 'SWA', 'Swindon': 'SWI', 'Tottenham': 'TOT', 'Watford': 'WAT', 'West Brom': 'WBA', 'West Ham': 'WHU', 'Wigan': 'WIG', 'Wimbledon': 'WIM', 'Wolves': 'WOL' };
const thisSeasonEnds = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() > 5 ? 1 : 0); };

/* A player's bars: {club, from, to}, where 2007 to 2009 means from the 2007–08 season to the end of 2008–09. Someone who moved in
   the middle of a season has both clubs in it, so the two bars meet halfway. A loan inside a longer spell is drawn on top of it. */
export const spans = p => {
  const list = p.s.filter(s => s[3]).map(s => {
    const ys = (s[6] || []).map(y => y[0] ?? y), from = Math.min(s[1], ...ys);
    return { club: s[0], from, to: Math.max(from + 1, s[2] ?? (ys.length ? 0 : thisSeasonEnds()), ...ys.map(y => y + 1)) };
  }).sort((a, b) => a.from - b.from || b.to - a.to);
  list.forEach((a, i) => { const b = list[i + 1]; if (b && a.to > b.from && a.to - b.from <= 1 && a.to < b.to && a.from < b.from) a.to = b.from = (a.to + b.from) / 2; });
  return list;
};
// The part of a bar its name is centred on: the widest stretch that no loan is drawn over.
export const clear = (b, bars) => {
  const over = bars.slice(bars.indexOf(b) + 1).filter(x => x.from < b.to && x.to > b.from), cuts = [b.from, ...over.flatMap(x => [Math.max(b.from, x.from), Math.min(b.to, x.to)]), b.to], free = [];
  for (let i = 0; i < cuts.length; i += 2) free.push({ from: cuts[i], to: cuts[i + 1] });
  return free.sort((x, y) => (y.to - y.from) - (x.to - x.from))[0];
};
// Where a link sits on both players' bars. l is {club, from, to}, the first and last seasons they shared, each by the year it began.
export const overlap = (a, b, l) => {
  const on = bars => bars.filter(x => x.club === l.club).map(x => [Math.max(x.from, l.from), Math.min(x.to, l.to + 1)]).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0];
  const x = on(a), y = on(b), from = Math.max(x[0], y[0]), to = Math.min(x[1], y[1]);
  return to > from ? { from, to } : { from: l.from, to: l.to + 1 };
};


/* rows: {p, css, note} from the first player to the last. links: what joins each row to the next, or null where nothing does yet.
   when(l) puts a link's years into words. gap is what to say where the chain is still open. won turns the shared time gold. */
export function timeline({ rows, links, when, gap = '', won = false }) {
  const bars = rows.map(r => spans(r.p)), all = bars.flat();
  const lo = Math.min(...all.map(b => b.from)), hi = Math.max(...all.map(b => b.to)), at = y => ((y - lo) / (hi - lo) * 100).toFixed(2) + '%';
  const place = b => `left:${at(b.from)};width:${((b.to - b.from) / (hi - lo) * 100).toFixed(2)}%`;
  const wide = hi - lo > 18, every = wide ? 5 : 2, ticks = []; for (let y = Math.ceil(lo / every) * every; y <= hi; y += every) ticks.push(y);
  const grid = ticks.map(y => `<s style="left:${at(y)}"></s>`).join('');
  const meets = links.map((l, i) => l && overlap(bars[i], bars[i + 1], l));
  // A bar has the time shared with the player before along its top, and with the player after along its bottom, so there's nothing
  // above the first player or below the last. label() puts each mark in its exact place.
  // One club stands out for each player: the one that links them to the player above. So the first player has none.
  const linked = bars.map((list, i) => { const m = meets[i - 1], time = b => Math.min(b.to, m.to) - Math.max(b.from, m.from); return m && list.filter(b => b.club === links[i - 1].club).sort((x, y) => time(y) - time(x))[0]; });
  const names = i => bars[i].map(b => { const c = clear(b, bars[i]); return `<u${b === linked[i] ? ' class="met"' : ''} data-at="${((c.from + c.to) / 2 - lo) / (hi - lo)}" data-full="${esc(b.club)}" data-short="${SHORT[b.club] || esc(b.club)}"></u>`; }).join('');
  const mark = (i, css) => meets[i] ? `<i class="meet ${css}" data-from="${(meets[i].from - lo) / (hi - lo)}" data-to="${(meets[i].to - lo) / (hi - lo)}" style="--i:${i}"></i>` : '';
  const marks = i => mark(i - 1, 'up late') + mark(i, 'down');
  return `<ol class="lines${won ? ' won' : ''}">
    <li class="years" aria-hidden="true"><span></span><div class="chart">${ticks.filter(y => y % (wide ? 10 : 4) === 0).map(y => `<em style="left:${at(y)}"${(y - lo) / (hi - lo) < .06 ? ' class="first"' : (hi - y) / (hi - lo) < .06 ? ' class="last"' : ''}>${y}</em>`).join('')}</div></li>
    ${rows.map(({ p, css = '', note }, i) => `<li class="line ${css}" style="--i:${i}"><h3 style="--long:${Math.max(9, ...p.n.split(/[\s-]/).map(w => w.length))}">${esc(p.n)}</h3><div class="chart" role="img" aria-label="${esc(bars[i].map(b => `${b.club}, ${Math.floor(b.from)} to ${Math.ceil(b.to)}`).join('; '))}">${grid}${bars[i].map(b => { const [c, trim] = kit[b.club] || ['#ffffff', '#16181c']; return `<b style="${place(b)};background:${c};--trim:${trim}"></b>`; }).join('')}${marks(i)}${names(i)}</div>${note ? `<p>${esc(note)}</p>` : ''}</li>${
      i === rows.length - 1 ? '' : links[i] ? `<li class="join" style="--i:${i}"><span><b>${esc(links[i].club)}</b> ${when(links[i])}</span><div class="chart">${grid}${mark(i, 'joint')}</div></li>` : `<li class="open"><span></span><div class="chart">${grid}<span>${gap}</span></div></li>`}`).join('')}
  </ol>`;
}
const THICK = 3; // how thick the lines marking shared time are, in pixels
const GAP = 7, NEAR = 22, FAR = 34; // the least space between two club names, and how far from the middle of its bar a full or short one may be

// Lays names of these widths along a line of this length, each as near its own middle as it can be without touching the next.
export function spread(mids, widths, length) {
  let used = 0; const before = widths.map(w => { const at = used; used += w + GAP; return at; }), groups = [];
  mids.forEach((m, i) => { // names that would touch move together, sharing the distance between them
    groups.push({ sum: m - widths[i] / 2 - before[i], n: 1 });
    for (let k = groups.length - 1; k && groups[k - 1].sum / groups[k - 1].n > groups[k].sum / groups[k].n; k--) { const g = groups.pop(); groups[k - 1].sum += g.sum; groups[k - 1].n += g.n; }
  });
  const room = Math.max(0, length - used + GAP);
  return groups.flatMap(g => Array(g.n).fill(Math.min(room, Math.max(0, g.sum / g.n)))).map((x, i) => Math.round(x + before[i]));
}

/* Places the marks, and writes every club's name on the line above the bars. The whole picture uses one style: full names if they
   all fit close to their bars, or else three letters each. Someone with too many short spells even for that gets a second line of names. */
export function label(root) {
  const lines = [...root.querySelectorAll('.line')].map(line => ({ line, names: [...line.querySelectorAll('u')].sort((a, b) => a.dataset.at - b.dataset.at) }));
  const write = (kind, w) => lines.map(({ line, names }) => {
    names.forEach(u => { u.textContent = u.dataset[kind]; }); // offsetWidth, below, ignores any animation that has the panel shrunk for a moment
    const wide = names.map(u => u.offsetWidth + 1), mids = names.map(u => u.dataset.at * w);
    const place = rows => { const at = []; for (let r = 0; r < rows; r++) { const mine = names.map((_, i) => i).filter(i => i % rows === r); spread(mine.map(i => mids[i]), mine.map(i => wide[i]), w).forEach((x, k) => { at[mine[k]] = x; }); } return at; };
    const near = (at, far) => at.every((x, i) => Math.abs(x + wide[i] / 2 - mids[i]) <= Math.max(far, wide[i] / 2)) && at.every((x, i) => x + wide[i] <= w + 1);
    const one = place(1), fits = near(one, NEAR), two = kind === 'short' && !near(one, FAR), at = two ? place(2) : one;
    line.classList.toggle('two', two);
    names.forEach((u, i) => { u.style.left = at[i] + 'px'; u.classList.toggle('low', two && i % 2 === 1); });
    return fits;
  }).every(Boolean);
  let last = '';
  const fit = () => {
    const w = root.querySelector('.chart').clientWidth; last = size();
    // Marks go on whole pixels, the same distance either side of the line that joins them, so that line is always in the middle.
    root.querySelectorAll('.meet').forEach(m => { const a = m.dataset.from * w, b = m.dataset.to * w, mid = Math.round((a + b) / 2 - THICK / 2), side = m.matches('.joint') ? 0 : Math.max(2, Math.floor((b - a - THICK) / 2) - 1); m.style.left = mid - side + 'px'; m.style.width = THICK + side * 2 + 'px'; });
    write('full', w) || write('short', w);
  };
  // The lettering can arrive after the page does, and then the names are a different width. The years show when that happens.
  const chart = root.querySelector('.chart'), year = root.querySelector('.years em'), size = () => chart.clientWidth + ' ' + year?.offsetWidth;
  const watch = new ResizeObserver(() => { if (size() !== last) fit(); }); watch.observe(root); if (year) watch.observe(year);
  fit();
}
