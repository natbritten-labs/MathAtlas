import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/algorithms/core/random';
import { HashTable, collidingKeys, TOMBSTONE } from '@/lib/data-structures/hash-table';
import { birthdayCollisionProbability, birthdayHalf, chainingExpected, linearProbingExact, linearProbingExpected, mix32, stringHash } from '@/lib/data-structures/hashing';
import { accountingFee, boundaryWorkload, growthSummary, runPushPop, simulatePushes } from '@/lib/data-structures/dynamic-array';
import { brent, cycleByMemory, deleteAt, floyd, insertAt, insertCost, listValues, makeList, reverse, rhoShape } from '@/lib/data-structures/linked-list';
import { RingBuffer, edit, matchBrackets, redo, startHistory, undo } from '@/lib/data-structures/stacks-queues';
import { addressOf, fieldScanMisses, strideMisses } from '@/lib/data-structures/memory';

const words = (n: number, seed: number) => {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => Math.floor(rng() * n * 2).toString(36));
};

describe('hashing', () => {
  it('computes the known hashes', () => {
    // Java's "hello".hashCode() is 99162322.
    expect(stringHash('poly31', 'hello')).toBe(99162322);
    expect(stringHash('sum', 'ab')).toBe(97 + 98);
    // FNV-1a of the empty string is the offset basis; of "a" it is 0xe40c292c.
    expect(stringHash('fnv1a', '')).toBe(0x811c9dc5);
    expect(stringHash('fnv1a', 'a')).toBe(0xe40c292c);
  });

  it('mix32 is a bijection on a sample (no collisions among 50,000 inputs)', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 50_000; i++) seen.add(mix32(i));
    expect(seen.size).toBe(50_000);
  });

  it('gives the birthday numbers', () => {
    expect(birthdayHalf(365)).toBe(23);
    expect(birthdayCollisionProbability(23, 365)).toBeCloseTo(0.5073, 4);
    expect(birthdayCollisionProbability(366, 365)).toBe(1);
    expect(birthdayCollisionProbability(1, 10)).toBe(0);
    // About 1.1774·√m for large m.
    expect(birthdayHalf(1_000_000)).toBeGreaterThan(1170);
    expect(birthdayHalf(1_000_000)).toBeLessThan(1182);
  });

  it('knows the expected probe formulas at the edges', () => {
    expect(linearProbingExpected(0, true)).toBe(1);
    expect(linearProbingExpected(0.5, true)).toBe(1.5);
    expect(linearProbingExpected(0.5, false)).toBe(2.5);
    expect(linearProbingExpected(1, false)).toBe(Infinity);
    expect(chainingExpected(2, true)).toBe(2);
  });

  it('matches linear probing averaged over every possible sequence of hashes', () => {
    const m = 5;
    for (let n = 0; n < m; n++) {
      let hit = 0;
      let miss = 0;
      for (let code = 0; code < m ** n; code++) {
        const full = Array<boolean>(m).fill(false);
        for (let i = 0, c = code; i < n; i++, c = Math.floor(c / m)) {
          let at = c % m;
          for (hit++; full[at]; hit++) at = (at + 1) % m;
          full[at] = true;
        }
        for (let home = 0; home < m; home++) {
          miss++;
          for (let at = home; full[at]; at = (at + 1) % m) miss++;
        }
      }
      expect(linearProbingExact(m, n, false)).toBeCloseTo(miss / (m ** n * m), 10);
      if (n) expect(linearProbingExact(m, n, true)).toBeCloseTo(hit / (m ** n * n), 10);
    }
    // The large-table formula is the limit.
    expect(linearProbingExact(1_000_000, 500_000, false)).toBeCloseTo(linearProbingExpected(0.5, false), 3);
    expect(linearProbingExact(1024, 973, false)).toBeCloseTo(111.6, 1);
    expect(linearProbingExact(5, 5, false)).toBeNaN();
  });
});

