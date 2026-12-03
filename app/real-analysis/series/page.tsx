'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  PartialSumsVisualizer,
  GeometricSeriesExplorer,
  ConvergenceTestLab,
  HarmonicVsPSeries,
  ConditionalConvergenceDemo,
} from '@/components/RealAnalysis/series';

export default function SeriesPage() {
  return (
    <RealAnalysisPageLayout slug="series">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          When Can We Add Infinitely Many Numbers?
        </h2>
        <p className="text-foreground/80">
          Adding infinitely many numbers sometimes gives a finite answer and sometimes
          doesn&apos;t. Watch running totals settle or run away, and find out where the
          line falls.
        </p>
      </section>

      {/* Demo 1: Partial Sums Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Partial Sums: Building Infinite Sums Step by Step
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a series and press Play to add terms one at a time. Some running totals
          settle to a value; others grow without bound.
        </p>
        <PartialSumsVisualizer />
        <DeepDive title="Partial Sums: Building Infinite Sums Step by Step" accentColor="emerald">
          <p>
            A series converges if its partial sums Sn = a1 + a2 + ... + an approach a finite limit.
            Watch how different series behave -- some settle down to a value, others grow without bound.
          </p>
          <p>
            <strong>Key insight:</strong> A series is really a sequence of partial sums in disguise.
            All the tools from sequence convergence apply: a series converges if and only if its
            partial sums form a Cauchy sequence.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Geometric Series Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Geometric Series: The Fundamental Example
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the ratio r or try the presets. The sum settles when |r| {'<'} 1 and runs
          away otherwise.
        </p>
        <GeometricSeriesExplorer />
        <DeepDive title="Geometric Series: The Fundamental Example" accentColor="emerald">
          <p>
            The geometric series is the most important series in analysis. It converges if and only
            if |r| {'<'} 1, with a closed-form sum. Adjust the ratio to see the boundary between
            convergence and divergence.
          </p>
          <p>
            <strong>Key insight:</strong> The geometric series sum a/(1-r) for |r| {'<'} 1 is
            both a closed-form formula and a comparison benchmark. Many convergence proofs
            ultimately reduce to bounding a series by a geometric one.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Convergence Test Lab */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Convergence Test Laboratory
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a series and compare what the ratio, root, divergence, and alternating
          series tests say about it. Notice which test settles each case.
        </p>
        <ConvergenceTestLab />
        <DeepDive title="Convergence Test Laboratory" accentColor="emerald">
          <p>
            Different tests work best for different series. The ratio test excels with factorials,
            the root test with nth powers, while the divergence test quickly catches series that
            cannot possibly converge.
          </p>
          <p>
            <strong>Key insight:</strong> No single convergence test works for all series. The
            art of series analysis is choosing the right test -- ratio for factorials, root for
            exponentials, comparison for polynomial decay.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Harmonic vs p-Series */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The p-Series: A Critical Threshold
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide p and compare against the harmonic series. Above p = 1 the sum levels off;
          at p = 1 it keeps creeping upward.
        </p>
        <HarmonicVsPSeries />
        <DeepDive title="The p-Series: A Critical Threshold" accentColor="emerald">
          <p>
            The p-series converges if and only if p {'>'} 1. The borderline case p = 1 (harmonic series)
            diverges despite its terms going to zero -- a crucial example showing that terms going to
            zero is necessary but not sufficient for convergence.
          </p>
          <p>
            <strong>Key insight:</strong> The harmonic series diverges even though its terms
            approach zero. This is the classic example showing that the divergence test
            (terms not going to zero) catches failures, but passing it guarantees nothing.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Conditional Convergence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Riemann Rearrangement Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a target sum and press Play. The terms of the alternating harmonic
          series, reordered, close in on whatever value you picked.
        </p>
        <ConditionalConvergenceDemo />
        <DeepDive title="The Riemann Rearrangement Theorem" accentColor="emerald">
          <p>
            A conditionally convergent series can be rearranged to sum to any value! This stunning
            result shows why absolute convergence is so important -- absolutely convergent series
            always sum to the same value regardless of ordering.
          </p>
          <p>
            <strong>Key insight:</strong> Absolute convergence means the series of absolute values
            converges. Such series behave like finite sums -- rearrangement-invariant and safe to
            manipulate. Conditional convergence is fragile by comparison.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A series converges when its partial sums approach a finite limit.</li>
          <li>The geometric series converges exactly when |r| {'<'} 1.</li>
          <li>The p-series converges exactly when p {'>'} 1, so the harmonic series diverges.</li>
          <li>Only absolutely convergent series are safe to rearrange.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
