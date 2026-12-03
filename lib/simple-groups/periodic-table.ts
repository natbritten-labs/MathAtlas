/**
 * The families of finite simple groups, laid out as a periodic table: the
 * cyclic groups, the alternating groups, the 16 families of Lie type and the
 * 26 sporadic groups.
 *
 * Orders come from lie-type.ts (tested against the ATLAS) and sporadic.ts.
 * The "smallest members" of a Lie family are found by enumeration, keeping
 * only the groups that are actually simple (lieGroupNotes flags the eight
 * small exceptions), and then sorting by order.
 *
 * History: Wilson, "The Finite Simple Groups" (2009), §§1.2, 3, 4; Carter,
 * "Simple Groups of Lie Type" (1972), Ch. 1; Solomon, "A brief history of
 * the classification of the finite simple groups", Bull. AMS 38 (2001).
 */

import {
  isSimple,
  lieGroupNotes,
  lieOrder,
  lieSymbol,
  classicalName,
  primePowers,
  oddPowers,
  type DynkinType,
  type LieGroupSpec,
  type Twist,
} from './lie-type';

export type FamilyKind = 'cyclic' | 'alternating' | 'classical' | 'exceptional' | 'twisted-classical' | 'twisted-exceptional';

interface FamilyMember {
  symbol: string;
  /** Another common name, e.g. "PSL(2, 7)". */
  alias: string | null;
  order: bigint;
  /** An isomorphism or caveat worth knowing, e.g. "≅ A₅". */
  note: string | null;
}

export interface Family {
  id: string;
  /** Short cell label, e.g. "²A". */
  cell: string;
  symbol: string;
  name: string;
  kind: FamilyKind;
  orderFormula: string;
  /** Representative Dynkin data for lie families. */
  dynkin: { type: DynkinType; n: number; twist: Twist } | null;
  year: number;
  people: string;
  story: string;
  members: FamilyMember[];
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');

function factorial(n: number): bigint {
  let f = BigInt(1);
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  return f;
}


/** Isomorphisms between small members that the notes in lie-type.ts mention. */
const ISOMORPHISMS: Record<string, string> = {
  'A₁(4)': '≅ A₅ ≅ A₁(5)',
  'A₁(5)': '≅ A₅ ≅ A₁(4)',
  'A₁(7)': '≅ A₂(2), the Fano plane’s symmetries',
  'A₂(2)': '≅ A₁(7)',
  'A₁(9)': '≅ A₆',
  'A₃(2)': '≅ A₈',
  'B₂(3)': '≅ ²A₃(2)',
  '²A₃(2)': '≅ B₂(3)',
  'B₂(4)': 'C₂ = B₂ in every characteristic',
};

/**
 * The smallest simple members of a Lie family, by order. `specs` lists the
 * candidates; non-simple ones are dropped using lieGroupNotes.
 */
function smallestLie(specs: LieGroupSpec[], count = 4): FamilyMember[] {
  return specs
    .filter(isSimple)
    .map((spec) => {
      const symbol = lieSymbol(spec);
      const alias = classicalName(spec);
      const caveat = lieGroupNotes(spec).find((n) => n.text.includes('Same order'))?.text ?? null;
      return { symbol, alias, order: lieOrder(spec), note: ISOMORPHISMS[symbol] ?? caveat };
    })
    .sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0))
    .slice(0, count);
}

const QS = primePowers(32);
const specs = (type: DynkinType, ranks: number[], twist: Twist, qs: number[] = QS): LieGroupSpec[] =>
  ranks.flatMap((n) => qs.map((q) => ({ type, n, q, twist })));
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const TITS: FamilyMember = {
  symbol: '²F₄(2)′',
  alias: 'Tits group',
  order: BigInt(17971200),
  note: 'Index 2 in ²F₄(2). Often counted as a 27th sporadic group.',
};

