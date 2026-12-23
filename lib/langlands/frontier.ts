/**
 * The Frontier: the state of the Langlands program as typed data, and the
 * arithmetic of the next case after elliptic curves.
 *
 *  - FRONTIER_NODES / FRONTIER_EDGES: a map of statements, each with a status
 *    (proved and published, proved but not yet refereed, partial, open), a year, the
 *    people, a plain and a precise statement, and a source that was read when
 *    the lesson was written (November 2026). The Lean proofs of December 2026
 *    (BSD, the Artin conjecture, generalised Riemann hypotheses) were added on
 *    23 December 2026 from Andrew Sutherland’s verification pages,
 *    https://math.mit.edu/~drew/openai-bsd/, /alpoge-anon-claude/ and /erh/.
 *  - TIMELINE: dated entries from Gauss to the present, on four tracks.
 *  - Genus 2: point counts of y² = (a quintic) over F_p and F_(p²), the 4 × 4
 *    Euler factor, its two angles, and the laws the normalised traces are
 *    expected to follow: the trace of a random matrix in USp(4) for a typical
 *    curve, and a different law for a curve with real multiplication.
 */

import { factorize, mod, primesUpTo, quadraticCharacterTable } from './arith';
import { discriminant } from './polymod';
import { countPointsBase, zetaPolynomial, zetaRoots, type Complex } from './function-fields';
import { seededRandom } from './sato-tate-sampling';

// ---------------------------------------------------------------------------
// The status map
// ---------------------------------------------------------------------------

/**
 * proved:   proved, and the proof is published or accepted for publication.
 * preprint: a complete proof has been posted by its authors, as papers or as
 *           Lean code, but, as far as the sources show, is not yet through
 *           peer review.
 * partial:  proved in special cases, in one direction only, or subject to a
 *           stated input that is not yet available.
 * open:     a conjecture.
 */
export type Status = 'proved' | 'preprint' | 'partial' | 'open';
export const STATUSES: readonly Status[] = ['proved', 'preprint', 'partial', 'open'];

export const STATUS_LABEL: Record<Status, string> = {
  proved: 'Proved and published',
  preprint: 'Proved, not yet refereed',
  partial: 'Partial or conditional',
  open: 'Open',
};

export type Setting = 'number' | 'function' | 'geometric' | 'local';
export const SETTINGS: readonly Setting[] = ['local', 'number', 'function', 'geometric'];

export const SETTING_LABEL: Record<Setting, string> = {
  number: 'Number fields',
  function: 'Function fields',
  geometric: 'Geometric',
  local: 'Local',
};

export interface FrontierNode {
  id: string;
  /** Full name of the statement. */
  title: string;
  /** A short name for a box on the map (two short lines at most). */
  short: string;
  status: Status;
  setting: Setting;
  /** Outside the program proper, but leaning on it. */
  context?: boolean;
  /** The year the present status was reached; null for an undated open problem. */
  year: number | null;
  people: string;
  /** One plain sentence. */
  plain: string;
  /** The statement with its hypotheses. */
  precise: string;
  /** What the proof rests on, or what is known towards it. */
  restsOn: string;
  /** Why the status is what it is, where that needs saying. */
  note?: string;
  /** Lessons of this module where an instance is computed. */
  lessons: string[];
  source: string;
  sourceLabel: string;
  /** Position on the map: column 0 … 4, row 0 … 8. */
  col: number;
  row: number;
}

export const MAP_COLUMNS = 5;
export const MAP_ROWS = 9;
/** Column headings of the map: one local column, three for number fields, one shared. */
export const MAP_COLUMN_HEADS: readonly { from: number; to: number; label: string }[] = [
  { from: 0, to: 0, label: 'Local fields' },
  { from: 1, to: 3, label: 'Number fields' },
  { from: 4, to: 4, label: 'Function fields and geometry' },
];

