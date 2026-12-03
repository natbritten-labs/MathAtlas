/**
 * Small numerical tools shared by the Classical Mechanics lessons: a seeded
 * random number generator, Simpson quadrature and a bracketing root finder.
 */

export interface Rng {
  /** Uniform on [0, 1). */
  uniform(): number;
  /** Standard normal. */
  gaussian(): number;
  /** Uniform integer in [0, n). */
  int(n: number): number;
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const uniform = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare: number | null = null;
  const gaussian = () => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    let u = 0;
    while (u < 1e-300) u = uniform();
    const r = Math.sqrt(-2 * Math.log(u));
    const theta = 2 * Math.PI * uniform();
    spare = r * Math.sin(theta);
    return r * Math.cos(theta);
  };
  return { uniform, gaussian, int: (n) => Math.floor(uniform() * n) };
}

/** Composite Simpson's rule with n (rounded up to even) intervals. */
export function integrate(f: (x: number) => number, a: number, b: number, n = 200): number {
  const m = n + (n % 2);
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/**
 * A root of f in [a, b], where f(a) and f(b) have opposite signs, by the
 * Illinois variant of false position: superlinear, and never leaves the bracket.
 */
export function findRoot(f: (x: number) => number, a: number, b: number, tolerance = 1e-12, maxIterations = 100): number {
  let fa = f(a);
  let fb = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa * fb > 0) throw new Error('findRoot: the endpoints do not bracket a root');
  let side = 0;
  for (let i = 0; i < maxIterations && Math.abs(b - a) > tolerance; i++) {
    const c = (a * fb - b * fa) / (fb - fa);
    const fc = f(c);
    if (fc === 0) return c;
    if (fc * fb < 0) {
      a = b;
      fa = fb;
      side = 0;
    } else {
      // Halve the retained endpoint's value so it cannot be kept for ever.
      if (side === 1) fa /= 2;
      side = 1;
    }
    b = c;
    fb = fc;
  }
  return Math.abs(fa) < Math.abs(fb) ? a : b;
}
