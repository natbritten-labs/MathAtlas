import { describe, expect, it } from 'vitest';
import { FLOOR, heightOf, levelOf, placeOf, toStones } from '@/components/AbcConjecture/Room/place';
import { figuresOf, rockSaid, seaSaid, tagOf } from '@/components/AbcConjecture/Room/words';
import { HIT_COUNTS, QUALITY_THRESHOLDS } from '@/lib/abc/hit-counts';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { dryAbove, rockFrom, SEARCHED, survey, type Rock } from '@/lib/abc/tide';

const { hits, ordinary } = survey();
const all = [...hits, ...ordinary];
const name = ({ a, b, c }: Rock) => `${a}+${b}=${c}`;

/** The different primes of n by plain trial division, sharing nothing with the library */
function primesOf(n: bigint): bigint[] {
  const found: bigint[] = [];
  let left = n;
  for (let p = BigInt(2); p * p <= left && p < BigInt(70_000); p += BigInt(1)) {
    if (left % p !== BigInt(0)) continue;
    found.push(p);
    while (left % p === BigInt(0)) left /= p;
  }
  return left > BigInt(1) ? [...found, left] : found;
}
const commonFactor = (a: bigint, b: bigint): bigint => (b ? commonFactor(b, a % b) : a);
/** c compared with the product raised to the power top/bottom, in whole numbers only */
const beyond = (r: Rock, top: number, bottom: number) => r.c ** BigInt(bottom) > r.rad ** BigInt(top);

describe('the rocks above the sea', () => {
  it('are six with c up to 100 and 418 with c below 100,000', () => {
    const below = (n: number) => hits.filter(({ c }) => c < BigInt(n));
    expect(below(100).map(name).sort()).toEqual(['1+48=49', '1+63=64', '1+8=9', '1+80=81', '32+49=81', '5+27=32'].sort());
    expect(below(100_000)).toHaveLength(418);
  });

  it('agree with a search of every pair, which knows nothing of the quick one', () => {
    const N = 1500;
    const product = Array.from({ length: N + 1 }, (_, n) => (n ? Number(primesOf(BigInt(n)).reduce((m, p) => m * p, BigInt(1))) : 0));
    const slow: string[] = [];
    for (let c = 3; c <= N; c++) for (let a = 1; 2 * a < c; a++) {
      if (product[a] * product[c - a] * product[c] < c && commonFactor(BigInt(a), BigInt(c)) === BigInt(1)) slow.push(`${a}+${c - a}=${c}`);
    }
    expect(hits.filter(({ c }) => c <= BigInt(N)).map(name).sort()).toEqual(slow.sort());
  });

  it('are each there once, and hold the whole list from Leiden', () => {
    const names = new Set(all.map(name));
    expect(names.size).toBe(all.length);
    for (const r of RECORD_TRIPLES) expect(names.has(r.a < r.b ? `${r.a}+${r.b}=${r.c}` : `${r.b}+${r.a}=${r.c}`)).toBe(true);
  });

  it('are as many at each level as the published counts and the list say', () => {
    const published = HIT_COUNTS.find(({ exponent }) => 10 ** exponent === SEARCHED)!.counts;
    const larger = RECORD_TRIPLES.filter(({ c }) => c >= BigInt(SEARCHED)).length;
    QUALITY_THRESHOLDS.forEach((level, i) => expect(dryAbove(hits, level)).toBe(published[i] + larger));
  });

  it('are counted the same with whole numbers only, without a logarithm', () => {
    for (const hundredths of [100, 105, 110, 120, 130, 140, 150, 160, 162]) {
      expect(dryAbove(hits, hundredths / 100)).toBe(hits.filter((r) => beyond(r, hundredths, 100)).length);
    }
  });

  it('leave Reyssat’s rock as the last one', () => {
    expect(dryAbove(hits, 1.6272)).toBe(1);
    expect(dryAbove(hits, 1.63)).toBe(0);
    expect(name(hits[0])).toBe('2+6436341=6436343');
    expect(hits[0].quality).toBeCloseTo(1.6299, 4);
    expect(BigInt(3) ** BigInt(10) * BigInt(109)).toBe(hits[0].b);
    expect(BigInt(23) ** BigInt(5)).toBe(hits[0].c);
  });
});

