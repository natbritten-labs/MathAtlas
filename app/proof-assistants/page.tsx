import type { Metadata } from 'next';
import { ProofAssistantsRoom } from '@/components/ProofAssistants/Room/ProofAssistantsRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ProofAssistantsIcon } from '@/components/shared/ModuleIcons';
import { demoCount, getModule } from '@/lib/modules';
import { PROOF_ASSISTANTS_PAGES } from '@/lib/proof-assistants-config';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('proof-assistants'),
  description:
    'How a computer checks a proof, hands on. Write proofs that are checked as you type, prove by moves, break a kernel one rule at a time, and explore Mathlib.',
  keywords: [
    'proof assistant',
    'interactive theorem prover',
    'formal proof',
    'Lean',
    'Lean 4',
    'Mathlib',
    'Rocq',
    'Coq',
    'Isabelle',
    'HOL Light',
    'Agda',
    'Mizar',
    'Automath',
    'propositions as types',
    'Curry–Howard correspondence',
    'dependent types',
    'inductive types',
    'tactics',
    'kernel',
    'de Bruijn criterion',
    'Girard’s paradox',
    'propext',
    'Classical.choice',
    'axioms of Lean',
    'soundness bug',
    'nanoda',
    'lean4lean',
    'AI theorem proving',
    'autoformalization',
  ],
  ...moduleShareMetadata('proof-assistants'),
};

export default function ProofAssistantsOverview() {
  return (
    <ModuleOverviewLayout
      name="Proof Assistants"
      route="/proof-assistants"
      accentColor="violet"
      icon={<ProofAssistantsIcon size={64} />}
      pages={PROOF_ASSISTANTS_PAGES}
      room={<ProofAssistantsRoom />}
    >
      <p className="text-lg text-foreground/80">
        “A computer has checked it.” What does that mean, and how far should it convince you? A proof assistant is a program in which a proof is written out so exactly that a small checker can follow every step. Lean, Rocq and Isabelle are the best known. This module has a working checker of its own, small enough to read, and it is plainly not Lean. Across <strong>{demoCount(getModule('proof-assistants'))} interactive demonstrations</strong> you can write proofs and have them checked as you type, prove statements move by move, switch off the checker’s safeguards until 0 equals 1, look over the map of a library with thousands of files, and see what was checked in the giant proofs of 2026, and what was not.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for the rules of reasoning and what they cannot reach,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for finding proofs yourself,{' '}
        <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for types read as spaces,{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what programs cannot decide,{' '}
        <ModuleLink href="/category-theory">Category Theory</ModuleLink> for products and functions seen from outside,{' '}
        <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> for a famous proof checked twice, and{' '}
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for the first great proof by computer.
      </p>
    </ModuleOverviewLayout>
  );
}
