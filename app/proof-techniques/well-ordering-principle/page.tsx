'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { WellOrderingVisualDemo } from '@/components/ProofTechniques/WellOrderingPrinciple/WellOrderingVisualDemo';
import { MinimumCounterexampleDemo } from '@/components/ProofTechniques/WellOrderingPrinciple/MinimumCounterexampleDemo';
import { WOPvsInductionDemo } from '@/components/ProofTechniques/WellOrderingPrinciple/WOPvsInductionDemo';

export default function WellOrderingPrinciplePage() {
  return (
    <ProofTechniquesPageLayout slug="well-ordering-principle">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Well-Ordering Principle
        </h2>
        <p className="text-foreground/80">
          Every non-empty set of positive integers has a smallest element. That obvious-sounding
          fact powers proof by minimum counterexample.
        </p>
      </section>

      {/* Demo 1: Well-Ordering Visualization */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Well-Ordering Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset or add your own numbers, then press Find Minimum. However you build the
          set, a smallest element turns up.
        </p>
        <WellOrderingVisualDemo />
        <DeepDive title="Well-Ordering Principle" accentColor="teal">
          <p>
            The <strong>Well-Ordering Principle (WOP)</strong> states that every non-empty set
            of positive integers has a smallest element. This seemingly obvious fact is
            logically equivalent to mathematical induction and provides the foundation for
            &quot;proof by minimum counterexample.&quot;
          </p>
          <p>
            The technique: assume a counterexample exists, take the smallest one, then use
            its minimality to derive a contradiction. WOP is especially useful when
            induction&apos;s P(k) &rarr; P(k+1) step feels awkward.
          </p>
          <p>
            <strong>Key insight:</strong> WOP holds for positive integers but fails for
            rationals and reals. The set {'{'}1/n : n &ge; 1{'}'} has no minimum -- you can
            always find a smaller element by choosing larger n.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Minimum Counterexample Proofs */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Minimum Counterexample
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a statement and press Next Step: assume it fails, take the smallest
          counterexample m, and show m can&rsquo;t fail after all.
        </p>
        <MinimumCounterexampleDemo />
        <DeepDive title="Minimum Counterexample" accentColor="teal">
          <p>
            Walk through a proof by minimum counterexample. Assume the statement fails,
            let m be the smallest counterexample, then show m cannot actually fail --
            contradiction.
          </p>
          <p>
            <strong>Key insight:</strong> The power of minimality is that everything below m
            satisfies the statement. This gives you a wealth of known-true facts to work
            with when analyzing m itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: WOP vs Induction Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          WOP vs Induction
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the induction and WOP proofs side by side, then try the quiz and pick which
          approach fits each statement.
        </p>
        <WOPvsInductionDemo />
        <DeepDive title="WOP vs Induction" accentColor="teal">
          <p>
            See the same theorem proved both by induction and by WOP side-by-side.
            The two approaches are logically equivalent -- proving one proves the other.
          </p>
          <p>
            <strong>Key insight:</strong> WOP and induction are two sides of the same coin.
            WOP says &quot;a non-empty set has a minimum&quot;; induction says &quot;if a
            set contains 1 and is closed under successor, it contains every positive integer.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Well-Ordering Principle</strong> -- every non-empty subset of the positive integers has a smallest element
          </li>
          <li>
            <strong>Minimum counterexample</strong> -- assume failure, take the smallest failing case, derive a contradiction
          </li>
          <li>
            <strong>Equivalent to induction</strong> -- WOP and induction are logically interchangeable
          </li>
          <li>
            <strong>Only for well-ordered sets</strong> -- works for natural numbers, fails for rationals and reals
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
