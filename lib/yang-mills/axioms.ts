/**
 * The Osterwalder–Schrader requirements for a Euclidean quantum field theory, the extra
 * conditions of the Millennium problem, and which known theories meet them. Statements about the
 * 2026 construction follow the Yang–Mills group's assessment of 10 November 2026
 * (github.com/yang-mills-group/YM), read on 2026-12-18.
 */

export type Verdict = 'yes' | 'no' | 'open' | 'partly';

export interface Requirement {
  id: string;
  name: string;
  kind: 'axiom' | 'problem';
  meaning: string;
}

export const REQUIREMENTS: readonly Requirement[] = [
  { id: 'regular', name: 'Regularity', kind: 'axiom', meaning: 'The correlation functions exist as distributions and do not grow too fast.' },
  { id: 'covariant', name: 'Euclidean covariance', kind: 'axiom', meaning: 'Every rotation and translation of ℝ⁴ leaves them unchanged. After the turn to real time this becomes relativity.' },
  { id: 'positive', name: 'Reflection positivity', kind: 'axiom', meaning: 'States built at positive times have squared lengths that are never negative. This is where probabilities and the energy operator come from.' },
  { id: 'symmetric', name: 'Symmetry', kind: 'axiom', meaning: 'The order in which the fields are listed does not matter.' },
  { id: 'cluster', name: 'Clustering', kind: 'axiom', meaning: 'Far-apart observables become independent, which says that there is one vacuum.' },
  { id: 'interacting', name: 'Not free', kind: 'problem', meaning: 'The particles affect each other. A free theory meets every axiom and answers nothing.' },
  { id: 'four', name: 'Four dimensions', kind: 'problem', meaning: 'Space has three dimensions and time one.' },
  { id: 'yangmills', name: 'Yang–Mills', kind: 'problem', meaning: 'Its local fields correspond to gauge-invariant polynomials in the curvature, and at short distances it agrees with asymptotic freedom.' },
  { id: 'gap', name: 'Mass gap', kind: 'problem', meaning: 'No state has energy strictly between zero and some Δ > 0.' },
];

export interface TheoryRow {
  id: string;
  name: string;
  source: string;
  comment: string;
  verdicts: Record<string, Verdict>;
}

const AXIOMS = { regular: 'yes', covariant: 'yes', positive: 'yes', symmetric: 'yes', cluster: 'yes' } as const;

export const THEORIES: readonly TheoryRow[] = [
  {
    id: 'free',
    name: 'Free massive field in 4D',
    source: 'standard',
    comment: 'It meets every axiom and has a gap, its own mass. Its particles never interact, so it is the example that “non-trivial” rules out.',
    verdicts: { ...AXIOMS, interacting: 'no', four: 'yes', yangmills: 'no', gap: 'yes' },
  },
  {
    id: 'phi',
    name: 'φ⁴ in two or three dimensions',
    source: 'Glimm, Jaffe and others, 1968–1976',
    comment: 'Constructive field theory’s first great success: interacting fields that satisfy all the axioms, with a gap at weak coupling. The dimension is too low, and there is no gauge group.',
    verdicts: { ...AXIOMS, interacting: 'yes', four: 'no', yangmills: 'no', gap: 'yes' },
  },
  {
    id: 'phi4',
    name: 'φ⁴ in four dimensions',
    source: 'Aizenman and Duminil-Copin, Annals of Mathematics 194, 2021',
    comment: 'The obvious candidate in four dimensions fails in an interesting way. Every continuum limit of the lattice model is free, so the interaction vanishes as the lattice is refined.',
    verdicts: { ...AXIOMS, interacting: 'no', four: 'yes', yangmills: 'no', gap: 'partly' },
  },
  {
    id: 'strong',
    name: 'Lattice Yang–Mills, strong coupling',
    source: 'Osterwalder and Seiler, 1978',
    comment: 'On a coarse lattice with strong coupling the gap and confinement are theorems. But a lattice is not symmetric under rotations, and this range of couplings does not reach the continuum.',
    verdicts: { regular: 'yes', covariant: 'no', positive: 'yes', symmetric: 'yes', cluster: 'yes', interacting: 'yes', four: 'yes', yangmills: 'partly', gap: 'yes' },
  },
  {
    id: 'ym2',
    name: 'Yang–Mills in two dimensions',
    source: 'Migdal 1975; Driver 1989; Gross, King and Sengupta 1989; Lévy 2003',
    comment: 'Solved completely, as a probability distribution on the holonomies of loops. On the plane it has no particles at all, because there is no room for a wave to be transverse to its motion.',
    verdicts: { ...AXIOMS, interacting: 'partly', four: 'no', yangmills: 'yes', gap: 'partly' },
  },
  {
    id: 'ym4',
    name: 'Yang–Mills in 4D, 2026 construction',
    source: 'OpenAI submission, assessed by the Yang–Mills group, 10 November 2026; not refereed by a journal',
    comment:
      'The assessment says a theory satisfying the Wightman axioms can be constructed as a scaling limit of the lattice theory for any simple compact group. The limit is taken along a subsequence and may split into several phases, each of which clusters. It does not show that the limit is unique, or that there is a gap.',
    verdicts: { ...AXIOMS, cluster: 'partly', interacting: 'yes', four: 'yes', yangmills: 'partly', gap: 'open' },
  },
];
