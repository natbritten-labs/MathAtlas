import type { Metadata } from 'next';
import Link from 'next/link';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, Prose } from '@/components/Finance/shared/DemoSection';
import { GrowthDemo } from '@/components/Finance/CompoundInterest/GrowthDemo';
import { FrequencyDemo } from '@/components/Finance/CompoundInterest/FrequencyDemo';
import { Rule72Demo } from '@/components/Finance/CompoundInterest/Rule72Demo';

export const metadata: Metadata = {
  title: 'Compound Interest | Finance | MathAtlas',
  description: 'Simple and compound interest side by side, compounding more and more often until the number e appears, and the rule of 72 tested against the exact doubling time.',
};

export default function CompoundInterestPage() {
  return (
    <FinancePageLayout slug="compound-interest">
      <PageHeader title="Compound Interest" theme="purple">
        <p>
          Leave money in an account and it earns interest. Leave the interest there too and next year the interest earns interest. That second effect is tiny at first and enormous in the end, and it is the
          arithmetic underneath everything else in finance.
        </p>
      </PageHeader>

      <DemoSection
        title="Interest on Interest"
        intro="The orange line earns interest only on the original sum. The green line earns interest on everything in the account. Stretch the years and watch how late the gap opens."
        demo={<GrowthDemo />}
        minHeight={760}
      >
        <Formula>
          balance after t years = P (1 + r)<sup>t</sup>
        </Formula>
        <Prose>
          Here P is the starting sum and r the rate a year. Simple interest adds the same amount each year, so it grows along a straight line. Compound interest multiplies by the same factor each year, so it
          grows exponentially, and on a log scale that is the straight line. The continuous version of the rule, a quantity growing at a rate proportional to itself, is the first example in{' '}
          <ModuleLink href="/diff-equations">Differential Equations</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Compounding More Often"
        intro="One dollar at 100% a year. Pay the interest once and you have $2. Pay half of it twice, and the first half earns some too. Cut the year finer and see where it stops."
        demo={<FrequencyDemo />}
        minHeight={820}
      >
        <TheoremProof
          kind="Theorem"
          name="continuous compounding"
          accent="purple"
          statement={
            <>
              As the number of periods m grows, (1 + r/m)<sup>m</sup> rises towards e<sup>r</sup> and never passes it.
            </>
          }
        >
          <p>
            Take the logarithm: m ln(1 + r/m). Since ln(1 + x) is x − x²/2 + …, this equals r − r²/(2m) + …, which tends to r as m grows. It stays below r because ln(1 + x) is less than x for every positive x.
            And it rises with m because ln(1 + x)/x rises as x shrinks. Undoing the logarithm gives e<sup>r</sup>.
          </p>
        </TheoremProof>
        <DeepDive title="Bernoulli’s question" accentColor="purple">
          <p>
            Jacob Bernoulli asked this question about interest in 1683: what does a lender receive if interest is added at every instant? Using the binomial theorem he showed that the answer for 100% interest
            lies between 2 and 3. It is usually counted as the first time the number e was approached as a limit. Leonhard Euler gave it its letter; the earliest known use is in a letter of 1731.
          </p>
          <p>
            Because the same quoted rate means different things at different frequencies, many countries require lenders to state a yearly equivalent. In the demo that is the effective rate: 12% a year charged
            monthly is 1% a month, and 1.01<sup>12</sup> is about 1.1268, so the effective rate is 12.68%.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Rule of 72"
        intro="To estimate how long money takes to double, divide 72 by the percentage rate: at 6%, about 12 years. Drag along the chart to find where the rule is good, and try other numbers."
        demo={<Rule72Demo />}
        minHeight={720}
      >
        <Prose>
          The exact time solves (1 + r)<sup>t</sup> = 2, so t = ln 2 / ln(1 + r). For small rates ln(1 + r) is nearly r, which suggests dividing 69.3 by the percentage. But ln(1 + r) is a little less than r, so
          the best number creeps upwards, and it passes 72 near 7.85%. The number 72 also has many divisors, which makes it easy to use. The rule is old: Luca Pacioli stated it in his <em>Summa de arithmetica</em>,
          printed in Venice in 1494, with 6% as his example.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Compound interest multiplies by the same factor every year, so it grows exponentially: P (1 + r)<sup>t</sup>.</li>
          <li>Interest on interest is small early and dominates late, which is why time matters as much as the rate.</li>
          <li>Compounding more often raises the effective rate, but only up to a limit: e<sup>r</sup>.</li>
          <li>Money doubles in about 72 ÷ (percentage rate) years. The estimate is within 2.5% for rates from about 3% to 13%.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/finance/present-value" className="text-module hover:underline">
            Present Value
          </Link>{' '}
          for the same formula run backwards, and{' '}
          <Link href="/finance/inflation-and-real-returns" className="text-module hover:underline">
            Inflation and Real Returns
          </Link>{' '}
          for what a growing balance can buy.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
