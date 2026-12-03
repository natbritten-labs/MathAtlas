/**
 * Eigenvalue solvers for real symmetric matrices.
 *
 * Two routines, because the module needs both. Random matrices built entry by
 * entry are dense and go through Jacobi; the beta-ensembles are tridiagonal by
 * construction and go through QL with implicit shifts, which is O(n^2) instead
 * of O(n^3) and lets a demo sample thousands of spectra without stalling.
 *
 * Both return eigenvalues in ascending order and nothing else — no demo in this
 * module needs eigenvectors.
 */

/**
 * Eigenvalues of a symmetric tridiagonal matrix, by the QL algorithm with
 * implicit shifts.
 *
 * `diagonal` has length n, `offDiagonal` has length n-1.
 * Both arrays are copied, not modified.
 */
export function tridiagonalEigenvalues(
  diagonal: readonly number[],
  offDiagonal: readonly number[],
): number[] {
  const n = diagonal.length;
  if (n === 0) return [];
  if (n === 1) return [diagonal[0]];

  const d = [...diagonal];
  // e[i] is the sub-diagonal entry below d[i]; e[n-1] is unused padding.
  const e = [...offDiagonal, 0];

  for (let l = 0; l < n; l++) {
    let iter = 0;
    for (;;) {
      // Find a small sub-diagonal element to split the matrix at.
      let m = l;
      for (; m < n - 1; m++) {
        const scale = Math.abs(d[m]) + Math.abs(d[m + 1]);
        if (Math.abs(e[m]) <= Number.EPSILON * scale) break;
      }
      if (m === l) break;

      if (iter++ === 50) {
        // Refusing to loop forever is better than hanging a browser tab. In
        // practice this never fires for the ensembles here.
        break;
      }

      // Form the Wilkinson shift.
      let g = (d[l + 1] - d[l]) / (2 * e[l]);
      let r = Math.hypot(g, 1);
      g = d[m] - d[l] + e[l] / (g + (g >= 0 ? Math.abs(r) : -Math.abs(r)));

      let s = 1;
      let c = 1;
      let p = 0;

      for (let i = m - 1; i >= l; i--) {
        const f = s * e[i];
        const b = c * e[i];
        r = Math.hypot(f, g);
        e[i + 1] = r;
        if (r === 0) {
          // Recover from underflow by deflating.
          d[i + 1] -= p;
          e[m] = 0;
          break;
        }
        s = f / r;
        c = g / r;
        g = d[i + 1] - p;
        r = (d[i] - g) * s + 2 * c * b;
        p = s * r;
        d[i + 1] = g + p;
        g = c * r - b;
      }

      if (r === 0 && m - 1 >= l) continue;
      d[l] -= p;
      e[l] = g;
      e[m] = 0;
    }
  }

  return d.sort((a, b) => a - b);
}

/**
 * Eigenvalues of a dense real symmetric matrix, by cyclic Jacobi rotations.
 *
 * Slower than tridiagonalising first, but short enough to be obviously correct,
 * which matters for the demos that build a matrix entry by entry and want to
 * claim the spectrum is really that matrix's.
 */
export function symmetricEigenvalues(matrix: number[][], sweeps = 60): number[] {
  const n = matrix.length;
  if (n === 0) return [];
  const a = matrix.map((row) => [...row]);

  for (let sweep = 0; sweep < sweeps; sweep++) {
    let offDiagonalNorm = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) offDiagonalNorm += a[i][j] * a[i][j];
    }
    if (offDiagonalNorm < 1e-22) break;

    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const tau = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(tau || 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
      }
    }
  }

  return Array.from({ length: n }, (_, i) => a[i][i]).sort((x, y) => x - y);
}

/**
 * Embed a complex Hermitian matrix H = A + iB as the real symmetric matrix
 * [[A, -B], [B, A]].
 *
 * Every eigenvalue of H appears twice in the embedding, so a caller wanting the
 * true spectrum should take every second value. This is how the demos get GUE
 * eigenvalues without a complex eigensolver.
 */
export function embedHermitian(
  real: number[][],
  imaginary: number[][],
): number[][] {
  const n = real.length;
  const m = Array.from({ length: 2 * n }, () => new Array<number>(2 * n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      m[i][j] = real[i][j];
      m[i][j + n] = -imaginary[i][j];
      m[i + n][j] = imaginary[i][j];
      m[i + n][j + n] = real[i][j];
    }
  }
  return m;
}

/** Take every second value of a doubled spectrum. */
export function undoubleSpectrum(values: number[]): number[] {
  return values.filter((_, i) => i % 2 === 0);
}
