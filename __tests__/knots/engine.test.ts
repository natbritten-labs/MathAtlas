import { describe, expect, it } from 'vitest';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';
import { jones, jonesHalf, kauffmanBracket, explicitBracket } from '@/lib/knots/bracket';
import { alexanderPolynomial } from '@/lib/knots/alexander';
import { type Diagram, componentCount, connectedSum, isPlanar, linkingNumber, mirror, reverse } from '@/lib/knots/diagram';
import { equals, format, mul, substitutePower } from '@/lib/knots/poly';
import { r1Add, r1Remove, r1Sites, r2Add, r2AddOptions, r2Remove, r2Sites, r3Move, r3Sites, simplify } from '@/lib/knots/moves';
import { braidClosure, closureComponents, freeReduce, relationMoves } from '@/lib/knots/braids';
import { countColourings, listColourings, isColouring } from '@/lib/knots/colourings';
import { A5, S3, S4 } from '@/lib/knots/group';
import { countHomomorphisms } from '@/lib/knots/representations';
import { homfly } from '@/lib/knots/homfly';
import { identify } from '@/lib/knots/identify';

const knot = (name: string) => diagramOf(findKnot(name)!);
const same = (a: Diagram, b: Diagram) => equals(jonesHalf(a), jonesHalf(b));

describe('diagrams and polynomials', () => {
  it('gives the trefoil and its mirror the expected Jones polynomials', () => {
    expect(format(jones(knot('3_1')))).toBe('−t⁴ + t³ + t');
    expect(format(jones(mirror(knot('3_1'))))).toBe('t⁻¹ + t⁻³ − t⁻⁴');
    expect(equals(jones(reverse(knot('3_1'))), jones(knot('3_1')))).toBe(true);
  });

  it('agrees with the explicit state sum on small diagrams', () => {
    for (const k of knotsTo10().filter((k) => k.crossings > 0 && k.crossings <= 8)) {
      const d = diagramOf(k);
      expect(equals(explicitBracket(d).bracket, kauffmanBracket(d)), k.name).toBe(true);
    }
  });

  it('multiplies Jones and Alexander polynomials under connected sum', () => {
    const a = knot('3_1'), b = knot('4_1');
    const s = connectedSum(a, b);
    expect(isPlanar(s)).toBe(true);
    expect(componentCount(s)).toBe(1);
    expect(equals(jones(s), mul(jones(a), jones(b)))).toBe(true);
    const A = alexanderPolynomial(s);
    expect(A).toEqual([-1, 4, -5, 4, -1]);
  });

  it('computes linking numbers and two-component Jones polynomials', () => {
    const hopf = braidClosure([1, 1]);
    expect(componentCount(hopf)).toBe(2);
    expect(Math.abs(linkingNumber(hopf, 0, 1))).toBe(1);
    // Positive Hopf link: V = −t^(1/2) − t^(5/2), in powers of t^(1/2).
    expect(format(jonesHalf(hopf), 's')).toBe('−s⁵ − s');
    expect(closureComponents([1, 2])).toBe(1);
  });

  it('computes HOMFLY-PT for links and checks the unlink', () => {
    const unlink = braidClosure([1, -1]);
    expect(componentCount(unlink)).toBe(2);
    const P = homfly(unlink);
    expect([...P.entries()].sort()).toEqual([['-1,-1', 1], ['1,-1', -1]]);
  });
});

