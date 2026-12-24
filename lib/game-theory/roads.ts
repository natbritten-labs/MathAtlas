/**
 * Drivers choosing routes. Each road takes longer the more traffic uses it: `fixed` minutes plus `slope`
 * minutes when everybody is on it (times the share of traffic raised to `power`).
 */
export interface Road { from: number; to: number; fixed: number; slope: number; power?: number }

export const minutes = (r: Road, share: number): number => r.fixed + r.slope * share ** (r.power ?? 1);
/** The extra time everybody suffers when a little more traffic joins, including the driver's own. */
const burden = (r: Road, share: number): number => r.fixed + (1 + (r.power ?? 1)) * r.slope * share ** (r.power ?? 1);
/** The quantity that drivers looking after themselves end up minimising: the area under each road's time. */
const potential = (r: Road, share: number): number => r.fixed * share + (r.slope * share ** ((r.power ?? 1) + 1)) / ((r.power ?? 1) + 1);

/** Every route from 0 to `goal` that visits no place twice, as lists of road numbers. */
export function routes(roads: readonly Road[], goal: number): number[][] {
  const found: number[][] = [];
  const go = (at: number, seen: number[], used: number[]) => {
    if (at === goal) { found.push(used); return; }
    roads.forEach((r, i) => { if (r.from === at && !seen.includes(r.to)) go(r.to, [...seen, r.to], [...used, i]); });
  };
  go(0, [0], []);
  return found;
}

export interface Traffic { routes: number[][]; share: number[]; load: number[]; average: number; times: number[] }

/**
 * Split one unit of traffic between the routes. "selfish": nobody can save time by switching route.
 * "best": the average time is as small as possible. Both are convex problems with one answer for the road
 * loads. Traffic is moved from the slowest used route to the fastest, by exact line search, until they agree.
 */
export function settle(roads: readonly Road[], goal: number, aim: 'selfish' | 'best'): Traffic | null {
  const list = routes(roads, goal);
  if (list.length === 0) return null;
  const cost = aim === 'selfish' ? minutes : burden;
  const share: number[] = list.map((_, i) => (i === 0 ? 1 : 0));
  const load: number[] = roads.map((_, k) => (list[0].includes(k) ? 1 : 0));
  const routeCost = (i: number, l: readonly number[]) => list[i].reduce((s, k) => s + cost(roads[k], l[k]), 0);
  for (let turn = 0; turn < 4000; turn++) {
    const c = list.map((_, i) => routeCost(i, load));
    const low = c.indexOf(Math.min(...c));
    let high = low;
    c.forEach((v, i) => { if (share[i] > 0 && v > c[high]) high = i; });
    if (c[high] - c[low] < 1e-10) break;
    const moved = (d: number) => load.map((v, k) => v + (list[low].includes(k) ? d : 0) - (list[high].includes(k) ? d : 0)).map((v) => Math.max(0, v));
    let lo = 0;
    let hi = share[high];
    if (routeCost(high, moved(hi)) < routeCost(low, moved(hi))) for (let k = 0; k < 60; k++) {
      const mid = (lo + hi) / 2;
      const l = moved(mid);
      if (routeCost(high, l) > routeCost(low, l)) lo = mid; else hi = mid;
    }
    moved(hi).forEach((v, k) => { load[k] = v; });
    share[low] += hi;
    share[high] = hi === share[high] ? 0 : share[high] - hi;
  }
  const times = list.map((r) => r.reduce((s, k) => s + minutes(roads[k], load[k]), 0));
  return { routes: list, share, load, times, average: roads.reduce((s, r, k) => s + load[k] * minutes(r, load[k]), 0) };
}

export const totalPotential = (roads: readonly Road[], load: readonly number[]): number => roads.reduce((s, r, k) => s + potential(r, load[k]), 0);

/** The worst ratio of selfish to best average time when every road's time is a polynomial of this degree with non-negative terms (Roughgarden, 2003). */
export function worstRatio(degree: number): number {
  return 1 / (1 - degree * (degree + 1) ** (-(degree + 1) / degree));
}
