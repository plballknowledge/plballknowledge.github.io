import { rng, take, esc, num, main, clubs, surname } from '../lib.js';
import { season } from '../facts.js';
import { arrows, redCard, upArrow } from '../pixels.js';
import { rivals } from '../rivals.js';
import { solo, WIDE, HIGH } from '../solo.js';
import { CLUBS } from '../club-topics.js';

/* Higher or lower, played as a solo run: twenty calls that start very easy and get tighter, in stages. Each stage is an opponent to
   beat. calls: how many it lasts. lost: said when they win the ball. did: what they did to you, for the line under the result. While it's
   being played, only the countdown and its colour show how far along it is. */
const CALLS = 20, EASY = .88, TIGHT = .045; // the gap aimed for, as a share of the bigger number, at the first call and the last
export const STAGES = [
  { calls: 3, lost: 'Robbed by the striker', did: 'robbed' },
  { calls: 3, lost: 'Caught by the winger', did: 'caught' },
  { calls: 4, lost: 'Crunched by the enforcer', did: 'crunched' },
  { calls: 3, lost: 'Blocked by the full back', did: 'blocked' },
  { calls: 3, lost: 'Stopped by the centre-back', did: 'stopped' },
  { calls: 2, lost: 'Saved by the keeper', did: 'denied' },
  { calls: 2, lost: '' },
];
const stageAt = n => { let i = 0; for (let left = n; i < STAGES.length - 1 && left >= STAGES[i].calls; i++) left -= STAGES[i].calls; return i; }; // the stage of call n, counting from 0
const right = g => g.calls.filter(Boolean).length;
const shot = k => k === CALLS ? 'goal' : k === CALLS - 1 ? 'post' : 'wide';
const how = k => k === CALLS ? 'Goal!' : k === CALLS - 1 ? 'Off the woodwork' : k === CALLS - 2 ? 'Skied it' : STAGES[stageAt(k)].lost;
const away = k => `${CALLS - k} away`; // how many more right calls would have scored
const gap = (a, b, scale) => Math.abs(a - b) / (scale || Math.max(a, b)); // scale: what counts as the widest gap, when a share of the number makes no sense
const STATS = [ // title, unit, career figure, or the position of the figure in a club spell
  ['Premier League career goals', 'goals', p => p.G],
  ['Premier League career appearances', 'appearances', p => p.A],
  ['Premier League goals for one club', 'goals', null, 4],
  ['Premier League appearances for one club', 'appearances', null, 3],
];

/* From TOPICS on, goals and appearances are the regulars, there's a day about clubs at least once a week (see club-topics.js), and
   something else turns up now and then. all: everyone who can be used, as
   { p player, v number, c club for the shirt, note under the name }. ask, low, high: the words, when "higher or lower" doesn't fit. */
