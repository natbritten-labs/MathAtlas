/** Splitting something when both must agree: Nash's axioms, Rubinstein's alternating offers and the ultimatum game. */

/** Agreements lie under the curve (u/a)^bend + (v/b)^bend = 1. A bend of 1 is a straight line, as when sharing money. */
export interface Deals { a: number; b: number; bend: number }

export const frontier = ({ a, b, bend }: Deals, u: number): number => b * Math.max(0, 1 - Math.min(1, Math.max(0, u / a)) ** bend) ** (1 / bend);
const inverse = ({ a, b, bend }: Deals, v: number) => frontier({ a: b, b: a, bend }, v);

export const possible = (d: Deals, stay: readonly [number, number]): boolean => stay[0] < d.a && stay[1] < frontier(d, stay[0]) - 1e-9;

/** Nash, 1950: the deal with the largest product of gains over no agreement. */
export function nashDeal(d: Deals, stay: readonly [number, number]): [number, number] {
  let lo = stay[0];
  let hi = inverse(d, stay[1]);
  const product = (u: number) => (u - stay[0]) * (frontier(d, u) - stay[1]);
  // The product has a single peak on a convex set.
  for (let i = 0; i < 200; i++) {
    const p = lo + (hi - lo) / 3;
    const q = hi - (hi - lo) / 3;
    if (product(p) < product(q)) lo = p; else hi = q;
  }
  const u = (lo + hi) / 2;
  return [u, frontier(d, u)];
}

/** The point on the frontier reached by going from no agreement in a given direction. */
function along(d: Deals, stay: readonly [number, number], dir: readonly [number, number]): [number, number] {
  let lo = 0;
  let hi = Math.max(d.a, d.b) / Math.max(1e-12, Math.min(dir[0], dir[1]));
  for (let i = 0; i < 100; i++) {
    const t = (lo + hi) / 2;
    const u = stay[0] + t * dir[0];
    if (u <= d.a && stay[1] + t * dir[1] <= frontier(d, u)) lo = t; else hi = t;
  }
  return [stay[0] + lo * dir[0], stay[1] + lo * dir[1]];
}

/** Kalai and Smorodinsky, 1975: gains in proportion to the most each could hope for. */
export const proportionalDeal = (d: Deals, stay: readonly [number, number]) => along(d, stay, [inverse(d, stay[1]) - stay[0], frontier(d, stay[0]) - stay[1]]);
/** Equal gains for both. */
export const equalGains = (d: Deals, stay: readonly [number, number]) => along(d, stay, [1, 1]);

/** Rubinstein, 1982: the share of whoever offers first, when waiting a round multiplies each player's pie by their patience. */
export const rubinstein = (first: number, second: number): number => (1 - second) / (1 - first * second);

/** The same with a last round, worked back from the end. Offers alternate; after the last refusal nobody gets anything. Entry k is the proposer's share with k + 1 rounds left. */
export function finiteOffers(first: number, second: number, rounds: number): number[] {
  // With r rounds left the proposer is the first player when rounds − r is even.
  const shares: number[] = [];
  for (let left = 1; left <= rounds; left++) {
    const responder = (rounds - left) % 2 === 0 ? second : first;
    shares.push(left === 1 ? 1 : 1 - responder * shares[left - 2]);
  }
  return shares;
}

/** Fehr and Schmidt, 1999, Table III: how much people mind being behind, and how common each type is. */
export const ENVY_TYPES: readonly { envy: number; share: number }[] = [{ envy: 0, share: 0.3 }, { envy: 0.5, share: 0.3 }, { envy: 1, share: 0.3 }, { envy: 4, share: 0.1 }];

/** The smallest share someone with this much envy accepts: s ≥ envy × (1 − 2s). */
export const smallestAccepted = (envy: number): number => envy / (1 + 2 * envy);

export const acceptance = (offer: number, types = ENVY_TYPES): number => types.reduce((s, t) => s + (offer >= smallestAccepted(t.envy) - 1e-9 ? t.share : 0), 0);
export const proposerIncome = (offer: number, types = ENVY_TYPES): number => (1 - offer) * acceptance(offer, types);
/** The offer that earns a selfish proposer most; only thresholds can be best. */
export const bestOffer = (types = ENVY_TYPES): number => types.map((t) => smallestAccepted(t.envy)).reduce((a, b) => (proposerIncome(b, types) > proposerIncome(a, types) + 1e-12 ? b : a), 0);
