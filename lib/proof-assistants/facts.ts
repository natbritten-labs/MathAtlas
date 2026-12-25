/**
 * Everything in this module that can go out of date. Read on 25 December 2026 from the pages linked in each entry.
 * Results of 2026 are described by what was checked, never by the bare claim, so that nothing here depends on any one of
 * them. Figures shared with other modules are imported.
 */
import { LEAN_PROOFS } from '@/lib/fermat/history';

export const AS_OF = '25 December 2026';
export interface Source {
  label: string;
  url: string;
}

/** Parts of Lean's logic and system that this module's teaching kernel leaves out. */
export const LACKS: readonly { what: string; why: string }[] = [
  { what: 'universe levels as variables', why: 'In Lean one definition of a list works in every universe. Here each Type is written out.' },
  { what: 'proof irrelevance', why: 'Lean treats any two proofs of the same statement as equal. This kernel compares them.' },
  { what: 'quotients', why: 'Lean can build a new type by gluing members together. That is how it makes the integers.' },
  { what: 'nested and mutual types', why: 'A tree whose branches form a list of trees is one. The Lean bug of July 2026 was in the code for such types.' },
  { what: 'fast arithmetic', why: 'Lean’s kernel hands large numbers to a library. Here 100 is a hundred successors.' },
  { what: 'type classes and coercions', why: 'They let Lean guess which addition you mean. They are outside its kernel too.' },
  { what: 'a real library', why: 'There are about fifty names here, and hundreds of thousands in Mathlib.' },
];

export interface System {
  id: string;
  name: string;
  from: number;
  who: string;
  story: string;
  idea: string;
  foundation: string;
  source: Source;
}
const wiki = (page: string, label: string): Source => ({ label, url: `https://en.wikipedia.org/wiki/${page}` });
export const SYSTEMS: readonly System[] = [
  { id: 'automath', name: 'Automath', from: 1967, who: 'Nicolaas de Bruijn, Eindhoven', story: 'The first language in which whole books of mathematics could be written and checked. Bert van Benthem Jutting translated Edmund Landau’s Foundations of Analysis into it in the 1970s.', idea: 'A proof is an object with a type, and checking a proof is checking a type.', foundation: 'type theory', source: wiki('Automath', 'Automath') },
  { id: 'lcf', name: 'LCF', from: 1972, who: 'Robin Milner, Stanford and Edinburgh', story: 'Milner wanted programs that search for proofs without having to trust them. The language ML was invented to write them in.', idea: 'Theorems are a protected data type. Only a few functions can make one.', foundation: 'a logic of functions', source: wiki('Logic_for_Computable_Functions', 'Logic for Computable Functions') },
  { id: 'mizar', name: 'Mizar', from: 1973, who: 'Andrzej Trybulec, Poland', story: 'Its proofs are meant to read like ordinary mathematical prose. Its library was for many years the largest of all.', idea: 'The checker should follow the way mathematicians write.', foundation: 'set theory', source: wiki('Mizar_system', 'Mizar system') },
  { id: 'rocq', name: 'Rocq (Coq)', from: 1984, who: 'Begun by Thierry Coquand and Gérard Huet, INRIA', story: 'First released in 1989 as Coq, and renamed Rocq in 2025. The four color and odd order theorems were checked in it.', idea: 'Programs and proofs live in one language, and types can be defined by listing how to build their members.', foundation: 'type theory', source: wiki('Rocq', 'Rocq') },
  { id: 'isabelle', name: 'Isabelle', from: 1986, who: 'Lawrence Paulson, Cambridge, with Tobias Nipkow, Munich', story: 'It takes LCF’s protected theorems and adds strong automatic search. The correctness of the seL4 operating system kernel was proved in it.', idea: 'One small core can host many different logics.', foundation: 'higher-order logic', source: wiki('Isabelle_(proof_assistant)', 'Isabelle') },
  { id: 'hol-light', name: 'HOL Light', from: 1996, who: 'John Harrison', story: 'Most of the proof of the Kepler conjecture was checked in it.', idea: 'Keep the trusted core so small that one person can read all of it.', foundation: 'higher-order logic', source: wiki('HOL_Light', 'HOL Light') },
  { id: 'agda', name: 'Agda', from: 1999, who: 'Catarina Coquand, then Ulf Norell, Gothenburg', story: 'It is close to a programming language. You write the proof itself, and holes in it are filled in step by step.', idea: 'There is no separate language of moves: a proof is a program that you edit.', foundation: 'type theory', source: wiki('Agda_(programming_language)', 'Agda') },
  { id: 'lean', name: 'Lean', from: 2013, who: 'Leonardo de Moura, Microsoft Research', story: 'Its library Mathlib began in 2017. Lean 4, of 2021, is a complete rewrite, written mostly in Lean itself.', idea: 'One library for all of mathematics, one language for proofs and tactics.', foundation: 'type theory', source: wiki('Lean_(proof_assistant)', 'Lean') },
];
export const LANDMARKS: readonly { at: number; label: string; text: string }[] = [
  { at: 2005, label: 'Four colors', text: 'The four color theorem, checked in Coq' },
  { at: 2012, label: 'Odd order', text: 'The odd order theorem, checked in Coq' },
  { at: 2014, label: 'Kepler', text: 'The Kepler conjecture, checked in HOL Light and Isabelle' },
  { at: 2022, label: 'Liquid tensors', text: 'The Liquid Tensor Experiment, checked in Lean' },
  { at: 2026.7, label: 'Fermat', text: 'Fermat’s Last Theorem, checked in Lean' },
];