const TOPICS = '2027-01-01', dayNo = day => Math.round(Date.parse(day) / 864e5);
const whole = p => !p.m?.length && p.s.every(s => s[5] && Array.isArray(s[6]?.[0])); // every Premier League season is known
const best = p => { // the season with most goals, all clubs together
  const by = {}; for (const s of p.s) for (const [y, , g] of s[6]) { by[y] ??= { g: 0, top: -1 }; by[y].g += g; if (g > by[y].top) { by[y].top = g; by[y].c = s[0]; } }
  const [y, x] = Object.entries(by).sort((a, b) => b[1].g - a[1].g || a[0] - b[0])[0]; return { p, v: x.g, c: x.c, note: `${x.c}, ${season(+y)}` };
};
const spell = (l, col, least) => l.flatMap(p => p.s.filter(s => s[5] && s[col] >= least && p.s.filter(o => o[0] === s[0]).length === 1).map(s => ({ p, v: s[col], c: s[0], note: 'for ' + s[0] })));
const REGULAR = [
  { title: 'Premier League career goals', unit: 'goals', all: l => l.filter(p => p.G >= 8).map(p => ({ p, v: p.G, c: main(p) })) },
  { title: 'Premier League career appearances', unit: 'appearances', all: l => l.filter(p => p.A >= 30).map(p => ({ p, v: p.A, c: main(p) })) },
  { title: 'Premier League goals for one club', unit: 'goals', all: l => spell(l, 4, 8) },
  { title: 'Premier League appearances for one club', unit: 'appearances', all: l => spell(l, 3, 30) },
];
const NOW_AND_THEN = [
  { title: 'Goals in their best Premier League season', unit: 'goals', all: l => l.filter(whole).map(best).filter(x => x.v >= 8) },
  // small numbers, so a gap is measured in hat-tricks, and data from before they were counted has none
  { title: 'Premier League hat-tricks', unit: 'hat-tricks', scale: 9, all: (l, trivia) => l.filter(p => trivia.hats?.[p.n]).map(p => ({ p, v: trivia.hats[p.n], c: main(p) })) },
  { title: 'First Premier League season', unit: '', years: 1, scale: 30, ask: 'Was the first Premier League season for WHO before or after THAT?', low: ['Before', 'came first'], high: ['After', 'came later'],
    all: l => l.filter(whole).map(p => ({ p, v: Math.min(...p.s.flatMap(s => s[6].filter(x => x[1] > 0).map(x => x[0]))), c: main(p) })) },
  { title: 'Goals per 100 Premier League games', unit: 'per 100 games', low: ['Lower', 'scored less often'], high: ['Higher', 'scored more often'], all: l => l.filter(p => p.A >= 50 && p.G != null).map(p => ({ p, v: Math.round(p.G / p.A * 100), c: main(p) })).filter(x => x.v >= 10) },
  { title: 'Wikipedia page views in 60 days', unit: 'views', low: ['Lower', 'has fewer'], high: ['Higher', 'has more'], all: (l, trivia) => l.map(p => ({ p, v: Math.round((trivia.views?.[p.n] || 0) / 100) * 100, c: main(p) })).filter(x => x.v >= 3000) },
];
/* Each block of fourteen days has every regular twice, three club days and three of the others, in an order that never asks the same
   thing, or two that aren't regulars, two days running. A club day is never more than a week after the last one, so there's at least
   one in any seven days, and nothing but the regulars comes back within a week. */
