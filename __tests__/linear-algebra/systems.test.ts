import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { F_ZERO, fAdd as addF, fEquals, fFormat, fMul as mulF, frac, fToNumber, type Fraction } from '@/lib/linear-algebra/fraction';
import { applyRowOp, fMatVec, rref, solveExact, toFractions, type FMatrix } from '@/lib/linear-algebra/elimination';
import { conditionNumber } from '@/lib/linear-algebra/decompositions';
import {
  describeBackStep,
  floatEliminate,
  formatAffine,
  formatEquation,
  formatSig,
  hilbert,
  hilbertCondition,
  hilbertExact,
  hilbertInverse,
  hilbertRun,
  interpolateRowOp,
  lineInBox,
  parseEquation,
  planElimination,
  planeInBox,
  relativeError,
  roundSig,
  solutionText,
  systemCondition,
  systemVerdict,
  tinyPivotSystem,
  uniqueSolution,
} from '@/lib/linear-algebra/systems';

const F = (rows: number[][]): FMatrix => rows.map((r) => r.map((x) => frac(x)));
const V = (xs: number[]): Fraction[] => xs.map((x) => frac(x));
const show = (xs: Fraction[]) => xs.map(fFormat).join(', ');

describe('parseEquation', () => {
  it('reads coefficients, signs and decimals', () => {
    const p = parseEquation('2x − y + 3z = 4', 3);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(show(p.coefficients)).toBe('2, −1, 3');
    expect(fFormat(p.rhs)).toBe('4');
  });

  it('accepts hyphen minus, no spaces, missing coefficients and decimals exactly', () => {
    const p = parseEquation('-x+0.25y=-1.5', 2);
    expect(p.ok && show(p.coefficients)).toBe('−1, 1/4');
    expect(p.ok && fFormat(p.rhs)).toBe('−3/2');
    const q = parseEquation('  .5 x  -  y  =  3.  ', 2);
    expect(q.ok && show(q.coefficients)).toBe('1/2, −1');
    expect(q.ok && fFormat(q.rhs)).toBe('3');
  });

  it('moves terms across and collects repeats', () => {
    const p = parseEquation('x + 2 = 3y - x + 5', 2);
    expect(p.ok && show(p.coefficients)).toBe('2, −3');
    expect(p.ok && fFormat(p.rhs)).toBe('3');
    const q = parseEquation('2*x + 3·y = 0', 2);
    expect(q.ok && show(q.coefficients)).toBe('2, 3');
    const r = parseEquation('X + Y + Z = 1', 3);
    expect(r.ok && show(r.coefficients)).toBe('1, 1, 1');
  });

  it('allows an equation with no unknowns left (0 = 5)', () => {
    const p = parseEquation('x - x = 5', 2);
    expect(p.ok && show(p.coefficients)).toBe('0, 0');
    expect(p.ok && fFormat(p.rhs)).toBe('5');
  });

  it.each([
    ['', 'Type an equation'],
    ['2x + y', 'no “=”'],
    ['x = y = 1', 'more than one'],
    ['= 3', 'empty'],
    ['x + y =', 'empty'],
    ['2x + + y = 1', 'Two signs'],
    ['2x + = 1', 'nothing after'],
    ['x^2 + y = 1', 'Powers'],
    ['xy = 1', 'multiplies two unknowns'],
    ['x2 = 1', 'number before the unknown'],
    ['2 3x = 1', 'Two numbers'],
    ['x + w = 1', 'not one of the unknowns'],
    ['x + z = 1', 'not one of the unknowns'],
    ['1/2x = 1', 'decimals'],
    ['2(x + y) = 1', 'Brackets'],
    ['2x $ y = 1', 'Unexpected'],
    ['2* = 1', 'multiplication sign'],
  ])('rejects %j with a reason', (text, reason) => {
    const p = parseEquation(text, 2);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.reason).toContain(reason);
  });

  it('round-trips through formatEquation', () => {
    const rng = seededRng(7);
    for (let trial = 0; trial < 200; trial++) {
      const c = [0, 1, 2].map(() => frac(Math.floor(rng() * 21) - 10, 1 + Math.floor(rng() * 4)));
      const rhs = frac(Math.floor(rng() * 21) - 10, 1 + Math.floor(rng() * 4));
      const text = formatEquation(c, rhs);
      // formatEquation writes fractions as (3/2)x; the parser takes decimals, so check by value instead.
      const decimalText = text.replace(/\((\d+)\/(\d+)\)/g, (_, a, b) => String(Number(a) / Number(b)));
      const exactDecimals = c.every((f) => [1, 2, 4].includes(Number(f.d)));
      if (!exactDecimals || ![1, 2, 4].includes(Number(rhs.d))) continue;
      const p = parseEquation(decimalText.replace(/= (−?)(\d+)\/(\d+)/, (_, s, a, b) => `= ${s}${Number(a) / Number(b)}`), 3);
      expect(p.ok).toBe(true);
      if (!p.ok) continue;
      p.coefficients.forEach((x, j) => expect(fEquals(x, c[j])).toBe(true));
      expect(fEquals(p.rhs, rhs)).toBe(true);
    }
  });
});

