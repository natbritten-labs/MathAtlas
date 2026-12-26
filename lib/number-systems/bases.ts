/** Writing whole numbers, and points of the plane, in unusual bases. Digits are listed from the highest place down. */
export type BaseId = 'ten' | 'two' | 'minustwo' | 'minusten' | 'balanced' | 'factorial' | 'golden' | 'twindragon';
export interface Digits {
  /** Highest place first; `places` says which place each digit stands in. */
  digits: number[];
  places: number[];
}
export type Gauss = readonly [number, number];
const pack = (low: number[], start = 0): Digits => {
  const digits = low.length ? low.slice().reverse() : [0];
  return { digits, places: digits.map((_, i) => digits.length - 1 - i + start) };
};
function inBase(n: number, base: number): Digits {
  const low: number[] = [];
  const b = Math.abs(base);
  for (let v = n; v !== 0;) {
    const d = ((v % b) + b) % b;
    low.push(d);
    v = (v - d) / base;
  }
  return pack(low);
}
function inFactorials(n: number): Digits {
  const low: number[] = [];
  for (let v = n, k = 2; v > 0; k++) {
    low.push(v % k);
    v = Math.floor(v / k);
  }
  return pack(low, 1);
}
function inBalanced(n: number): Digits {
  const low: number[] = [];
  for (let v = n; v !== 0;) {
    let d = ((v % 3) + 3) % 3;
    if (d === 2) d = -1;
    low.push(d);
    v = (v - d) / 3;
  }
  return pack(low);
}

/** a + bφ with whole a and b; the sign is found exactly. */
type Gold = readonly [bigint, bigint];
const [B0, B1, B2, B5] = [0, 1, 2, 5].map((v) => BigInt(v));
export function goldSign([a, b]: Gold): number {
  // a + bφ = ((2a + b) + b√5) / 2
  const u = B2 * a + b;
  if (u === B0 && b === B0) return 0;
  if (u >= B0 && b >= B0) return 1;
  if (u <= B0 && b <= B0) return -1;
  const larger = u * u > B5 * b * b;
  return (u > B0) === larger ? 1 : -1;
}
/** φ to any whole power, as a + bφ. */
export function goldPower(k: number): Gold {
  let p: Gold = [B1, B0];
  for (let i = 0; i < Math.abs(k); i++) p = k > 0 ? [p[1], p[0] + p[1]] : [p[1] - p[0], p[0]];
  return p;
}
function inGold(n: number): Digits {
  if (n === 0) return { digits: [0], places: [0] };
  let left: Gold = [BigInt(n), B0];
  let k = 0;
  const minus = (x: Gold, y: Gold): Gold => [x[0] - y[0], x[1] - y[1]];
  while (goldSign(minus(left, goldPower(k + 1))) >= 0) k++;
  const top = k;
  const ones = new Set<number>();
  for (; goldSign(left) > 0 && k > -80; k--) {
    const rest = minus(left, goldPower(k));
    if (goldSign(rest) >= 0) { ones.add(k); left = rest; }
  }
  const bottom = Math.min(0, ...ones);
  const places = Array.from({ length: top - bottom + 1 }, (_, i) => top - i);
  return { digits: places.map((p) => (ones.has(p) ? 1 : 0)), places };
}

/** A Gaussian integer in base i − 1, with digits 0 and 1 only. */
export function inTwindragon([x, y]: Gauss): Digits {
  const low: number[] = [];
  let [a, b] = [x, y];
  while (a !== 0 || b !== 0) {
    const d = Math.abs(a + b) % 2;
    low.push(d);
    a -= d;
    // (a + bi) / (i − 1) = ((b − a) − (a + b)i) / 2
    [a, b] = [(b - a) / 2, 0 - (a + b) / 2];
  }
  return pack(low);
}
export const LIMIT = 999_999;
export const NEGATIVES: Record<BaseId, boolean> = { ten: false, two: false, minustwo: true, minusten: true, balanced: true, factorial: false, golden: false, twindragon: true };
export function write(id: BaseId, n: number): Digits {
  switch (id) {
    case 'ten': return inBase(n, 10);
    case 'two': return inBase(n, 2);
    case 'minustwo': return inBase(n, -2);
    case 'minusten': return inBase(n, -10);
    case 'balanced': return inBalanced(n);
    case 'factorial': return inFactorials(n);
    case 'golden': return inGold(n);
    case 'twindragon': return inTwindragon([n, 0]);
  }
}
const factorial = (k: number): number => (k < 2 ? 1 : k * factorial(k - 1));
/** What one unit in a place is worth, as a point of the plane. */
export function worth(id: BaseId, place: number): Gauss {
  switch (id) {
    case 'ten': return [10 ** place, 0];
    case 'two': return [2 ** place, 0];
    case 'minustwo': return [(-2) ** place, 0];
    case 'minusten': return [(-10) ** place, 0];
    case 'balanced': return [3 ** place, 0];
    case 'factorial': return [factorial(place), 0];
    case 'golden': return [((1 + Math.sqrt(5)) / 2) ** place, 0];
    case 'twindragon': return dragonPower(place);
  }
}
/** (i − 1) to a whole power, exactly. */
export function dragonPower(k: number): Gauss {
  let [a, b] = [1, 0];
  for (let i = 0; i < k; i++) [a, b] = [0 - a - b, a - b];
  return [a, b];
}
export const readBack = (id: BaseId, d: Digits): Gauss => d.digits.reduce<Gauss>((s, v, i) => { const w = worth(id, d.places[i]); return [s[0] + v * w[0], s[1] + v * w[1]]; }, [0, 0]);
/** The point whose base i − 1 digits are the binary digits of n. */
export function dragonPoint(n: number): Gauss {
  let [x, y, a, b] = [0, 0, 1, 0];
  for (let v = n; v > 0; v = Math.floor(v / 2)) {
    if (v % 2) { x += a; y += b; }
    [a, b] = [0 - a - b, a - b];
  }
  return [x, y];
}
/** The number whose binary digits are the base i − 1 digits of a point. */
export const dragonIndex = (p: Gauss): number => inTwindragon(p).digits.reduce((s, d) => 2 * s + d, 0);

/** Which pans to use to weigh n with weights 1, 3, 9, 27 …: 1 with the other weights, −1 beside the load, 0 unused. */
export const weigh = (n: number, count: number): number[] => {
  const d = inBalanced(n).digits.reverse();
  return Array.from({ length: count }, (_, i) => d[i] ?? 0);
};
