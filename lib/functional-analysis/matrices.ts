/**
 * Complex matrices that need not be normal: their eigenvalues (Hessenberg form, then the shifted QR iteration) and
 * the smallest singular value of zI − A, whose reciprocal is the size of the resolvent.
 */
export interface CMatrix {
  n: number;
  re: Float64Array;
  im: Float64Array;
}
export function cmatrix(n: number, at: (i: number, j: number) => number, imag: (i: number, j: number) => number = () => 0): CMatrix {
  const [re, im] = [new Float64Array(n * n), new Float64Array(n * n)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      re[i * n + j] = at(i, j);
      im[i * n + j] = imag(i, j);
    }
  return { n, re, im };
}
/** Householder reflections to upper Hessenberg form: same eigenvalues, same singular values of zI − A. */
export function toHessenberg(A: CMatrix): CMatrix {
  const { n } = A;
  const [re, im] = [A.re.slice(), A.im.slice()];
  const [vr, vi] = [new Float64Array(n), new Float64Array(n)];
  for (let k = 0; k < n - 2; k++) {
    let below = 0;
    for (let i = k + 2; i < n; i++) below += re[i * n + k] ** 2 + im[i * n + k] ** 2;
    if (below === 0) continue;
    const [ar, ai] = [re[(k + 1) * n + k], im[(k + 1) * n + k]];
    const size = Math.sqrt(below + ar * ar + ai * ai);
    const a = Math.hypot(ar, ai);
    const [pr, pi] = a > 0 ? [ar / a, ai / a] : [1, 0];
    let l = 0;
    for (let i = k + 1; i < n; i++) {
      vr[i] = re[i * n + k] + (i === k + 1 ? pr * size : 0);
      vi[i] = im[i * n + k] + (i === k + 1 ? pi * size : 0);
      l += vr[i] ** 2 + vi[i] ** 2;
    }
    for (let j = 0; j < n; j++) {
      let [sr, si] = [0, 0];
      for (let i = k + 1; i < n; i++) {
        sr += vr[i] * re[i * n + j] + vi[i] * im[i * n + j];
        si += vr[i] * im[i * n + j] - vi[i] * re[i * n + j];
      }
      sr *= 2 / l;
      si *= 2 / l;
      for (let i = k + 1; i < n; i++) {
        re[i * n + j] -= vr[i] * sr - vi[i] * si;
        im[i * n + j] -= vr[i] * si + vi[i] * sr;
      }
    }
    for (let i = 0; i < n; i++) {
      let [sr, si] = [0, 0];
      for (let j = k + 1; j < n; j++) {
        sr += re[i * n + j] * vr[j] - im[i * n + j] * vi[j];
        si += re[i * n + j] * vi[j] + im[i * n + j] * vr[j];
      }
      sr *= 2 / l;
      si *= 2 / l;
      for (let j = k + 1; j < n; j++) {
        re[i * n + j] -= sr * vr[j] + si * vi[j];
        im[i * n + j] -= si * vr[j] - sr * vi[j];
      }
    }
    for (let i = k + 2; i < n; i++) re[i * n + k] = im[i * n + k] = 0;
  }
  return { n, re, im };
}
const root = (a: number, b: number): [number, number] => {
  const m = Math.hypot(a, b);
  const r = Math.sqrt((m + Math.abs(a)) / 2);
  if (r === 0) return [0, 0];
  return a >= 0 ? [r, b / (2 * r)] : [Math.abs(b) / (2 * r), b < 0 ? -r : r];
};
/** All eigenvalues, as pairs [real, imaginary]. */
export function eigenvaluesOf(A: CMatrix): [number, number][] {
  const { n, re, im } = toHessenberg(A);
  const out: [number, number][] = [];
  let hi = n - 1;
  let rounds = 0;
  const [cs, sr, si] = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  while (hi >= 0) {
    let lo = hi;
    while (lo > 0) {
      const k = lo * n + lo - 1;
      const near = Math.abs(re[lo * n + lo]) + Math.abs(im[lo * n + lo]) + Math.abs(re[(lo - 1) * n + lo - 1]) + Math.abs(im[(lo - 1) * n + lo - 1]);
      if (Math.abs(re[k]) + Math.abs(im[k]) <= 2.3e-16 * Math.max(near, 1e-290)) {
        re[k] = im[k] = 0;
        break;
      }
      lo--;
    }
    if (lo === hi || rounds > 60) {
      out.push([re[hi * n + hi], im[hi * n + hi]]);
      hi--;
      rounds = 0;
      continue;
    }
    // Wilkinson's shift: the eigenvalue of the last 2 × 2 corner nearer to its last entry.
    const at = (i: number, j: number): [number, number] => [re[i * n + j], im[i * n + j]];
    const [a, b, c, d] = [at(hi - 1, hi - 1), at(hi - 1, hi), at(hi, hi - 1), at(hi, hi)];
    const half: [number, number] = [(a[0] - d[0]) / 2, (a[1] - d[1]) / 2];
    const bc: [number, number] = [b[0] * c[0] - b[1] * c[1], b[0] * c[1] + b[1] * c[0]];
    const q = root(half[0] ** 2 - half[1] ** 2 + bc[0], 2 * half[0] * half[1] + bc[1]);
    const sign = half[0] * q[0] + half[1] * q[1] >= 0 ? 1 : -1;
    const den: [number, number] = [half[0] + sign * q[0], half[1] + sign * q[1]];
    const m = den[0] ** 2 + den[1] ** 2;
    let shift: [number, number] = m > 0 ? [d[0] - (bc[0] * den[0] + bc[1] * den[1]) / m, d[1] - (bc[1] * den[0] - bc[0] * den[1]) / m] : d;
    if (rounds % 11 === 10) shift = [d[0] + Math.hypot(...c), d[1] + 0.5 * Math.hypot(...c)];
    rounds++;
    for (let i = lo; i <= hi; i++) {
      re[i * n + i] -= shift[0];
      im[i * n + i] -= shift[1];
    }
    for (let k = lo; k < hi; k++) {
      // A rotation that clears the entry under the diagonal; its first half is kept real.
      const [xr, xi] = at(k, k);
      const [yr, yi] = at(k + 1, k);
      const x = Math.hypot(xr, xi);
      const l = Math.hypot(x, yr, yi);
      if (l === 0) {
        cs[k] = 1;
        sr[k] = si[k] = 0;
        continue;
      }
      const [ur, ui] = x > 0 ? [xr / x, xi / x] : [1, 0];
      cs[k] = x / l;
      // s = u·conj(y)⁄l
      sr[k] = (ur * yr + ui * yi) / l;
      si[k] = (ui * yr - ur * yi) / l;
      for (let j = k; j <= hi; j++) {
        const [p, q0, r, t] = [re[k * n + j], im[k * n + j], re[(k + 1) * n + j], im[(k + 1) * n + j]];
        re[k * n + j] = cs[k] * p + sr[k] * r - si[k] * t;
        im[k * n + j] = cs[k] * q0 + sr[k] * t + si[k] * r;
        re[(k + 1) * n + j] = -(sr[k] * p + si[k] * q0) + cs[k] * r;
        im[(k + 1) * n + j] = -(sr[k] * q0 - si[k] * p) + cs[k] * t;
      }
    }
    for (let k = lo; k < hi; k++)
      for (let i = lo; i <= Math.min(hi, k + 1); i++) {
        const [p, q0, r, t] = [re[i * n + k], im[i * n + k], re[i * n + k + 1], im[i * n + k + 1]];
        re[i * n + k] = cs[k] * p + sr[k] * r + si[k] * t;
        im[i * n + k] = cs[k] * q0 + sr[k] * t - si[k] * r;
        re[i * n + k + 1] = -(sr[k] * p - si[k] * q0) + cs[k] * r;
        im[i * n + k + 1] = -(sr[k] * q0 + si[k] * p) + cs[k] * t;
      }
    for (let i = lo; i <= hi; i++) {
      re[i * n + i] += shift[0];
      im[i * n + i] += shift[1];
    }
  }
  return out;
}
/**
 * The smallest singular value of zI − H for a Hessenberg H: one LU factorisation, then inverse iteration. The vector
 * is kept from call to call, so neighbouring points of a map need few rounds. The answer is never too small.
 */