describe('formatting', () => {
  it('writes equations in ordinary algebra', () => {
    expect(formatEquation(V([2, -1, 3]), frac(4))).toBe('2x − y + 3z = 4');
    expect(formatEquation(V([0, 0]), frac(5))).toBe('0 = 5');
    expect(formatEquation([frac(-3, 2), F_ZERO], frac(-1, 3))).toBe('−(3/2)x = −1/3');
    expect(formatEquation(V([0, -1, 1]), frac(0))).toBe('−y + z = 0');
  });

  it('writes affine expressions', () => {
    expect(formatAffine({ constant: frac(2), params: [frac(-1, 2), frac(1)] }, ['s', 't'])).toBe('2 − (1/2)s + t');
    expect(formatAffine({ constant: F_ZERO, params: [frac(-1)] }, ['t'])).toBe('−t');
    expect(formatAffine({ constant: F_ZERO, params: [F_ZERO] }, ['t'])).toBe('0');
  });

  it('formats significant figures without dust', () => {
    expect(formatSig(-9999, 3)).toBe('−10000');
    expect(formatSig(2.5e6, 3)).toBe('2.5 × 10⁶');
    expect(formatSig(1e6, 3)).toBe('10⁶');
    expect(formatSig(0.9999, 3)).toBe('1');
    expect(formatSig(1.00010001, 8)).toBe('1.0001');
    expect(formatSig(1e-12, 4)).toBe('10⁻¹²');
    expect(formatSig(1.5e-7, 4)).toBe('1.5 × 10⁻⁷');
    expect(formatSig(-0, 4)).toBe('0');
    expect(formatSig(1e-17, 3)).toBe('10⁻¹⁷');
    expect(formatSig(NaN)).toBe('—');
    expect(formatSig(Infinity)).toBe('—');
    expect(formatSig(123456, 3)).toBe('123000');
    expect(roundSig(-1e-20, 3)).toBe(-1e-20);
    expect(Object.is(roundSig(-0, 3), 0)).toBe(true);
    expect(roundSig(2 / 3, 3)).toBe(0.667);
    expect(roundSig(2 / 3)).toBe(2 / 3);
  });
});

