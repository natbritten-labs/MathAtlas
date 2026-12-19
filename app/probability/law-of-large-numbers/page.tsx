import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { WeakLawDemo } from '@/components/Probability/LawOfLargeNumbers/WeakLawDemo';
import { StrongLawDemo } from '@/components/Probability/LawOfLargeNumbers/StrongLawDemo';
import { WhenItFailsDemo } from '@/components/Probability/LawOfLargeNumbers/WhenItFailsDemo';

const LINK = 'text-module hover:underline';

export default function LawOfLargeNumbersPage() {
  return (
    <ProbabilityPageLayout slug="law-of-large-numbers">
      <PageHeader title="The Law of Large Numbers" theme="amber">
        <p>
          Flip a coin often enough and the share of heads settles near one half. This is the bridge between probability as a number and probability as a frequency, and
          it comes in two strengths. The weak law is about many people each flipping n times; the strong law is about one person flipping forever. Both need the average
          to exist in the first place, and for some distributions it does not.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Weak Law"
          theme="amber"
          description={
            <p>
              Three hundred simulated people each flip a coin 5,000 times. Choose a number of flips n and a band around p, and count how many people are outside it.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <WeakLawDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="weak law of large numbers" accent="amber">
          Let X₁, X₂, … be independent with the same distribution, mean μ and finite variance σ². Then for every ε &gt; 0, P(|X̄ₙ − μ| ≥ ε) → 0 as n → ∞, where X̄ₙ is
          the average of the first n.
        </Theorem>
        <Proof accent="amber">
          <p>
            The average X̄ₙ has mean μ and variance σ²/n, because independent variances add. Chebyshev&rsquo;s inequality gives P(|X̄ₙ − μ| ≥ ε) ≤ σ²/(nε²), which goes to
            0.
          </p>
        </Proof>
        <DeepDive title="Jacob Bernoulli’s golden theorem" accentColor="amber">
          <p>
            Jacob Bernoulli proved the first version, for repeated trials with a fixed chance of success, in <em>Ars Conjectandi</em>, published in 1713, eight years
            after his death. He called it his golden theorem and said it had taken him twenty years. His proof did not use Chebyshev&rsquo;s inequality, which came
            about 150 years later, and was much longer. The name &ldquo;law of large numbers&rdquo; is Poisson&rsquo;s, from 1835.
          </p>
          <p>
            The finite-variance assumption is for convenience. Aleksandr Khinchin showed in 1929 that the weak law holds whenever the mean exists.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Strong Law"
          theme="amber"
          description={
            <p>
              Now follow one sequence for a million draws. Pick a band around the mean and find the last time the running mean was outside it.
            </p>
          }
        />
        <ClientOnly minHeight={580}>
          <StrongLawDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="strong law of large numbers" accent="amber">
          If X₁, X₂, … are independent with the same distribution and E|X₁| &lt; ∞, then with probability 1 the averages X̄ₙ converge to μ = E[X₁].
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The difference is subtle. The weak law allows each long sequence to wander out of the band now and then, as long as the chance of being out at any particular
          time shrinks. The strong law says that, apart from a set of sequences of probability 0, every sequence eventually enters the band and stays there for good.
          Émile Borel stated it for coin flips in 1909, and Andrey Kolmogorov proved the general version above in the early 1930s.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="When It Fails"
          theme="amber"
          description={
            <p>
              The Cauchy distribution looks harmless: symmetric, centred at 0, bell-shaped. Average its draws and watch what happens.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <WhenItFailsDemo />
        </ClientOnly>
        <DeepDive title="Why averaging cannot tame a Cauchy" accentColor="amber">
          <p>
            Write the characteristic function of a standard Cauchy draw: E[e<sup>itX</sup>] = e<sup>−|t|</sup>. The average of n independent draws has characteristic function
            (e<sup>−|t|/n</sup>)<sup>n</sup> = e<sup>−|t|</sup>, the same as one draw. So the average of a thousand Cauchy draws is exactly as spread out as a single one. A few enormous values,
            which the slowly falling tails make common, dominate any sum.
          </p>
          <p>
            Heavy tails are not a curiosity. Earthquake energies, city sizes, wealth and insurance losses all have tails heavy enough that sample averages settle
            slowly or not at all, which is why risk modelling leans on medians and quantiles rather than means.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The weak law: the chance that the average is more than ε from the mean goes to 0. Chebyshev&rsquo;s inequality proves it in one line.</li>
          <li>The strong law: with probability 1, one sequence&rsquo;s average converges, so it has a last exit from every band.</li>
          <li>Both need the mean to exist. The Cauchy distribution has none, and the average of n Cauchy draws is no better than one.</li>
          <li>Infinite variance slows convergence but does not stop it, as long as the mean is finite.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/central-limit" className={LINK}>
            The Central Limit Theorem
          </Link>{' '}
          for the size and shape of the remaining error, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for what &ldquo;with probability 1&rdquo;
          means.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
