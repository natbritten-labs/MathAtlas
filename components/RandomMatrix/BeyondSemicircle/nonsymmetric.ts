/**
 * Eigenvalues of a real matrix that is *not* symmetric.
 *
 * Everything else in this module diagonalises symmetric matrices, where the
 * eigenvalues are real and a few Jacobi rotations settle the question. Drop
 * symmetry and the eigenvalues go complex, and there is no shortcut: you need
 * the real Francis QR algorithm.
 *
 * The circular law demo needs genuine eigenvalues of genuine matrices — a
 * scatter of points sampled from the limiting disc would be a picture of the
 * answer rather than evidence for it — so the algorithm is implemented here in
 * full. It is checked in `__tests__/random-matrix/beyond-semicircle.test.ts`
 * against three independent facts: known spectra of hand-built matrices, the
 * power sums sum(lambda^k) = trace(A^k) for k = 1..4, and agreement with the
 * existing symmetric solver on symmetric input.
 */

export interface Complex {
  re: number;
  im: number;
}

/**
 * Reduce a real matrix to upper Hessenberg form by Householder reflections.
 *
 * Similarity transformations, so the spectrum is untouched, and the result has
 * nothing below the first subdiagonal — which is what makes the QR sweep below
 * cost O(n^2) per iteration instead of O(n^3).
 */
export function hessenberg(matrix: readonly (readonly number[])[]): number[][] {
  const n = matrix.length;
  const a = matrix.map((row) => [...row]);
  if (n < 3) return a;

  const v = new Array<number>(n).fill(0);

  for (let k = 0; k < n - 2; k++) {
    // The column below the diagonal that we want to collapse onto one entry.
    let norm = 0;
    for (let i = k + 1; i < n; i++) norm += a[i][k] * a[i][k];
    norm = Math.sqrt(norm);
    if (norm === 0) continue;

    const alpha = a[k + 1][k] >= 0 ? -norm : norm;
    let vNorm = 0;
    for (let i = k + 1; i < n; i++) {
      v[i] = a[i][k] - (i === k + 1 ? alpha : 0);
      vNorm += v[i] * v[i];
    }
    vNorm = Math.sqrt(vNorm);
    if (vNorm < 1e-300) continue;
    for (let i = k + 1; i < n; i++) v[i] /= vNorm;

    // Left: A <- (I - 2vv^T) A, touching rows k+1..n-1.
    for (let j = k; j < n; j++) {
      let dot = 0;
      for (let i = k + 1; i < n; i++) dot += v[i] * a[i][j];
      dot *= 2;
      for (let i = k + 1; i < n; i++) a[i][j] -= dot * v[i];
    }
    // Right: A <- A (I - 2vv^T), touching columns k+1..n-1.
    for (let i = 0; i < n; i++) {
      let dot = 0;
      for (let j = k + 1; j < n; j++) dot += a[i][j] * v[j];
      dot *= 2;
      for (let j = k + 1; j < n; j++) a[i][j] -= dot * v[j];
    }

    // Set the annihilated entries to exact zeros rather than rounding dust:
    // the QR sweep below assumes true Hessenberg form.
    a[k + 1][k] = alpha;
    for (let i = k + 2; i < n; i++) a[i][k] = 0;
  }

  return a;
}

/**
 * Eigenvalues of a real upper Hessenberg matrix by the Francis double-shift QR
 * algorithm.
 *
 * The double shift is what keeps the arithmetic real: a complex conjugate pair
 * of shifts applied together is a real operation, so complex numbers only ever
 * appear in the answer, when a 2x2 block refuses to split.
 *
 * The input is consumed. Eigenvalues come back in no particular order.
 */
