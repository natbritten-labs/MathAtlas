import { describe, expect, it } from 'vitest';
import { complexNullSpace, decideOrbit, leftEigenvectors, mortalitySearch, orbit, orbitRecurrence, solveNewtonForm, toMatrix, toVector } from '@/lib/skolem/matrix';
import { companion, makeRecurrence, matPow, matVec, terms } from '@/lib/skolem/recurrence';
import { C, cabs } from '@/lib/skolem/complex';

describe('hyperplane hits are Skolem questions', () => {
  it('c·Mⁿv satisfies the Cayley–Hamilton recurrence', () => {
    const M = toMatrix([[1, 2, 0], [0, 1, -3], [1, 0, 2]]);
    const v = toVector([1, -1, 2]);
    const c = toVector([2, 0, -1]);
    const r = orbitRecurrence(M, v, c);
    expect(r.coeffs).toHaveLength(3);
    const direct = orbit(M, v, 30).map((x) => x.reduce((s, t, i) => s + t * c[i], BigInt(0)));
    expect(terms(r, 30).values).toEqual(direct);
  });

  it('recovers any recurrence from its companion matrix', () => {
    const berstel = makeRecurrence([2, -4, 4], [0, 0, 1]);
    const r = orbitRecurrence(companion(berstel.coeffs), berstel.init as bigint[], toVector([1, 0, 0]));
    expect(r.coeffs.map(Number)).toEqual([2, -4, 4]);
    expect(terms(r, 60).values).toEqual(terms(berstel, 60).values);
  });
});

describe('the orbit problem', () => {
  it('pins n down by an eigenvalue of modulus other than 1', () => {
    const M = toMatrix([[2, 1], [1, 1]]);
    const x = toVector([1, 0]);
    const y = matVec(matPow(M, 157), x);
    expect(decideOrbit(M, x, y)).toMatchObject({ status: 'reached', n: 157, method: 'eigenvalue' });
    // A point near, but not on, the orbit.
    const y2 = y.slice();
    y2[0] += BigInt(1);
    expect(decideOrbit(M, x, y2)).toMatchObject({ status: 'never', method: 'eigenvalue' });
    // Rotation-and-scaling by 3 + 4i.
    const R = toMatrix([[3, -4], [4, 3]]);
    expect(decideOrbit(R, toVector([1, 0]), matVec(matPow(R, 75), toVector([1, 0])))).toMatchObject({ status: 'reached', n: 75 });
    expect(decideOrbit(R, toVector([1, 0]), toVector([7, 24]))).toMatchObject({ status: 'never' });
  });

  it('solves exactly when every eigenvalue is 0 or a root of unity', () => {
    const S3 = toMatrix([[1, 1, 0], [0, 1, 1], [0, 0, 1]]);
    const x = toVector([0, 0, 1]);
    expect(decideOrbit(S3, x, matVec(matPow(S3, 2500), x))).toMatchObject({ status: 'reached', n: 2500, method: 'polynomial' });
    expect(decideOrbit(S3, x, toVector([3, 2, 2]))).toMatchObject({ status: 'never', method: 'polynomial' });
    // A rotation by a quarter turn: periodic.
    const Q = toMatrix([[0, -1], [1, 0]]);
    expect(decideOrbit(Q, toVector([1, 2]), toVector([2, 1]))).toMatchObject({ status: 'never', method: 'periodic' });
    // An order-6 rotation with a fixed point: the orbit of (0, 0, 1) is periodic with period 6.
    const P = toMatrix([[1, -1, 1], [1, 0, 0], [0, 0, 1]]);
    const xp = toVector([0, 0, 1]);
    expect(decideOrbit(P, xp, matVec(matPow(P, 601), xp))).toMatchObject({ status: 'reached', n: 1 });
    // A quarter turn in a Jordan block: Mⁿ grows like n along progressions mod 4.
    const J = toMatrix([[0, -1, 1, 0], [1, 0, 0, 1], [0, 0, 0, -1], [0, 0, 1, 0]]);
    const xj = toVector([0, 0, 1, 0]);
    expect(decideOrbit(J, xj, matVec(matPow(J, 601), xj))).toMatchObject({ status: 'reached', n: 601, method: 'polynomial' });
    expect(decideOrbit(J, xj, toVector([600, 1, 1, 0]))).toMatchObject({ status: 'never', method: 'polynomial' });
    // Nilpotent: the orbit dies.
    const N = toMatrix([[0, 1], [0, 0]]);
    expect(decideOrbit(N, toVector([3, 4]), toVector([0, 0]))).toMatchObject({ status: 'reached', n: 2 });
    expect(decideOrbit(N, toVector([3, 4]), toVector([5, 0]))).toMatchObject({ status: 'never' });
  });

  it('handles a Salem matrix, whose unit-circle eigenvalues are not roots of unity', () => {
    // The companion matrix of x⁴ − x³ − x² − x + 1, which has real roots 1.722 and 0.581 and a pair on the unit circle. The root
    // of modulus 1.722 sees every nonzero integer x (its eigenvector is irrational), so the eigenvalue method applies.
    const M = toMatrix([[0, 0, 0, -1], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1]]);
    const x = toVector([1, 0, 0, 0]);
    expect(decideOrbit(M, x, matVec(matPow(M, 90), x))).toMatchObject({ status: 'reached', n: 90, method: 'eigenvalue' });
    expect(decideOrbit(M, x, toVector([0, 0, 0, 7]))).toMatchObject({ status: 'never', method: 'eigenvalue' });
  });

  it('solves Newton-form equations exactly', () => {
    // m(m − 1)/2 = 4950 at m = 100.
    expect(solveNewtonForm([[BigInt(0)], [BigInt(0)], [BigInt(1)]], [BigInt(4950)])!.m).toBe(100);
    expect(solveNewtonForm([[BigInt(0)], [BigInt(0)], [BigInt(1)]], [BigInt(4951)])!.m).toBeNull();
    expect(solveNewtonForm([[BigInt(5)]], [BigInt(5)])!.m).toBe(0);
  });

  it('finds eigenvectors numerically', () => {
    const M = toMatrix([[2, 1], [1, 1]]);
    const phi2 = (3 + Math.sqrt(5)) / 2;
    const ws = leftEigenvectors(M, C(phi2));
    expect(ws).toHaveLength(1);
    const w = ws[0];
    // w·M = λw
    const wm = [w[0].re * 2 + w[1].re * 1, w[0].re * 1 + w[1].re * 1];
    expect(wm[0]).toBeCloseTo(phi2 * w[0].re, 10);
    expect(wm[1]).toBeCloseTo(phi2 * w[1].re, 10);
    expect(complexNullSpace([[C(1), C(2)], [C(2), C(4)]])).toHaveLength(1);
    expect(cabs(complexNullSpace([[C(0), C(0)], [C(0), C(0)]])[1][1])).toBe(1);
  });
});

