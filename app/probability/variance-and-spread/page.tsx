import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { SpreadDemo } from '@/components/Probability/Variance/SpreadDemo';
import { ChebyshevDemo } from '@/components/Probability/Variance/ChebyshevDemo';
import { SumsDemo } from '@/components/Probability/Variance/SumsDemo';

const LINK = 'text-module hover:underline';

export default function VarianceAndSpreadPage() {
  return (
    <ProbabilityPageLayout slug="variance-and-spread">
      <PageHeader title="Variance and Spread" theme="amber">
        <p>
          Two bets can have the same expected value and feel completely different: one pays a steady small amount, the other usually nothing and occasionally a
          fortune. Variance measures that difference, the typical squared distance from the mean. Its square root, the standard deviation, is in the same units as the
          quantity itself, and it controls how far a random variable is likely to stray.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Draw a Distribution"
          theme="amber"
          description={
            <p>
              Drag the bars to shape a distribution on the numbers 0 to 10, or start from a preset. The cyan line is the mean and the shaded band reaches one standard
              deviation either side.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SpreadDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="variance" accent="amber">
          Var(X) = E[(X − μ)²] = E[X²] − μ², where μ = E[X]. The standard deviation is σ = √Var(X).
        </Theorem>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Chebyshev’s Inequality"
          theme="amber"
          description={
            <p>
              Knowing only the mean and the standard deviation, how much probability can lie far from the mean? Chebyshev’s inequality answers for every distribution at
              once. Compare its bound with the exact tails of a few shapes.
            </p>
          }
        />
        <ClientOnly minHeight={580}>
          <ChebyshevDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Bienaymé–Chebyshev" accent="amber">
          For any random variable with mean μ and standard deviation σ, and any k &gt; 0, P(|X − μ| ≥ kσ) ≤ 1/k².
        </Theorem>
        <Proof accent="amber">
          <p>
            Let A be the event |X − μ| ≥ kσ. Then (X − μ)² ≥ k²σ² on A and (X − μ)² ≥ 0 everywhere, so σ² = E[(X − μ)²] ≥ k²σ² · P(A). Divide by k²σ².
          </p>
        </Proof>
        <DeepDive title="Who proved it, and what it is good for" accentColor="amber">
          <p>
            Irénée-Jules Bienaymé stated the inequality in 1853, and Pafnuty Chebyshev proved it independently in 1867 and used it to give a short proof of the law of
            large numbers. Its strength is that it assumes nothing about the shape of the distribution; its weakness is the same. For the normal distribution it says at
            most 25% lies beyond two standard deviations, when the truth is under 5%. The worst case in the demo shows it cannot be improved without more information.
          </p>
          <p>
            Applied to an average of n independent draws, whose standard deviation is σ/√n, it says the average strays from μ by more than any fixed amount with
            probability at most σ²/(nε²), which goes to 0. That is the weak law in{' '}
            <Link href="/probability/law-of-large-numbers" className={LINK}>
              The Law of Large Numbers
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Variances of Sums"
          theme="amber"
          description={
            <p>
              Add up several dice. If they are independent their variances add. If they are linked, the answer can be much larger or much smaller. Change how the dice are
              linked and watch the spread.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SumsDemo />
        </ClientOnly>
        <Formula>Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y), &nbsp; Cov(X, Y) = E[(X − μₓ)(Y − μᵧ)]</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For independent variables the covariance is 0, so the variance of a sum of n independent copies is n σ², and the standard deviation is σ√n. Divide by n and
          the average has standard deviation σ/√n. That square root is behind the 1/√n error of every average, poll and Monte Carlo estimate in this module.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Variance is the expected squared distance from the mean; the standard deviation is its square root, in the original units.</li>
          <li>Chebyshev: at most 1/k² of any distribution lies k or more standard deviations from the mean, and the bound can be attained.</li>
          <li>Independent variances add, so a sum of n independent copies has standard deviation σ√n and their average σ/√n.</li>
          <li>Positive correlation inflates the variance of a sum, and negative correlation can cancel it completely.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/central-limit" className={LINK}>
            The Central Limit Theorem
          </Link>{' '}
          for the shape that sums take, and{' '}
          <Link href="/probability/distributions" className={LINK}>
            Distributions
          </Link>{' '}
          for the variances of the standard families.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
