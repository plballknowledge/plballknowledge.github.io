import { rng, take, esc, main, clubs, surname } from '../lib.js';
import { arrows, redCard, upArrow } from '../pixels.js';
import { rivals } from '../rivals.js';
import { solo, WIDE, HIGH } from '../solo.js';

/* Higher or lower, played as a solo run: twenty calls that start very easy and get tighter, in stages. Each stage is an opponent to
   beat. calls: how many it lasts. who: said when they're next. past: said when they're beaten. lost: said when they win the ball. did: what they did
   to you, for the line under the result. */
const CALLS = 20, EASY = .88, TIGHT = .045; // the gap aimed for, as a share of the bigger number, at the first call and the last
export const STAGES = [
  { calls: 3, who: 'A lazy striker is strolling over', past: 'Striker left standing!', lost: 'Robbed by the striker', did: 'robbed' },
  { calls: 3, who: 'A winger is tracking back', past: 'Winger beaten!', lost: 'Caught by the winger', did: 'caught' },
  { calls: 4, who: 'The midfield enforcer is waiting', past: 'Enforcer hurdled!', lost: 'Crunched by the enforcer', did: 'crunched' },
  { calls: 3, who: 'A quick full back is closing in', past: 'Full back burned!', lost: 'Blocked by the full back', did: 'blocked' },
  { calls: 3, who: 'The last centre-back is reading you', past: 'Centre-back beaten!', lost: 'Stopped by the centre-back', did: 'stopped' },
  { calls: 2, who: 'Only the keeper left', past: 'Keeper rounded!', lost: 'Saved by the keeper', did: 'denied' },
  { calls: 2, who: 'The goal is open. Pick your spot', past: '', lost: '' },
];
const stageAt = n => { let i = 0; for (let left = n; i < STAGES.length - 1 && left >= STAGES[i].calls; i++) left -= STAGES[i].calls; return i; }; // the stage of call n, counting from 0
const right = g => g.calls.filter(Boolean).length;
const shot = k => k === CALLS ? 'goal' : k === CALLS - 1 ? 'post' : 'wide';
const how = k => k === CALLS ? 'Goal!' : k === CALLS - 1 ? 'Off the woodwork' : k === CALLS - 2 ? 'Skied it' : STAGES[stageAt(k)].lost;
const away = k => `${CALLS - k} away`; // how many more right calls would have scored
const gap = (a, b) => Math.abs(a - b) / Math.max(a, b);
const STATS = [ // title, unit, career figure, or the position of the figure in a club spell
  ['Premier League career goals', 'goals', p => p.G],
  ['Premier League career appearances', 'appearances', p => p.A],
  ['Premier League goals for one club', 'goals', null, 4],
  ['Premier League appearances for one club', 'appearances', null, 3],
];