describe('matrix mortality', () => {
  it('finds the shortest zero product BA⁵B', () => {
    const A = toMatrix([[1, 1], [0, 1]]);
    const B = toMatrix([[-5, 0], [1, 0]]);
    const r = mortalitySearch([A, B], 12);
    expect(r.zeroWord).toEqual([1, 0, 0, 0, 0, 0, 1]);
  });

  it('proves immortality for invertible matrices and for a finite semigroup without zero', () => {
    const r = mortalitySearch([toMatrix([[2, 1], [1, 1]]), toMatrix([[0, 1], [1, 0]])], 10);
    expect(r.zeroWord).toBeNull();
    expect(r.allInvertible).toBe(true);
    // P = [[1, 0], [0, 0]] and Q = [[1, 1], [0, 0]] satisfy PQ = Q and QP = P: the semigroup is {P, Q}.
    const f = mortalitySearch([toMatrix([[1, 0], [0, 0]]), toMatrix([[1, 1], [0, 0]])], 20);
    expect(f.exhausted).toBe(true);
    expect(f.zeroWord).toBeNull();
  });

  it('caps the frontier', () => {
    const mats = [toMatrix([[1, 1, 0], [0, 1, 0], [0, 0, 2]]), toMatrix([[1, 0, 0], [1, 1, 0], [0, 0, 1]]), toMatrix([[0, 0, 1], [1, 0, 0], [0, 1, 0]])];
    const r = mortalitySearch(mats, 30, 500);
    expect(r.capped).toBe(true);
    expect(r.levels.every((l) => l.fresh <= 500)).toBe(true);
  });
});
