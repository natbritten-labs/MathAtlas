import { describe, expect, it, vi } from 'vitest';
import { randomInt, seededRng } from '@/lib/crypto/random';
import {
  cwAncestors,
  cwAt,
  cwBreadthFirst,
  cwChildren,
  cwLocate,
  EXACT_DEPTH,
  forwardRoom,
  fractionWalk,
  gcd,
  intToNat,
  isqrt,
  natToInt,
  newcomerRoom,
  newmanNext,
  occupantBefore,
  occupantTrail,
  pair,
  pairBig,
  rationalAt,
  rationalIndex,
  sternUpTo,
  triangular,
  unpair,
  unpairBig,
  type HotelEvent,
} from '@/lib/set-theory/countable';

vi.setConfig({ testTimeout: 30_000 });

describe('Cantor pairing', () => {
  it('is a bijection from {x + y ≤ 300} onto 0 … T(301) − 1', () => {
    const seen = new Uint8Array(triangular(301));
    for (let x = 0; x <= 300; x++)
      for (let y = 0; x + y <= 300; y++) {
        const n = pair(x, y);
        expect(n).toBeLessThan(seen.length);
        expect(seen[n]).toBe(0);
        seen[n] = 1;
      }
    expect(seen.every((v) => v === 1)).toBe(true);
  });

  it('matches the formula and the first values', () => {
    expect(pair(0, 0)).toBe(0);
    expect(pair(1, 0)).toBe(1);
    expect(pair(0, 1)).toBe(2);
    expect(pair(3, 2)).toBe(17);
    expect(unpair(17)).toEqual([3, 2]);
  });

  it('unpair inverts pair on numbers up to 2^50', () => {
    const rng = seededRng(11);
    for (let i = 0; i < 2000; i++) {
      const n = Math.floor(rng() * 2 ** 50);
      const [x, y] = unpair(n);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(pair(x, y)).toBe(n);
    }
  });

  it('round trips exactly on huge BigInt values', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 300; i++) {
      let digits = '';
      const length = 1 + randomInt(rng, 120);
      for (let d = 0; d < length; d++) digits += String(randomInt(rng, 10));
      const n = BigInt(digits);
      const { x, y, w, t } = unpairBig(n);
      expect(x >= BigInt(0) && y >= BigInt(0)).toBe(true);
      expect(w).toBe(x + y);
      expect(t + y).toBe(n);
      expect(pairBig(x, y)).toBe(n);
    }
    const x = BigInt('123456789012345678901234567890');
    const y = BigInt('987654321098765432109876543210');
    expect(unpairBig(pairBig(x, y))).toMatchObject({ x, y });
  });

  it('isqrt is the floor of the square root', () => {
    for (let n = 0; n < 2000; n++) {
      const r = isqrt(BigInt(n));
      expect(r * r <= BigInt(n) && (r + BigInt(1)) * (r + BigInt(1)) > BigInt(n)).toBe(true);
    }
    const big = BigInt('1' + '0'.repeat(80));
    expect(isqrt(big)).toBe(BigInt('1' + '0'.repeat(40)));
    expect(isqrt(big - BigInt(1))).toBe(BigInt('9'.repeat(40)));
  });
});

describe('the zigzag ℕ ↔ ℤ', () => {
  it('starts 0, 1, −1, 2, −2 and is a bijection', () => {
    expect([0, 1, 2, 3, 4, 5].map(natToInt)).toEqual([0, 1, -1, 2, -2, 3]);
    for (let n = 0; n < 10_000; n++) expect(intToNat(natToInt(n))).toBe(n);
    for (let z = -5000; z <= 5000; z++) expect(natToInt(intToNat(z))).toBe(z);
  });
});

