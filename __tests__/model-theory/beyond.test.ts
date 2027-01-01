import { describe, expect, it } from 'vitest';
import { hang, strandOf, TALL, WIDE } from '@/components/ModelTheory/Room/veil';
import { OPENING, placeSaid, QUESTIONS } from '@/components/ModelTheory/Room/words';
import { chainBetween, chainOf, chainPlace, compareChains, comparePlaces, drawnChains, isPrime, meets, nameOf, PLACES, sameChain, type Chain, type Place } from '@/lib/model-theory/beyond';

const drawn = drawnChains(6);
/** The value of a named number when c is an ordinary number, in whole numbers only */
const valueAt = ({ chain, step }: Place, c: bigint) => (chain ? (c ** BigInt(chain.power) * BigInt(chain.top)) / BigInt(chain.bottom) : BigInt(0)) + BigInt(step);
const sign = (n: bigint | number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
// Large, and with different remainders
const LARGE = [BigInt(10) ** BigInt(60), BigInt(7) ** BigInt(71) + BigInt(1), BigInt(2) ** BigInt(199) - BigInt(1)];
const first = (chain: Chain): Place => ({ chain, step: 0 });

describe('the order of the named numbers', () => {
  const places: Place[] = [null, ...drawn].flatMap((chain) => (chain ? [-600, -1, 0, 1, 600] : [0, 1, 17, 1e9]).map((step) => ({ chain, step })));
  it('is the order they have when c is a very large ordinary number', () => {
    const wrong: string[] = [];
    for (const c of LARGE) {
      const values = places.map((p) => valueAt(p, c));
      places.forEach((a, i) => places.forEach((b, j) => { if (sign(comparePlaces(a, b)) !== sign(values[i] - values[j])) wrong.push(`${nameOf(a)} and ${nameOf(b)}`); }));
    }
    expect(wrong).toEqual([]);
  });
  it('agrees with c − 1 < c < c + 1 < 2c < c × c, and half of c below c', () => {
    const names = [PLACES.half, { chain: PLACES.c.chain, step: -1 }, PLACES.c, PLACES.next, { chain: PLACES.double.chain, step: -1 }, PLACES.double, PLACES.square];
    names.slice(1).forEach((p, i) => expect(comparePlaces(names[i], p)).toBeLessThan(0));
  });
  it('makes twice the half of c either c or c − 1, and both happen', () => {
    const left = LARGE.map((c) => c - BigInt(2) * valueAt(PLACES.half, c));
    expect(new Set(left)).toEqual(new Set([BigInt(0), BigInt(1)]));
  });
});

describe('a chain between two others', () => {
  const all: (Chain | null)[] = [null, ...drawn];
  it('lies strictly between them, and the distance to both grows without limit as c grows', () => {
    const wrong: string[] = [];
    const small = BigInt(10) ** BigInt(12), large = BigInt(10) ** BigInt(24);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
      const mid = chainBetween(b, a)!;
      const gaps = (c: bigint) => [valueAt(first(mid), c) - (a ? valueAt(first(a), c) : BigInt(0)), valueAt(first(b!), c) - valueAt(first(mid), c)];
      const [near, far] = [gaps(small), gaps(large)];
      // Two fractions differ by at least one over the product of their denominators, so the gap grows at least like c
      if (!near.every((g) => g > BigInt(1e6)) || !far.every((g, k) => g > near[k] * BigInt(10) ** BigInt(11))) wrong.push(`${a && nameOf(first(a))}, ${nameOf(first(mid))}, ${nameOf(first(b!))}`);
    }));
    expect(wrong).toEqual([]);
  });
  it('can be found again and again', () => {
    let [low, high]: Chain[] = [chainOf(1), chainOf(2)];
    for (let i = 0; i < 40; i++) {
      const mid = chainBetween(low, high)!;
      expect(compareChains(low, mid)).toBeLessThan(0);
      expect(compareChains(mid, high)).toBeLessThan(0);
      if (i % 3) low = mid; else high = mid;
    }
  });
  it('does not exist between a chain and itself', () => expect(chainBetween(chainOf(3, 2), chainOf(3, 2))).toBeNull());
});