const BLOCK = 14, blocks = [];
const order = n => {
  if (blocks[n]) return blocks[n];
  const r = rng('topics' + n), old = n ? order(n - 1) : [], next = (l, i) => l[(n * 3 + i) % l.length], special = t => !REGULAR.includes(t);
  const pool = [...REGULAR, ...REGULAR, ...[0, 1, 2].flatMap(i => [next(CLUBS, i), next(NOW_AND_THEN, i)])];
  const good = o => {
    const l = [...old, ...o], club = l.flatMap((t, i) => t.clubs ? [i] : []);
    return l.every((t, i) => i < old.length || (t !== l[i - 1] && !(special(t) && (!i || special(l[i - 1]) || l.slice(Math.max(0, i - 6), i).includes(t)))))
      && club.every((x, i) => x - (i ? club[i - 1] : -1) <= 7) && l.length - club.at(-1) <= 5;
  };
  for (;;) { const o = pool.map(t => [r(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (good(o)) return blocks[n] = o; }
};
const topic = (day, trivia) => {
  const n = dayNo(day) - dayNo(TOPICS), t = order(Math.floor(n / BLOCK))[n % BLOCK];
  return t.unit === 'hat-tricks' && !trivia.hats ? NOW_AND_THEN[0] : t.clubs && !t.old && !trivia.results ? CLUBS[0] : t;
};
const show = (z, v) => z.years ? season(v) : z.as === 'place' ? v + (['th', 'st', 'nd', 'rd'][v > 10 && v < 14 ? 0 : v % 10] || 'th') : z.as === 'tenths' ? v.toFixed(1) : num(v);

export default {
  id: 'higher-lower', version: 3, name: 'Higher or lower',
  blurb: 'A solo run at goal: twenty calls that keep getting tighter.',
  art: arrows,

  // Whole numbers sometimes leave no run that keeps tightening, so from TOPICS on it's drawn again until one does.
  make(day, players, trivia) {
    for (let i = 0; ; i++) { const z = this.draw(day, players, trivia, i || ''); if (day < TOPICS || i > 30) return z; try { this.check(z); return z; } catch { /* draw again */ } }
  },
  draw(day, players, trivia, again) {
    const r = rng(day + 'solo1' + again), t = day >= TOPICS ? topic(day, trivia) : null, [title, unit, career, col] = t ? [t.title, t.unit] : take(r, STATS), scale = t?.scale;
    const place = t && new Map(players.slice(0, 900).map((p, i) => [p, i]));
    const all = t?.clubs ? t.all(trivia) : t ? t.all(players.slice(0, 900), trivia).map(x => ({ ...x, fame: place.get(x.p) })) : players.slice(0, 900).flatMap((p, fame) => (career
      ? (career(p) != null ? [{ p, v: career(p), c: main(p) }] : [])
      : p.s.filter(s => s[5] && p.s.filter(o => o[0] === s[0]).length === 1).map(s => ({ p, v: s[col], c: s[0] }))).map(x => ({ ...x, fame })))
      .filter(x => x.v >= (unit === 'goals' ? 8 : 30));
    // It opens with a very big or very small number, so the next can be far from it, and only with the best-known players.
    const known = n => all.filter(x => x.fame < n), first = known(150).sort((a, b) => b.v - a.v);
    const run = [take(r, r() < .5 ? first.slice(0, 15) : first.slice(-25))];
    for (let i = 0; i < CALLS; i++) {
      const l = run.at(-1), far = i / (CALLS - 1), aim = EASY * Math.pow(TIGHT / EASY, Math.pow(far, 1.15)) * (1 + (r() - .5) * .3 * far), up = r() < .5;
      const near = known(150 + Math.round(far * 600)).filter(x => x.v !== l.v && !run.some(y => y.p === x.p) && !(t?.clubs && (run.slice(-4).some(y => y.c === x.c) || run.filter(y => y.c === x.c).length > 2)))
        .map(x => [Math.abs(gap(x.v, l.v, scale) - aim) + ((x.v > l.v) === up ? 0 : .03) + r() * .02 + (t ? .03 * run.filter(y => y.v === x.v).length : 0), x]).sort((a, b) => a[0] - b[0]);
      run.push(take(r, near.slice(0, 4))[1]);
    }
    return { day, title, unit, years: t?.years, scale, ask: t?.ask, low: t?.low, high: t?.high, as: t?.as, up: t?.up, run: run.map(({ p, name, v, c, note }) => ({ p, name, v, c, note: note || (t || career ? clubs(p) : 'for ' + c) })) };
  },
  check(z) {
    if (z.run.length !== CALLS + 1 || new Set(z.run.map(x => x.p.n)).size !== CALLS + 1) throw Error('repeated or missing player');
    if (z.run.some((x, i) => i && x.v === z.run[i - 1].v)) throw Error('a tie cannot be called');
    const gaps = z.run.slice(1).map((x, i) => gap(x.v, z.run[i].v, z.scale)), mean = a => a.reduce((n, x) => n + x, 0) / a.length;
    if (Math.min(...gaps.slice(0, 3)) < .5) throw Error('an opening call is not easy');
    if (!(mean(gaps.slice(0, 5)) > mean(gaps.slice(5, 10)) && mean(gaps.slice(5, 10)) > mean(gaps.slice(10, 15)) && mean(gaps.slice(10, 15)) > mean(gaps.slice(15)))) throw Error('it does not get tighter');
  },

  start: () => ({ calls: [] }),
  result: g => `${how(right(g))}${right(g) === CALLS ? '' : ','} ${right(g)}/${CALLS}`,
  share: g => `${right(g)}/${CALLS} ${right(g) === CALLS ? '⚽ ' : ''}${how(right(g)).toLowerCase()}${right(g) === CALLS - 1 || right(g) === CALLS - 2 ? ', ' + away(right(g)) : ''}`,
  points: g => right(g) / CALLS * 100, // five for each right call

  play({ puzzle: z, state: g, ui }) {
    const n = g.calls.length, k = right(g), at = stageAt(n), stats = [['Run', `${k}/${CALLS}`]];
    const team = () => { const f = right(ui.first || g); return rivals(f, rng(z.day + 'rivals' + f)); }; // practice is against the same team as the go that counted
    if (g.end) {
      const seen = z.run.slice(0, n + 1), a = seen.at(-2), b = seen.at(-1), t = team(), i = Math.min(stageAt(k), 6);
      const line = i < 6 ? `${esc(t.men[i][0])} ${STAGES[i].did} you${i ? ` after you beat ${i}` : ''}.` : k === CALLS ? 'You beat the lot and scored.' : `You beat the lot, then ${k === CALLS - 1 ? 'hit the woodwork' : 'put it over the bar'}.`;
      ui.screen(stats, `<h2 class="result">${how(k)}</h2>${pips(g, n)}
        ${k < CALLS ? `<p class="away">${away(k)} from scoring</p>` : ''}<p>You vs. ${esc(t.title)}. ${line}</p>
        ${k < CALLS ? `<p>${esc(b.p.n)} ended it: ${show(z, b.v)}${z.unit ? ' ' + (b.v === 1 ? z.unit.replace(/s$/, '') : z.unit) : ''}, against ${show(z, a.v)} for ${esc(a.p.n)}.</p>` : ''}<h3>${z.title}</h3>
        <div class="rows reveal">${seen.map((x, i) => ui.row(x.c, x.name || x.p.n, x.note.replace(/^for /, ''), `<div class="num ${i ? (g.calls[i - 1] ? 'y' : 'n') : ''}">${show(z, x.v)}<small>${i ? (g.calls[i - 1] ? 'Right' : 'Wrong') : 'Start'}</small></div>`)).reverse().join('')}</div>${ui.ending()}`);
      return;
    }
    const side = (x, v) => `<div class="side">${ui.shirt(x.c)}<h3>${esc(x.name || x.p.n)}</h3><p>${esc(x.note).replace(/\d{4}–\d+/, y => `<span class="whole">${y}</span>`)}</p><div class="v${v === '?' ? ' q' : ''}">${v}</div></div>`;
    const a = z.run[n], b = z.run[n + 1], who = esc(b.name || surname(b.p)), left = CALLS - n, low = z.low || ['Lower', 'has fewer'], high = z.high || ['Higher', 'has more'];
    ui.screen(stats, `<h2>${z.title}</h2>
      <div class="solo heat${at}${n ? ' tick' : ''}"><b class="left" aria-label="${left} to go">${left}</b><div>${n ? 'to go' : 'to go. One wrong call ends it.'}</div></div>
      <div class="duel${n ? ' slide' : ''}${z.years || z.run.some(x => x.v > 9999) ? ' long' : ''}">${side(a, show(z, a.v))}${side(b, '?')}</div>
      <p class="asks" id="asks">${(z.ask || 'Is WHO higher or lower than THAT?').replace('WHO', () => `<b>${esc(b.p.n)}</b>`).replace('THAT', show(z, a.v))}</p>
      <div class="two" role="group" aria-labelledby="asks">${[`<button data-h="0">${low[0]}<small>${who} ${low[1]}</small></button>`, `<button data-h="1">${high[0]}<small>${who} ${high[1]}</small></button>`].sort(() => z.up ? -1 : 1).join('')}</div>`);
    ui.$$('[data-h]').forEach(x => x.onclick = () => {
      const h = x.dataset.h, ok = (b.v > a.v) === (h === '1'), box = ui.$('.v.q');
      if (box.dataset.done) return;
      box.dataset.done = 1;
      g.calls.push(ok ? 1 : 0);
      if (!ok || g.calls.length === CALLS) g.end = 1;
      ui.save(); // before any animation, so leaving halfway through can't lose the result
      ui.$$('[data-h]').forEach(o => { if (o !== x) o.disabled = true; });
      if (z.years || z.as) ui.after(300, () => { box.textContent = show(z, b.v); }); else ui.count(box, b.v, 550);
      ui.after(550, () => {
        box.classList.add(ok ? 'yes' : 'no');
        ui.$('.duel').insertAdjacentHTML('beforeend', ok ? `<div class="verdict ${(b.v > a.v) === !z.up ? 'up' : 'down'}">${upArrow}</div>` : `<div class="verdict card">${redCard}</div>`);
        if (!ok) ui.$('.duel').classList.add('over');
      });
      const done = () => { ui.redraw(); ui.top(); if (right(g) === CALLS) ui.confetti(); };
      ui.after(ok ? 1350 : 1900, () => {
        if (!g.end) { ui.redraw(); ui.$(`[data-h="${h}"]`)?.focus({ preventScroll: true }); }
        else if (ui.calm) done(); // no replay for anyone who asks their device for less motion
        else replay(ui, stats, team(), right(g), done);
      });
    });
  },
};
const pips = (g, n) => `<div class="pips twenty" role="img" aria-label="${right(g)} of ${CALLS} calls right">${Array.from({ length: CALLS }, (_, i) => `<i class="${i < n ? (g.calls[i] ? 'y' : 'n') : ''}"></i>`).join('')}</div>`;

// The run, played back once, and a tap or the button skips it. PACE slows it down enough to follow; HOLD is a moment more on
// the ending, in milliseconds. Then the result comes up by itself, and Skip goes as soon as the action's over, so nothing looks like it needs a tap.
const PACE = .7, HOLD = 300;
function replay(ui, stats, team, k, done) {
  const beaten = stageAt(Math.min(k, CALLS - 1));
  ui.screen(stats, `<h2>You vs. ${esc(team.title)}</h2><canvas class="replay" width="${WIDE}" height="${HIGH}" role="img" aria-label="Your solo run, played back"></canvas><p class="shout" aria-live="polite">&nbsp;</p><button id="skip" class="alt">Skip</button>`);
  ui.top();
  const canvas = ui.$('.replay'), shout = ui.$('.shout'), run = solo(canvas, { men: team.men, beaten, shot: shot(k) }), t0 = performance.now();
  let over = false;
  const end = () => { if (!over && canvas.isConnected) { over = true; done(); } };
  const say = t => run.over(t) ? (beaten < 6 ? `${how(k).split(' ')[0]} by ${team.men[beaten][0]}. ` : how(k) + (k === CALLS ? '' : '! ')) + (k === CALLS ? '' : away(k) + '.') : run.passed(t) ? `Past ${team.men[run.passed(t) - 1][0]}!` : 'Off you go…';
  const lasts = run.length / PACE * 1000 + HOLD, frame = () => {
    if (over || !canvas.isConnected) return;
    const ms = performance.now() - t0, t = ms / 1000 * PACE;
    if (ms >= lasts) return end();
    if (run.over(t)) ui.$('#skip').style.visibility = 'hidden';
    run.draw(Math.min(t, run.length)); if (shout.textContent !== say(t)) { shout.textContent = say(t); shout.classList.toggle('big', run.over(t)); }
    requestAnimationFrame(frame);
  };
  frame();
  ui.after(lasts, end); // a timer as well, as frames stop when the page is in the background
  ui.$('#skip').onclick = canvas.onclick = end; ui.$('#skip').focus({ preventScroll: true });
}
