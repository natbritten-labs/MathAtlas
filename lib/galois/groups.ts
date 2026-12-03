/**
 * Group theory utilities for Galois Theory demos
 * Permutation groups, Cayley tables, derived series, composition series
 */

/**
 * A permutation on {0, 1, ..., n-1} stored as an array:
 * perm[i] = j means i -> j
 */
export type Permutation = number[];

export function identity(n: number): Permutation {
  return Array.from({ length: n }, (_, i) => i);
}

export function compose(a: Permutation, b: Permutation): Permutation {
  return a.map((_, i) => a[b[i]]);
}

export function inverse(p: Permutation): Permutation {
  const inv = new Array(p.length);
  for (let i = 0; i < p.length; i++) {
    inv[p[i]] = i;
  }
  return inv;
}

export function permEqual(a: Permutation, b: Permutation): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function permOrder(p: Permutation): number {
  const id = identity(p.length);
  let current = [...p];
  let order = 1;
  while (!permEqual(current, id)) {
    current = compose(current, p);
    order++;
    if (order > 1000) break; // safety
  }
  return order;
}

/**
 * Convert permutation to cycle notation string
 * e.g. [1, 2, 0, 3] -> "(0 1 2)"
 */
export function toCycleNotation(p: Permutation): string {
  const visited = new Set<number>();
  const cycles: number[][] = [];

  for (let i = 0; i < p.length; i++) {
    if (visited.has(i) || p[i] === i) continue;
    const cycle: number[] = [];
    let j = i;
    while (!visited.has(j)) {
      visited.add(j);
      cycle.push(j);
      j = p[j];
    }
    if (cycle.length > 1) cycles.push(cycle);
  }

  if (cycles.length === 0) return 'e';
  return cycles.map((c) => `(${c.join(' ')})`).join('');
}

/**
 * Generate all elements of a group from generators using BFS
 */
export function generateGroup(generators: Permutation[]): Permutation[] {
  if (generators.length === 0) return [];
  const n = generators[0].length;
  const elements: Permutation[] = [identity(n)];
  const seen = new Set<string>();
  seen.add(identity(n).join(','));

  const queue = [identity(n)];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const gen of generators) {
      for (const product of [compose(current, gen), compose(gen, current)]) {
        const key = product.join(',');
        if (!seen.has(key)) {
          seen.add(key);
          elements.push(product);
          queue.push(product);
        }
      }
    }
  }
  return elements;
}

/**
 * Build a Cayley (multiplication) table for a list of group elements
 * Returns a 2D array where table[i][j] = index of elements[i] * elements[j]
 */
export function buildCayleyTable(elements: Permutation[]): number[][] {
  const indexOf = new Map<string, number>();
  elements.forEach((el, i) => indexOf.set(el.join(','), i));

  return elements.map((a) =>
    elements.map((b) => {
      const product = compose(a, b);
      return indexOf.get(product.join(',')) ?? -1;
    })
  );
}

/**
 * Check if a subgroup H is normal in G: gHg^{-1} = H for all g in G
 */
export function isNormalSubgroup(
  G: Permutation[],
  H: Permutation[]
): boolean {
  const hSet = new Set(H.map((h) => h.join(',')));

  for (const g of G) {
    const gInv = inverse(g);
    for (const h of H) {
      const conjugate = compose(compose(g, h), gInv);
      if (!hSet.has(conjugate.join(','))) return false;
    }
  }
  return true;
}

/**
 * Find all subgroups of a small group (brute force, for |G| <= 24)
 */
export function findSubgroups(elements: Permutation[]): Permutation[][] {
  const n = elements[0].length;
  const subgroups: Permutation[][] = [[identity(n)]];
  const seen = new Set<string>();
  seen.add(JSON.stringify([identity(n).join(',')]));

  // The whole group is always a subgroup; pairs of generators below can miss
  // it when the group needs 3+ generators (e.g. (Z/2)^3 has 16 subgroups).
  const wholeKey = JSON.stringify(elements.map((e) => e.join(',')).sort());
  if (!seen.has(wholeKey)) {
    seen.add(wholeKey);
    subgroups.push([...elements]);
  }

  // Generate subgroup from each subset of generators
  for (let i = 0; i < elements.length; i++) {
    const gen1 = elements[i];
    const sg = generateGroup([gen1]);
    const key = JSON.stringify(sg.map((e) => e.join(',')).sort());
    if (!seen.has(key)) {
      seen.add(key);
      subgroups.push(sg);
    }

    for (let j = i + 1; j < elements.length; j++) {
      const sg2 = generateGroup([gen1, elements[j]]);
      const key2 = JSON.stringify(sg2.map((e) => e.join(',')).sort());
      if (!seen.has(key2)) {
        seen.add(key2);
        subgroups.push(sg2);
      }
    }
  }

  return subgroups.sort((a, b) => a.length - b.length);
}

/**
 * Named group examples for demos
 */

/** S3: symmetric group on 3 elements */
export function symmetricGroup3(): Permutation[] {
  return generateGroup([
    [1, 0, 2], // (0 1)
    [1, 2, 0], // (0 1 2)
  ]);
}

/** S4: symmetric group on 4 elements */
export function symmetricGroup4(): Permutation[] {
  return generateGroup([
    [1, 0, 2, 3], // (0 1)
    [1, 2, 3, 0], // (0 1 2 3)
  ]);
}

/** A4: alternating group on 4 elements */
export function alternatingGroup4(): Permutation[] {
  return generateGroup([
    [1, 2, 0, 3], // (0 1 2)
    [0, 2, 3, 1], // (1 2 3)
  ]);
}

/** Klein 4-group V4 inside S4 */
export function klein4(): Permutation[] {
  return [
    [0, 1, 2, 3],
    [1, 0, 3, 2],
    [2, 3, 0, 1],
    [3, 2, 1, 0],
  ];
}

/** Cyclic group Z/nZ as rotations */
export function cyclicGroup(n: number): Permutation[] {
  const gen = Array.from({ length: n }, (_, i) => (i + 1) % n);
  return generateGroup([gen]);
}

/** Dihedral group D_n of order 2n */
export function dihedralGroup(n: number): Permutation[] {
  const rot = Array.from({ length: n }, (_, i) => (i + 1) % n);
  const ref = Array.from({ length: n }, (_, i) => (n - i) % n);
  return generateGroup([rot, ref]);
}