describe('systemVerdict', () => {
  it.each([
    [[[1, 2], [3, -1]], [5, 1], 'unique', 'cross at a single point'],
    [[[1, 2], [2, 4]], [4, 3], 'none', 'parallel'],
    [[[1, 2], [2, 4]], [4, 8], 'infinite', 'same line'],
    [[[0, 0], [0, 0]], [0, 0], 'infinite', 'every point of the plane'],
    [[[0, 0], [1, 1]], [3, 1], 'none', 'Equation 1 says 0 = 3'],
    [[[0, 0], [1, 1]], [0, 1], 'infinite', 'whole line of the other'],
  ])('2 unknowns: %j x = %j', (a, b, kind, words) => {
    const v = systemVerdict(F(a), V(b));
    expect(v.kind).toBe(kind);
    expect(v.geometry).toContain(words);
  });

  it.each([
    [[[1, 1, 1], [2, 2, 1], [1, 3, 2]], [6, 9, 13], 'unique', 'single point', 0],
    [[[1, 0, 1], [0, 1, 1], [1, 1, 2]], [1, 1, 2], 'infinite', 'common line', 1],
    [[[1, 1, 1], [2, 2, 2], [1, -1, 0]], [1, 2, 0], 'infinite', 'same plane, which crosses', 1],
    [[[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 2, 3], 'infinite', 'same plane', 2],
    [[[1, 0, 1], [0, 1, 1], [1, 1, 2]], [1, 1, 5], 'none', 'triangular tube', 0],
    [[[1, 1, 1], [1, 1, 1], [1, -1, 0]], [1, 2, 0], 'none', 'Equations 1 and 2 are parallel planes', 0],
    [[[1, 1, 1], [2, 2, 2], [3, 3, 3]], [1, 1, 3], 'none', 'planes are parallel', 0],
    [[[0, 0, 0], [0, 0, 0], [0, 0, 0]], [0, 0, 0], 'infinite', 'every point of space', 3],
    [[[1, 2, 3], [0, 0, 0], [4, 5, 6]], [1, 0, 2], 'infinite', 'says 0 = 0', 1],
  ])('3 unknowns: %j x = %j', (a, b, kind, words, free) => {
    const v = systemVerdict(F(a), V(b));
    expect(v.kind).toBe(kind);
    expect(v.geometry).toContain(words);
    expect(v.freeCount).toBe(free);
  });

  it('agrees with solveExact on random small integer systems', () => {
    const rng = seededRng(11);
    for (let trial = 0; trial < 300; trial++) {
      const n = trial % 2 === 0 ? 2 : 3;
      // Small entries and some forced dependence so all three cases occur.
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(rng() * 5) - 2));
      if (rng() < 0.4) a[n - 1] = a[0].map((x, j) => x * 2 + (n === 3 ? a[1][j] : 0));
      const b = Array.from({ length: n }, () => Math.floor(rng() * 5) - 2);
      const v = systemVerdict(F(a), V(b));
      expect(v.kind).toBe(solveExact(F(a), V(b)).kind);
      expect(v.geometry.length).toBeGreaterThan(10);
    }
  });
});

