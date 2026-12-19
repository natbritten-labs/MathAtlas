/**
 * Where the Yang–Mills problem stands. Every dated statement was read at its source on 2026-12-18;
 * this file is the one to revisit when something changes.
 *
 * Sources: the problem page and prize rules at claymath.org; the Yang–Mills group's assessment of
 * 10 November 2026 (github.com/yang-mills-group) and its statement of 25 November 2026
 * (online.kitp.ucsb.edu); the repository github.com/ethanwsussman/Yang--Mills-LLM-experiment; the
 * report in Quanta Magazine of 9 December 2026; and the papers named in each entry.
 */
import { besselI } from '@/lib/qft/lattice-gauge';
import { SU2_4D, SU3_4D } from './data';
import { twoLoopSpacing } from './running';

export const STATUS_DATE = '18 December 2026';

export type EventKind = 'proved' | 'preprint' | 'measured' | 'assessed' | 'unverified' | 'idea';

export interface StatusEvent {
  year: number;
  date: string;
  kind: EventKind;
  title: string;
  detail: string;
  source: string;
}

export const EVENTS: readonly StatusEvent[] = [
  { year: 1954, date: '1954', kind: 'idea', title: 'Yang and Mills write down the theory', detail: 'The equations are for SU(2). Wolfgang Pauli asks what mass the new particles have, and there is no answer.', source: 'Physical Review 96, 191' },
  { year: 1973, date: '1973', kind: 'idea', title: 'Asymptotic freedom', detail: 'Gross and Wilczek, and Politzer, find that the coupling weakens at short distances. This is a calculation in perturbation theory, and it explains how the continuum limit should be taken.', source: 'Physical Review Letters 30, 1343 and 1346' },
  { year: 1974, date: '1974', kind: 'idea', title: 'Wilson’s lattice', detail: 'A definition of the theory at finite spacing for any coupling, and a test for confinement.', source: 'Physical Review D 10, 2445' },
  { year: 1978, date: '1978', kind: 'proved', title: 'A gap at strong coupling', detail: 'Osterwalder and Seiler prove the gap and the area law on the lattice when β is small.', source: 'Annals of Physics 110, 440' },
  { year: 1980, date: '1980', kind: 'measured', title: 'From strong to weak without a jump', detail: 'Creutz’s simulations of SU(2) show the string tension following the curve that asymptotic freedom predicts.', source: 'Physical Review D 21, 2308' },
  { year: 1989, date: '1984–1989', kind: 'proved', title: 'Control of short distances in a box', detail: 'Bałaban’s series of papers bounds the lattice theory in a finite volume, uniformly in the spacing. It does not construct the correlation functions of the limit.', source: 'last parts: Communications in Mathematical Physics 122, 175 and 355' },
  { year: 1989.5, date: '1989', kind: 'proved', title: 'The plane', detail: 'Driver, and Gross, King and Sengupta, construct the two-dimensional theory.', source: 'Communications in Mathematical Physics 123, 575; Annals of Physics 194, 65' },
  { year: 1999, date: '1999', kind: 'measured', title: 'The glueball spectrum', detail: 'Morningstar and Peardon calculate the masses of the lightest glueballs of SU(3), starting near 1.7 GeV.', source: 'Physical Review D 60, 034509' },
  { year: 2000, date: '2000', kind: 'idea', title: 'A Millennium problem', detail: 'The Clay Mathematics Institute offers a million dollars for existence and a mass gap, for every compact simple group. The statement is by Arthur Jaffe and Edward Witten.', source: 'claymath.org' },
  { year: 2021, date: '2021', kind: 'measured', title: 'Two to twelve colours', detail: 'Athenodorou and Teper extrapolate glueball masses to zero spacing for eight groups SU(N). All have a gap.', source: 'arXiv:2106.00364' },
  { year: 2022, date: '2022', kind: 'proved', title: 'Strong coupling by a new route', detail: 'Shen, Zhu and Zhu prove a gap and a unique infinite-volume limit on the lattice by running a random evolution, with an explicit range of couplings.', source: 'Communications in Mathematical Physics 400, 805 (2023); arXiv:2204.12737' },
  { year: 2024, date: '2022–2024', kind: 'proved', title: 'Random evolution in the continuum', detail: 'Chandra, Chevyrev, Hairer and Shen make sense of the noisy Yang–Mills flow in two dimensions and, for short times, in three.', source: 'arXiv:2006.04987 and 2201.03487' },
  { year: 2026.8, date: '26 October 2026', kind: 'assessed', title: 'A construction in four dimensions', detail: 'OpenAI announces a machine-checked proof, in the language Lean, that the continuum theory exists. On 10 November a group chaired by David Gross judges that it constructs a theory satisfying the Wightman axioms as a scaling limit of the lattice, for any simple compact group. It proves neither that the infinite-volume limit is unique nor that there is a gap, and gives no evidence about the gap. On 25 November the group adds that the earlier work it rests on is not properly credited. No journal had reported refereeing it by 18 December.', source: 'github.com/yang-mills-group; the group’s statement of 25 November' },
  { year: 2026.86, date: 'November 2026', kind: 'unverified', title: 'A second construction', detail: 'Levent Alpöge and Ethan Sussman post a long argument for existence in four dimensions on 9 November, written largely by AI systems including Claude, and on 20 November a version in Lean for the group SU(2). They say that all its claims are tentative until verified. It does not address the gap. The Yang–Mills group had it under review on 25 November.', source: 'github.com/ethanwsussman/Yang--Mills-LLM-experiment' },
  { year: 2026.91, date: '28 November 2026', kind: 'preprint', title: 'A gap with unequal couplings', detail: 'Hao Shen gives a proof of a gap on lattices whose coupling depends on direction, with some directions allowed to be weakly coupled. It has not yet been refereed. The abstract calls the gap at every β “so far an open problem”.', source: 'arXiv:2611.39042' },
  { year: 2026.94, date: '9 December 2026', kind: 'assessed', title: 'What other mathematicians say', detail: 'Quanta Magazine reports on both constructions. John Imbrie, who worked with Bałaban, calls OpenAI’s control of short distances a “huge accomplishment” and its way of reaching infinite volume “a bit of a cop-out”. Others are rewriting the arguments so that people can follow them. Neither construction settles uniqueness or the gap.', source: 'Quanta Magazine, 9 December 2026' },
  { year: 2026.96, date: 'as of 18 December 2026', kind: 'unverified', title: 'Claims of a complete solution', detail: 'Several papers and preprints from 2025 and 2026 claim the whole problem, gap included. None has been generally accepted, and the Clay Institute lists the problem as unsolved.', source: 'claymath.org, read 18 December 2026' },
];

