import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { det, dot, fromColumns, identity, matMul, matVec, maxAbs, matSub, norm, transpose, vSub, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { hilbert } from '@/lib/linear-algebra/systems';
import {
  angleBetween,
  angleKind,
  classicalGramSchmidt,
  gramSchmidtStages,
  hilbertExperiment,
  lauchli,
  lauchliCondition,
  lauchliExperiment,
  formatSci,
  lossOf,
  modifiedGramSchmidt,
  orthogonalityLoss,
  orthogonalVerdict,
  projectionMatrix,
  projectOntoLine,
  projectOntoSpan,
  projectWithMatrix,
  qrPicture,
  rotationAbout,
  rotationAxisAngle,
  worstAngle,
} from '@/lib/linear-algebra/orthogonality';
import { conditionNumber } from '@/lib/linear-algebra/decompositions';

const randVec = (rng: () => number, n: number): Vec => Array.from({ length: n }, () => rng() * 6 - 3);
const randMatrix = (rng: () => number, m: number, n: number): Matrix => Array.from({ length: m }, () => randVec(rng, n));
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

describe('angles', () => {
  it('matches the familiar angles', () => {
    expect(angleBetween([1, 0], [0, 2])).toBeCloseTo(Math.PI / 2, 12);
    expect(angleBetween([1, 0], [1, 1])).toBeCloseTo(Math.PI / 4, 12);
    expect(angleBetween([1, 0], [-3, 0])).toBeCloseTo(Math.PI, 12);
    expect(angleBetween([1, 2, 2], [2, 4, 4])).toBe(0);
  });

  it('never returns NaN for parallel vectors whose cosine rounds past 1', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 500; t++) {
      const u = randVec(rng, 3);
      const k = rng() * 10 + 0.01;
      expect(Number.isNaN(angleBetween(u, u.map((x) => x * k)) as number)).toBe(false);
      expect(angleBetween(u, u.map((x) => -x * k))).toBeCloseTo(Math.PI, 6);
    }
  });

  it('returns null for the zero vector and classifies the sign of the dot product', () => {
    expect(angleBetween([0, 0], [1, 2])).toBeNull();
    expect(angleKind([0, 0], [1, 2])).toBe('undefined');
    expect(angleKind([1, 2], [3, 1])).toBe('acute');
    expect(angleKind([0.3, 0.2], [-0.2, 0.3])).toBe('right');
    expect(angleKind([1, 2], [-3, 1])).toBe('obtuse');
  });

  it('agrees with |u||v| cos θ = u·v (and so with Cauchy–Schwarz)', () => {
    const rng = seededRng(12);
    for (let t = 0; t < 200; t++) {
      const u = randVec(rng, 4);
      const v = randVec(rng, 4);
      const theta = angleBetween(u, v) as number;
      expect(close(norm(u) * norm(v) * Math.cos(theta), dot(u, v), 1e-9)).toBe(true);
      expect(Math.abs(dot(u, v))).toBeLessThanOrEqual(norm(u) * norm(v) + 1e-12);
    }
  });
});

describe('projection onto a line', () => {
  it('gives the closed form and a perpendicular error', () => {
    const p = projectOntoLine([2, 3], [4, 0])!;
    expect(p.coefficient).toBeCloseTo(0.5, 12);
    expect(p.scalar).toBeCloseTo(2, 12);
    expect(p.projection).toEqual([2, 0]);
    expect(p.error).toEqual([0, 3]);
    const rng = seededRng(21);
    for (let t = 0; t < 200; t++) {
      const u = randVec(rng, 3);
      const v = randVec(rng, 3);
      const q = projectOntoLine(v, u)!;
      expect(Math.abs(dot(q.error, u))).toBeLessThan(1e-9 * Math.max(1, norm(u) * norm(v)));
    }
  });

  it('is null onto the zero vector', () => {
    expect(projectOntoLine([1, 2], [0, 0])).toBeNull();
  });
});

