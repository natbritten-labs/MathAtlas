/** Games that are worth a number to one side: Conway's numbers, red-blue Hackenbush, and switches, which are too hot to be numbers. */

/** The number born earliest strictly between two others: zero, then the whole number nearest zero, then the fraction with the smallest power of two below. */
export function simplest(low: number, high: number): number {
  if (!(low < high)) throw new Error('nothing lies between');
  if (low < 0 && high > 0) return 0;
  if (high <= 0) { const v = simplest(-high, -low); return v === 0 ? 0 : -v; }
  for (let d = 1; d <= 2 ** 40; d *= 2) {
    const n = Math.floor(low * d) + 1;
    if (n / d < high) return n / d;
  }
  throw new Error('too fine a gap');
}

/** The day a number is born on: 0 on day 0, then ±1, then ±2 and ±1/2, and so on. */
export function birthday(x: number): number {
  let v = Math.abs(x);
  let day = Math.ceil(v);
  if (Number.isInteger(v)) return v;
  // Between two whole numbers, each halving of the gap takes a day.
  let lo = day - 1;
  let hi = day;
  v = Math.abs(x);
  for (;;) {
    const mid = (lo + hi) / 2;
    day++;
    if (v === mid) return day;
    if (day > 60) throw new Error('not a number with a finite birthday');
    if (v < mid) hi = mid; else lo = mid;
  }
}

/** All the numbers born by a day, in order. */
export function bornBy(day: number): number[] {
  let all = [0];
  for (let d = 1; d <= day; d++) all = [all[0] - 1, ...all.flatMap((v, i) => (i + 1 < all.length ? [v, (v + all[i + 1]) / 2] : [v])), all[all.length - 1] + 1];
  return all;
}

/** "−1¾" as −7/4 and so on. */
export function dyadic(x: number): string {
  let d = 1;
  while (!Number.isInteger(x * d) && d < 2 ** 40) d *= 2;
  const n = Math.abs(x * d);
  return `${x < 0 ? '−' : ''}${n}${d > 1 ? `/${d}` : ''}`;
}

export type Colour = 'blue' | 'red';
/** Edges join numbered points; point 0 is the ground. */
export interface Drawing { edges: readonly { from: number; to: number; colour: Colour }[] }

/** Which edges still hang from the ground when only those in the bit set are left. */
export function standing({ edges }: Drawing, set: number): number {
  const reached = new Set([0]);
  let kept = 0;
  for (let grew = true; grew;) {
    grew = false;
    edges.forEach((e, i) => {
      if (!((set >> i) & 1) || (kept >> i) & 1 || !(reached.has(e.from) || reached.has(e.to))) return;
      kept |= 1 << i;
      reached.add(e.from);
      reached.add(e.to);
      grew = true;
    });
  }
  return kept;
}

/** Values of red-blue Hackenbush positions, positive when they favour blue. In this game every position is a number. */
export function hackenbush(d: Drawing): (set: number) => number {
  const memo = new Map<number, number>();
  const value = (raw: number): number => {
    const set = standing(d, raw);
    const known = memo.get(set);
    if (known !== undefined) return known;
    let low = -Infinity;
    let high = Infinity;
    d.edges.forEach((e, i) => {
      if (!((set >> i) & 1)) return;
      const v = value(set & ~(1 << i));
      if (e.colour === 'blue') low = Math.max(low, v); else high = Math.min(high, v);
    });
    const v = low === -Infinity && high === Infinity ? 0 : simplest(low, high);
    memo.set(set, v);
    return v;
  };
  return value;
}

/** A stalk of edges read from the ground up: Berlekamp's sign rule in the form of steps of 1, then halves. */
export function stalk(colours: readonly Colour[]): number {
  if (colours.length === 0) return 0;
  let sum = 0;
  let step = 1;
  let turned = false;
  for (const c of colours) {
    if (c !== colours[0]) turned = true;
    if (turned) step /= 2;
    sum += c === 'blue' ? step : -step;
  }
  return sum;
}

/** Blue may take `blue` points or red may take it down to `red`; whoever moves decides. */
export interface Switch { blue: number; red: number }
export const temperature = (s: Switch): number => (s.blue - s.red) / 2;

/** The final score when both play a pile of switches as well as possible, found by trying everything. */
export function switchScore(list: readonly Switch[], blueMoves: boolean): number {
  const memo = new Map<number, number>();
  const go = (left: number, blue: boolean): number => {
    if (left === 0) return 0;
    const key = left * 2 + (blue ? 1 : 0);
    const known = memo.get(key);
    if (known !== undefined) return known;
    let best = blue ? -Infinity : Infinity;
    list.forEach((s, i) => {
      if (!((left >> i) & 1)) return;
      const v = (blue ? s.blue : s.red) + go(left & ~(1 << i), !blue);
      best = blue ? Math.max(best, v) : Math.min(best, v);
    });
    memo.set(key, best);
    return best;
  };
  return go(2 ** list.length - 1, blueMoves);
}
