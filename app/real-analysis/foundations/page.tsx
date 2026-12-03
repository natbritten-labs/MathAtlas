'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  DedekindCutsDemo,
  CompletenessAxiomDemo,
  ArchimedeanPropertyDemo,
  DensityDemo,
  NestedIntervalsDemo,
} from '@/components/RealAnalysis/foundations';

export default function FoundationsPage() {
  return (
    <RealAnalysisPageLayout slug="foundations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Building the Real Numbers
        </h2>
        <p className="text-foreground/80">
          The rational numbers are full of holes. Play with the demos below to see how the
          real numbers fill them, and why that one property, completeness, makes calculus
          work.
        </p>
      </section>

      {/* Demo 1: Dedekind Cuts */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dedekind Cuts
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a cut and zoom in: the rationals crowd up to the gap from both sides, but
          neither side ever reaches it. Raise the max denominator to pack them closer.
        </p>
        <DedekindCutsDemo />
        <DeepDive title="Dedekind Cuts" accentColor="emerald">
          <p>
            One way to rigorously construct the real numbers is through Dedekind cuts: partitions
            of the rationals that define the &quot;gaps&quot; where irrational numbers live.
          </p>
          <p>
            <strong>Key insight:</strong> Every real number corresponds to a unique cut of the
            rationals. Irrational numbers are precisely the cuts where the lower set has no
            greatest element and the upper set has no least element.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Completeness Axiom */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Completeness Axiom
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a bounded set and add elements to watch them crowd toward the least upper
          bound. Turn on the other upper bounds to see that the supremum is the smallest
          of them.
        </p>
        <CompletenessAxiomDemo />
        <DeepDive title="The Completeness Axiom" accentColor="emerald">
          <p>
            The defining property of real numbers: every non-empty set bounded above has a least
            upper bound (supremum). This property fails for the rationals!
          </p>
          <p>
            <strong>Key insight:</strong> Completeness is what makes calculus work. Without it,
            limits, derivatives, and integrals would not behave as expected -- sequences could
            &quot;converge&quot; to gaps that don&apos;t exist.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Archimedean Property */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Archimedean Property
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide x as high as you like and watch a natural number N always land past it.
        </p>
        <ArchimedeanPropertyDemo />
        <DeepDive title="The Archimedean Property" accentColor="emerald">
          <p>
            For every real number x, there exists a natural number N greater than x. This seemingly
            obvious fact is a consequence of completeness and rules out infinitesimal elements.
          </p>
          <p>
            <strong>Key insight:</strong> The Archimedean property guarantees that for any positive
            ε, there exists N with 1/N {'<'} epsilon -- the foundation of all epsilon-N arguments.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Density */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Density of Rationals and Irrationals
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the bounds a and b, or press Random Interval, then zoom in. However close
          the bounds are, a rational and an irrational turn up between them.
        </p>
        <DensityDemo />
        <DeepDive title="Density of Rationals and Irrationals" accentColor="emerald">
          <p>
            Between any two distinct real numbers, there exists both a rational and an irrational
            number. Both sets are dense in R, yet they have profoundly different cardinalities.
          </p>
          <p>
            <strong>Key insight:</strong> Density means neither Q nor its complement contains any
            interval, yet together they fill R completely. The rationals are countable while the
            irrationals are uncountable.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Nested Interval Property */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Nested Interval Property
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose bisection to &radic;2 or a centered sequence and press Animate. Watch the
          intervals shrink until a single point is left.
        </p>
        <NestedIntervalsDemo />
        <DeepDive title="The Nested Interval Property" accentColor="emerald">
          <p>
            A sequence of nested closed intervals with lengths approaching zero contains exactly
            one point. This property is equivalent to completeness and powers the bisection arguments
            used throughout analysis.
          </p>
          <p>
            <strong>Key insight:</strong> Nested intervals provide an alternative characterization
            of completeness, directly powering proofs of the Bolzano-Weierstrass theorem and the
            Intermediate Value Theorem.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Completeness: every nonempty set bounded above has a least upper bound.</li>
          <li>Natural numbers are unbounded, so 1/N drops below any positive ε.</li>
          <li>Rationals and irrationals both sit between any two real numbers.</li>
          <li>Nested closed intervals shrinking to zero trap exactly one point.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
