// Higher or lower with clubs: whole Premier League careers, and single seasons. Finished seasons only.
import { season } from './facts.js';

/* trivia.results: start year -> [club, won, drawn, lost, scored, conceded, points docked, average home crowd or null], in final order.
   Data from before 1 January 2027 has only trivia.tables, the clubs in order, which is enough for the two topics about finishing places.
   Each entry is { p: { n: a name of its own }, name shown, v number, c club for the shirt, note, fame: 0 for the best known }. */
const seasons = t => Object.entries(t.results || Object.fromEntries(Object.entries(t.tables).map(([y, l]) => [y, l.map(c => [c])]))).map(([y, l]) => [+y, l]);
const inOrder = l => l.sort((a, b) => b.known - a.known).map((x, fame) => ({ ...x, fame }));
const views = t => Object.fromEntries(t.clubs.map(c => [c.n, Math.sqrt(c.v)]));

// One entry for each club in each season. A season is better known if the club is, and if it won, went down or was recent.
const single = (value, short) => t => {
  const v = views(t), all = seasons(t), last = Math.max(...all.map(([y]) => y));
  return inOrder(all.flatMap(([y, l]) => l.map((x, i) => {
    const europe = t.europe?.[y] === x[0];
    return { p: { n: `${x[0]} ${season(y)}` }, name: x[0], v: value(x, i, l), c: x[0], known: v[x[0]] * (1 + (europe ? 1 : 0) + (i < 2 ? .5 : 0) + (i === l.length - 1 ? .5 : 0) + .4 * (1 - (last - y) / 34)),
      note: season(y) + (europe ? ', won the Champions League' : short && l.length === 22 ? ', 42 games' : '') };
  })).filter(x => x.v != null));
};
// One entry for each club, over all its seasons.
const ever = (value, least = 1) => t => {
  const v = views(t), by = {}; for (const [, l] of seasons(t)) l.forEach((x, i) => (by[x[0]] ??= []).push([x, i]));
  return inOrder(Object.entries(by).filter(([, l]) => l.length >= least).map(([c, l]) => ({ p: { n: c }, name: c, v: value(l), c, known: v[c], note: `${l.length} season${l.length > 1 ? 's' : ''}` })));
};
const total = i => ever(l => l.reduce((n, [x]) => n + x[i], 0));
const points = x => x[1] * 3 + x[2] + x[6];

// as: how a number is written. up: 1 if the smaller number is the higher one, as with places. old: works with data from before 2027.
export const CLUBS = [
  { title: 'Premier League finishing place', unit: '', as: 'place', up: 1, scale: 19, old: 1, ask: 'Did WHO finish higher or lower than THAT?', low: ['Higher', 'finished higher'], high: ['Lower', 'finished lower'], all: single((x, i, l) => i && i < l.length - 1 ? i + 1 : null) }, // not 1st or last, as nobody can finish higher or lower than that
  { title: 'All-time Premier League goals conceded', unit: 'goals', high: ['Higher', 'let in more'], low: ['Lower', 'let in fewer'], all: total(5) },
  { title: 'Points in a Premier League season', unit: 'points', all: single(points, 1), low: ['Lower', 'got fewer'], high: ['Higher', 'got more'] },
  { title: 'Average Premier League finish', unit: '', as: 'tenths', up: 1, scale: 16, old: 1, ask: 'Is the average finish of WHO higher or lower than THAT?', low: ['Higher', 'finish higher'], high: ['Lower', 'finish lower'], all: ever(l => Math.round(l.reduce((n, [, i]) => n + i + 1, 0) / l.length * 10) / 10, 2) },
  { title: 'Goals scored in a Premier League season', unit: 'goals', all: single(x => x[4], 1), low: ['Lower', 'scored fewer'], high: ['Higher', 'scored more'] },
  { title: 'All-time Premier League defeats', unit: 'defeats', all: total(3) },
  { title: 'Average home crowd in a Premier League season', unit: 'fans', all: single(x => x[7]), low: ['Lower', 'had fewer'], high: ['Higher', 'had more'] },
  { title: 'All-time Premier League goals scored', unit: 'goals', all: total(4) },
  { title: 'Goals conceded in a Premier League season', unit: 'goals', all: single(x => x[5], 1), low: ['Lower', 'let in fewer'], high: ['Higher', 'let in more'] },
  { title: 'All-time Premier League wins', unit: 'wins', all: total(1) },
  { title: 'Defeats in a Premier League season', unit: 'defeats', all: single(x => x[3], 1), low: ['Lower', 'lost fewer'], high: ['Higher', 'lost more'] },
].map(t => ({ ...t, clubs: 1 }));
