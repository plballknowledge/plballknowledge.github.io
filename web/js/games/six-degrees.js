import { rng, take, esc, PL_ONLY } from '../lib.js';
import { RESTED, inTurn, shuffle } from '../rest.js';
import { timeline, label } from '../timeline.js';
import { season } from '../facts.js';
import { chain } from '../pixels.js';
import { search } from '../search.js';

// Links allowed, wrong guesses allowed, links in the shortest route. Saved games and points count links, but people are only ever shown
// the number of players they named, which is one fewer.
const MAX = 6, STRIKES = 3, PAR = 3;
const NOW = 9999;

/* Two players were teammates if both were at a club in the same Premier League season. A season is known by the year it began.
   seasonsAt gives the seasons a spell covers: true if certain, false if the records only allow for it. */
const known = new WeakMap();
const seasonsAt = s => {
  if (known.has(s)) return known.get(s);
  const m = new Map(), [club, from, to, , , , list] = s, last = to ?? new Date().getFullYear();
  if (list && Array.isArray(list[0])) {
    for (let y = from; y < last; y++) m.set(y, false); // no games that season: hurt, on the bench or out on loan
    for (const [y] of list) m.set(y, true);
  } else {
    m.set(from - 1, false); if (to != null) m.set(to, false); // only years are known, so they may have arrived or left midway
    if (list) list.forEach(y => m.set(y, true)); else for (let y = from; y < last; y++) m.set(y, s.length > 3); // three items: a club they only may have played for
  }
  known.set(s, m);
  return m;
};
// Someone who left in the year the other arrived may have missed them, even in the same season.
const crossed = (s, t) => (s[2] != null && s[2] <= t[1]) || (t[2] != null && t[2] <= s[1]);
const meet = (s, t) => { // the seasons two spells share, and whether that's certain
  if (s[0] !== t[0] || s[3] === 0 || t[3] === 0) return null;
  const a = seasonsAt(s), b = seasonsAt(t), sure = [], maybe = [], close = crossed(s, t);
  for (const [y, x] of a) if (b.has(y)) (x && b.get(y) && !close ? sure : maybe).push(y);
  return sure.length ? { club: s[0], from: Math.min(...sure), to: Math.max(...sure), sure: true } : maybe.length ? { club: s[0], sure: false } : null;
};
const link2 = (a, b) => { // the best link between two players: certain, possible or none
  let best = null;
  for (const s of [...a.s, ...(a.m || [])]) for (const t of [...b.s, ...(b.m || [])]) { const l = meet(s, t); if (l && (!best || (l.sure && (!best.sure || l.to - l.from > best.to - best.from)))) best = l; }
  return best;
};
const shared = (a, b) => { const l = link2(a, b); return l?.sure ? l : null; };
/* What a player's answer is marked with. The puzzles are built only from links that are beyond doubt (shared), but an answer always
   gets a yes or a no. Yes: both played for the club in the same Premier League season, unless one had gone before the other came.
   No, but near: they were at the same club around then, which isn't a miss. Data from before the records said who left in winter
   (the eighth item of a spell) can't tell in every case, and then it's unsure. */
