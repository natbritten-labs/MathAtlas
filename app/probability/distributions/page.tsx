'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DistributionExplorerDemo } from '@/components/Probability/Distributions/DistributionExplorerDemo';
import { DistributionRelationshipsDemo } from '@/components/Probability/Distributions/DistributionRelationshipsDemo';
import { SamplerDemo } from '@/components/Probability/Distributions/SamplerDemo';

export default function DistributionsPage() {
  return (
    <ProbabilityPageLayout slug="distributions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Probability Distributions
        </h2>
        <p className="text-foreground/80">
          A probability distribution is a map of how likely each outcome is. Reshape them, see how
          they connect, and sample from them until the true shape appears.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Distribution Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a distribution and drag its parameter sliders to shift, stretch, and reshape the
          PDF. Toggle the CDF overlay to see probabilities pile up from 0 to 1.
        </p>
        <DistributionExplorerDemo />
        <DeepDive title="Distribution Explorer" accentColor="amber">
          <p>
            A probability distribution describes how likely different outcomes are.
            The <strong>probability density function</strong> (PDF) gives the relative likelihood
            of each value, while the <strong>cumulative distribution function</strong> (CDF) gives
            the probability of being at or below a value. Every distribution is defined by a few
            parameters that control its shape, center, and spread.
          </p>
          <p>
            Choose a distribution and drag the parameter sliders to see how the PDF changes in
            real time. Toggle the CDF overlay to see cumulative probabilities. Notice how
            changing parameters shifts, stretches, or reshapes the distribution.
          </p>
          <p>
            <strong>Key insight:</strong> The total area under any PDF is exactly 1 -- it
            represents 100% of all possible outcomes. The CDF always starts at 0 and ends at 1,
            increasing monotonically. At any point x, CDF(x) = P(X &le; x).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Distribution Relationships
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over each node to see how one distribution grows out of another, from Bernoulli to
          Binomial to Normal.
        </p>
        <DistributionRelationshipsDemo />
        <DeepDive title="Distribution Relationships" accentColor="amber">
          <p>
            Distributions don&apos;t exist in isolation -- they form a rich web of connections.
            The Binomial arises from summing Bernoulli trials. As n grows, the Binomial
            converges to the Normal (Central Limit Theorem). The Gamma generalizes the
            Exponential. Hover over each node to explore these relationships.
          </p>
          <p>
            <strong>Key insight:</strong> Understanding how distributions relate to each other
            helps you choose the right model. For instance, if you&apos;re counting rare events,
            use Poisson; if modeling wait times, use Exponential; if summing many small effects,
            the result is approximately Normal.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Random Sampler
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a distribution and draw samples. Try just 10 from the bimodal, then 10,000, and watch
          the histogram settle onto the smooth curve.
        </p>
        <SamplerDemo />
        <DeepDive title="Random Sampler" accentColor="amber">
          <p>
            Draw random samples from any distribution and watch the empirical histogram take
            shape. With few samples, the histogram is noisy and irregular. As you add more
            samples, it converges to the smooth theoretical PDF -- a visual proof of the law
            of large numbers at work.
          </p>
          <p>
            <strong>Key insight:</strong> Try drawing just 10 samples from the bimodal
            distribution -- you might not even see two modes. With 10,000 samples, the two
            peaks become unmistakable. This illustrates why sample size matters for statistical
            inference.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>PDF and CDF</strong> -- same information, one as likelihood and one as running
            total.
          </li>
          <li>
            <strong>Parameters control shape</strong> -- they set the center, the spread, and the
            asymmetry.
          </li>
          <li>
            <strong>Distributions are connected</strong> -- most are special cases or limits of
            broader families.
          </li>
          <li>
            <strong>Empirical converges to theoretical</strong> -- enough samples reproduce the true
            PDF.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