export const FRONTIER_NODES: readonly FrontierNode[] = [
  // ----- number fields, first column: GL₁ and GL₂ over Q -----
  {
    id: 'cft',
    title: 'Class field theory: the Langlands correspondence for GL₁',
    short: 'Class field theory (GL₁)',
    status: 'proved',
    setting: 'number',
    year: 1927,
    people: 'Teiji Takagi (existence theorem, 1920), Emil Artin (reciprocity law, 1927), and others',
    plain:
      'When the symmetry group of an equation is commutative, how a prime splits depends only on its remainder modulo a fixed number.',
    precise:
      'For an abelian extension of number fields, the Artin map identifies the Galois group with a quotient of the idele class group; equivalently, one-dimensional Galois representations correspond to Hecke characters, the automorphic forms on GL₁.',
    restsOn:
      'Quadratic reciprocity (Gauss, 1801) is the first case. Everything else on this map is an attempt to do the same for groups that do not commute.',
    lessons: ['reciprocity'],
    source: 'https://en.wikipedia.org/wiki/Class_field_theory',
    sourceLabel: 'Wikipedia: Class field theory',
    col: 1,
    row: 0,
  },
  {
    id: 'langlands-tunnell',
    title: 'The Langlands–Tunnell theorem',
    short: 'Langlands–Tunnell',
    status: 'proved',
    setting: 'number',
    year: 1981,
    people: 'Robert Langlands (1980), Jerrold Tunnell (1981)',
    plain:
      'A two-dimensional Galois representation whose image is a solvable group comes from an automorphic form.',
    precise:
      'A continuous irreducible two-dimensional complex representation of the absolute Galois group of a number field with solvable image is automorphic. For an odd representation over Q the form is a modular form of weight 1.',
    restsOn: 'Langlands’s base change for GL₂, proved with the trace formula.',
    note: 'This was the starting point of Wiles’s proof: it makes the 3-torsion of an elliptic curve modular.',
    lessons: ['a-law-without-a-modulus'],
    source: 'https://en.wikipedia.org/wiki/Langlands%E2%80%93Tunnell_theorem',
    sourceLabel: 'Wikipedia: Langlands–Tunnell theorem',
    col: 1,
    row: 1,
  },
  {
    id: 'modularity-q',
    title: 'Modularity of elliptic curves over Q',
    short: 'Modularity of elliptic curves over Q',
    status: 'proved',
    setting: 'number',
    year: 2001,
    people:
      'Andrew Wiles; Richard Taylor and Wiles (semistable curves, 1995); Christophe Breuil, Brian Conrad, Fred Diamond and Taylor (all curves, 2001)',
    plain: 'The point counts of every elliptic curve with rational coefficients are the coefficients of a modular form.',
    precise:
      'For every elliptic curve E over Q of conductor N there is a newform of weight 2 and level N whose Hecke eigenvalue at each prime p not dividing N is p + 1 minus the number of points of E modulo p.',
    restsOn:
      'Langlands–Tunnell for the 3-torsion, then modularity lifting (the Taylor–Wiles method) to pass from the 3-torsion to the whole curve.',
    lessons: ['modularity', 'curves-over-finite-fields'],
    source: 'https://doi.org/10.1090/S0894-0347-01-00370-8',
    sourceLabel: 'Breuil, Conrad, Diamond and Taylor, J. Amer. Math. Soc. 14 (2001)',
    col: 1,
    row: 2,
  },
  {
    id: 'flt',
    title: 'Fermat’s Last Theorem',
    short: 'Fermat’s Last Theorem',
    status: 'proved',
    setting: 'number',
    context: true,
    year: 1995,
    people: 'Andrew Wiles; Richard Taylor and Wiles (1995), after Gerhard Frey, Jean-Pierre Serre and Ken Ribet',
    plain: 'No two positive whole n-th powers add up to an n-th power when n is at least 3.',
    precise:
      'A solution would give a semistable elliptic curve (the Frey curve) that Ribet’s theorem shows cannot be modular. Wiles and Taylor proved that every semistable elliptic curve over Q is modular.',
    restsOn: 'Modularity of semistable elliptic curves, and Ribet’s level-lowering theorem (1990).',
    note: 'Not part of the Langlands program, but its best-known consequence.',
    lessons: ['modularity'],
    source: 'https://annals.math.princeton.edu/1995/141-3/p01',
    sourceLabel: 'Wiles, Annals of Mathematics 141 (1995)',
    col: 1,
    row: 3,
  },
  {
    id: 'serre',
    title: 'Serre’s modularity conjecture',
    short: 'Serre’s modularity conjecture',
    status: 'proved',
    setting: 'number',
    year: 2009,
    people: 'Chandrashekhar Khare and Jean-Pierre Wintenberger (2009), using work of Mark Kisin',
    plain: 'Every odd two-dimensional Galois representation in characteristic p comes from a modular form.',
    precise:
      'Every odd, irreducible, continuous representation of the absolute Galois group of Q in GL₂ of a finite field arises from a modular eigenform, of the weight and level that Serre predicted in 1987.',
    restsOn:
      'Modularity lifting theorems descended from Wiles’s, potential modularity (Taylor), and an induction on the prime and the level.',
    lessons: ['galois-representations'],
    source: 'https://en.wikipedia.org/wiki/Serre%27s_modularity_conjecture',
    sourceLabel: 'Wikipedia: Serre’s modularity conjecture',
    col: 1,
    row: 4,
  },
  {
    id: 'artin-odd',
    title: 'Two-dimensional Artin representations: the odd case',
    short: 'Two-dimensional Artin: odd case',
    status: 'proved',
    setting: 'number',
    year: 2009,
    people: 'A consequence of Serre’s conjecture (Khare and Wintenberger, 2009); solvable image earlier by Langlands and Tunnell',
    plain:
      'A polynomial whose roots are permuted by 2 × 2 complex matrices, with complex conjugation acting as a reflection, has its splitting law given by a modular form of weight 1.',
    precise:
      'Every odd, irreducible, continuous two-dimensional complex representation of the absolute Galois group of Q comes from a holomorphic newform of weight 1; in particular its Artin L-function is entire.',
    restsOn: 'Serre’s modularity conjecture, applied modulo infinitely many primes.',
    lessons: ['a-law-without-a-modulus'],
    source: 'https://en.wikipedia.org/wiki/Artin_L-function',
    sourceLabel: 'Wikipedia: Artin L-function',
    col: 1,
    row: 5,
  },
  {
    id: 'artin-even',
    title: 'Two-dimensional Artin representations: the even case',
    short: 'Two-dimensional Artin: even case',
    status: 'partial',
    setting: 'number',
    year: 1981,
    people: 'Solvable image: Langlands and Tunnell. General case: open',
    plain:
      'When complex conjugation acts trivially, the matching object should be a Maass form, a real-analytic cousin of a modular form. That is known only when the symmetry group is solvable.',
    precise:
      'An even irreducible two-dimensional complex Galois representation over Q should correspond to a Maass form with Laplace eigenvalue 1/4. This is proved for solvable image and open when the image is icosahedral.',
    restsOn:
      'The methods that settled the odd case use algebraic geometry, and Maass forms are not known to appear in the geometry of any algebraic variety.',
    lessons: [],
    source: 'https://en.wikipedia.org/wiki/Artin_L-function',
    sourceLabel: 'Wikipedia: Artin L-function',
    col: 1,
    row: 6,
  },
  {
    id: 'artin-general',
    title: 'The Artin conjecture in general',
    short: 'Artin conjecture, all dimensions',
    status: 'preprint',
    setting: 'number',
    year: 2026,
    people: 'Stated by Emil Artin (1920s); proved by Levent Alpöge and a colleague, working with Claude (2026)',
    plain: 'The L-function built from any finite group of symmetries of a polynomial should have no poles.',
    precise:
      'The Artin L-function of a non-trivial irreducible complex representation of a Galois group of number fields is entire. It would follow if every such representation of dimension n were automorphic on GLₙ, and that stronger statement is still open.',
    restsOn:
      'Earlier results cover dimension 1 (class field theory), in the two-dimensional cases on this map, and in scattered higher cases. Brauer proved in 1947 that these functions are at least meromorphic.',
    note: 'The proof is Lean code released on 12 December 2026. Andrew Sutherland (MIT) checked it independently, and it is not yet refereed. The Lean statement is about the L-function only: it does not produce the automorphic form that the program predicts.',
    lessons: ['l-functions'],
    source: 'https://math.mit.edu/~drew/alpoge-anon-claude/',
    sourceLabel: 'Andrew Sutherland’s verification page',
    col: 1,
    row: 7,
  },
  {
    id: 'bsd',
    title: 'The Birch and Swinnerton-Dyer conjecture',
    short: 'Birch and Swinnerton-Dyer',
    status: 'preprint',
    setting: 'number',
    context: true,
    year: 2026,
    people: 'Stated by Bryan Birch and Peter Swinnerton-Dyer (1960s); proved by OpenAI (2026)',
    plain:
      'The number of independent rational points of infinite order on an elliptic curve equals the order to which its L-function vanishes at the centre.',
    precise:
      'For an elliptic curve E over Q, the rank of E(Q) equals the order of vanishing of L(E, s) at s = 1. When that order is 0 or 1 this is a published theorem (Gross and Zagier 1986, Kolyvagin 1989). For every order it has a Lean proof. The full formula for the leading coefficient is open in general.',
    restsOn: 'Even to state it, the L-function must make sense at s = 1, which is what modularity provides.',
    note: 'A Clay Millennium Problem. Outside the program, but stated in its language. OpenAI’s Lean proof of December 2026 passed Andrew Sutherland’s independent checks and is not yet refereed. See the Birch and Swinnerton-Dyer module.',
    lessons: ['l-functions'],
    source: 'https://math.mit.edu/~drew/openai-bsd/',
    sourceLabel: 'Andrew Sutherland’s verification page',
    col: 1,
    row: 8,
  },

  // ----- number fields, second column: GL₂ beyond the first theorems -----
  {
    id: 'deligne-ramanujan',
    title: 'Ramanujan’s conjecture for holomorphic modular forms',
    short: 'Ramanujan’s bound for τ(n)',
    status: 'proved',
    setting: 'number',
    year: 1974,
    people: 'Pierre Deligne (1974)',
    plain: 'Ramanujan’s guess that |τ(p)| never exceeds 2p^(11/2) is true.',
    precise:
      'For a holomorphic cuspidal Hecke eigenform of weight k ≥ 2, the eigenvalue at a prime p not dividing the level has absolute value at most 2p^((k−1)/2).',
    restsOn:
      'Deligne’s proof of the Weil conjectures: the Riemann hypothesis for varieties over finite fields, applied to a variety built from the modular form.',
    lessons: ['hecke-operators'],
    source: 'https://en.wikipedia.org/wiki/Ramanujan%E2%80%93Petersson_conjecture',
    sourceLabel: 'Wikipedia: Ramanujan–Petersson conjecture',
    col: 2,
    row: 0,
  },
  {
    id: 'sato-tate',
    title: 'The Sato–Tate conjecture for elliptic curves',
    short: 'Sato–Tate for elliptic curves',
    status: 'proved',
    setting: 'number',
    year: 2011,
    people:
      'Laurent Clozel, Michael Harris, Nicholas Shepherd-Barron and Richard Taylor (2008–2010, under a condition); Thomas Barnet-Lamb, David Geraghty, Harris and Taylor (2011)',
    plain: 'The normalised errors in the point counts of an elliptic curve fill out a semicircle.',
    precise:
      'For an elliptic curve without complex multiplication over a totally real field, the numbers a_p / 2√p are equidistributed in [−1, 1] with density (2/π)√(1 − x²).',
    restsOn:
      'Potential automorphy of every symmetric power of the curve’s Galois representation, which gives the analytic properties of the symmetric power L-functions.',
    lessons: ['sato-tate'],
    source: 'https://doi.org/10.2977/PRIMS/31',
    sourceLabel: 'Barnet-Lamb, Geraghty, Harris and Taylor, Publ. RIMS 47 (2011)',
    col: 2,
    row: 1,
  },
  {
    id: 'sympow',
    title: 'Symmetric power functoriality for holomorphic modular forms',
    short: 'Symmetric powers of modular forms',
    status: 'proved',
    setting: 'number',
    year: 2021,
    people: 'James Newton and Jack Thorne (2021)',
    plain: 'Every symmetric power of a modular form is itself automorphic: an actual form, not only a potential one.',
    precise:
      'For a holomorphic cuspidal Hecke eigenform f of weight at least 2 without complex multiplication, the symmetric power lifting Symⁿ f exists as a cuspidal automorphic representation of GLₙ₊₁ over Q, for every n ≥ 1.',
    restsOn:
      'Earlier cases for n ≤ 4 (Gelbart–Jacquet, Kim–Shahidi, Kim) worked for all forms; the new argument moves through p-adic families of forms and so needs holomorphic ones.',
    lessons: ['the-dual-group', 'sato-tate'],
    source: 'https://arxiv.org/abs/2009.07180',
    sourceLabel: 'Newton and Thorne, Publ. Math. IHÉS 134 (2021); arXiv 2009.07180',
    col: 2,
    row: 2,
  },
  {
    id: 'real-quadratic',
    title: 'Modularity of elliptic curves over real quadratic fields',
    short: 'Elliptic curves over real quadratic fields',
    status: 'proved',
    setting: 'number',
    year: 2015,
    people: 'Nuno Freitas, Bao Le Hung and Samir Siksek (2015)',
    plain: 'Allow √2 or √5 among the coefficients of an elliptic curve and it is still modular.',
    precise:
      'Every elliptic curve over a real quadratic field is modular: its L-function is that of a Hilbert modular form of parallel weight 2.',
    restsOn: 'Modularity lifting over totally real fields, plus a study of the rational points on a few modular curves to handle the curves the lifting theorems miss.',
    lessons: ['modularity'],
    source: 'https://arxiv.org/abs/1310.7088',
    sourceLabel: 'Freitas, Le Hung and Siksek, Invent. Math. 201 (2015); arXiv 1310.7088',
    col: 2,
    row: 3,
  },
  {
    id: 'cm-automorphy',
    title: 'Potential automorphy over CM fields',
    short: 'Potential automorphy over CM fields',
    status: 'proved',
    setting: 'number',
    year: 2023,
    people:
      'Patrick Allen, Frank Calegari, Ana Caraiani, Toby Gee, David Helm, Bao Le Hung, James Newton, Peter Scholze, Richard Taylor and Jack Thorne (posted 2018, published 2023)',
    plain:
      'Over fields that contain numbers like √−1, every elliptic curve becomes modular after enlarging the field, and that is enough to prove Sato–Tate for it.',
    precise:
      'Modularity lifting theorems for regular n-dimensional Galois representations over a CM field with no self-duality condition. Consequences: every elliptic curve over a CM field is potentially modular and satisfies Sato–Tate, and the Ramanujan conjecture holds for weight zero cuspidal automorphic representations of GL₂ over a CM field.',
    restsOn:
      'Scholze’s construction of Galois representations for torsion classes in the cohomology of locally symmetric spaces, and the Calegari–Geraghty extension of the Taylor–Wiles method.',
    lessons: ['sato-tate'],
    source: 'https://annals.math.princeton.edu/2023/197-3/p02',
    sourceLabel: 'Annals of Mathematics 197 (2023)',
    col: 2,
    row: 4,
  },
  {
    id: 'imag-quadratic',
    title: 'Modularity of elliptic curves over imaginary quadratic fields',
    short: 'Elliptic curves over imaginary quadratic fields',
    status: 'partial',
    setting: 'number',
    year: 2023,
    people: 'Ana Caraiani and James Newton (posted 2023; accepted version October 2026)',
    plain:
      'Over infinitely many imaginary quadratic fields, including Q(√−1), Q(√−2), Q(√−3) and Q(√−5), every elliptic curve is modular.',
    precise:
      'If F is an imaginary quadratic field over which the modular curve X₀(15), an elliptic curve of rank 0 over Q, still has rank 0, then every elliptic curve over F is modular.',
    restsOn: 'The ten-author paper on CM fields, and a new local–global compatibility theorem for the Galois representations it uses.',
    note: 'Marked partial because the theorem covers the fields satisfying the rank condition, not every imaginary quadratic field. A paper released by OpenAI and dated October 2026 claims the result for all of them; it has no Lean proof and is not refereed.',
    lessons: ['modularity'],
    source: 'https://arxiv.org/abs/2301.10509',
    sourceLabel: 'Caraiani and Newton, arXiv 2301.10509',
    col: 2,
    row: 5,
  },
  {
    id: 'sympow-maass',
    title: 'Symmetric powers of Maass forms',
    short: 'Symmetric powers of Maass forms',
    status: 'partial',
    setting: 'number',
    year: 2003,
    people:
      'Stephen Gelbart and Hervé Jacquet (Sym², 1978); Henry Kim and Freydoon Shahidi (Sym³, 2002); Kim (Sym⁴, 2003)',
    plain: 'For Maass forms the symmetric square, cube and fourth power are known to be automorphic. The fifth is not.',
    precise:
      'For a cuspidal automorphic representation of GL₂ over any number field, the liftings Sym², Sym³ and Sym⁴ exist as automorphic representations of GL₃, GL₄ and GL₅. For Maass forms, Symⁿ is open for n ≥ 5.',
    restsOn: 'The Langlands–Shahidi method and converse theorems. No Galois representations are available for Maass forms, so the methods used for holomorphic forms do not apply.',
    lessons: ['the-dual-group'],
    source: 'https://doi.org/10.1090/S0894-0347-02-00410-1',
    sourceLabel: 'Kim, J. Amer. Math. Soc. 16 (2003)',
    col: 2,
    row: 6,
  },
  {
    id: 'ramanujan',
    title: 'The Ramanujan conjecture for Maass forms',
    short: 'Ramanujan conjecture for Maass forms',
    status: 'open',
    setting: 'number',
    year: null,
    people: 'Generalised from Ramanujan (1916) by Hans Petersson, Ichirō Satake and others',
    plain: 'The Hecke eigenvalues of a Maass form should obey the same bound that Deligne proved for holomorphic forms.',
    precise:
      'For a Maass cusp form on a congruence subgroup, the Hecke eigenvalue at an unramified prime p, suitably normalised, has absolute value at most 2. More generally, cuspidal automorphic representations of GLₙ should be tempered at every place.',
    restsOn:
      'It would follow from functoriality for all symmetric powers. The symmetric fourth power gives the best bound known, with exponent 7/64 where the conjecture says 0 (Kim and Sarnak, 2003).',
    lessons: ['hecke-operators'],
    source: 'https://en.wikipedia.org/wiki/Ramanujan%E2%80%93Petersson_conjecture',
    sourceLabel: 'Wikipedia: Ramanujan–Petersson conjecture',
    col: 2,
    row: 7,
  },
  {
    id: 'selberg',
    title: 'Selberg’s eigenvalue conjecture',
    short: 'Selberg’s eigenvalue conjecture',
    status: 'open',
    setting: 'number',
    year: null,
    people: 'Atle Selberg (1965)',
    plain: 'The lowest vibration frequency of a modular surface is never below a certain threshold.',
    precise:
      'Every non-zero eigenvalue of the Laplace operator on Maass forms for a congruence subgroup is at least 1/4. Selberg proved 3/16; the best bound known is 975/4096 ≈ 0.238 (Kim and Sarnak, 2003).',
    restsOn: 'It is the Ramanujan conjecture at the infinite place, and would also follow from functoriality.',
    lessons: [],
    source: 'https://en.wikipedia.org/wiki/Selberg%27s_1/4_conjecture',
    sourceLabel: 'Wikipedia: Selberg’s 1/4 conjecture',
    col: 2,
    row: 8,
  },

  // ----- number fields, third column: beyond GL₂ -----
  {
    id: 'arthur',
    title: 'Endoscopic classification for symplectic and orthogonal groups',
    short: 'Arthur’s classification for classical groups',
    status: 'partial',
    setting: 'number',
    year: 2013,
    people:
      'James Arthur (2013); Chung Pang Mok (unitary groups, 2015); Hiraku Atobe, Wee Teck Gan, Atsushi Ichino, Tasho Kaletha, Alberto Mínguez and Sug Woo Shin (2024)',
    plain:
      'The automorphic forms on symplectic and orthogonal groups are described completely in terms of automorphic forms on general linear groups.',
    precise:
      'Arthur’s book classifies the automorphic representations of quasi-split symplectic and special orthogonal groups by transfer to GLₙ: a case of functoriality. The book relied on results that had not then been written down.',
    restsOn: 'The stable trace formula, the fundamental lemma, and local Langlands for GLₙ.',
    note:
      'A 2024 paper by six authors (revised July 2026) supplies the missing local arguments and states that the classification is now conditional only on the twisted weighted fundamental lemma, which has not been proved in full.',
    lessons: ['the-dual-group'],
    source: 'https://arxiv.org/abs/2410.13504',
    sourceLabel: 'Atobe, Gan, Ichino, Kaletha, Mínguez and Shin, arXiv 2410.13504',
    col: 3,
    row: 1,
  },
  {
    id: 'abelian-potential',
    title: 'Potential modularity of abelian surfaces',
    short: 'Abelian surfaces: potential modularity',
    status: 'proved',
    setting: 'number',
    year: 2021,
    people: 'George Boxer, Frank Calegari, Toby Gee and Vincent Pilloni (posted 2018, published 2021)',
    plain: 'Every genus 2 curve becomes modular after enlarging the field of coefficients.',
    precise:
      'Abelian surfaces over a totally real field are potentially modular: modular over some finite totally real extension. Their L-functions therefore continue to the whole plane as meromorphic functions and satisfy the expected functional equation.',
    restsOn: 'A modularity lifting theorem for the group GSp₄ in weight 2, where the forms are not seen by ordinary cohomology, using higher Hida theory.',
    lessons: [],
    source: 'https://arxiv.org/abs/1812.09269',
    sourceLabel: 'Boxer, Calegari, Gee and Pilloni, Publ. Math. IHÉS 134 (2021); arXiv 1812.09269',
    col: 3,
    row: 2,
  },
  {
    id: 'abelian-modular',
    title: 'Modularity of a positive proportion of abelian surfaces over Q',
    short: 'Abelian surfaces: modular for a positive proportion',
    status: 'preprint',
    setting: 'number',
    year: 2025,
    people: 'George Boxer, Frank Calegari, Toby Gee and Vincent Pilloni (posted February 2025)',
    plain: 'A positive proportion of genus 2 curves over Q are matched by a Siegel modular form, with no enlargement of the field.',
    precise:
      'An abelian surface over Q that is ordinary at 3 and “3-distinguished” is modular, subject to assumptions on its 3-torsion representation: a big image hypothesis and a technical condition at the prime 2. These hold for a positive proportion of abelian surfaces over Q.',
    restsOn:
      'A “2–3 switch” in the spirit of Wiles’s 3–5 switch, and a new classicality theorem for ordinary p-adic Siegel modular forms in the style of Lue Pan.',
    note: 'A 230-page preprint, arXiv 2502.20645. No journal reference was listed when this lesson was written.',
    lessons: [],
    source: 'https://arxiv.org/abs/2502.20645',
    sourceLabel: 'Boxer, Calegari, Gee and Pilloni, arXiv 2502.20645',
    col: 3,
    row: 3,
  },
  {
    id: 'paramodular',
    title: 'The paramodular conjecture',
    short: 'Paramodular conjecture',
    status: 'open',
    setting: 'number',
    year: null,
    people: 'Armand Brumer and Kenneth Kramer (made precise 2010–2014, amended 2018)',
    plain: 'Every genus 2 curve over Q with no extra symmetry should be matched by a specific kind of Siegel modular form.',
    precise:
      'Abelian surfaces over Q of conductor N whose only endomorphisms are the integers should correspond to Siegel paramodular newforms of weight 2 and level N with rational eigenvalues that are not lifts from smaller groups, with matching L-functions. (The 2018 amendment adds a second kind of geometric object to the same side.)',
    restsOn: 'Proved for a positive proportion in the 2025 preprint, and checked for individual surfaces of small conductor.',
    lessons: [],
    source: 'https://arxiv.org/abs/1004.4699',
    sourceLabel: 'Brumer and Kramer, arXiv 1004.4699',
    col: 3,
    row: 4,
  },
  {
    id: 'functoriality',
    title: 'Functoriality in general',
    short: 'Functoriality in general',
    status: 'open',
    setting: 'number',
    year: null,
    people: 'Robert Langlands (1967)',
    plain: 'Every map between dual groups should carry automorphic forms on one group to automorphic forms on another.',
    precise:
      'For reductive groups G and H over a number field and a homomorphism of L-groups from ᴸH to ᴸG, every automorphic representation of H should transfer to one of G, compatibly with Satake parameters at almost every prime.',
    restsOn:
      'Known for a short list of maps: base change for GL₂ and cyclic base change for GLₙ, the low symmetric powers, the classical groups into GLₙ, and others. No general method is known.',
    lessons: ['the-dual-group'],
    source: 'https://sunsite.ubc.ca/DigitalMathArchive/Langlands/functoriality.html',
    sourceLabel: 'The Work of Robert Langlands: Functoriality',
    col: 3,
    row: 6,
  },
  {
    id: 'reciprocity',
    title: 'Reciprocity in general',
    short: 'Reciprocity: every motive is automorphic',
    status: 'open',
    setting: 'number',
    year: null,
    people: 'Robert Langlands; in this form also Jean-Marc Fontaine and Barry Mazur',
    plain: 'Every system of equations with rational coefficients should have its point counts recorded by some automorphic form.',
    precise:
      'The L-function of every motive over a number field (in practice, of every irreducible Galois representation that comes from geometry) should be the L-function of a cuspidal automorphic representation of some GLₙ.',
    restsOn: 'Known for GL₁, for elliptic curves over Q and some other fields, and for families of cases reached by modularity lifting. Open in general, even for GL₂.',
    lessons: ['galois-representations', 'every-prime-at-once'],
    source: 'https://en.wikipedia.org/wiki/Langlands_program',
    sourceLabel: 'Wikipedia: Langlands program',
    col: 3,
    row: 7,
  },
  {
    id: 'rh',
    title: 'The Riemann hypothesis',
    short: 'Riemann hypothesis',
    status: 'preprint',
    setting: 'number',
    context: true,
    year: 2026,
    people: 'Stated by Bernhard Riemann (1859); proved by Levent Alpöge, working with Claude (2026)',
    plain: 'Every non-trivial zero of the zeta function lies on one vertical line.',
    precise:
      'The non-trivial zeros of the Riemann zeta function have real part 1/2. The same is expected of every automorphic L-function. That generalised hypothesis is open in general; it has Lean proofs, not yet refereed, for Dirichlet L-functions (November 2026) and for finite-order Hecke and Artin L-functions and elliptic curves over Q (December 2026). The analogue for curves over finite fields is a theorem.',
    restsOn: 'Nothing on this map proves it. The proof, released on 20 November 2026, is a Lean library that depends only on Mathlib. The program supplies the L-functions the generalised hypothesis is about.',
    note: 'A Clay Millennium Problem, outside the program. The Lean FRO and the Mathlib Initiative certified the proof on 21 November 2026; no paper has been refereed. See the Riemann Hypothesis module.',
    lessons: ['l-functions', 'the-rosetta-stone'],
    source: 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/',
    sourceLabel: 'Lean FRO and Mathlib Initiative',
    col: 3,
    row: 8,
  },

  // ----- local fields -----
  {
    id: 'local-gln',
    title: 'The local Langlands correspondence for GLₙ',
    short: 'Local Langlands for GLₙ',
    status: 'proved',
    setting: 'local',
    year: 2001,
    people: 'Michael Harris and Richard Taylor (2001); Guy Henniart (2000); a new proof by Peter Scholze (2013)',
    plain: 'At a single prime, the dictionary between Galois representations and representations of matrix groups is complete for GLₙ.',
    precise:
      'For a p-adic field K there is a unique bijection, compatible with L-functions and ε-factors of pairs, between irreducible smooth representations of GLₙ(K) and n-dimensional Frobenius-semisimple Weil–Deligne representations of K.',
    restsOn:
      'The cohomology of Shimura varieties and Lubin–Tate spaces. Over local fields of positive characteristic it was proved by Laumon, Rapoport and Stuhler in 1993.',
    lessons: ['every-prime-at-once'],
    source: 'https://en.wikipedia.org/wiki/Local_Langlands_conjectures',
    sourceLabel: 'Wikipedia: Local Langlands conjectures',
    col: 0,
    row: 1,
  },
  {
    id: 'fundamental-lemma',
    title: 'The fundamental lemma',
    short: 'The fundamental lemma',
    status: 'proved',
    setting: 'local',
    year: 2008,
    people:
      'Conjectured by Robert Langlands and Diana Shelstad (1980s); unitary groups by Gérard Laumon and Ngô Bảo Châu; in general by Ngô (posted 2008, published 2010)',
    plain: 'A family of identities between counts on two different groups, needed before the trace formula can compare them.',
    precise:
      'Certain combinations of orbital integrals on a reductive group over a p-adic field equal stable orbital integrals on its endoscopic groups. Ngô proved the Lie algebra version over function fields; Waldspurger had shown that this implies the statement for p-adic fields.',
    restsOn: 'The geometry of the Hitchin fibration: a problem about p-adic integrals solved by counting points on spaces over finite fields.',
    lessons: ['the-rosetta-stone'],
    source: 'https://arxiv.org/abs/0801.0446',
    sourceLabel: 'Ngô, Publ. Math. IHÉS 111 (2010); arXiv 0801.0446',
    col: 0,
    row: 2,
  },
  {
    id: 'fargues-scholze',
    title: 'Geometrization of the local Langlands correspondence',
    short: 'Geometrized local Langlands',
    status: 'partial',
    setting: 'local',
    year: 2021,
    people: 'Laurent Fargues and Peter Scholze (posted 2021; accepted version 2024)',
    plain:
      'For every group at every prime, each representation is given a Galois-side label, by treating the prime as if it were a curve.',
    precise:
      'For any reductive group G over a p-adic field, geometric Langlands on the Fargues–Fontaine curve attaches a semisimple L-parameter to every irreducible smooth representation of G. The paper also formulates a categorical local Langlands conjecture, which is open.',
    restsOn: 'Perfectoid geometry, a geometric Satake equivalence on the curve, and Vincent Lafforgue’s excursion operators.',
    note:
      'Marked partial: the construction of parameters is a theorem, while the expected properties of the map and the categorical equivalence are not. In May 2026 David Hansen and Lucas Mann posted a programme towards the categorical conjecture for quasi-split groups, resting on a hypothesis they expect to prove separately (arXiv 2606.00983).',
    lessons: ['every-prime-at-once'],
    source: 'https://arxiv.org/abs/2102.13459',
    sourceLabel: 'Fargues and Scholze, arXiv 2102.13459',
    col: 0,
    row: 4,
  },

  // ----- function fields and geometry -----
  {
    id: 'weil-curves',
    title: 'The Riemann hypothesis for curves over finite fields',
    short: 'Riemann hypothesis for curves over finite fields',
    status: 'proved',
    setting: 'function',
    year: 1948,
    people: 'Helmut Hasse (genus 1, 1930s); André Weil (announced 1940, proofs published 1948)',
    plain: 'For a curve over a finite field the zeros of the zeta function do lie on the line, so point counts miss their expected value by a bounded amount.',
    precise:
      'For a smooth projective curve of genus g over the field with q elements, the 2g inverse roots of the numerator of its zeta function have absolute value √q. Hence the number of points differs from q + 1 by at most 2g√q.',
    restsOn: 'Intersection theory on the product of the curve with itself. Deligne proved the generalisation to all dimensions in 1974.',
    lessons: ['the-rosetta-stone', 'curves-over-finite-fields'],
    source: 'https://en.wikipedia.org/wiki/Weil_conjectures',
    sourceLabel: 'Wikipedia: Weil conjectures',
    col: 4,
    row: 0,
  },
  {
    id: 'ff-gln',
    title: 'The Langlands correspondence for GLₙ over function fields',
    short: 'Langlands for GLₙ over function fields',
    status: 'proved',
    setting: 'function',
    year: 2002,
    people: 'Vladimir Drinfeld (n = 2, from 1974); Laurent Lafforgue (all n, published 2002)',
    plain: 'In Weil’s middle column the correspondence for GLₙ is complete, in both directions.',
    precise:
      'For the function field F of a curve over a finite field, cuspidal automorphic representations of GLₙ over F correspond one to one with irreducible n-dimensional ℓ-adic representations of the Galois group of F with finite-order determinant, matching Hecke eigenvalues with Frobenius eigenvalues at every unramified place.',
    restsOn: 'The cohomology of moduli spaces of Drinfeld’s shtukas, and Deligne’s work on the Weil conjectures.',
    lessons: ['the-rosetta-stone'],
    source: 'https://en.wikipedia.org/wiki/Lafforgue%27s_theorem',
    sourceLabel: 'Wikipedia: Lafforgue’s theorem',
    col: 4,
    row: 1,
  },
  {
    id: 'vlafforgue',
    title: 'Global Langlands parameters for every reductive group over a function field',
    short: 'All groups over function fields: automorphic → Galois',
    status: 'proved',
    setting: 'function',
    year: 2018,
    people: 'Vincent Lafforgue (posted 2012, published 2018)',
    plain: 'Over function fields, every automorphic form on every group has a Galois-side label. Only this direction is proved.',
    precise:
      'For a reductive group G over a function field, the space of cuspidal automorphic forms decomposes canonically according to semisimple Langlands parameters with values in the dual group, compatibly with the Satake isomorphism at unramified places.',
    restsOn: 'Shtukas for general groups, the geometric Satake equivalence, and the new “excursion operators”.',
    note: 'The statement on this node is the automorphic-to-Galois direction, which is a theorem. The converse is open.',
    lessons: ['the-rosetta-stone', 'the-dual-group'],
    source: 'https://arxiv.org/abs/1209.5352',
    sourceLabel: 'V. Lafforgue, J. Amer. Math. Soc. 31 (2018); arXiv 1209.5352',
    col: 4,
    row: 3,
  },
  {
    id: 'geometric',
    title: 'The geometric Langlands conjecture: unramified, characteristic zero',
    short: 'Geometric Langlands (unramified, char. 0)',
    status: 'preprint',
    setting: 'geometric',
    year: 2024,
    people:
      'Dennis Gaitsgory and Sam Raskin with Dima Arinkin, Dario Beraldo, Justin Campbell, Lin Chen, Joakim Faergeman, Kevin Lin and Nick Rozenblyum (five papers posted 2024)',
    plain: 'In Weil’s third column, on a Riemann surface with no punctures, the two sides are equivalent.',
    precise:
      'For a smooth projective curve X over a field of characteristic zero and a reductive group G, the category of D-modules on the stack of G-bundles on X is equivalent to a category of ind-coherent sheaves (with nilpotent singular support) on the stack of local systems on X for the dual group.',
    restsOn: 'Derived algebraic geometry, and thirty years of work following Beilinson and Drinfeld. Gaitsgory set out the plan of the proof in 2013.',
    note:
      'Five preprints of more than 800 pages in all; the arXiv listings showed no journal reference when this lesson was written. The 2025 Breakthrough Prize in Mathematics was awarded to Gaitsgory with a citation that names this proof.',
    lessons: ['the-rosetta-stone'],
    source: 'https://people.mpim-bonn.mpg.de/gaitsgde/GLC/',
    sourceLabel: 'Gaitsgory’s page for the five papers',
    col: 4,
    row: 5,
  },
  {
    id: 'geometric-beyond',
    title: 'Geometric Langlands with ramification, and in positive characteristic',
    short: 'Geometric Langlands: ramified, char. p',
    status: 'partial',
    setting: 'geometric',
    year: 2025,
    people: 'Many authors; for positive characteristic, Gaitsgory and Raskin (posted 2025)',
    plain: 'Allow punctures in the surface, or work over a finite field, and the conjecture is not yet proved.',
    precise:
      'A 2025 preprint of Gaitsgory and Raskin deduces part of the conjecture for ℓ-adic sheaves in positive characteristic from the characteristic zero theorem, and says plainly that the full statement there is out of reach. Versions with ramification are proved in special cases only.',
    restsOn: 'The characteristic zero theorem. This is the version that would speak directly to function fields.',
    lessons: ['the-rosetta-stone'],
    source: 'https://arxiv.org/abs/2508.02237',
    sourceLabel: 'Gaitsgory and Raskin, arXiv 2508.02237',
    col: 4,
    row: 6,
  },
];