export function resolventProbe(H: CMatrix): (x: number, y: number, rounds?: number) => number {
  const { n } = H;
  const [ur, ui] = [new Float64Array(n * n), new Float64Array(n * n)];
  const [lr, li] = [new Float64Array(n), new Float64Array(n)];
  const swapped = new Uint8Array(n);
  const [br, bi] = [new Float64Array(n), new Float64Array(n)];
  const rough = Float64Array.from({ length: 2 * n }, (_, i) => Math.sin(7.3 * i * i + 1.1 * i + 1) / Math.sqrt(n));
  return (x, y, rounds = 4) => {
    for (let k = 0; k < n * n; k++) {
      ur[k] = -H.re[k];
      ui[k] = -H.im[k];
    }
    let scale = 1e-300;
    for (let i = 0; i < n; i++) {
      ur[i * n + i] += x;
      ui[i * n + i] += y;
      scale = Math.max(scale, Math.abs(ur[i * n + i]) + Math.abs(ui[i * n + i]));
    }
    for (let k = 0; k < n - 1; k++) {
      const [p, q] = [k * n, (k + 1) * n];
      swapped[k] = ur[q + k] ** 2 + ui[q + k] ** 2 > ur[p + k] ** 2 + ui[p + k] ** 2 ? 1 : 0;
      if (swapped[k])
        for (let j = k; j < n; j++) {
          [ur[p + j], ur[q + j]] = [ur[q + j], ur[p + j]];
          [ui[p + j], ui[q + j]] = [ui[q + j], ui[p + j]];
        }
      const m = ur[p + k] ** 2 + ui[p + k] ** 2;
      if (m === 0) {
        lr[k] = li[k] = 0;
        continue;
      }
      lr[k] = (ur[q + k] * ur[p + k] + ui[q + k] * ui[p + k]) / m;
      li[k] = (ui[q + k] * ur[p + k] - ur[q + k] * ui[p + k]) / m;
      for (let j = k; j < n; j++) {
        ur[q + j] -= lr[k] * ur[p + j] - li[k] * ui[p + j];
        ui[q + j] -= lr[k] * ui[p + j] + li[k] * ur[p + j];
      }
    }
    for (let i = 0; i < n; i++) if (ur[i * n + i] ** 2 + ui[i * n + i] ** 2 < (1e-17 * scale) ** 2) ur[i * n + i] = 1e-17 * scale;
    let length = 0;
    const unit = () => {
      let s = 0;
      for (let i = 0; i < n; i++) s += br[i] ** 2 + bi[i] ** 2;
      s = Math.sqrt(s);
      for (let i = 0; i < n; i++) {
        br[i] /= s;
        bi[i] /= s;
      }
      return s;
    };
    // The last answer, roughened: the new one may stand at right angles to it.
    for (let i = 0; i < n; i++) {
      br[i] += rough[i];
      bi[i] += rough[n + i];
    }
    unit();
    for (let r = 0; r < rounds; r++) {
      // b ← A⁻¹ b: the steps of the elimination, then back substitution.
      for (let k = 0; k < n - 1; k++) {
        if (swapped[k]) {
          [br[k], br[k + 1]] = [br[k + 1], br[k]];
          [bi[k], bi[k + 1]] = [bi[k + 1], bi[k]];
        }
        br[k + 1] -= lr[k] * br[k] - li[k] * bi[k];
        bi[k + 1] -= lr[k] * bi[k] + li[k] * br[k];
      }
      for (let i = n - 1; i >= 0; i--) {
        let [s, t] = [br[i], bi[i]];
        for (let j = i + 1; j < n; j++) {
          s -= ur[i * n + j] * br[j] - ui[i * n + j] * bi[j];
          t -= ur[i * n + j] * bi[j] + ui[i * n + j] * br[j];
        }
        const m = ur[i * n + i] ** 2 + ui[i * n + i] ** 2;
        br[i] = (s * ur[i * n + i] + t * ui[i * n + i]) / m;
        bi[i] = (t * ur[i * n + i] - s * ui[i * n + i]) / m;
      }
      length = unit();
      // b ← A⁻* b: the same, mirrored.
      for (let i = 0; i < n; i++) {
        let [s, t] = [br[i], bi[i]];
        for (let j = 0; j < i; j++) {
          s -= ur[j * n + i] * br[j] + ui[j * n + i] * bi[j];
          t -= ur[j * n + i] * bi[j] - ui[j * n + i] * br[j];
        }
        const m = ur[i * n + i] ** 2 + ui[i * n + i] ** 2;
        br[i] = (s * ur[i * n + i] - t * ui[i * n + i]) / m;
        bi[i] = (t * ur[i * n + i] + s * ui[i * n + i]) / m;
      }
      for (let k = n - 2; k >= 0; k--) {
        br[k] -= lr[k] * br[k + 1] + li[k] * bi[k + 1];
        bi[k] -= lr[k] * bi[k + 1] - li[k] * br[k + 1];
        if (swapped[k]) {
          [br[k], br[k + 1]] = [br[k + 1], br[k]];
          [bi[k], bi[k + 1]] = [bi[k + 1], bi[k]];
        }
      }
      length = Math.max(length, unit());
    }
    return 1 / length;
  };
}