describe('every rock', () => {
  it('is a sum of two numbers with no common factor, and a hit only if its product is smaller', () => {
    for (const r of all) {
      expect(r.a + r.b).toBe(r.c);
      expect(r.a <= r.b && commonFactor(r.a, r.b) === BigInt(1)).toBe(true);
    }
    expect(hits.every((r) => r.rad < r.c && r.quality > 1)).toBe(true);
    expect(ordinary.every((r) => r.rad > r.c && r.quality < 1)).toBe(true);
  });

  it('has the product that trial division finds', () => {
    // The enormous ones are compared with the factors printed in the list, in records.test.ts
    const some = [...hits.filter(({ c }) => c < BigInt(10) ** BigInt(9)), ...ordinary].filter((_, i) => i % 3 === 0);
    for (const r of some) {
      expect(r.rad).toBe([...new Set([r.a, r.b, r.c].flatMap(primesOf))].reduce((m, p) => m * p, BigInt(1)));
      expect(r.quality).toBeCloseTo(Math.log(Number(r.c)) / Math.log(Number(r.rad)), 9);
    }
  });

  it('stands as high as its quality, and as far out as the size of its sum', () => {
    const stones = toStones(hits);
    stones.forEach((s, i) => {
      expect(levelOf(s.tip)).toBeCloseTo(hits[i].quality, 12);
      expect(s.wide).toBeGreaterThan(0);
    });
    const [nine, tenfold] = [9, 90].map((c) => placeOf({ reach: Math.log10(c), bearing: 0.5 }).z);
    expect(nine - tenfold).toBeCloseTo(placeOf({ reach: 0, bearing: 0.5 }).z - placeOf({ reach: 1, bearing: 0.5 }).z, 9);
    for (const r of all) expect(r.bearing > 0 && r.bearing < 1).toBe(true);
    expect(Math.min(...ordinary.map(({ quality }) => heightOf(quality)))).toBeGreaterThan(FLOOR);
  });
});

describe('a visitor’s own sum', () => {
  it('makes the same rock whichever number comes first', () => {
    const made = rockFrom(BigInt(125), BigInt(3));
    expect(made && 'rock' in made && name(made.rock)).toBe('3+125=128');
    expect(made && 'rock' in made && made.rock.rad).toBe(BigInt(30));
    expect(made && 'rock' in made && made.rock.quality).toBeCloseTo(Math.log(128) / Math.log(30), 12);
  });

  it('names a shared factor, and puts 1 + 1 = 2 exactly at sea level', () => {
    expect(rockFrom(BigInt(12), BigInt(18))).toEqual({ shared: BigInt(6) });
    const two = rockFrom(BigInt(1), BigInt(1));
    expect(two && 'rock' in two && two.rock.quality).toBe(1);
  });
});

describe('the words', () => {
  const find = (c: number, a: number) => all.find((r) => r.c === BigInt(c) && r.a === BigInt(a))!;
  it('name the numbers of a rock', () => {
    expect(tagOf(hits[0])).toBe('2 + 3¹⁰ × 109 = 23⁵');
    expect(figuresOf(hits[0])).toBe('2 + 6,436,341 = 6,436,343');
    expect(rockSaid(find(9, 1), 1, 'drawn').replace(/\u00a0/g, ' ')).toContain('2 × 3 = 6');
    expect(rockSaid(find(9, 4), 1, 'drawn').replace(/\u00a0/g, ' ')).toContain('2 × 3 × 5 = 30');
  });
  it('never call the conjecture proved by the picture', () => {
    expect(seaSaid(1, 1498)).toContain('this is proved');
    expect(seaSaid(1.2, 332)).toContain('If the conjecture is right');
  });
});
