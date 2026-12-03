import { describe, expect, it } from 'vitest';
import { randomInt, seededRng } from '@/lib/crypto/random';
import {
  EMPTY,
  MAX_DECODE_BITS,
  MAX_NUMERAL,
  ackermannCode,
  bigUnion,
  braceLength,
  braceString,
  compare,
  foundationWitness,
  fromAckermann,
  functionAsSet,
  isMember,
  isSubset,
  isTransitive,
  kuratowski,
  make,
  memberNotIn,
  nameOf,
  onBits,
  pairSet,
  parseBraces,
  powerSet,
  readFunction,
  replace,
  russellOver,
  separate,
  singleton,
  size,
  successor,
  union,
  unpairKuratowski,
  vonNeumann,
  vonNeumannValue,
  zermelo,
  zermeloValue,
  type PureSet,
} from '@/lib/set-theory/pure-sets';

const rng = seededRng(20261212);
const vn = vonNeumann;
const big = (n: number) => BigInt(n);

/** Every pure set with Ackermann code below `limit`. */
const universe = (limit: number) => Array.from({ length: limit }, (_, n) => fromAckermann(big(n))!);

describe('canonical pure sets', () => {
  it('ignores order and repeats, so equal sets are the same object', () => {
    const a = make([vn(2), vn(0), vn(2), EMPTY]);
    const b = make([vn(0), vn(2)]);
    expect(a).toBe(b);
    expect(a.key).toBe(b.key);
    expect(size(a)).toBe(2);
    expect(EMPTY.key).toBe('{}');
    expect(singleton(EMPTY).key).toBe('{{}}');
  });

  it('orders members by Ackermann code, and x ∈ y puts x first', () => {
    const all = universe(300);
    for (let t = 0; t < 2000; t++) {
      const i = randomInt(rng, all.length);
      const j = randomInt(rng, all.length);
      expect(Math.sign(compare(all[i], all[j]))).toBe(Math.sign(i - j));
    }
    for (const y of all) for (const x of y.members) expect(compare(x, y)).toBeLessThan(0);
  });

  it('has rank 0 for ∅ and one more than the largest member otherwise', () => {
    expect(EMPTY.rank).toBe(0);
    for (let n = 0; n <= 8; n++) expect(vn(n).rank).toBe(n);
    expect(zermelo(7).rank).toBe(7);
    expect(make([vn(1), zermelo(5)]).rank).toBe(6);
  });
});

describe('the set operations of the axioms', () => {
  it('pairs, unions and separates', () => {
    expect(pairSet(vn(1), vn(1))).toBe(singleton(vn(1)));
    expect(union(vn(2), make([vn(5)]))).toBe(make([vn(0), vn(1), vn(5)]));
    // ⋃{1, 3} = 0 ∪ 1 ∪ 2 = 3; and ⋃n = n − 1 for a von Neumann numeral n ≥ 1.
    expect(bigUnion(make([vn(1), vn(3)]))).toBe(vn(3));
    for (let n = 1; n <= 9; n++) expect(bigUnion(vn(n))).toBe(vn(n - 1));
    expect(bigUnion(EMPTY)).toBe(EMPTY);
    const evens = separate(vn(7), (x) => vonNeumannValue(x)! % 2 === 0);
    expect(evens).toBe(make([vn(0), vn(2), vn(4), vn(6)]));
    expect(separate(EMPTY, () => true)).toBe(EMPTY);
  });

  it('replaces, merging repeated images', () => {
    expect(replace(vn(3), singleton)).toBe(make([vn(1), singleton(vn(1)), singleton(vn(2))]));
    expect(replace(vn(5), () => EMPTY)).toBe(vn(1));
    expect(replace(vn(4), successor)).toBe(make([vn(1), vn(2), vn(3), vn(4)]));
  });

  it('builds power sets of 2ⁿ members, all of them subsets, and refuses large ones', () => {
    const pool = universe(64);
    for (const a of pool) {
      const p = powerSet(a)!;
      expect(size(p)).toBe(2 ** size(a));
      for (const s of p.members) expect(isSubset(s, a)).toBe(true);
      expect(isMember(EMPTY, p) && isMember(a, p)).toBe(true);
    }
    expect(powerSet(vn(10))!.members.length).toBe(1024);
    expect(powerSet(vn(11))).toBeNull();
    expect(powerSet(vn(3), 2)).toBeNull();
    expect(powerSet(EMPTY)).toBe(vn(1));
  });

  it('finds a member outside the other set', () => {
    expect(memberNotIn(vn(3), vn(2))).toBe(vn(2));
    expect(memberNotIn(vn(2), vn(3))).toBeNull();
  });

  it('obeys foundation: no pure set is a member of itself, and the witness is disjoint from its set', () => {
    for (const a of universe(1024)) {
      expect(isMember(a, a)).toBe(false);
      const w = foundationWitness(a);
      if (size(a) === 0) expect(w).toBeNull();
      else {
        expect(isMember(w!, a)).toBe(true);
        expect(w!.members.some((x) => isMember(x, a))).toBe(false);
      }
    }
  });

  it('reaches ∅ on every descending ∈-chain within rank steps', () => {
    const pool = universe(2048);
    for (let t = 0; t < 500; t++) {
      let x = pool[randomInt(rng, pool.length)];
      const start = x.rank;
      let steps = 0;
      while (size(x) > 0) {
        const next = x.members[randomInt(rng, size(x))];
        expect(next.rank).toBeLessThan(x.rank);
        x = next;
        steps++;
      }
      expect(x).toBe(EMPTY);
      expect(steps).toBeLessThanOrEqual(start);
    }
  });
});

