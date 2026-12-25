/**
 * Finite groups held as multiplication tables, for groups small enough to list. Elements are the
 * numbers 0, 1, …, n − 1 and 0 is always the identity. Products are read from left to right, as
 * everywhere in this module (see perm.ts).
 */
import { compose, cycleText, identity, lcm, type Perm } from './perm';

export interface FiniteGroup {
  readonly n: number;
  /** Row by row: the product ab is mul[a * n + b]. */
  readonly mul: Uint16Array;
  readonly inv: Uint16Array;
  /** Element names, in the notation of lib/math-text (braces mark exponents). */
  readonly names: readonly string[];
  /** Elements that generate the group. */
  readonly gens: readonly number[];
  /** Each element as a permutation, if that is how the group was made. */
  readonly perms?: readonly Perm[];
}

export const times = (G: FiniteGroup, a: number, b: number) => G.mul[a * G.n + b];
/** g x g⁻¹ */
export const conj = (G: FiniteGroup, x: number, g: number) => times(G, times(G, g, x), G.inv[g]);
export const comm = (G: FiniteGroup, a: number, b: number) => times(G, times(G, a, b), times(G, G.inv[a], G.inv[b]));

/** The first way in which a table fails to be a group with identity 0, or null. */
export function groupFault(n: number, mul: ArrayLike<number>): string | null {
  for (let a = 0; a < n; a++) {
    if (mul[a] !== a || mul[a * n] !== a) return 'element 0 is not an identity';
    const row = new Set<number>();
    const col = new Set<number>();
    for (let b = 0; b < n; b++) {
      row.add(mul[a * n + b]);
      col.add(mul[b * n + a]);
    }
    if (row.size !== n || col.size !== n) return `row or column ${a} repeats an element`;
  }
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++)
    if (mul[mul[a * n + b] * n + c] !== mul[a * n + mul[b * n + c]]) return `(${a}·${b})·${c} differs from ${a}·(${b}·${c})`;
  return null;
}

export function fromTable(n: number, mul: ArrayLike<number>, names?: readonly string[], gens?: readonly number[]): FiniteGroup {
  const table = Uint16Array.from(mul);
  const inv = new Uint16Array(n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (table[a * n + b] === 0) inv[a] = b;
  const G = { n, mul: table, inv, names: names ?? Array.from({ length: n }, (_, i) => (i ? `g_{${i}}` : 'e')), gens: gens ?? [] };
  return gens ? G : { ...G, gens: smallGenerators(G) };
}

/** Every product of the given permutations, breadth first. Returns null past `cap` elements. */
export function fromPerms(gens: readonly Perm[], name: (p: Perm) => string = cycleText, cap = 1000): FiniteGroup | null {
  const degree = gens[0]?.length ?? 1;
  const e = identity(degree);
  const perms: number[][] = [e];
  const index = new Map([[e.join(), 0]]);
  for (let i = 0; i < perms.length; i++) for (const g of gens) {
    const p = compose(perms[i], g);
    const key = p.join();
    if (index.has(key)) continue;
    if (perms.length >= cap) return null;
    index.set(key, perms.length);
    perms.push(p);
  }
  const n = perms.length;
  const mul = new Uint16Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) mul[a * n + b] = index.get(compose(perms[a], perms[b]).join())!;
  const at = gens.map((g) => index.get(g.join())!).filter((g, i, all) => g !== 0 && all.indexOf(g) === i);
  return { ...fromTable(n, mul, perms.map(name), at), perms };
}

export function direct(G: FiniteGroup, H: FiniteGroup, name = (a: string, b: string) => `(${a}, ${b})`): FiniteGroup {
  const n = G.n * H.n;
  const mul = new Uint16Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const [ga, ha, gb, hb] = [Math.floor(a / H.n), a % H.n, Math.floor(b / H.n), b % H.n];
    mul[a * n + b] = times(G, ga, gb) * H.n + times(H, ha, hb);
  }
  const names = Array.from({ length: n }, (_, a) => name(G.names[Math.floor(a / H.n)], H.names[a % H.n]));
  return fromTable(n, mul, names, [...G.gens.map((g) => g * H.n), ...H.gens]);
}

/* ------------------------------------------------------------------ elements */

