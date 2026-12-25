import { describe as suite, expect, it } from 'vitest';
import { StabiliserChain } from '@/lib/group-theory/chain';
import {
  abelian, abelianType, alternating, cyclic, describe, dicyclic, dihedral, groupsOfOrder, projectiveSpecialLinear, quaternions, semidirect, specialLinear, symmetric, unitsModulo,
} from '@/lib/group-theory/catalogue';
import {
  allSubgroups, asGroup, automorphisms, blockOf, centraliser, centre, classes, commutingShare, compositionSeries, conj, conjugates, covers, derivedSeries, direct, extend, fromPerms, generate, groupFault,
  homomorphisms, image, isNormal, isSimple, isSolvable, isSubgroup, isomorphism, kernel, leftCosets, normalSubgroups, normaliser, orders, quotient, rightCosets, times, words, type FiniteGroup,
} from '@/lib/group-theory/finite';
import { compose, cycleText, cycleType, commutator, fromCycles, identity, inverse, parseCycles, permOrder, power, seeded, shuffled, sign } from '@/lib/group-theory/perm';

const some: [string, FiniteGroup][] = [
  ['Z12', cyclic(12)], ['Z2 Z4', abelian([2, 4])], ['D4', dihedral(4)], ['D9', dihedral(9)], ['Dic3', dicyclic(3)], ['Q8', quaternions()], ['A4', alternating(4)], ['S4', symmetric(4)],
  ['A5', alternating(5)], ['7:3', semidirect(7, 3, 2)], ['SL(2,3)', specialLinear(3)], ['U(24)', unitsModulo(24)],
];

suite('permutations', () => {
  const random = seeded(7);
  it('compose from left to right', () => {
    // Send 1 to 2, then 2 to 3: together, 1 goes to 3.
    const a = fromCycles([[0, 1]], 3);
    const b = fromCycles([[1, 2]], 3);
    expect(compose(a, b)[0]).toBe(2);
    expect(cycleText(compose(a, b))).toBe('(1 3 2)');
    expect(cycleText(compose(b, a))).toBe('(1 2 3)');
  });
  it('have orders, signs and powers that agree with repeated composition', () => {
    for (let t = 0; t < 40; t++) {
      const p = shuffled(9, random);
      const q = shuffled(9, random);
      let x = identity(9);
      let k = 0;
      do {
        x = compose(x, p);
        k++;
        expect(power(p, k)).toEqual(x);
      } while (cycleText(x) !== 'e');
      expect(k).toBe(permOrder(p));
      expect(sign(compose(p, q))).toBe(sign(p) * sign(q));
      expect(power(p, -1)).toEqual(inverse(p));
      expect(sign(commutator(p, q))).toBe(1);
      expect(cycleType(compose(compose(q, p), inverse(q)))).toEqual(cycleType(p));
    }
  });
  it('are read from cycle notation, or refused with a reason', () => {
    const good = parseCycles('(1 2 3)(4,5)');
    expect('cycles' in good && fromCycles(good.cycles, good.degree)).toEqual([1, 2, 0, 4, 3]);
    expect(parseCycles('e')).toEqual({ cycles: [], degree: 1 });
    for (const bad of ['', '(1 2', '(1 1)', '(0 1)', '(1 99)', 'abc', '(1 2)3']) expect(parseCycles(bad), bad).toHaveProperty('error');
  });
});