export type EdgeKind = 'case-of' | 'used-for' | 'analogue-of';

export const EDGE_PHRASE: Record<EdgeKind, { forward: string; backward: string }> = {
  'case-of': { forward: 'is a case of', backward: 'has as a case' },
  'used-for': { forward: 'feeds into', backward: 'rests on' },
  'analogue-of': { forward: 'is the function field analogue of', backward: 'has a proved analogue in' },
};

export interface FrontierEdge {
  from: string;
  to: string;
  kind: EdgeKind;
}

export const FRONTIER_EDGES: readonly FrontierEdge[] = [
  { from: 'cft', to: 'reciprocity', kind: 'case-of' },
  { from: 'cft', to: 'artin-general', kind: 'case-of' },
  { from: 'langlands-tunnell', to: 'modularity-q', kind: 'used-for' },
  { from: 'langlands-tunnell', to: 'artin-even', kind: 'used-for' },
  { from: 'modularity-q', to: 'flt', kind: 'used-for' },
  { from: 'modularity-q', to: 'bsd', kind: 'used-for' },
  { from: 'modularity-q', to: 'reciprocity', kind: 'case-of' },
  { from: 'serre', to: 'artin-odd', kind: 'used-for' },
  { from: 'artin-odd', to: 'artin-general', kind: 'case-of' },
  { from: 'artin-even', to: 'artin-general', kind: 'case-of' },
  { from: 'artin-general', to: 'reciprocity', kind: 'case-of' },
  { from: 'deligne-ramanujan', to: 'ramanujan', kind: 'case-of' },
  { from: 'sympow', to: 'functoriality', kind: 'case-of' },
  { from: 'sympow-maass', to: 'functoriality', kind: 'case-of' },
  { from: 'selberg', to: 'ramanujan', kind: 'case-of' },
  { from: 'real-quadratic', to: 'reciprocity', kind: 'case-of' },
  { from: 'cm-automorphy', to: 'imag-quadratic', kind: 'used-for' },
  { from: 'imag-quadratic', to: 'reciprocity', kind: 'case-of' },
  { from: 'fundamental-lemma', to: 'arthur', kind: 'used-for' },
  { from: 'local-gln', to: 'arthur', kind: 'used-for' },
  { from: 'arthur', to: 'functoriality', kind: 'case-of' },
  { from: 'abelian-potential', to: 'abelian-modular', kind: 'used-for' },
  { from: 'abelian-modular', to: 'paramodular', kind: 'case-of' },
  { from: 'paramodular', to: 'reciprocity', kind: 'case-of' },
  { from: 'weil-curves', to: 'rh', kind: 'analogue-of' },
  { from: 'ff-gln', to: 'vlafforgue', kind: 'used-for' },
  { from: 'vlafforgue', to: 'fargues-scholze', kind: 'used-for' },
  { from: 'geometric', to: 'geometric-beyond', kind: 'used-for' },
];

