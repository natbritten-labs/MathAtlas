/**
 * The 26 sporadic simple groups and the "happy family" diagram.
 *
 * Orders are stored only as prime factorizations (ATLAS of Finite Groups;
 * Wilson, "The Finite Simple Groups", Table 5.1) and multiplied out exactly
 * with BigInt, so a typo in a digit string cannot creep in. The tests in
 * __tests__/simple-groups/sporadic.test.ts check the products against the
 * published decimal orders.
 *
 * Generations follow Griess, "Twelve sporadic groups" (1998): the Mathieu
 * groups, the Leech-lattice groups, and the Monster's other subquotients. The
 * six pariahs are the sporadic groups not involved in the Monster.
 */

export type Generation = 'first' | 'second' | 'third' | 'pariah';

export interface SporadicGroup {
  /** Short id used for relations, e.g. "M24", "Fi24'". */
  id: string;
  /** Display symbol with unicode subscripts. */
  symbol: string;
  fullName: string;
  /** Prime factorization as [prime, exponent] pairs. */
  factorization: readonly (readonly [number, number])[];
  generation: Generation;
  /** Year the group was first found or predicted, as usually cited. */
  year: number;
  discoverers: string;
  description: string;
}

export const SPORADIC_GROUPS: readonly SporadicGroup[] = [
  // First generation: the Mathieu groups
  {
    id: 'M11', symbol: 'M₁₁', fullName: 'Mathieu group M₁₁',
    factorization: [[2, 4], [3, 2], [5, 1], [11, 1]],
    generation: 'first', year: 1861, discoverers: 'Émile Mathieu',
    description: 'The smallest sporadic group and the first ever found. It permutes 11 points sharply 4-transitively: any 4 points can be sent to any other 4 in exactly one way.',
  },
  {
    id: 'M12', symbol: 'M₁₂', fullName: 'Mathieu group M₁₂',
    factorization: [[2, 6], [3, 3], [5, 1], [11, 1]],
    generation: 'first', year: 1861, discoverers: 'Émile Mathieu',
    description: 'Sharply 5-transitive on 12 points. The stabilizer of one point is M₁₁.',
  },
  {
    id: 'M22', symbol: 'M₂₂', fullName: 'Mathieu group M₂₂',
    factorization: [[2, 7], [3, 2], [5, 1], [7, 1], [11, 1]],
    generation: 'first', year: 1873, discoverers: 'Émile Mathieu',
    description: '3-transitive on 22 points: the stabilizer of two points in M₂₄.',
  },
  {
    id: 'M23', symbol: 'M₂₃', fullName: 'Mathieu group M₂₃',
    factorization: [[2, 7], [3, 2], [5, 1], [7, 1], [11, 1], [23, 1]],
    generation: 'first', year: 1873, discoverers: 'Émile Mathieu',
    description: '4-transitive on 23 points: the stabilizer of one point in M₂₄.',
  },
  {
    id: 'M24', symbol: 'M₂₄', fullName: 'Mathieu group M₂₄',
    factorization: [[2, 10], [3, 3], [5, 1], [7, 1], [11, 1], [23, 1]],
    generation: 'first', year: 1873, discoverers: 'Émile Mathieu',
    description: '5-transitive on 24 points. It is the symmetry group of the binary Golay code and of the Steiner system S(5, 8, 24), whose 759 octads cover every 5 points exactly once.',
  },

  // Second generation: the Leech lattice
  {
    id: 'Co1', symbol: 'Co₁', fullName: 'Conway group Co₁',
    factorization: [[2, 21], [3, 9], [5, 4], [7, 2], [11, 1], [13, 1], [23, 1]],
    generation: 'second', year: 1969, discoverers: 'John Conway',
    description: 'The symmetry group of the 24-dimensional Leech lattice, modulo its center {±1}. Most of the second generation lives inside it.',
  },
  {
    id: 'Co2', symbol: 'Co₂', fullName: 'Conway group Co₂',
    factorization: [[2, 18], [3, 6], [5, 3], [7, 1], [11, 1], [23, 1]],
    generation: 'second', year: 1969, discoverers: 'John Conway',
    description: 'The symmetries of the Leech lattice that fix one vector of type 2 (a shortest vector).',
  },
  {
    id: 'Co3', symbol: 'Co₃', fullName: 'Conway group Co₃',
    factorization: [[2, 10], [3, 7], [5, 3], [7, 1], [11, 1], [23, 1]],
    generation: 'second', year: 1969, discoverers: 'John Conway',
    description: 'The symmetries of the Leech lattice that fix one vector of type 3.',
  },
  {
    id: 'HS', symbol: 'HS', fullName: 'Higman–Sims group',
    factorization: [[2, 9], [3, 2], [5, 3], [7, 1], [11, 1]],
    generation: 'second', year: 1967, discoverers: 'Donald Higman and Charles Sims',
    description: 'Found in an afternoon as symmetries of the Higman–Sims graph, which has 100 vertices. It also sits inside the Leech lattice’s symmetry group.',
  },
  {
    id: 'McL', symbol: 'McL', fullName: 'McLaughlin group',
    factorization: [[2, 7], [3, 6], [5, 3], [7, 1], [11, 1]],
    generation: 'second', year: 1969, discoverers: 'Jack McLaughlin',
    description: 'Acts on the McLaughlin graph, which has 275 vertices. It sits inside both Co₂ and Co₃.',
  },
  {
    id: 'Suz', symbol: 'Suz', fullName: 'Suzuki sporadic group',
    factorization: [[2, 13], [3, 7], [5, 2], [7, 1], [11, 1], [13, 1]],
    generation: 'second', year: 1969, discoverers: 'Michio Suzuki',
    description: 'Acts on a graph with 1,782 vertices. Not to be confused with the Suzuki groups Sz(q) of Lie type, also named after Michio Suzuki.',
  },
  {
    id: 'J2', symbol: 'J₂', fullName: 'Janko group J₂ (Hall–Janko group)',
    factorization: [[2, 7], [3, 3], [5, 2], [7, 1]],
    generation: 'second', year: 1968, discoverers: 'Zvonimir Janko; built by Marshall Hall and David Wales',
    description: 'Acts on the 100-vertex Hall–Janko graph. It sits inside G₂(4), which sits inside Suz.',
  },

  // Third generation: the Monster and its other subquotients
  {
    id: 'M', symbol: 'M', fullName: 'The Monster (Fischer–Griess group)',
    factorization: [[2, 46], [3, 20], [5, 9], [7, 6], [11, 2], [13, 3], [17, 1], [19, 1], [23, 1], [29, 1], [31, 1], [41, 1], [47, 1], [59, 1], [71, 1]],
    generation: 'third', year: 1973, discoverers: 'Bernd Fischer and Robert Griess; built by Griess in 1982',
    description: 'The largest sporadic group. Its smallest faithful representation has 196,883 dimensions, and it has 194 conjugacy classes. Griess built it by hand as the symmetry group of a 196,884-dimensional algebra.',
  },
  {
    id: 'B', symbol: 'B', fullName: 'Baby Monster',
    factorization: [[2, 41], [3, 13], [5, 6], [7, 2], [11, 1], [13, 1], [17, 1], [19, 1], [23, 1], [31, 1], [47, 1]],
    generation: 'third', year: 1973, discoverers: 'Bernd Fischer',
    description: 'The second largest sporadic group. A double cover 2·B is the centralizer of an involution in the Monster.',
  },
  {
    id: "Fi24'", symbol: 'Fi₂₄′', fullName: 'Fischer group Fi₂₄′',
    factorization: [[2, 21], [3, 16], [5, 2], [7, 3], [11, 1], [13, 1], [17, 1], [23, 1], [29, 1]],
    generation: 'third', year: 1971, discoverers: 'Bernd Fischer',
    description: 'The index-2 simple subgroup of Fischer’s largest 3-transposition group Fi₂₄. A triple cover 3·Fi₂₄′ sits inside the Monster.',
  },
  {
    id: 'Fi23', symbol: 'Fi₂₃', fullName: 'Fischer group Fi₂₃',
    factorization: [[2, 18], [3, 13], [5, 2], [7, 1], [11, 1], [13, 1], [17, 1], [23, 1]],
    generation: 'third', year: 1971, discoverers: 'Bernd Fischer',
    description: 'A 3-transposition group: generated by a class of involutions any two of which multiply to an element of order 1, 2 or 3.',
  },
  {
    id: 'Fi22', symbol: 'Fi₂₂', fullName: 'Fischer group Fi₂₂',
    factorization: [[2, 17], [3, 9], [5, 2], [7, 1], [11, 1], [13, 1]],
    generation: 'third', year: 1971, discoverers: 'Bernd Fischer',
    description: 'The smallest of Fischer’s three 3-transposition groups. M₁₂ is one of its maximal subgroups.',
  },
  {
    id: 'Th', symbol: 'Th', fullName: 'Thompson group',
    factorization: [[2, 15], [3, 10], [5, 3], [7, 2], [13, 1], [19, 1], [31, 1]],
    generation: 'third', year: 1976, discoverers: 'John Thompson; built by Peter Smith',
    description: 'In the Monster, 3 × Th is the centralizer of an element of order 3. Th has a 248-dimensional representation, the dimension of the Lie algebra E₈.',
  },
  {
    id: 'HN', symbol: 'HN', fullName: 'Harada–Norton group',
    factorization: [[2, 14], [3, 6], [5, 6], [7, 1], [11, 1], [19, 1]],
    generation: 'third', year: 1976, discoverers: 'Koichiro Harada and Simon Norton',
    description: 'In the Monster, 5 × HN is the centralizer of an element of order 5.',
  },
  {
    id: 'He', symbol: 'He', fullName: 'Held group',
    factorization: [[2, 10], [3, 3], [5, 2], [7, 3], [17, 1]],
    generation: 'third', year: 1969, discoverers: 'Dieter Held',
    description: 'Found by asking which groups have the same involution centralizer as M₂₄. In the Monster it appears in the normalizer of an element of order 7.',
  },

  // The pariahs
  {
    id: 'J1', symbol: 'J₁', fullName: 'Janko group J₁',
    factorization: [[2, 3], [3, 1], [5, 1], [7, 1], [11, 1], [19, 1]],
    generation: 'pariah', year: 1965, discoverers: 'Zvonimir Janko',
    description: 'The first new sporadic group in nearly a century, ending the gap after Mathieu. It is a subgroup of G₂(11), and it is not involved in the Monster.',
  },
  {
    id: 'J3', symbol: 'J₃', fullName: 'Janko group J₃ (Higman–Janko–McKay)',
    factorization: [[2, 7], [3, 5], [5, 1], [17, 1], [19, 1]],
    generation: 'pariah', year: 1968, discoverers: 'Zvonimir Janko; built by Graham Higman and John McKay',
    description: 'Predicted by Janko from the structure of an involution centralizer, then built by computer in 1969.',
  },
  {
    id: 'J4', symbol: 'J₄', fullName: 'Janko group J₄',
    factorization: [[2, 21], [3, 3], [5, 1], [7, 1], [11, 3], [23, 1], [29, 1], [31, 1], [37, 1], [43, 1]],
    generation: 'pariah', year: 1976, discoverers: 'Zvonimir Janko; built in 1980 by Norton, Parker, Benson, Conway and Thackray',
    description: 'The largest pariah. It contains 2¹¹:M₂₄, so M₂₄ is involved in it, yet J₄ itself is not involved in the Monster. Its smallest representation over the field of two elements has dimension 112.',
  },
  {
    id: 'ON', symbol: 'O’N', fullName: 'O’Nan group',
    factorization: [[2, 9], [3, 4], [5, 1], [7, 3], [11, 1], [19, 1], [31, 1]],
    generation: 'pariah', year: 1976, discoverers: 'Michael O’Nan',
    description: 'Contains J₁ and M₁₁ as maximal subgroups. In 2017 Duncan, Mertens and Ono found a moonshine of its own for this pariah.',
  },
  {
    id: 'Ru', symbol: 'Ru', fullName: 'Rudvalis group',
    factorization: [[2, 14], [3, 3], [5, 3], [7, 1], [13, 1], [29, 1]],
    generation: 'pariah', year: 1972, discoverers: 'Arunas Rudvalis; built by John Conway and David Wales',
    description: 'Acts as a rank-3 permutation group on 4,060 points. The Tits group ²F₄(2)′ sits inside it.',
  },
  {
    id: 'Ly', symbol: 'Ly', fullName: 'Lyons group',
    factorization: [[2, 8], [3, 7], [5, 6], [7, 1], [11, 1], [31, 1], [37, 1], [67, 1]],
    generation: 'pariah', year: 1972, discoverers: 'Richard Lyons; built by Charles Sims',
    description: 'Contains G₂(5) and 3·McL:2. Sims proved it exists with a computer, working with permutations of almost 9 million points.',
  },
];

