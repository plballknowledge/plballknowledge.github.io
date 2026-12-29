// Checks every game against every data release that is live or coming. Runs in Node (run.mjs) and in a browser (index.html).
import { prepare, dayKey, releaseFor } from '../web/js/lib.js';
import { kit } from '../web/js/shirts.js';
import games from '../web/js/games/index.js';
import soloRun, { STAGES } from '../web/js/games/solo-run.js';
import { PFA, CHAMPIONS, SIDES, rivals } from '../web/js/rivals.js';
import { solo } from '../web/js/solo.js';
import { standings, clubLines, summary, gameRank, merge, soFar, streaks, zone, bands, ZONES, addUp, catchUp, since } from '../web/js/league/standings.js';
import { newCode, readCode, friendTable } from '../web/js/league/friends.js';
import { patient } from '../web/js/league/patient.js';
import { prepareTrivia } from '../web/js/trivia.js';
import { signings, gradeOf } from '../web/js/calibre.js';
import { pastDay } from '../web/js/practice.js';
import { isFrom } from '../web/js/nations.js';
import { siteLink, tableLink } from '../web/js/link.js';
import { spans, clear, spread, SHORT } from '../web/js/timeline.js';
import { pickTeam, SLOTS, grade, rating } from '../web/js/team.js';