export default {
  id: 'higher-lower', version: 3, name: 'Higher or lower',
  blurb: 'A solo run at goal: twenty calls that keep getting tighter.',
  art: arrows,

  make(day, players) {
    const r = rng(day + 'solo1'), [title, unit, career, col] = take(r, STATS);
    const all = players.slice(0, 900).flatMap((p, fame) => (career
      ? (career(p) != null ? [{ p, v: career(p), c: main(p) }] : [])
      : p.s.filter(s => s[5] && p.s.filter(o => o[0] === s[0]).length === 1).map(s => ({ p, v: s[col], c: s[0] }))).map(x => ({ ...x, fame })))
      .filter(x => x.v >= (unit === 'goals' ? 8 : 30));
    // It opens with a very big or very small number, so the next can be far from it, and only with the best-known players.
    const known = n => all.filter(x => x.fame < n), first = known(150).sort((a, b) => b.v - a.v);
    const run = [take(r, r() < .5 ? first.slice(0, 15) : first.slice(-25))];
    for (let i = 0; i < CALLS; i++) {
      const l = run.at(-1), far = i / (CALLS - 1), aim = EASY * Math.pow(TIGHT / EASY, Math.pow(far, 1.15)) * (1 + (r() - .5) * .3 * far), up = r() < .5;
      const near = known(150 + Math.round(far * 600)).filter(x => x.v !== l.v && !run.some(y => y.p === x.p))
        .map(x => [Math.abs(gap(x.v, l.v) - aim) + ((x.v > l.v) === up ? 0 : .03) + r() * .02, x]).sort((a, b) => a[0] - b[0]);
      run.push(take(r, near.slice(0, 4))[1]);
    }
    return { day, title, unit, one: !career, run: run.map(({ p, v, c }) => ({ p, v, c })) };
  },
  check(z) {
    if (z.run.length !== CALLS + 1 || new Set(z.run.map(x => x.p.n)).size !== CALLS + 1) throw Error('repeated or missing player');
    if (z.run.some((x, i) => i && x.v === z.run[i - 1].v)) throw Error('a tie cannot be called');
    const gaps = z.run.slice(1).map((x, i) => gap(x.v, z.run[i].v)), mean = a => a.reduce((n, x) => n + x, 0) / a.length;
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
        ${k < CALLS ? `<p class="away">${away(k)} from scoring</p>` : ''}<p>You ran at ${esc(t.title)}. ${line}</p>
        ${k < CALLS ? `<p>${esc(b.p.n)} ended it: ${b.v} ${z.unit}, against ${a.v} for ${esc(a.p.n)}.</p>` : ''}<h3>${z.title}</h3>
        <div class="rows reveal">${seen.map((x, i) => ui.row(x.c, x.p.n, z.one ? x.c : clubs(x.p), `<div class="num ${i ? (g.calls[i - 1] ? 'y' : 'n') : ''}">${x.v}<small>${i ? (g.calls[i - 1] ? 'Right' : 'Wrong') : 'Start'}</small></div>`)).reverse().join('')}</div>${ui.ending()}`);
      return;
    }
    const side = (x, v) => `<div class="side">${ui.shirt(x.c)}<h3>${esc(x.p.n)}</h3><p>${z.one ? 'for ' + esc(x.c) : esc(clubs(x.p))}</p><div class="v${v === '?' ? ' q' : ''}">${v}</div></div>`;
    const a = z.run[n], b = z.run[n + 1], who = esc(surname(b.p)), fresh = n && stageAt(n - 1) !== at, left = CALLS - n;
    ui.screen(stats, `<h2>${z.title}</h2>
      <div class="solo heat${at}${n ? ' tick' : ''}"><b class="left" aria-label="${left} to go">${left}</b><div aria-live="polite">${fresh ? `<strong>${STAGES[at - 1].past}</strong>` : ''}<span>${left === 1 ? 'Last one. Put it away' : STAGES[at].who}.</span>${n ? '' : '<small>One wrong call loses the ball.</small>'}</div></div>
      <div class="duel${n ? ' slide' : ''}">${side(a, a.v)}${side(b, '?')}</div>
      <p class="asks" id="asks">Is <b>${esc(b.p.n)}</b> higher or lower than ${a.v}?</p>
      <div class="two" role="group" aria-labelledby="asks"><button data-h="0">Lower<small>${who} has fewer</small></button><button data-h="1">Higher<small>${who} has more</small></button></div>`);
    ui.$$('[data-h]').forEach(x => x.onclick = () => {
      const h = x.dataset.h, ok = (b.v > a.v) === (h === '1'), box = ui.$('.v.q');
      if (box.dataset.done) return;
      box.dataset.done = 1;
      g.calls.push(ok ? 1 : 0);
      if (!ok || g.calls.length === CALLS) g.end = 1;
      ui.save(); // before any animation, so leaving halfway through can't lose the result
      ui.$$('[data-h]').forEach(o => { if (o !== x) o.disabled = true; });
      ui.count(box, b.v, 550);
      ui.after(550, () => {
        box.classList.add(ok ? 'yes' : 'no');
        ui.$('.duel').insertAdjacentHTML('beforeend', ok ? `<div class="verdict ${b.v > a.v ? 'up' : 'down'}">${upArrow}</div>` : `<div class="verdict card">${redCard}</div>`);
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

// The run, played back once, and a tap or the button skips it. PACE slows it down enough to follow; HOLD keeps the ending up, in milliseconds.
const PACE = .7, HOLD = 1500;
function replay(ui, stats, team, k, done) {
  const beaten = stageAt(Math.min(k, CALLS - 1));
  ui.screen(stats, `<h2>Your run against ${esc(team.title)}</h2><canvas class="replay" width="${WIDE}" height="${HIGH}" role="img" aria-label="Your solo run, played back"></canvas><p class="shout" aria-live="polite">&nbsp;</p><button id="skip" class="alt">Skip</button>`);
  ui.top();
  const canvas = ui.$('.replay'), shout = ui.$('.shout'), run = solo(canvas, { men: team.men, beaten, shot: shot(k) }), t0 = performance.now();
  let over = false;
  const end = () => { if (!over && canvas.isConnected) { over = true; done(); } };
  const say = t => run.over(t) ? (beaten < 6 ? `${how(k).split(' ')[0]} by ${team.men[beaten][0]}. ` : how(k) + (k === CALLS ? '' : '! ')) + (k === CALLS ? '' : away(k) + '.') : run.passed(t) ? `Past ${team.men[run.passed(t) - 1][0]}!` : 'Off you go…';
  const frame = () => {
    if (over || !canvas.isConnected) return;
    const t = (performance.now() - t0) / 1000 * PACE;
    run.draw(Math.min(t, run.length)); if (shout.textContent !== say(t)) { shout.textContent = say(t); shout.classList.toggle('big', run.over(t)); }
    requestAnimationFrame(frame);
  };
  frame();
  ui.after(run.length / PACE * 1000 + HOLD, end); // a timer ends it, as frames stop when the page is in the background
  ui.$('#skip').onclick = canvas.onclick = end; ui.$('#skip').focus({ preventScroll: true });
}
