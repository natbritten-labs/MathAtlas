/**
 * Dated facts for the status lessons: the four versions of the Clay problem, and the results and
 * claims since Leray, each with its standing. Checked against the papers, announcements and news
 * coverage cited in each entry; retrieved 18 December 2026 and
 * checked again on 24 December 2026. Recent entries will date quickly.
 */

/**
 * 'theorem': published in a refereed journal. 'partial': part of the proof is. 'checked': a full
 * proof is public with a Lean version that a named outsider has re-run, but no refereed version.
 * 'claimed': a full proof is public, but we found neither a refereed version nor an independent check. 'numerical': a computation, not a proof.
 */
export type Standing = 'theorem' | 'partial' | 'checked' | 'claimed' | 'numerical';

export interface StatusEntry {
  id: string;
  /** ISO date or year of the first public version. */
  date: string;
  who: string;
  what: string;
  /** Equation family. */
  equation: 'Navier–Stokes' | 'Euler' | 'model';
  /** Whether an outside force is used ('n/a' for results that are not about blow-up). */
  forced: 'forced' | 'unforced' | 'n/a';
  /** Which Clay statement the result would bear on, if any. */
  clay: 'C and D' | 'none';
  standing: Standing;
  source: string;
}

export const STATUS_ENTRIES: readonly StatusEntry[] = [
  {
    id: 'leray',
    date: '1934',
    who: 'Jean Leray',
    what: 'Weak (“turbulent”) solutions exist for all time on ℝ³, for any finite-energy start, and are smooth for a while and again after a long time.',
    equation: 'Navier–Stokes',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Acta Mathematica 63 (1934) 193–248',
  },
  {
    id: 'ladyzhenskaya',
    date: '1959',
    who: 'Olga Ladyzhenskaya',
    what: 'In two dimensions, solutions are unique and smooth for all time (Leray had treated the plane in 1933).',
    equation: 'Navier–Stokes',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Communications on Pure and Applied Mathematics 12 (1959) 427–433',
  },
  {
    id: 'ckn',
    date: '1982',
    who: 'Luis Caffarelli, Robert Kohn and Louis Nirenberg',
    what: 'Partial regularity: the singular set of a suitable weak solution has zero one-dimensional parabolic Hausdorff measure.',
    equation: 'Navier–Stokes',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Communications on Pure and Applied Mathematics 35 (1982) 771–831',
  },
  {
    id: 'bkm',
    date: '1984',
    who: 'J. Thomas Beale, Tosio Kato and Andrew Majda',
    what: 'A smooth solution can only break down at T if ∫₀ᵀ max|ω| dt is infinite.',
    equation: 'Euler',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Communications in Mathematical Physics 94 (1984) 61–66',
  },
  {
    id: 'ess',
    date: '2003',
    who: 'Luis Escauriaza, Gregory Seregin and Vladimír Šverák',
    what: 'A solution whose L³ norm stays bounded cannot blow up: the critical norm must become infinite at a singularity.',
    equation: 'Navier–Stokes',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Russian Mathematical Surveys 58 (2003) 211–250',
  },
  {
    id: 'luo-hou',
    date: '2014',
    who: 'Guo Luo and Thomas Hou',
    what: 'Computations of axisymmetric Euler flow in a cylinder show vorticity growing without bound at the wall.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'numerical',
    source: 'Proceedings of the National Academy of Sciences 111 (2014) 12968–12973',
  },
  {
    id: 'tao',
    date: '2014',
    who: 'Terence Tao',
    what: 'An averaged Navier–Stokes equation, with the same energy identity, blows up in finite time: energy methods alone cannot prove regularity.',
    equation: 'model',
    forced: 'unforced',
    clay: 'none',
    standing: 'theorem',
    source: 'Journal of the American Mathematical Society 29 (2016) 601–674 (arXiv 2014)',
  },
  {
    id: 'buckmaster-vicol',
    date: '2017',
    who: 'Tristan Buckmaster and Vlad Vicol',
    what: 'Weak solutions with finite energy are not unique: convex integration builds wild ones.',
    equation: 'Navier–Stokes',
    forced: 'n/a',
    clay: 'none',
    standing: 'theorem',
    source: 'Annals of Mathematics 189 (2019) 101–144',
  },
  {
    id: 'elgindi',
    date: '2019',
    who: 'Tarek Elgindi',
    what: 'Finite-time blow-up for Euler on ℝ³ from velocities in C^{1,α}: rough enough to fall outside the smooth problem.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'theorem',
    source: 'Annals of Mathematics 194 (2021) 647–727',
  },
  {
    id: 'abc',
    date: '2021',
    who: 'Dallas Albritton, Elia Brué and Maria Colombo',
    what: 'Leray–Hopf solutions are not unique when a suitable force is allowed.',
    equation: 'Navier–Stokes',
    forced: 'forced',
    clay: 'none',
    standing: 'theorem',
    source: 'Annals of Mathematics 196 (2022) 415–455',
  },
  {
    id: 'chen-hou',
    date: '2022',
    who: 'Jiajie Chen and Thomas Hou',
    what: 'Computer-assisted proof of blow-up for axisymmetric Euler from smooth data in a cylinder with a wall, the Luo–Hou scenario.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'partial',
    source:
      'Part I (analysis), arXiv:2210.07191, for which we found no journal version; Part II (rigorous numerics), Multiscale Modeling & Simulation 23 (2025) 25–130; reviewed by the authors in Proceedings of the National Academy of Sciences 122 (2025) e2500940122',
  },
  {
    id: 'wlgb',
    date: '2022',
    who: 'Yongji Wang, Ching-Yao Lai, Javier Gómez-Serrano and Tristan Buckmaster',
    what: 'Neural networks find a self-similar blow-up profile for the Luo–Hou scenario.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'numerical',
    source: 'Physical Review Letters 130 (2023) 244002',
  },
  {
    id: 'unstable',
    date: '2025-09-17',
    who: 'Wang, Gómez-Serrano, Buckmaster, Lai and colleagues at Google DeepMind and several universities',
    what: 'New families of unstable self-similar singularities for flow in porous media and for Euler beside a wall, some of them computed to near machine precision.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'numerical',
    source: 'arXiv:2509.14185, “Discovery of Unstable Singularities”',
  },
  {
    id: 'hwy',
    date: '2025-09-29',
    who: 'Thomas Hou, Yixuan Wang and Changhe Yang',
    what: 'Computer-assisted proof that Leray–Hopf solutions are not unique even with no force.',
    equation: 'Navier–Stokes',
    forced: 'unforced',
    clay: 'none',
    standing: 'claimed',
    source: 'arXiv:2509.25116 (revised November 2026); a Lean formalisation followed in arXiv:2612.04720',
  },
  {
    id: 'openai-ns',
    date: '2026-09-08',
    who: 'OpenAI (an internal model running about 10,000 agents)',
    what: 'A fluid at rest, driven by a smooth force, develops a singularity in finite time with finite energy; a periodic version is included. Proof of 166 pages with a Lean formalisation, which Carlos Toledo and Deep Bhattacharjee, both outside OpenAI, have each rebuilt and compared with formal versions of Clay’s statements; OpenAI says it will not claim the prize.',
    equation: 'Navier–Stokes',
    forced: 'forced',
    clay: 'C and D',
    standing: 'checked',
    source:
      'OpenAI, “Finite Time Blowup for Navier–Stokes”, 8 September 2026; Lean proof re-run by Deep Bhattacharjee (Zenodo 23286556) and Carlos Toledo (carlostoledo.co/reports/navier-stokes.html); C and D listed as solved in Google DeepMind’s Formal Conjectures; rewritten by Zhen Lei and Xiao Ren, arXiv:2609.35406 and 2611.06869, with a simplified proof in arXiv:2611.41379; the match between its written and Lean proofs questioned by Bastounis, Circelli and Hansen, arXiv:2610.08144',
  },
  {
    id: 'openai-euler',
    date: '2026-09-08',
    who: 'OpenAI',
    what: 'Finite-time blow-up for unforced Euler on ℝ³ from smooth, compactly supported data, with a Lean proof that Carlos Toledo has re-run.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'checked',
    source: 'OpenAI, “Finite Time Blowup for the Euler Equation”, September 2026; Lean proof re-run by Carlos Toledo (carlostoledo.co/reports/navier-stokes.html)',
  },
  {
    id: 'abc-euler',
    date: '2026-11-19',
    who: 'Levent Alpöge, Tristan Buckmaster and Matei Coiculescu',
    what: 'Finite-time singularities for unforced Euler from smooth periodic data, built from localised Craik–Criminale waves; written with LLM help and formalised in Lean.',
    equation: 'Euler',
    forced: 'unforced',
    clay: 'none',
    standing: 'claimed',
    source: 'arXiv:2611.26772',
  },
  {
    id: 'ab-ns',
    date: '2026-11-20',
    who: 'Levent Alpöge and Tristan Buckmaster',
    what: 'Finite-time blow-up for the unforced Navier–Stokes equations from smooth data, in all of space and in a periodic box: a 79-page paper with a Lean library of about 600,000 lines. The numerical certificate it relies on is checked outside that library, and we found no release of it by 24 December 2026.',
    equation: 'Navier–Stokes',
    forced: 'unforced',
    clay: 'C and D',
    standing: 'claimed',
    source: 'Preprint and README posted on GitHub (tristanbuckmaster/navier-stokes), 20 November 2026; described as awaiting independent validation by Newton, Gibbon and Sreenivasan, arXiv:2612.09131',
  },
];

