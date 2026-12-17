import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TheoryOfComputationIcon } from '@/components/shared/ModuleIcons';
import { THEORY_OF_COMPUTATION_PAGES } from '@/lib/theory-of-computation-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Theory of Computation | MathAtlas',
  description:
    'What can a machine compute at all? Build finite automata and pushdown automata, step Turing machines, reduce lambda terms, run a universal machine, build the machine that defeats any halting checker, search undecidable puzzles, enumerate busy beavers, browse all 256 elementary cellular automata and bound Kolmogorov complexity by compression.',
  keywords: [
    'theory of computation',
    'computability',
    'Entscheidungsproblem',
    'finite automata',
    'DFA minimisation',
    'subset construction',
    'regular expressions',
    'Kleene’s theorem',
    'Thompson’s construction',
    'pumping lemma',
    'Myhill–Nerode theorem',
    'context-free grammars',
    'CYK parsing',
    'pushdown automata',
    'Chomsky hierarchy',
    'Turing machines',
    'Church–Turing thesis',
    'counter machines',
    'μ-recursive functions',
    'lambda calculus',
    'Church numerals',
    'Y combinator',
    'SKI combinators',
    'universal Turing machine',
    'halting problem',
    'Rice’s theorem',
    'Post correspondence problem',
    'Wang tiles',
    'Hilbert’s tenth problem',
    'busy beaver',
    'BB(5)',
    'Rule 110',
    'tag systems',
    'Kolmogorov complexity',
    'Chaitin’s Ω',
    'arithmetical hierarchy',
    'Turing degrees',
  ],
  ...moduleShareMetadata('theory-of-computation'),
};

export default function TheoryOfComputationOverview() {
  return (
    <ModuleOverviewLayout
      name="Theory of Computation"
      route="/theory-of-computation"
      accentColor="teal"
      icon={<TheoryOfComputationIcon size={64} />}
      pages={THEORY_OF_COMPUTATION_PAGES}
    >
      <p className="text-lg text-foreground/80">
        In 1928 David Hilbert and Wilhelm Ackermann asked for a mechanical procedure that would decide whether any statement of logic is valid. To answer, Alonzo
        Church and Alan Turing had to say exactly what a mechanical procedure is, and in 1936 both showed that no such procedure exists. Their definitions turned out
        to agree with each other and with every model proposed since, and they mark the edge of what any computer can do. Here you build and run the machines
        yourself, across <strong>{demoCount(getModule('theory-of-computation'))} interactive demonstrations</strong>: finite automata and what finite memory cannot
        do, regular expressions both ways, grammars and stacks, Turing machines with editable rules, five models that compute the same functions, the lambda
        calculus, a universal machine, the diagonal that defeats any halting checker, Rice’s theorem, undecidable puzzles about dominoes, tiles and equations, busy
        beavers up to BB(5), cellular automata that compute, Kolmogorov complexity, and what lies beyond.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> and{' '}
        <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for what computation costs once you know it is possible,{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for how it is done well,{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for Gödel’s incompleteness theorems,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for countable and uncountable sets,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for diagonal arguments,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for Shannon’s entropy beside Kolmogorov’s,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for the Game of Life,{' '}
        <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for tiles that never repeat,{' '}
        <ModuleLink href="/group-theory">Group Theory</ModuleLink> for groups given by generators and relations,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for Diophantine equations, and{' '}
        <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink> for FRACTRAN and busy beaver cryptids.
      </p>
    </ModuleOverviewLayout>
  );
}