export function elementOrder(G: FiniteGroup, a: number): number {
  let k = 1;
  for (let x = a; x !== 0; x = times(G, x, a)) k++;
  return k;
}
const cache = new WeakMap<FiniteGroup, Record<string, unknown>>();
/** Remember what has been worked out about a group for as long as the group is in use. */
function once<T>(G: FiniteGroup, key: string, make: () => T): T {
  let c = cache.get(G);
  if (!c) cache.set(G, (c = {}));
  return (c[key] ??= make()) as T;
}
export const orders = (G: FiniteGroup): readonly number[] => once(G, 'orders', () => Array.from({ length: G.n }, (_, a) => elementOrder(G, a)));
export const exponent = (G: FiniteGroup) => orders(G).reduce(lcm, 1);
export const isAbelian = (G: FiniteGroup) => once(G, 'abelian', () => ({ v: G.gens.every((a) => G.gens.every((b) => times(G, a, b) === times(G, b, a))) })).v;

/** Breadth-first search from the identity: how far each element is, and a shortest word for it (indices into gens). */
export function words(G: FiniteGroup, gens: readonly number[] = G.gens): { distance: Int32Array; word: (a: number) => number[]; from: Int32Array; by: Int32Array; order: number[] } {
  const distance = new Int32Array(G.n).fill(-1);
  const from = new Int32Array(G.n).fill(-1);
  const by = new Int32Array(G.n).fill(-1);
  distance[0] = 0;
  const order = [0];
  for (const a of order) gens.forEach((g, i) => {
    const b = times(G, a, g);
    if (distance[b] >= 0) return;
    distance[b] = distance[a] + 1;
    from[b] = a;
    by[b] = i;
    order.push(b);
  });
  const word = (a: number) => {
    const out: number[] = [];
    if (distance[a] < 0) return out;
    for (let x = a; x !== 0; x = from[x]) out.push(by[x]);
    return out.reverse();
  };
  return { distance, word, from, by, order };
}

/* ----------------------------------------------------------------- subgroups */

/** A subgroup, as its elements in increasing order. */
export type Subgroup = readonly number[];
export const keyOf = (H: Subgroup) => H.join();

/** The smallest subgroup that contains the given elements. */
export function generate(G: FiniteGroup, elements: readonly number[]): number[] {
  const seen = new Uint8Array(G.n);
  seen[0] = 1;
  const list = [0];
  const gens: number[] = [];
  for (const g of elements) {
    if (seen[g]) continue;
    gens.push(g);
    // Start again from everything found so far, with one more generator.
    for (let i = 0; i < list.length; i++) for (const s of gens) {
      const x = times(G, list[i], s);
      if (!seen[x]) {
        seen[x] = 1;
        list.push(x);
      }
    }
  }
  return list.sort((a, b) => a - b);
}

export function isSubgroup(G: FiniteGroup, H: readonly number[]): boolean {
  const inside = new Set(H);
  return inside.has(0) && H.every((a) => H.every((b) => inside.has(times(G, a, b))));
}

/** A generating set with as few elements as a short search finds: one if cyclic, two if some pair works. */
function smallGenerators(G: FiniteGroup): number[] {
  if (G.n === 1) return [];
  const ord = Array.from({ length: G.n }, (_, a) => elementOrder(G, a));
  const byOrder = identity(G.n).slice(1).sort((a, b) => ord[b] - ord[a] || a - b);
  if (ord[byOrder[0]] === G.n) return [byOrder[0]];
  for (const a of byOrder.slice(0, 12)) for (const b of byOrder) if (generate(G, [a, b]).length === G.n) return [a, b];
  const out: number[] = [];
  let H = [0];
  while (H.length < G.n) {
    let best: number[] = H;
    let pick = 0;
    for (const a of byOrder) {
      if (H.includes(a)) continue;
      const K = generate(G, [...out, a]);
      if (K.length > best.length) [best, pick] = [K, a];
    }
    out.push(pick);
    H = best;
  }
  return out;
}

/** Every subgroup, smallest first: start from the cyclic ones and keep joining. */
export function allSubgroups(G: FiniteGroup): readonly Subgroup[] {
  return once(G, 'subgroups', () => {
    const found = new Map<string, number[]>();
    const cyclic = new Map<string, number>();
    for (let a = 0; a < G.n; a++) {
      const H = generate(G, [a]);
      const key = keyOf(H);
      if (!found.has(key)) {
        found.set(key, H);
        cyclic.set(key, a);
      }
    }
    const joiners = [...cyclic.values()].filter((a) => a !== 0);
    for (const H of found.values()) {
      const inside = new Set(H);
      const tried = new Uint8Array(G.n);
      for (const c of joiners) {
        if (inside.has(c) || tried[c]) continue;
        const K = generate(G, [...H, c]);
        // Nothing lies strictly between H and K when the index is prime, so every other way in gives K again.
        if (isPrime(K.length / H.length)) for (const x of K) tried[x] = 1;
        const key = keyOf(K);
        if (!found.has(key)) found.set(key, K);
      }
    }
    return [...found.values()].sort((a, b) => a.length - b.length || compareLists(a, b));
  });
}
const isPrime = (n: number) => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return n > 1;
};
const compareLists = (a: Subgroup, b: Subgroup) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

