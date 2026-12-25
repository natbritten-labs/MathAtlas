/** The hydra of Kirby and Paris (1982): cut a head and the beast grows, yet every way of cutting wins. */

/** A neck with what grows from it. An empty list is a head. */
export type Hydra = readonly Hydra[];
export type Spot = readonly number[];

export const HEAD: Hydra = [];
export const heads = (h: Hydra): number => (h.length ? h.reduce((n, c) => n + heads(c), 0) : 1);
export const nodes = (h: Hydra): number => 1 + h.reduce((n, c) => n + nodes(c), 0);
export const height = (h: Hydra): number => (h.length ? 1 + Math.max(...h.map(height)) : 0);
export const at = (h: Hydra, s: Spot): Hydra => s.reduce((x, i) => x[i], h);
/** Every head as a path from the root. The bare root is not a head. */
export function headSpots(h: Hydra, path: Spot = []): Spot[] {
  if (!h.length) return path.length ? [path] : [];
  return h.flatMap((c, i) => headSpots(c, [...path, i]));
}

/** Cut a head. If its neck was joined to another neck below, that lower neck grows `copies` copies of what is left above it. */
export function cut(h: Hydra, spot: Spot, copies: number): Hydra {
  if (at(h, spot).length || !spot.length) throw new Error('that is not a head');
  if (spot.length === 1) return h.filter((_, i) => i !== spot[0]);
  if (spot.length > 2) return h.map((c, i) => (i === spot[0] ? cut(c, spot.slice(1), copies) : c));
  const [i, j] = spot;
  const left = h[i].filter((_, k) => k !== j);
  return [...h.slice(0, i), left, ...Array.from({ length: copies }, () => left), ...h.slice(i + 1)];
}

/** Each neck is a power of ω, so a hydra is an ordinal below ε₀. Compares two of them: −1, 0 or 1. */
export function compare(a: Hydra, b: Hydra): number {
  const x = [...a].sort((p, q) => compare(q, p));
  const y = [...b].sort((p, q) => compare(q, p));
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const c = compare(x[i], y[i]);
    if (c) return c;
  }
  return Math.sign(x.length - y.length);
}

export interface OrdinalPart {
  /** ω to this power; null for ω⁰ = 1. */
  power: OrdinalPart[] | null;
  times: number;
}
/** The ordinal in Cantor's form, largest power first. */
export function ordinal(h: Hydra): OrdinalPart[] {
  const sorted = [...h].sort((p, q) => compare(q, p));
  const out: { neck: Hydra; times: number }[] = [];
  for (const c of sorted) {
    const last = out.at(-1);
    if (last && compare(last.neck, c) === 0) last.times++;
    else out.push({ neck: c, times: 1 });
  }
  return out.map(({ neck, times }) => ({ power: neck.length ? ordinal(neck) : null, times }));
}

export type Strategy = 'nearest' | 'furthest' | 'greedy';
/** A head to cut: the lowest, the highest, or the one that leaves the smallest ordinal. */
export function choose(h: Hydra, strategy: Strategy, copies: number): Spot | null {
  const spots = headSpots(h);
  if (!spots.length) return null;
  if (strategy === 'greedy') return spots.reduce((a, b) => (compare(cut(h, b, copies), cut(h, a, copies)) < 0 ? b : a));
  const best = (strategy === 'nearest' ? Math.min : Math.max)(...spots.map((s) => s.length));
  // The last one of its length, so that the newest growth is cut first.
  return spots.filter((s) => s.length === best).at(-1)!;
}
const H = (...c: Hydra[]): Hydra => c;
export const HYDRAS: Record<string, { name: string; hydra: Hydra }> = {
  young: { name: 'Young', hydra: H(H(H(HEAD), HEAD), HEAD) },
  twin: { name: 'Twin necks', hydra: H(H(H(HEAD, HEAD)), H(H(HEAD), HEAD)) },
  tall: { name: 'Tall', hydra: H(H(H(H(HEAD)))) },
  old: { name: 'Old', hydra: H(H(H(HEAD, HEAD), H(HEAD)), H(HEAD, HEAD, HEAD), HEAD) },
};
