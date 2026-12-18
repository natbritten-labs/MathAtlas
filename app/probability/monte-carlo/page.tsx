import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { PiDartsDemo } from '@/components/Probability/MonteCarlo/PiDartsDemo';
import { BuffonDemo } from '@/components/Probability/MonteCarlo/BuffonDemo';
import { ImportanceDemo } from '@/components/Probability/MonteCarlo/ImportanceDemo';

const LINK = 'text-module hover:underline';

export default function MonteCarloPage() {
  return (
    <ProbabilityPageLayout slug="monte-carlo">
      <PageHeader title="Monte Carlo Methods" theme="amber">
        <p>
          Everywhere else in this module, simulation checks a probability that was computed exactly. Monte Carlo methods turn that around: when a number is too hard
          to compute, write it as a probability or an average, then simulate and measure it. The answer is never exact, but the law of large numbers says it converges
          and the central limit theorem says how fast: the error shrinks like 1/√n, whatever the problem.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Darts at a Circle"
          theme="amber"
          description={
            <p>
              A circle fills π/4 of the square around it. Throw darts uniformly at the square, and the share that land inside estimates π/4. Watch how slowly the digits
              come.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <PiDartsDemo />
        </ClientOnly>
        <Formula>standard error = σ / √n</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each dart is a Bernoulli trial with p = π/4, so four times the hit rate has standard deviation 4√(p(1 − p)) ≈ 1.64, and the average of n darts has
          standard error 1.64/√n. Ten times the accuracy costs a hundred times the darts. For π itself this is hopeless; for a twenty-dimensional integral, where grid
          methods need astronomically many points, the same 1/√n rate is a bargain, because it does not depend on the dimension.
        </p>
        <DeepDive title="Where the name comes from" accentColor="amber">
          <p>
            Stanisław Ulam had the idea in 1946, while recovering from an illness and playing solitaire: rather than compute the chance of winning by combinatorics, deal
            many hands and count. With John von Neumann he turned it into a method for the neutron transport problems of the Los Alamos weapons programme, on the
            ENIAC computer. Their colleague Nicholas Metropolis suggested the name, after the casino in Monaco. Metropolis and Ulam published &ldquo;The Monte Carlo
            Method&rdquo; in 1949.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Buffon’s Needle"
          theme="amber"
          description={
            <p>
              Drop a needle on a floor of parallel boards. How often does it cross a crack? The answer involves π, so dropping needles is a way to measure it, and a famous
              way to fake a measurement.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <BuffonDemo />
        </ClientOnly>
        <Formula>P(needle crosses a line) = 2L / (π d), &nbsp; for L ≤ d</Formula>
        <DeepDive title="Buffon, and a result that was too good" accentColor="amber">
          <p>
            Georges-Louis Leclerc, Comte de Buffon, posed the problem in 1733 and published the solution in 1777. It was the first problem in geometric probability. The
            needle crosses a line when its centre is within (L/2) sin θ of one, and averaging that over the angle θ produces the factor 2/π.
          </p>
          <p>
            In 1901 the Italian mathematician Mario Lazzarini reported 1,808 crossings in 3,408 throws of a needle 5/6 of the line spacing, which gives π ≈ 355/113,
            correct to six decimal places. Lee Badger analysed it in 1994: 355/113 is the best simple fraction for π, 3,408 is a multiple of 213 that makes it come out,
            and stopping at a lucky moment would explain the rest. An honest experiment of that size has a typical error of about 0.05.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Importance Sampling"
          theme="amber"
          description={
            <p>
              Plain Monte Carlo spends its points evenly, even where the function is nearly zero. Choose a sampling density that puts the points where the area is, and
              correct for it with weights.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ImportanceDemo />
        </ClientOnly>
        <Formula>∫ f(x) dx = E[f(X) / g(X)] &nbsp; for X with density g</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The identity holds for any density g that is positive wherever f is not zero, so the estimate is always unbiased. A good g makes f/g nearly constant and the
          variance small; a bad g, thin where f is large, makes it worse than doing nothing. The same idea estimates the probability of rare events, such as a bridge
          failing or a portfolio losing half its value, which plain simulation would almost never see. Another family of methods builds a{' '}
          <Link href="/probability/markov-chains" className={LINK}>
            Markov chain
          </Link>{' '}
          whose stationary distribution is the one to be sampled; it is behind much of modern Bayesian <ModuleLink href="/statistics">Statistics</ModuleLink>.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Monte Carlo writes a number as an expected value and estimates it by averaging random samples.</li>
          <li>The error falls like σ/√n in any dimension: each extra digit costs a hundred times the work.</li>
          <li>Buffon&rsquo;s needle estimates π from crossings; Lazzarini&rsquo;s too-accurate result shows what an honest error bar is for.</li>
          <li>Importance sampling reduces σ by sampling where the integrand matters and reweighting by f/g.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          and{' '}
          <Link href="/probability/central-limit" className={LINK}>
            The Central Limit Theorem
          </Link>
          , the two theorems that make Monte Carlo work.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