/** The four statements of the official problem (Fefferman, 2000). */
export interface ClayStatement {
  id: 'A' | 'B' | 'C' | 'D';
  title: string;
  domain: 'ℝ³' | 'the torus ℝ³/ℤ³';
  kind: 'existence and smoothness' | 'breakdown';
  force: string;
  data: string;
  asks: string;
}

export const CLAY_STATEMENTS: readonly ClayStatement[] = [
  {
    id: 'A',
    title: 'Existence and smoothness on ℝ³',
    domain: 'ℝ³',
    kind: 'existence and smoothness',
    force: 'No force: f ≡ 0.',
    data: 'Any smooth, divergence-free u_0 whose derivatives all decay faster than any power of |x|.',
    asks: 'Show there is a smooth solution for all t ≥ 0 with bounded energy.',
  },
  {
    id: 'B',
    title: 'Existence and smoothness on the torus',
    domain: 'the torus ℝ³/ℤ³',
    kind: 'existence and smoothness',
    force: 'No force: f ≡ 0.',
    data: 'Any smooth, divergence-free, periodic u_0.',
    asks: 'Show there is a smooth periodic solution for all t ≥ 0.',
  },
  {
    id: 'C',
    title: 'Breakdown on ℝ³',
    domain: 'ℝ³',
    kind: 'breakdown',
    force: 'A smooth force f, decaying in x and t, is allowed.',
    data: 'Some smooth, rapidly decaying, divergence-free u_0.',
    asks: 'Exhibit u_0 and f for which no smooth, finite-energy solution exists for all time.',
  },
  {
    id: 'D',
    title: 'Breakdown on the torus',
    domain: 'the torus ℝ³/ℤ³',
    kind: 'breakdown',
    force: 'A smooth periodic force f, decaying in t, is allowed.',
    data: 'Some smooth, divergence-free, periodic u_0.',
    asks: 'Exhibit u_0 and f for which no smooth periodic solution exists for all time.',
  },
];