export async function check(load, days = 365, only) { // only: one release's folder, to check it by itself
  const log = [], need = (ok, msg) => { if (!ok) throw Error(msg); };
  const index = await load('index.json'), today = dayKey(new Date());
  need(index.length && index[0].from <= today, 'no data release has started yet');
  need(new Set(games.map(g => g.id)).size === games.length, 'two games share an id');
  for (const g of games) for (const k of ['id', 'version', 'name', 'blurb', 'art', 'make', 'check', 'start', 'result', 'share', 'points', 'play']) need(g[k] != null, `${g.id} is missing "${k}"`);

  need(['Free agent', 'Squad player', 'Solid', 'World class', 'Icon', 'Legendary'].join() === [...new Set(Array.from({ length: 101 }, (_, i) => grade(rating(i)).name))].join(), 'the signing grades are out of order');
  for (const rel of new Set([releaseFor(index, today), ...index.filter(r => r.from > today)])) {
    if (only && rel.dir !== only) continue;
    const raw = await load(rel.dir + '/players.json'), players = prepare(raw), trivia = prepareTrivia(await load(rel.dir + '/trivia.json'), players);
    need(new Set(raw.map(p => p.n)).size === raw.length, 'two players share a name');
    for (const c of new Set(raw.flatMap(p => p.s.map(s => s[0])))) need(kit[c], `${c} has no shirt in shirts.js`);
    for (const p of raw) for (const s of p.s) need((s[4] || 0) <= Math.max(s[3] || 0, 220) && (s[2] == null || s[2] >= s[1]), `${p.n} has an impossible record`);
    log.push(`Data ${rel.from}: ${raw.length} players`);
    for (const p of players) { const bars = spans(p); for (const b of bars) { const c = clear(b, bars); need(b.to > b.from && b.from >= 1950 && b.to <= new Date().getFullYear() + 1 && c.from >= b.from && c.to <= b.to, `${p.n} has a bad bar for ${b.club}`); } }
    const who = n => players.find(p => p.n === n) || need(false, `${n} is missing`), pools = signings(players), level = n => gradeOf(who(n));
    need(raw.every(p => p.r >= 0 && p.r <= 5 && p.w), 'someone has no grade');
    for (const pos of ['GK', 'DF', 'MF', 'FW']) pools[pos].forEach((l, g) => need(l.length >= 3, `only ${l.length} ${pos} players at grade ${g}`));
    for (const [n, lo, hi] of [['Thierry Henry', 5, 5], ['Steven Gerrard', 5, 5], ['Petr Čech', 5, 5], ['Eric Cantona', 5, 5], ['Manuel Almunia', 0, 1], ['Nicklas Bendtner', 0, 2], ['Luka Modrić', 4, 5], ['Sandro Tonali', 2, 4], ['Michael Olise', 3, 5]]) need(level(n) >= lo && level(n) <= hi, `${n} is at grade ${level(n)}`);
    // From this release, Icon and Legendary have to be earned in the Premier League, and World class can be earned anywhere.
    if (rel.from >= '2026-12-30') for (const [n, lo, hi] of [['Paolo Di Canio', 3, 3], ['Michael Olise', 3, 4], ['Zlatan Ibrahimović', 3, 3], ['Sergio Agüero', 5, 5], ['Alan Shearer', 5, 5], ['Gianfranco Zola', 4, 5], ['Ledley King', 2, 3], ['Jay-Jay Okocha', 3, 4], ['Danny Rose', 1, 2], ['Nemanja Vidić', 5, 5], ['Marcel Desailly', 3, 4], ['Manuel Almunia', 0, 1]]) need(level(n) >= lo && level(n) <= hi, `${n} is at grade ${level(n)} in the new grades`);
    if (raw[0].s[0].length > 6) { // short loans and other clubs that were once missing: these are matters of record
      const at = (n, club, y) => who(n).s.some(s => s[0] === club && s[6].some(x => (x[0] ?? x) === y));
      for (const [n, club, y] of [['James Beattie', 'Blackpool', 2010], ['James Beattie', 'Stoke', 2009], ['Hermann Hreiðarsson', 'Crystal Palace', 1997], ['Hermann Hreiðarsson', 'Wimbledon', 1999], ['Hermann Hreiðarsson', 'Ipswich', 2000], ['Hermann Hreiðarsson', 'Charlton', 2003], ['Hermann Hreiðarsson', 'Portsmouth', 2007], ['Andy Cole', 'Newcastle', 1994], ['Andy Cole', 'Man United', 1994], ['Robbie Keane', 'West Ham', 2010], ['Daniel Sturridge', 'Bolton', 2010], ['Jack Wilshere', 'Bolton', 2009]]) need(at(n, club, y), `${n} should be at ${club} in ${y}`);
      // thin evidence must never be stated as fact: Coid was at Blackpool but not known to have played that season, Krul's time at Luton is unsettled
      need(!raw.some(p => p.n === 'Danny Coid') && !who('Tim Krul').s.some(s => s[0] === 'Luton'), 'a club is claimed without proof');
      need(raw.every(p => p.s.length && p.s.every(s => typeof s[1] === 'number' && s[6].every(x => typeof (x[0] ?? x) === 'number'))), 'a year is missing or is not a number');
    }
    if (rel.from >= '2026-12-28') { // reported by players: a position lost in a list, and a country someone used to play for
      const gnabry = who('Serge Gnabry'), anita = who('Vurnon Anita');
      need(gnabry.p.includes('FW') && gnabry.p.includes('MF'), 'Serge Gnabry should be a forward and a midfielder');
      need(isFrom(anita, 'Netherlands') && isFrom(anita, 'Curaçao') && !isFrom(anita, 'Belgium'), 'Vurnon Anita should count for the Netherlands and Curaçao');
      const named = new Set(raw.map(p => p.c)); need(raw.every(p => !p.o || p.o.every(c => named.has(c) && c !== p.c)), 'a second country is not a real one');
    }
    // The real teams in Higher or lower's replay: each player was there that season, and the champions and PFA teams are the real ones.
    const there = (p, c, y) => p.s.some(s => s[0] === c && s[6].some(x => (x[0] ?? x) === y && (x[1] ?? 1) > 0));
    for (const team of [...PFA, ...CHAMPIONS, ...SIDES]) team.men.forEach(([n, c], i) => { const p = who(n);
      need(p && kit[c] && there(p, c, team.y) && (i === 5) === (p.p[0] === 'GK'), `${n} was not in that place for ${c} in ${team.y}`);
      need(team.kind === 'pfa' ? trivia.honours[n]?.toty?.includes(team.y) : (trivia.tables[team.y][0] === c) === (team.kind === 'champions'), `${n} is in the wrong team for ${team.y}`); });
    for (let i = 0; i < 60; i++) for (const score of [0, 25, 45, 65, 80, 100]) {
      const team = pickTeam('2026-01-' + i, pools, Array(5).fill(score));
      need(team.every(t => gradeOf(t.p) === grade(t.rating).level), 'a signing does not match its grade');
      need(new Set(team.map(t => t.p.n)).size === 5 && team.every((t, j) => t.p.p[0] === SLOTS[j][0]), 'a five-a-side team is wrong');
    }
    for (const g of new Set([...games, soloRun])) {
      for (let i = 0; i < days; i++) {
        const d = new Date(); d.setHours(12); d.setDate(d.getDate() + i);
        const day = dayKey(d), z = g.make(day, players, trivia);
        try { g.check(z, players, trivia); } catch (e) { throw Error(`${g.name}, ${day}: ${e.message}`); }
        if (i === 0) need(JSON.stringify(z) === JSON.stringify(g.make(day, players, trivia)), `${g.name} gives different puzzles on the same day`);
      }
      for (let i = 0; i < 9000; i += 90) { const d = pastDay(i); need(/^20[0-2]\d-/.test(d) && d < '2026', `${d} is not a day for extra puzzles`); try { g.check(g.make(d, players, trivia), players, trivia); } catch (e) { throw Error(`${g.name}, extra puzzle, ${d}: ${e.message}`); } }
      const rest = { 'six-degrees': [28, z => [z.a.n, z.b.n]], 'hat-trick': [14, z => z.map(q => [q.nat, q.also || q.pos, q.club].join())] }[g.id];
      if (rest) { // nobody at either end of Six degrees is back within four weeks, and no Hat-trick clue set within two
        const last = {}, from = Date.UTC(2026, 11, 29);
        for (let i = 0; i < 365; i++) for (const n of rest[1](g.make(new Date(from + i * 864e5).toISOString().slice(0, 10), players, trivia))) {
          need(last[n] == null || i - last[n] > rest[0], `${n} is back in ${g.name} after ${i - last[n]} days`); last[n] = i;
        }
      }
      log.push(`${g.name}: ${days} days of puzzles and 100 extra ones fine`);
    }
    if (days > 1) { // the rules from 1 January 2027
      const game = id => games.find(g => g.id === id), six = game('six-degrees'), played = p => { const l = p.s.filter(s => s[3]); return [Math.min(...l.map(s => s[1])), Math.max(...l.map(s => s[2] ?? 2100))]; };
      let before = '', eras = 0, same = 0, club = -1, clubDays = 0, unit = '', run = 0, twice = 0, sidesOn = -4; const sideTitles = new Set(); const units = {}, asked = {}, lastAsked = {};
      for (let i = 0; i < 365; i++) {
        const day = new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10), z6 = six.make(day, players, trivia), x = played(z6.a), y = played(z6.b), wait = Math.max(y[0] - x[1], x[0] - y[1]);
        if (wait >= 3) eras++; else if (wait < 0) same++;
        if (i % 6 === 0) { // hints alone lead to the end by a shortest route
          const path = [z6.a]; for (let k = 0; k < 2; k++) { const n = six.next(players, path, z6.b, 5 - k); need(n && six.judge(path.at(-1), n.p)?.yes && n.last === (k === 1), `${day}: the hints go wrong`); path.push(n.p); }
          need(six.judge(path[2], z6.b)?.yes, `${day}: the hints don't reach the end`);
        }
        const sets = game('hat-trick').make(day, players, trivia);
        need(sets.filter(q => q.also).length === 2 && sets.slice(1).every(q => q.all.length <= 6), `${day}: Hat-trick is too easy`);
        need(sets.slice(0, 4).every(q => q.all.length >= 2) && sets[4].all.length === 1 && players.indexOf(sets[4].p) < 200, `${day}: Hat-trick is too hard`);
        const bank = game('banker').make(day, players, trivia); units[bank.kind] = (units[bank.kind] || 0) + 1; run = bank.kind === unit ? run + 1 : 1; unit = bank.kind;
        if (bank.kind === 'club') { if (new Set(bank.five).size < 7) twice++; need(bank.five.every((p, i) => p.s.filter(s => s[0] === bank.at[i]).reduce((n, s) => n + s[3], 0) === bank.val[i]), `${day}: Banker has a wrong number for one club`); }
        else if (bank.kind === 'sides') {
          need(!(i - sidesOn < 3) && i - sidesOn < 12, `${day}: Banker's club days are ${i - sidesOn} days apart`); sidesOn = i; sideTitles.add(bank.title);
          const COL = { points: x => x[1] * 3 + x[2] + x[6], wins: x => x[1], defeats: x => x[3], goals: x => /conceded/.test(bank.title) ? x[5] : x[4] }[bank.unit], ever = /^All-time/.test(bank.title);
          need(new Set(bank.at).size === 7 && bank.at.every((c, k) => Object.entries(trivia.results).reduce((n, [y, l]) => n + (ever || bank.note[k].startsWith(y) ? l.filter(x => x[0] === c).reduce((m, x) => m + COL(x), 0) : 0), 0) === bank.val[k]), `${day}: Banker has a wrong number for ${bank.title}`);
        }
        else need(bank.five.every((p, i) => (bank.kind === 'goals' ? p.G : p.A) === bank.val[i]) && new Set(bank.five).size === 7, `${day}: Banker has a wrong number`);
        need(bank.five.length === 7 && run < 3, `${day}: Banker has ${bank.five.length} players and asks about ${unit} ${run} days running`);
        const z = soloRun.make(day, players, trivia);
        need(z.title !== before, `${day}: Higher or lower asks about ${z.title} again`); before = z.title; asked[z.title] = (asked[z.title] || 0) + 1;
        if (z.run[0].name) { need(i - club <= 7, `${day}: more than a week without clubs`); club = i; clubDays++; }
        if (trivia.results && trivia.hats && !/appearances|career goals|for one club/.test(z.title)) { need(!(i - lastAsked[z.title] < 7), `${day}: ${z.title} is back within a week`); lastAsked[z.title] = i; }
      }
      need(eras > 180 && eras < 290 && same > 40, `Six degrees crosses eras ${eras} days of 365, and stays in one on ${same}`);
      const share = re => Object.entries(asked).reduce((n, [t, k]) => n + (re.test(t) ? k : 0), 0);
      need(share(/appearances/) > 100 && share(/career goals|goals for one club/) > 100 && clubDays >= 52 && (!trivia.results || Object.entries(asked).every(([t, n]) => n >= 5 && (/appearances|career goals|for one club/.test(t) || n < 30))), `Higher or lower asks: ${JSON.stringify(asked)}`);
      if (players.every(p => p.s.every(s => s.length > 7))) { // who played together, where the answer is known. Later data says who left in winter
        const says = (a, b) => { const l = six.judge(who(a), who(b)); return !l ? 'miss' : l.yes ? 'yes' : l.why; };
        for (const [a, b, want] of [['Cesc Fàbregas', 'Juan Mata', 'miss'], ['Juan Mata', 'Mohamed Salah', 'gone'], ['Kevin De Bruyne', 'Mohamed Salah', 'gone'], ['Fernando Torres', 'Luis Suárez', 'gone'], ['Virgil van Dijk', 'Philippe Coutinho', 'gone'],
          ['Cesc Fàbregas', 'Fernando Torres', 'games'], ['Patrick Vieira', 'Sergio Agüero', 'miss'], ['Frank Lampard', 'Mohamed Salah', 'yes'], ['Thibaut Courtois', 'Olivier Giroud', 'yes'], ['Ruud van Nistelrooy', 'Nemanja Vidić', 'yes'], ['Rio Ferdinand', 'Juan Mata', 'yes'],
          ['Casemiro', 'Cristiano Ronaldo', 'yes'], ['Sol Campbell', 'Theo Walcott', 'yes'], ['Fernando Torres', 'Juan Mata', 'yes']]) need(says(a, b) === want && says(b, a) === want, `${a} and ${b}: ${says(a, b)}, not ${want}`);
        for (let i = 0; i < 600; i++) for (let j = 0; j < i; j++) need(six.judge(players[i], players[j])?.why !== 'unsure', `${players[i].n} and ${players[j].n} aren't settled`);
      }
      log.push(`a year from 1 January fine: eras crossed on ${eras} days, clubs on ${clubDays}, Banker on ${Object.entries(units).map(([u, n]) => `${u} ${n}`).join(', ')} (a player twice on ${twice}, ${sideTitles.size} club topics), Higher or lower asks ${Object.entries(asked).map(([t, n]) => `${t} ${n}`).join(', ')}`);
    }
  }
  log.push(checkTable(), await checkPatience());
  return log;
}