export const GENERATION_COLORS: Record<Generation, string> = {
  first: '#f59e0b', // amber
  second: '#38bdf8', // sky
  third: '#f43f5e', // rose
  pariah: '#a78bfa', // violet
};

export const GENERATION_LABELS: Record<Generation, string> = {
  first: 'First generation (Mathieu)',
  second: 'Second generation (Leech lattice)',
  third: 'Third generation (Monster)',
  pariah: 'Pariahs',
};

/**
 * "A is a subquotient of B" facts. Each comes from a maximal subgroup (or a
 * centralizer) listed in the ATLAS of Finite Groups; the structure is given
 * so it can be checked. The displayed diagram is the transitive reduction of
 * these facts, computed below, so redundant edges here do no harm.
 *
 * Happy family:  [involved, in, reason]
 */
export const INVOLVEMENTS: readonly (readonly [string, string, string])[] = [
  // Mathieu groups
  ['M11', 'M12', 'M₁₁ is a point stabilizer in M₁₂'],
  ['M11', 'M23', 'M₁₁ is a maximal subgroup of M₂₃'],
  ['M22', 'M23', 'M₂₂ is a point stabilizer in M₂₃'],
  ['M23', 'M24', 'M₂₃ is a point stabilizer in M₂₄'],
  ['M12', 'M24', 'M₁₂:2 is a maximal subgroup of M₂₄'],
  // Leech lattice
  ['M22', 'HS', 'M₂₂ is a maximal subgroup of HS'],
  ['M22', 'McL', 'M₂₂ is a maximal subgroup of McL'],
  ['HS', 'Co3', 'HS is a maximal subgroup of Co₃'],
  ['McL', 'Co3', 'McL:2 is a maximal subgroup of Co₃'],
  ['M23', 'Co3', 'M₂₃ is a maximal subgroup of Co₃'],
  ['HS', 'Co2', 'HS:2 is a maximal subgroup of Co₂'],
  ['McL', 'Co2', 'McL is a maximal subgroup of Co₂'],
  ['M23', 'Co2', 'M₂₃ is a maximal subgroup of Co₂'],
  ['Co2', 'Co1', 'Co₂ is a maximal subgroup of Co₁'],
  ['Co3', 'Co1', 'Co₃ is a maximal subgroup of Co₁'],
  ['M24', 'Co1', '2¹¹:M₂₄ is a maximal subgroup of Co₁'],
  ['J2', 'Suz', 'J₂:2 is a maximal subgroup of Suz'],
  ['Suz', 'Co1', '3·Suz:2 is a maximal subgroup of Co₁'],
  // Third generation
  ['M12', 'Fi22', 'M₁₂ is a maximal subgroup of Fi₂₂'],
  ['M22', 'Fi22', '2¹⁰:M₂₂ is a maximal subgroup of Fi₂₂'],
  ['Fi22', 'Fi23', '2·Fi₂₂ is a maximal subgroup of Fi₂₃'],
  ['M23', 'Fi23', '2¹¹·M₂₃ is a maximal subgroup of Fi₂₃'],
  ['Fi23', "Fi24'", 'Fi₂₃ is a maximal subgroup of Fi₂₄′'],
  ['M24', "Fi24'", '2¹¹·M₂₄ is a maximal subgroup of Fi₂₄′'],
  ['He', "Fi24'", 'He:2 is a maximal subgroup of Fi₂₄′'],
  ['HS', 'HN', '2·HS·2 is a maximal subgroup of HN'],
  ['M12', 'HN', 'M₁₂:2 is a maximal subgroup of HN'],
  ['Fi23', 'B', 'Fi₂₃ is a maximal subgroup of B'],
  ['Th', 'B', 'Th is a maximal subgroup of B'],
  ['HN', 'B', 'HN:2 is a maximal subgroup of B'],
  ['Co2', 'B', '2¹⁺²²·Co₂ is a maximal subgroup of B'],
  ['B', 'M', '2·B is the centralizer of an involution in M'],
  ['Co1', 'M', '2¹⁺²⁴·Co₁ is the centralizer of an involution in M'],
  ["Fi24'", 'M', '3·Fi₂₄′ sits in the normalizer of an element of order 3 in M'],
  ['Th', 'M', '3 × Th is the centralizer of an element of order 3 in M'],
  ['HN', 'M', '5 × HN is the centralizer of an element of order 5 in M'],
  ['He', 'M', '(7:3 × He):2 is the normalizer of an element of order 7 in M'],
];