/* ---------------------------------------------------------------- bugs */

/** Rocq's own list, dev/doc/critical-bugs.md, sorted by the part of the system. Headings are ours where theirs were technical. */
export const ROCQ_BUGS = {
  source: { label: 'Rocq, list of critical bugs', url: 'https://github.com/rocq-prover/rocq/blob/master/dev/doc/critical-bugs.md' } satisfies Source,
  open: 5,
  groups: [
    { name: 'Fast evaluation', count: 30, what: 'Machines that compute quickly inside the kernel, and the compilers behind them.' },
    { name: 'Does it stop?', count: 21, what: 'The check that a function calling itself comes to an end.' },
    { name: 'Modules', count: 14, what: 'Fitting separately checked files together.' },
    { name: 'Universes', count: 14, what: 'The levels that keep a type from containing itself.' },
    { name: 'Typing rules', count: 12, what: 'Mistakes in the rules for terms, often a variable counted one place off.' },
    { name: 'Axioms that clash', count: 6, what: 'Library axioms that cannot all be true beside the rules.' },
    { name: 'Everything else', count: 10, what: 'Reading files, forgotten warnings, records and sections.' },
  ],
} as const;
export interface BugStory {
  id: string;
  when: string;
  title: string;
  what: string;
  hit: string;
  lesson: string;
  sources: Source[];
}
/** The days of 2026 on which something happened, for the time line. `story` is an id in LEAN_BUGS. Days are [month, day]. */
export const LEAN_DAYS: readonly { story: string; from: readonly [number, number]; to?: readonly [number, number]; text: string }[] = [
  { story: 'nested', from: [7, 25], text: 'false proof published' },
  { story: 'nested', from: [7, 28], text: 'reported, repaired, 4.32.2 out' },
  { story: 'hunt', from: [7, 30], to: [8, 20], text: 'the hunt' },
  { story: 'hunt', from: [8, 21], text: '4.33.1 out' },
  { story: 'verified', from: [10, 15], text: 'verified kernels announced' },
  { story: 'cve', from: [10, 25], text: 'two public warnings' },
];
export const LEAN_BUGS: readonly BugStory[] = [
  {
    id: 'nested', when: 'July 2026', title: 'A proof of a false statement',
    what: 'On 25 July 2026 Ramana Kumar published a Lean “disproof” of the Collatz conjecture, made with the help of AI. It had no sorry and no extra axiom. Lean’s kernel had failed to check one ingredient of a certain kind of type, a nested one.',
    hit: 'Lean’s own kernel and lean4lean, whose code for this step was a translation of it. The independent checker nanoda had no such mistake. The file got past it by a second, unrelated one, which had been repaired a week earlier.',
    lesson: 'The mistake was in the program, not in the theory. It was reported on 28 July, a repair followed within about an hour, and Lean 4.32.2 came out the same day.',
    sources: [{ label: 'Lean 4.32.2, release notes', url: 'https://lean-lang.org/doc/reference/latest/releases/v4.32.2/' }, { label: 'Leonardo de Moura, post-mortem, 1 August 2026', url: 'https://leodemoura.github.io/blog/2026-8-1-postmortem-for-kernel-soundness-bug-14576/' }],
  },
  {
    id: 'hunt', when: 'August 2026', title: 'A hunt with machines',
    what: 'After that, Daniel Selsam used OpenAI’s internal models to look for more. Between 30 July and 20 August they found several further ways to a false proof, and faults in the libraries underneath, such as an old version of the arithmetic library GMP.',
    hit: 'Lean’s kernel, and in one case nanoda as well.',
    lesson: 'All were repaired by version 4.33.1, on 21 August. A checker that is attacked on purpose, and repaired in public, is safer than one nobody has tried to break.',
    sources: [{ label: 'Leonardo de Moura, second post-mortem, 24 August 2026', url: 'https://leodemoura.github.io/blog/2026-8-24-postmortem-for-the-kernel-soundness-bug-hunt' }],
  },
  {
    id: 'cve', when: 'October 2026', title: 'Two public warnings',
    what: 'On 25 October Jonathan Brossard posted two notices to a security mailing list. CVE-2026-72844 is the July mistake again, now with a number. CVE-2026-72711 is a different one: a remembered answer was used where it no longer held, so a declaration could mention a variable that no binder introduced. Patrick Hulin found it and Joachim Breitner repaired it, in July. Both affect versions before 4.32.2.',
    hit: 'Lean before 4.32.2. The notices say that independent checkers were affected as well. Lean’s own account differs on this.',
    lesson: 'Proof checkers now get the same treatment as other software that people rely on: numbered warnings, versions to avoid, credit to the finder.',
    sources: [{ label: 'oss-security mailing list, October 2026', url: 'https://www.openwall.com/lists/oss-security/2026/10/' }],
  },
  {
    id: 'verified', when: 'October 2026', title: 'Kernels that are proved',
    what: 'Since version 4.35 Lean ships with several independent kernels. One of them, con-leche, comes with a proof, checked in Lean, that its rules cannot derive a contradiction if set theory of a suitable strength is consistent. Claude wrote it under the supervision of Joachim Breitner.',
    hit: 'Nothing. This is one of the answers to the summer.',
    lesson: 'It leaves a circle, a checker proved correct by a checker, but a much smaller one to worry about.',
    sources: [{ label: 'Lean Now Ships with Verified Kernels, 15 October 2026', url: 'https://leodemoura.github.io/blog/2026-10-15-lean-now-ships-with-verified-kernels' }],
  },
];

