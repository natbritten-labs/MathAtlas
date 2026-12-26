/**
 * Functions as points. A curve is a list of N samples at the midpoints of [0, 1], and integrals are midpoint sums.
 * So every curve here is a step function on a fixed grid: a finite stand-in for a function, and lessons say so.
 */
export const N = 128;
export type Curve = Float64Array;
export const GRID: Curve = Float64Array.from({ length: N }, (_, i) => (i + 0.5) / N);
export const sample = (f: (x: number) => number): Curve => GRID.map(f);

/** ∫ f g w. */
export function inner(f: ArrayLike<number>, g: ArrayLike<number>, w?: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < f.length; i++) s += f[i] * g[i] * (w ? w[i] : 1);
  return s / f.length;
}
/** ∫ f′ g′, with the slope taken between neighbouring samples. */
export function slopeInner(f: ArrayLike<number>, g: ArrayLike<number>): number {
  let s = 0;
  for (let i = 1; i < f.length; i++) s += (f[i] - f[i - 1]) * (g[i] - g[i - 1]);
  return s * f.length;
}
/** The ways of measuring that the lessons compare. */
export type Measure = 'sup' | 'one' | 'two' | 'slope';
export function size(f: ArrayLike<number>, how: Measure): number {
  if (how === 'two') return Math.sqrt(inner(f, f));
  if (how === 'slope') return Math.sqrt(inner(f, f) + slopeInner(f, f));
  let s = 0;
  for (let i = 0; i < f.length; i++) s = how === 'sup' ? Math.max(s, Math.abs(f[i])) : s + Math.abs(f[i]) / f.length;
  return s;
}
/** a·f + b·g. */
export const mix = (a: number, f: Curve, b: number, g: Curve): Curve => f.map((v, i) => a * v + b * g[i]);

/** The curve after a pen has moved in a straight line from one place to another. */
export function stroke(f: Curve, x0: number, y0: number, x1: number, y1: number): Curve {
  const out = f.slice();
  const at = (x: number) => Math.max(0, Math.min(f.length - 1, Math.floor(x * f.length)));
  const [a, b] = [at(x0), at(x1)];
  for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out[i] = a === b ? y1 : y0 + ((y1 - y0) * (i - a)) / (b - a);
  return out;
}
/** The curve pushed up or down around a place, for drawing with the keyboard. */
export const push = (f: Curve, x: number, dy: number, width = 0.05): Curve => f.map((v, i) => v + dy * Math.exp(-(((i + 0.5) / f.length - x) ** 2) / (2 * width * width)));

export const SHAPES = {
  hill: { name: 'Hill', at: (x: number) => 0.95 * Math.exp(-((x - 0.42) ** 2) / 0.018) },
  slope: { name: 'Ramp', at: (x: number) => 1.8 * x - 0.9 },
  step: { name: 'Step', at: (x: number) => (x < 0.5 ? -0.7 : 0.7) },
  wave: { name: 'Wave', at: (x: number) => 0.9 * Math.sin(2 * Math.PI * x) },
  tent: { name: 'Tent', at: (x: number) => 1 - Math.abs(4 * x - 2) },
  saw: { name: 'Teeth', at: (x: number) => 0.8 * (2 * ((3 * x) % 1) - 1) },
  mixed: { name: 'Uneven', at: (x: number) => 0.55 * Math.sin(2 * Math.PI * x + 0.4) + 0.35 * Math.sin(5 * Math.PI * x) - 0.15 },
} as const;
export type ShapeId = keyof typeof SHAPES;
export const shape = (id: ShapeId): Curve => sample(SHAPES[id].at);

/** Gram–Schmidt with a second pass for safety. A function that adds nothing new leaves a null. */
export function gramSchmidt(list: readonly Curve[], dot: (f: Curve, g: Curve) => number = inner, tolerance = 1e-6): (Curve | null)[] {
  const out: (Curve | null)[] = [];
  for (const f of list) {
    let r: Curve = f.slice();
    for (let pass = 0; pass < 2; pass++) for (const e of out) if (e) r = mix(1, r, -dot(r, e), e);
    const l = Math.sqrt(Math.max(0, dot(r, r)));
    out.push(l > tolerance * Math.max(1e-12, Math.sqrt(dot(f, f))) && l > 1e-9 ? r.map((v) => v / l) : null);
  }
  return out;
}
export function project(f: Curve, basis: readonly (Curve | null)[], dot: (f: Curve, g: Curve) => number = inner): { shadow: Curve; parts: number[] } {
  const shadow = new Float64Array(f.length);
  const parts = basis.map((e) => {
    if (!e) return 0;
    const c = dot(f, e);
    for (let i = 0; i < f.length; i++) shadow[i] += c * e[i];
    return c;
  });
  return { shadow, parts };
}

export type BasisId = 'sines' | 'steps' | 'polynomials';
/** The first `count` members of an orthonormal family, exactly orthonormal on the grid. */
export function family(id: BasisId, count: number): Curve[] {
  if (id === 'sines') return Array.from({ length: Math.min(count, N) }, (_, k) => sample((x) => (k === N - 1 ? 1 : Math.SQRT2) * Math.sin((k + 1) * Math.PI * x)));
  if (id === 'steps')
    return Array.from({ length: Math.min(count, N) }, (_, k) => {
      if (k === 0) return sample(() => 1);
      const level = Math.floor(Math.log2(k));
      const [m, at] = [2 ** level, k - 2 ** level];
      return sample((x) => {
        const u = m * x - at;
        return u < 0 || u >= 1 ? 0 : Math.sqrt(m) * (u < 0.5 ? 1 : -1);
      });
    });
  // Legendre polynomials by their recurrence, then made exactly orthonormal on the grid.
  const list: Curve[] = [sample(() => 1), sample((x) => 2 * x - 1)];
  for (let k = 2; k < count; k++) list.push(GRID.map((x, i) => ((2 * k - 1) * (2 * x - 1) * list[k - 1][i] - (k - 1) * list[k - 2][i]) / k));
  return gramSchmidt(list.slice(0, count)).filter((e): e is Curve => !!e);
}
/** The angle between two functions in degrees, or null when one of them is zero. */
export function angle(f: Curve, g: Curve, dot: (f: Curve, g: Curve) => number = inner): number | null {
  const l = Math.sqrt(dot(f, f) * dot(g, g));
  return l > 1e-9 ? (Math.acos(Math.max(-1, Math.min(1, dot(f, g) / l))) * 180) / Math.PI : null;
}
