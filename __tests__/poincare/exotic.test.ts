import { describe, expect, it } from 'vitest';
import {
  alexanderAtOne,
  analyseBrieskorn,
  bernoulli,
  bP4kOrder,
  bPOrder,
  brieskornGraph,
  brieskornPi1,
  cokerJOrder,
  groupDigits,
  imageOfJOrder,
  milnorSignature,
  residueCounts,
  stableStemOrder,
  thetaEntry,
} from '@/lib/poincare/exotic';
import { abelianise, enumerateCosets } from '@/lib/poincare/groups';

const big = (x: number) => BigInt(x);

describe('Bernoulli numbers', () => {
  it('B₂ … B₂₀ are the textbook values', () => {
    const expected: [number, number, number][] = [
      [2, 1, 6],
      [4, -1, 30],
      [6, 1, 42],
      [8, -1, 30],
      [10, 5, 66],
      [12, -691, 2730],
      [14, 7, 6],
      [16, -3617, 510],
      [18, 43867, 798],
      [20, -174611, 330],
    ];
    for (const [n, p, q] of expected) {
      const b = bernoulli(n);
      expect(b).not.toBeNull();
      expect(b!.num).toBe(big(p));
      expect(b!.den).toBe(big(q));
    }
  });

  it('odd Bernoulli numbers beyond B₁ vanish, and bad input is null', () => {
    for (const n of [3, 5, 7, 21]) expect(bernoulli(n)!.num).toBe(big(0));
    expect(bernoulli(-1)).toBeNull();
    expect(bernoulli(2.5)).toBeNull();
  });
});

describe('bP₄ₖ', () => {
  it('matches the published orders 28, 992, 8128, 261 632', () => {
    expect(bP4kOrder(2)).toBe(big(28));
    expect(bP4kOrder(3)).toBe(big(992));
    expect(bP4kOrder(4)).toBe(big(8128));
    // |bP₂₀| = 261 632 (so that |Θ₁₉| = 2 · 261 632 = 523 264, the published value). The figure
    // 130 816 sometimes quoted is half of this.
    expect(bP4kOrder(5)).toBe(big(261632));
    expect(bP4kOrder(6)).toBe(big(1024) * big(2047) * big(691));
  });

  it('agrees with the form a_k · 2^(2k−2)(2^(2k−1) − 1) · numerator(|B₂ₖ|/4k)', () => {
    for (let k = 2; k <= 40; k++) {
      const b = bernoulli(2 * k)!;
      const absNum = b.num < 0 ? -b.num : b.num;
      // numerator of |B₂ₖ| / (4k) in lowest terms
      let x = absNum;
      let y = big(4 * k) * b.den;
      let g1 = x;
      let g2 = y;
      while (g2 !== big(0)) [g1, g2] = [g2, g1 % g2];
      x /= g1;
      y /= g1;
      const a = k % 2 === 0 ? big(1) : big(2);
      const alt = a * big(2) ** big(2 * k - 2) * (big(2) ** big(2 * k - 1) - big(1)) * x;
      expect(bP4kOrder(k)).toBe(alt);
    }
  });

  it('is null where the formula does not apply', () => {
    expect(bP4kOrder(1)).toBeNull();
    expect(bP4kOrder(0)).toBeNull();
    expect(bP4kOrder(2.5)).toBeNull();
  });

  it('bPₘ in the other dimensions', () => {
    expect(bPOrder(6)).toBe(big(1));
    expect(bPOrder(10)).toBe(big(2));
    expect(bPOrder(14)).toBe(big(1));
    expect(bPOrder(18)).toBe(big(2));
    expect(bPOrder(9)).toBe(big(1));
    expect(bPOrder(22)).toBeNull();
    expect(bPOrder(1)).toBeNull();
  });
});