export function getNode(id: string): FrontierNode {
  const node = FRONTIER_NODES.find((n) => n.id === id);
  if (!node) throw new Error(`Unknown node ${id}`);
  return node;
}

export interface Neighbour {
  node: FrontierNode;
  kind: EdgeKind;
  /** 'out' when the edge leaves the given node. */
  direction: 'out' | 'in';
}

/** The nodes joined to `id`, with the edge read from the point of view of `id`. */
export function neighbours(id: string): Neighbour[] {
  const out: Neighbour[] = [];
  for (const e of FRONTIER_EDGES) {
    if (e.from === id) out.push({ node: getNode(e.to), kind: e.kind, direction: 'out' });
    else if (e.to === id) out.push({ node: getNode(e.from), kind: e.kind, direction: 'in' });
  }
  return out;
}

/** The decade a year falls in, as its first year: 1995 → 1990. */
export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

/**
 * Nodes that count as surveyed territory by the end of `year`: everything
 * that is not open and whose status was reached by then.
 */
export function settledBy(year: number): FrontierNode[] {
  return FRONTIER_NODES.filter((n) => n.status !== 'open' && n.year !== null && n.year <= year);
}

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------

export type TimelineKind = 'theorem' | 'conjecture' | 'idea' | 'prize' | 'programme';
/** A timeline entry's status: that of the statement today, or 'milestone' for letters, ideas and prizes. */
export type TimelineStatus = Status | 'milestone';
export const TIMELINE_STATUSES: readonly TimelineStatus[] = [...STATUSES, 'milestone'];

