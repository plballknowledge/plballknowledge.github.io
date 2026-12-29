import { rng, take, sum, num, esc, main, clubs, dayKey } from '../lib.js';
import { coin } from '../pixels.js';
import { CLUBS } from '../club-topics.js';

const MULT = [1, 2, 3, 5, 10];
// How many of the 120 ways to bank the multipliers reach the target. Higher is easier.
const HITS = 30;
/* From SEVEN on there are seven players and seven multipliers, and the day is about one of three KINDS, each once in every three days,
   except that one day a week is about clubs or club seasons instead (kind 'sides'). For one club, a player can come up again with another
   club, and on about AGAIN of those days one does on purpose. SHARE of the 5,040 ways to bank them reach the target. The highest number
   is never more than STAR times the next one, so nobody is the obvious home for the biggest multiplier, and never less than WIDE times
   the lowest. */
const SEVEN = '2027-01-01', MULT7 = [1, 2, 3, 4, 5, 7, 10], SHARE = .1, STAR = 1.3, WIDE = 2.5, AGAIN = .4, MOST = 555;
const KINDS = { goals: 'Career goals', career: 'Career appearances', club: 'Appearances for one club' };
const SIDES = CLUBS.filter(t => !t.up && t.unit !== 'fans'); // a low place is the good one, and crowds run into the millions
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q]));
const ways = {}; // worked out once for each set of multipliers
const totals = z => (ways[z.mult] ??= perms(z.mult)).map(m => total(z, m)).sort((a, b) => b - a); // every possible total, best first
// five: the players. val: each one's number. at: the club each is wearing, and the one that counts when kind is club.
const total = (z, picks) => sum(picks.map((m, i) => m * z.val[i]));
const ideal = z => { const up = [...z.val].sort((a, b) => a - b); return z.val.map(v => z.mult[up.indexOf(v)]); };
const dayNo = day => Math.round(Date.parse(day) / 864e5);
const clubDay = day => { const n = dayNo(day); return n % 7 === 1 + Math.floor(rng('bankclubs' + Math.floor(n / 7))() * 5); }; // never the first or last of its seven, so never two running
const sideOn = day => { const w = Math.floor(dayNo(day) / 7), N = SIDES.length, r = rng('banksides' + Math.floor(w / N)); return SIDES.map(t => [r(), t]).sort((a, b) => a[0] - b[0])[w % N][1]; };
const kindOn = day => { const n = dayNo(day), r = rng('banker' + Math.floor(n / 3)); return Object.keys(KINDS).map(k => [r(), k]).sort((a, b) => a[0] - b[0])[n % 3][1]; };
// Every club a player has an exact number of Premier League games for, with all their spells there added up.
const stays = p => [...new Set(p.s.map(s => s[0]))].map(c => [c, p.s.filter(s => s[0] === c)]).filter(([, l]) => l.every(s => s[5])).map(([c, l]) => ({ p, c, v: sum(l.map(s => s[3])) })).filter(x => x.v >= 20);
const about = (z, i) => z.kind === 'club' ? `for ${z.at[i]}` : z.val[i] === 1 ? z.unit.slice(0, -1) : z.unit;
const metal = (z, m) => ['gold', 'silver', 'bronze'][z.mult.length - 1 - z.mult.indexOf(m)] || 'plain';