describe('projection onto a subspace', () => {
  it('P is symmetric and idempotent, and the error is perpendicular to every spanning vector', () => {
    const rng = seededRng(31);
    for (let t = 0; t < 100; t++) {
      const k = 1 + Math.floor(rng() * 3);
      const vectors = Array.from({ length: k }, () => randVec(rng, 4));
      const P = projectionMatrix(vectors)!;
      expect(maxAbs(matSub(P, transpose(P)))).toBeLessThan(1e-9);
      expect(maxAbs(matSub(matMul(P, P)!, P))).toBeLessThan(1e-9);
      const v = randVec(rng, 4);
      const r = projectWithMatrix(v, vectors)!;
      for (const a of vectors) expect(Math.abs(dot(r.error, a))).toBeLessThan(1e-8);
    }
  });

  it('the projection matrix and the orthonormal basis give the same point', () => {
    const rng = seededRng(32);
    for (let t = 0; t < 100; t++) {
      const vectors = [randVec(rng, 3), randVec(rng, 3)];
      const v = randVec(rng, 3);
      const a = projectWithMatrix(v, vectors)!.projection;
      const b = projectOntoSpan(v, vectors).projection;
      expect(maxAbs([vSub(a, b)])).toBeLessThan(1e-9);
    }
  });

  it('the projection is the closest point in the span', () => {
    const rng = seededRng(33);
    const vectors = [randVec(rng, 3), randVec(rng, 3)];
    const v = randVec(rng, 3);
    const best = norm(projectOntoSpan(v, vectors).error);
    for (let t = 0; t < 300; t++) {
      const s = rng() * 8 - 4;
      const u = rng() * 8 - 4;
      const w = vectors[0].map((x, i) => s * x + u * vectors[1][i]);
      expect(norm(vSub(v, w))).toBeGreaterThanOrEqual(best - 1e-12);
    }
  });

  it('dependent vectors: P = A(AᵀA)⁻¹Aᵀ does not exist, but the projection onto their span does', () => {
    const vectors = [
      [1, 2, 0],
      [2, 4, 0],
    ];
    expect(projectionMatrix(vectors)).toBeNull();
    expect(projectWithMatrix([1, 1, 1], vectors)).toBeNull();
    const s = projectOntoSpan([5, 0, 3], vectors);
    expect(s.basis).toHaveLength(1);
    expect(s.projection[0]).toBeCloseTo(1, 12);
    expect(s.projection[1]).toBeCloseTo(2, 12);
    expect(s.projection[2]).toBeCloseTo(0, 12);
    expect(projectOntoSpan([1, 2, 3], [[0, 0, 0]]).projection).toEqual([0, 0, 0]);
  });
});

describe('Gram–Schmidt stages', () => {
  it('produce an orthonormal set whose span contains the inputs', () => {
    const rng = seededRng(41);
    for (let t = 0; t < 100; t++) {
      const vectors = [randVec(rng, 3), randVec(rng, 3), randVec(rng, 3)];
      const stages = gramSchmidtStages(vectors);
      const done = stages[stages.length - 1];
      if (done.kind !== 'done') throw new Error('last stage');
      expect(done.basis).toHaveLength(3);
      expect(orthogonalityLoss(fromColumns(done.basis))).toBeLessThan(1e-12);
      expect(stages.map((s) => s.kind)).toEqual(['normalise', 'shadow', 'remainder', 'normalise', 'shadow', 'shadow', 'remainder', 'normalise', 'done']);
      // Each remainder is the input minus its shadows, and is perpendicular to the earlier q's.
      for (const s of stages) if (s.kind === 'remainder') for (const q of done.basis.slice(0, s.input)) expect(Math.abs(dot(q, s.remainder))).toBeLessThan(1e-10);
      // The shadow coefficients are the entries of R in A = QR.
      const shadows = stages.filter((s) => s.kind === 'shadow');
      for (const s of shadows) if (s.kind === 'shadow') expect(s.coefficient).toBeCloseTo(dot(done.basis[s.onto], vectors[s.input]), 9);
    }
  });

  it('report a dependent vector and skip it', () => {
    const stages = gramSchmidtStages([
      [1, 0, 0],
      [1, 1, 0],
      [3, -2, 0],
    ]);
    const kinds = stages.map((s) => s.kind);
    expect(kinds).toEqual(['normalise', 'shadow', 'remainder', 'normalise', 'shadow', 'shadow', 'remainder', 'dependent', 'done']);
    const rem = stages[6];
    if (rem.kind !== 'remainder') throw new Error('remainder');
    expect(rem.length).toBeLessThan(1e-12);
    const zero = gramSchmidtStages([[0, 0]]);
    expect(zero.map((s) => s.kind)).toEqual(['dependent', 'done']);
  });
});

