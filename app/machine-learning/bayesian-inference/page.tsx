import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BetaBinomialUpdater } from '@/components/MachineLearning/Bayesian/BetaBinomialUpdater';
import { GaussianPosteriorDemo } from '@/components/MachineLearning/Bayesian/GaussianPosteriorDemo';
import { MAPvsMLE } from '@/components/MachineLearning/Bayesian/MAPvsMLE';

export const metadata: Metadata = {
  title: 'Bayesian Inference | Machine Learning | MathAtlas',
  description:
    "Bayes' rule turns prior beliefs and observed data into a posterior. Watch conjugate priors update in real time and see why ridge regression is MAP with a Gaussian prior.",
};

export default function BayesianInferencePage() {
  return (
    <MachineLearningPageLayout slug="bayesian-inference">
      <PageHeader title="Bayesian Inference" theme="teal">
        <p>
          Start with a belief, look at the data, and update. Bayes&apos; rule says exactly how:
          the posterior is the likelihood times the prior, renormalized.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Beta–Binomial Updater"
          description="Set a prior and add coin flips. Each head adds one to α and each tail one to β; watch the posterior tighten as the data washes the prior out."
          theme="teal"
        />
        <BetaBinomialUpdater />
        <DeepDive title="Prior, likelihood, posterior" accentColor="emerald">
          <p>
            Bayesian inference treats unknown parameters as random variables and uses
            probability to encode what you believe about them. Start with a{' '}
            <strong>prior</strong> P(θ) — your beliefs before seeing data. Observe data D, and
            compute the <strong>likelihood</strong> P(D | θ) — how plausible the data is for
            each θ. Bayes&apos; rule combines them into the <strong>posterior</strong>:
          </p>
          <p className="font-mono text-center">
            P(θ | D) = P(D | θ) · P(θ) / P(D)
          </p>
          <p>
            The denominator P(D) — the <em>evidence</em> — just normalizes things; the shape of
            the posterior is set by the numerator. For a handful of special prior–likelihood
            pairs called <strong>conjugate</strong> families, the posterior lives in the same
            family as the prior, and the update is a one-line formula. The two demos below show
            the two classic cases: Beta–Binomial for proportions, and Normal–Normal for an
            unknown mean. The third demo shows that a familiar workhorse — ridge regression —
            is just a MAP estimate in disguise.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Prior P(θ):</strong> a probability distribution over the parameter
              space, encoding what you believe before seeing data. A flat prior says you
              know nothing; a sharp prior encodes a confident guess.
            </li>
            <li>
              <strong>Likelihood P(D | θ):</strong> the probability the model assigns to the
              observed data, viewed as a function of θ with D fixed. Not a probability over
              θ — that&apos;s what makes the posterior different.
            </li>
            <li>
              <strong>Posterior P(θ | D):</strong> the prior reweighted by the likelihood
              and renormalized. It is the answer to &ldquo;given what I&apos;ve seen, what
              should I now believe?&rdquo;
            </li>
            <li>
              <strong>Conjugate prior:</strong> a prior that, paired with a particular
              likelihood, yields a posterior in the same family. Beta is conjugate to
              Binomial; Normal (over μ) is conjugate to Normal (over data with known
              variance). Conjugacy keeps the math closed-form.
            </li>
            <li>As data accumulates, the posterior concentrates and the prior&apos;s influence dwindles — Bayesian and frequentist estimates agree in the limit.</li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Gaussian Posterior over the Mean"
          description="Click the strip to add observations and watch the posterior over μ narrow. Its precision is the prior precision plus n times the data precision."
          theme="teal"
        />
        <GaussianPosteriorDemo />
      </section>

      <section className="mt-12">
        <SectionHeader
          title="MAP vs MLE — Ridge Regression as a Gaussian Prior"
          description="Slide λ to strengthen a Gaussian prior on the slope and watch the MAP line bend away from the MLE line. That MAP fit is ridge regression."
          theme="teal"
        />
        <MAPvsMLE />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>MAP estimate:</strong> argmax<sub>θ</sub> P(θ | D) — the posterior
              mode. With a flat prior, MAP equals MLE. With a Gaussian prior on linear
              regression coefficients, MAP equals ridge regression. Many regularizers are
              priors in disguise: L² penalty ↔ Gaussian prior, L¹ penalty ↔ Laplace prior.
            </li>
            <li>
              <strong>MLE estimate:</strong> argmax<sub>θ</sub> P(D | θ) — the parameter
              that makes the data most likely. It ignores the prior, so it overfits when
              data is scarce.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Bayes&apos; rule: posterior ∝ likelihood × prior.</li>
          <li>Conjugate priors keep the update in closed form.</li>
          <li>For Beta–Binomial, the update is literally α ← α + heads, β ← β + tails.</li>
          <li>Ridge regression is MAP estimation with a Gaussian prior.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