export default {
  id: 'banker', version: 3, name: 'Banker',
  get blurb() { const day = dayKey(new Date()); return `${day < SEVEN ? 'Five mystery players, five' : `Seven mystery ${clubDay(day) ? 'clubs' : 'players'}, seven`} multipliers, one target.`; },
  art: coin,

  make(day, players, trivia) {
    if (day >= SEVEN) {
      const side = trivia?.results && clubDay(day) && sideOn(day); // data from before January has no season records
      const r = rng(day + 'banker4'), kind = side ? 'sides' : kindOn(day), known = players.slice(0, kind === 'club' ? 700 : 900);
      const pool = side ? side.all(trivia).filter(x => x.fame < (/^All-time/.test(side.title) ? 36 : 260)) : kind === 'club' ? known.flatMap(stays) : known.filter(p => kind === 'goals' ? p.G >= 8 && !p.p.includes('GK') : p.A >= 30).map(p => ({ p, c: main(p), v: kind === 'goals' ? p.G : p.A }));
      const moved = pool.filter(x => pool.some(y => y.p === x.p && y !== x)), again = kind === 'club' && r() < AGAIN;
      let l, z, all;
      for (;;) {
        const start = again && take(r, moved); // someone who comes up for two of their clubs, or three
        l = start ? pool.filter(x => x.p === start.p).slice(0, 3) : [];
        while (l.length < 7) { const x = take(r, pool); if (!l.some(y => y.v === x.v || (side ? y.c === x.c : y.p === x.p))) l.push(x); }
        const [top, next, ...rest] = l.map(x => x.v).sort((a, b) => b - a);
        if (new Set(l.map(x => x.v)).size < 7 || top > STAR * next || top < WIDE * rest.at(-1)) continue;
        l = l.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        z = { kind, title: side ? side.title.replace('Premier League ', '') : KINDS[kind], unit: side ? side.unit : kind === 'goals' ? 'goals' : 'appearances', mult: MULT7, five: l.map(x => x.p), val: l.map(x => x.v), at: l.map(x => x.c), note: l.map(x => x.note) };
        all = totals(z); z.target = all[Math.round(all.length * SHARE) - 1];
        if (all.filter(t => t >= z.target).length <= MOST) break; // small numbers can tie so often that far more would get there
      }
      return { ...z, best: all[0], ideal: ideal(z) };
    }
    const r = rng(day + 'banker2'), pool = players.slice(0, 900).filter(p => p.G >= 8 && !p.p.includes('GK'));
    let five, all;
    do {
      five = [];
      while (five.length < 5) { const p = take(r, pool); if (!five.includes(p)) five.push(p); }
      all = totals({ val: five.map(p => p.G), mult: MULT });
      // the last total to reach the target has to beat the next one, or more than HITS would get there
    } while (new Set(five.map(p => p.G)).size < 5 || Math.max(...five.map(p => p.G)) < 60 || all[HITS - 1] === all[HITS]);
    const z = { kind: 'goals', title: KINDS.goals, unit: 'goals', mult: MULT, five, val: five.map(p => p.G), at: five.map(main) };
    return { ...z, target: all[HITS - 1], best: all[0], ideal: ideal(z) };
  },
  check(z) {
    if (new Set(z.five.map((p, i) => p.n + (z.kind === 'club' ? z.at[i] : ''))).size !== z.mult.length) throw Error('repeated player');
    if (total(z, z.ideal) !== z.best) throw Error('best combination does not give the best total');
    const hits = totals(z).filter(t => t >= z.target).length;
    if (z.mult === MULT7) {
      if (hits < 504 || hits > MOST) throw Error(`${hits} of 5,040 combinations reach the target, not about 1 in 10`);
      const [top, next] = [...z.val].sort((a, b) => b - a); if (top > STAR * next) throw Error('one stands out');
    } else if (hits !== HITS) throw Error(`${hits} combinations reach the target, not ${HITS}`);
  },

  start: () => ({ picks: [] }),
  result: g => `${num(g.total)}, target ${num(g.target)}`,
  share: g => `${g.total}/${g.target} ${g.total >= g.target ? '✅' : '❌'}`,
  points: g => Math.min(100, g.total / (g.best || g.target) * 100),

  play({ puzzle, state: g, ui }) {
    const z = g.end ? { ...puzzle, target: g.target } : puzzle; // a finished game keeps the target it was played with
    const what = z.kind === 'sides' ? 'club' : 'player', n = g.picks.length, N = z.mult.length, score = total(z, g.picks), order = z.five.map((_, i) => i).sort((a, b) => g.picks[a] - g.picks[b]); // lowest multiplier first
    const stats = [['Target', num(z.target)], g.end ? ['Total', num(score)] : ['Banked', `${n}/${N}`]];
    if (g.end) {
      const pc = x => x / z.best * 100, win = score >= z.target;
      ui.screen(stats, `<h2 class="result">${win ? (score === z.best ? 'Perfect banking' : 'Target hit') : `${num(z.target - score)} short`}</h2>
        <div class="bar"><div class="flag"><span style="right:${100 - pc(z.target)}%">Target ${num(z.target)}</span></div>
        <div class="track${win ? ' hit' : ''}" role="img" aria-label="You scored ${score} of a possible ${z.best}. The target was ${z.target}."><i style="width:${pc(score)}%"></i><u style="left:${pc(z.target)}%"></u></div>
        <div class="ends"><span>You scored ${num(score)}, ${Math.floor(pc(score))}% of the maximum</span><span>Best possible ${num(z.best)}</span></div></div>
        ${topic(z)}<h3>Your banking against the best combination</h3>
        <div class="rows">${order.map(i => { const p = z.five[i]; return ui.row(z.at[i], p.n, `${num(z.val[i])} ${about(z, i)}`, `<div class="pair"><div class="num ${g.picks[i] === z.ideal[i] ? 'y' : ''}">×${g.picks[i]}<small>You: <span>${num(z.val[i] * g.picks[i])}</span></small></div><div class="num">×${z.ideal[i]}<small>Best: <span>${num(z.val[i] * z.ideal[i])}</span></small></div></div>`); }).join('')}</div>${ui.ending()}`);
      return;
    }
    const p = z.five[n], left = N - 1 - n;

    ui.screen(stats, `${topic(z)}<p class="rule">Bank a multiplier on each ${what}. Your first tap counts, and the numbers stay hidden until the end.</p>
      <div class="star">${ui.shirt(z.at[n])}<div><p class="soft">${what === 'club' ? 'Club' : 'Player'} ${n + 1} of ${N}</p><h2>${esc(what === 'club' ? z.at[n] : p.n)}</h2><p>${z.kind === 'club' || what === 'club' ? `<b class="just">${esc(what === 'club' ? z.note[n] : z.at[n] + ' only')}</b>` : esc(clubs(p))}</p></div></div>
      <div class="mult${N === 7 ? ' seven' : ''}" role="group" aria-label="Choose a multiplier">${z.mult.map(m => `<button data-m="${m}" class="${metal(z, m)}" aria-pressed="false" ${g.picks.includes(m) ? 'disabled' : ''}>×${m}</button>`).join('')}</div>
      <p id="bank" class="bank" role="status">Tap a multiplier to bank it</p>
      ${n ? `<div class="rows latest">${g.picks.map((m, i) => ui.row(z.at[i], z.five[i].n, z.kind === 'club' ? `For ${z.at[i]}, hidden` : z.unit[0].toUpperCase() + z.unit.slice(1) + ' hidden', `<div class="num chip ${metal(z, m)}">×${m}</div>`)).reverse().join('')}</div>` : ''}
      <p class="soft">${left ? `${left} mystery ${what}${left > 1 ? 's' : ''} still to come.` : `This is the last ${what}.`} Only ${N === 7 ? 'about 1 in 10' : `${HITS} of the 120`} possible combinations reach the target.</p>`);
    const bank = ui.$('#bank'), btns = ui.$$('[data-m]');
    btns.forEach(b => b.onclick = () => {
      const sel = +b.dataset.m;
      if (g.picks.length !== n) return; // already banked
      b.setAttribute('aria-pressed', true);
      g.picks.push(sel);
      if (g.picks.length === N) { g.end = 1; g.target = z.target; g.total = total(z, g.picks); g.best = z.best; }
      ui.save();
      btns.forEach(x => x.disabled = true);
      bank.classList.add('worth', metal(z, sel)); bank.textContent = g.end ? 'All banked. Time to count up' : `×${sel} banked on ${p.n}`;
      ui.$('.star svg').classList.add('cheer');
      ui.after(g.end ? 1000 : 800, () => { g.end && !ui.calm ? reveal(z, g, ui) : ui.redraw(); ui.top(); });
    });
  },
};