/** A Toeplitz operator by its symbol a(t) = Σ c_k t^k, |t| = 1: c_k sits on the k-th diagonal below the main one. */
export interface Symbol {
  /** From −reach to reach. */
  c: readonly number[];
}
const reach = (s: Symbol) => (s.c.length - 1) / 2;
export const truncation = (s: Symbol, n: number): CMatrix => cmatrix(n, (i, j) => s.c[i - j + reach(s)] ?? 0);
/**
 * Eigenvalues of the n × n corner. With numbers on one side of the main diagonal only, the corner is triangular and
 * they are exactly its diagonal entries; a general method would return the rounding noise of a very sensitive matrix.
 */
export function cornerEigenvalues(s: Symbol, n: number): [number, number][] {
  const middle = reach(s);
  const oneSided = [s.c.slice(0, middle), s.c.slice(middle + 1)].some((side) => side.every((c) => c === 0));
  return oneSided ? Array.from({ length: n }, () => [s.c[middle], 0] as [number, number]) : eigenvaluesOf(truncation(s, n));
}
export function symbolAt(s: Symbol, t: number): [number, number] {
  let [x, y] = [0, 0];
  s.c.forEach((c, k) => {
    x += c * Math.cos((k - reach(s)) * t);
    y += c * Math.sin((k - reach(s)) * t);
  });
  return [x, y];
}
/** How often the symbol's curve runs round a point. Points with any winding belong to the operator's spectrum. */
export function windingAbout(s: Symbol, x: number, y: number, parts = 720): number {
  let turn = 0;
  let [px, py] = symbolAt(s, 0);
  for (let i = 1; i <= parts; i++) {
    const [qx, qy] = symbolAt(s, (2 * Math.PI * i) / parts);
    turn += Math.atan2((px - x) * (qy - y) - (py - y) * (qx - x), (px - x) * (qx - x) + (py - y) * (qy - y));
    [px, py] = [qx, qy];
  }
  return Math.round(turn / (2 * Math.PI));
}

/** e^{tA} for a real 2 × 2 matrix [[a, b], [c, d]]. */
export function flow2(A: readonly [number, number, number, number], t: number): [number, number, number, number] {
  const [a, b, c, d] = A;
  const m = (a + d) / 2;
  const q = ((a - d) / 2) ** 2 + b * c;
  const w = Math.sqrt(Math.abs(q));
  const x = w * t;
  const even = q >= 0 ? Math.cosh(x) : Math.cos(x);
  const odd = x < 1e-6 ? t : (q >= 0 ? Math.sinh(x) : Math.sin(x)) / w;
  const e = Math.exp(m * t);
  return [e * (even + odd * (a - m)), e * odd * b, e * odd * c, e * (even + odd * (d - m))];
}
/** The largest stretch of a real 2 × 2 matrix. */
export function norm2by2([a, b, c, d]: readonly [number, number, number, number]): number {
  const s = a * a + b * b + c * c + d * d;
  const det = a * d - b * c;
  return Math.sqrt((s + Math.sqrt(Math.max(0, s * s - 4 * det * det))) / 2);
}