describe("Hilbert's Hotel", () => {
  const events: HotelEvent[] = [{ kind: 'one' }, { kind: 'k', k: 5 }, { kind: 'bus' }, { kind: 'buses' }, { kind: 'oddLeave' }];

  it('each event is a bijection from old guests and newcomers onto all rooms', () => {
    const N = 400;
    for (const e of events) {
      for (let r = 0; r < N; r++) {
        const who = occupantBefore(e, r);
        if ('old' in who) expect(forwardRoom(e, who.old)).toBe(r);
        else expect(newcomerRoom(e, who.seat)).toBe(r);
      }
      // Forward moves are injective and land where occupantBefore says.
      const hit = new Map<number, number>();
      for (let r = 0; r < N; r++) {
        const to = forwardRoom(e, r);
        if (to === null) continue;
        expect(hit.has(to)).toBe(false);
        hit.set(to, r);
        expect(occupantBefore(e, to)).toEqual({ old: r });
      }
    }
  });

  it('the odd-room departure leaves only odd rooms', () => {
    for (let r = 0; r < 100; r++) expect(forwardRoom({ kind: 'oddLeave' }, r) === null).toBe(r % 2 === 1);
  });

  it('nobody arrives on a bus that does not exist', () => {
    expect(newcomerRoom({ kind: 'one' }, { bus: 0, seat: 1 })).toBeNull();
    expect(newcomerRoom({ kind: 'k', k: 3 }, { bus: 0, seat: 3 })).toBeNull();
    expect(newcomerRoom({ kind: 'bus' }, { bus: 2, seat: 0 })).toBeNull();
    expect(newcomerRoom({ kind: 'buses' }, { bus: 0, seat: 0 })).toBeNull();
    expect(newcomerRoom({ kind: 'oddLeave' }, { bus: 0, seat: 0 })).toBeNull();
  });

  it('after any history every room has exactly one guest', () => {
    const rng = seededRng(3);
    for (let trial = 0; trial < 40; trial++) {
      const history: HotelEvent[] = [];
      for (let i = 0; i < 10; i++) {
        const e = events[randomInt(rng, events.length)];
        history.push(e);
      }
      const seen = new Set<string>();
      for (let r = 0; r < 200; r++) {
        const { guest, rooms } = occupantTrail(history, r);
        expect(rooms[rooms.length - 1]).toBe(r);
        expect(rooms.length).toBe(history.length - guest.arrival + 1);
        const key = `${guest.arrival}:${guest.bus}:${guest.seat}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });

  it('traces a guest through the moves', () => {
    // Opening-night guest in room 3: +1 → 4, bus → 8.
    expect(occupantTrail([{ kind: 'one' }, { kind: 'bus' }], 8)).toEqual({ guest: { arrival: 0, bus: 0, seat: 3 }, rooms: [3, 4, 8] });
    // Room 7 after a bus: seat 3 of the bus.
    expect(occupantTrail([{ kind: 'bus' }], 7).guest).toEqual({ arrival: 1, bus: 1, seat: 3 });
    // With no events, room r holds opening-night guest r.
    expect(occupantTrail([], 9)).toEqual({ guest: { arrival: 0, bus: 0, seat: 9 }, rooms: [9] });
  });
});

describe('the Calkin–Wilf list', () => {
  const N = 10_000;
  const bfs = cwBreadthFirst(N);

  it('starts 1, 1/2, 2, 1/3, 3/2, 2/3, 3', () => {
    expect(bfs.slice(0, 7)).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 2],
      [2, 3],
      [3, 1],
    ]);
    expect(cwChildren([3, 2])).toEqual([
      [3, 5],
      [5, 2],
    ]);
  });

  it('breadth-first order = Newman iteration = Stern quotients = binary reading, for 10 000 terms', () => {
    const s = sternUpTo(N + 1);
    let x: readonly [number, number] = [1, 1];
    for (let n = 1; n <= N; n++) {
      expect(bfs[n - 1]).toEqual(x);
      expect([s[n], s[n + 1]]).toEqual(x);
      expect(cwAt(n)).toEqual(x);
      x = newmanNext(x);
    }
  });

  it('Stern’s sequence starts as published (OEIS A002487)', () => {
    expect(sternUpTo(18)).toEqual([0, 1, 1, 2, 1, 3, 2, 3, 1, 4, 3, 5, 2, 5, 3, 4, 1, 5, 4]);
    expect(sternUpTo(-1)).toEqual([]);
  });

  it('every reduced fraction with parts ≤ 50 appears exactly once, in lowest terms, at its computed place', () => {
    // Every such fraction has depth ≤ 49 (sum of partial quotients − 1), so a depth-16 search is not
    // enough; locate each and read back the fraction at that place instead.
    const places = new Set<string>();
    for (let a = 1; a <= 50; a++)
      for (let b = 1; b <= 50; b++) {
        const loc = cwLocate(a, b);
        if (gcd(a, b) !== 1) {
          expect(loc).toBeNull();
          continue;
        }
        expect(loc).not.toBeNull();
        const position = loc!.position!;
        expect(places.has(position.toString())).toBe(false);
        places.add(position.toString());
        if (position <= BigInt(2 ** 50)) expect(cwAt(Number(position))).toEqual([a, b]);
      }
    // And the first 10 000 terms are all reduced, with no repeats.
    const keys = new Set(bfs.map(([a, b]) => `${a}/${b}`));
    expect(keys.size).toBe(N);
    for (const [a, b] of bfs) expect(gcd(a, b)).toBe(1);
  });

  it('positions agree with the list for the first 10 000 terms', () => {
    bfs.forEach(([a, b], i) => {
      const loc = cwLocate(a, b)!;
      expect(loc.position).toBe(BigInt(i + 1));
      expect(loc.depth).toBe(Math.floor(Math.log2(i + 1)));
    });
  });

  it('locates 355/113 by its continued fraction [3; 7, 16]', () => {
    const loc = cwLocate(355, 113)!;
    expect(loc.runs).toEqual([
      { dir: 'R', count: 15 },
      { dir: 'L', count: 7 },
      { dir: 'R', count: 3 },
    ]);
    expect(loc.depth).toBe(3 + 7 + 16 - 1);
    expect(cwAt(Number(loc.position))).toEqual([355, 113]);
  });

  it('handles 1/1, n/1, 1/n and refuses bad input', () => {
    expect(cwLocate(1, 1)).toEqual({ runs: [], depth: 0, position: BigInt(1) });
    expect(cwLocate(5, 1)!.position).toBe(BigInt(31)); // all right: 2⁵ − 1
    expect(cwLocate(1, 5)!.position).toBe(BigInt(16)); // all left: 2⁴
    expect(cwLocate(2, 4)).toBeNull();
    expect(cwLocate(0, 1)).toBeNull();
    expect(cwLocate(-1, 2)).toBeNull();
    expect(cwLocate(1.5, 2)).toBeNull();
    const deep = cwLocate(1, EXACT_DEPTH + 2)!;
    expect(deep.depth).toBe(EXACT_DEPTH + 1);
    expect(deep.position).toBeNull();
    // A huge but shallow fraction: consecutive Fibonacci numbers.
    const fib = cwLocate(1134903170, 1836311903)!;
    expect(fib.position).not.toBeNull();
  });

  it('ancestors climb by subtracting the smaller part', () => {
    expect(cwAncestors(3, 5, 10)).toEqual([
      [3, 5],
      [3, 2],
      [1, 2],
      [1, 1],
    ]);
    expect(cwAncestors(1, 1000, 4)).toHaveLength(4);
    expect(cwAncestors(2, 4, 4)).toEqual([]);
  });
});

describe('lists of fractions', () => {
  it('the signed list is 0, 1, −1, 1/2, −1/2, … and rationalIndex inverts it', () => {
    expect([0, 1, 2, 3, 4].map(rationalAt)).toEqual([
      [0, 1],
      [1, 1],
      [-1, 1],
      [1, 2],
      [-1, 2],
    ]);
    for (let k = 0; k < 5000; k++) {
      const [p, q] = rationalAt(k);
      expect(rationalIndex(p, q)).toBe(BigInt(k));
    }
    expect(rationalIndex(0, 2)).toBeNull();
    expect(rationalIndex(2, 4)).toBeNull();
  });

  it('the diagonal walk numbers each reduced fraction once and skips the rest', () => {
    const walk = fractionWalk(500);
    const listed = walk.filter((c) => c.index !== null);
    listed.forEach((c, i) => {
      expect(c.index).toBe(i);
      expect(gcd(c.p, c.q)).toBe(1);
    });
    for (const c of walk) if (c.index === null) expect(gcd(c.p, c.q)).toBeGreaterThan(1);
    expect(walk.slice(0, 5).map((c) => `${c.p}/${c.q}`)).toEqual(['1/1', '2/1', '1/2', '3/1', '2/2']);
    expect(walk[4].index).toBeNull();
    expect(fractionWalk(0)).toEqual([]);
  });
});
