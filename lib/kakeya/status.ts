/**
 * Where the Kakeya problem and its relatives stand, as of 24 December 2026: a dated status board, the
 * best proved dimension bounds in ℝⁿ, and a small graph of implications between conjectures.
 *
 * Sources: J. Zahl, "A Survey of the Kakeya conjecture, 2000–2025", arXiv:2512.09397 (10 December
 * 2025, CC BY 4.0) and the papers it cites; the arXiv listings named on each card; for the 2026
 * proofs and claims, the manuscripts in the github.com/openai/math repository (dated 23 and 24 September and
 * 25 October 2026), OpenAI's announcement of 26 October 2026 and google-deepmind/formal-conjectures
 * issue 6910 (7 October 2026); for the independent check of the local smoothing proof, MathVet's
 * review of openai/math (github.com/mathvet/mathvet, family 079, challenge LocalSmoothing: Lean's
 * Comparator accepted it on 31 October 2026, and the review reads the formal statement as the full
 * headline); the ICM 2026 prize announcements. Checked 24 December 2026. Statuses date quickly: each card carries its own date.
 */

import { formulaBound } from './bound-formulas';

export const AS_OF = '2026-12-24';

/** 'checked': a Lean proof that an identified outside reviewer has re-run and compared with the claim, not yet refereed. */
export type Status = 'proved' | 'checked' | 'unverified' | 'data';

export type Area = 'plane' | 'three' | 'four' | 'all' | 'finite' | 'related';

export const AREA_LABELS: Record<Area, string> = {
  plane: 'ℝ²',
  three: 'ℝ³',
  four: 'ℝ⁴',
  all: 'All dimensions',
  finite: 'Finite fields',
  related: 'Related problems',
};

export const STATUS_LABELS: Record<Status, string> = {
  proved: 'Proved',
  checked: 'Lean proof, re-checked independently, not yet refereed',
  unverified: 'Unverified claim',
  data: 'Record',
};

export interface StatusCard {
  id: string;
  title: string;
  area: Area;
  status: Status;
  /** ISO date (YYYY, YYYY-MM or YYYY-MM-DD) of the result, claim or status check. */
  date: string;
  /** Who, where, when. */
  source: string;
  summary: string;
}