export const contains = (K: Subgroup, H: Subgroup) => {
  const inside = new Set(K);
  return H.every((h) => inside.has(h));
};

/** For each subgroup, the subgroups just above it: larger, with nothing in between. Indices into the given list. */
export function covers(subgroups: readonly Subgroup[]): number[][] {
  const sets = subgroups.map((H) => new Set(H));
  return subgroups.map((H, i) => {
    const above: number[] = [];
    for (let j = i + 1; j < subgroups.length; j++) {
      const K = subgroups[j];
      if (K.length <= H.length || K.length % H.length || !H.every((h) => sets[j].has(h))) continue;
      if (above.some((k) => subgroups[k].every((x) => sets[j].has(x)))) continue;
      above.push(j);
    }
    return above;
  });
}

/** gHg⁻¹ */
const conjugateSubgroup = (G: FiniteGroup, H: Subgroup, g: number): number[] => H.map((h) => conj(G, h, g)).sort((a, b) => a - b);

export function isNormal(G: FiniteGroup, H: Subgroup): boolean {
  const inside = new Set(H);
  return G.gens.every((g) => H.every((h) => inside.has(conj(G, h, g))));
}

/** The elements g with gHg⁻¹ = H. */
export function normaliser(G: FiniteGroup, H: Subgroup): number[] {
  const inside = new Set(H);
  return identity(G.n).filter((g) => H.every((h) => inside.has(conj(G, h, g))));
}

/** All the subgroups gHg⁻¹. */
export function conjugates(G: FiniteGroup, H: Subgroup): Subgroup[] {
  const found = new Map<string, Subgroup>();
  for (let g = 0; g < G.n; g++) {
    const K = conjugateSubgroup(G, H, g);
    found.set(keyOf(K), K);
  }
  return [...found.values()].sort(compareLists);
}

/** The left cosets gH: do g first, then anything in H. The first is H itself. */
export function leftCosets(G: FiniteGroup, H: Subgroup): number[][] {
  return partition(G, (g) => H.map((h) => times(G, g, h)));
}
/** The right cosets Hg: anything in H first, then g. */
export function rightCosets(G: FiniteGroup, H: Subgroup): number[][] {
  return partition(G, (g) => H.map((h) => times(G, h, g)));
}
function partition(G: FiniteGroup, block: (g: number) => number[]): number[][] {
  const seen = new Uint8Array(G.n);
  const out: number[][] = [];
  for (let g = 0; g < G.n; g++) {
    if (seen[g]) continue;
    const b = block(g).sort((x, y) => x - y);
    b.forEach((x) => (seen[x] = 1));
    out.push(b);
  }
  return out;
}

/** Which block each element is in. */
export function blockOf(n: number, blocks: readonly (readonly number[])[]): Int32Array {
  const out = new Int32Array(n).fill(-1);
  blocks.forEach((b, i) => b.forEach((x) => (out[x] = i)));
  return out;
}

/** G/N, with the coset that each element falls into. N must be normal. */
export function quotient(G: FiniteGroup, N: Subgroup): { Q: FiniteGroup; map: Int32Array; cosets: number[][] } {
  if (!isNormal(G, N)) throw new Error('The subgroup is not normal.');
  const cosets = leftCosets(G, N);
  const map = blockOf(G.n, cosets);
  const m = cosets.length;
  const mul = new Uint16Array(m * m);
  for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) mul[a * m + b] = map[times(G, cosets[a][0], cosets[b][0])];
  return { Q: fromTable(m, mul, cosets.map((c) => (N.length === 1 ? G.names[c[0]] : c[0] === 0 ? 'N' : `${G.names[c[0]]}N`))), map, cosets };
}

/** H as a group of its own, with the element of G that each of its elements is. */
export function asGroup(G: FiniteGroup, H: Subgroup): { group: FiniteGroup; members: readonly number[] } {
  const at = new Map(H.map((h, i) => [h, i]));
  const n = H.length;
  const mul = new Uint16Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) mul[a * n + b] = at.get(times(G, H[a], H[b]))!;
  return { group: fromTable(n, mul, H.map((h) => G.names[h])), members: H };
}