export const FAMILIES: readonly Family[] = [
  {
    id: 'Z',
    cell: 'Zₚ',
    symbol: 'Z/pZ',
    name: 'Cyclic groups of prime order',
    kind: 'cyclic',
    orderFormula: 'p',
    dynkin: null,
    year: 1832,
    people: 'Évariste Galois',
    story:
      'The only abelian simple groups. Galois introduced normal subgroups in 1832, and a group of prime order has no subgroups at all except itself and {e}, by Lagrange’s theorem.',
    members: [2, 3, 5, 7].map((p) => ({ symbol: `Z${sub(p)}`, alias: null, order: BigInt(p), note: null })),
  },
  {
    id: 'Alt',
    cell: 'Aₙ',
    symbol: 'Aₙ (n ≥ 5)',
    name: 'Alternating groups',
    kind: 'alternating',
    orderFormula: 'n! / 2',
    dynkin: null,
    year: 1870,
    people: 'Évariste Galois (A₅, 1832); Camille Jordan (all n ≥ 5, 1870)',
    story:
      'The even permutations of n objects. Galois knew A₅ was simple; Jordan’s Traité des substitutions (1870) proved it for every n ≥ 5.',
    members: [5, 6, 7, 8].map((n) => ({
      symbol: `A${sub(n)}`,
      alias: null,
      order: factorial(n) / BigInt(2),
      note: n === 5 ? 'The smallest non-abelian simple group' : n === 8 ? '≅ A₃(2) = PSL(4, 2)' : n === 6 ? '≅ A₁(9)' : null,
    })),
  },
  // Classical, untwisted
  {
    id: 'A',
    cell: 'A',
    symbol: 'Aₙ(q)',
    name: 'Projective special linear groups PSL(n + 1, q)',
    kind: 'classical',
    orderFormula: 'q^{n(n+1)/2} ∏ᵢ₌₁ⁿ (q^{i+1} − 1) / gcd(n + 1, q − 1)',
    dynkin: { type: 'A', n: 4, twist: 'none' },
    year: 1870,
    people: 'Galois (PSL(2, p), 1832); Jordan (prime fields, 1870); Dickson (all finite fields, 1901)',
    story: 'Invertible matrices of determinant 1, modulo scalars. PSL(2, q) is simple for every q ≥ 4.',
    members: smallestLie(specs('A', range(1, 4), 'none')),
  },
  {
    id: 'B',
    cell: 'B',
    symbol: 'Bₙ(q)',
    name: 'Orthogonal groups PΩ(2n + 1, q)',
    kind: 'classical',
    orderFormula: 'q^{n²} ∏ᵢ₌₁ⁿ (q^{2i} − 1) / gcd(2, q − 1)',
    dynkin: { type: 'B', n: 4, twist: 'none' },
    year: 1870,
    people: 'Jordan (prime fields, 1870); Dickson (1901)',
    story: 'Symmetries of a quadratic form in an odd number of variables. In characteristic 2 they coincide with the symplectic groups.',
    members: smallestLie(specs('B', range(2, 4), 'none')),
  },
  {
    id: 'C',
    cell: 'C',
    symbol: 'Cₙ(q)',
    name: 'Symplectic groups PSp(2n, q)',
    kind: 'classical',
    orderFormula: 'q^{n²} ∏ᵢ₌₁ⁿ (q^{2i} − 1) / gcd(2, q − 1)',
    dynkin: { type: 'C', n: 4, twist: 'none' },
    year: 1870,
    people: 'Jordan (prime fields, 1870); Dickson (1901)',
    story: 'Symmetries of an alternating form. Same order as Bₙ(q), but a different group when q is odd and n ≥ 3.',
    members: smallestLie(specs('C', range(3, 5), 'none')),
  },
  {
    id: 'D',
    cell: 'D',
    symbol: 'Dₙ(q)',
    name: 'Orthogonal groups PΩ⁺(2n, q)',
    kind: 'classical',
    orderFormula: 'q^{n(n−1)} (qⁿ − 1) ∏ᵢ₌₁ⁿ⁻¹ (q^{2i} − 1) / gcd(4, qⁿ − 1)',
    dynkin: { type: 'D', n: 5, twist: 'none' },
    year: 1870,
    people: 'Jordan (prime fields, 1870); Dickson (1901)',
    story: 'Symmetries of a quadratic form of plus type in an even number of variables.',
    members: smallestLie(specs('D', range(4, 5), 'none', QS.slice(0, 6))),
  },
  // Exceptional, untwisted
  {
    id: 'G2',
    cell: 'G₂',
    symbol: 'G₂(q)',
    name: 'Automorphisms of the octonions',
    kind: 'exceptional',
    orderFormula: 'q⁶ (q² − 1)(q⁶ − 1)',
    dynkin: { type: 'G2', n: 2, twist: 'none' },
    year: 1905,
    people: 'Leonard Dickson (1905)',
    story: 'The symmetries of the octonion algebra over a finite field, found by Dickson half a century before Chevalley’s uniform construction.',
    members: smallestLie(specs('G2', [2], 'none', QS.slice(0, 8))),
  },
  {
    id: 'F4',
    cell: 'F₄',
    symbol: 'F₄(q)',
    name: 'Automorphisms of the Albert algebra',
    kind: 'exceptional',
    orderFormula: 'q²⁴ (q² − 1)(q⁶ − 1)(q⁸ − 1)(q¹² − 1)',
    dynkin: { type: 'F4', n: 4, twist: 'none' },
    year: 1955,
    people: 'Claude Chevalley (1955)',
    story: 'Chevalley’s 1955 paper built a simple group over any field from any Dynkin diagram, which produced F₄, E₇ and E₈ over finite fields for the first time.',
    members: smallestLie(specs('F4', [4], 'none', [2, 3, 4, 5])),
  },
  {
    id: 'E6',
    cell: 'E₆',
    symbol: 'E₆(q)',
    name: 'Symmetries of a cubic form in 27 variables',
    kind: 'exceptional',
    orderFormula: 'q³⁶ (q² − 1)(q⁵ − 1)(q⁶ − 1)(q⁸ − 1)(q⁹ − 1)(q¹² − 1) / gcd(3, q − 1)',
    dynkin: { type: 'E6', n: 6, twist: 'none' },
    year: 1901,
    people: 'Leonard Dickson (1901)',
    story: 'Dickson found these as the symmetries of a cubic form tied to the 27 lines on a cubic surface.',
    members: smallestLie(specs('E6', [6], 'none', [2, 3, 4, 5])),
  },
  {
    id: 'E7',
    cell: 'E₇',
    symbol: 'E₇(q)',
    name: 'Exceptional groups E₇(q)',
    kind: 'exceptional',
    orderFormula: 'q⁶³ (q² − 1)(q⁶ − 1)(q⁸ − 1)(q¹⁰ − 1)(q¹² − 1)(q¹⁴ − 1)(q¹⁸ − 1) / gcd(2, q − 1)',
    dynkin: { type: 'E7', n: 7, twist: 'none' },
    year: 1955,
    people: 'Claude Chevalley (1955)',
    story: 'New with Chevalley’s construction from the Lie algebra E₇.',
    members: smallestLie(specs('E7', [7], 'none', [2, 3, 4])),
  },
  {
    id: 'E8',
    cell: 'E₈',
    symbol: 'E₈(q)',
    name: 'Exceptional groups E₈(q)',
    kind: 'exceptional',
    orderFormula: 'q¹²⁰ (q² − 1)(q⁸ − 1)(q¹² − 1)(q¹⁴ − 1)(q¹⁸ − 1)(q²⁰ − 1)(q²⁴ − 1)(q³⁰ − 1)',
    dynkin: { type: 'E8', n: 8, twist: 'none' },
    year: 1955,
    people: 'Claude Chevalley (1955)',
    story: 'The largest exceptional family. Even E₈(2) has 75 digits.',
    members: smallestLie(specs('E8', [8], 'none', [2, 3, 4])),
  },
  // Twisted classical
  {
    id: '2A',
    cell: '²A',
    symbol: '²Aₙ(q)',
    name: 'Projective special unitary groups PSU(n + 1, q)',
    kind: 'twisted-classical',
    orderFormula: 'q^{n(n+1)/2} ∏ᵢ₌₁ⁿ (q^{i+1} − (−1)^{i+1}) / gcd(n + 1, q + 1)',
    dynkin: { type: 'A', n: 4, twist: 'flip' },
    year: 1901,
    people: 'Jordan and Dickson (Linear Groups, 1901)',
    story: 'Matrices preserving a Hermitian form over the field with q² elements: the end-to-end flip of Aₙ combined with x ↦ x^q.',
    members: smallestLie(specs('A', range(2, 4), 'flip')),
  },
  {
    id: '2D',
    cell: '²D',
    symbol: '²Dₙ(q)',
    name: 'Orthogonal groups PΩ⁻(2n, q)',
    kind: 'twisted-classical',
    orderFormula: 'q^{n(n−1)} (qⁿ + 1) ∏ᵢ₌₁ⁿ⁻¹ (q^{2i} − 1) / gcd(4, qⁿ + 1)',
    dynkin: { type: 'D', n: 5, twist: 'flip' },
    year: 1901,
    people: 'Jordan and Dickson (Linear Groups, 1901)',
    story: 'Symmetries of a quadratic form of minus type: swap the two forked ends of Dₙ.',
    members: smallestLie(specs('D', range(4, 5), 'flip', QS.slice(0, 6))),
  },
  // Twisted exceptional
  {
    id: '2B2',
    cell: '²B₂',
    symbol: '²B₂(q), q = 2²ᵐ⁺¹',
    name: 'Suzuki groups Sz(q)',
    kind: 'twisted-exceptional',
    orderFormula: 'q² (q − 1)(q² + 1)',
    dynkin: { type: 'B', n: 2, twist: 'special' },
    year: 1960,
    people: 'Michio Suzuki (1960)',
    story: 'Found by Suzuki while classifying certain doubly transitive groups; Ree then saw them as twisted B₂. Their orders are not divisible by 3.',
    members: smallestLie(specs('B', [2], 'special', oddPowers(2, 2048))),
  },
  {
    id: '2G2',
    cell: '²G₂',
    symbol: '²G₂(q), q = 3²ᵐ⁺¹',
    name: 'Ree groups',
    kind: 'twisted-exceptional',
    orderFormula: 'q³ (q − 1)(q³ + 1)',
    dynkin: { type: 'G2', n: 2, twist: 'special' },
    year: 1960,
    people: 'Rimhak Ree (1960)',
    story: 'In characteristic 3 the long and short roots of G₂ can be swapped. ²G₂(3) is not simple, so the family starts at q = 27.',
    members: smallestLie(specs('G2', [2], 'special', oddPowers(3, 3 ** 9))),
  },
  {
    id: '2F4',
    cell: '²F₄',
    symbol: '²F₄(q), q = 2²ᵐ⁺¹',
    name: 'Ree groups ²F₄(q) and the Tits group',
    kind: 'twisted-exceptional',
    orderFormula: 'q¹² (q − 1)(q³ + 1)(q⁴ − 1)(q⁶ + 1)',
    dynkin: { type: 'F4', n: 4, twist: 'special' },
    year: 1961,
    people: 'Rimhak Ree (1961); Jacques Tits (²F₄(2)′, 1964)',
    story: 'Ree’s second family. ²F₄(2) is not simple, but its index-2 subgroup, the Tits group, is.',
    members: [TITS, ...smallestLie(specs('F4', [4], 'special', oddPowers(2, 128)), 3)],
  },
  {
    id: '3D4',
    cell: '³D₄',
    symbol: '³D₄(q)',
    name: 'Triality groups',
    kind: 'twisted-exceptional',
    orderFormula: 'q¹² (q⁸ + q⁴ + 1)(q⁶ − 1)(q² − 1)',
    dynkin: { type: 'D', n: 4, twist: 'triality' },
    year: 1959,
    people: 'Robert Steinberg (1959); Jacques Tits',
    story: 'D₄ alone has a symmetry of order 3. Pairing it with the order-3 field automorphism of the field with q³ elements gives these groups.',
    members: smallestLie(specs('D', [4], 'triality', QS.slice(0, 6))),
  },
  {
    id: '2E6',
    cell: '²E₆',
    symbol: '²E₆(q)',
    name: 'Steinberg groups ²E₆(q)',
    kind: 'twisted-exceptional',
    orderFormula: 'q³⁶ (q² − 1)(q⁵ + 1)(q⁶ − 1)(q⁸ − 1)(q⁹ + 1)(q¹² − 1) / gcd(3, q + 1)',
    dynkin: { type: 'E6', n: 6, twist: 'flip' },
    year: 1959,
    people: 'Robert Steinberg (1959)',
    story: 'The flip of E₆, paired with x ↦ x^q. The Baby Monster contains a double cover of ²E₆(2).',
    members: smallestLie(specs('E6', [6], 'flip', [2, 3, 4])),
  },
];

/** Families of Lie type, in table order. There are 16. */
export const LIE_FAMILIES = FAMILIES.filter((f) => f.kind !== 'cyclic' && f.kind !== 'alternating');

