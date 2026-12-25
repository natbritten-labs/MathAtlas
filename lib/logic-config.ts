import { lessonNavigation, type LessonInfo } from './lesson-navigation';

/** The lessons of Mathematical Logic. A test compares demoCount with the demos each page mounts. */
export const LOGIC_PAGES: LessonInfo[] = [
  { slug: 'propositional-logic', title: 'And, Or, Not, If', shortTitle: 'And, Or, Not, If', description: 'Build a formula as a machine, find out which signs are enough to say everything, and compare two claims row by row.', demoCount: 3 },
  { slug: 'knights-and-liars', title: 'Honest People and Liars', shortTitle: 'Honest and Liars', description: 'Solve islands where some always lie, follow the reasoning, and design a question that gets the truth from anyone.', demoCount: 3 },
  { slug: 'normal-forms', title: 'Normal Forms and Decision Diagrams', shortTitle: 'Normal Forms', description: 'Rewrite formulas sign by sign, cover a doughnut with the fewest blocks, and reorder a diagram until it collapses.', demoCount: 3 },
  { slug: 'sat-solvers', title: 'SAT Solvers', shortTitle: 'SAT Solvers', description: 'Fight a clause-learning solver one choice at a time, and measure where random problems suddenly turn hard.', demoCount: 3 },
  { slug: 'logic-in-practice', title: 'Logic at Work', shortTitle: 'Logic at Work', description: 'Solve a sudoku by proof, catch a fault hidden in an adder, and find the timing that breaks a shared lock.', demoCount: 3 },
  { slug: 'predicate-logic', title: 'For All and There Exists', shortTitle: 'All and Some', description: 'Drag suns, moons and comets and watch sentences about them turn true or false.', demoCount: 3 },
  { slug: 'quantifier-games', title: 'Quantifiers as Games', shortTitle: 'Quantifier Games', description: 'Play a sentence against the computer, and find out how many moves it takes to tell two worlds apart.', demoCount: 3 },
  { slug: 'natural-deduction', title: 'What a Proof Is', shortTitle: 'What a Proof Is', description: 'A proof assistant in the page: drag facts onto goals, let a prover help, and have every step checked twice.', demoCount: 3 },
  { slug: 'tableaux', title: 'Trees That Search for a Counterexample', shortTitle: 'Tableaux', description: 'Suppose the claim is false and follow every way that could happen. A tree with no way out is a proof.', demoCount: 3 },
  { slug: 'soundness-completeness', title: 'True and Provable', shortTitle: 'True and Provable', description: 'Watch the provable formulas catch up with the true ones, and build a world out of nothing but words.', demoCount: 3 },
  { slug: 'proofs-are-programs', title: 'Proofs Are Programs', shortTitle: 'Proofs as Programs', description: 'Type a program and read off the theorem it proves. Then run a proof and see what is left.', demoCount: 3 },
  { slug: 'modal-logic', title: 'Possible Worlds', shortTitle: 'Possible Worlds', description: 'Draw worlds and the links between them, and solve puzzles about what people know that others know.', demoCount: 3 },
  { slug: 'incompleteness', title: 'Gödel’s Incompleteness Theorems', shortTitle: 'Incompleteness', description: 'Turn formulas into numbers, meet a machine that cannot print every truth, and cut the heads off a hydra.', demoCount: 4 },
  { slug: 'building-godels-sentence', title: 'Building Gödel’s Sentence', shortTitle: 'Gödel’s Sentence', description: 'Make a sentence that talks about its own number, check the codes of proofs, and see where consistency is used.', demoCount: 3 },
  { slug: 'what-cannot-be-decided', title: 'What Cannot Be Decided', shortTitle: 'What Can’t Be Decided', description: 'Arithmetic with only addition is decided live. Then tiles and liars show where every method must stop.', demoCount: 3 },
  { slug: 'machines-that-prove', title: 'Machines That Prove', shortTitle: 'Machines That Prove', description: 'Run a resolution prover and an equality engine, and walk through the theorems that computers have proved or checked.', demoCount: 3 },
];

const navigation = lessonNavigation(LOGIC_PAGES);
export const getLogicPageInfo = navigation.getPageInfo;
export const getPreviousLogicPage = navigation.getPreviousPage;
export const getNextLogicPage = navigation.getNextPage;
