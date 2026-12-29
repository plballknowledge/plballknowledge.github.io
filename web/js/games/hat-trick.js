import { rng, take, sum, esc, appsFor, maybeAt } from '../lib.js';
import { hat, shots } from '../pixels.js';
import { search } from '../search.js';
import { isFrom } from '../nations.js';
import { RESTED, inTurn, shuffle } from '../rest.js';

const posName = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfielder', FW: 'Forward' };
// One line per clue set: pick from players ranked [from, to] by fame, with at most [n] people matching all three clues.
const LEVEL = [[0, 250, 8], [0, 250, 8], [0, 450, 6], [150, 600, 5], [300, 850, 4]], EASY = 2;
/* From HARDER on, only the first set is easy. Four sets have a choice of answers, at least min of them, and the last has just one, who is
   well known. top: nobody better known than this may match, so a big name isn't the answer. two: a second club takes the place
   of the position. */
const HARDER = '2027-01-01', LEVELS = [{ from: 0, to: 250, min: 3, max: 8, easy: 1 }, { from: 20, to: 400, min: 2, max: 6, top: 20 }, { from: 0, to: 600, min: 2, max: 6, two: 1 }, { from: 60, to: 600, min: 3, max: 6, top: 60 }, { from: 20, to: 200, min: 1, max: 1, two: 1 }];
const OLD = LEVEL.map(([from, to, max], i) => ({ from, to, max, easy: i < EASY ? 1 : 0 }));
// The easy sets need a long server, or a regular in recent seasons.
const gentle = s => s[3] >= 150 || ((s[2] == null || s[2] >= 2023) && s[3] >= 80);
const CALL = ['No goals', 'One goal', 'Brace', 'Hat-trick!'], COLOUR = ['skied', 'tapin', 'topbins', 'worldie'];
const marks = (p, q) => [isFrom(p, q.nat), q.also ? appsFor(p, q.also) > 0 : p.p.includes(q.pos), appsFor(p, q.club) > 0].map(Number);
const fits = (p, q) => marks(p, q).every(Boolean);

// Everyone who matches a clue set, those with most games first. Kept, and looked up by club, because a turn's earlier days are worked out too.
const lists = new WeakMap();
const everyone = (players, q) => {
  if (!lists.has(players)) {
    const at = {}; players.forEach(p => new Set(p.s.map(s => s[0])).forEach(c => (at[c] ??= []).push(p)));
    lists.set(players, { at, done: new Map() });
  }
  const { at, done } = lists.get(players), k = clue(q);
  if (!done.has(k)) done.set(k, at[q.club].filter(x => fits(x, q)).sort((a, b) => appsFor(b, q.club) - appsFor(a, q.club)));
  return done.get(k);
};
const clue = q => [q.nat, q.also || q.pos, q.club].join();
const dayNo = day => Math.round(Date.parse(day) / 864e5);
/* No clue set comes back for TURN days. There are only about 100 easy ones, so a longer rest would use them all up. SPLIT and
   the hat15 below were picked so that no clue set of the launch week comes back too soon either. */
const TURN = 14, SPLIT = 'hat67314 ';
const rested = (day, players) => inTurn(day, TURN, SPLIT, (d, free, use) => {
  const out = [];
  (d >= dayNo(HARDER) ? LEVELS : OLD).forEach(({ from, to, min = 1, max, easy, top, two }, i) => {
    const find = open => {
      for (const p of shuffle(players.slice(from, to), `${d} hat15 ${i} `, p => p.n)) if (p.c) for (const s of shuffle(p.s, `${d} ${p.n} `, s => s[0] + s[1])) {
        const q = { nat: p.c, pos: p.p[0], club: s[0], p, easy };
        if (two) { const other = p.s.filter(o => o[0] !== s[0] && o[3] >= 20).sort((a, b) => b[3] - a[3])[0]; if (!other) continue; q.also = other[0]; }
        const seen = o => [q.club, q.also].some(c => c && (c === o.club || c === o.also));
        if (!(easy ? gentle(s) : s[3] >= 30) || out.some(o => (two || o.also ? seen(o) : o.club === q.club) || o.nat === q.nat) || !open(clue(q))) continue;
        q.all = everyone(players, q);
        if (q.all.length >= min && q.all.length <= max && !(top && q.all.some(x => players.indexOf(x) < top))) return q;
      }
    };
    const q = find(free) || find(() => true); // better a repeat than no puzzle
    use(clue(q)); out.push(q);
  });
  return out;
});