const missed = (s, t) => { // the one who had gone, and whether it was in the same winter that the other arrived
  for (const [x, y, who] of [[s, t, 0], [t, s, 1]]) if (x[2] != null && x[1] < y[1] && (x[2] < y[1] || (x[2] === y[1] && x[7]))) return { who, same: x[2] === y[1] };
  return null;
};
const judge = (a, b) => {
  let yes = null, near = null;
  for (const s of [...a.s, ...(a.m || [])]) for (const t of [...b.s, ...(b.m || [])]) {
    if (!meet(s, t)) continue;
    const x = seasonsAt(s), y = seasonsAt(t), both = [...x].filter(([n, v]) => v && y.get(n)).map(([n]) => n), gone = both.length && crossed(s, t) ? missed(s, t) : null;
    if (both.length && !gone && !(crossed(s, t) && (s.length < 8 || t.length < 8))) { const l = { club: s[0], from: Math.min(...both), to: Math.max(...both), yes: true }; if (!yes || l.to - l.from > yes.to - yes.from) yes = l; }
    else near ??= { club: s[0], why: gone ? 'gone' : both.length ? 'unsure' : [s, t].every(z => Array.isArray(z[6]?.[0])) ? 'games' : 'records', ...(gone && { left: gone.who ? b : a, came: gone.who ? a : b, same: gone.same }) };
  }
  return yes || near;
};
const joined = (a, b) => { const l = judge(a, b); return l?.yes ? l : null; };
const nearly = (l, a, b) => ({
  gone: () => `${l.left.n} left ${l.club} ${l.same ? 'just as' : 'before'} ${l.came.n} arrived, so they never played together.`,
  games: () => `${a.n} and ${b.n} never played Premier League games for ${l.club} in the same season.`,
  records: () => `The records don't show ${a.n} and ${b.n} playing for ${l.club} in the same Premier League season.`,
  unsure: () => `Our records can't settle whether ${a.n} and ${b.n} were at ${l.club} together.`,
})[l.why]() + " It was close, so that's not a miss. Try another.";
const years = (from, to) => `${from} to ${to == null || to === NOW ? 'now' : to}`;
const when = l => l.from === l.to ? season(l.from) : `${l.from} to ${l.to + 1}`;
const spells = p => p.s.filter(s => s[3]).map(s => `${s[0]} (${s[1] === s[2] ? s[1] : years(s[1], s[2])})`).join(', ');

// Everyone's teammates, worked out when needed. "all" includes the ones the records only allow for.
const clubLists = new WeakMap(), found = new WeakMap();
const mates = (players, p) => {
  if (found.has(p)) return found.get(p);
  if (!clubLists.has(players)) { const at = {}; players.forEach(q => new Set([...q.s, ...(q.m || [])].map(s => s[0])).forEach(c => (at[c] ??= []).push(q))); clubLists.set(players, at); }
  const at = clubLists.get(players), sure = new Set(), all = new Set();
  for (const c of new Set([...p.s, ...(p.m || [])].map(s => s[0]))) for (const q of at[c]) if (q !== p && !sure.has(q)) { const l = link2(p, q); if (l) { all.add(q); if (l.sure) sure.add(q); } }
  found.set(p, { sure, all });
  return found.get(p);
};
// True only if no route shorter than PAR is even possible, so "it takes three" is never wrong.
const apart = (players, a, b) => { const x = mates(players, a).all, y = mates(players, b).all; if (x.has(b)) return false; for (const p of x) if (y.has(p)) return false; return true; };
// The puzzle for these two, or nothing if they don't make a good one.
const pair = (players, a, b) => {
  if (a === b || mates(players, a).sure.size < 15 || mates(players, b).sure.size < 15 || !apart(players, a, b)) return null;
  // every shortest route that only uses well-known players; there must be a choice of them
  const top = new Set(players.slice(0, 350)), routes = [], ends = [...mates(players, b).sure].filter(p => top.has(p));
  for (const x of mates(players, a).sure) if (top.has(x)) for (const y of ends) if (shared(x, y)) routes.push([a, x, y, b]);
  if (routes.length < 8) return null;
  const rank = p => players.indexOf(p);
  return { a, b, best: routes.sort((p, q) => rank(p[1]) + rank(p[2]) - rank(q[1]) - rank(q[2]))[0], routes: routes.length };
};
// Nobody at either end of a puzzle is used again for TURN days. With this SPLIT, everyone used in the launch week starts in the half that waits.
const TURN = 28, SPLIT = 'six11143 ', STARS = 220;
/* From ERAS on, some days ask for players from different times: one had left the Premier League for good at least so many years before
   the other arrived. If nobody is left who fits, the next smallest wait will do. The other days take whoever comes up, which is often
   two from different times anyway, so about two days in three cross eras. */
