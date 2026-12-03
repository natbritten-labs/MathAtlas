'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  PointwiseConvergenceDemo,
  UniformConvergenceDemo,
  LimitPreservationDemo,
  WeierstrassMTestDemo,
  InterchangeLimitsDemo,
} from '@/components/RealAnalysis/function-sequences';

export default function FunctionSequencesPage() {
  return (
    <RealAnalysisPageLayout slug="function-sequences">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          When Limits and Operations Commute
        </h2>
        <p className="text-foreground/80">
          A sequence of functions can converge one point at a time or all at once. The
          difference decides whether continuity and integrals survive the limit.
        </p>
      </section>

      {/* Demo 1: Pointwise Convergence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pointwise Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a sequence, press Play to raise n, and move x. The N needed for a given
          epsilon changes from point to point.
        </p>
        <PointwiseConvergenceDemo />
        <DeepDive title="Pointwise Convergence" accentColor="emerald">
          <p>
            A sequence f<sub>n</sub> converges pointwise to f if for each fixed x, the sequence of numbers
            f<sub>n</sub>(x) converges to f(x). The rate can vary dramatically across different points.
          </p>
          <p>
            <strong>Key insight:</strong> Pointwise convergence only requires convergence at each
            individual point &mdash; the speed of convergence can vary wildly from point to point.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Uniform Convergence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Uniform Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a sequence, turn on the &epsilon;-band, and raise n. Uniform convergence
          means the whole graph eventually fits inside the band.
        </p>
        <UniformConvergenceDemo />
        <DeepDive title="Uniform Convergence" accentColor="emerald">
          <p>
            Uniform convergence requires a single N that works for all points simultaneously.
            The entire graph of f<sub>n</sub> must eventually fit inside an &epsilon;-tube around the limit function.
          </p>
          <p>
            <strong>Key insight:</strong> Uniform convergence means sup|f<sub>n</sub>(x) - f(x)| &rarr; 0,
            controlling the worst-case error across the entire domain simultaneously.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Preserving Continuity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Does the Limit Preserve Continuity?
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise n with the limit function showing. Compare x<sup>n</sup> on [0,1], whose
          limit breaks apart, with sequences whose limits stay continuous.
        </p>
        <LimitPreservationDemo />
        <DeepDive title="Does the Limit Preserve Continuity?" accentColor="emerald">
          <p>
            Uniform convergence preserves continuity: if each f<sub>n</sub> is continuous and f<sub>n</sub> &rarr; f uniformly,
            then f is continuous. Pointwise convergence does NOT guarantee this.
          </p>
          <p>
            <strong>Key insight:</strong> The uniform limit of continuous functions is continuous,
            but a pointwise limit of continuous functions can be discontinuous.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Weierstrass M-Test */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Weierstrass M-Test
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a series and add terms. Each term stays under its bound M<sub>n</sub>, and
          because &Sigma; M<sub>n</sub> converges, the partial sums settle uniformly.
        </p>
        <WeierstrassMTestDemo />
        <DeepDive title="The Weierstrass M-Test" accentColor="emerald">
          <p>
            A powerful tool for proving uniform convergence of series. If |a<sub>n</sub>(x)| &le; M<sub>n</sub> for all x
            and &Sigma; M<sub>n</sub> converges, then &Sigma; a<sub>n</sub>(x) converges uniformly.
          </p>
          <p>
            <strong>Key insight:</strong> The M-test reduces uniform convergence of a function
            series to convergence of a numeric series by bounding each term independently of x.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Interchanging Limits and Integrals */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interchanging Limits and Integrals
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an example and raise n, comparing the integral of f<sub>n</sub> with the
          integral of the limit. Sometimes they agree; sometimes they never do.
        </p>
        <InterchangeLimitsDemo />
        <DeepDive title="Interchanging Limits and Integrals" accentColor="emerald">
          <p>
            When can we swap the order of limit and integral? Uniform convergence guarantees
            lim &int;f<sub>n</sub> = &int; lim f<sub>n</sub>, but pointwise convergence can fail spectacularly.
          </p>
          <p>
            <strong>Key insight:</strong> Uniform convergence on a bounded interval lets you
            pass the limit under the integral sign, but mere pointwise convergence does not.
          </p>
          <p>
            <strong>Differentiation interchange</strong> &mdash; requires f<sub>n</sub>&apos; &rarr; g
            uniformly and pointwise convergence at a single point to conclude (lim f<sub>n</sub>)&apos; = g
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A uniform limit of continuous functions is continuous.</li>
          <li>Uniform convergence lets the limit pass under the integral sign.</li>
          <li>The M-test proves uniform convergence by bounding each term.</li>
          <li>Swapping limits and derivatives needs the derivatives to converge uniformly.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