/* ------------------------------------------------------------------ structure */

/** The conjugacy classes, the identity's first, then by size. */
export function classes(G: FiniteGroup): readonly (readonly number[])[] {
  return once(G, 'classes', () => {
    const seen = new Uint8Array(G.n);
    const out: number[][] = [];
    for (let a = 0; a < G.n; a++) {
      if (seen[a]) continue;
      const c = [a];
      seen[a] = 1;
      for (let i = 0; i < c.length; i++) for (const g of G.gens) {
        const b = conj(G, c[i], g);
        if (!seen[b]) {
          seen[b] = 1;
          c.push(b);
        }
      }
      out.push(c.sort((x, y) => x - y));
    }
    return out.sort((x, y) => (x[0] === 0 ? -1 : y[0] === 0 ? 1 : x.length - y.length || x[0] - y[0]));
  });
}
export const centre = (G: FiniteGroup): number[] => identity(G.n).filter((a) => G.gens.every((g) => times(G, a, g) === times(G, g, a)));
export const centraliser = (G: FiniteGroup, x: number): number[] => identity(G.n).filter((g) => times(G, g, x) === times(G, x, g));
/** The smallest normal subgroup containing the given elements. */
function normalClosure(G: FiniteGroup, elements: readonly number[]): number[] {
  const cls = classes(G);
  const which = blockOf(G.n, cls);
  return generate(G, elements.flatMap((x) => cls[which[x]]));
}
/** The subgroup generated by the commutators of a subgroup's elements. */
export function derived(G: FiniteGroup, H: Subgroup = identity(G.n)): number[] {
  const found = new Set<number>();
  for (const a of H) for (const b of H) found.add(comm(G, a, b));
  return generate(G, [...found]);
}
/** G, its commutator subgroup, that one's, and so on until nothing changes. */
export function derivedSeries(G: FiniteGroup): number[][] {
  const out = [identity(G.n)];
  for (;;) {
    const next = derived(G, out[out.length - 1]);
    if (next.length === out[out.length - 1].length) return out;
    out.push(next);
  }
}
export const isSolvable = (G: FiniteGroup) => derivedSeries(G).at(-1)!.length === 1;
/** Normal subgroups, smallest first, built as joins of the normal closures of single classes. */
export function normalSubgroups(G: FiniteGroup): readonly Subgroup[] {
  return once(G, 'normal', () => {
    const found = new Map<string, number[]>([['0', [0]]]);
    const atoms = classes(G).slice(1).map((c) => normalClosure(G, [c[0]]));
    for (const H of found.values()) {
      const inside = new Uint8Array(G.n);
      for (const h of H) inside[h] = 1;
      for (const A of atoms) {
        if (A.every((a) => inside[a])) continue;
        // Both are normal, so the products ha already fill the subgroup they make: one coset of H for each new a.
        const all = Uint8Array.from(inside);
        for (const a of A) if (!all[a]) for (const h of H) all[times(G, h, a)] = 1;
        const K: number[] = [];
        for (let x = 0; x < G.n; x++) if (all[x]) K.push(x);
        const key = keyOf(K);
        if (!found.has(key)) found.set(key, K);
      }
    }
    return [...found.values()].sort((a, b) => a.length - b.length || compareLists(a, b));
  });
}
export const isSimple = (G: FiniteGroup) => G.n > 1 && normalSubgroups(G).length === 2;
/** The share of ordered pairs that commute, which is the number of classes divided by the order. */
export const commutingShare = (G: FiniteGroup) => classes(G).length / G.n;

/* -------------------------------------------------------------- homomorphisms */

/**
 * Extend images of the generators to the whole group. Walk the Cayley diagram from the identity and
 * give each vertex the image its path says; every arrow must then agree. Returns the map, or the
 * first arrow that does not agree.
 */
export function extend(G: FiniteGroup, H: FiniteGroup, images: readonly number[], gens: readonly number[] = G.gens): { map: Int32Array } | { clash: { at: number; gen: number; already: number; wanted: number } } {
  const map = new Int32Array(G.n).fill(-1);
  map[0] = 0;
  const queue = [0];
  for (const a of queue) for (let i = 0; i < gens.length; i++) {
    const b = times(G, a, gens[i]);
    const image = times(H, map[a], images[i]);
    if (map[b] < 0) {
      map[b] = image;
      queue.push(b);
    } else if (map[b] !== image) return { clash: { at: a, gen: i, already: map[b], wanted: image } };
  }
  return { map };
}