/** The date the status entries were last checked. */
export const STATUS_DATE = '24 December 2026';

/** A hypothetical (or real) result, described by what the official statement cares about. */
export interface ResultShape {
  equation: 'navier-stokes' | 'euler';
  where: 'space' | 'torus' | 'wall';
  start: 'smooth' | 'rough';
  force: 'none' | 'smooth' | 'singular';
  outcome: 'every flow stays smooth' | 'one flow breaks down' | 'two solutions from one start';
}

export interface ClayVerdict {
  /** The statement this would settle, if any. */
  settles: 'A' | 'B' | 'C' | 'D' | null;
  /** The existence statement it would also disprove, if any. */
  refutes: 'A' | 'B' | null;
  reason: string;
}

/** Which Clay statement a result of this shape would settle, and why or why not. */
export function clayVerdict(r: ResultShape): ClayVerdict {
  const none = (reason: string): ClayVerdict => ({ settles: null, refutes: null, reason });
  if (r.equation === 'euler') return none('The problem is about fluids with viscosity, ν > 0. Euler’s equation has none.');
  if (r.where === 'wall') return none('The problem is posed in all of space or in a periodic box. A fluid with a wall is neither.');
  const smoothing = r.outcome === 'every flow stays smooth';
  if (r.outcome === 'two solutions from one start')
    return none('The problem asks whether a smooth solution lasts, and two weak solutions from one start do not show that one broke down.');
  if (r.start === 'rough' && !smoothing) return none('The starting velocity must be smooth. A rough start may break down for reasons of its own.');
  if (r.force === 'singular')
    return none(smoothing ? 'No such theorem is possible: a singular enough force makes any flow singular.' : 'The force must be smooth. A singular force can simply push the fluid into a singularity.');
  const space = r.where === 'space';
  if (smoothing)
    return {
      settles: space ? 'A' : 'B',
      refutes: null,
      reason:
        r.start === 'rough'
          ? 'It would prove more than is asked: the statement only concerns smooth starts, and they are included.'
          : r.force === 'smooth'
            ? 'Smoothness under every smooth force includes the case of no force, which is all that is asked.'
            : 'This is the existence statement itself.',
    };
  if (r.force === 'none') return { settles: space ? 'C' : 'D', refutes: space ? 'A' : 'B', reason: 'Zero is a smooth force, so this counts as a breakdown, and it also shows that the existence statement is false.' };
  return { settles: space ? 'C' : 'D', refutes: null, reason: 'A smooth force is allowed in the breakdown statements. But the existence statement has no force, so it would remain open.' };
}