export const STATUS_CARDS: readonly StatusCard[] = [
  {
    id: 'plane-set',
    title: 'Kakeya sets in the plane have dimension 2',
    area: 'plane',
    status: 'proved',
    date: '1971',
    source: 'R. O. Davies, Proc. Cambridge Philos. Soc. (1971)',
    summary: 'Every Besicovitch set in ℝ² has Hausdorff dimension 2, even though its area can be zero.',
  },
  {
    id: 'plane-maximal',
    title: 'The Kakeya maximal function in the plane',
    area: 'plane',
    status: 'proved',
    date: '1977',
    source: 'A. Córdoba, Amer. J. Math. 99 (1977)',
    summary: 'Bounded on L² with a loss of only √log(1/δ): the plane case of the maximal conjecture, by an L² count of tube overlaps.',
  },
  {
    id: 'three-set',
    title: 'Kakeya sets in ℝ³ have dimension 3',
    area: 'three',
    status: 'proved',
    date: '2025-02-24',
    source: 'H. Wang and J. Zahl, arXiv:2502.17655 (24 February 2025)',
    summary: 'Hausdorff and Minkowski dimension 3, from a volume estimate for unions of tubes satisfying the Convex Wolff Axioms.',
  },
  {
    id: 'three-maximal',
    title: 'The Kakeya maximal function in ℝ³',
    area: 'three',
    status: 'checked',
    date: '2026-10-26',
    source: 'OpenAI, “Local smoothing for the Euclidean wave equation”, Lean theorem kakeya_maximal; re-checked by MathVet (31 October 2026). Earlier status: J. Zahl, survey, arXiv:2512.09397 (10 December 2025)',
    summary: 'The case n = 3 of the maximal estimate in the local smoothing proof. Zahl’s survey of December 2025 listed it as open, with the shading losses in the induction as the main obstacle.',
  },
  {
    id: 'three-maximal-claim',
    title: 'The Kakeya maximal function in ℝ³: a separate manuscript',
    area: 'three',
    status: 'unverified',
    date: '2026-09-23',
    source: 'OpenAI, “The Kakeya maximal conjecture in three dimensions”, openai/math repository (manuscript dated 23 September 2026)',
    summary: 'Unverified: a 97-page manuscript claiming the L³ maximal estimate, losing only an arbitrarily small power of δ. No refereeing or independent check of this argument has been reported. The later local smoothing proof reaches the same estimate by another route.',
  },
  {
    id: 'four-bound',
    title: 'ℝ⁴: dimension at least 3.059',
    area: 'four',
    status: 'proved',
    date: '2019-02',
    source: 'N. H. Katz and J. Zahl, arXiv:1902.00989 (February 2019); Rev. Mat. Iberoam. 37 (2021)',
    summary: 'The planebrush argument (v3 of October 2025 corrects a lemma). Combined with the Wang–Wu method, it now gives the maximal-function estimate at dimension 3.054 (Borges, Chan, Chen, Liu, Xi and Zhan, arXiv:2511.22824, November 2025).',
  },
  {
    id: 'four-claim',
    title: 'ℝ⁴: full dimension, a separate manuscript',
    area: 'four',
    status: 'unverified',
    date: '2026-09-24',
    source: 'OpenAI, “Every Four-Dimensional Kakeya Set Has Full Hausdorff Dimension”, openai/math repository (manuscript dated 24 September 2026)',
    summary: 'Unverified: a 175-page manuscript with no Lean proof (formal-conjectures issue 6910, 7 October 2026). No refereeing or independent check of this argument has been reported. The later local smoothing proof reaches the same conclusion by another route.',
  },
  {
    id: 'higher-bounds',
    title: 'Higher dimensions: partial bounds',
    area: 'all',
    status: 'proved',
    date: '2019-08',
    source: 'Hickman, Rogers and Zhang, arXiv:1908.05589 (2019); J. Zahl, Adv. Math. (2021)',
    summary: 'Polynomial partitioning improved the bounds for the maximal conjecture for n = 5 and n ≥ 7, and the set conjecture in infinitely many dimensions.',
  },
  {
    id: 'all-claim',
    title: 'All dimensions, via local smoothing',
    area: 'all',
    status: 'checked',
    date: '2026-10-26',
    source: 'OpenAI, “Local smoothing for the Euclidean wave equation”, openai/math repository (59-page manuscript dated 25 October 2026), announced 26 October 2026; Lean check repeated by MathVet, 31 October 2026 (github.com/mathvet/mathvet, family 079)',
    summary: 'A proof of Sogge’s local smoothing conjecture for n ≥ 2, re-run in Lean by MathVet, an independent reviewer. The Lean proof also covers Bochner–Riesz, restriction to the sphere, the Kakeya maximal estimate and full dimension for Kakeya sets in every ℝⁿ. The paper claims the Nikodym maximal conjecture too, which is not among the Lean statements. No journal has refereed it.',
  },
  {
    id: 'finite-dvir',
    title: 'Finite fields: Kakeya sets are large',
    area: 'finite',
    status: 'proved',
    date: '2008-03',
    source: 'Z. Dvir, arXiv (March 2008); J. Amer. Math. Soc. 22 (2009)',
    summary: 'A Kakeya set in n dimensions over the field with q elements has at least C(q + n − 1, n) points, by a two-page polynomial argument.',
  },
  {
    id: 'finite-sharp',
    title: 'Finite fields: the sharp constant',
    area: 'finite',
    status: 'proved',
    date: '2021',
    source: 'Bukh and Chao, Discrete Analysis 2021:26 (arXiv:2108.00074)',
    summary: 'Density at least 1/2ⁿ⁻¹, matching the construction of Dvir, Kopparty, Saraf and Sudan.',
  },
  {
    id: 'furstenberg',
    title: 'Furstenberg sets in the plane',
    area: 'related',
    status: 'proved',
    date: '2023-08-17',
    source: 'K. Ren and H. Wang, arXiv:2308.08819 (17 August 2023)',
    summary: 'An (s, t)-Furstenberg set has dimension at least min(s + t, (3s + t)/2, s + 1), resolving the planar conjecture.',
  },
  {
    id: 'restriction',
    title: 'Restriction conjecture',
    area: 'related',
    status: 'checked',
    date: '2026-10-26',
    source: 'Plane: Fefferman (1970), Zygmund (1974); Kakeya link: Bourgain (1991); all n: OpenAI’s local smoothing proof, Lean theorem spherical_restriction',
    summary: 'Proved in the plane. For the sphere in dimension n ≥ 3 it rests on the Lean proof of October 2026, not yet refereed. It implies the Kakeya set conjecture (Bourgain 1991).',
  },
  {
    id: 'bochner-riesz',
    title: 'Bochner–Riesz conjecture',
    area: 'related',
    status: 'checked',
    date: '2026-10-26',
    source: 'Plane: Carleson and Sjölin (1972); implies restriction: Tao (1999); all n: OpenAI’s local smoothing proof, Lean theorem bochner_riesz',
    summary: 'Proved in the plane. For n ≥ 3 it rests on the Lean proof of October 2026, not yet refereed. It implies the restriction conjecture (Tao, 1999) and, by Fefferman’s argument, the Kakeya conjecture.',
  },
  {
    id: 'local-smoothing-2d',
    title: 'Local smoothing in 2 + 1 dimensions',
    area: 'related',
    status: 'proved',
    date: '2020',
    source: 'Guth, Wang and Zhang, Annals of Math. (2020)',
    summary: 'Sharp local smoothing for the wave equation in two space dimensions.',
  },
  {
    id: 'fields',
    title: 'Fields Medal for Hong Wang',
    area: 'related',
    status: 'data',
    date: '2026-07-23',
    source: 'ICM 2026, Philadelphia (23 July 2026)',
    summary: 'Cited for work including the Kakeya conjecture in three dimensions.',
  },
];