describe('planElimination', () => {
  it('needs a swap and finds the unique solution by back-substitution', () => {
    const plan = planElimination(F([[1, 1, 1], [2, 2, 1], [1, 3, 2]]), V([6, 9, 13]));
    expect(plan.forward.some((s) => s.op.kind === 'swap')).toBe(true);
    expect(plan.forward.every((s) => s.op.kind !== 'scale')).toBe(true);
    expect(solutionText(plan)).toBe('(x, y, z) = (1, 2, 3)');
    expect(plan.back.map((s) => s.variable)).toEqual([2, 1, 0]);
    expect(describeBackStep(plan, plan.back[0])).toBe('R₃: −z = −3, so z = 3');
  });

  it('marks the contradiction row', () => {
    const plan = planElimination(F([[1, 2], [2, 4]]), V([4, 3]));
    expect(plan.verdict.kind).toBe('none');
    expect(plan.contradictionRow).toBe(1);
    expect(formatEquation(plan.echelon[1].slice(0, 2), plan.echelon[1][2])).toBe('0 = −5');
    expect(plan.back).toEqual([]);
    expect(solutionText(plan)).toBeNull();
  });

  it('writes free variables as parameters', () => {
    const plan = planElimination(F([[1, 2], [2, 4]]), V([4, 8]));
    expect(plan.parameters).toEqual(['t']);
    expect(describeBackStep(plan, plan.back[0])).toBe('y has no pivot, so it is free: call it t');
    expect(solutionText(plan)).toBe('(x, y) = (4, 0) + t(−2, 1)');
    const plane = planElimination(F([[1, 1, 1], [2, 2, 2], [3, 3, 3]]), V([1, 2, 3]));
    expect(solutionText(plane)).toBe('(x, y, z) = (1, 0, 0) + s(−1, 1, 0) + t(−1, 0, 1)');
  });

  it('matches solveExact and satisfies Ax = b for every parameter value, on random systems', () => {
    const rng = seededRng(5);
    for (let trial = 0; trial < 300; trial++) {
      const n = trial % 2 === 0 ? 2 : 3;
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(rng() * 7) - 3));
      if (rng() < 0.5) a[n - 1] = a[0].map((x) => x * (Math.floor(rng() * 3) - 1));
      const b = Array.from({ length: n }, () => Math.floor(rng() * 7) - 3);
      const A = F(a);
      const plan = planElimination(A, V(b));
      const exact = solveExact(A, V(b));
      expect(plan.verdict.kind).toBe(exact.kind);
      expect(plan.contradictionRow !== null).toBe(exact.kind === 'none');
      if (exact.kind === 'none') continue;
      // Choose parameter values and check A x = b exactly.
      for (let k = 0; k < 3; k++) {
        const ts = plan.parameters.map(() => frac(Math.floor(rng() * 9) - 4, 1 + Math.floor(rng() * 3)));
        const x = plan.solution.map((v) => v.params.reduce((s, p, q) => addF(s, mulF(p, ts[q])), v.constant));
        const ax = fMatVec(A, x);
        ax.forEach((v, i) => expect(fEquals(v, frac(b[i]))).toBe(true));
      }
      if (exact.kind === 'unique') {
        plan.solution.forEach((v, j) => expect(fEquals(v.constant, exact.solution[j])).toBe(true));
      } else {
        // At parameters 0 we get solveExact's particular solution; each direction is its null vector.
        plan.solution.forEach((v, j) => expect(fEquals(v.constant, exact.particular[j])).toBe(true));
        exact.nullBasis.forEach((vec, k) => vec.forEach((x, j) => expect(fEquals(plan.solution[j].params[k], x)).toBe(true)));
      }
      // The forward steps replay.
      let cur = plan.start;
      for (const s of plan.forward) cur = applyRowOp(cur, s.op);
      cur.forEach((r, i) => r.forEach((x, j) => expect(fEquals(x, plan.echelon[i][j])).toBe(true)));
    }
  });
});

describe('interpolateRowOp', () => {
  it('keeps the solution on every line part-way through each step', () => {
    const rng = seededRng(3);
    for (let trial = 0; trial < 100; trial++) {
      const n = trial % 2 === 0 ? 2 : 3;
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(rng() * 9) - 4));
      const b = Array.from({ length: n }, () => Math.floor(rng() * 9) - 4);
      const sol = uniqueSolution(F(a), V(b));
      if (!sol) continue;
      const x = sol.map(fToNumber);
      const aug = F(a).map((r, i) => [...r, frac(b[i])]);
      const { steps } = rref(aug, { columnLimit: n });
      let before = aug;
      for (const s of steps) {
        for (const t of [0, 0.3, 0.5, 0.8, 1]) {
          const m = interpolateRowOp(before, s.op, t);
          m.forEach((row) => {
            const lhs = row.slice(0, n).reduce((acc, v, j) => acc + v * x[j], 0);
            expect(lhs).toBeCloseTo(row[n], 9);
          });
        }
        const end = interpolateRowOp(before, s.op, 1);
        end.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(fToNumber(s.matrix[i][j]), 12)));
        before = s.matrix;
      }
    }
  });
});

