// The games, in the order they appear on the home page. To add one, copy _template.js, import it and list it here.
import banker from './banker.js';
import hatTrick from './hat-trick.js';
import higherLower from './higher-lower.js';
import soloRun from './solo-run.js';
import sixDegrees from './six-degrees.js';
import hiddenGems from './hidden-gems.js';
import { dayKey } from '../lib.js';

const SOLO = '2026-12-30'; // the day Higher or lower becomes a solo run of twenty calls. Results from before then stay as they were.

export default [banker, hatTrick, dayKey(new Date()) >= SOLO ? soloRun : higherLower, sixDegrees, hiddenGems];
