'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormulaEvaluator } from '@/components/ModelTheory/SatisfactionAndTruth/FormulaEvaluator';
import { ModelChecker } from '@/components/ModelTheory/SatisfactionAndTruth/ModelChecker';
import { QuantifierGame } from '@/components/ModelTheory/SatisfactionAndTruth/QuantifierGame';

export default function SatisfactionAndTruthPage() {
  return (
    <ModelTheoryPageLayout slug="satisfaction-and-truth">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Satisfaction and Truth
        </h2>
        <p className="text-foreground/80">
          When is a formula true in a structure? Tarski&apos;s answer is a recipe you can run by
          hand, and these demos run it in front of you, then turn it into a game.
        </p>
      </section>

      {/* Demo 1: Formula Evaluator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Step-by-Step Formula Evaluation
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a structure and a formula, then step through the evaluation tree. Watch the green
          and red truth values climb from the atomic formulas at the leaves up to the root.
        </p>
        <FormulaEvaluator />
        <DeepDive title="Satisfaction and Truth" accentColor="emerald">
          <p>
            Alfred Tarski&apos;s definition of truth is one of the great achievements of
            20th-century logic. It answers a deceptively simple question: <strong>what does it
            mean for a formula to be true in a structure?</strong> The notation
            M ⊧ &phi;[a] says that structure M <em>satisfies</em> formula &phi; under
            assignment a, and this relation is defined by recursion on the complexity of &phi;.
          </p>
          <p>
            Atomic formulas are checked directly against the interpretation of relation and
            function symbols. Negation &not; flips the truth value, conjunction &and; and
            disjunction &or; combine truth values in the expected way. The universal
            quantifier &forall;x requires truth for <em>every</em> element of the domain,
            while the existential quantifier &exist;x requires at least one <em>witness</em>.
            A structure that makes a sentence true is called a <strong>model</strong> of that sentence.
          </p>
          <p>
            <strong>Key insight:</strong> Truth in a structure is not a matter of opinion
            or interpretation -- it is determined mechanically by Tarski&apos;s recursion.
            Each quantifier &forall;x or &exist;x checks <em>every</em> element or
            finds <em>one</em> witness, and the truth of the whole formula is built up
            from these atomic checks.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Model Checker */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Which Structures Are Models?
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a sentence and see which of the five structures satisfy it. A green checkmark marks
          a model; a red X marks a structure where the sentence fails.
        </p>
        <ModelChecker />
        <DeepDive title="Which Structures Are Models?" accentColor="emerald">
          <p>
            <strong>Key insight:</strong> A single sentence can carve the universe of
            structures into two classes: its <em>models</em> (where it is true) and its
            <em> non-models</em> (where it is false). Model theory studies these classes
            and the structures that inhabit them.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quantifier Game */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Ehrenfeucht-Fra&iuml;ss&eacute; Game
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Start Game. Spoiler picks an element in one chain, and you, as Duplicator, answer
          with an element of the other. Keep the order between your picks matching in every round
          to win.
        </p>
        <QuantifierGame />
        <DeepDive title="The Ehrenfeucht-Fraïssé Game" accentColor="emerald">
          <p>
            The Ehrenfeucht-Fra&iuml;ss&eacute; game gives us a remarkable tool for understanding
            when two structures are indistinguishable by first-order sentences up to a given
            quantifier depth. Two structures satisfy the same sentences of quantifier rank k
            if and only if Duplicator can win the k-round EF game between them.
          </p>
          <p>
            <strong>Key insight:</strong> The EF game captures <em>elementary equivalence</em>
            at bounded quantifier depth. Two structures satisfy the same sentences of
            quantifier rank k if and only if Duplicator has a winning strategy in the
            k-round game. This game-theoretic characterization makes it possible to prove
            that certain properties cannot be expressed in first-order logic.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Truth in a structure is computed by recursion on the formula.</li>
          <li>A model of a sentence is a structure that makes it true.</li>
          <li>One sentence splits all structures into models and non-models.</li>
          <li>Duplicator wins the k-round EF game exactly when no rank-k sentence tells the structures apart.</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