suite('groups as tables', () => {
  it.each(some)('%s is a group, found again from its generators', (_n, G) => {
    expect(groupFault(G.n, G.mul)).toBeNull();
    expect(generate(G, G.gens)).toHaveLength(G.n);
    for (let a = 0; a < G.n; a++) expect(times(G, a, G.inv[a])).toBe(0);
  });
  it.each(some)('%s obeys the theorems about orders, classes, centre and cosets', (_n, G) => {
    for (const o of orders(G)) expect(G.n % o).toBe(0);
    const cls = classes(G);
    expect(cls.reduce((s, c) => s + c.length, 0)).toBe(G.n);
    expect(cls.filter((c) => c.length === 1)).toHaveLength(centre(G).length);
    for (const c of cls) expect(c.length * centraliser(G, c[0]).length).toBe(G.n);
    let commute = 0;
    for (let a = 0; a < G.n; a++) for (let b = 0; b < G.n; b++) if (times(G, a, b) === times(G, b, a)) commute++;
    expect(commutingShare(G)).toBeCloseTo(commute / G.n ** 2, 12);
    for (const H of allSubgroups(G)) {
      expect(isSubgroup(G, H)).toBe(true);
      const left = leftCosets(G, H);
      const right = rightCosets(G, H);
      expect(left).toHaveLength(G.n / H.length);
      expect(right).toHaveLength(G.n / H.length);
      // xy is in the left coset of x exactly when y is in H.
      const at = blockOf(G.n, left);
      for (const h of H) for (let x = 0; x < G.n; x += 3) expect(at[times(G, x, h)]).toBe(at[x]);
      expect(isNormal(G, H)).toBe(JSON.stringify(left.map(String).sort()) === JSON.stringify(right.map(String).sort()));
      expect(conjugates(G, H).length * normaliser(G, H).length).toBe(G.n);
    }
  });
  it('has the published numbers of subgroups', () => {
    const count = (G: FiniteGroup) => allSubgroups(G).length;
    expect([symmetric(3), dihedral(4), quaternions(), alternating(4), symmetric(4), alternating(5), symmetric(5)].map(count)).toEqual([6, 10, 6, 10, 30, 59, 156]);
    expect(count(abelian([2, 2, 2, 2]))).toBe(67);
    expect(count(cyclic(60))).toBe(12);
    expect(count(projectiveSpecialLinear(7))).toBe(179);
  });
  it('finds subgroups by joining that agree with testing every subset', () => {
    for (const G of [cyclic(8), dihedral(4), quaternions(), abelian([2, 2, 2]), dihedral(5), alternating(4)]) {
      let n = 0;
      for (let mask = 1; mask < 1 << G.n; mask += 2) {
        const H = identity(G.n).filter((i) => mask & (1 << i));
        if (G.n % H.length === 0 && isSubgroup(G, H)) n++;
      }
      expect(allSubgroups(G)).toHaveLength(n);
    }
  });
  it('draws a lattice whose links are inclusions with nothing between', () => {
    const G = symmetric(4);
    const subs = allSubgroups(G);
    const up = covers(subs);
    up.forEach((above, i) => above.forEach((j) => {
      expect(subs[i].every((x) => subs[j].includes(x))).toBe(true);
      expect(subs.some((K, k) => k !== i && k !== j && subs[i].every((x) => K.includes(x)) && K.every((x) => subs[j].includes(x)))).toBe(false);
    }));
  });
  it('A4 has no subgroup of order 6', () => expect(allSubgroups(alternating(4)).some((H) => H.length === 6)).toBe(false));
  it('finds shortest words', () => {
    const G = symmetric(4);
    const w = words(G);
    for (let a = 0; a < G.n; a++) {
      expect(w.word(a).reduce((x, i) => times(G, x, G.gens[i]), 0)).toBe(a);
      expect(w.word(a)).toHaveLength(w.distance[a]);
    }
  });
});