export interface TimelineEntry {
  id: string;
  year: number;
  /** Shown instead of the year when the entry spans several. */
  yearLabel?: string;
  track: Setting;
  kind: TimelineKind;
  status: TimelineStatus;
  title: string;
  people: string;
  /** One sentence saying what happened. */
  statement: string;
  /** A second sentence of context. */
  context: string;
  source: string;
  sourceLabel: string;
  /** The node of the status map this entry is about, if any. */
  node?: string;
}

export const TIMELINE_START = 1800;
export const TIMELINE_END = 2026;

export const TIMELINE: readonly TimelineEntry[] = [
  {
    id: 'gauss',
    year: 1801,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Quadratic reciprocity',
    people: 'Carl Friedrich Gauss',
    statement:
      'Gauss publishes the first complete proof of the law of quadratic reciprocity in the Disquisitiones Arithmeticae.',
    context: 'Whether a number is a square modulo p depends only on p modulo a fixed number: the first reciprocity law.',
    source: 'https://en.wikipedia.org/wiki/Disquisitiones_Arithmeticae',
    sourceLabel: 'Wikipedia: Disquisitiones Arithmeticae',
  },
  {
    id: 'artin',
    year: 1927,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Artin’s reciprocity law',
    people: 'Emil Artin, after Teiji Takagi (1920)',
    statement: 'Artin proves the general reciprocity law, completing class field theory.',
    context: 'It settles every case where the Galois group is commutative, and says nothing about the rest.',
    source: 'https://en.wikipedia.org/wiki/Artin_reciprocity_law',
    sourceLabel: 'Wikipedia: Artin reciprocity',
    node: 'cft',
  },
  {
    id: 'weil-letter',
    year: 1940,
    track: 'function',
    kind: 'idea',
    status: 'milestone',
    title: 'Weil’s Rosetta stone',
    people: 'André Weil',
    statement:
      'From prison in Rouen, Weil writes to his sister Simone describing three parallel columns: number fields, function fields over finite fields, and Riemann surfaces.',
    context: 'Much later progress on this map was made by proving a statement in the middle or right-hand column first.',
    source: 'https://www.ams.org/notices/200503/fea-weil.pdf',
    sourceLabel: 'Notices of the AMS, March 2005 (translation of the letter)',
  },
  {
    id: 'weil-rh',
    year: 1948,
    track: 'function',
    kind: 'theorem',
    status: 'proved',
    title: 'Riemann hypothesis for curves',
    people: 'André Weil',
    statement: 'Weil publishes his proof of the Riemann hypothesis for curves over finite fields, announced in 1940.',
    context: 'It is the bound 2g√q on the error in a point count that the genus 2 demo above displays.',
    source: 'https://en.wikipedia.org/wiki/Weil_conjectures',
    sourceLabel: 'Wikipedia: Weil conjectures',
    node: 'weil-curves',
  },
  {
    id: 'taniyama-shimura',
    year: 1956,
    yearLabel: '1955–57',
    track: 'number',
    kind: 'conjecture',
    status: 'proved',
    title: 'The Taniyama–Shimura conjecture',
    people: 'Yutaka Taniyama and Goro Shimura',
    statement:
      'Taniyama poses a first version of the modularity conjecture at a symposium in Japan in 1955, and he and Shimura sharpen it over the next two years.',
    context: 'It became a theorem in 2001.',
    source: 'https://en.wikipedia.org/wiki/Modularity_theorem',
    sourceLabel: 'Wikipedia: Modularity theorem',
    node: 'modularity-q',
  },
  {
    id: 'langlands-letter',
    year: 1967,
    track: 'number',
    kind: 'idea',
    status: 'milestone',
    title: 'Langlands’s letter to Weil',
    people: 'Robert Langlands',
    statement:
      'In January 1967 Langlands, then aged thirty, writes Weil a letter of seventeen handwritten pages that introduces the dual group and the conjectures now named after him.',
    context: 'His covering note asks Weil to read it as pure speculation, or else to use the waste basket.',
    source: 'https://sunsite.ubc.ca/DigitalMathArchive/Langlands/functoriality.html',
    sourceLabel: 'The Work of Robert Langlands: Functoriality',
    node: 'functoriality',
  },
  {
    id: 'drinfeld',
    year: 1974,
    track: 'function',
    kind: 'theorem',
    status: 'proved',
    title: 'GL₂ over function fields',
    people: 'Vladimir Drinfeld',
    statement:
      'Drinfeld, aged twenty, announces a proof of the Langlands correspondence for GL₂ over function fields, introducing what are now called Drinfeld modules.',
    context: 'The objects he invented next, shtukas, drive every later function field result on this map.',
    source: 'https://en.wikipedia.org/wiki/Vladimir_Drinfeld',
    sourceLabel: 'Wikipedia: Vladimir Drinfeld',
    node: 'ff-gln',
  },
  {
    id: 'deligne',
    year: 1974,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Ramanujan’s bound',
    people: 'Pierre Deligne',
    statement: 'Deligne proves the last of the Weil conjectures, and with it Ramanujan’s 1916 bound on τ(p).',
    context: 'A statement about a modular form, proved by counting points over finite fields.',
    source: 'https://en.wikipedia.org/wiki/Weil_conjectures',
    sourceLabel: 'Wikipedia: Weil conjectures',
    node: 'deligne-ramanujan',
  },
  {
    id: 'langlands-tunnell',
    year: 1981,
    yearLabel: '1980–81',
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Langlands–Tunnell',
    people: 'Robert Langlands and Jerrold Tunnell',
    statement: 'Two-dimensional Galois representations with solvable image are shown to be automorphic.',
    context: 'Fourteen years later this is the foothold for Wiles’s proof.',
    source: 'https://en.wikipedia.org/wiki/Langlands%E2%80%93Tunnell_theorem',
    sourceLabel: 'Wikipedia: Langlands–Tunnell theorem',
    node: 'langlands-tunnell',
  },
  {
    id: 'fields-drinfeld',
    year: 1990,
    track: 'function',
    kind: 'prize',
    status: 'milestone',
    title: 'Fields Medal: Drinfeld',
    people: 'Vladimir Drinfeld',
    statement: 'Drinfeld receives a Fields Medal at the Kyoto congress.',
    context: 'His work on the Langlands program over function fields is one of the two bodies of work it recognises.',
    source: 'https://www.mathunion.org/imu-awards/fields-medal/fields-medals-1990',
    sourceLabel: 'International Mathematical Union: Fields Medals 1990',
  },
  {
    id: 'wiles',
    year: 1995,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Semistable modularity and Fermat',
    people: 'Andrew Wiles; Richard Taylor and Wiles',
    statement:
      'Two papers in the Annals of Mathematics prove that semistable elliptic curves over Q are modular, and so prove Fermat’s Last Theorem.',
    context: 'The method, modularity lifting, is behind most of the number field results that follow.',
    source: 'https://annals.math.princeton.edu/1995/141-3/p01',
    sourceLabel: 'Wiles, Annals of Mathematics 141 (1995)',
    node: 'flt',
  },
  {
    id: 'local-gln',
    year: 2001,
    yearLabel: '2000–01',
    track: 'local',
    kind: 'theorem',
    status: 'proved',
    title: 'Local Langlands for GLₙ',
    people: 'Michael Harris and Richard Taylor; Guy Henniart',
    statement: 'The local correspondence for GLₙ over p-adic fields is proved, twice, by different routes.',
    context: 'Scholze gave a third proof in 2013.',
    source: 'https://en.wikipedia.org/wiki/Local_Langlands_conjectures',
    sourceLabel: 'Wikipedia: Local Langlands conjectures',
    node: 'local-gln',
  },
  {
    id: 'bcdt',
    year: 2001,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'The modularity theorem',
    people: 'Christophe Breuil, Brian Conrad, Fred Diamond and Richard Taylor',
    statement: 'Every elliptic curve over Q is modular: the Taniyama–Shimura conjecture in full.',
    context: 'The remaining cases were curves with bad behaviour at the prime 3.',
    source: 'https://doi.org/10.1090/S0894-0347-01-00370-8',
    sourceLabel: 'J. Amer. Math. Soc. 14 (2001)',
    node: 'modularity-q',
  },
  {
    id: 'llafforgue',
    year: 2002,
    track: 'function',
    kind: 'theorem',
    status: 'proved',
    title: 'GLₙ over function fields',
    people: 'Laurent Lafforgue',
    statement:
      'Lafforgue’s proof of the Langlands correspondence for GLₙ over function fields is published, and he receives a Fields Medal at the Beijing congress the same year.',
    context: 'It extends Drinfeld’s theorem for GL₂ to every n.',
    source: 'https://en.wikipedia.org/wiki/Lafforgue%27s_theorem',
    sourceLabel: 'Wikipedia: Lafforgue’s theorem',
    node: 'ff-gln',
  },
  {
    id: 'fields-lafforgue',
    year: 2002,
    track: 'function',
    kind: 'prize',
    status: 'milestone',
    title: 'Fields Medal: L. Lafforgue',
    people: 'Laurent Lafforgue',
    statement: 'Laurent Lafforgue receives a Fields Medal for the correspondence for GLₙ over function fields.',
    context: 'The second Fields Medal for work in Weil’s middle column.',
    source: 'https://www.mathunion.org/imu-awards/fields-medal/fields-medals-2002',
    sourceLabel: 'International Mathematical Union: Fields Medals 2002',
  },
  {
    id: 'ngo',
    year: 2008,
    track: 'local',
    kind: 'theorem',
    status: 'proved',
    title: 'The fundamental lemma',
    people: 'Ngô Bảo Châu',
    statement: 'Ngô posts a proof of the fundamental lemma for Lie algebras; it is published in 2010.',
    context: 'Stated in the early 1980s, it had stayed open for about twenty-five years.',
    source: 'https://arxiv.org/abs/0801.0446',
    sourceLabel: 'Ngô, arXiv 0801.0446',
    node: 'fundamental-lemma',
  },
  {
    id: 'khare-wintenberger',
    year: 2009,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Serre’s conjecture',
    people: 'Chandrashekhar Khare and Jean-Pierre Wintenberger',
    statement: 'Serre’s modularity conjecture is proved, and with it the odd two-dimensional case of the Artin conjecture.',
    context: 'A reciprocity law for all odd two-dimensional representations modulo p at once.',
    source: 'https://en.wikipedia.org/wiki/Serre%27s_modularity_conjecture',
    sourceLabel: 'Wikipedia: Serre’s modularity conjecture',
    node: 'serre',
  },
  {
    id: 'fields-ngo',
    year: 2010,
    track: 'local',
    kind: 'prize',
    status: 'milestone',
    title: 'Fields Medal: Ngô',
    people: 'Ngô Bảo Châu',
    statement: 'Ngô receives a Fields Medal at the Hyderabad congress for his proof of the fundamental lemma.',
    context: 'The proof used the geometry of the Hitchin fibration.',
    source: 'https://www.mathunion.org/imu-awards/fields-medal',
    sourceLabel: 'International Mathematical Union: Fields Medal',
  },
  {
    id: 'sato-tate',
    year: 2011,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Sato–Tate',
    people: 'Thomas Barnet-Lamb, David Geraghty, Michael Harris and Richard Taylor',
    statement: 'The Sato–Tate conjecture is proved for all elliptic curves without complex multiplication over totally real fields.',
    context: 'A first version, under a condition on the curve, was proved between 2008 and 2010.',
    source: 'https://doi.org/10.2977/PRIMS/31',
    sourceLabel: 'Publ. RIMS 47 (2011)',
    node: 'sato-tate',
  },
  {
    id: 'arthur',
    year: 2013,
    track: 'number',
    kind: 'theorem',
    status: 'partial',
    title: 'Arthur’s classification',
    people: 'James Arthur',
    statement: 'Arthur’s book classifies automorphic representations of symplectic and orthogonal groups, relying on some results not yet written down.',
    context: 'By 2026 one of those remains: the twisted weighted fundamental lemma.',
    source: 'https://arxiv.org/abs/2410.13504',
    sourceLabel: 'Atobe, Gan, Ichino, Kaletha, Mínguez and Shin, arXiv 2410.13504',
    node: 'arthur',
  },
  {
    id: 'fls',
    year: 2015,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Real quadratic fields',
    people: 'Nuno Freitas, Bao Le Hung and Samir Siksek',
    statement: 'Every elliptic curve over a real quadratic field is modular.',
    context: 'Modularity for every curve, over infinitely many fields other than Q.',
    source: 'https://arxiv.org/abs/1310.7088',
    sourceLabel: 'arXiv 1310.7088',
    node: 'real-quadratic',
  },
  {
    id: 'abel-wiles',
    year: 2016,
    track: 'number',
    kind: 'prize',
    status: 'milestone',
    title: 'Abel Prize: Wiles',
    people: 'Andrew Wiles',
    statement: 'Wiles receives the Abel Prize for his proof of Fermat’s Last Theorem by way of the modularity conjecture for semistable elliptic curves.',
    context: 'The citation speaks of opening a new era in number theory.',
    source: 'https://abelprize.no/abel-prize-laureates/2016',
    sourceLabel: 'The Abel Prize: 2016',
  },
  {
    id: 'vlafforgue',
    year: 2018,
    track: 'function',
    kind: 'theorem',
    status: 'proved',
    title: 'Every group over function fields',
    people: 'Vincent Lafforgue',
    statement: 'Lafforgue’s construction of Langlands parameters for every reductive group over a function field, posted in 2012, is published.',
    context: 'It gives the automorphic-to-Galois direction; the converse is open.',
    source: 'https://arxiv.org/abs/1209.5352',
    sourceLabel: 'V. Lafforgue, arXiv 1209.5352',
    node: 'vlafforgue',
  },
  {
    id: 'abel-langlands',
    year: 2018,
    track: 'number',
    kind: 'prize',
    status: 'milestone',
    title: 'Abel Prize: Langlands',
    people: 'Robert Langlands',
    statement: 'Langlands receives the Abel Prize for his visionary program connecting representation theory to number theory.',
    context: 'Fifty-one years after the letter.',
    source: 'https://abelprize.no/abel-prize-laureates/2018',
    sourceLabel: 'The Abel Prize: 2018',
  },
  {
    id: 'fields-scholze',
    year: 2018,
    track: 'local',
    kind: 'prize',
    status: 'milestone',
    title: 'Fields Medal: Scholze',
    people: 'Peter Scholze',
    statement: 'Scholze receives a Fields Medal at the Rio de Janeiro congress for perfectoid spaces and their applications to Galois representations.',
    context: 'Those applications include a new proof of local Langlands for GLₙ and the Galois representations used over CM fields.',
    source: 'https://www.mathunion.org/imu-awards/fields-medal/fields-medals-2018',
    sourceLabel: 'International Mathematical Union: Fields Medals 2018',
  },
  {
    id: 'ten-authors',
    year: 2018,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'Potential automorphy over CM fields',
    people: 'Allen, Calegari, Caraiani, Gee, Helm, Le Hung, Newton, Scholze, Taylor and Thorne',
    statement: 'Ten authors post modularity lifting theorems over CM fields with no self-duality condition; the paper is published in 2023.',
    context: 'In the same month Boxer, Calegari, Gee and Pilloni post potential modularity for abelian surfaces.',
    source: 'https://annals.math.princeton.edu/2023/197-3/p02',
    sourceLabel: 'Annals of Mathematics 197 (2023)',
    node: 'cm-automorphy',
  },
  {
    id: 'fargues-scholze',
    year: 2021,
    track: 'local',
    kind: 'theorem',
    status: 'partial',
    title: 'Local Langlands, geometrized',
    people: 'Laurent Fargues and Peter Scholze',
    statement: 'Fargues and Scholze attach an L-parameter to every irreducible representation of every reductive p-adic group.',
    context: 'They do it by importing geometric Langlands to a curve that stands in for a single prime.',
    source: 'https://arxiv.org/abs/2102.13459',
    sourceLabel: 'arXiv 2102.13459',
    node: 'fargues-scholze',
  },
  {
    id: 'newton-thorne',
    year: 2021,
    track: 'number',
    kind: 'theorem',
    status: 'proved',
    title: 'All symmetric powers',
    people: 'James Newton and Jack Thorne',
    statement: 'Every symmetric power of a holomorphic modular form without complex multiplication is automorphic.',
    context: 'Until then the results that held for every form stopped at the fourth power.',
    source: 'https://arxiv.org/abs/2009.07180',
    sourceLabel: 'arXiv 2009.07180',
    node: 'sympow',
  },
  {
    id: 'caraiani-newton',
    year: 2023,
    track: 'number',
    kind: 'theorem',
    status: 'partial',
    title: 'Imaginary quadratic fields',
    people: 'Ana Caraiani and James Newton',
    statement: 'Every elliptic curve over Q(√−1), and over infinitely many other imaginary quadratic fields, is shown to be modular.',
    context: 'The accepted version of the paper was posted in October 2026.',
    source: 'https://arxiv.org/abs/2301.10509',
    sourceLabel: 'arXiv 2301.10509',
    node: 'imag-quadratic',
  },
  {
    id: 'geometric',
    year: 2024,
    track: 'geometric',
    kind: 'theorem',
    status: 'preprint',
    title: 'Geometric Langlands',
    people: 'Dennis Gaitsgory, Sam Raskin and seven co-authors',
    statement: 'Five papers posted between May and September 2024 prove the unramified geometric Langlands conjecture in characteristic zero.',
    context: 'The statement is an equivalence of categories on a Riemann surface; it does not by itself prove anything about number fields.',
    source: 'https://people.mpim-bonn.mpg.de/gaitsgde/GLC/',
    sourceLabel: 'Gaitsgory’s page for the five papers',
    node: 'geometric',
  },
  {
    id: 'abelian-surfaces',
    year: 2025,
    track: 'number',
    kind: 'theorem',
    status: 'preprint',
    title: 'Abelian surfaces',
    people: 'George Boxer, Frank Calegari, Toby Gee and Vincent Pilloni',
    statement: 'A preprint of February 2025 proves that a positive proportion of abelian surfaces over Q are modular.',
    context: 'It is the first modularity theorem of this kind beyond elliptic curves: 4 × 4 matrices in place of 2 × 2.',
    source: 'https://arxiv.org/abs/2502.20645',
    sourceLabel: 'arXiv 2502.20645',
    node: 'abelian-modular',
  },
  {
    id: 'breakthrough-gaitsgory',
    year: 2025,
    track: 'geometric',
    kind: 'prize',
    status: 'milestone',
    title: 'Breakthrough Prize: Gaitsgory',
    people: 'Dennis Gaitsgory',
    statement: 'Gaitsgory receives the 2025 Breakthrough Prize in Mathematics, with a citation naming the proof of the geometric Langlands conjecture in characteristic 0.',
    context: 'Sam Raskin receives a New Horizons in Mathematics Prize the same year.',
    source: 'https://www.mpg.de/24476145/breakthrough-prize-mathematics-2025',
    sourceLabel: 'Max Planck Society announcement',
  },
  {
    id: 'hansen-mann',
    year: 2026,
    track: 'local',
    kind: 'programme',
    status: 'partial',
    title: 'A programme for the categorical local conjecture',
    people: 'David Hansen and Lucas Mann',
    statement: 'A preprint of May 2026 sets out a programme to prove the categorical local Langlands conjecture of Fargues and Scholze for quasi-split groups.',
    context: 'It is a programme, not a proof: the main results rest on a hypothesis the authors expect to establish in later work.',
    source: 'https://arxiv.org/abs/2606.00983',
    sourceLabel: 'Hansen and Mann, arXiv 2606.00983',
    node: 'fargues-scholze',
  },
  {
    id: 'artin-lean',
    year: 2026,
    track: 'number',
    kind: 'theorem',
    status: 'preprint',
    title: 'The Artin conjecture in Lean',
    people: 'Levent Alpöge and a colleague, working with Claude',
    statement: 'Lean code released on 12 December 2026 proves that the L-function of every non-trivial irreducible Artin representation has no poles.',
    context: 'A computer has checked every step and an independent check agreed; it is not yet refereed. It does not supply the matching automorphic forms.',
    source: 'https://math.mit.edu/~drew/alpoge-anon-claude/',
    sourceLabel: 'Andrew Sutherland’s verification page',
    node: 'artin-general',
  },
  {
    id: 'bsd-lean',
    year: 2026,
    track: 'number',
    kind: 'theorem',
    status: 'preprint',
    title: 'Birch and Swinnerton-Dyer in Lean',
    people: 'OpenAI',
    statement: 'A Lean proof of December 2026 shows that the rank of every elliptic curve over Q equals the order of vanishing of its L-function.',
    context: 'It also proves the Riemann hypothesis for the L-functions of these curves. It passed independent checks and is not yet refereed.',
    source: 'https://math.mit.edu/~drew/openai-bsd/',
    sourceLabel: 'Andrew Sutherland’s verification page',
    node: 'bsd',
  },
];