/** Pariahs can contain happy-family groups; they just are not inside M. */
export const PARIAH_INVOLVEMENTS: readonly (readonly [string, string, string])[] = [
  ['J1', 'ON', 'J₁ is a maximal subgroup of O’N'],
  ['M11', 'ON', 'M₁₁ is a maximal subgroup of O’N'],
  ['McL', 'Ly', '3·McL:2 is a maximal subgroup of Ly'],
  ['M11', 'Ly', '3⁵:(2 × M₁₁) is a maximal subgroup of Ly'],
  ['M24', 'J4', '2¹¹:M₂₄ is a maximal subgroup of J₄'],
  ['M22', 'J4', 'M₂₂:2 is a maximal subgroup of J₄'],
];

export function groupOrder(g: Pick<SporadicGroup, 'factorization'>): bigint {
  let n = BigInt(1);
  for (const [p, e] of g.factorization) n *= BigInt(p) ** BigInt(e);
  return n;
}

/** 7920 -> "7,920" */
export function formatBigInt(n: bigint): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** log10 of a BigInt, accurate to about 15 significant digits. */
export function log10BigInt(n: bigint): number {
  const s = n.toString();
  const head = Number(s.slice(0, 15));
  return Math.log10(head) + (s.length - Math.min(15, s.length));
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function superscript(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)])
    .join('');
}