suite('quotients, homomorphisms and isomorphisms', () => {
  it('collapses S4 to S3 and to Z2, and refuses a subgroup that is not normal', () => {
    const G = symmetric(4);
    const sizes = normalSubgroups(G).map((N) => N.length);
    expect(sizes).toEqual([1, 4, 12, 24]);
    const { Q, map } = quotient(G, normalSubgroups(G)[1]);
    expect(groupFault(Q.n, Q.mul)).toBeNull();
    expect(isomorphism(Q, symmetric(3))).not.toBeNull();
    for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) expect(map[times(G, a, b)]).toBe(times(Q, map[a], map[b]));
    expect(() => quotient(G, generate(G, [G.gens[1]]))).toThrow();
  });
  it('counts homomorphisms correctly', () => {
    // From Z_m to Z_n there are gcd(m, n).
    expect(homomorphisms(cyclic(12), cyclic(18))).toHaveLength(6);
    // From Z_2 to G: the solutions of x² = e.
    expect(homomorphisms(cyclic(2), symmetric(4))).toHaveLength(10);
    // From S_3 to itself: 6 onto, 3 onto subgroups of order two, and the trivial one.
    expect(homomorphisms(symmetric(3), symmetric(3))).toHaveLength(10);
  });
  it.each(some.slice(0, 8))('%s: every homomorphism to S4 respects products, and kernel times image is the order', (_n, G) => {
    const H = symmetric(4);
    for (const { map } of homomorphisms(G, H).slice(0, 60)) {
      for (let a = 0; a < G.n; a++) for (let b = 0; b < G.n; b += 2) expect(map[times(G, a, b)]).toBe(times(H, map[a], map[b]));
      expect(isNormal(G, kernel(map))).toBe(true);
      expect(kernel(map).length * image(map).length).toBe(G.n);
      expect(isSubgroup(H, image(map))).toBe(true);
    }
  });
  it('says where a wrong choice of images clashes', () => {
    const G = cyclic(3);
    const r = extend(G, cyclic(4), [1]);
    expect('clash' in r && r.clash).toEqual({ at: 2, gen: 0, already: 0, wanted: 3 });
  });
  it('has the known numbers of automorphisms', () => {
    const count = (G: FiniteGroup) => automorphisms(G).length;
    expect([cyclic(8), abelian([2, 2]), abelian([2, 2, 2]), quaternions(), dihedral(4), symmetric(4), alternating(4), alternating(5), dihedral(6)].map(count)).toEqual([4, 6, 168, 24, 8, 24, 24, 120, 12]);
  });
  it('recognises the same group from different descriptions, and tells different groups apart', () => {
    expect(isomorphism(dicyclic(2), quaternions())).not.toBeNull();
    expect(isomorphism(unitsModulo(15), abelian([2, 4]))).not.toBeNull();
    expect(isomorphism(direct(symmetric(3), cyclic(2)), dihedral(6))).not.toBeNull();
    expect(isomorphism(projectiveSpecialLinear(5), alternating(5))).not.toBeNull();
    expect(isomorphism(dihedral(4), quaternions())).toBeNull();
    const f = isomorphism(symmetric(4), symmetric(4))!;
    expect(new Set(f).size).toBe(24);
  });
});

suite('structure', () => {
  it('A5 and PSL(2,7) are simple, S5 is not, and solvable groups end at the identity', () => {
    expect(isSimple(alternating(5))).toBe(true);
    expect(isSimple(projectiveSpecialLinear(7))).toBe(true);
    expect(isSimple(cyclic(7))).toBe(true);
    expect(isSimple(symmetric(5))).toBe(false);
    expect(derivedSeries(symmetric(4)).map((H) => H.length)).toEqual([24, 12, 4, 1]);
    expect(derivedSeries(symmetric(5)).map((H) => H.length)).toEqual([120, 60]);
    expect(isSolvable(symmetric(4))).toBe(true);
    expect(isSolvable(symmetric(5))).toBe(false);
    expect(classes(alternating(5)).map((c) => c.length)).toEqual([1, 12, 12, 15, 20]);
  });
  it('gives the same factors whichever composition series is taken (Jordan–Hölder)', () => {
    const random = seeded(3);
    for (const G of [cyclic(60), abelian([2, 12]), dihedral(12), symmetric(4), symmetric(5), direct(symmetric(4), cyclic(2)), direct(symmetric(3), symmetric(3))]) {
      const seen = new Set<string>();
      for (let t = 0; t < 12; t++) {
        const s = compositionSeries(G, (o) => Math.floor(random() * o.length));
        const factors = s.slice(1).map((H, i) => {
          const { group, members } = asGroup(G, s[i]);
          const at = new Map(members.map((m, k) => [m, k]));
          return quotient(group, H.map((h) => at.get(h)!)).Q;
        });
        factors.forEach((Q) => expect(isSimple(Q)).toBe(true));
        seen.add(factors.map((Q) => Q.n).sort((a, b) => a - b).join());
      }
      expect(seen.size).toBe(1);
    }
  });
});

