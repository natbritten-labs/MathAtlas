'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SyntaxSemanticsDemo } from '@/components/Logic/SyntaxSemanticsDemo';
import { CompletenessExplorerDemo } from '@/components/Logic/CompletenessExplorerDemo';
import { ModelsTheoriesDemo } from '@/components/Logic/ModelsTheoriesDemo';

export default function SoundnessCompletenessPage() {
  return (
    <LogicPageLayout slug="soundness-completeness">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Soundness and Completeness</h2>
        <p className="text-foreground/80">
          Proofs push symbols around; truth tables check meaning. These two very
          different methods always agree, and this lesson shows what that
          guarantee says.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Syntax vs Semantics</h2>
        <p className="text-foreground/80 mb-4">
          Pick a tautology and compare the two sides: a proof tree derives it, and
          a truth table shows it true on every row.
        </p>
        <SyntaxSemanticsDemo />
        <DeepDive title="Two roads to the same answer" accentColor="blue">
          <p>
            Logic has two faces: <strong>syntax</strong> (formal proofs, derivation rules) and{' '}
            <strong>semantics</strong> (truth, models, satisfaction). The fundamental question
            is whether they agree. <strong>Soundness</strong> says every provable formula is
            true. <strong>Completeness</strong> says every true formula is provable. Together,
            they tell us that the proof system perfectly captures logical truth.
          </p>
          <p>
            For a propositional tautology, the syntactic proof (a derivation tree) and the
            semantic verification (a truth table with all T) are two completely different
            processes that reach the same conclusion. This coincidence is not an accident --
            it is the content of the soundness and completeness theorems.
          </p>
          <p>
            <strong>Key insight:</strong> Soundness (⊢ &phi; implies ⊨ &phi;) is
            usually easy to prove: check each rule preserves truth. Completeness
            (⊨ &phi; implies ⊢ &phi;) is deep: it says the rules are powerful
            enough to capture all semantic truths.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Completeness Explorer</h2>
        <p className="text-foreground/80 mb-4">
          Click any of the 16 two-variable truth functions to see whether it is a
          tautology, a contradiction, or a contingency. Every tautology has a
          formal proof.
        </p>
        <CompletenessExplorerDemo />
        <DeepDive title="All sixteen truth functions" accentColor="blue">
          <p>
            For propositional logic with two variables, there are 16 possible truth functions.
            Some are tautologies, some contradictions, and most are contingencies. The completeness
            theorem guarantees that every tautology among them has a formal proof. Explore all 16
            and verify the correspondence.
          </p>
          <p>
            <strong>Key insight:</strong> Godel proved completeness for first-order logic in
            1929: every first-order sentence true in all models is provable. This is one of
            the crowning achievements of mathematical logic.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Models and Theories</h2>
        <p className="text-foreground/80 mb-4">
          Choose an axiom system and click the candidate structures to see which
          ones satisfy every axiom.
        </p>
        <ModelsTheoriesDemo />
        <DeepDive title="Models and theories" accentColor="blue">
          <p>
            A <strong>model</strong> of a set of axioms is a structure that satisfies all of them.
            A <strong>theory</strong> is the set of all sentences true in every model of the axioms.
            Model theory studies the interplay between axiom systems and the structures they describe.
            This is the gateway to the Model Theory module.
          </p>
          <p>
            <strong>Key insight:</strong> The same axioms can have very different models.
            The group axioms describe everything from Z/2Z to the monster group. Understanding
            what axioms can and cannot pin down is the heart of model theory.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Soundness: provability implies truth. Completeness: truth implies provability.</li>
          <li>For propositional and first-order logic, proof systems are both sound and complete.</li>
          <li>Models are structures satisfying axioms; theories are what axioms force to be true.</li>
          <li>The completeness theorem bridges the syntactic and semantic worlds of logic.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