const ERAS = '2027-01-01', WAITS = [3, 6, 10], ERA_STARS = 300, ACROSS = .4;
const dayNo = day => Math.round(Date.parse(day) / 864e5);
const time = p => { const s = p.s.filter(x => x[3]); return [Math.min(...s.map(x => x[1])), Math.max(...s.map(x => x[2] ?? NOW))]; };
const wait = (a, b) => { const x = time(a), y = time(b); return Math.max(y[0] - x[1], x[0] - y[1]); }; // years between them, less than 0 if they overlapped
const rested = (day, players) => inTurn(day, TURN, SPLIT, (d, free, use) => {
  const eras = d >= dayNo(ERAS), line = shuffle(players.slice(0, eras ? ERA_STARS : STARS).filter(p => free(p.n)), d + ' six2 ', p => p.n);
  const r = rng(d + ' wait'), aim = eras && r() < ACROSS ? take(r, WAITS) : 0;
  for (const least of aim ? [...WAITS.filter(w => w <= aim).reverse(), 0, -NOW] : [-NOW])
    for (let j = 1; j < line.length; j++) for (let i = 0; i < j; i++) { if (wait(line[i], line[j]) < least) continue; const z = pair(players, line[i], line[j]); if (z) { use(z.a.n); use(z.b.n); return z; } }
});
/* Points. From CLEAN on, the route and the misses are scored apart: SHORT for the shortest route, EXTRA off for each player more than
   it needs, MISS off for each miss, and SHEET on top for no misses at all. So 100 takes the shortest route without a mistake.
   A result finished under these rules is saved with s: 2, and the older ones keep the points they were given. */
const CLEAN = '2026-12-29', SHORT = 80, EXTRA = 15, MISS = 10, SHEET = 20;
const parts = g => [['Shortest route', SHORT], ...(g.links > PAR ? [[`${g.links - PAR} extra player${g.links - PAR > 1 ? 's' : ''}`, -EXTRA * (g.links - PAR)]] : []), g.wrong ? [`${g.wrong} miss${g.wrong > 1 ? 'es' : ''}${g.hints ? ` (${g.hints === g.wrong && g.hints > 1 ? 'both' : g.hints} from ${g.hints > 1 ? 'hints' : 'a hint'})` : ''}`, -MISS * g.wrong] : ['Clean sheet, no misses', SHEET]];
const points = g => !g.won ? 0 : g.s === 2 ? parts(g).reduce((n, [, v]) => n + v, 0) : Math.max(10, Math.min(100, 100 - 15 * (g.links - PAR) - 10 * g.wrong));
const clean = g => g.won && g.s === 2 && !g.wrong;

/* From ERAS on there are hints, for anyone who's stuck. Each one counts as a miss, so there's none on offer when one more miss would end
   the game. A hint is about one player who'd be a good next step: on the shortest way left to the end, and as well known as possible. */
const posName = { GK: 'goalkeeper', DF: 'defender', MF: 'midfielder', FW: 'forward' };
const of = c => /^(Netherlands|Republic|Czech Republic|United|Democratic|Gambia|Philippines)/.test(c) ? 'the ' + c : c;
const next = (players, path, goal, left) => { // who to name next, or nothing if the players left can't reach the goal
  const top = new Set(players.slice(0, 900)), rank = new Map(players.map((p, i) => [p, i])), been = new Set([...path, goal]);
  let edge = new Set([goal]); const seen = new Set(edge);
  for (let n = 1; n <= left; n++) {
    const now = new Set(); for (const p of edge) for (const q of mates(players, p).sure) if (top.has(q) && !seen.has(q) && !been.has(q)) { now.add(q); seen.add(q); }
    const good = [...now].filter(p => mates(players, path.at(-1)).sure.has(p)).sort((p, q) => rank.get(p) - rank.get(q));
    if (good.length) return { p: good[0], last: n === 1 };
    edge = now;
  }
  return null;
};
const tip = (h, end, goal, p) => { const l = shared(end, p);
  return `Think of a ${posName[p.p[0]]}${p.c ? ` from ${of(p.c)}` : ''} who was at ${l.club} with ${end.n}, ${when(l)}${h.last ? `, and played with ${goal.n} too` : ''}. Initials: ${p.n.replace(/\s*\(.*/, '').split(/[\s-]+/).map(w => w[0].toUpperCase()).join('.')}.`; };

