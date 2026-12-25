/**
 * Proofs in which computers played a part. Everything that can go out of date is in this file. Read on 25 December 2026.
 * Statuses use the wording of the great-problems page.
 */
import { LEAN_PROOFS } from '@/lib/fermat/history';

export const AS_OF = '25 December 2026';
export type Role = 'found' | 'calculated' | 'checked';
/** What a reader may be willing to trust. */
export type Trust = 'people' | 'program' | 'checker' | 'statement';
export interface Milestone {
  id: string;
  /** Year with a fraction for the month, for the chart. */
  at: number;
  when: string;
  title: string;
  role: Role;
  story: string;
  status: string;
  /** What the result rests on. Each list is one way to accept it, and needs everything on it. */
  rests: readonly (readonly Trust[])[];
  source: { label: string; url: string };
}
const fermat = LEAN_PROOFS[0];
export const MILESTONES: readonly Milestone[] = [
  { id: 'theorist', at: 1956.5, when: '1956', title: 'Logic Theorist', role: 'found', story: 'A program by Allen Newell, Herbert Simon and Cliff Shaw finds proofs of 38 of the first 52 theorems in a chapter of Principia Mathematica.', status: 'Proved long before', rests: [['people']], source: { label: 'Logic Theorist', url: 'https://en.wikipedia.org/wiki/Logic_Theorist' } },
  { id: 'wang', at: 1958.5, when: '1958', title: 'Wang’s program', role: 'found', story: 'Hao Wang’s program on an IBM 704 proves more than 200 theorems of Principia Mathematica in about 37 minutes. It does not imitate people. It follows a method that is sure to end.', status: 'Proved long before', rests: [['people']], source: { label: 'Wang, IBM Journal, 1960', url: 'https://doi.org/10.1147/rd.41.0002' } },
  { id: 'four', at: 1976.5, when: 'June 1976', title: 'Four colors for a map', role: 'calculated', story: 'Kenneth Appel and Wolfgang Haken reduce the problem to nearly two thousand arrangements of countries, and a computer goes through them. Many mathematicians are uneasy, because nobody can check this by hand.', status: 'Proved', rests: [['people', 'program']], source: { label: 'Four color theorem', url: 'https://en.wikipedia.org/wiki/Four_color_theorem' } },
  { id: 'robbins', at: 1996.8, when: 'October 1996', title: 'The Robbins problem', role: 'found', story: 'William McCune’s program EQP settles a question about the laws of “or” and “not” that had been open since the 1930s. It searches for about eight days. The proof is short enough for a person to check.', status: 'Proved', rests: [['people']], source: { label: 'McCune, Journal of Automated Reasoning, 1997', url: 'https://doi.org/10.1023/A:1005843212881' } },
  { id: 'gonthier', at: 2005.3, when: '2005', title: 'Four colors, checked', role: 'checked', story: 'Georges Gonthier, working with Benjamin Werner, writes the whole four color proof in the Coq system, calculations included. A small checker accepts it.', status: 'Proved', rests: [['checker', 'statement']], source: { label: 'Verifying the four colour theorem', url: 'https://nuprl-web.cs.cornell.edu/KB/show.php?ID=627' } },
  { id: 'sel4', at: 2009.8, when: 'October 2009', title: 'An operating system kernel', role: 'checked', story: 'A team in Sydney proves in Isabelle that the C code of the kernel seL4 does what its description says. The compiler, some code written in assembly language and the hardware are assumed to be correct.', status: 'Proved', rests: [['checker', 'statement']], source: { label: 'Klein and others, SOSP 2009', url: 'https://doi.org/10.1145/1629575.1629596' } },
  { id: 'odd', at: 2012.7, when: 'September 2012', title: 'The odd order theorem', role: 'checked', story: 'Gonthier’s group completes the Coq version of a theorem by Walter Feit and John Thompson about finite groups, after about six years. The original proof of 1963 fills 255 pages.', status: 'Proved', rests: [['people'], ['checker', 'statement']], source: { label: 'Report on the completion, 2012', url: 'https://phys.org/news/2012-10-six-year-journey-proof-feit-thompson-theorem.pdf' } },
  { id: 'kepler', at: 2014.6, when: 'August 2014', title: 'Stacking oranges', role: 'checked', story: 'Thomas Hales had proved in 1998 that the grocer’s way of stacking balls is the densest. The referees could not be fully certain of it. So a team led by Hales has the whole proof checked, in HOL Light and Isabelle.', status: 'Proved', rests: [['people', 'program'], ['checker', 'statement']], source: { label: 'Announcement of completion', url: 'https://code.google.com/p/flyspeck/wiki/AnnouncingCompletion' } },
  { id: 'triples', at: 2016.4, when: 'May 2016', title: 'Two colors for right triangles', role: 'calculated', story: 'Color the whole numbers red and blue. Can you avoid a² + b² = c² in one color? Marijn Heule, Oliver Kullmann and Victor Marek show with a SAT solver that you can up to 7,824 and not up to 7,825. The proof file takes almost 200 terabytes, and a separate small program has checked it.', status: 'Proved', rests: [['program', 'statement'], ['checker', 'statement']], source: { label: 'Heule, Kullmann and Marek', url: 'https://arxiv.org/abs/1605.00723' } },
  { id: 'liquid', at: 2022.5, when: 'July 2022', title: 'Liquid tensors', role: 'checked', story: 'Peter Scholze asks for a check of a recent proof, because few people had gone through its details. A group led by Johan Commelin, with Adam Topaz, finishes it in Lean after a year and a half.', status: 'Proved', rests: [['checker', 'statement']], source: { label: 'Completion of the Liquid Tensor Experiment', url: 'https://leanprover-community.github.io/blog/posts/lte-final' } },
  { id: 'imo', at: 2024.5, when: 'July 2024', title: 'Olympiad problems', role: 'found', story: 'AlphaProof and AlphaGeometry 2, from Google DeepMind, solve four of the six problems of the International Mathematical Olympiad. That is the level of a silver medal. AlphaProof writes its proofs in Lean.', status: 'Proved', rests: [['people'], ['checker', 'statement']], source: { label: 'Nature, November 2025', url: 'https://www.nature.com/articles/s41586-025-09833-y' } },
  { id: 'fermat', at: 2026.68, when: fermat.date, title: 'Fermat’s Last Theorem', role: 'checked', story: `Anthropic releases a complete Lean version of the theorem that Andrew Wiles and Richard Taylor had proved by 1995. It has ${fermat.lines.toLocaleString('en-US')} lines, written by machine. Kevin Buzzard and Andrew Sutherland have re-checked it.`, status: 'Proved in 1995', rests: [['people'], ['checker', 'statement']], source: { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/flt/' } },
  { id: 'rank', at: 2026.97, when: 'December 2026', title: 'Rank of elliptic curves', role: 'found', story: 'OpenAI releases a Lean proof that the rank of every elliptic curve over the rational numbers equals the order of vanishing of its L-function. Andrew Sutherland has re-checked it. The full Birch and Swinnerton-Dyer formula is open.', status: 'Lean proof, not yet refereed', rests: [['checker', 'statement']], source: { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/openai-bsd/' } },
];

export const accepts = (m: Milestone, trusted: ReadonlySet<Trust>): boolean => m.rests.some((way) => way.every((t) => trusted.has(t)));
