'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TruthTableDemo } from '@/components/Logic/TruthTableDemo';
import { ConnectiveExplorerDemo } from '@/components/Logic/ConnectiveExplorerDemo';
import { EquivalenceCheckerDemo } from '@/components/Logic/EquivalenceCheckerDemo';

export default function PropositionalLogicPage() {
  return (
    <LogicPageLayout slug="propositional-logic">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Propositional Logic
        </h2>
        <p className="text-foreground/80">
          Every statement is either true or false, and a handful of connectives
          decide how those truth values combine. Pick formulas, flip inputs, and
          watch the truth tables fill in.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Truth Table Generator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and read its result column. All true means a
          <strong>tautology</strong>, all false a contradiction, and a mix a
          contingency.
        </p>
        <TruthTableDemo />
        <DeepDive title="Truth tables" accentColor="blue">
          <p>
            <strong>Propositional logic</strong> is the study of how truth values combine
            through logical connectives: AND, OR, NOT, IMPLIES, and IF-AND-ONLY-IF. Every
            compound proposition has a definite truth value determined entirely by the truth
            values of its atomic parts. This is the foundation of all formal reasoning.
          </p>
          <p>
            A <strong>truth table</strong> lists every possible combination of truth values
            for the variables and evaluates the formula for each. If the result column is all
            true, the formula is a <strong>tautology</strong>. If all false, a{' '}
            <strong>contradiction</strong>. Otherwise, it is a <strong>contingency</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> Truth tables provide a mechanical, foolproof method
            for determining validity. The cost is exponential: n variables require 2&#x207F; rows.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Connective Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the inputs on each card to toggle them. Watch IMPLIES closely: it
          is false only when the first input is true and the second is false.
        </p>
        <ConnectiveExplorerDemo />
        <DeepDive title="Material implication" accentColor="blue">
          <p>
            Each logical connective has a precise truth-functional definition. The most
            counterintuitive is <strong>material implication</strong> (&rarr;): &quot;if P
            then Q&quot; is false only when P is true and Q is false. A false premise implies
            anything. Toggle inputs to build intuition for each connective.
          </p>
          <p>
            <strong>Key insight:</strong> Material implication differs from everyday
            &quot;if-then&quot; because it has no causal requirement. &quot;If 2+2=5
            then the moon is made of cheese&quot; is logically true.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Logical Equivalence Checker
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose Formula A and Formula B and compare their columns row by row. If
          they match on every row, the two formulas are equivalent.
        </p>
        <EquivalenceCheckerDemo />
        <DeepDive title="Logical equivalence" accentColor="blue">
          <p>
            Two formulas are <strong>logically equivalent</strong> if they have the same truth
            value under every assignment. For example, p &rarr; q is equivalent to &not;p &or; q.
            Compare truth tables column by column to verify equivalences or find counterexamples.
          </p>
          <p>
            <strong>Key insight:</strong> De Morgan&apos;s laws, double negation, and
            implication elimination are among the most important equivalences. They form
            the basis for converting formulas into normal forms.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Propositional logic is truth-functional: the truth value of a compound depends only on the truth values of its parts.</li>
          <li>Truth tables mechanically determine tautologies, contradictions, and contingencies.</li>
          <li>Material implication is true whenever the premise is false -- this is the hardest connective to internalize.</li>
          <li>Logical equivalence means identical truth tables; it is the foundation of formula simplification.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