describe('numerals', () => {
  it('von Neumann n has n members and is transitive', () => {
    for (let n = 0; n <= MAX_NUMERAL; n++) {
      expect(size(vn(n))).toBe(n);
      expect(isTransitive(vn(n))).toBe(true);
      expect(vonNeumannValue(vn(n))).toBe(n);
    }
    expect(isTransitive(make([singleton(vn(1))]))).toBe(false);
  });

  it('m < n iff m ∈ n iff m ⊂ n', () => {
    for (let m = 0; m <= 10; m++)
      for (let n = 0; n <= 10; n++) {
        const proper = isSubset(vn(m), vn(n)) && vn(m) !== vn(n);
        expect(isMember(vn(m), vn(n))).toBe(m < n);
        expect(proper).toBe(m < n);
      }
  });

  it('builds n + 1 = n ∪ {n}, and Zermelo’s n + 1 = {n}', () => {
    for (let n = 0; n < 10; n++) expect(vn(n + 1)).toBe(union(vn(n), singleton(vn(n))));
    for (let n = 0; n < 12; n++) {
      expect(zermelo(n + 1)).toBe(singleton(zermelo(n)));
      expect(zermeloValue(zermelo(n))).toBe(n);
      expect(size(zermelo(n))).toBe(n === 0 ? 0 : 1);
    }
    // 0, 1 and only those are numerals of both kinds; 2 differs.
    expect(vn(1)).toBe(zermelo(1));
    expect(vn(2)).not.toBe(zermelo(2));
    expect(zermeloValue(vn(2))).toBeNull();
    expect(vonNeumannValue(zermelo(2))).toBeNull();
    expect(() => vonNeumann(MAX_NUMERAL + 1)).toThrow(RangeError);
    expect(() => vonNeumann(-1)).toThrow(RangeError);
  });
});

describe('Kuratowski pairs', () => {
  const pool = universe(16);

  it('(a, b) = (c, d) iff a = c and b = d, on every pair of small sets', () => {
    const seen = new Map<PureSet, [number, number]>();
    for (let a = 0; a < pool.length; a++)
      for (let b = 0; b < pool.length; b++) {
        const p = kuratowski(pool[a], pool[b]);
        expect(seen.get(p)).toBeUndefined();
        seen.set(p, [a, b]);
      }
    expect(seen.size).toBe(pool.length ** 2);
    // Unordered pairs lose the order: {a, b} = {b, a}.
    expect(pairSet(pool[3], pool[5])).toBe(pairSet(pool[5], pool[3]));
  });

  it('reads a and b back off the pair, including a = b', () => {
    for (const a of pool)
      for (const b of pool) {
        const r = unpairKuratowski(kuratowski(a, b))!;
        expect(r.first).toBe(a);
        expect(r.second).toBe(b);
      }
    expect(kuratowski(vn(2), vn(2))).toBe(make([singleton(vn(2))]));
    // (0, 1) = {{0}, {0, 1}} = {1, 2}.
    expect(kuratowski(vn(0), vn(1))).toBe(make([vn(1), vn(2)]));
    expect(unpairKuratowski(EMPTY)).toBeNull();
    expect(unpairKuratowski(vn(3))).toBeNull();
    expect(unpairKuratowski(make([singleton(vn(1)), singleton(vn(2))]))).toBeNull();
    expect(unpairKuratowski(make([singleton(vn(3)), pairSet(vn(1), vn(2))]))).toBeNull();
  });

  it('writes a function as a set of pairs and reads it back', () => {
    expect(functionAsSet([])).toBe(EMPTY);
    for (let t = 0; t < 200; t++) {
      const n = randomInt(rng, 5);
      const m = 1 + randomInt(rng, 4);
      const f = Array.from({ length: n }, () => randomInt(rng, m));
      expect(readFunction(functionAsSet(f), n)).toEqual(f);
    }
    // {(0, 1), (0, 2)} is a relation but not a function.
    const notAFunction = make([kuratowski(vn(0), vn(1)), kuratowski(vn(0), vn(2))]);
    expect(readFunction(notAFunction, 1)).toBeNull();
    expect(readFunction(functionAsSet([1]), 2)).toBeNull();
    expect(readFunction(vn(2), 1)).toBeNull();
  });
});

