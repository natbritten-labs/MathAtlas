import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DifferentialEntropyExplorer } from '@/components/InformationTheory/DifferentialEntropy/DifferentialEntropyExplorer';
import { MaxEntropyDistributions } from '@/components/InformationTheory/DifferentialEntropy/MaxEntropyDistributions';
import { GaussianMaxEntropyDemo } from '@/components/InformationTheory/DifferentialEntropy/GaussianMaxEntropyDemo';

export const metadata: Metadata = {
  title: 'Differential Entropy & Maximum Entropy | Information Theory | MathAtlas',
  description:
    'Continuous entropy h(X) = −∫ f log f dx, and why the Gaussian is the maximum-entropy distribution at fixed mean and variance.',
};

export default function DifferentialEntropyPage() {
  return (
    <InformationTheoryPageLayout slug="differential-entropy">
      <PageHeader title="Differential Entropy & Maximum Entropy" theme="amber">
        <p>
          Swap the sum in Shannon entropy for an integral and you get <strong>differential
          entropy</strong>, for continuous variables. It can go negative, and it explains why the
          Gaussian shows up everywhere.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="The Differential Entropy Explorer"
          description="Pick a distribution, drag its parameters, and switch between bits and nats. Shrink a Gaussian's σ below about 0.24 and the readout turns red: differential entropy can go negative."
          theme="amber"
        />
        <DifferentialEntropyExplorer />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Shannon&apos;s entropy was defined for discrete random variables. To
            push the same idea into the continuous world we replace the sum with
            an integral and arrive at <strong>differential entropy</strong>: for
            a random variable X with density f(x),
            h(X) = −∫ f(x) log f(x) dx. The shape of the formula is identical to
            its discrete cousin, but its behaviour is meaningfully different — h
            can be <em>negative</em>, and its value depends on the units you
            measure x in.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Probability density f(x):</strong> a non-negative
              function on the real line whose integral is 1. The continuous
              analogue of a probability mass function.
            </li>
            <li>
              <strong>Differential entropy h(X) = −∫ f log f dx:</strong> the
              expected value of −log f(X). It can be negative — for example, a
              very narrow Gaussian has h(X) &lt; 0 — because f(x) can exceed 1
              in places.
            </li>
            <li>
              <strong>Closed-form values:</strong> h<sub>uniform</sub> = log(b − a),
              h<sub>exp</sub> = 1 − ln λ in nats, h<sub>Gaussian</sub> = ½ log(2π e σ²),
              h<sub>Laplace</sub> = 1 + ln(2b) in nats. These are easy to remember and
              cover most of practice.
            </li>
            <li>
              <strong>Coordinate dependence:</strong> if Y = c X then h(Y) =
              h(X) + log |c|. So differential entropy depends on the units of
              measurement — meters versus millimeters changes h by log 1000.
              This is the price you pay for replacing a sum by an integral.
            </li>
            <li>
              <strong>Why it still matters:</strong> differential entropy
              appears everywhere downstream — in mutual information for
              continuous variables, in the channel capacity of the additive
              white Gaussian noise channel, and in the entropy power
              inequality.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="The Three Canonical Max-Entropy Distributions"
          description="Adjust each constraint and watch its maximum-entropy density change: uniform for bounded support, exponential for a fixed positive mean, Gaussian for a fixed mean and variance."
          theme="amber"
        />
        <MaxEntropyDistributions />
        <DeepDive title="The maximum-entropy principle" accentColor="amber">
          <p>
            Differential entropy gets interesting through the{' '}
            <strong>maximum-entropy principle</strong>. Among all densities
            satisfying a given set of constraints, the one that maximizes h(X)
            is, in a precise sense, the &quot;least biased&quot; choice — it
            assumes nothing beyond the constraints themselves. Three classic
            results follow: the uniform distribution is max-entropy on a bounded
            interval, the exponential is max-entropy on the positive reals at a
            fixed mean, and the Gaussian is max-entropy on the whole real line
            at a fixed mean and variance. That last result is one of the deepest
            reasons Gaussians appear everywhere — in measurement noise, in
            statistical models, in the central limit theorem, in physics.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Maximum-entropy principle:</strong> subject to a set of
              moment constraints, the density that maximizes h(X) is uniquely
              determined and has the form f(x) ∝ exp(λ₀ + Σᵢ λᵢ Tᵢ(x)) — an
              exponential family with one Lagrange multiplier per constraint.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Why the Gaussian Wins"
          description="A Gaussian, a Laplace, and a uniform, all with mean 0 and variance 1: the Gaussian has the highest h. Drag the morph slider toward Laplace and watch h drop."
          theme="amber"
        />
        <GaussianMaxEntropyDemo />
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Differential entropy h(X) = −∫ f log f dx is entropy for continuous variables.</li>
          <li>Unlike discrete entropy, h(X) can be negative and depends on the units of x.</li>
          <li>Maximum entropy picks the least biased density that meets the constraints.</li>
          <li>At a fixed mean and variance, the Gaussian has the most entropy.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