// ---------------------------------------------------------------------------
// Genus 2: point counts and Euler factors
// ---------------------------------------------------------------------------

export interface GenusTwoPreset {
  id: string;
  /** For buttons. */
  label: string;
  /** y² = f(x), f a quintic with leading coefficient 1, constant term first. */
  f: number[];
  /** 'generic': no extra endomorphisms are expected. 'rm': real multiplication. */
  kind: 'generic' | 'rm';
}

export const GENUS_TWO_PRESETS: readonly GenusTwoPreset[] = [
  { id: 'a', label: 'y² = x⁵ − x + 1', f: [1, -1, 0, 0, 0, 1], kind: 'generic' },
  { id: 'b', label: 'y² = x⁵ + x + 2', f: [2, 1, 0, 0, 0, 1], kind: 'generic' },
  // x⁵ − 5x³ + 5x is the Dickson polynomial D₅: this is a member of the family
  // of Tautz, Top and Verberkmoes with real multiplication by (1 + √5)/2.
  { id: 'c', label: 'y² = x⁵ − 5x³ + 5x + 1', f: [1, 5, 0, -5, 0, 1], kind: 'rm' },
];

/**
 * The primes at which the model y² = f(x) is bad: 2, and those dividing the
 * discriminant or the leading coefficient of f. (The curve itself may have
 * good reduction at some of them through another model.)
 */