describe('Ackermann coding', () => {
  it('is a bijection on 0 … 2¹⁰: decoding then encoding is the identity', () => {
    const seen = new Set<PureSet>();
    for (let n = 0; n <= 1024; n++) {
      const s = fromAckermann(big(n))!;
      expect(ackermannCode(s)).toBe(big(n));
      seen.add(s);
      // Bit i is set exactly when the set coded by i is a member.
      expect(onBits(big(n)).map((i) => fromAckermann(big(i)))).toEqual(s.members);
    }
    expect(seen.size).toBe(1025);
  });

  it('codes the von Neumann numerals as 0, 1, 3, 11, 2059, then 2059 + 2²⁰⁵⁹', () => {
    // 0 = ∅ ↦ 0; 1 = {0} ↦ 2⁰; 2 = {0, 1} ↦ 2⁰ + 2¹; 3 ↦ 2⁰ + 2¹ + 2³; 4 ↦ 1 + 2 + 8 + 2¹¹.
    expect([0, 1, 2, 3, 4].map((n) => ackermannCode(vn(n)))).toEqual([0, 1, 3, 11, 2059].map(big));
    expect(ackermannCode(vn(5))).toBe(big(2059) + big(2) ** big(2059));
    expect(ackermannCode(vn(6))).toBeNull();
    expect(ackermannCode(zermelo(3))).toBe(big(4));
  });

  it('refuses negative and over-long numbers', () => {
    expect(fromAckermann(big(-1))).toBeNull();
    expect(fromAckermann(big(2) ** big(MAX_DECODE_BITS))).toBeNull();
    expect(fromAckermann(big(2) ** big(MAX_DECODE_BITS - 1))).toBe(singleton(fromAckermann(big(MAX_DECODE_BITS - 1))!));
    expect(onBits(big(0))).toEqual([]);
  });
});

describe('writing and reading sets', () => {
  it('writes brace strings, with numerals by name when asked', () => {
    expect(braceString(EMPTY)).toBe('∅');
    expect(braceString(vn(2))).toBe('{∅, {∅}}');
    expect(braceString(vn(3), { numerals: true })).toBe('{0, 1, 2}');
    expect(nameOf(vn(3))).toBe('3');
    expect(nameOf(kuratowski(vn(1), vn(2)))).toBe('{{1}, {1, 2}}');
    expect(braceString(zermelo(2), { numerals: true })).toBe('{1}');
  });

  it('measures the brace string without building it', () => {
    for (const s of universe(400)) expect(braceLength(s)).toBe(braceString(s).length);
    // The von Neumann numeral n ≥ 1 takes 5·2ⁿ⁻¹ − 2 characters, from L(n + 1) = 2L(n) + 2 and L(1) = 3.
    for (let n = 1; n <= 12; n++) expect(braceString(vn(n)).length).toBe(5 * 2 ** (n - 1) - 2);
    expect(braceLength(vn(16))).toBe(5 * 2 ** 15 - 2);
  });

  it('parses typed sets, ignoring order and repeats', () => {
    const ok = (t: string) => {
      const r = parseBraces(t);
      if ('error' in r) throw new Error(`${t}: ${r.error}`);
      return r.set;
    };
    expect(ok('{0, 1}')).toBe(ok('{ {∅}, {}, 1, 0 }'));
    expect(ok('∅')).toBe(EMPTY);
    expect(ok('{}')).toBe(EMPTY);
    expect(ok('3')).toBe(vn(3));
    expect(ok('{{{}}}')).toBe(zermelo(2));
    for (const s of universe(300)) {
      expect(ok(braceString(s))).toBe(s);
      expect(ok(braceString(s, { numerals: true }))).toBe(s);
    }
    for (const bad of ['', '   ', '{', '{0,', '{0 1}', '}', '{a}', '{0}}', '{17}', '{0,,1}', '-1', '{'.repeat(300) + '}'.repeat(300)]) {
      expect('error' in parseBraces(bad)).toBe(true);
    }
    expect('error' in parseBraces('{'.repeat(1500) + '}'.repeat(1500))).toBe(true);
  });
});

describe('Russell over a drawn universe', () => {
  it('R = {x : x ∉ x} is never one of the objects, and y itself is always the witness', () => {
    for (let t = 0; t < 500; t++) {
      const n = randomInt(rng, 7);
      const inside = Array.from({ length: n }, () => Array.from({ length: n }, () => rng() < 0.5));
      const r = russellOver(inside);
      expect(r.equalTo).toEqual([]);
      for (const w of r.witnesses) expect(w.inR).not.toBe(w.inY);
      expect(r.members).toEqual(Array.from({ length: n }, (_, x) => x).filter((x) => !inside[x][x]));
    }
    expect(russellOver([])).toEqual({ members: [], witnesses: [], equalTo: [] });
  });
});
