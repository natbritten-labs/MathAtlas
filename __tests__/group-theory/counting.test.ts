import { describe as suite, expect, it } from 'vitest';
import { alternating, dihedral, groupsOfOrder, projectiveSpecialLinear, symmetric } from '@/lib/group-theory/catalogue';
import { StabiliserChain } from '@/lib/group-theory/chain';
import { burnside, patternOrbit, representatives, ringMoves } from '@/lib/group-theory/counting';
import { conjugates, isSimple, isSubgroup } from '@/lib/group-theory/finite';
import { compose, identity, permOrder, power, seeded } from '@/lib/group-theory/perm';
import { dealt, isSolved, mix, orderOfTwo, parity, perfectShuffle, recipe, shufflesToRestore, slide, solveBoard, solvedBoard, swapTiles } from '@/lib/group-theory/shuffles';
import { actionOn, mean, solid, turnGroup } from '@/lib/group-theory/solids';
import { ARGUMENTS, SIMPLE_ORDERS, allowedCounts, notSimple, primePart, subsetOrbits, sylowSubgroups, factorise } from '@/lib/group-theory/sylow';

suite('perfect shuffles', () => {
  it('restore 52 cards after 8 out-shuffles or 52 in-shuffles', () => {
    expect(shufflesToRestore(52, 'out')).toBe(8);
    expect(shufflesToRestore(52, 'in')).toBe(52);
    expect(dealt(['a', 'b', 'c', 'd'], perfectShuffle(4, 'out'))).toEqual(['a', 'c', 'b', 'd']);
    expect(dealt(['a', 'b', 'c', 'd'], perfectShuffle(4, 'in'))).toEqual(['c', 'a', 'd', 'b']);
  });
  it('take as many shuffles as the order of 2 says', () => {
    for (let n = 2; n <= 104; n += 2) {
      expect(shufflesToRestore(n, 'out')).toBe(orderOfTwo(n - 1));
      expect(shufflesToRestore(n, 'in')).toBe(orderOfTwo(n + 1));
    }
  });
  it('send the top card wherever binary says', () => {
    for (const n of [8, 10, 52]) for (let k = 0; k < n; k++) {
      const p = recipe(k).reduce((q: number[], s) => compose(q, perfectShuffle(n, s)), identity(n));
      expect(p[0]).toBe(k);
    }
  });
  it('generate the groups that Diaconis, Graham and Kantor found (1983)', () => {
    const order = (n: number) => new StabiliserChain(n, [perfectShuffle(n, 'in'), perfectShuffle(n, 'out')]).order;
    const f = (n: number): bigint => (n < 2 ? BigInt(1) : BigInt(n) * f(n - 1));
    // Decks of 2^k cards: k·2^k.
    expect([4, 8, 16, 32, 64].map(order)).toEqual([BigInt(8), BigInt(24), BigInt(64), BigInt(160), BigInt(384)]);
    // 24 cards: the Mathieu group M12 and 2^11.
    expect(order(24)).toBe(BigInt(95040) * BigInt(2) ** BigInt(11));
    expect(order(12)).toBe(BigInt(120) * BigInt(2) ** BigInt(6));
    // 52 cards: 26! times 2^26.
    expect(order(52)).toBe(f(26) * BigInt(2) ** BigInt(26));
  });
});

suite('sliding tiles', () => {
  const random = seeded(6);
  it('never change the parity rule by sliding, and always change it by swapping two tiles', () => {
    let b = solvedBoard(4);
    for (let k = 0; k < 200; k++) {
      b = mix(b, 1 + Math.floor(random() * 5), random);
      expect(parity(b).solvable).toBe(true);
      const [i, j] = [0, 1, 2].filter((c) => b.tiles[c] !== 0);
      expect(parity(swapTiles(b, i, j)).solvable).toBe(false);
    }
  });
  it('slides whole rows, and nothing out of line', () => {
    const b = solvedBoard(4);
    expect(slide(b, 12)).toHaveLength(3);
    expect(slide(b, 12).at(-1)!.tiles.slice(12)).toEqual([0, 13, 14, 15]);
    expect(slide(b, 0)).toEqual([]);
    expect(slide(b, 15)).toEqual([]);
  });
  it('are solved, or shown to be unsolvable', () => {
    for (const side of [3, 4]) for (let k = 0; k < 6; k++) {
      let b = mix(solvedBoard(side), 200, random);
      const s = solveBoard(b);
      expect(s.path).not.toBeNull();
      for (const c of s.path!) b = slide(b, c).at(-1)!;
      expect(isSolved(b)).toBe(true);
    }
    expect(solveBoard(swapTiles(solvedBoard(4), 13, 14))).toEqual({ path: null, gaveUp: false });
  });
  it('finds the longest shortest solution of the 3 × 3 board, 31 moves', () => {
    const s = solveBoard({ side: 3, tiles: [8, 6, 7, 2, 5, 4, 3, 0, 1] });
    expect(s.path).toHaveLength(31);
  });
});

