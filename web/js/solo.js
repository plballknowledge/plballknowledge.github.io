// Higher or lower's solo run, drawn in pixels on a canvas: how far the player got, and who stopped them.
// solo() works out the whole run first, so any moment of it can be drawn at any time.
import { kit } from './shirts.js';

export const WIDE = 168, HIGH = 88;
const GROUND = 78, SPEED = 124, FIRST = 130, STEP = 104, GOAL = FIRST + STEP * 5 + 112, END = GOAL + 36; // measurements in pixels
const ART = { // everyone faces right: h hair, f skin, a shirt, b its second colour, s shorts, w boots
  run: ['....hhh.....', '...hhhhf....', '....fff.....', '...aaaab....', '..baaaaaf...', '.f.aaaa..f..', '...aaaa.....', '...ssss.....', '..ssssss....', '..ff..ff....', '.ff....ff...', '.w......ww..'],
  step: ['....hhh.....', '...hhhhf....', '....fff.....', '...aaaab....', '...baaab....', '...faaaf....', '...aaaa.....', '...ssss.....', '...ssss.....', '....fff.....', '....ff......', '....www.....'],
  slide: ['.hhh............', 'hhhhf...........', '.fffbaa.........', '..faaaaass......', '...faaasssfff...', '....ff..ssfffww.'],
  dive: ['............ff..', '.........bbff...', '.hhh.aaaaaab....', 'hhhfaaaaaaa.....', '.ffssaaaa.......', 'wffss...........'],
};
const put = (c, art, x, y, look, back) => ART[art].forEach((row, j) => [...row].forEach((t, i) => { if (t !== '.') { c.fillStyle = look[t]; c.fillRect(Math.round(x) + (back ? row.length - 1 - i : i) * 2, Math.round(y) + (j - ART[art].length) * 2, 2, 2); } }));
const look = ([a, b]) => ({ h: '#2b1a12', f: '#c98d5f', a, b, s: b === '#ffffff' && a !== '#ffffff' ? '#ffffff' : '#16181c', w: '#ffffff' });
const ME = look(['#ffd21f', '#0a1024']), ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// men: [name, club] in the order they're met. beaten: how many were passed, 0 to 6. shot: 'goal', 'post' or 'wide' once all six are.
export function solo(canvas, { men, beaten, shot }) {
  const c = canvas.getContext('2d'), team = men.map(([name, club], i) => ({ name, x: FIRST + STEP * i + (i === 5 ? 6 : 0), look: look(i === 5 ? ['#ff8540', '#16181c'] : kit[club] || ['#ffffff', '#16181c']) }));
  const stop = beaten < 6 ? team[beaten] : null, last = stop ? stop.x - 24 : GOAL - 56, there = (last - 10) / SPEED, length = there + (stop ? 1.5 : 2);
  const crowd = Array.from({ length: 900 }, (_, i) => ['#24306f', '#1a2458', '#3a4a9c', '#8fb6ff', '#101a4a', '#d81e33'][(i * i * 7 + i * 13) % 97 % 6]);
  const passed = t => team.filter((m, i) => i < beaten && 10 + SPEED * t > m.x + 16).length;
  const draw = t => {
    const go = Math.min(t, there), x = 10 + SPEED * go, over = t - there, cam = clamp(x - 34, 0, END - WIDE);
    c.fillStyle = '#070b22'; c.fillRect(0, 0, WIDE, HIGH);
    for (let i = 0; i < 5 * 30; i++) { const px = (i % 30) * 6 - cam * .4 % 6 - 6; c.fillStyle = crowd[(i + Math.floor(cam * .4 / 6)) % 900]; c.fillRect(Math.round(px), 4 + Math.floor(i / 30) * 5 + (shot === 'goal' && over > .7 && (i + Math.floor(t * 8)) % 3 === 0 ? -2 : 0), 4, 4); }
    c.fillStyle = '#d81e33'; c.fillRect(0, 30, WIDE, 7); c.fillStyle = '#ffffff'; for (let i = -1; i < 4; i++) c.fillRect(Math.round(i * 60 - cam * .8 % 60) + 20, 32, 26, 3);
    for (let i = -1; i < 6; i++) { c.fillStyle = (i + Math.floor(cam / 40)) % 2 ? '#1c8a48' : '#197d41'; c.fillRect(Math.round(i * 40 - cam % 40), 37, 41, HIGH - 37); }
    c.fillStyle = '#ffffff66'; c.fillRect(0, GROUND + 8, WIDE, 1); c.fillRect(Math.round(GOAL - 96 - cam), 37, 1, HIGH - 37);
    // the goal, seen from the side
    const net = shot === 'goal' && over > .55 ? Math.round(Math.sin(Math.min(1, (over - .55) * 3) * Math.PI) * 5) : 0, g = Math.round(GOAL - cam), shake = shot === 'post' && over > .5 && over < .8 ? Math.round(Math.sin(over * 60)) : 0;
    c.fillStyle = '#ffffff55'; for (let i = 0; i < 6; i++) c.fillRect(g + 3 + i * 5, GROUND - 48 + i * 2, 1, 48 - i * 2); for (let j = 0; j < 8; j++) c.fillRect(g + 2, GROUND - 46 + j * 6, 24 + j + net, 1);
    c.fillStyle = '#ffffff'; c.fillRect(g + shake, GROUND - 50, 3, 50); c.fillRect(g + shake, GROUND - 50, 18, 2);
    // the opposition: they come at the ball, and go to ground as it's lost or won
    let hop = 0;
    team.forEach((m, i) => {
      const gone = (x - m.x) / SPEED, tackle = i ? gone > -.32 : gone > 9, mine = m === stop, sx = m.x + clamp(-gone, 0, 1) * (i ? 26 : 8) + (gone > 0 ? Math.min(6, gone * 20) * -1 : 0) - cam;
      if (sx < -34 || sx > WIDE + 20) return;
      const art = i === 5 && tackle ? 'dive' : tackle || (mine && over > 0) ? 'slide' : !i || Math.floor(t * 9 + i) % 2 ? 'step' : 'run';
      put(c, art, sx, GROUND + (art === 'dive' ? -2 : 0), m.look, true);
      if (!mine && Math.abs(gone - .04) < .36) hop = Math.cos((gone - .04) / .36 * Math.PI / 2) * (i ? 24 : -7);
    });
    // the runner, then the ball
    if (shot === 'goal' && !stop && over > .75) hop = Math.abs(Math.sin((over - .75) * 7)) * 10; // celebrating
    const down = stop && over > .08, art = down ? 'slide' : over > 0 ? 'step' : hop > 3 || Math.floor(t * 11) % 2 ? 'run' : 'step', mx = x - (down ? 12 : 0) - cam;
    put(c, art, mx, GROUND - hop, ME, false);
    let bx = x + 24 + Math.abs(Math.sin(t * 11)) * 4, by = GROUND - 1 - hop * .9;
    if (over > 0 && stop) { const k = Math.min(1, over / .9); bx = last + 24 - ease(k) * 52; by = GROUND - 1 - Math.abs(Math.sin(k * Math.PI * 2)) * 12 * (1 - k); }
    if (over > 0 && !stop) {
      const k = Math.min(1, over / .5), from = last + 24;
      if (shot === 'goal') { bx = from + k * (GOAL + 16 - from); by = GROUND - 1 - Math.sin(k * Math.PI / 2) * 30 + (over > .5 ? Math.min(30, (over - .5) * 70) : 0); }
      else if (shot === 'post') { const back = clamp((over - .5) / .9, 0, 1); bx = from + k * (GOAL - 2 - from) - back * 52; by = GROUND - 1 - k * 48 + (back ? back * back * 48 - Math.sin(back * Math.PI) * 8 : 0); }
      else { const far = Math.min(1, over / .9); bx = from + far * (END + 14 - from); by = GROUND - 1 - Math.sin(far * Math.PI * .6) * 70; }
    }
    c.fillStyle = '#0a1024'; c.fillRect(Math.round(bx - cam) - 1, Math.round(by) - 6, 7, 7); c.fillStyle = '#ffffff'; c.fillRect(Math.round(bx - cam), Math.round(by) - 5, 5, 5);
  };
  return { length, draw, passed, over: t => t > there + (stop ? .1 : .5) };
}