export default {
  id: 'hat-trick', version: 2, name: 'Hat-trick',
  blurb: 'Name one player who matches all three clues.',
  art: hat,

  make(day, players) {
    if (day >= RESTED) return rested(day, players);
    const r = rng(day + 'hat2'), out = [];
    LEVEL.forEach(([lo, hi, max], i) => {
      let q, ok;
      do {
        const p = take(r, players.slice(lo, hi)), s = take(r, p.s);
        q = { nat: p.c, pos: p.p[0], club: s[0], p, easy: i < EASY ? 1 : 0 };
        ok = p.c && (i < EASY ? gentle(s) : s[3] >= 30) && !out.some(o => o.club === q.club || o.nat === q.nat);
        if (ok) {
          q.all = players.filter(x => fits(x, q)).sort((a, b) => appsFor(b, q.club) - appsFor(a, q.club));
          ok = q.all.length <= max;
        }
      } while (!ok);
      out.push(q);
    });
    return out;
  },
  check(z) {
    if (z.length !== 5) throw Error('needs five clue sets');
    if (!z[0].easy) throw Error('the first set should be easy');
    z.forEach(q => {
      if (!q.all.length || !fits(q.p, q)) throw Error('nobody matches all three clues');
      if (q.also === q.club) throw Error('the two clubs are the same');
      if (q.easy && !q.p.s.some(s => s[0] === q.club && gentle(s))) throw Error('an easy set is not easy');
    });
  },

  start: () => ({ got: [], seen: 0 }),
  result: g => `${g.pts} out of 15`,
  share: g => g.pts + '/15 ' + g.got.map(x => ['⬛', '🟥', '🟨', '🟩'][sum(x.m)]).join(''),
  points: g => g.pts / 15 * 100,

  play({ puzzle: z, state: g, players, ui }) {
    const i = g.seen, q = z[i], pts = sum(g.got.map(x => sum(x.m))), stats = [['Points', `${pts}/15`]];
    const who = o => { const l = o.all.slice(0, 4).map(p => p.n), more = o.all.length - l.length; return l.join(', ') + (more ? ` and ${more} more` : ''); };
    if (g.end) {
      ui.screen(stats, `<h2 class="result">${pts} out of 15</h2><div class="rows reveal">${z.map((o, j) => {
        const x = g.got[j], t = sum(x.m);
        return ui.row(o.club, x.n || 'Passed', `${o.nat}, ${o.also ? `${o.club} and ${o.also}` : `${posName[o.pos].toLowerCase()}, ${o.club}`}. All three: ${who(o)}`, `<div class="num ${t === 3 ? 'y' : t ? '' : 'n'}">${t}/3</div>`);
      }).join('')}</div>${ui.ending()}`);
      return;
    }
    const a = g.got[i], cell = (l, v, k) => `<div><dt>${l}</dt><dd>${esc(v)}</dd>${a ? `<em class="${a.m[k] ? 'y' : 'n'}" aria-label="${a.m[k] ? 'Right, one point' : 'No point'}">${a.m[k] ? '+1' : '0'}</em>` : ''}</div>`;
    ui.screen(stats, `<p class="rule">Clue set ${i + 1} of 5. You get one answer. Score a point for each clue your player matches, so a near miss still counts.${q.also ? ' This one has two clubs and no position.' : ''}${z[0].all.length > 2 && i === 4 && q.also && q.all.length === 1 ? ' Only one player matches all three.' : ''} Nationality means any country they've played a full international for.</p>
      <div class="clue ${a ? "marked" : "fresh"}">${ui.shirt(q.club)}<dl>${cell('Nationality', q.nat, 0)}${q.also ? cell('Played for', q.club, 2) + cell('And for', q.also, 1) : cell('Position', posName[q.pos], 1) + cell('Played for', q.club, 2)}</dl></div>
      ${a ? `<div class="tower shots" aria-live="polite">${a.n ? shots(a.m) : ''}${sum(a.m) === 3 ? `<div class="hats">${hat}</div>` : ''}<p class="call ${COLOUR[sum(a.m)]}">${a.n ? CALL[sum(a.m)] : 'Passed'}</p>${a.n ? `<h2>${esc(a.n)}: ${sum(a.m)} point${sum(a.m) === 1 ? '' : 's'}</h2>` : ''}</div>
        <p class="soft">${sum(a.m) === 3 && q.all.length === 1 ? 'The only player who matches all three.' : 'These players match all three:'}</p>
        <div class="rows">${q.all.slice(0, 4).map(p => ui.row(q.club, p.n, `${appsFor(p, q.club)} league games for ${q.club}`, '<div></div>')).join('')}</div>${q.all.length > 4 ? `<p class="soft">And ${q.all.length - 4} more.</p>` : ''}
        <button id="on">${i < 4 ? 'Next clues' : 'See your score'}</button>`
      : `<div class="find"><label for="guess">Your player</label><input id="guess" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="opts" placeholder="Start typing"><ul id="opts" role="listbox" hidden></ul></div><p id="say" role="status" class="soft"></p>
        <div class="acts"><button id="ok" disabled>Submit answer</button><button class="alt" id="pass">Pass</button></div>`}`);
    if (a) {
      ui.$('#on').onclick = () => { g.seen++; if (g.seen === 5) { g.end = 1; g.pts = pts; } ui.save(); ui.redraw(); ui.top(); ui.type(); };
      return;
    }
    const send = p => { g.got.push(p ? { n: p.n, m: marks(p, q) } : { n: '', m: [0, 0, 0] }); ui.save(); ui.redraw(); ui.$('.tower').classList.add('new'); ui.$('.clue').classList.add('timed'); if (p && sum(marks(p, q)) === 3) ui.after(1900, ui.confetti); };
    search(ui, players, p => { const c = [q.club, q.also].find(x => x && maybeAt(p, x)); c ? ui.unsure(`${p.n} played for ${c} in the Premier League`) : send(p); });
    ui.$('#pass').onclick = () => send(null);
  },
};