export function genusTwoBadPrimes(f: readonly number[]): number[] {
  const d = discriminant(f);
  const abs = d < BigInt(0) ? -d : d;
  const n = Number(abs) * Math.abs(f[f.length - 1]);
  if (!Number.isSafeInteger(n) || n === 0) throw new Error('Discriminant out of range');
  const primes = new Set<number>([2]);
  for (const [p] of factorize(n)) primes.add(p);
  return [...primes].sort((a, b) => a - b);
}

/** A resumable count of the points of y² = f(x) over F_(p²). */
export interface SquareFieldCounter {
  p: number;
  /** Rows of x done, out of `rows`. */
  done: number;
  rows: number;
  /** Points so far, including the one at infinity. */
  count: number;
  /** Work for about `budgetMs`; returns true while rows remain. */
  step(budgetMs: number): boolean;
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

/**
 * Count the points of y² = f(x) over F_(p²) for odd p and f of odd degree.
 *
 * F_(p²) is F_p(s) with s² = n for a non-square n, so an element is a pair
 * a + bs. A non-zero value v = f(x) is a square in F_(p²) exactly when its
 * norm a² − nb² is a square in F_p, so each x contributes 1 + χ(norm), and
 * a root of f contributes 1. The conjugate x̄ = a − bs gives the conjugate
 * value with the same norm, so only b ≤ (p − 1)/2 is visited.
 */
export function createSquareFieldCounter(f: readonly number[], p: number): SquareFieldCounter {
  if (p < 3 || p % 2 === 0) throw new Error('p must be an odd prime');
  const g = f.map((c) => mod(c, p));
  const chi = quadraticCharacterTable(p);
  let n = 2;
  while (chi[n] !== -1) n++;
  const top = g.length - 1;
  const half = (p - 1) / 2;
  const counter: SquareFieldCounter = {
    p,
    done: 0,
    rows: half + 1,
    count: 1,
    step(budgetMs: number) {
      const start = now();
      while (counter.done < counter.rows) {
        const xb = counter.done;
        const weight = xb === 0 ? 1 : 2;
        let sum = 0;
        for (let xa = 0; xa < p; xa++) {
          let va = g[top];
          let vb = 0;
          for (let i = top - 1; i >= 0; i--) {
            const na = (va * xa + ((n * vb) % p) * xb + g[i]) % p;
            vb = (va * xb + vb * xa) % p;
            va = na;
          }
          sum += 1 + chi[mod(va * va - ((n * vb) % p) * vb, p)];
        }
        counter.count += weight * sum;
        counter.done++;
        if (now() - start >= budgetMs) break;
      }
      return counter.done < counter.rows;
    },
  };
  return counter;
}

/** The whole count over F_(p²) in one go. */
export function countPointsSquareField(f: readonly number[], p: number): number {
  const counter = createSquareFieldCounter(f, p);
  while (counter.step(Infinity));
  return counter.count;
}

/** The local factor of the L-function of a genus 2 curve at a good prime. */
export interface EulerFactor {
  p: number;
  /** Points over F_p and over F_(p²), each including the point at infinity. */
  n1: number;
  n2: number;
  c1: number;
  c2: number;
  /** L_p(T) = 1 + c₁T + c₂T² + pc₁T³ + p²T⁴, constant term first. */
  poly: number[];
  /** The four roots of L_p(T). */
  roots: Complex[];
  /** 0 ≤ θ₁ ≤ θ₂ ≤ π: the Frobenius eigenvalues are √p·e^(±iθ₁), √p·e^(±iθ₂). */
  angles: [number, number];
  /** t_p = −c₁/√p = 2cos θ₁ + 2cos θ₂, between −4 and 4. */
  trace: number;
}

/**
 * The two angles from the coefficients alone: with u = α + p/α, the quartic
 * becomes u² + c₁u + (c₂ − 2p) = 0, and each root is u = 2√p·cos θ.
 */
export function anglesFromCoefficients(p: number, c1: number, c2: number): [number, number] {
  const disc = Math.sqrt(Math.max(0, c1 * c1 - 4 * (c2 - 2 * p)));
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const scale = 4 * Math.sqrt(p);
  return [Math.acos(clamp((-c1 + disc) / scale)), Math.acos(clamp((-c1 - disc) / scale))];
}

/** Build the Euler factor from the two point counts. */
export function eulerFactorFromCounts(p: number, n1: number, n2: number): EulerFactor {
  const poly = zetaPolynomial(p, n1, n2);
  const [, c1, c2] = poly;
  return {
    p,
    n1,
    n2,
    c1,
    c2,
    poly,
    roots: zetaRoots(poly, p),
    angles: anglesFromCoefficients(p, c1, c2),
    trace: c1 === 0 ? 0 : -c1 / Math.sqrt(p),
  };
}

/** Count over F_p and F_(p²) and build the Euler factor (p a good odd prime). */
export function eulerFactor(f: readonly number[], p: number): EulerFactor {
  return eulerFactorFromCounts(p, countPointsBase(f, p), countPointsSquareField(f, p));
}

/** The normalised trace t_p = −c₁/√p, which needs only the count over F_p. */
export function normalisedTrace(f: readonly number[], p: number): number {
  const c1 = countPointsBase(f, p) - p - 1;
  return c1 === 0 ? 0 : -c1 / Math.sqrt(p);
}

/**
 * Normalised traces of one curve, prime by prime, with running moments.
 * Bad primes are skipped.
 */
export class TraceAccumulator {
  readonly f: readonly number[];
  readonly limit: number;
  readonly primes: number[];
  readonly traces: number[] = [];
  readonly usedPrimes: number[] = [];
  private next = 0;
  private sums = [0, 0, 0, 0];
  zeros = 0;