/** Every homomorphism from G to H, as image lists for the generators. Stops at `limit`. */
export function homomorphisms(G: FiniteGroup, H: FiniteGroup, limit = 20000): { images: number[]; map: Int32Array }[] {
  const out: { images: number[]; map: Int32Array }[] = [];
  const og = orders(G);
  const oh = orders(H);
  const choices = G.gens.map((g) => identity(H.n).filter((h) => og[g] % oh[h] === 0));
  const images: number[] = [];
  const go = (i: number) => {
    if (out.length >= limit) return;
    if (i === G.gens.length) {
      const r = extend(G, H, images);
      if ('map' in r) out.push({ images: [...images], map: r.map });
      return;
    }
    for (const h of choices[i]) {
      images[i] = h;
      go(i + 1);
    }
  };
  go(0);
  return out;
}
export const kernel = (map: ArrayLike<number>): number[] => Array.from(map).flatMap((h, g) => (h === 0 ? [g] : []));
export const image = (map: ArrayLike<number>): number[] => [...new Set(Array.from(map))].sort((a, b) => a - b);

/** For each element, facts that any isomorphism keeps: its order, class size, and number of square roots. */
const profiles = (G: FiniteGroup): readonly string[] => once(G, 'profiles', () => {
  const which = blockOf(G.n, classes(G));
  const roots = new Int32Array(G.n);
  for (let a = 0; a < G.n; a++) roots[times(G, a, a)]++;
  const ord = orders(G);
  return Array.from({ length: G.n }, (_, a) => `${ord[a]}.${classes(G)[which[a]].length}.${roots[a]}`);
});
/** Equal for isomorphic groups. Different groups can share one, so equality alone proves nothing. */
export const fingerprint = (G: FiniteGroup): string => once(G, 'fingerprint', () => [...profiles(G)].sort().join(' '));

/** An isomorphism from G to H as a list of images, or null if there is none. */
export function isomorphism(G: FiniteGroup, H: FiniteGroup): Int32Array | null {
  if (G.n !== H.n || fingerprint(G) !== fingerprint(H)) return null;
  return bijections(G, H, 1)[0] ?? null;
}
function bijections(G: FiniteGroup, H: FiniteGroup, limit: number): Int32Array[] {
  const out: Int32Array[] = [];
  const pg = profiles(G);
  const ph = profiles(H);
  const choices = G.gens.map((g) => identity(H.n).filter((h) => pg[g] === ph[h]));
  // Sizes of the subgroups made by the first generators must match as well.
  const sizes = G.gens.map((_, i) => generate(G, G.gens.slice(0, i + 1)).length);
  const images: number[] = [];
  const go = (i: number) => {
    if (out.length >= limit) return;
    if (i === G.gens.length) {
      const r = extend(G, H, images);
      if ('map' in r) out.push(r.map);
      return;
    }
    for (const h of choices[i]) {
      images[i] = h;
      images.length = i + 1;
      if (generate(H, images).length === sizes[i]) go(i + 1);
      if (out.length >= limit) return;
    }
  };
  go(0);
  return out;
}
export const automorphisms = (G: FiniteGroup, limit = 100000): Int32Array[] => once(G, `aut${limit}`, () => bijections(G, G, limit));

/* ------------------------------------------------------------- composition series */

/**
 * A chain of subgroups from G down to the identity, each a largest normal subgroup of the one above.
 * `choose` picks among the candidates; different choices can give different chains.
 */
export function maximalNormals(G: FiniteGroup, H: Subgroup): Subgroup[] {
  const { group, members } = asGroup(G, H);
  const normal = normalSubgroups(group).filter((K) => K.length < group.n);
  return normal.filter((K) => !normal.some((L) => L.length > K.length && contains(L, K))).map((K) => K.map((k) => members[k]).sort((a, b) => a - b));
}
export function compositionSeries(G: FiniteGroup, choose: (options: Subgroup[], step: number) => number = () => 0): Subgroup[] {
  const out: Subgroup[] = [identity(G.n)];
  while (out[out.length - 1].length > 1) {
    const options = maximalNormals(G, out[out.length - 1]);
    out.push(options[Math.max(0, Math.min(options.length - 1, choose(options, out.length - 1)))]);
  }
  return out;
}