function hessenbergEigenvalues(hess: number[][]): Complex[] {
  const n = hess.length;
  if (n === 0) return [];
  if (n === 1) return [{ re: hess[0][0], im: 0 }];

  // One-based working copy: the algorithm is a thicket of index arithmetic and
  // off-by-ones here are silent, so it is written the way it is stated.
  const a: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) a[i][j] = hess[i - 1][j - 1];

  const wr = new Array<number>(n + 1).fill(0);
  const wi = new Array<number>(n + 1).fill(0);

  let anorm = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = Math.max(i - 1, 1); j <= n; j++) anorm += Math.abs(a[i][j]);
  }
  if (anorm === 0) anorm = 1;

  const sign = (x: number, y: number) => (y >= 0 ? Math.abs(x) : -Math.abs(x));

  let nn = n;
  let t = 0;
  let p = 0;
  let q = 0;
  let r = 0;

  while (nn >= 1) {
    let its = 0;
    let l = 0;
    do {
      // Look for a negligible subdiagonal entry to deflate at.
      for (l = nn; l >= 2; l--) {
        let s = Math.abs(a[l - 1][l - 1]) + Math.abs(a[l][l]);
        if (s === 0) s = anorm;
        if (Math.abs(a[l][l - 1]) <= Number.EPSILON * s) {
          a[l][l - 1] = 0;
          break;
        }
      }
      if (l < 2) l = 1;

      let x = a[nn][nn];
      if (l === nn) {
        // One real eigenvalue splits off.
        wr[nn] = x + t;
        wi[nn] = 0;
        nn--;
      } else {
        let y = a[nn - 1][nn - 1];
        let w = a[nn][nn - 1] * a[nn - 1][nn];
        if (l === nn - 1) {
          // A trailing 2x2 block: solve it in closed form.
          p = 0.5 * (y - x);
          q = p * p + w;
          let z = Math.sqrt(Math.abs(q));
          x += t;
          if (q >= 0) {
            z = p + sign(z, p);
            wr[nn - 1] = x + z;
            wr[nn] = z !== 0 ? x - w / z : x + z;
            wi[nn - 1] = 0;
            wi[nn] = 0;
          } else {
            // The only place complex numbers enter.
            wr[nn - 1] = x + p;
            wr[nn] = x + p;
            wi[nn] = z;
            wi[nn - 1] = -z;
          }
          nn -= 2;
        } else {
          if (its === 60) {
            // Refusing to spin forever beats hanging a browser tab. In practice
            // this does not fire for the ensembles this module samples.
            wr[nn] = x + t;
            wi[nn] = 0;
            nn--;
            break;
          }
          if (its === 10 || its === 20 || its === 30 || its === 40 || its === 50) {
            // An exceptional shift, to break out of a cycle.
            t += x;
            for (let i = 1; i <= nn; i++) a[i][i] -= x;
            const s = Math.abs(a[nn][nn - 1]) + Math.abs(a[nn - 1][nn - 2]);
            y = 0.75 * s;
            x = y;
            w = -0.4375 * s * s;
          }
          its++;

          // Find two consecutive small subdiagonals to start the bulge at.
          let m = nn - 2;
          for (; m >= l; m--) {
            const z = a[m][m];
            const rr = x - z;
            const ss = y - z;
            p = (rr * ss - w) / a[m + 1][m] + a[m][m + 1];
            q = a[m + 1][m + 1] - z - rr - ss;
            r = a[m + 2][m + 1];
            const s = Math.abs(p) + Math.abs(q) + Math.abs(r);
            p /= s;
            q /= s;
            r /= s;
            if (m === l) break;
            const u = Math.abs(a[m][m - 1]) * (Math.abs(q) + Math.abs(r));
            const v =
              Math.abs(p) *
              (Math.abs(a[m - 1][m - 1]) + Math.abs(z) + Math.abs(a[m + 1][m + 1]));
            if (u <= Number.EPSILON * v) break;
          }
          if (m < l) m = l;

          for (let i = m + 2; i <= nn; i++) {
            a[i][i - 2] = 0;
            if (i !== m + 2) a[i][i - 3] = 0;
          }

          // Chase the bulge back down the subdiagonal.
          for (let k = m; k <= nn - 1; k++) {
            if (k !== m) {
              p = a[k][k - 1];
              q = a[k + 1][k - 1];
              r = k !== nn - 1 ? a[k + 2][k - 1] : 0;
              x = Math.abs(p) + Math.abs(q) + Math.abs(r);
              if (x !== 0) {
                p /= x;
                q /= x;
                r /= x;
              }
            }
            const s = sign(Math.sqrt(p * p + q * q + r * r), p);
            if (s === 0) continue;
            if (k === m) {
              if (l !== m) a[k][k - 1] = -a[k][k - 1];
            } else {
              a[k][k - 1] = -s * x;
            }
            p += s;
            x = p / s;
            y = q / s;
            const z = r / s;
            q /= p;
            r /= p;
            for (let j = k; j <= nn; j++) {
              let pp = a[k][j] + q * a[k + 1][j];
              if (k !== nn - 1) {
                pp += r * a[k + 2][j];
                a[k + 2][j] -= pp * z;
              }
              a[k + 1][j] -= pp * y;
              a[k][j] -= pp * x;
            }
            const mmin = nn < k + 3 ? nn : k + 3;
            for (let i = l; i <= mmin; i++) {
              let pp = x * a[i][k] + y * a[i][k + 1];
              if (k !== nn - 1) {
                pp += z * a[i][k + 2];
                a[i][k + 2] -= pp * r;
              }
              a[i][k + 1] -= pp * q;
              a[i][k] -= pp;
            }
          }
        }
      }
    } while (l < nn - 1 && nn >= 1);
  }

  return Array.from({ length: n }, (_, i) => ({ re: wr[i + 1], im: wi[i + 1] }));
}

/** Eigenvalues of an arbitrary real square matrix. */
export function realMatrixEigenvalues(matrix: readonly (readonly number[])[]): Complex[] {
  return hessenbergEigenvalues(hessenberg(matrix));
}

/**
 * A real Ginibre matrix: every entry independent N(0, 1/n).
 *
 * No symmetry is imposed, which is the whole difference. The eigenvalues fill
 * the unit disc rather than an interval.
 */
export function ginibreMatrix(n: number, random: () => number): number[][] {
  const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const scale = Math.sqrt(1 / n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      // Box-Muller, inlined so this module has no import cycle with ensembles.
      let u = 0;
      let v = 0;
      while (u === 0) u = random();
      while (v === 0) v = random();
      a[i][j] = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * scale;
    }
  }
  return a;
}

/** Power sums sum(lambda^k), used to check a spectrum against trace(A^k). */
export function powerSum(values: readonly Complex[], k: number): Complex {
  let sre = 0;
  let sim = 0;
  for (const z of values) {
    let re = 1;
    let im = 0;
    for (let i = 0; i < k; i++) {
      const nr = re * z.re - im * z.im;
      const ni = re * z.im + im * z.re;
      re = nr;
      im = ni;
    }
    sre += re;
    sim += im;
  }
  return { re: sre, im: sim };
}

/** trace(A^k) for a real square matrix. */
export function traceOfPower(matrix: readonly (readonly number[])[], k: number): number {
  const n = matrix.length;
  let acc = matrix.map((row) => [...row]);
  for (let step = 1; step < k; step++) {
    const next = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let l = 0; l < n; l++) {
        const v = acc[i][l];
        if (v === 0) continue;
        for (let j = 0; j < n; j++) next[i][j] += v * matrix[l][j];
      }
    }
    acc = next;
  }
  let total = 0;
  for (let i = 0; i < n; i++) total += acc[i][i];
  return total;
}