describe('orthogonal matrices', () => {
  it('Rodrigues rotations are rotations whose axis and angle come back', () => {
    const rng = seededRng(51);
    for (let t = 0; t < 200; t++) {
      const raw = randVec(rng, 3);
      const axis = raw.map((x) => x / norm(raw));
      const angle = rng() * Math.PI;
      const Q = rotationAbout(axis, angle);
      const v = orthogonalVerdict(Q);
      expect(v.kind).toBe('rotation');
      expect(v.det).toBeCloseTo(1, 12);
      const back = rotationAxisAngle(Q)!;
      expect(back.angle).toBeCloseTo(angle, 6);
      expect(maxAbs(matSub(rotationAbout(back.axis, back.angle), Q))).toBeLessThan(1e-6);
      // Lengths and angles are preserved.
      const x = randVec(rng, 3);
      const y = randVec(rng, 3);
      expect(norm(matVec(Q, x)!)).toBeCloseTo(norm(x), 10);
      expect(dot(matVec(Q, x)!, matVec(Q, y)!)).toBeCloseTo(dot(x, y), 10);
    }
  });

  it('handles the identity and half turns', () => {
    expect(rotationAxisAngle(identity(3))).toEqual({ axis: [0, 0, 1], angle: 0 });
    const half = rotationAbout([0, 0.6, 0.8], Math.PI);
    const r = rotationAxisAngle(half)!;
    expect(r.angle).toBeCloseTo(Math.PI, 12);
    expect(Math.abs(dot(r.axis, [0, 0.6, 0.8]))).toBeCloseTo(1, 9);
  });

  it('tells rotations from reflections from neither', () => {
    expect(orthogonalVerdict([[1, 0], [0, -1]]).kind).toBe('turned over');
    expect(orthogonalVerdict([[0, -1], [1, 0]]).kind).toBe('rotation');
    expect(orthogonalVerdict([[1, 1], [0, 1]]).kind).toBe('not orthogonal');
    expect(rotationAxisAngle([[1, 0, 0], [0, 1, 0], [0, 0, -1]])).toBeNull();
  });
});

describe('QR for a picture', () => {
  it('A = QR, R’s entries are the dot products qᵢ·aⱼ, and Q = rotation × (reflection or not)', () => {
    const rng = seededRng(61);
    for (let t = 0; t < 200; t++) {
      const n = t % 2 === 0 ? 3 : 2;
      const A = randMatrix(rng, 3, n);
      const pic = qrPicture(A);
      expect(pic.residual).toBeLessThan(1e-10);
      expect(maxAbs(matSub(pic.dots, pic.R))).toBeLessThan(1e-10);
      expect(orthogonalVerdict(pic.rotation).kind).toBe('rotation');
      expect(pic.turnedOver).toBe(n === 3 ? det(A) < 0 : false);
      const F = [[1, 0, 0], [0, 1, 0], [0, 0, pic.turnedOver ? -1 : 1]];
      expect(maxAbs(matSub(matMul(pic.rotation, F)!, pic.Q))).toBeLessThan(1e-12);
    }
  });

  it('copes with a rank-deficient matrix and the zero matrix', () => {
    const pic = qrPicture([[1, 2, 3], [2, 4, 6], [1, 2, 3]]);
    expect(pic.residual).toBeLessThan(1e-12);
    expect(orthogonalityLoss(pic.Q)).toBeLessThan(1e-12);
    const zero = qrPicture([[0, 0], [0, 0], [0, 0]]);
    expect(zero.residual).toBe(0);
    expect(orthogonalVerdict(zero.Q).kind).toBe('rotation');
  });
});