describe('floating-point elimination', () => {
  it('the classic tiny pivot: wrong without pivoting, right with it (ε = 10⁻⁴, 3 digits)', () => {
    const { aug, exact } = tinyPivotSystem(4);
    expect(show(exact)).toBe('10000/9999, 9998/9999');
    const bad = floatEliminate(aug, { digits: 3, pivoting: false });
    const good = floatEliminate(aug, { digits: 3, pivoting: true });
    expect(bad.x).toEqual([0, 1]);
    expect(good.x).toEqual([1, 1]);
    expect(good.steps[0].kind).toBe('swap');
    const truth = exact.map(fToNumber);
    expect(relativeError(bad.x as number[], truth)).toBeGreaterThan(0.9);
    expect(relativeError(good.x as number[], truth)).toBeLessThan(1e-3);
    // The multiplier without pivoting is 1/ε = 10⁴, and the update 1 − 10⁴ rounds to −10⁴.
    const ops = bad.steps[0].ops;
    expect(ops[0]).toMatchObject({ kind: 'multiplier', rounded: 10000 });
    expect(ops[1]).toMatchObject({ kind: 'update', col: 1, exact: -9999, rounded: -10000 });
  });

  it('pivoting stays accurate for every ε and precision; no pivoting fails once ε is small', () => {
    for (let k = 1; k <= 12; k++) {
      const { aug, exact } = tinyPivotSystem(k);
      const truth = exact.map(fToNumber);
      for (let digits = 3; digits <= 16; digits++) {
        const good = floatEliminate(aug, { digits, pivoting: true });
        expect(good.failure).toBeNull();
        expect(relativeError(good.x as number[], truth)).toBeLessThan(10 ** (1 - digits) * 5);
        const bad = floatEliminate(aug, { digits, pivoting: false });
        expect(bad.x?.every(Number.isFinite)).toBe(true);
        if (k >= digits + 1) expect(relativeError(bad.x as number[], truth)).toBeGreaterThan(0.5);
      }
    }
  });

  it('in double precision with pivoting, solves random systems accurately', () => {
    const rng = seededRng(19);
    for (let trial = 0; trial < 100; trial++) {
      const n = 2 + (trial % 5);
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => rng() * 10 - 5));
      const x = Array.from({ length: n }, () => rng() * 4 - 2);
      const b = a.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
      const out = floatEliminate(
        a.map((r, i) => [...r, b[i]]),
        { pivoting: true },
      );
      expect(relativeError(out.x as number[], x)).toBeLessThan(1e-8 * systemCondition(a));
    }
  });

  it('reports a zero pivot without pivoting, and a singular matrix either way', () => {
    const zeroPivot = floatEliminate(
      [
        [0, 1, 1],
        [1, 1, 2],
      ],
      { pivoting: false },
    );
    expect(zeroPivot.x).toBeNull();
    expect(zeroPivot.failure).toContain('without row swaps');
    expect(floatEliminate([[0, 1, 1], [1, 1, 2]], { pivoting: true }).x).toEqual([1, 1]);
    const singular = floatEliminate(
      [
        [1, 2, 3],
        [2, 4, 6],
      ],
      { pivoting: true },
    );
    expect(singular.x).toBeNull();
    expect(singular.failure).toContain('singular');
    const zero = floatEliminate(
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
      { pivoting: false, digits: 3 },
    );
    expect(zero.failure).toContain('singular');
  });
});

