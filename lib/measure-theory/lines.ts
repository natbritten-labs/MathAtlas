/** Sets on a line made of intervals: covers of the fractions, endless unions, and stretching. */

export type Span = [number, number];

/** Overlapping intervals merged, in order. */
export function merge(spans: readonly Span[]): Span[] {
  const sorted = spans.filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
  const out: Span[] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}
export const totalLength = (spans: readonly Span[]) => merge(spans).reduce((s, [a, b]) => s + b - a, 0);

/** Common part of two merged lists. */
export function common(p: readonly Span[], q: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (let i = 0, j = 0; i < p.length && j < q.length; ) {
    const a = Math.max(p[i][0], q[j][0]);
    const b = Math.min(p[i][1], q[j][1]);
    if (b > a) out.push([a, b]);
    if (p[i][1] < q[j][1]) i++;
    else j++;
  }
  return out;
}

/** The fractions from 0 to 1, by denominator: 0, 1, 1/2, 1/3, 2/3, 1/4, 3/4, … */
export function listFractions(count: number): [number, number][] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const out: [number, number][] = [[0, 1], [1, 1]];
  for (let q = 2; out.length < count; q++) for (let p = 1; p < q && out.length < count; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out.slice(0, count);
}

export interface FractionCover {
  spans: Span[];
  /** Length the first `count` intervals cover, overlaps counted once. */
  covered: number;
  /** Sum of the lengths handed out so far: budget · count / (count + 1). */
  spent: number;
  /** Everything still to be handed out. */
  left: number;
}

/** The nth fraction gets an open interval of length budget / (n(n + 1)); all of them together cost the budget. */
export function coverFractions(budget: number, count: number): FractionCover {
  const spans = listFractions(count).map(([p, q], i): Span => {
    const r = budget / ((i + 1) * (i + 2)) / 2;
    return [p / q - r, p / q + r];
  });
  return { spans, covered: totalLength(spans), spent: (budget * count) / (count + 1), left: budget / (count + 1) };
}

/** Whether finitely many open intervals cover every point of [0, 1]. */
export function coversUnit(spans: readonly Span[]): boolean {
  let reach = 0;
  let started = false;
  for (const [a, b] of spans.slice().sort((p, q) => p[0] - q[0])) {
    if (!started ? a < 0 : a < reach) {
      if (!started || b > reach) reach = b;
      started = true;
    }
  }
  return started && reach > 1;
}

export type Drift = -1 | 0 | 1;
export interface EndlessFamily {
  a: number;
  b: number;
  /** Largest displacement of an end; the nth is this over n. */
  step: number;
  left: Drift;
  right: Drift;
  /** Whether each interval of the family contains its own ends. */
  closed: boolean;
  join: 'union' | 'intersection';
}
export interface Ends {
  from: number;
  to: number;
  hasFrom: boolean;
  hasTo: boolean;
}

export const member = (f: EndlessFamily, n: number): Span => [f.a + (f.left * f.step) / n, f.b + (f.right * f.step) / n];

/** The union or intersection of all the intervals, endless in number, with its ends decided exactly. */
export function endless(f: EndlessFamily): Ends {
  const union = f.join === 'union';
  // `out` is +1 when the nth end moves outwards (makes the interval larger) as n grows.
  const end = (limit: number, first: number, out: number) => {
    if (out === 0) return { at: limit, has: f.closed };
    // The extreme end is the first one, or the limit, which no member of the family reaches.
    const reachesLimit = union ? out > 0 : out < 0;
    return reachesLimit ? { at: limit, has: !union } : { at: first, has: f.closed };
  };
  const l = end(f.a, f.a + f.left * f.step, f.left);
  const r = end(f.b, f.b + f.right * f.step, -f.right);
  return { from: l.at, to: r.at, hasFrom: l.has, hasTo: r.has };
}

/** The union or intersection of the first n. */
export function upTo(f: EndlessFamily, n: number): Ends {
  const all = [member(f, 1), member(f, n)];
  const pick = f.join === 'union' ? [Math.min, Math.max] : [Math.max, Math.min];
  return { from: pick[0](all[0][0], all[1][0]), to: pick[1](all[0][1], all[1][1]), hasFrom: f.closed, hasTo: f.closed };
}