/** Parse a card date (YYYY, YYYY-MM or YYYY-MM-DD) to a sortable number of days, or NaN. */
export function dateValue(date: string): number {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date);
  if (!m) return NaN;
  const y = Number(m[1]);
  const mo = m[2] ? Number(m[2]) : 1;
  const d = m[3] ? Number(m[3]) : 1;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return NaN;
  return Date.UTC(y, mo - 1, d) / 86400000;
}

/** Cards matching the filters, newest first. */
export function filterCards(cards: readonly StatusCard[], statuses: ReadonlySet<Status>, areas: ReadonlySet<Area>): StatusCard[] {
  return cards.filter((c) => statuses.has(c.status) && areas.has(c.area)).sort((a, b) => dateValue(b.date) - dateValue(a.date));
}

// ---------------------------------------------------------------------------------------------
// Best proved dimension bounds in ℝⁿ.

export type BoundKind = 'Hausdorff' | 'Minkowski';

export interface BoundFamily {
  id: string;
  who: string;
  year: number;
  kind: BoundKind;
  formulaText: string;
  /** The bound in ℝⁿ, or null where this result says nothing. */
  value: (n: number) => number | null;
}

/** A formula family taken from the dated record in history.ts, so the two never disagree. */
function fromHistory(id: string, who: string, text: string): BoundFamily {
  const b = formulaBound(text);
  const kind: BoundKind = b.kind === 'Minkowski' ? 'Minkowski' : 'Hausdorff';
  return { id, who, year: b.year, kind, formulaText: b.formulaText, value: (n) => b.f(n) };
}

/**
 * The results plotted, from the facts this module relies on. Later improvements in particular
 * dimensions (Katz–Tao 2002, Hickman–Rogers–Zhang 2019, Zahl 2021) are not plotted.
 */
export const BOUND_FAMILIES: readonly BoundFamily[] = [
  { id: 'exact', who: 'Davies (n = 2), Wang–Zahl (n = 3)', year: 2025, kind: 'Hausdorff', formulaText: 'n', value: (n) => (n === 2 || n === 3 ? n : null) },
  { id: 'katz-zahl-4', who: 'Katz–Zahl', year: 2019, kind: 'Hausdorff', formulaText: '3.059 (n = 4)', value: (n) => (n === 4 ? 3.059 : null) },
  fromHistory('wolff', 'Wolff', '(n + 2)/2'),
  fromHistory('katz-tao-h', 'Katz–Tao', '6n/11 + 5/11'),
  fromHistory('katz-tao-m', 'Katz–Tao', '(4n + 3)/7'),
  fromHistory('bourgain', 'Bourgain', '13n/25 + 12/25'),
];

export interface BestBound {
  n: number;
  value: number;
  family: BoundFamily;
}

/**
 * The best plotted bound in ℝⁿ of the given kind. A Hausdorff bound is also a Minkowski bound
 * (Minkowski dimension is never smaller), so the Minkowski best includes the Hausdorff results.
 */
