import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { FamilyExplorerDemo } from '@/components/Probability/Distributions/FamilyExplorerDemo';
import { BinomialPoissonDemo } from '@/components/Probability/Distributions/BinomialPoissonDemo';
import { NormalApproxDemo } from '@/components/Probability/Distributions/NormalApproxDemo';

const LINK = 'text-module hover:underline';

export default function DistributionsPage() {
  return (
    <ProbabilityPageLayout slug="distributions">
      <PageHeader title="Distributions" theme="amber">
        <p>
          A distribution lists the values a random quantity can take and how likely each is. A handful of shapes turn up again and again, because they come from simple
          mechanisms: counting successes, waiting for the first one, counting rare events, adding up many small effects. They are also related to each other, and the
          relationships are worth more than the formulas.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Seven Families"
          theme="amber"
          description={
            <p>
              Choose a family and move its parameters. The cyan shape is computed from the formula; the amber bars or line come from drawing 4,000 values with a random
              number generator. Switch to the cumulative view to see P(X ≤ x) climb from 0 to 1.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <FamilyExplorerDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Discrete families, such as the binomial and Poisson, give a probability to each whole number. Continuous ones, such as the exponential and normal, give a
          density instead: the chance of landing in a short interval is the density times its length, and the chance of any single exact value is 0. Either way the
          cumulative distribution F(x) = P(X ≤ x) describes the whole thing.
        </p>
        <DeepDive title="Where each family comes from" accentColor="amber">
          <p>
            A Bernoulli trial is a single yes-or-no event. Add up n independent ones and you get a binomial count. Wait for the first success and the number of trials is
            geometric. The geometric has no memory: having failed ten times, the chance of needing more than k further tries is the same as at the start. Its
            continuous cousin, the exponential waiting time, is the only continuous distribution with that property, and it is the gap between arrivals in{' '}
            <Link href="/probability/poisson-processes" className={LINK}>
              Poisson Processes
            </Link>
            .
          </p>
          <p>
            The normal is different: no single mechanism produces it, but adding many small independent effects does, whatever the effects are. That is the central limit
            theorem, and it is why the bell curve appears so often.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Binomial to Poisson"
          theme="amber"
          description={
            <p>
              Keep the average number of events fixed and split it across more and more chances, each one rarer. The binomial count turns into the Poisson distribution.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BinomialPoissonDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="law of rare events" accent="amber">
          If X has the Binomial(n, λ/n) distribution, then P(X = k) → e<sup>−λ</sup> λ<sup>k</sup> / k! as n → ∞, for every k. More precisely, the two distributions differ by at most λ²/n on
          any event.
        </Theorem>
        <DeepDive title="Poisson, and the soldiers who made him famous" accentColor="amber">
          <p>
            Siméon Denis Poisson derived the limit in 1837, in a book on the probability of verdicts by juries. It attracted little attention until 1898, when Ladislaus
            Bortkiewicz showed that it fitted the yearly number of Prussian cavalrymen killed by horse kicks, a classic example you can check yourself in{' '}
            <Link href="/probability/poisson-processes" className={LINK}>
              Poisson Processes
            </Link>
            . He called the pattern the law of small numbers.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Binomial to Normal"
          theme="amber"
          description={
            <p>
              With many trials and a probability that is not too extreme, the binomial bars hug a bell curve. Choose a cut-off and compare the exact chance with the area
              under the curve.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <NormalApproxDemo />
        </ClientOnly>
        <Formula>P(X ≤ k) ≈ Φ((k + ½ − np) / √(np(1 − p)))</Formula>
        <DeepDive title="De Moivre’s discovery" accentColor="amber">
          <p>
            Abraham de Moivre found this approximation for coin tossing in a short Latin paper dated 12 November 1733, and extended it in later editions of his book{' '}
            <em>The Doctrine of Chances</em>. It was the first appearance of the normal curve, more than seventy years before Gauss and Laplace made it central to the theory of
            errors. De Moivre&rsquo;s result is the first case of the central limit theorem: a binomial count is a sum of independent Bernoulli trials.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Each standard family comes from a simple mechanism: trials, counts, waiting times, sums.</li>
          <li>Many rare independent chances give a Poisson count, and the binomial is within λ²/n of it.</li>
          <li>A binomial count with large np(1 − p) is close to a normal curve; the continuity correction ½ improves the fit noticeably.</li>
          <li>The geometric and exponential waiting times are memoryless, and they are the only waiting times that are.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/central-limit" className={LINK}>
            The Central Limit Theorem
          </Link>{' '}
          for why the normal curve appears, and <ModuleLink href="/statistics">Statistics</ModuleLink> for fitting these families to data.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
