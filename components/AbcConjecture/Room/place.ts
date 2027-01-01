import type { Rock } from '@/lib/abc/tide';

/** One step of quality, in the units of the picture. The sea at quality 1 lies at height 0. */
export const STEP = 5.2;
export const heightOf = (quality: number) => (quality - 1) * STEP;
export const levelOf = (height: number) => 1 + height / STEP;
/** The sea floor. No rock drawn is as low as this. */
export const FLOOR = heightOf(0.2);
/** One power of ten in c, in the same units */
const TEN = 6.5;
/** The sea opens like a fan, so that the rocks far out still reach across the picture */
const spread = (out: number) => 3.2 + 1.75 * out;
export const placeOf = ({ reach, bearing }: Pick<Rock, 'reach' | 'bearing'>) => ({ x: (bearing - 0.5) * spread(reach * TEN), z: -reach * TEN });

/** Something between 0 and 1 that depends on the numbers of a sum alone, for the shape of its rock */
function chance(rock: Rock, salt: number) {
  let h = 2166136261 ^ salt;
  for (const digit of `${rock.a}+${rock.c}`) h = Math.imul(h ^ digit.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export interface Stone {
  rock: Rock;
  x: number;
  z: number;
  /** Height of its tip: exactly its quality */
  tip: number;
  /** Half its width, a little under the tip */
  wide: number;
  /** How soon below the tip it reaches that width: small for a flat top, large for a needle */
  sharp: number;
  seed: number;
  /** How much grass grows on top, 0 for none */
  grass: number;
  /** When the sea last closed over it, in seconds */
  sunk: number;
}

/** Turn rocks into stones. Widths are scenery: wider for taller ones, and never so wide that two neighbours grow together. */
export function toStones(rocks: readonly Rock[], among: readonly Stone[] = []): Stone[] {
  const stones = rocks.map((rock): Stone => {
    const [one, two, three, four] = [1, 2, 3, 4].map((salt) => chance(rock, salt));
    const tip = heightOf(rock.quality);
    const out = Math.max(0, -placeOf(rock).z - 42);
    const tall = tip > 0 ? 0.06 + 0.115 * Math.pow(tip, 0.8) : 0.11 + 0.10 * two;
    const needle = Math.pow(one, 1.3);
    return {
      rock, ...placeOf(rock), tip, seed: four, sunk: -99,
      wide: tall * (0.72 + 0.62 * two) * (1 - 0.35 * needle) * (1 + 0.012 * out),
      sharp: 0.05 + 0.75 * needle * Math.min(1, Math.max(tip, 0.4)),
      grass: tip > 0.6 && needle < 0.3 && three > 0.35 ? three : 0,
    };
  });
  // Neighbours are looked up in squares of the map
  const SIDE = 1.5;
  const map = new Map<string, Stone[]>();
  for (const s of [...stones, ...among]) {
    const key = `${Math.floor(s.x / SIDE)},${Math.floor(s.z / SIDE)}`;
    const there = map.get(key);
    if (there) there.push(s);
    else map.set(key, [s]);
  }
  for (const s of stones) {
    const [i, j] = [Math.floor(s.x / SIDE), Math.floor(s.z / SIDE)];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const o of map.get(`${i + di},${j + dj}`) ?? []) {
      if (o === s) continue;
      // The taller of two neighbours keeps more of the room between them
      const share = o.tip > s.tip ? 0.34 : 0.56;
      s.wide = Math.min(s.wide, Math.max(0.035, Math.hypot(o.x - s.x, o.z - s.z) * share));
    }
  }
  return stones;
}