describe('image of J and the stable stems', () => {
  it('im J in dimensions 4k − 1 is 24, 240, 504, 480, 264', () => {
    expect([3, 7, 11, 15, 19].map(imageOfJOrder)).toEqual([24, 240, 504, 480, 264]);
    expect([1, 8, 9, 16, 17].map(imageOfJOrder)).toEqual([2, 2, 2, 2, 2]);
    expect([2, 4, 5, 6, 10, 12, 13, 14, 18, 20].map(imageOfJOrder)).toEqual(new Array(10).fill(1));
  });

  it('coker J orders match the published table (Ravenel 1986, Table A3.3)', () => {
    const expected = [1, 2, 1, 1, 1, 2, 1, 2, 4, 6, 1, 1, 3, 4, 2, 2, 8, 16, 2, 24];
    for (let n = 1; n <= 20; n++) {
      if (n === 1) {
        expect(cokerJOrder(1)).toBe(1);
        continue;
      }
      expect(cokerJOrder(n)).toBe(expected[n - 1]);
    }
    expect(stableStemOrder(0)).toBeNull();
    expect(stableStemOrder(21)).toBeNull();
  });
});

describe('Θₙ, the groups of homotopy spheres', () => {
  it('reproduces Kervaire and Milnor’s table for n = 1 … 20', () => {
    const published: (number | null)[] = [1, 1, 1, null, 1, 1, 28, 2, 8, 6, 992, 1, 3, 2, 16256, 2, 16, 16, 523264, 24];
    for (let n = 1; n <= 20; n++) {
      const e = thetaEntry(n)!;
      const want = published[n - 1];
      if (want === null) expect(e.order).toBeNull();
      else expect(e.order).toBe(big(want));
    }
    expect(thetaEntry(4)!.status).toBe('unknown');
    expect(thetaEntry(3)!.status).toBe('perelman');
    expect(thetaEntry(6)!.kervaireHalves).toBe(true);
    expect(thetaEntry(14)!.kervaireHalves).toBe(true);
    expect(thetaEntry(10)!.kervaireHalves).toBe(false);
  });

  it('factorises as |bPₙ₊₁| × |coker Jₙ| (halved in the Kervaire dimensions)', () => {
    for (let n = 5; n <= 20; n++) {
      const e = thetaEntry(n)!;
      expect(e.order! * (e.kervaireHalves ? big(2) : big(1))).toBe(e.bP! * big(e.cokerJ!));
    }
  });

  it('is null outside 1 … 20', () => {
    expect(thetaEntry(0)).toBeNull();
    expect(thetaEntry(21)).toBeNull();
  });
});