const topic = z => `<p class="topic ${z.kind}"><small>Premier League${z.kind === 'sides' ? ' clubs' : ''}</small><b>${z.title}</b></p>`;

// Counts up the banked numbers one player at a time, from the lowest multiplier to the highest, against the target.
function reveal(z, g, ui) {
  const order = z.five.map((_, i) => i).sort((a, b) => g.picks[a] - g.picks[b]), pc = x => x / z.best * 100;
  ui.screen([['Target', num(z.target)], ['Total', '0']], `<h2 class="result" id="sofar" aria-live="polite">Counting up</h2>${topic(z)}
    <div class="bar"><div class="flag"><span style="right:${100 - pc(z.target)}%">Target ${num(z.target)}</span></div><div class="track count"><i style="width:0"></i><u style="left:${pc(z.target)}%"></u></div></div>
    <div class="rows">${order.map(i => { const p = z.five[i]; return `<div class="row tally" data-i="${i}">${ui.shirt(z.at[i])}<div><h3>${esc(p.n)}</h3><p><b class="goals">?</b> ${esc(about(z, i))} × ${g.picks[i]}</p></div><div class="num worth-it">?</div></div>`; }).join('')}</div>
    <button class="alt" id="skip">Skip to the result</button>`);
  let done = false, sum = 0, at = 500; const pace = 5 / order.length; // seven players take no longer than five did
  const step = (ms, fn) => ui.after(ms, () => done || fn()), finish = () => { done = true; ui.redraw(); ui.top(); if (g.total >= z.target) ui.confetti(); };
  ui.$('#skip').onclick = finish;
  order.forEach((i, k) => {
    const row = ui.$(`[data-i="${i}"]`), goals = z.val[i], worth = goals * g.picks[i], before = sum, now = sum += worth, slow = (1 + k * .15 * pace) * pace; // the big ones take longest
    step(at, () => { row.classList.add('live'); ui.count(row.querySelector('.goals'), goals, 650 * slow); });
    step(at + 850 * slow, () => { row.classList.add('hit'); ui.count(row.querySelector('.worth-it'), worth, 450 * slow); });
    step(at + 1350 * slow, () => {
      ui.$('.track i').style.width = pc(now) + '%'; ui.count(ui.$('.bug div:last-child b'), now, 400, before);
      if (now >= z.target && before < z.target) { ui.$('.track').classList.add('hit'); ui.$('#sofar').textContent = 'Target hit!'; ui.$('#sofar').classList.add('won'); }
      else if (before < z.target) ui.$('#sofar').textContent = `${num(z.target - now)} to go`;
    });
    step(at + 1900 * slow, () => { row.classList.remove('live'); row.classList.add('counted'); });
    at += 1950 * slow;
  });
  step(at + 700, finish);
}