describe('hash tables', () => {
  for (const collision of ['chaining', 'linear'] as const)
    for (const hash of ['sum', 'poly31', 'fnv1a'] as const)
      it(`${collision} with ${hash} agrees with Set on 4,000 random operations`, () => {
        const rng = seededRng(collision.length * 7 + hash.length);
        const t = new HashTable({ collision, hash, capacity: 4 });
        const ref = new Set<string>();
        const keys = words(600, 5);
        for (let i = 0; i < 4000; i++) {
          const k = keys[Math.floor(rng() * keys.length)];
          const r = rng();
          if (r < 0.45) {
            expect(t.insert(k).ok).toBe(!ref.has(k));
            ref.add(k);
          } else if (r < 0.75) {
            expect(t.delete(k).ok).toBe(ref.has(k));
            ref.delete(k);
          } else expect(t.has(k)).toBe(ref.has(k));
          expect(t.size).toBe(ref.size);
        }
        expect(t.keys().sort()).toEqual([...ref].sort());
        expect(t.loadFactor).toBeLessThanOrEqual(collision === 'chaining' ? 1 : 0.7);
      });

  it('leaves tombstones under linear probing and still finds keys past them', () => {
    const t = new HashTable({ collision: 'linear', hash: 'sum', capacity: 16, maxLoad: null });
    // Anagrams share a home slot, so they form one run.
    for (const k of ['abc', 'acb', 'bac', 'bca']) t.insert(k);
    t.delete('acb');
    expect(t.slots.filter((s) => s === TOMBSTONE)).toHaveLength(1);
    expect(t.has('bca')).toBe(true);
    expect(t.find('bca').probes).toBe(4);
    expect(t.clusterLengths()).toEqual([4]);
  });

  it('reports a full table when it may not resize', () => {
    const t = new HashTable({ collision: 'linear', hash: 'fnv1a', capacity: 3, maxLoad: null });
    expect(t.insert('a').ok && t.insert('b').ok && t.insert('c').ok).toBe(true);
    const r = t.insert('d');
    expect(r.full).toBe(true);
    expect(t.has('d')).toBe(false);
  });

  it('measures probe counts close to Knuth’s formulas with a good hash', () => {
    const t = new HashTable({ collision: 'linear', hash: 'fnv1a', capacity: 1 << 14, maxLoad: null });
    const n = Math.floor(0.5 * (1 << 14));
    for (let i = 0; i < n; i++) t.insert(`key-${i}`);
    const { hit, miss } = t.averageProbes();
    expect(hit).toBeGreaterThan(1.35);
    expect(hit).toBeLessThan(1.65);
    expect(miss).toBeGreaterThan(2.1);
    expect(miss).toBeLessThan(2.9);
    const c = new HashTable({ collision: 'chaining', hash: 'fnv1a', capacity: 4096, maxLoad: null });
    for (let i = 0; i < 8192; i++) c.insert(`key-${i}`);
    expect(c.averageProbes().hit).toBeCloseTo(2, 0);
    expect(c.averageProbes().miss).toBeCloseTo(2, 5);
  });

  it('builds colliding keys for each hash', () => {
    for (const hash of ['sum', 'poly31', 'fnv1a'] as const) {
      const keys = collidingKeys(hash, 32, 64);
      expect(new Set(keys).size).toBe(32);
      const homes = new Set(keys.map((k) => stringHash(hash, k) % 64));
      expect(homes.size).toBe(1);
    }
    // The poly31 collisions collide in the full 32-bit hash, so no table size escapes them.
    const p = collidingKeys('poly31', 16, 64);
    expect(new Set(p.map((k) => stringHash('poly31', k))).size).toBe(1);
  });

  it('degrades to a linear scan on colliding keys', () => {
    const t = new HashTable({ collision: 'chaining', hash: 'poly31', capacity: 64, maxLoad: null });
    const keys = collidingKeys('poly31', 64, 64);
    for (const k of keys) t.insert(k);
    expect(t.find(keys[63]).probes).toBe(64);
  });

  it('counts rebuild work and keeps doubling', () => {
    const t = new HashTable({ collision: 'chaining', hash: 'fnv1a', capacity: 1, maxLoad: 1 });
    for (let i = 0; i < 1000; i++) t.insert(`w${i}`);
    expect(t.capacity).toBe(1024);
    expect(t.rehashWork).toBeLessThan(2 * 1000);
  });
});

describe('dynamic arrays', () => {
  it('has amortised cost exactly 3 under the potential 2·size − capacity when doubling', () => {
    const recs = simulatePushes(5000, 2);
    for (const r of recs) expect(r.amortised).toBe(3);
    expect(recs[recs.length - 1].totalCost).toBeLessThanOrEqual(3 * 5000);
  });

  it('never overdraws the accounting bank, for any growth factor', () => {
    for (const g of [1.25, 1.5, 2, 3]) {
      const recs = simulatePushes(20_000, g);
      for (const r of recs) expect(r.bank).toBeGreaterThanOrEqual(-1e-9);
      expect(accountingFee(g)).toBeCloseTo(1 + g / (g - 1));
    }
  });

  it('trades copies against wasted space as the growth factor changes', () => {
    const small = growthSummary(100_000, 1.25);
    const big = growthSummary(100_000, 3);
    expect(small.copiesPerPush).toBeGreaterThan(big.copiesPerPush);
    expect(big.worstWaste).toBeGreaterThan(small.worstWaste);
    expect(growthSummary(100_000, 2).copiesPerPush).toBeLessThan(2);
  });

  it('thrashes when it halves at half full, but not at a quarter', () => {
    const ops = boundaryWorkload(1025, 2000);
    const cost = (p: 'half' | 'quarter') => runPushPop(ops, p).reduce((s, r) => s + r.cost, 0) / ops.length;
    expect(cost('half')).toBeGreaterThan(300);
    expect(cost('quarter')).toBeLessThan(3);
  });

  it('pops from an empty array harmlessly', () => {
    expect(runPushPop(['pop', 'push', 'pop', 'pop'], 'quarter').map((r) => r.size)).toEqual([0, 1, 0, 0]);
  });
});