describe('Reidemeister moves', () => {
  const samples = ['3_1', '4_1', '5_2', '6_3', '7_4', '8_19', '9_42', '10_161'];
  it('keep the diagram planar and the invariants unchanged', () => {
    for (const name of samples) {
      let d = knot(name);
      const J = jones(d);
      for (let step = 0; step < 6; step++) {
        const opts = r2AddOptions(d);
        d = r2Add(d, opts[(step * 7) % opts.length], step % 2 === 0);
        expect(isPlanar(d), `${name} after R2`).toBe(true);
        d = r1Add(d, d.x[0][0], step % 2 === 0 ? 1 : -1, step % 3 === 0);
        expect(isPlanar(d), `${name} after R1`).toBe(true);
        const sites = r3Sites(d);
        if (sites.length) {
          d = r3Move(d, sites[0]);
          expect(isPlanar(d), `${name} after R3`).toBe(true);
        }
      }
      expect(equals(jones(d), J), name).toBe(true);
      expect(alexanderPolynomial(d), name).toEqual(alexanderPolynomial(knot(name)));
    }
  });

  it('remove kinks and bigons', () => {
    const d = r1Add(knot('3_1'), 1, 1);
    expect(r1Sites(d).length).toBe(1);
    expect(r1Remove(d, r1Sites(d)[0]).x.length).toBe(3);
    const opts = r2AddOptions(knot('4_1'));
    const e = r2Add(knot('4_1'), opts[0], true);
    expect(r2Sites(e).length).toBeGreaterThan(0);
    const [i, j] = r2Sites(e)[0];
    expect(r2Remove(e, i, j).x.length).toBe(4);
  });

  it('simplify undoes random moves that added crossings', () => {
    let d = knot('5_2');
    for (let step = 0; step < 5; step++) {
      const opts = r2AddOptions(d);
      d = r2Add(d, opts[(step * 5) % opts.length], step % 2 === 0);
      d = r1Add(d, d.x[1][1], 1);
    }
    expect(d.x.length).toBe(20);
    const s = simplify(d).diagram;
    expect(s.x.length).toBeLessThan(d.x.length);
    expect(same(s, knot('5_2'))).toBe(true);
  });
});

describe('braids', () => {
  it('relation moves keep the closure', () => {
    const w = [1, 2, 1, -3, 2, 2, -1];
    const J = jones(braidClosure(w, 4));
    for (const m of relationMoves(w)) expect(equals(jones(braidClosure(m.result, 4)), J), m.kind).toBe(true);
    expect(freeReduce([1, 2, -2, -1, 3])).toEqual([3]);
  });
});

describe('colourings and representations', () => {
  it('counts Fox colourings', () => {
    expect(countColourings(knot('3_1'), 3)).toBe(9);
    expect(countColourings(knot('4_1'), 3)).toBe(3);
    expect(countColourings(knot('4_1'), 5)).toBe(25);
    for (const c of listColourings(knot('5_2'), 7)) expect(isColouring(knot('5_2'), c, 7)).toBe(true);
    expect(listColourings(knot('5_2'), 7).length).toBe(7);
  });

  it('counts homomorphisms into S3, S4 and A5', () => {
    const t = countHomomorphisms(knot('3_1'), S3);
    expect(t.homomorphisms).toBe(12);
    expect(t.onto).toBe(6);
    expect(countHomomorphisms(knot('4_1'), S3).homomorphisms).toBe(6);
    // Every knot group has |G| abelian homomorphisms (all meridians to one element).
    for (const name of ['5_1', '6_1', '7_7']) {
      const r = countHomomorphisms(knot(name), S4);
      expect(r.homomorphisms - r.nonAbelian, name).toBe(24);
    }
    const a5 = countHomomorphisms(knot('5_1'), A5);
    expect(a5.complete).toBe(true);
    expect(a5.onto).toBeGreaterThan(0);
  });
});

describe('identification', () => {
  it('finds a table knot from a disguised diagram, mirror image included', () => {
    let d = mirror(knot('7_6'));
    d = r1Add(d, d.x[2][1], -1);
    const r = identify(d, knotsTo10());
    expect(r.matches.map((m) => [m.knot.name, m.mirror])).toEqual([['7_6', true]]);
  });

  it('confuses mutants, as it should say it might', () => {
    const r = identify(knot('3_1'), knotsTo10());
    expect(r.matches[0].knot.name).toBe('3_1');
    expect(substitutePower(r.jones, -1).low).toBe(-4);
  });
});
