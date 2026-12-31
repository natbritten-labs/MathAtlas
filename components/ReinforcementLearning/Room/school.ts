import { mulberry32 } from '@/lib/rl/random';
import { Air, copyTable, countGains, flyWith, Pupil, randomStart, START_HEIGHT, type Flight, type Moment, type Table } from '@/lib/rl/soaring';
import { LESSONS } from './words';

/** The air over this valley, and the chances of this pupil's practice. The same numbers give the same flights again. */
export const VALLEY = 2198;
const PUPIL = 20;

/** Practice flights that leave a ribbon: the first ones, and then a few after so many flights */
const FIRST = 5;
const DRAWN = [0, 1, 2, 3, 4, 10, 17, 24, 40, 80, 150, 300, 700, 1500, 2700];

/** All the practice, a little in every picture so that nothing stalls. A drawn flight sets out less than `across` metres from the middle, where it can be seen. */
export function createSchool(across: number) {
  const pupil = new Pupil(new Air(VALLEY), PUPIL);
  const starts = mulberry32(PUPIL + 1000);
  const tables: Table[] = [];
  const gained: number[] = [];
  const drawn: Moment[][] = [];
  const flight = () => {
    const start = randomStart(starts);
    if (pupil.flights < DRAWN[drawn.length] || Math.abs(start.x) > across || drawn.length === DRAWN.length) { pupil.practise(start); return; }
    const moments: Moment[] = [{ ...start, z: START_HEIGHT, bank: 0 }];
    pupil.practise(start, (m) => moments.push(m));
    drawn.push(moments);
  };
  return {
    tables, gained, drawn, first: FIRST, count: DRAWN.length,
    get ready() { return gained.length === LESSONS.length; },
    /** Practise for about this many milliseconds */
    work(budget: number) {
      const until = performance.now() + budget;
      while (performance.now() < until && gained.length < LESSONS.length) {
        if (tables.length < LESSONS.length) {
          if (pupil.flights === LESSONS[tables.length]) tables.push(copyTable(pupil.q));
          else flight();
        } else gained.push(countGains(tables[gained.length], pupil.air, 100, 77));
      }
    },
  };
}

/**
 * One of the good flights of a finished learner, to watch from close by. It is looked for among flights from random places:
 * it should meet rising air soon, climb all the way, and do so where the picture has room for it.
 */
export function goodFlight(q: Table, air: Air): { start: { x: number; y: number; heading: number }; seed: number } {
  const rng = mulberry32(4);
  let best = { start: randomStart(rng), seed: 0 };
  let least = Infinity;
  for (let seed = 0; seed < 160; seed++) {
    const start = randomStart(rng, 600, 500);
    const heights: number[] = [];
    const f: Flight = flyWith(q, air, start, mulberry32(seed), (m) => heights.push(m.z));
    const low = Math.min(...heights);
    const meets = heights.findIndex((z, i) => i > 0 && z - heights[i - 1] > 0.3) / 4;
    const bad = Math.abs(f.x / (2600 + f.y)) * 40 + Math.abs(meets - 14) * 0.35 + (START_HEIGHT - low) * 0.05 + f.time * 0.012 + (f.over === 'top' ? 0 : 50);
    if (bad < least) { least = bad; best = { start, seed }; }
  }
  return best;
}