describe('linked lists', () => {
  it('inserts, deletes and reverses like an array', () => {
    const rng = seededRng(9);
    let list = makeList([1, 2, 3], 64, 4);
    const ref = [1, 2, 3];
    for (let i = 0; i < 400; i++) {
      if (rng() < 0.55 && ref.length < 60) {
        const at = Math.floor(rng() * (ref.length + 1));
        const v = Math.floor(rng() * 100);
        const r = insertAt(list, at, v, Math.floor(rng() * 64));
        expect(r.ok).toBe(true);
        expect(r.walk).toHaveLength(at);
        list = r.list;
        ref.splice(at, 0, v);
      } else if (ref.length) {
        const at = Math.floor(rng() * ref.length);
        list = deleteAt(list, at).list;
        ref.splice(at, 1);
      }
      expect(listValues(list)).toEqual(ref);
    }
    expect(listValues(reverse(list))).toEqual(ref.slice().reverse());
    expect(insertAt(list, ref.length + 1, 0).ok).toBe(false);
    expect(deleteAt(list, ref.length).ok).toBe(false);
  });

  it('finds tail and cycle lengths three ways that agree', () => {
    for (const [mu, lambda] of [
      [0, 1],
      [0, 7],
      [5, 1],
      [13, 21],
      [100, 3],
    ]) {
      const next = rhoShape(mu, lambda);
      const f = (x: number) => next[x];
      expect(floyd(f, 0)).toMatchObject({ mu, lambda });
      expect(brent(f, 0)).toMatchObject({ mu, lambda });
      expect(cycleByMemory(f, 0)).toEqual({ mu, lambda });
    }
    // x ↦ x² + 1 mod 1000 from 3, as in Pollard's rho.
    const g = (x: number) => (x * x + 1) % 1000;
    const truth = cycleByMemory(g, 3);
    expect(floyd(g, 3)).toMatchObject(truth);
    expect(brent(g, 3)).toMatchObject(truth);
  });

  it('charges a linked-list walk far more cache misses than an array shift', () => {
    const arr = insertCost('array', 4000, 2000);
    const list = insertCost('list', 4000, 2000);
    expect(arr.accesses).toBeGreaterThan(list.accesses);
    expect(list.misses).toBeGreaterThan(5 * arr.misses);
    expect(list.cycles).toBeGreaterThan(arr.cycles);
  });
});

describe('stacks and queues', () => {
  it('matches brackets', () => {
    expect(matchBrackets('f(a[1], {b: (2)})').ok).toBe(true);
    expect(matchBrackets('f(a[1)]').error).toEqual({ index: 5, kind: 'mismatch' });
    expect(matchBrackets('())').error).toEqual({ index: 2, kind: 'unexpected' });
    expect(matchBrackets('((x)').error).toEqual({ index: 0, kind: 'unclosed' });
    expect(matchBrackets('((()))').maxDepth).toBe(3);
    expect(matchBrackets('').ok).toBe(true);
  });

  it('runs a ring buffer as a deque, agreeing with an array', () => {
    const rng = seededRng(2);
    const rb = new RingBuffer<number>(7);
    const ref: number[] = [];
    for (let i = 0; i < 3000; i++) {
      const r = rng();
      if (r < 0.25) {
        const ok = rb.pushBack(i) !== null;
        expect(ok).toBe(ref.length < 7);
        if (ok) ref.push(i);
      } else if (r < 0.5) {
        const ok = rb.pushFront(i) !== null;
        if (ok) ref.unshift(i);
      } else if (r < 0.75) expect(rb.popFront()?.value ?? null).toBe(ref.length ? ref.shift()! : null);
      else expect(rb.popBack()?.value ?? null).toBe(ref.length ? ref.pop()! : null);
      expect(rb.toArray()).toEqual(ref);
    }
  });

  it('undoes and redoes with two stacks', () => {
    let h = startHistory('a');
    h = edit(h, 'ab');
    h = edit(h, 'abc');
    h = undo(undo(h));
    expect(h.present).toBe('a');
    h = redo(h);
    expect(h.present).toBe('ab');
    h = edit(h, 'abX');
    expect(h.redo).toEqual([]);
    expect(undo(startHistory(1))).toEqual(startHistory(1));
  });
});

describe('arrays and memory', () => {
  it('computes addresses by arithmetic', () => {
    expect(addressOf(2, 3, 4, 5, 8, 1000, 'row')).toBe(1000 + (2 * 5 + 3) * 8);
    expect(addressOf(2, 3, 4, 5, 8, 1000, 'column')).toBe(1000 + (3 * 4 + 2) * 8);
  });

  it('misses once per block on a scan and every time past the block size', () => {
    expect(strideMisses(1024, 1, 8).misses).toBe(1024 / 8);
    expect(strideMisses(1024, 8, 8).missRate).toBe(1);
    expect(strideMisses(1024, 2, 8).missRate).toBeCloseTo(0.25);
  });

  it('loads less for a struct of arrays', () => {
    const aos = fieldScanMisses('aos', 4096, 8);
    const soa = fieldScanMisses('soa', 4096, 8);
    expect(aos.misses).toBe(8 * soa.misses);
  });
});
