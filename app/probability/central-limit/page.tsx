import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { GaltonBoardDemo } from '@/components/Probability/CentralLimit/GaltonBoardDemo';
import { DiceSumsDemo } from '@/components/Probability/CentralLimit/DiceSumsDemo';
import { CLTConvergenceDemo } from '@/components/Probability/CentralLimit/CLTConvergenceDemo';
import { HeavyTailsDemo } from '@/components/Probability/CentralLimit/HeavyTailsDemo';

const LINK = 'text-module hover:underline';

export default function CentralLimitPage() {
  return (
    <ProbabilityPageLayout slug="central-limit">
      <PageHeader title="The Central Limit Theorem" theme="amber">
        <p>
          The law of large numbers says an average settles on the mean. The central limit theorem says how the remaining error is distributed: add up many independent
          random quantities and the total is close to a normal distribution, whatever the shape of each piece. It is why heights, measurement errors and poll results
          all look bell-shaped, and it is the reason the normal curve is everywhere in statistics.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Galton Board"
          theme="amber"
          description={
            <p>
              Balls fall through rows of pins, bouncing left or right at each one. Run the board, or drop a thousand at once, and watch the pile take shape. Then tilt it.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <GaltonBoardDemo />
        </ClientOnly>
        <DeepDive title="Galton’s quincunx" accentColor="amber">
          <p>
            Francis Galton had the board built in 1873 and described it in his book <em>Natural Inheritance</em> (1889), calling it a quincunx after the pattern of the
            pins. He used it to show how many small independent causes add up to the normal curve he kept finding in measurements of people. The board is a physical
            version of de Moivre&rsquo;s theorem from{' '}
            <Link href="/probability/distributions" className={LINK}>
              Distributions
            </Link>
            : each bin counts the right bounces, a binomial count.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Any Die Will Do"
          theme="amber"
          description={
            <p>
              Make a strange die, as lopsided as you like, by tapping its faces. Then add up several rolls. The distribution of the total is computed exactly, and it goes
              bell-shaped anyway.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <DiceSumsDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="central limit theorem" accent="amber">
          Let X₁, X₂, … be independent with the same distribution, mean μ and finite variance σ² &gt; 0, and let Sₙ = X₁ + … + Xₙ. Then for every z, P((Sₙ − nμ) / (σ√n)
          ≤ z) → Φ(z), the standard normal cumulative distribution.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In words: the total has mean nμ and standard deviation σ√n, and once it is measured in those units its shape is the same for every starting distribution.
          The die only decides how fast the bell appears.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Four Shapes, One Limit"
          theme="amber"
          description={
            <p>
              Here are averages of n draws from four very different distributions. Drag n up and they all turn normal. Switch to the standardized view to put each one on
              the same scale, mean 0 and standard deviation 1, so you can compare shapes rather than widths.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <CLTConvergenceDemo />
        </ClientOnly>
        <Formula>sup |P(Zₙ ≤ z) − Φ(z)| ≤ C ρ / (σ³ √n), &nbsp; ρ = E|X − μ|³</Formula>
        <DeepDive title="How fast, and who proved it" accentColor="amber">
          <p>
            The bound above is the Berry–Esseen theorem, proved independently by Andrew Berry in 1941 and Carl-Gustav Esseen in 1942. The error falls like 1/√n, and
            skewed distributions, with a large third moment ρ, converge more slowly than symmetric ones. Symmetric distributions often look normal by n = 5; a strongly
            skewed one can still be visibly lopsided at n = 30.
          </p>
          <p>
            Laplace stated a general version in his <em>Théorie analytique des probabilités</em> of 1812. Aleksandr Lyapunov gave the first rigorous proof under general
            conditions in 1901, and Jarl Lindeberg found nearly the weakest possible conditions in 1922. The name was given by George Pólya in 1920: central as in
            fundamental to probability.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="When It Fails"
          theme="amber"
          description={
            <p>
              The theorem needs a finite variance. Compare a source that has one with sources that do not, and look at the tails, where the difference shows.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HeavyTailsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Without a finite variance, sums can still settle into a fixed shape after rescaling, but it is one of Paul Lévy&rsquo;s stable distributions rather than the
          normal, and its tails are heavy. Using the normal curve for such data underestimates the chance of extreme events, sometimes by orders of magnitude. The
          eigenvalues of large random matrices obey their own limit laws, studied in <ModuleLink href="/random-matrix">Random Matrices</ModuleLink>.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A sum of n independent copies has mean nμ and standard deviation σ√n; standardised, it is close to normal for large n.</li>
          <li>Only a finite variance is needed. The starting shape affects the speed, which is of order 1/√n, not the limit.</li>
          <li>The Galton board is the theorem in wood: each ball&rsquo;s bin is a sum of independent left-or-right steps.</li>
          <li>Heavy tails break it. Infinite variance gives stable laws with far more extreme values than a bell curve allows.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          for where the average goes, and <ModuleLink href="/statistics">Statistics</ModuleLink> for confidence intervals, which rest on this theorem.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
