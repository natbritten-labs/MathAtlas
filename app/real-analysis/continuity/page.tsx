'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  EpsilonDeltaDemo,
  DiscontinuityGallery,
  IntermediateValueTheorem,
  UniformContinuityDemo,
  ExtremeValueTheorem,
} from '@/components/RealAnalysis/continuity';

export default function ContinuityPage() {
  return (
    <RealAnalysisPageLayout slug="continuity">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Epsilon-Delta Definition
        </h2>
        <p className="text-foreground/80">
          A continuous function has no jumps: nudge the input a little and the output
          moves a little. These demos make that idea precise and show what it buys you.
        </p>
      </section>

      {/* Demo 1: Epsilon-Delta Definition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Epsilon-Delta Definition of Continuity
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and a point a, then shrink epsilon. Watch how small delta must
          get to keep the graph inside the band.
        </p>
        <EpsilonDeltaDemo />
        <DeepDive title="The Epsilon-Delta Definition of Continuity" accentColor="emerald">
          <p>
            Continuity captures the intuitive idea that a function has &quot;no jumps&quot; --
            small changes in input produce small changes in output. The rigorous
            <strong> epsilon-delta definition</strong> states: for every epsilon {'>'} 0,
            there exists δ {'>'} 0 such that |x - a| {'<'} δ implies |f(x) - f(a)| {'<'} epsilon.
          </p>
          <p>
            Explore the formal definition interactively. Adjust epsilon to see how delta must respond
            to keep the function values within the target band.
          </p>
          <p>
            <strong>Key insight:</strong> The order of quantifiers matters. &quot;For every
            ε there exists δ&quot; means the choice of δ can depend on ε
            (and on the point), but ε is chosen first by an adversary.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Types of Discontinuities */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Types of Discontinuities
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a removable, jump, infinite, or essential discontinuity, and turn on the
          limit lines to compare the left and right limits.
        </p>
        <DiscontinuityGallery />
        <DeepDive title="Types of Discontinuities" accentColor="emerald">
          <p>
            Not all discontinuities are created equal. Explore removable, jump, infinite,
            and essential discontinuities with visual examples. Understanding the classification
            helps determine which functions remain integrable.
          </p>
          <p>
            <strong>Key insight:</strong> Removable and jump discontinuities are &quot;tame&quot; --
            the function has well-defined one-sided limits. Essential discontinuities like sin(1/x)
            near zero are genuinely wild, with no limit at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Intermediate Value Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Intermediate Value Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a function and interval, then press Step or Play to run bisection. Each
          halving keeps the crossing point trapped.
        </p>
        <IntermediateValueTheorem />
        <DeepDive title="Intermediate Value Theorem" accentColor="emerald">
          <p>
            If a continuous function takes values f(a) and f(b) at the endpoints of an interval,
            it must take every value between them. Watch the bisection method find roots using this principle.
          </p>
          <p>
            <strong>Key insight:</strong> The IVT requires both continuity and completeness of
            the real numbers. It fails for continuous functions on the rationals, showing again
            that completeness is essential.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Uniform Continuity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Uniform vs Pointwise Continuity
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the sample point and watch δ change. Compare 1/x near 0, where δ
          collapses, with the functions on closed intervals, where one δ works
          everywhere.
        </p>
        <UniformContinuityDemo />
        <DeepDive title="Uniform vs Pointwise Continuity" accentColor="emerald">
          <p>
            Pointwise continuity allows delta to depend on the point x. Uniform continuity requires
            the same delta to work everywhere. Compare these concepts visually and see why
            uniform continuity is automatic on closed bounded intervals.
          </p>
          <p>
            <strong>Key insight:</strong> The Heine-Cantor theorem guarantees that every continuous
            function on a closed bounded interval is uniformly continuous. This upgrades pointwise
            control to global control, essential for proving integrability.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Extreme Value Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Extreme Value Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and drag the interval endpoints. The maximum and minimum are
          always reached somewhere in [a, b].
        </p>
        <ExtremeValueTheorem />
        <DeepDive title="Extreme Value Theorem" accentColor="emerald">
          <p>
            A continuous function on a closed bounded interval always attains its maximum
            and minimum values. Both closedness and boundedness of the interval are essential --
            removing either hypothesis allows the conclusion to fail.
          </p>
          <p>
            <strong>Key insight:</strong> The EVT follows from the Bolzano-Weierstrass theorem
            applied to a maximizing sequence. It guarantees that optimization problems on compact
            domains always have solutions.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>For every epsilon there is a delta: nearby inputs give nearby outputs.</li>
          <li>A continuous function on an interval hits every value in between.</li>
          <li>On a closed bounded interval, one delta works everywhere.</li>
          <li>On a closed bounded interval, a continuous function attains its max and min.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