// --- How far the proofs reach ------------------------------------------------------------------------------------

/**
 * The gap is proved for |β'| < 1/(16(d − 1)) when the weight is exp(Nβ' Re Σ Tr U_p) (Shen, Zhu and
 * Zhu, 2022). In Wilson's normalisation β = 2N/g², with weight exp((β/N) Re Σ Tr U_p), this is
 * β < N²/(16(d − 1)).
 */
export const provenBeta = (colours: number, d = 4): number => (colours * colours) / (16 * (d - 1));

/** Leading strong-coupling tension −ln u, where u is the fundamental character coefficient. */
function strongTension(colours: 2 | 3, beta: number): number {
  return -Math.log(colours === 2 ? besselI(2, beta) / besselI(1, beta) : beta / 18);
}

/** ħc/√σ in femtometres for √σ = 440 MeV. */
const FM_PER_STRING = 197.327 / 440;

export type SpacingSource = 'expansion' | 'data' | 'running' | 'between';

/**
 * Lattice spacing in fm at coupling β: from the strong-coupling expansion, from published string
 * tensions, or from the two-loop formula beyond the finest lattice. Undefined in between.
 */
export function spacingFm(colours: 2 | 3, beta: number): { fm: number; source: SpacingSource } {
  const rows = colours === 2 ? SU2_4D : SU3_4D;
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (beta <= (colours === 2 ? 1.6 : 4)) return { fm: Math.sqrt(strongTension(colours, beta)) * FM_PER_STRING, source: 'expansion' };
  if (beta < first.beta) return { fm: NaN, source: 'between' };
  if (beta > last.beta) return { fm: (last.sqrtSigma[0] * FM_PER_STRING * twoLoopSpacing(colours, beta)) / twoLoopSpacing(colours, last.beta), source: 'running' };
  const i = Math.max(1, rows.findIndex((r) => r.beta >= beta));
  const [a, b] = [rows[i - 1], rows[i]];
  const w = (beta - a.beta) / (b.beta - a.beta);
  return { fm: Math.exp((1 - w) * Math.log(a.sqrtSigma[0]) + w * Math.log(b.sqrtSigma[0])) * FM_PER_STRING, source: 'data' };
}

// --- What would count --------------------------------------------------------------------------------------------

export interface Condition {
  id: string;
  name: string;
  missing: string;
}

export const CONDITIONS: readonly Condition[] = [
  { id: 'continuum', name: 'It is a theory on continuous ℝ⁴, not on a lattice or in a box', missing: 'the limits of zero spacing and infinite volume' },
  { id: 'axioms', name: 'It satisfies axioms at least as strong as Wightman’s', missing: 'the axioms' },
  { id: 'ym', name: 'Its local fields and short distances are those of Yang–Mills', missing: 'full agreement with Yang–Mills in its local fields and at short distances' },
  { id: 'groups', name: 'It covers every compact simple group', missing: 'the other groups' },
  { id: 'gap', name: 'There is a gap Δ > 0 above the vacuum', missing: 'the mass gap' },
  { id: 'proof', name: 'It is a proof, not a computation with error bars', missing: 'a proof' },
  { id: 'published', name: 'It is published in a qualifying outlet, and two years have passed', missing: 'publication and two years’ wait' },
  { id: 'accepted', name: 'Mathematicians generally accept it', missing: 'general acceptance' },
];

export const CASES: readonly { id: string; name: string; has: readonly string[]; note: string }[] = [
  { id: 'lattice', name: 'Simulations', has: ['ym', 'gap'], note: 'Simulations give the size of the gap for many groups. They run on finite lattices, and their results come with errors.' },
  { id: 'strong', name: 'Strong-coupling proofs', has: ['groups', 'gap', 'proof', 'published', 'accepted'], note: 'A real theorem about a gap, at a spacing that cannot be taken to zero.' },
  { id: 'plane', name: 'Two dimensions', has: ['axioms', 'ym', 'groups', 'proof', 'published', 'accepted'], note: 'Complete, in the wrong dimension, and with no particles to have a gap.' },
  { id: 'construction', name: 'The 2026 construction', has: ['continuum', 'axioms', 'groups', 'proof'], note: 'This follows the assessment of 10 November 2026. Agreement with perturbation theory at short distances was incomplete in the version assessed, so that box is left empty; a later submission was still under review.' },
];