describe('losing orthogonality', () => {
  it('all three methods agree on a well-conditioned matrix', () => {
    const rng = seededRng(71);
    const A = randMatrix(rng, 5, 4);
    const c = classicalGramSchmidt(A);
    const m = modifiedGramSchmidt(A);
    expect(maxAbs(matSub(c.Q, m.Q))).toBeLessThan(1e-10);
    expect(maxAbs(matSub(matMul(c.Q, c.R)!, A))).toBeLessThan(1e-10);
    expect(maxAbs(matSub(matMul(m.Q, m.R)!, A))).toBeLessThan(1e-10);
    const loss = lossOf(A);
    expect(Math.max(loss.classical, loss.modified, loss.householder)).toBeLessThan(1e-12);
  });

  it('classical Gram–Schmidt falls apart on the 8 × 8 Hilbert matrix; Householder does not', () => {
    // Measured: classical ≈ 1.4, modified ≈ 1.7 × 10⁻⁷, Householder ≈ 2 × 10⁻¹⁵.
    const loss = lossOf(hilbert(8));
    expect(loss.classical).toBeGreaterThan(0.1);
    expect(loss.householder).toBeLessThan(1e-13);
    expect(loss.classical / loss.householder).toBeGreaterThan(1e12);
    expect(loss.modified).toBeGreaterThan(1e3 * loss.householder);
    expect(loss.modified).toBeLessThan(1e-3 * loss.classical);
  });

  it('modified Gram–Schmidt stays within a modest multiple of u·κ(A) (Björck, 1967)', () => {
    const u = 2 ** -52;
    for (const row of hilbertExperiment(12)) {
      expect(row.modified).toBeLessThan(10 * u * row.condition + 1e-14);
      expect(row.householder).toBeLessThan(1e-13);
    }
    for (const row of lauchliExperiment([1, 2, 3, 4, 5, 6, 7, 8])) {
      expect(row.modified).toBeLessThan(10 * u * row.condition + 1e-14);
      expect(row.householder).toBeLessThan(1e-13);
    }
  });

  it('classical Gram–Schmidt on the Läuchli matrix gives two columns at 60 degrees once ε² < u', () => {
    // q₂ = (0, −1, 1, 0)/√2 and q₃ = (0, −1, 0, 1)/√2, so q₂·q₃ = 1/2 and ‖QᵀQ − I‖ = √2/2.
    const { Q } = classicalGramSchmidt(lauchli(1e-9));
    expect(orthogonalityLoss(Q)).toBeCloseTo(Math.SQRT1_2, 6);
    const w = worstAngle(Q)!;
    expect(w.degrees).toBeCloseTo(60, 4);
    expect([w.i, w.j]).toEqual([1, 2]);
    expect(worstAngle(identity(3))!.degrees).toBeCloseTo(90, 12);
    expect(worstAngle([[1], [0]])).toBeNull();
  });

  it('the Läuchli condition number formula matches an SVD, and the Hilbert one matches published values', () => {
    for (const eps of [0.5, 0.1, 1e-3]) expect(close(lauchliCondition(eps), conditionNumber(lauchli(eps)), 1e-6)).toBe(true);
    const rows = hilbertExperiment(10);
    // κ₂(H₅) ≈ 4.766 × 10⁵ and κ₂(H₁₀) ≈ 1.603 × 10¹³ (standard tables, e.g. MATLAB's cond(hilb(n))).
    expect(close(rows[3].condition, 4.766e5, 1e-3)).toBe(true);
    expect(close(rows[8].condition, 1.603e13, 1e-3)).toBe(true);
  });
});

describe('formatSci', () => {
  it('writes powers of ten with real superscripts and plain decimals in the middle', () => {
    expect(formatSci(1.44e-7)).toBe('1.4 × 10⁻⁷');
    expect(formatSci(1.713e16)).toBe('1.7 × 10¹⁶');
    expect(formatSci(9.96e-5)).toBe('1.0 × 10⁻⁴');
    expect(formatSci(0.0347)).toBe('0.035');
    expect(formatSci(1.44)).toBe('1.4');
    expect(formatSci(524.1)).toBe('520');
    expect(formatSci(0)).toBe('0');
    expect(formatSci(-2e-9)).toBe('−2.0 × 10⁻⁹');
    expect(formatSci(Infinity)).toBe('—');
    expect(formatSci(NaN)).toBe('—');
  });
});