  constructor(f: readonly number[], limit: number) {
    this.f = f;
    this.limit = limit;
    const bad = new Set(genusTwoBadPrimes(f));
    this.primes = primesUpTo(limit).filter((p) => !bad.has(p));
  }

  get count(): number {
    return this.traces.length;
  }

  get done(): boolean {
    return this.next >= this.primes.length;
  }

  /** The last prime used, or 0. */
  get reached(): number {
    return this.next > 0 ? this.primes[this.next - 1] : 0;
  }

  /** The average of t_p^k for k = 2, 4, 6 or 8. */
  moment(k: 2 | 4 | 6 | 8): number {
    return this.count ? this.sums[k / 2 - 1] / this.count : 0;
  }

  private add(): void {
    const p = this.primes[this.next++];
    const t = normalisedTrace(this.f, p);
    this.traces.push(t);
    this.usedPrimes.push(p);
    if (t === 0) this.zeros++;
    const t2 = t * t;
    this.sums[0] += t2;
    this.sums[1] += t2 * t2;
    this.sums[2] += t2 * t2 * t2;
    this.sums[3] += t2 * t2 * t2 * t2;
  }

  /** Use every prime up to `bound`. */
  advanceThrough(bound: number): void {
    while (!this.done && this.primes[this.next] <= bound) this.add();
  }

  /** Work for about `budgetMs`, using at most `maxPrimes` primes; returns how many were added. */
  advanceFor(budgetMs: number, maxPrimes = Infinity): number {
    const start = now();
    let added = 0;
    while (!this.done && added < maxPrimes) {
      this.add();
      added++;
      if (now() - start >= budgetMs) break;
    }
    return added;
  }
}

// ---------------------------------------------------------------------------
// Genus 2: the laws
// ---------------------------------------------------------------------------

/**
 * A conjectural law for the pair of angles (θ₁, θ₂) of a genus 2 curve: a
 * density on the square [0, π]², symmetric in the two angles and of total
 * mass 1 − atom, plus a share `atom` of primes whose trace is exactly zero
 * (for these θ₂ = π − θ₁).
 */
export interface AngleLaw {
  id: 'usp4' | 'rm';
  /** The Sato–Tate group. */
  group: string;
  density(theta1: number, theta2: number): number;
  atom: number;
  /** Exact moments of the trace: E[t²], E[t⁴], E[t⁶], E[t⁸]. */
  moments: [number, number, number, number];
}

/**
 * The Weyl integration formula for the compact symplectic group USp(4): the
 * eigenvalues of a Haar-random matrix are e^(±iθ₁), e^(±iθ₂) with density
 * (8/π²)(cos θ₁ − cos θ₂)² sin² θ₁ sin² θ₂ on [0, π]².
 */
function usp4AngleDensity(theta1: number, theta2: number): number {
  const s1 = Math.sin(theta1);
  const s2 = Math.sin(theta2);
  const d = Math.cos(theta1) - Math.cos(theta2);
  return (8 / (Math.PI * Math.PI)) * d * d * s1 * s1 * s2 * s2;
}

export const USP4_LAW: AngleLaw = {
  id: 'usp4',
  group: 'USp(4)',
  density: usp4AngleDensity,
  atom: 0,
  moments: [1, 3, 14, 84],
};

/**
 * The normaliser of SU(2) × SU(2) in USp(4), the law expected for a curve
 * whose Jacobian has real multiplication defined over a quadratic field.
 * Half the group is SU(2) × SU(2) itself, with two independent Sato–Tate
 * angles; the other half swaps the two factors and has trace zero.
 */
export const RM_LAW: AngleLaw = {
  id: 'rm',
  group: 'N(SU(2) × SU(2))',
  density: (theta1, theta2) => {
    const s1 = Math.sin(theta1);
    const s2 = Math.sin(theta2);
    return 0.5 * (2 / Math.PI) * (2 / Math.PI) * s1 * s1 * s2 * s2;
  },
  atom: 0.5,
  moments: [1, 5, 35, 294],
};

export function lawFor(preset: GenusTwoPreset): AngleLaw {
  return preset.kind === 'rm' ? RM_LAW : USP4_LAW;
}

/**
 * The density of the trace t = 2cos θ₁ + 2cos θ₂ under a law, as `bins`
 * values over [−4, 4] (the continuous part only, so it integrates to
 * 1 − atom). Midpoint rule on a grid × grid mesh of the angle square. Use an
 * odd number of bins: many mesh points have trace exactly 0, which should
 * fall inside a bin and not on an edge.
 */
export function traceDensity(law: AngleLaw, bins: number, grid = 480): number[] {
  const out = new Array<number>(bins).fill(0);
  const h = Math.PI / grid;
  const cos: number[] = [];
  for (let i = 0; i < grid; i++) cos.push(Math.cos((i + 0.5) * h));
  const binWidth = 8 / bins;
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const t = 2 * cos[i] + 2 * cos[j];
      const b = Math.min(bins - 1, Math.max(0, Math.floor((t + 4) / binWidth)));
      out[b] += law.density((i + 0.5) * h, (j + 0.5) * h);
    }
  }
  const cell = h * h;
  return out.map((v) => (v * cell) / binWidth);
}

/** E[t^k] under a law, by the same quadrature (the atom at zero contributes nothing for k > 0). */
export function lawMoment(law: AngleLaw, k: number, grid = 480): number {
  const h = Math.PI / grid;
  let sum = 0;
  for (let i = 0; i < grid; i++) {
    const c1 = Math.cos((i + 0.5) * h);
    for (let j = 0; j < grid; j++) {
      const t = 2 * c1 + 2 * Math.cos((j + 0.5) * h);
      sum += t ** k * law.density((i + 0.5) * h, (j + 0.5) * h);
    }
  }
  return sum * h * h;
}

/**
 * `n` angle pairs of Haar-random matrices in USp(4), packed as
 * [θ₁, θ₂, θ₁, θ₂, …] with θ₁ ≤ θ₂, by rejection sampling from the Weyl
 * density with a seeded generator. The unnormalised density
 * (cos θ₁ − cos θ₂)² sin² θ₁ sin² θ₂ never exceeds 16/27.
 */
export function sampleUsp4Angles(n: number, seed: number): Float64Array {
  const rng = seededRandom(seed);
  const out = new Float64Array(2 * n);
  const bound = 16 / 27;
  let filled = 0;
  while (filled < n) {
    const a = Math.PI * rng();
    const b = Math.PI * rng();
    const sa = Math.sin(a);
    const sb = Math.sin(b);
    const d = Math.cos(a) - Math.cos(b);
    if (rng() * bound <= d * d * sa * sa * sb * sb) {
      out[2 * filled] = Math.min(a, b);
      out[2 * filled + 1] = Math.max(a, b);
      filled++;
    }
  }
  return out;
}

/** The trace 2cos θ₁ + 2cos θ₂ of each sampled pair. */
export function tracesOfAngles(angles: Float64Array): Float64Array {
  const out = new Float64Array(angles.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = 2 * Math.cos(angles[2 * i]) + 2 * Math.cos(angles[2 * i + 1]);
  return out;
}

/** The average of the k-th powers of the first `n` values. */
export function powerMean(values: ArrayLike<number>, k: number, n = values.length): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += values[i] ** k;
  return n ? sum / n : 0;
}

/** Counts of the first `n` values in `bins` equal bins over [lo, hi]. */
export function histogramCounts(values: ArrayLike<number>, n: number, lo: number, hi: number, bins: number): number[] {
  const out = new Array<number>(bins).fill(0);
  const width = (hi - lo) / bins;
  for (let i = 0; i < n; i++) {
    const b = Math.floor((values[i] - lo) / width);
    out[Math.min(bins - 1, Math.max(0, b))]++;
  }
  return out;
}