/* ---------------------------------------------------------------- large proofs */

export type CheckState = 'pass' | 'none' | 'info' | 'unfinished';
export interface CheckRow {
  what: string;
  /** The question the check answers. */
  answers: 'compiles' | 'axioms' | 'kernel' | 'others' | 'statement' | 'meaning';
  state: CheckState;
  detail: string;
}
export interface LargeProof {
  id: string;
  title: string;
  by: string;
  lines: number;
  modules: number;
  updated: string;
  rows: CheckRow[];
  source: Source;
}
const fermat = LEAN_PROOFS[0];
const MEANING = (detail: string): CheckRow => ({ what: 'Do the statements say what people think they say?', answers: 'meaning', state: 'info', detail });
/** From the pages of Andrew Sutherland (MIT), who ran these checks with Claude Code. */
export const LARGE_PROOFS: readonly LargeProof[] = [
  {
    id: 'fermat', title: 'Fermat’s Last Theorem', by: 'Anthropic, September 2026', lines: fermat.lines, modules: fermat.modules, updated: '14 December 2026',
    rows: [
      { what: 'Built from source', answers: 'compiles', state: 'pass', detail: 'On two machines, cut off from the network. The two exports are identical, byte for byte.' },
      { what: 'The first attempts to build it', answers: 'compiles', state: 'unfinished', detail: 'Lean stopped on five files with an internal error before a build went through. That says nothing about the proof.' },
      { what: 'Axioms used', answers: 'axioms', state: 'pass', detail: 'propext, Classical.choice and Quot.sound, and no others.' },
      { what: 'Lean’s own kernel, again', answers: 'kernel', state: 'pass', detail: 'Every file replayed.' },
      { what: 'Independent kernels', answers: 'others', state: 'pass', detail: 'lean4lean, nanoda, con-leche and con-ron all accept.' },
      { what: 'Same statement as the question', answers: 'statement', state: 'pass', detail: 'Compared with a short file of three statements that uses only Mathlib.' },
      MEANING('Three forms of the theorem are printed on the page, one line each. This is the easy case: anybody can read them.'),
    ],
    source: { label: 'Checks of the FLT proof', url: 'https://math.mit.edu/~drew/flt/' },
  },
  {
    id: 'riemann', title: 'The Riemann hypothesis', by: 'Announced by Levent Alpöge, November 2026', lines: 17_374_215, modules: 175_187, updated: '27 November 2026',
    rows: [
      { what: 'Built from source', answers: 'compiles', state: 'pass', detail: 'All 175,187 files, on two machines.' },
      { what: 'Axioms used', answers: 'axioms', state: 'pass', detail: 'The three standard ones only, for all five headline theorems.' },
      { what: 'Lean’s own kernel, again', answers: 'kernel', state: 'pass', detail: 'The whole proof as one export, on a single thread: 48 hours and 3 minutes. The stricter build took 72 hours and 20 minutes.' },
      { what: 'Independent kernels', answers: 'others', state: 'pass', detail: 'nanoda took 27 min 42 s on 80 threads, con-leche 3 min 15 s on 64. lean4lean went file by file, and passed.' },
      { what: 'Runs that gave no verdict', answers: 'others', state: 'unfinished', detail: 'Five files hit lean4lean’s step limit, and passed once it was raised. Older versions of con-leche and con-ron declined, because they lacked one kind of type. The page says this is not a rejection.' },
      { what: 'Same statement as the question', answers: 'statement', state: 'pass', detail: 'Five statements compared, in terms of Mathlib’s own definitions.' },
      MEANING('The statement uses Mathlib’s zeta function, which many people had used and studied before.'),
    ],
    source: { label: 'Checks of the RH proof', url: 'https://math.mit.edu/~drew/grh/' },
  },
  {
    id: 'schanuel', title: 'Schanuel’s conjecture', by: 'OpenAI, December 2026', lines: 1_410_020, modules: 5_993, updated: '19 December 2026',
    rows: [
      { what: 'Built from source', answers: 'compiles', state: 'pass', detail: 'In a sandbox, with no errors.' },
      { what: 'Axioms used', answers: 'axioms', state: 'pass', detail: 'Exactly the three standard ones, for 14 theorems.' },
      { what: 'Lean’s own kernel, again', answers: 'kernel', state: 'pass', detail: 'Each export is accepted, in 10 min 56 s for the main one.' },
      { what: 'Everything at once, Mathlib included', answers: 'kernel', state: 'unfinished', detail: 'Lean’s kernel ran out of memory after 24 h 35 min on a machine with 384 GB. It had refused nothing. The page says: “Not a verdict.” lean4lean finished the same job in 1 h 5 min.' },
      { what: 'Independent kernels', answers: 'others', state: 'pass', detail: 'nanoda, con-leche and con-ron accept.' },
      { what: 'Same statement as the question', answers: 'statement', state: 'pass', detail: 'Compared with the authors’ own question files.' },
      MEANING('The page says that whether the statements say what the papers claim is a separate question, not settled by these checks. Several of them match statements written earlier by others.'),
    ],
    source: { label: 'Checks of the Schanuel proof', url: 'https://math.mit.edu/~drew/schanuel/' },
  },
  {
    id: 'forty-one', title: 'Forty-one statements', by: 'Levent Alpöge, an anonymous author and Claude, December 2026', lines: 14_579_190, modules: 100_327, updated: '16 December 2026',
    rows: [
      { what: 'Built from source', answers: 'compiles', state: 'pass', detail: 'From an edition in which coded names were replaced by readable ones.' },
      { what: 'Axioms used', answers: 'axioms', state: 'pass', detail: 'The three standard ones only.' },
      { what: 'Lean’s own kernel, again', answers: 'kernel', state: 'pass', detail: 'Whole-proof replays of every project, Mathlib included.' },
      { what: 'Independent kernels', answers: 'others', state: 'pass', detail: 'nanoda, con-leche, con-ron and lean4lean.' },
      { what: 'The files as first received', answers: 'others', state: 'unfinished', detail: 'Lean’s kernel accepted them, but con-leche and con-ron stopped on 18 of 56 proof files, nanoda ran out of stack on 2, and one lean4lean run never ended. None rejected anything. Twelve edits, none to a statement, removed the stops.' },
      { what: 'Same statement as the question', answers: 'statement', state: 'pass', detail: 'Two comparison programs, against the statements published on 7 December.' },
      MEANING('The page says: “Whether those statements say what is intended is a separate question, not settled here.”'),
    ],
    source: { label: 'Checks of the 41 statements', url: 'https://math.mit.edu/~drew/alpoge-anon-claude/' },
  },
];
/** MathVet's review of the proofs in OpenAI's repository, by family of results. */
export const MATHVET = {
  source: { label: 'MathVet, review of 20 December 2026', url: 'https://math.vet' } satisfies Source,
  families: 373,
  groups: [
    { name: 'The Lean statement matches the claim', count: 152 },
    { name: 'Part of the claim is covered', count: 59 },
    { name: 'The Lean statement says less', count: 18 },
    { name: 'Only supporting steps are in Lean', count: 16 },
    { name: 'No Lean proof', count: 128 },
  ],
} as const;
/** The dispute about coded names, from what each side published. */
export const NAMES_DISPUTE: readonly { when: string; text: string; source: Source }[] = [
  { when: '7–12 December 2026', text: 'Levent Alpöge announces 41 statements proved with Claude, and the Lean files follow. Most names in them are codes, such as w230929.', source: { label: 'Sutherland, checks', url: 'https://math.mit.edu/~drew/alpoge-anon-claude/' } },
  { when: '15 December 2026', text: 'The Advisory Group on Mathematics and AI asks Anthropic for the source with its original names, and for accounts in ordinary language. It says its advice applies to any company. In October it had asked OpenAI to release its work on another problem.', source: { label: 'AGMAI statements', url: 'https://agmai.org' } },
  { when: '16 December 2026', text: 'Andrew Sutherland publishes an edition with readable names. 504 are the authors’ own, about 1,700 were chosen one by one, and a dictionary supplied the rest. Every check passes.', source: { label: 'Sutherland, checks', url: 'https://math.mit.edu/~drew/alpoge-anon-claude/' } },
  { when: '17 December 2026', text: 'Quanta reports the dispute. Sutherland is quoted as saying that he understands the renaming was meant to avoid leaking information about an internal Anthropic model. Johan Commelin is not worried about whether the proofs are valid, but says the release departs from the usual norms. Anthropic had not replied.', source: { label: 'Quanta, 17 December 2026', url: 'https://www.quantamagazine.org/updates/transformation/among-a-new-set-of-huge-ai-generated-proofs-evidence-of-intentional-obfuscation/' } },
];
export const LEAN_AXIOMS: readonly { name: string; says: string }[] = [
  { name: 'propext', says: 'Two statements that imply each other are equal.' },
  { name: 'Classical.choice', says: 'From the bare fact that a type has a member, you may pick one. Excluded middle follows.' },
  { name: 'Quot.sound', says: 'Members that a quotient glues together really become equal.' },
];