// The tables' sums: places, tags, ties, a club that has one fan, and all-time totals.
export function checkTable() {
  const need = (ok, msg) => { if (!ok) throw Error(msg); };
  // whatever address the page was opened at, people share the same full https one
  for (const at of ['https://ball-knowledge.pl/', 'http://www.ball-knowledge.pl/index.html?fbclid=x', 'https://plballknowledge.github.io/', 'https://ball-knowledge.pl/index.html#six-degrees']) {
    need(siteLink(new URL(at)) === 'https://ball-knowledge.pl', `wrong link shared from ${at}`);
    need(tableLink('ABCD2345', new URL(at)) === 'https://ball-knowledge.pl/#join=ABCD2345', `wrong invite shared from ${at}`);
  }
  const p = (uid, club, total) => ({ uid, club, total, name: uid, games: {} });
  const list = [p('a', 'Arsenal', 300), p('b', 'Arsenal', 200), p('c', 'Leeds', 300), p('d', 'Neutral', 100)];
  const same = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw Error(`table: ${what} is ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
  const s = standings(list, 'b');
  same(games.find(g => g.id === 'six-degrees').share({ won: 1, links: 3 }), '2 players ✅', 'the copied Six degrees line');
  // Six degrees' timeline: every club has its own three letters, and names along a line never touch or run off it.
  need(Object.keys(kit).every(c => SHORT[c]?.length === 3) && new Set(Object.values(SHORT)).size === Object.keys(SHORT).length, 'a club has no three letters of its own');
  for (const [mids, length] of [[[5, 8, 90], 100], [[95, 97, 99], 100], [[50], 100], [[10, 20, 30, 40], 118]]) { const at = spread(mids, mids.map(() => 24), length); need(at.every((x, i) => x >= 0 && x + 24 <= length && (!i || x >= at[i - 1] + 24 + 6)), `names touch or run off the line: ${at}`); }
  // Higher or lower's solo run: seven stages of twenty calls, five points a call, and a line for every way it can end.
  const ran = k => ({ calls: [...Array(k).fill(1), ...(k < 20 ? [0] : [])] });
  same(STAGES.reduce((n, s) => n + s.calls, 0), 20, 'the calls in a solo run');
  same([0, 3, 9, 18, 19, 20].map(k => soloRun.points(ran(k))), [0, 15, 45, 90, 95, 100], 'the solo run points');
  same([0, 5, 9, 12, 15, 17, 18, 19, 20].map(k => soloRun.share(ran(k))), ['0/20 robbed by the striker', '5/20 caught by the winger', '9/20 crunched by the enforcer', '12/20 blocked by the full back', '15/20 stopped by the centre-back', '17/20 saved by the keeper', '18/20 skied it, 2 away', '19/20 off the woodwork, 1 away', '20/20 ⚽ goal!'], 'the copied solo run lines');
  same([0, 6, 7, 13, 14, 20].map(k => rivals(k, () => .5).kind), ['side', 'side', 'champions', 'champions', 'pfa', 'pfa'], 'the teams a run is up against');
  const blank = { getContext: () => ({ fillRect() {} }) }; // the replay: every ending draws from start to finish in under nine seconds
  for (let beaten = 0; beaten <= 6; beaten++) for (const shot of ['wide', 'post', 'goal']) { const run = solo(blank, { men: PFA[0].men, beaten, shot }); for (let t = 0; t < run.length; t += .05) run.draw(t); need(run.length < 9 && run.over(run.length) && run.passed(run.length) === beaten, `the replay of beating ${beaten} is wrong`); }
  // Six degrees points: a clean sheet is worth 20, and results from before the change keep what they were given.
  const six = games.find(g => g.id === 'six-degrees'), worth = (links, wrong, s) => six.points({ won: 1, links, wrong, s });
  same([[3, 0], [3, 1], [3, 2], [4, 0], [4, 1], [5, 0], [6, 0], [6, 2]].map(([l, w]) => worth(l, w, 2)).join(), '100,70,60,85,55,70,55,15', 'the Six degrees points');
  same([[3, 0], [3, 1], [4, 0], [6, 2]].map(([l, w]) => worth(l, w)).join(), '100,90,85,35', 'the older Six degrees points');
  same(six.points({ won: 0, links: 3, wrong: 3, s: 2 }), 0, 'points for not linking');
  same([six.points({ won: 1, links: 3, wrong: 1, s: 2, hints: 1 }), six.points({ won: 1, links: 3, wrong: 2, s: 2, hints: 1 }), six.share({ won: 1, links: 3, wrong: 1, s: 2, hints: 1 })], [70, 60, '2 players ✅ 1 hint 💡'], 'Six degrees with hints');
  same(six.share({ won: 1, links: 3, wrong: 0, s: 2 }), '2 players ✅ clean sheet 🧤', 'the copied line for a clean sheet');
  same(games.find(g => g.id === 'six-degrees').result({ won: 1, links: 5 }), 'Linked with 4 players', 'the Six degrees line on the home page');
  same(s.people.map(x => x.place), [1, 2, 3, 4], 'places');
  same(s.clubs.map(c => [c.club, c.fans, c.average, c.place]), [['Leeds', 1, 300, 1], ['Arsenal', 2, 250, 2]], 'clubs');
  same([s.me.place, s.beaten], [3, 1], 'your line');
  same(clubLines(s), { you: 'Arsenal are 2nd of 2 clubs today.', best: 'Leeds have the highest average, with 300 points.' }, 'club lines');
  same(clubLines(standings(list, 'd')), { you: '', best: 'Leeds have the highest average, with 300 points.' }, 'club lines for a neutral');
  same(clubLines(standings(list, 'x'), 'day', 'Ipswich').you, "Ipswich don't have a place today.", 'club lines without a score');
  same(clubLines(standings([list[0], list[2]], 'a'), 'week'), { you: 'Arsenal are 1st of 2 clubs this week.', best: 'Arsenal and Leeds are level on the highest average, with 300 points a day.' }, 'club lines when level');
  same(clubLines(standings([list[2]], 'c'), 'month'), { you: 'Leeds are the only club with a place this month so far.', best: 'Their fans average 300 points a day.' }, 'club lines for one club');
  same([standings([], 'x').me, clubLines(standings([], 'x'))], [null, null], 'nobody');
  const day = (uid, club, games) => ({ uid, club, games });
  const g = [day('a', 'Arsenal', { x: 80 }), day('b', 'Arsenal', { x: 90 }), day('c', 'Leeds', { x: 10 }), day('d', 'Leeds', {})];
  same(gameRank(g, 'a', 'x'), { others: 2, club: 'Arsenal', fans: 2, place: 2, beaten: 50 }, 'game rank');
  same([gameRank(g, 'd', 'x'), gameRank([g[0]], 'a', 'x').beaten], [null, null], 'unplayed and alone');
  const part = [day('a', 'Arsenal', { x: 80, y: 20 }), day('b', 'Arsenal', { x: 90 }), day('c', 'Leeds', { y: 10 }), day('d', 'Leeds', { z: 99 })];
  same([soFar(part, 'a'), soFar(part, 'd'), soFar(part, 'q')], [{ place: 2, of: 3 }, { place: 1, of: 1 }, null], 'place so far');
  const saved = { name: 'A', club: 'Leeds', games: { x: 10 }, order: ['x'], total: 10 };
  same(merge(saved, { name: 'B', club: 'Arsenal', games: { x: 99, y: 5 }, order: ['x', 'y'], total: 104 }), { name: 'A', club: 'Leeds', games: { x: 10, y: 5 }, order: ['x', 'y'], total: 15 }, 'adding a game');
  same(merge(saved, { games: { x: 99 }, order: ['x'] }), null, 'replaying');
  same(streaks(['2027-01-01', '2026-12-30', '2026-12-31', '2026-12-31'], '2027-01-02'), { now: 3, best: 3, days: 3 }, 'a streak over new year, before playing today');
  same(streaks(['2026-03-28', '2026-03-29', '2026-03-30', '2026-04-02'], '2026-04-02'), { now: 1, best: 3, days: 4 }, 'a broken streak');
  same(streaks([], '2026-04-02'), { now: 0, best: 0, days: 0 }, 'no days');
  // level on points: best single game, then the next, then the nickname. Never two champions.
  const tie = (uid, x, y) => ({ uid, name: uid, club: 'Leeds', games: { x, y }, total: x + y });
  same(standings([tie('a', 50, 50), tie('b', 40, 60), tie('d', 60, 40), tie('c', 10, 91)], 'a').people.map(x => x.uid), ['c', 'b', 'd', 'a'], 'the order when level');
  same([soFar([tie('a', 50, 50), tie('b', 40, 60)], 'a').place, soFar([tie('a', 50, 50), tie('b', 40, 60)], 'b').place], [2, 1], 'place so far when level');
  // tags: the real league's shape at 20, and sensible at every size
  const row = n => Array.from({ length: n }, (_, i) => zone(i + 1, n)), rank = Object.keys(ZONES);
  same([row(0), row(1), row(2), row(3), row(4)], [[], [null], ['champions', 'relegation'], ['champions', 'contenders', 'relegation'], ['champions', 'contenders', 'europe', 'relegation']], 'tags in tiny tables');
  same([row(6), row(5)[3]], [['champions', 'contenders', 'europe', 'midtable', 'safety', 'relegation'], 'midtable'], 'where safety starts');
  same([bands(20), row(20).filter(z => z === 'midtable').length], [{ title: 3, europe: 3, safe: 3, down: 3 }, 7], 'tags for 20');
  for (let n = 2; n <= 1000; n++) { const z = row(n); if (z.filter(x => x === 'champions').length !== 1 || z[0] !== 'champions' || z[n - 1] !== 'relegation' || z.some((x, i) => i && rank.indexOf(x) < rank.indexOf(z[i - 1])) || (n > 3 && new Set(z).size !== Math.min(n, 6))) throw Error(`table: tags are wrong for ${n} players`); }
  const ever = (uid, club, total, days) => ({ uid, name: uid, club, total, days }), e = standings([ever('a', 'Leeds', 900, 3), ever('b', 'Leeds', 100, 1), ever('c', 'Arsenal', 900, 2), ever('d', 'Neutral', 50, 1)], 'a', true);
  same([e.people.map(x => x.uid), e.clubs.map(c => [c.club, c.average]), e.me.place, e.me.zone], [['c', 'a', 'b', 'd'], [['Arsenal', 450], ['Leeds', 250]], 2, 'contenders'], 'the all-time table');
  same(clubLines(e, 'all'), { you: 'Leeds are 2nd of 2 clubs.', best: 'Arsenal have the highest average, with 450 points a day.' }, 'the all-time club lines');
  // weeks start on Sunday and months on the 1st, over a new year and when the clocks change
  same([since('week', '2026-12-25'), since('week', '2026-12-27'), since('week', '2026-12-26'), since('week', '2027-01-01'), since('week', '2027-03-31'), since('month', '2026-12-25'), since('month', '2027-01-01'), since('day', '2026-12-25')],
    ['2026-12-20', '2026-12-27', '2026-12-20', '2026-12-27', '2027-03-28', '2026-12-01', '2027-01-01', '2026-12-25'], 'where weeks and months start');
  const on = (day, uid, total, name = uid, club = 'Leeds') => ({ day, uid, name, club, total, games: { x: total } });
  const week = addUp([on('2026-12-22', 'a', 300, 'New', 'Arsenal'), on('2026-12-20', 'a', 100, 'Old'), on('2026-12-21', 'b', 350)]);
  same(week, [{ uid: 'a', name: 'New', club: 'Arsenal', total: 400, days: 2, games: 2 }, { uid: 'b', name: 'b', club: 'Leeds', total: 350, days: 1, games: 1 }], 'adding up a week');
  same(catchUp([ever('a', 'Leeds', 900, 3), ever('b', 'Leeds', 100, 1)], week).map(p => [p.uid, p.total]), [['a', 900], ['b', 350]], 'all-time totals that are behind');
  // games count whether a day has its results or just how many there were, and fill in totals saved before they were counted
  same(addUp([{ ...on('2026-12-20', 'a', 300), games: { x: 100, y: 0, z: 200 } }, { ...on('2026-12-21', 'a', 90), games: 4 }]).map(p => [p.total, p.days, p.games]), [[390, 2, 7]], 'counting games');
  same(catchUp([ever('a', 'Leeds', 400, 2), ever('b', 'Leeds', 900, 3), { ...ever('c', 'Leeds', 50, 1), games: 2 }], week).map(p => [p.uid, p.total, p.days, p.games ?? null]), [['a', 400, 2, 2], ['b', 900, 3, null], ['c', 50, 1, 2]], 'games in older totals');
  same(['a', 'b', 'z'].map(id => summary(standings(week, id, true))), [{ place: '1st of 2', chase: '50 points ahead of b.' }, { place: '2nd of 2', chase: '50 points behind New in 1st.' }, null], "the home page's line");
  same(summary(standings(week.slice(0, 1), 'a', true)), { place: '1st so far', chase: 'Nobody else has played yet.' }, "the home page's line alone");
  const code = newCode();
  same([readCode(code), readCode(' abcd-2345 '), readCode('Join us: https://x.github.io/#join=ABCD2345')], [code, 'ABCD2345', 'ABCD2345'], 'invite codes');
  same([readCode(''), readCode('ABCD234'), readCode('ABCD2340'), readCode('https://x.github.io/')], [null, null, null, null], 'codes that are wrong');
  const pals = { people: { a: { name: 'Al', club: 'Leeds' }, b: { name: 'Bo', club: 'Leeds' }, c: { name: 'Cy', club: 'Leeds' }, e: { name: 'Ed', club: 'Leeds' } } };
  const sc = (uid, games) => ({ uid, name: 'old', club: 'Leeds', games, total: Object.values(games).reduce((x, y) => x + y, 0) });
  const f = friendTable(pals, [sc('a', { x: 5, y: 5 }), sc('b', { x: 9, y: 9 }), sc('c', { x: 99 }), sc('z', { x: 50, y: 50 })], ['x', 'y'], 'a');
  same([f.people.map(p => [p.name, p.place]), f.me.place, f.rest.map(p => p.name)], [[['Bo', 1], ['Al', 2]], 2, ['Cy', 'Ed']], "a friends' table");
  same([f.clubs.map(c => [c.club, c.fans, c.average]), f.mine.place], [[['Leeds', 2, 14]], 1], "a friends' table's clubs"); // z isn't in it
  const g2 = friendTable(pals, [ever('a', 'x', 10, 1), ever('b', 'x', 20, 1), ever('z', 'x', 99, 1)], ['x', 'y'], 'a', true);
  same([g2.people.map(p => [p.name, p.club, p.place, p.zone]), g2.rest.map(p => p.name)], [[['Bo', 'Leeds', 1, 'champions'], ['Al', 'Leeds', 2, 'relegation']], ['Cy', 'Ed']], "a friends' all-time table");
  return "Tables: daily, all-time, tags, ties, streaks, places, game ranks, club averages and friends' tables fine";
}

// Requests that stall, fail or are refused, with made-up requests and short waits.
export async function checkPatience() {
  const never = () => new Promise(() => {}), no = code => Promise.reject(Object.assign(Error(code), { code }));
  let mended = 0, tries = 0;
  const make = () => { mended = tries = 0; return patient(async () => { mended++; }, 30, 30); };
  const then = (...answers) => () => answers[Math.min(tries++, answers.length - 1)]();
  const got = async p => { try { return await p; } catch (e) { return 'error: ' + e.code; } };
  const same = async (p, want, what) => { const g = JSON.stringify([await got(p), mended, tries]); if (g !== JSON.stringify(want)) throw Error(`connection: ${what} gives ${g}, expected ${JSON.stringify(want)}`); };
  await same(make().read(then(async () => 'ok')), ['ok', 0, 1], 'a quick answer');
  await same(make().read(then(never, async () => 'ok')), ['ok', 1, 2], 'a stalled request');
  await same(make().read(then(() => no('unavailable'), async () => 'ok')), ['ok', 1, 2], 'a dropped connection');
  await same(make().read(then(() => no('permission-denied'))), ['error: permission-denied', 0, 1], 'a refusal');
  await same(make().read(then(never)), ['error: slow', 1, 2], 'no connection at all');
  await same(make().write(new Promise(r => setTimeout(() => r('saved'), 45))), ['saved', 1, 0], 'a slow save');
  const c = make(); await same(Promise.all([c.read(then(never, never, async () => 1)), c.read(then(never, never, async () => 2))]).then(x => x.length), [2, 1, 4], 'two stalled requests');
  return 'Connection: stalls, drops, refusals and slow saves fine';
}