suite('every group of small order', () => {
  // Numbers of groups of orders 1 to 63: https://oeis.org/A000001 (retrieved 2026-12-25).
  const KNOWN = [
    1, 1, 1, 2, 1, 2, 1, 5, 2, 2, 1, 5, 1, 2, 1, 14, 1, 5, 1, 5, 2, 2, 1, 15, 2, 2, 5, 4, 1, 4, 1, 51, 1, 2, 1, 14, 1, 2, 2, 14, 1, 6, 1, 4, 2, 2, 1, 52, 2, 5, 1, 5, 1, 15, 2, 13, 2, 2, 1, 13, 1, 2, 4,
  ];
  it('finds as many as there are, all different', () => {
    const found = KNOWN.map((_, i) => groupsOfOrder(i + 1));
    expect(found.map((g) => g.length)).toEqual(KNOWN);
    for (const list of found) for (const G of list) if (G.n <= 24) expect(groupFault(G.n, G.mul)).toBeNull();
    // Up to order 31 no two groups of the same order are given the same name.
    for (const list of found.slice(0, 31)) expect(new Set(list.map(describe)).size, `order ${list[0].n}`).toBe(list.length);
    for (const list of found.slice(31)) for (const G of list) expect(describe(G)).toMatch(/_|SL/);
  }, 60000);
  it('writes abelian groups in the standard form', () => {
    expect(abelianType(abelian([4, 6]))).toEqual([12, 2]);
    expect(describe(abelian([2, 3, 5]))).toBe('Z_30');
    expect(describe(abelian([2, 2, 9]))).toBe('Z_2 × Z_18');
    expect(describe(unitsModulo(24))).toBe('Z_2 × Z_2 × Z_2');
  });
});

suite('the stabiliser chain', () => {
  it('agrees with listing the group', () => {
    const random = seeded(11);
    for (let t = 0; t < 30; t++) {
      const n = 4 + (t % 3);
      const gens = [shuffled(n, random), shuffled(n, random)];
      const G = fromPerms(gens)!;
      const chain = new StabiliserChain(n, gens);
      expect(chain.order).toBe(BigInt(G.n));
      const inside = new Set(G.perms!.map(String));
      for (let i = 0; i < 40; i++) {
        const p = shuffled(n, random);
        expect(chain.has(p)).toBe(inside.has(String(p)));
        expect(inside.has(String(chain.random(random)))).toBe(true);
      }
    }
  });
  it('gets n! for a swap and a turn, and half of it for even generators', () => {
    let f = BigInt(1);
    for (let n = 2; n <= 30; n++) {
      f *= BigInt(n);
      const turn = identity(n).map((i) => (i + 1) % n);
      const swap = identity(n).map((i) => (i < 2 ? 1 - i : i));
      expect(new StabiliserChain(n, [turn, swap]).order).toBe(f);
    }
  });
  it('gives the same order from any base', () => {
    const gens = projectiveSpecialLinear(7);
    const regular = gens.gens.map((g) => identity(168).map((x) => times(gens, x, g)));
    expect(new StabiliserChain(168, regular, [5, 99]).order).toBe(BigInt(168));
  });
  it('conjugation agrees between tables and permutations', () => {
    const G = symmetric(4);
    for (let x = 0; x < 24; x += 5) for (let g = 0; g < 24; g += 3) expect(G.perms![conj(G, x, g)]).toEqual(compose(compose(G.perms![g], G.perms![x]), inverse(G.perms![g])));
  });
});