suite('counting up to symmetry', () => {
  it('agrees with listing every ring of beads', () => {
    for (const flips of [false, true]) for (let n = 1; n <= 10; n++) for (const k of [2, 3]) {
      const moves = ringMoves(n, flips);
      const listed = representatives(n, k, moves)!;
      expect(burnside(moves, k).count).toBe(listed.length);
      expect(listed.reduce((s, r) => s + r.size, 0)).toBe(k ** n);
    }
    // Necklaces of two colours: https://oeis.org/A000031
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => burnside(ringMoves(n, false), 2).count)).toEqual([2, 3, 4, 6, 8, 14, 20, 36]);
  });
  it('counts painted cubes', () => {
    const s = solid('cube');
    const { turns } = turnGroup('cube');
    const faces = actionOn(turns, s.faces.map((f) => mean(f.map((i) => s.corners[i]))));
    expect([1, 2, 3, 4, 6].map((k) => burnside(faces, k).count)).toEqual([1, 10, 57, 240, 2226]);
    expect(representatives(6, 3, faces)).toHaveLength(57);
    // Orbit times stabiliser is the order.
    for (const pattern of [[0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5], [1, 1, 0, 0, 1, 0]]) {
      const o = patternOrbit(pattern, faces);
      expect(o.orbit.length * o.stabiliser.length).toBe(24);
    }
    expect(representatives(20, 3, faces)).toBeNull();
  });
});

suite('Sylow', () => {
  it.each([['S4', symmetric(4)], ['A5', alternating(5)], ['D15', dihedral(15)], ['PSL(2,7)', projectiveSpecialLinear(7)]])('%s: the subgroups exist, are conjugate, and come in allowed numbers', (_n, G) => {
    for (const [p] of factorise(G.n)) {
      const s = sylowSubgroups(G, p);
      expect(conjugates(G, s[0])).toHaveLength(s.length);
      expect(allowedCounts(G.n, p)).toContain(s.length);
    }
  });
  it('never rules out an order that has a simple group', () => {
    const all = new Set(ARGUMENTS);
    for (const n of SIMPLE_ORDERS) expect(notSimple(n, all), String(n)).toBeNull();
    // And below 60, checked against every group there is.
    for (let n = 2; n < 60; n++) if (factorise(n).length > 1 || factorise(n)[0][1] > 1) {
      expect(groupsOfOrder(n).some(isSimple)).toBe(false);
      expect(notSimple(n, all), `order ${n}`).not.toBeNull();
    }
  });
  it('leaves few composite orders under 200 standing', () => {
    const all = new Set(ARGUMENTS);
    const left = identity(201).slice(2).filter((n) => !notSimple(n, all) && !(factorise(n).length === 1 && factorise(n)[0][1] === 1));
    expect(left).toContain(60);
    expect(left).toContain(168);
    expect(left).toEqual([60, 90, 120, 144, 168, 180]);
  });
  it('finds a Sylow subgroup the way Wielandt did', () => {
    for (const [G, p] of [[alternating(4), 2], [alternating(4), 3], [dihedral(6), 2], [dihedral(9), 2], [dihedral(10), 5], [symmetric(3), 3]] as const) {
      const q = primePart(G.n, p);
      const r = subsetOrbits(G, q)!;
      expect(r.subsets.length % p).not.toBe(0);
      const good = r.orbits.flatMap((o, i) => (o.length % p ? [i] : []));
      expect(good.length).toBeGreaterThan(0);
      r.orbits.forEach((o, i) => expect(o.length * r.stabilisers[i].length).toBe(G.n));
      for (const i of good) {
        expect(r.stabilisers[i]).toHaveLength(q);
        expect(isSubgroup(G, r.stabilisers[i])).toBe(true);
      }
    }
    expect(subsetOrbits(symmetric(4), 8)).toBeNull();
  });
  it('powers of a permutation agree with its order', () => expect(power(perfectShuffle(52, 'out'), 8)).toEqual(identity(52).slice()));
  it('orders agree', () => expect(permOrder(perfectShuffle(10, 'out'))).toBe(6));
});