export default {
  id: 'six-degrees', version: 1, name: 'Six degrees',
  blurb: 'Link two players through their Premier League teammates.',
  art: chain,

  make(day, players) {
    if (day >= RESTED) return { ...rested(day, players), clean: day >= CLEAN, hints: day >= ERAS };
    const r = rng(day + 'six1'), stars = players.slice(0, STARS);
    for (;;) { const z = pair(players, take(r, stars), take(r, stars)); if (z) return z; }
  },
  check(z, players) {
    if (z.best.length !== PAR + 1 || z.best[0] !== z.a || z.best.at(-1) !== z.b) throw Error('the example route is wrong');
    if (z.best.some((p, i) => i && !shared(z.best[i - 1], p))) throw Error('the example route has players who never met');
    if (!apart(players, z.a, z.b)) throw Error('there may be a shorter route');
  },

  start: () => ({ path: [], wrong: 0 }),
  result: g => g.won ? `Linked with ${g.links - 1} players` : 'Not linked',
  share: g => g.won ? `${g.links - 1} players ✅${clean(g) ? ' clean sheet 🧤' : ''}${g.hints ? ` ${g.hints} hint${g.hints > 1 ? 's' : ''} 💡` : ''}` : 'not linked ❌',
  points, judge, next, // the last two are here for the tests

  play({ puzzle: z, state: g, players, ui }) {
    const path = [z.a, ...g.path.map(n => players.find(p => p.n === n)).filter(Boolean)], end = path.at(-1);
    const stats = [['Players', `${path.length - 1}/${MAX - 1}`], ['Misses', `${g.wrong}/${STRIKES}`]];
    const draw = (chain, more) => timeline({ rows: chain.map((p, i) => ({ p, css: !i ? 'from' : p === z.b ? 'to' : '' })), links: chain.slice(1).map((p, i) => joined(chain[i], p)), when, ...more });
    if (g.end) {
      const full = g.won ? [...path, z.b] : path, best = g.won && g.links <= PAR;
      ui.screen(stats, `<h2 class="result">${g.won ? (best ? (clean(g) ? 'Perfect route' : 'Shortest route') : `Linked with ${g.links - 1} players`) : 'Not linked'}</h2>
        <p>${g.won ? `${esc(z.a.n)} to ${esc(z.b.n)}${best ? ` with ${PAR - 1} players. Nobody can do it with fewer.` : `. The shortest route takes ${PAR - 1} players.`}` : `${esc(z.a.n)} and ${esc(z.b.n)} can be linked with ${PAR - 1} players.`}${g.won && g.s === 2 ? '' : ` ${points(g)} points.`}</p>
        ${full.length > 1 ? `${g.won ? '' : '<h3>Your route</h3>'}${draw(full, { won: !!g.won })}` : ''}
        ${g.won && g.s === 2 ? `<dl class="sums">${parts(g).map(([what, n]) => `<div${n > 0 ? '' : ' class="off"'}><dt>${what}</dt><dd>${n > 0 ? '+' : '−'}${Math.abs(n)}</dd></div>`).join('')}<div class="all"><dt>Points</dt><dd>${points(g)}</dd></div></dl>` : ''}
        ${best ? '' : `<h3>A shortest route</h3>${draw(z.best)}`}${ui.ending()}`);
      ui.$$('.lines').forEach(label);
      return;
    }
    const left = MAX - path.length; // players they can still name
    const clue = g.clue && g.clue.on === end.n && !path.some(p => p.n === g.clue.p) ? players.find(p => p.n === g.clue.p) : null; // the hint, while it's about this step
    const canHint = z.hints && left && !clue && g.wrong < STRIKES - 1;
    ui.screen(stats, `<p class="rule">Get from ${esc(z.a.n)} to ${esc(z.b.n)}. Each player you name must have played for the same club as the one before, in the same Premier League season. The shortest route takes ${PAR - 1} players in between.</p>${PL_ONLY}
      ${z.clean ? `<p class="worth"><span><b>${SHORT}</b> shortest route</span><span><b>+${SHEET}</b> no misses</span><span class="off"><b>−${EXTRA}</b> each extra player</span><span class="off"><b>−${MISS}</b> each miss${z.hints ? ' or hint' : ''}</span></p>` : ''}
      ${timeline({ rows: [...path.map((p, i) => ({ p, css: (i ? '' : 'from') + (i === path.length - 1 ? ' here' : ''), note: i === path.length - 1 ? spells(p) : '' })), { p: z.b, css: 'to', note: spells(z.b) }], links: [...path.slice(1).map((p, i) => joined(path[i], p)), null], when, gap: left ? `Up to ${left} more player${left > 1 ? 's' : ''}` : 'No players left. Undo one to try another way.' })}
      ${left ? `<div class="find"><label for="guess">Who played with ${esc(end.n)}?</label><input id="guess" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="opts" placeholder="Start typing"><ul id="opts" role="listbox" hidden></ul></div>` : ''}
      ${clue ? `<p class="only tip" aria-live="polite"><b>Hint.</b> ${esc(tip(g.clue, end, z.b, clue))}</p>` : ''}
      <p id="say" aria-live="assertive" class="wrong">${esc(g.say || '')}</p>
      <div class="acts">${left ? '<button id="ok" disabled>Add player</button>' : ''}${path.length > 1 ? '<button class="alt" id="undo">Undo last player</button>' : ''}${canHint ? `<button class="alt" id="hint">Hint (1 miss)</button>` : ''}<button class="alt" id="quit">Give up</button></div>`);
    label(ui.$('.lines'));
    const again = () => { ui.save(); ui.redraw(); ui.type(true); };
    const finish = won => { g.end = 1; g.won = won ? 1 : 0; g.links = path.length; if (z.clean) g.s = 2; delete g.say; ui.save(); ui.redraw(); ui.top();
      if (won) { // the shared years turn gold from the top of the chain to the bottom
        ui.$('.lines').classList.add('passed'); ui.after(path.length * 450 + 300, ui.confetti);
      } else ui.$('.panel').classList.add('snapped');
    };
    if (left) search(ui, players, p => {
      if (p === z.b || path.includes(p)) { g.say = p === z.b ? `${p.n} is where you're heading. Name someone in between.` : `${p.n} is already in your route.`; return again(); }
      const l = judge(end, p);
      if (l && !l.yes) { g.say = nearly(l, end, p); return again(); }
      if (!l) {
        g.wrong++; g.say = `${p.n} and ${end.n} never played for the same Premier League club in the same season, so that's a miss.`;
        if (g.wrong >= STRIKES) return finish(false);
        again(); ui.$('.find').classList.add('missed'); ui.$('.bug div:last-child').classList.add('missed');
        return;
      }
      g.path.push(p.n); path.push(p); delete g.say;
      if (joined(p, z.b)) finish(true); else { again(); ui.$('.lines').classList.add('linked'); }
    });
    if (ui.$('#undo')) ui.$('#undo').onclick = () => { g.path.pop(); delete g.say; again(); };
    if (canHint) ui.$('#hint').onclick = () => {
      const n = next(players, path, z.b, left);
      if (!n) { g.say = `There's no way from ${end.n} to ${z.b.n} with the players you have left. Undo the last one. This hint doesn't count as a miss.`; ui.save(); return ui.redraw(); }
      g.clue = { on: end.n, p: n.p.n, last: n.last ? 1 : 0 };
      g.hints = (g.hints || 0) + 1; g.wrong++; delete g.say; ui.save(); ui.redraw();
      ui.$('.bug div:last-child').classList.add('missed');
    };
    const quit = ui.$('#quit');
    quit.onclick = () => { if (quit.dataset.sure) finish(false); else { quit.dataset.sure = 1; quit.textContent = 'Tap again to give up'; } };
  },
};
