/** Newton's method on polynomials with chosen roots. */
import type { Complex } from '@/lib/complex/arithmetic';

/** Coefficients of ∏(z − rₖ), constant term first. */
export function fromRoots(roots: readonly Complex[]): Complex[] {
  let p: Complex[] = [{ re: 1, im: 0 }];
  for (const r of roots) {
    const q: Complex[] = Array.from({ length: p.length + 1 }, () => ({ re: 0, im: 0 }));
    p.forEach((c, k) => {
      q[k + 1].re += c.re;
      q[k + 1].im += c.im;
      q[k].re -= c.re * r.re - c.im * r.im;
      q[k].im -= c.re * r.im + c.im * r.re;
    });
    p = q;
  }
  return p;
}

/** z − a p(z)/p′(z), written to out. A step from a point where p′ = 0 goes to infinity and gives NaN. */
export function newtonStep(p: readonly Complex[], x: number, y: number, a: number, out: Float64Array) {
  let [fr, fi, dr, di] = [0, 0, 0, 0];
  for (let k = p.length - 1; k >= 0; k--) {
    [dr, di] = [dr * x - di * y + fr, dr * y + di * x + fi];
    [fr, fi] = [fr * x - fi * y + p[k].re, fr * y + fi * x + p[k].im];
  }
  const s = dr * dr + di * di;
  out[0] = x - (a * (fr * dr + fi * di)) / s;
  out[1] = y - (a * (fi * dr - fr * di)) / s;
}

const z = new Float64Array(2);

/**
 * Where Newton's method goes from (x, y): the index of the root it reaches and a smoothed step count,
 * or root −1 if it had not come close to one after `steps`.
 */
export function newtonFate(p: readonly Complex[], roots: readonly Complex[], x: number, y: number, a = 1, steps = 60): { root: number; steps: number } {
  z[0] = x;
  z[1] = y;
  let before = Infinity;
  for (let n = 0; n <= steps; n++) {
    for (let k = 0; k < roots.length; k++) {
      const d = Math.hypot(z[0] - roots[k].re, z[1] - roots[k].im);
      if (d < 1e-3) {
        const f = before < Infinity && before > d ? Math.log(before / 1e-3) / Math.log(before / Math.max(d, 1e-300)) : 0;
        return { root: k, steps: Math.max(0, n - 1 + Math.min(1, Math.max(0, f))) };
      }
    }
    before = Math.min(...roots.map((r) => Math.hypot(z[0] - r.re, z[1] - r.im)));
    newtonStep(p, z[0], z[1], a, z);
    if (!Number.isFinite(z[0] + z[1])) return { root: -1, steps: n };
  }
  return { root: -1, steps };
}

export function newtonOrbit(p: readonly Complex[], start: Complex, a: number, steps: number): Complex[] {
  const out = [start];
  const w = new Float64Array([start.re, start.im]);
  for (let k = 0; k < steps; k++) {
    newtonStep(p, w[0], w[1], a, w);
    if (!Number.isFinite(w[0] + w[1]) || Math.hypot(w[0], w[1]) > 1e9) break;
    out.push({ re: w[0], im: w[1] });
    const [q, r] = [out[out.length - 1], out[out.length - 2]];
    if (Math.hypot(q.re - r.re, q.im - r.im) < 1e-14) break;
  }
  return out;
}

/** The share of a small disc that goes to each root (last entry: to none), from a regular sprinkling of points. */
export function discShares(p: readonly Complex[], roots: readonly Complex[], centre: Complex, radius: number, a = 1, across = 41): number[] {
  const counts = new Array(roots.length + 1).fill(0);
  let n = 0;
  for (let j = 0; j < across; j++) {
    for (let i = 0; i < across; i++) {
      const [u, v] = [(2 * (i + 0.5)) / across - 1, (2 * (j + 0.5)) / across - 1];
      if (u * u + v * v > 1) continue;
      const { root } = newtonFate(p, roots, centre.re + u * radius, centre.im + v * radius, a, 200);
      counts[root < 0 ? roots.length : root]++;
      n++;
    }
  }
  return counts.map((c) => c / n);
}

/** All roots of a polynomial (constant term first), by Weierstrass's simultaneous iteration. */
export function polynomialRoots(p: readonly Complex[]): Complex[] {
  const n = p.length - 1;
  const lead = p[n];
  const s = lead.re ** 2 + lead.im ** 2;
  const m = p.map((c) => ({ re: (c.re * lead.re + c.im * lead.im) / s, im: (c.im * lead.re - c.re * lead.im) / s }));
  let w: Complex[] = Array.from({ length: n }, (_, k) => ({ re: 0.9 ** k * Math.cos(0.4 + (2 * Math.PI * k) / n), im: 1.1 ** k * Math.sin(0.4 + (2 * Math.PI * k) / n) }));
  for (let t = 0; t < 200; t++) {
    let moved = 0;
    w = w.map((r, k) => {
      let [fr, fi] = [0, 0];
      for (let i = n; i >= 0; i--) [fr, fi] = [fr * r.re - fi * r.im + m[i].re, fr * r.im + fi * r.re + m[i].im];
      let [dr, di] = [1, 0];
      w.forEach((q, i) => {
        if (i !== k) [dr, di] = [dr * (r.re - q.re) - di * (r.im - q.im), dr * (r.im - q.im) + di * (r.re - q.re)];
      });
      const d = dr * dr + di * di || 1e-300;
      const [ur, ui] = [(fr * dr + fi * di) / d, (fi * dr - fr * di) / d];
      moved = Math.max(moved, Math.hypot(ur, ui));
      return { re: r.re - ur, im: r.im - ui };
    });
    if (moved < 1e-15) break;
  }
  return w;
}