export function bestBound(n: number, kind: BoundKind): BestBound | null {
  let best: BestBound | null = null;
  for (const f of BOUND_FAMILIES) {
    if (kind === 'Hausdorff' && f.kind !== 'Hausdorff') continue;
    const v = f.value(n);
    if (v === null || !Number.isFinite(v)) continue;
    if (!best || v > best.value + 1e-12) best = { n, value: v, family: f };
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// Implications.

export type NodeId = 'local-smoothing' | 'bochner-riesz' | 'restriction' | 'kakeya-maximal' | 'kakeya-set' | 'kakeya-minkowski' | 'nikodym';

export interface StatementNode {
  id: NodeId;
  label: string;
  /** Status in general dimension n, as of AS_OF. */
  status: Status;
  note: string;
}

export const NODES: readonly StatementNode[] = [
  { id: 'local-smoothing', label: 'Local smoothing', status: 'checked', note: 'Sogge’s conjecture for the wave equation. Proved for n = 2 (Guth–Wang–Zhang 2020); OpenAI’s Lean proof for all n (October 2026) has been re-run independently.' },
  { id: 'bochner-riesz', label: 'Bochner–Riesz', status: 'checked', note: 'Proved in the plane (Carleson–Sjölin 1972); for n ≥ 3, part of the same Lean proof.' },
  { id: 'restriction', label: 'Restriction', status: 'checked', note: 'Stein’s conjecture. Proved in the plane; for the sphere with n ≥ 3, part of the same Lean proof.' },
  { id: 'kakeya-maximal', label: 'Kakeya maximal', status: 'checked', note: 'Proved in the plane (Córdoba 1977); from n = 3 on, part of the same Lean proof.' },
  { id: 'kakeya-set', label: 'Kakeya set (Hausdorff)', status: 'checked', note: 'Proved for n = 2 and n = 3 by Davies and by Wang and Zahl; for n ≥ 4, part of the same Lean proof.' },
  { id: 'kakeya-minkowski', label: 'Kakeya set (Minkowski)', status: 'checked', note: 'The weaker box-counting version; proved for n ≤ 3, and for larger n it follows from the Hausdorff version.' },
  { id: 'nikodym', label: 'Nikodym', status: 'checked', note: 'Nikodym sets have full dimension; this follows from the Kakeya conjecture.' },
];

export interface Implication {
  from: NodeId;
  to: NodeId;
  /** 'standard': in the literature this module relies on; 'claimed': found only in the October 2026 manuscript. */
  basis: 'standard' | 'claimed';
  source: string;
}

export const IMPLICATIONS: readonly Implication[] = [
  { from: 'local-smoothing', to: 'bochner-riesz', basis: 'standard', source: 'Local smoothing implies Bochner–Riesz, since the half-wave propagator and the Bochner–Riesz means are related by the Fourier transform' },
  { from: 'bochner-riesz', to: 'restriction', basis: 'standard', source: 'T. Tao, Duke Math. J. 96 (1999): the Bochner–Riesz conjecture implies the restriction conjecture' },
  { from: 'local-smoothing', to: 'kakeya-maximal', basis: 'claimed', source: 'As stated in the OpenAI manuscript of 25 October 2026, which derives the Kakeya maximal conjecture alongside local smoothing' },
  { from: 'bochner-riesz', to: 'kakeya-set', basis: 'standard', source: 'Fefferman’s argument (1971): Besicovitch sets defeat Bochner–Riesz bounds' },
  { from: 'restriction', to: 'kakeya-set', basis: 'standard', source: 'J. Bourgain, Geom. Funct. Anal. (1991)' },
  { from: 'kakeya-maximal', to: 'kakeya-set', basis: 'standard', source: 'A maximal-function bound at dimension d gives Hausdorff dimension ≥ d' },
  { from: 'kakeya-set', to: 'kakeya-minkowski', basis: 'standard', source: 'Minkowski dimension is at least Hausdorff dimension' },
  { from: 'kakeya-set', to: 'nikodym', basis: 'standard', source: 'The Kakeya conjecture implies the Nikodym conjecture' },
];

/**
 * Everything that follows from the assumed statements by the implications allowed (standard only,
 * or standard plus claimed): breadth-first reachability.
 */
export function consequences(assumed: Iterable<NodeId>, includeClaimed = true): Set<NodeId> {
  const out = new Set<NodeId>(assumed);
  const queue = [...out];
  while (queue.length) {
    const u = queue.shift()!;
    for (const e of IMPLICATIONS) {
      if (e.from !== u || (!includeClaimed && e.basis === 'claimed')) continue;
      if (!out.has(e.to)) {
        out.add(e.to);
        queue.push(e.to);
      }
    }
  }
  return out;
}

/** The statements that imply a given one (its ancestors), by the same edges. */
export function strongerThan(target: NodeId, includeClaimed = true): Set<NodeId> {
  const out = new Set<NodeId>();
  const queue: NodeId[] = [target];
  while (queue.length) {
    const v = queue.shift()!;
    for (const e of IMPLICATIONS) {
      if (e.to !== v || (!includeClaimed && e.basis === 'claimed')) continue;
      if (!out.has(e.from)) {
        out.add(e.from);
        queue.push(e.from);
      }
    }
  }
  return out;
}