describe('Brieskorn’s graph criterion', () => {
  it('Σ(2, 3, 5) is a homology sphere with π₁ of order 120 (the Poincaré sphere)', () => {
    const r = analyseBrieskorn([2, 3, 5])!;
    expect(r.dimension).toBe(3);
    expect(r.graph.homologySphere).toBe(true);
    expect(r.alexander!.value).toBe(big(1));
    expect(r.finiteFundamentalGroup).toBe(true);
    expect(r.topologicalSphere).toBe(false);
    expect(r.signature!.signature).toBe(-8); // the Milnor fibre has form −E₈
    const p = brieskornPi1([2, 3, 5])!;
    expect(enumerateCosets(p, [], 5000).index).toBe(120);
    expect(abelianise(p)).toEqual({ rank: 0, torsion: [] });
  });

  it('Σ(2, 3, 7) is a homology sphere with infinite π₁', () => {
    const r = analyseBrieskorn([2, 3, 7])!;
    expect(r.graph.homologySphere).toBe(true);
    expect(r.finiteFundamentalGroup).toBe(false);
    expect(enumerateCosets(brieskornPi1([2, 3, 7])!, [], 3000).index).toBeNull();
  });

  it('Σ(2, 2, 2) is not a homology sphere: |H₁| = |Δ(1)| = 2 (it is ℝP³)', () => {
    const r = analyseBrieskorn([2, 2, 2])!;
    expect(r.graph.homologySphere).toBe(false);
    expect(r.alexander!.value).toBe(big(2));
    expect(brieskornPi1([2, 2, 2])).toBeNull();
  });

  it('Σ(2, 3, 6) has Δ(1) = 0', () => {
    expect(alexanderAtOne([2, 3, 6])!.zero).toBe(true);
  });

  it('Σ(6k − 1, 3, 2, 2, 2) is a topological 7-sphere of class k in Θ₇ (σ = 8k), k = 1 … 28', () => {
    for (let k = 1; k <= 28; k++) {
      const r = analyseBrieskorn([6 * k - 1, 3, 2, 2, 2])!;
      expect(r.dimension).toBe(7);
      expect(r.graph.clause).toBe('two-isolated'); // 6k − 1 and 3 are coprime to everything else
      expect(r.topologicalSphere).toBe(true);
      expect(r.alexander!.value).toBe(big(1));
      expect(r.signature!.signature).toBe(8 * k);
      expect(r.signature!.total).toBe(2 * (6 * k - 2));
      expect(r.theta7Class).toBe(k % 28);
    }
  });

  it('a non-sphere: Σ(3, 3, 2, 2, 2) fails the criterion and has Δ(1) ≠ ±1', () => {
    const r = analyseBrieskorn([3, 3, 2, 2, 2])!;
    expect(r.graph.clause).toBe('fails');
    expect(r.topologicalSphere).toBe(false);
    expect(r.theta7Class).toBeNull();
    expect(r.alexander!.zero || r.alexander!.value !== big(1)).toBe(true);
  });

  it('one isolated point and an odd component of 2s passes: Σ(3, 2, 2, 2) is a 5-sphere', () => {
    const r = analyseBrieskorn([3, 2, 2, 2])!;
    expect(r.dimension).toBe(5);
    expect(r.graph.clause).toBe('odd-two-component');
    expect(r.graph.oddTwoComponent).toEqual([1, 2, 3]);
    expect(r.topologicalSphere).toBe(true);
    expect(r.alexander!.value).toBe(big(1));
  });

  it('an even component of 2s fails: Σ(3, 2, 2, 2, 2)', () => {
    const r = analyseBrieskorn([3, 2, 2, 2, 2])!;
    expect(r.graph.isolated).toEqual([0]);
    expect(r.graph.homologySphere).toBe(false);
  });

  it('agrees with Δ(1) = ±1 on every exponent list with entries 2 … 7 (3, 4 and 5 variables)', () => {
    const check = (a: number[]) => {
      const g = brieskornGraph(a)!;
      const d = alexanderAtOne(a)!;
      const unit = !d.zero && d.value === big(1);
      if (g.homologySphere !== unit) throw new Error(`disagree at ${a.join(',')}`);
    };
    const vals = [2, 3, 4, 5, 6, 7];
    for (const x of vals) for (const y of vals) for (const z of vals) check([x, y, z]);
    for (const x of vals) for (const y of vals) for (const z of vals) for (const w of vals) check([x, y, z, w]);
    const v5 = [2, 3, 4, 5, 6];
    for (const x of v5) for (const y of v5) for (const z of v5) for (const w of v5) for (const u of [2, 3]) check([x, y, z, w, u]);
  });

  it('signature counts add up and the form is even unimodular on 7-dimensional spheres', () => {
    for (const a of [
      [3, 5, 7, 2, 2],
      [7, 11, 13, 2, 2],
      [5, 3, 2, 2, 2],
    ]) {
      const s = milnorSignature(a)!;
      expect(s.total).toBe(a.reduce((p, x) => p * (x - 1), 1));
      expect(s.zero).toBe(0);
      expect(s.signature % 8).toBe(0);
    }
  });

  it('handles degenerate and oversized input without throwing', () => {
    expect(brieskornGraph([])).toBeNull();
    expect(brieskornGraph([1, 2, 3])).toBeNull();
    expect(brieskornGraph([2, 3.5, 5])).toBeNull();
    expect(analyseBrieskorn([0, 2, 3])).toBeNull();
    expect(milnorSignature([2, 3, 5, 7])).toBeNull();
    const huge = analyseBrieskorn([997, 991, 983, 977, 971])!;
    expect(huge.alexander).toBeNull();
    expect(huge.signature).toBeNull();
    expect(huge.topologicalSphere).toBe(true);
    expect(residueCounts([997, 991, 983, 977, 971])).toBeNull();
  });
});

describe('groupDigits', () => {
  it('groups in threes', () => {
    expect(groupDigits(big(523264))).toBe('523 264');
    expect(groupDigits(big(28))).toBe('28');
    expect(groupDigits(big(-1000))).toBe('−1 000');
  });
});
