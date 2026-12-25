/** Walks over every edge, and shortest routes. Edges here may repeat, as the bridges of Königsberg do. */

export type Link = readonly [number, number];

export function linkDegrees(n: number, links: readonly Link[]): number[] {
  const d = new Array<number>(n).fill(0);
  for (const [a, b] of links) {
    d[a]++;
    d[b]++;
  }
  return d;
}

/** Whether all the links hang together. Places without any link do not matter. */
export function hangTogether(n: number, links: readonly Link[]): boolean {
  if (!links.length) return true;
  const root = Array.from({ length: n }, (_, i) => i);
  const find = (v: number): number => (root[v] === v ? v : (root[v] = find(root[v])));
  for (const [a, b] of links) root[find(a)] = find(b);
  return links.every(([a]) => find(a) === find(links[0][0]));
}

/** A walk over every link exactly once, from `start` if it can begin there, as places and links; null if there is none (Hierholzer, 1873). */
export function eulerWalk(n: number, links: readonly Link[], start?: number): { places: number[]; links: number[] } | null {
  if (!links.length) return { places: [start ?? 0], links: [] };
  const deg = linkDegrees(n, links);
  const odd = deg.flatMap((d, v) => (d % 2 ? [v] : []));
  if (odd.length > 2 || !hangTogether(n, links)) return null;
  const from = start ?? odd[0] ?? links[0][0];
  if (odd.length ? !odd.includes(from) : deg[from] === 0) return null;
  const inc: number[][] = Array.from({ length: n }, () => []);
  links.forEach(([a, b], k) => {
    inc[a].push(k);
    inc[b].push(k);
  });
  const used = new Array<boolean>(links.length).fill(false);
  const stack: [number, number][] = [[from, -1]];
  const places: number[] = [];
  const order: number[] = [];
  while (stack.length) {
    const [v, via] = stack[stack.length - 1];
    while (inc[v].length && used[inc[v][inc[v].length - 1]]) inc[v].pop();
    if (inc[v].length) {
      const k = inc[v].pop()!;
      used[k] = true;
      stack.push([links[k][0] === v ? links[k][1] : links[k][0], k]);
    } else {
      stack.pop();
      places.push(v);
      if (via >= 0) order.push(via);
    }
  }
  return { places: places.reverse(), links: order.reverse() };
}

/** Links stored for fast searching: the neighbours of v are at `to[first[v]]` up to `first[v + 1]`. */
export interface RoadMap {
  n: number;
  first: Int32Array;
  to: Int32Array;
  link: Int32Array;
}

export function roadMap(n: number, links: readonly Link[]): RoadMap {
  const first = new Int32Array(n + 1);
  for (const [a, b] of links) {
    first[a + 1]++;
    first[b + 1]++;
  }
  for (let v = 0; v < n; v++) first[v + 1] += first[v];
  const at = first.slice();
  const to = new Int32Array(2 * links.length);
  const link = new Int32Array(2 * links.length);
  links.forEach(([a, b], k) => {
    to[at[a]] = b;
    link[at[a]++] = k;
    to[at[b]] = a;
    link[at[b]++] = k;
  });
  return { n, first, to, link };
}

/** Least cost from one place to all others when no cost is negative (Dijkstra, 1959), with the last link of each route. */
export function cheapest(map: RoadMap, cost: ArrayLike<number>, source: number): { cost: Float64Array; via: Int32Array } {
  const best = new Float64Array(map.n).fill(Infinity);
  const via = new Int32Array(map.n).fill(-1);
  best[source] = 0;
  // A binary heap of (cost, place), with outdated entries skipped when they surface.
  const keys: number[] = [0];
  const vals: number[] = [source];
  while (keys.length) {
    const [d, v] = [keys[0], vals[0]];
    const [k, x] = [keys.pop()!, vals.pop()!];
    if (keys.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= keys.length) break;
        if (c + 1 < keys.length && keys[c + 1] < keys[c]) c++;
        if (keys[c] >= k) break;
        keys[i] = keys[c];
        vals[i] = vals[c];
        i = c;
      }
      keys[i] = k;
      vals[i] = x;
    }
    if (d > best[v]) continue;
    for (let e = map.first[v]; e < map.first[v + 1]; e++) {
      const w = map.to[e];
      const next = d + cost[map.link[e]];
      if (next >= best[w]) continue;
      best[w] = next;
      via[w] = map.link[e];
      let i = keys.length;
      keys.push(next);
      vals.push(w);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (keys[p] <= next) break;
        keys[i] = keys[p];
        vals[i] = vals[p];
        i = p;
      }
      keys[i] = next;
      vals[i] = w;
    }
  }
  return { cost: best, via };
}

/** The links of the route found by `cheapest`, from the source to a place; null if it cannot be reached. */
export function routeTo(links: readonly Link[], found: { cost: Float64Array; via: Int32Array }, to: number): number[] | null {
  if (!Number.isFinite(found.cost[to])) return null;
  const route: number[] = [];
  for (let v = to; found.via[v] >= 0; ) {
    const k = found.via[v];
    route.push(k);
    v = links[k][0] === v ? links[k][1] : links[k][0];
  }
  return route.reverse();
}

/**
 * The shortest closed walk over every link (Kwan Mei-Ko, 1960): the links to walk twice. Odd places are
 * paired off so that the routes between partners are shortest in total, exactly, for up to 16 odd places.
 */
export function inspection(n: number, links: readonly Link[], length: readonly number[]): { twice: number[]; total: number; extra: number } | null {
  if (!hangTogether(n, links)) return null;
  const odd = linkDegrees(n, links).flatMap((d, v) => (d % 2 ? [v] : []));
  if (odd.length > 16) return null;
  const map = roadMap(n, links);
  const from = odd.map((v) => cheapest(map, length, v));
  const all = (1 << odd.length) - 1;
  const best = new Float64Array(all + 1).fill(Infinity);
  const pick = new Int32Array(all + 1);
  best[0] = 0;
  for (let s = 0; s < all; s++) {
    if (!Number.isFinite(best[s])) continue;
    let i = 0;
    while ((s >> i) & 1) i++;
    for (let j = i + 1; j < odd.length; j++) {
      if ((s >> j) & 1) continue;
      const t = s | (1 << i) | (1 << j);
      const c = best[s] + from[i].cost[odd[j]];
      if (c < best[t]) {
        best[t] = c;
        pick[t] = i * 32 + j;
      }
    }
  }
  const twice: number[] = [];
  for (let s = all; s; ) {
    const [i, j] = [Math.floor(pick[s] / 32), pick[s] % 32];
    twice.push(...routeTo(links, from[i], odd[j])!);
    s &= ~((1 << i) | (1 << j));
  }
  const total = length.reduce((a, l) => a + l, 0);
  return { twice, total: total + best[all], extra: best[all] };
}
