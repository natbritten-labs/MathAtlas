/**
 * The equation x^n − x + t = 0 as a dance. Its n solutions stand on a floor, the plane of complex numbers, and the one
 * number t is led along loops that start and end at 0. The solutions are followed from step to step, never looked up,
 * so who ends up where comes out of the motion itself.
 */
import { abs, add, cx, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { arrival, carry, family, spell, stubborn, wordPath, type Coefs, type Nest } from './monodromy';

/** Sizes of the circles of t, as multiples of the distance from 0 to the place they go round */
export const SIZES = { small: 0.8, middle: 1.3, wide: 1.85 } as const;
const STEPS = 240;
/** How near two solutions may be led to each other by hand */
const CLOSEST = 0.3;

/** Where the solutions stand for t = 0: one in the middle and the others on a circle of radius 1. Exact, as x^n − x = x(x^(n−1) − 1). */
export const places = (n: number): Complex[] => [cx(0), ...Array.from({ length: n - 1 }, (_, k) => polar(1, (2 * Math.PI * k) / (n - 1)))];

/** One circle of t through 0, once round the k-th place where two solutions meet and round no other */
export function circleRound(n: number, k: number, size: number): Complex[] {
  const middle = scale(family(n).meetings[k], size);
  return Array.from({ length: STEPS + 1 }, (_, i) => (i % STEPS ? sub(middle, mul(middle, polar(1, (2 * Math.PI * i) / STEPS))) : cx(0)));
}

/** How deep loops have to be nested before all n solutions are bound to come home. With five that never happens. */
export const DEEP_ENOUGH: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: Infinity };

/** What the single circles do: the middle solution trades places with one of the others */
export const swaps = (n: number): number[][] => family(n).basic;

/** Loops nested `depth` deep that still leave somebody away from home or, where there are none, two of the next best */
export function nestFor(n: number, depth: number): Nest {
  const found = stubborn(depth, swaps(n));
  if (found) return found;
  const a = nestFor(n, depth - 1);
  return { a, b: 'k' in a ? a : { a: a.b, b: a.a } };
}

/** The value of t for which x is a solution */
export const numberFor = (n: number, x: Complex): Complex => sub(x, powInt(x, n));

/** Moves t out of the small discs in which two solutions come closer together than `CLOSEST` */
export function keepOff(n: number, t: Complex): Complex {
  for (const m of family(n).meetings) {
    // Near a meeting t differs by half the second derivative times the square of half the gap.
    const bend = (n * (n - 1) / 2) * Math.pow(1 / n, (n - 2) / (n - 1));
    const room = bend * (CLOSEST / 2) ** 2;
    const away = sub(t, m);
    const far = abs(away);
    if (far < room) return add(m, far > 1e-9 ? scale(away, room / far) : scale(m, -room / abs(m)));
  }
  return t;
}

/** The solutions, led by t */
export class Dance {
  t: Complex = cx(0);
  roots: Complex[];
  readonly home: Complex[];
  private readonly at: (t: Complex) => Coefs;
  constructor(readonly n: number) {
    this.home = places(n);
    this.roots = this.home.slice();
    this.at = family(n).at;
  }
  /** Lead t straight to a new value. False, and nobody has moved, if two solutions would meet on the way. */
  lead(to: Complex): boolean {
    const next = carry(this.at(this.t), this.at(to), this.roots);
    if (!next) return false;
    this.roots = next;
    this.t = to;
    return true;
  }
  /** order[i] = j: solution i stands where solution j began. Null while they are between places. */
  order(): number[] | null { return abs(this.t) < 1e-9 ? arrival(this.home, this.roots) : null; }
}

/** A path of t and the moment at which it reaches each of its points */
export interface Phrase { path: Complex[]; when: number[]; seconds: number }

const paces = new Map<string, number[]>();
/** How far the fastest solution goes in each step of a circle */
function pace(n: number, k: number, size: number): number[] {
  const key = `${n} ${k} ${size}`;
  const known = paces.get(key);
  if (known) return known;
  const dance = new Dance(n);
  const steps = circleRound(n, k, size).slice(1).map((t) => {
    const before = dance.roots;
    dance.lead(t);
    return Math.max(...dance.roots.map((z, i) => abs(sub(z, before[i]))));
  });
  paces.set(key, steps);
  return steps;
}

/** Loops danced one after the other: an even pace, a gentle start and end, and a short breath between two loops */
export function phrase(n: number, nest: Nest, size: number, seconds: number): Phrase {
  const word = spell(nest);
  const circles = swaps(n).map((_, k) => circleRound(n, k, size));
  const path = wordPath(word, circles);
  const when = [0];
  word.forEach(({ k, back }, w) => {
    const steps = back ? pace(n, k, size).slice().reverse() : pace(n, k, size);
    const length = steps.reduce((a, b) => a + b, 0);
    let gone = 0;
    for (const step of steps) {
      gone += step;
      const [into, left] = [(gone - step / 2) / length, (length - gone + step / 2) / length];
      const breath = (x: number, low: number) => low + (1 - low) * Math.min(1, x / 0.16);
      const speed = breath(into, w ? 0.3 : 0.1) * breath(left, w < word.length - 1 ? 0.3 : 0.1);
      when.push(when[when.length - 1] + step / speed);
    }
  });
  const scaleTo = seconds / when[when.length - 1];
  return { path, when: when.map((v) => v * scaleTo), seconds };
}