describe('Hilbert matrix', () => {
  it('the closed-form inverse is exact', () => {
    for (const n of [1, 2, 3, 5, 8]) {
      const H = hilbertExact(n);
      const inv = hilbertInverse(n).map((r) => r.map((x) => frac(x)));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const e = H[i].reduce((s, v, k) => addF(s, mulF(v, inv[k][j])), F_ZERO);
          expect(fFormat(e)).toBe(i === j ? '1' : '0');
        }
    }
    expect(hilbertInverse(3)).toEqual([
      [BigInt(9), BigInt(-36), BigInt(30)],
      [BigInt(-36), BigInt(192), BigInt(-180)],
      [BigInt(30), BigInt(-180), BigInt(180)],
    ]);
  });

  it('has the published condition numbers, and agrees with the SVD for small n', () => {
    // κ₂(H₄) ≈ 1.5514 × 10⁴ and κ₂(H₈) ≈ 1.5258 × 10¹⁰ (standard values, e.g. Higham, Accuracy and
    // Stability of Numerical Algorithms, and MATLAB's cond(hilb(n))).
    expect(hilbertCondition(4) / 1.5514e4).toBeCloseTo(1, 3);
    expect(hilbertCondition(8) / 1.5258e10).toBeCloseTo(1, 3);
    expect(hilbertCondition(2)).toBeCloseTo(19.2815, 3);
    for (let n = 2; n <= 8; n++) expect(conditionNumber(hilbert(n)) / hilbertCondition(n)).toBeCloseTo(1, 5);
    // Grows by a factor of roughly 30 per step.
    for (let n = 3; n <= 12; n++) {
      const ratio = hilbertCondition(n) / hilbertCondition(n - 1);
      expect(ratio).toBeGreaterThan(15);
      expect(ratio).toBeLessThan(45);
    }
    expect(hilbertCondition(12)).toBeGreaterThan(1e16);
  });

  it('the error in solving Hx = b grows with n but stays within κ times the rounding unit', () => {
    let last = 0;
    const runs = Array.from({ length: 11 }, (_, k) => hilbertRun(k + 2));
    for (const r of runs) {
      expect(r.x).not.toBeNull();
      expect(Number.isFinite(r.error)).toBe(true);
      expect(r.error).toBeLessThan(Math.max(1e-13, r.condition * 1e-14));
      last = Math.max(last, r.error);
    }
    expect(runs[0].error).toBeLessThan(1e-13);
    expect(runs[10].error).toBeGreaterThan(1e-3);
    expect(runs[6].error).toBeGreaterThan(runs[0].error);
  });
});

describe('systemCondition', () => {
  it('is Infinity for singular and zero matrices and 1 for rotations', () => {
    expect(systemCondition([[0, 0], [0, 0]])).toBe(Infinity);
    expect(systemCondition([[1, 2], [2, 4]])).toBe(Infinity);
    expect(systemCondition([[0, -1], [1, 0]])).toBeCloseTo(1, 12);
    expect(systemCondition(toFractions([[1, 0], [0, 1e-4]]).map((r) => r.map(fToNumber)))).toBeCloseTo(1e4, 6);
  });
});

describe('3D helpers', () => {
  it('a plane cut by a cube: vertices on the plane, inside the cube, in order', () => {
    const rng = seededRng(23);
    for (let trial = 0; trial < 200; trial++) {
      const n = [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1];
      const c = rng() * 4 - 2;
      const poly = planeInBox(n, c, 2);
      for (const p of poly) {
        expect(n[0] * p[0] + n[1] * p[1] + n[2] * p[2]).toBeCloseTo(c, 9);
        p.forEach((v) => expect(Math.abs(v)).toBeLessThanOrEqual(2 + 1e-9));
      }
      if (poly.length >= 3) {
        // Convex and consistently ordered: every turn has the same orientation about n.
        const signs = poly.map((p, i) => {
          const q = poly[(i + 1) % poly.length];
          const r = poly[(i + 2) % poly.length];
          const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
          const v = [r[0] - q[0], r[1] - q[1], r[2] - q[2]];
          const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          return Math.sign(w[0] * n[0] + w[1] * n[1] + w[2] * n[2]);
        });
        expect(new Set(signs.filter((s) => s !== 0)).size).toBeLessThanOrEqual(1);
      }
    }
    expect(planeInBox([0, 0, 1], 0, 1)).toHaveLength(4);
    expect(planeInBox([0, 0, 1], 5, 1)).toEqual([]);
    expect(planeInBox([0, 0, 0], 0, 1)).toEqual([]);
    expect(planeInBox([1, 1, 1], 0, 1)).toHaveLength(6);
  });

  it('a line clipped to a cube', () => {
    const seg = lineInBox([0, 0, 0], [1, 2, 0], 2);
    expect(seg?.[0]).toEqual([-1, -2, 0]);
    expect(seg?.[1]).toEqual([1, 2, 0]);
    expect(lineInBox([5, 0, 0], [0, 1, 0], 2)).toBeNull();
    expect(lineInBox([0, 0, 0], [0, 0, 0], 2)).toBeNull();
  });
});