describe('the drawn chains', () => {
  it('are different fractions in lowest terms, in order', () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    expect(drawn).toHaveLength(63 + 15);
    expect(drawn.every(({ top, bottom }) => gcd(top, bottom) === 1)).toBe(true);
    drawn.slice(1).forEach((chain, i) => expect(compareChains(drawn[i], chain)).toBeLessThan(0));
    expect(sameChain(drawn[31], chainOf(1))).toBe(true);
  });
  it('hang in the order of their numbers, with every pair right', () => {
    const places = drawn.map((chain) => chainPlace(chain).across);
    drawn.forEach((a, i) => drawn.forEach((b, j) => expect(sign(places[i] - places[j])).toBe(sign(compareChains(a, b)))));
    for (const a of places) { expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(1); }
  });
  it.each([['wide', WIDE], ['tall', TALL]])('never cross, seen from the resting place, when the picture is %s', (_, fan) => {
    // Where each chain is when it passes a given bearing: a later chain is higher there
    const strands = drawn.map((chain) => strandOf(chain, fan));
    const curves = strands.map((s) => Array.from({ length: 4001 }, (_, k) => {
      const p = hang(s, ((k - 2000) / 200) * s.far / 2.5);
      return { right: Math.atan2(p.x, -p.z), up: p.y / Math.hypot(p.x, p.z) };
    }));
    const heightAt = (i: number, right: number) => {
      const c = curves[i], k = c.findIndex((p) => p.right >= right);
      const [a, b] = [c[k - 1], c[k]];
      return a.up + ((b.up - a.up) * (right - a.right)) / (b.right - a.right);
    };
    for (const c of curves) c.slice(1).forEach((p, k) => expect(p.right).toBeGreaterThan(c[k].right)); // numbers grow from left to right
    for (const right of fan === WIDE ? [-28, -20, -10, 0, 9, 15] : [-13, -7, 0, 5, 9]) {
      const heights = drawn.map((_, i) => heightAt(i, (right * Math.PI) / 180));
      heights.slice(1).forEach((h, i) => expect(h).toBeGreaterThan(heights[i]));
    }
  });
});

describe('the demands', () => {
  it('are met by the lantern shown, and by none before it', () => {
    for (const n of [1, 2, 3, 10, 1000]) {
      const meetsAll = (x: number) => Array.from({ length: n }, (_, k) => k).every((k) => x > k);
      expect(meetsAll(meets(n))).toBe(true);
      expect(meetsAll(meets(n) - 1)).toBe(false);
    }
  });
});

describe('the statements', () => {
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);
  const sieve = (() => { const s = new Uint8Array(40_001).fill(1); s[0] = s[1] = 0; for (let p = 2; p * p < s.length; p++) if (s[p]) for (let m = p * p; m < s.length; m += p) s[m] = 0; return s; })();
  it('know a prime when they see one', () => expect(upTo(40_001).filter((n) => isPrime(n) !== Boolean(sieve[n]))).toEqual([]));
  it('about primes hold for every ordinary number up to 20,000', () => {
    const next = new Int32Array(40_002);
    let last = Infinity;
    for (let n = 40_000; n >= 0; n--) { next[n] = last === Infinity ? 1e9 : last; if (sieve[n]) last = n; }
    expect(upTo(20_001).filter((n) => n > 1 && !(next[n] > n && next[n] < 2 * n))).toEqual([]);
  });
  it('about four squares and halves hold for every ordinary number up to 5,000', () => {
    const two = new Uint8Array(5001), four = new Uint8Array(5001);
    for (let a = 0; a * a <= 5000; a++) for (let b = 0; a * a + b * b <= 5000; b++) two[a * a + b * b] = 1;
    for (let a = 0; a <= 5000; a++) if (two[a]) for (let b = 0; a + b <= 5000; b++) if (two[b]) four[a + b] = 1;
    expect(upTo(5001).filter((n) => !four[n])).toEqual([]);
    expect(upTo(5001).filter((n) => { const h = Math.floor(n / 2); return n !== 2 * h && n !== 2 * h + 1; })).toEqual([]);
  });
  it('say that only the last one fails beyond, and that the language cannot make it', () => {
    expect(QUESTIONS.filter((q) => /false/.test(q.beyond))).toEqual([QUESTIONS[QUESTIONS.length - 1]]);
    expect(QUESTIONS[QUESTIONS.length - 1].beyond).toMatch(/no sentence that says this/);
  });
});

describe('the words', () => {
  it('give each number its name', () => {
    expect([{ chain: null, step: 17 }, { chain: chainOf(1), step: 3 }, { chain: chainOf(2), step: -1 }, PLACES.square, { chain: chainOf(3, 2), step: 0 }].map(nameOf)).toEqual(['17', 'c + 3', '2c − 1', 'c²', '3c/2']);
  });
  it('do not claim to know whether c is even', () => {
    expect(placeSaid(PLACES.half)).toMatch(/depends on the world/);
    for (const chain of drawn) for (const step of [0, 1, 2]) if (!sameChain(chain, PLACES.half.chain)) expect(placeSaid({ chain, step })).not.toMatch(/\b(even|odd|prime)\b/);
  });
  it('leave time to read each line of the opening', () => {
    OPENING.slice(1).forEach(([at], i) => expect((at - OPENING[i][0]) * 6).toBeGreaterThan(OPENING[i][1].split(' ').length));
  });
});
