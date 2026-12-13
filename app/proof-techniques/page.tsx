import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ProofTechniquesIcon } from '@/components/shared/ModuleIcons';
import { PROOF_TECHNIQUES_PAGES } from '@/lib/proof-techniques-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Proof Techniques | MathAtlas',
  description:
    'How to prove things, practised by hand: patterns that lie, statements and quantifiers, direct proof, contrapositive, contradiction, cases, induction, well-ordering and descent, pigeonhole, counting two ways, invariants, existence proofs, diagonal arguments, broken proofs, and proofs checked by computer.',
  keywords: [
    'proof techniques',
    'how to write a proof',
    'mathematical proof',
    'direct proof',
    'proof by contrapositive',
    'proof by contradiction',
    'proof by cases',
    'mathematical induction',
    'strong induction',
    'structural induction',
    'well-ordering principle',
    'infinite descent',
    'pigeonhole principle',
    'Erdős–Szekeres theorem',
    'double counting',
    'bijective proof',
    'invariants',
    'Ramsey numbers',
    'probabilistic method',
    'Cantor’s diagonal argument',
    'halting problem',
    'quantifiers',
    'Pólya conjecture',
    'proof assistant',
  ],
  ...moduleShareMetadata('proof-techniques'),
};

export default function ProofTechniquesOverview() {
  return (
    <ModuleOverviewLayout
      name="Proof Techniques"
      route="/proof-techniques"
      accentColor="teal"
      icon={<ProofTechniquesIcon size={64} />}
      pages={PROOF_TECHNIQUES_PAGES}
    >
      <p className="text-lg text-foreground/80">
        A proof is an argument that leaves no room for a counterexample. Euclid’s <em>Elements</em> set the pattern around 300 BCE, and the techniques have
        been refined ever since: induction by Maurolico and Pascal, infinite descent by Fermat, the pigeonhole principle in Dirichlet’s hands, the diagonal argument by
        Cantor, and, from 1976, proofs that need a computer to check their cases. This module teaches you to write proofs, not only to recognise their names.
        Across <strong>{demoCount(getModule('proof-techniques'))} interactive demonstrations</strong> you test conjectures until they break, compose and negate
        statements, build proofs whose every step is checked, run descents and factorisations on your own numbers, tile boards, colour graphs, edit
        Cantor’s list, find the broken line in famous false proofs, and watch a proof checker accept or reject an argument.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for formal proof systems and Gödel’s theorems,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for the sets, functions and cardinalities most proofs are about,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for primes, divisibility and congruences,{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting arguments in depth,{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the handshake lemma and its relatives,{' '}
        <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for the order that pigeonhole forces,{' '}
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for the first major proof checked by computer,{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for ε–δ proofs,{' '}
        <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for Dirichlet’s theorem and its successors,{' '}
        <ModuleLink href="/geometry">Geometry and Trigonometry</ModuleLink> for Euclid’s own proofs,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> and{' '}
        <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for what diagonal arguments can and cannot reach,{' '}
        <ModuleLink href="/model-theory">Model Theory</ModuleLink> for truth in a structure, and{' '}
        <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for proofs as programs in a proof assistant.
      </p>
    </ModuleOverviewLayout>
  );
}