export function formatFactorization(g: Pick<SporadicGroup, 'factorization'>): string {
  return g.factorization.map(([p, e]) => (e === 1 ? `${p}` : `${p}${superscript(e)}`)).join(' · ');
}

export interface InvolvementGraph {
  /** Covering edges [lower, upper]: lower is involved in upper with no sporadic in between. */
  edges: [string, string][];
  /** For each id, every sporadic group it is involved in (transitively). */
  above: Map<string, Set<string>>;
  /** For each id, every sporadic group involved in it (transitively). */
  below: Map<string, Set<string>>;
}

/** Transitive closure and reduction of a list of involvement facts. */
export function buildInvolvementGraph(
  facts: readonly (readonly [string, string, string])[],
): InvolvementGraph {
  const ids = SPORADIC_GROUPS.map((g) => g.id);
  const direct = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  for (const [a, b] of facts) direct.get(a)!.add(b);

  const above = new Map<string, Set<string>>();
  const visit = (id: string): Set<string> => {
    const cached = above.get(id);
    if (cached) return cached;
    const out = new Set<string>();
    for (const b of direct.get(id)!) {
      out.add(b);
      for (const c of visit(b)) out.add(c);
    }
    above.set(id, out);
    return out;
  };
  ids.forEach(visit);

  const below = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  for (const [a, ups] of above) for (const b of ups) below.get(b)!.add(a);

  const edges: [string, string][] = [];
  for (const a of ids) {
    for (const b of direct.get(a)!) {
      // Keep a -> b only if no other c has a -> c -> b.
      let redundant = false;
      for (const c of above.get(a)!) {
        if (c !== b && above.get(c)!.has(b)) {
          redundant = true;
          break;
        }
      }
      if (!redundant) edges.push([a, b]);
    }
  }
  return { edges, above, below };
}

/** Shortest upward chain from `from` to `to` through covering edges, or null. */
export function involvementChain(
  graph: InvolvementGraph,
  from: string,
  to: string,
): string[] | null {
  if (from === to) return [from];
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    for (const [a, b] of graph.edges) {
      if (a !== cur || seen.has(b)) continue;
      seen.add(b);
      prev.set(b, cur);
      if (b === to) {
        const path = [to];
        let p = to;
        while (prev.has(p)) {
          p = prev.get(p)!;
          path.unshift(p);
        }
        return path;
      }
      queue.push(b);
    }
  }
  return null;
}
