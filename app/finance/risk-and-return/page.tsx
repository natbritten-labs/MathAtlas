import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { MeansDemo } from '@/components/Finance/Risk/MeansDemo';
import { SpreadDemo } from '@/components/Finance/Risk/SpreadDemo';
import { SequenceDemo } from '@/components/Finance/Risk/SequenceDemo';

export const metadata: Metadata = {
  title: 'Risk and Return | Finance | MathAtlas',
  description: 'Volatility, why the average return is not the return you get, how the range of outcomes spreads with time, and why the order of good and bad years matters.',
};

export default function RiskPage() {
  return (
    <FinancePageLayout slug="risk-and-return">
      <PageHeader title="Risk and Return" theme="purple">
        <p>
          An investment gains 50% one year and loses 40% the next. On average it gained 5% a year, yet $100 has become $90. Averages can mislead you about money, because returns multiply and averages add.
        </p>
      </PageHeader>

      <DemoSection
        title="Two Kinds of Average"
        intro="Set a return for odd years and one for even years. The dashed line grows at the average return, the purple one is what you really have, and the green one is the steady rate that ends in the same place."
        demo={<MeansDemo />}
      >
        <TheoremProof
          kind="Theorem"
          name="volatility costs growth"
          accent="purple"
          statement={<>The growth rate you get, the geometric mean of the returns, is never more than their average. They are equal only when every return is the same.</>}
        >
          <p>
            Wealth after n years is the product of the factors 1 + r, so the growth factor a year is their geometric mean. The inequality of arithmetic and geometric means says this is at most the arithmetic mean of the same factors, with equality
            only when all the factors agree. Subtract 1 from both.
          </p>
        </TheoremProof>
        <Formula>growth ≈ average − ½ σ²</Formula>
        <Prose>
          The size of the gap comes from the logarithm’s Taylor series. Here σ is the volatility, the standard deviation of a year’s return. At 10% the cost is half a point a year, and at 40% it is eight points. Doubling the volatility makes the
          drag four times larger.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Does Time Make Risk Go Away?"
        intro="The purple fan shows where your wealth could be after each number of years, in a simple model. Six thin lines are invented histories. Watch the median, the average and the chance of a loss as you stretch the years."
        demo={<SpreadDemo />}
        minHeight={760}
      >
        <Prose>
          The chance of a loss does shrink with time, when the average return is high enough. The size of the possible loss doesn’t. Over long periods the average outcome also climbs far above the typical one, pulled up by a few lucky histories.
          If you only live one life, the median deserves more attention than the mean.
        </Prose>
        <DeepDive title="What volatility does and doesn’t measure" accentColor="purple">
          <p>
            Independent yearly returns add their variances, so over t years the spread of the logarithm of wealth grows like √t while its middle grows like t. That is why the chance of a loss falls, and why the fan on a log scale opens like a square
            root. <ModuleLink href="/probability">Probability</ModuleLink> covers the rule for adding variances and the bell curve it leads to.
          </p>
          <p>
            Volatility counts a surprising gain as risk, treats all bad years as independent, and says little about disasters. Real returns have more extreme days than this model allows. <LessonLink to="fat-tails-and-leverage">Fat Tails and
            Leverage</LessonLink> measures how many more.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Order of the Years"
        intro="These are real yearly returns of US stocks, after inflation, in the order they happened and in another order. Take out the same sum every year and compare. Then leave the money alone."
        demo={<SequenceDemo />}
        minHeight={820}
      >
        <Prose>
          Someone who stopped work at the start of 2000 met two crashes in the first nine years. With $5,000 a year going out of $100,000, the money ran out in the seventeenth year; with the same years in reverse order it nearly doubled. The returns were identical. This is called sequence risk, and no average can show it.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Wealth grows at the geometric mean of returns, which is below the average by about half the variance.</li>
          <li>When growth is positive, a loss becomes less likely over time, but the range of outcomes in dollars keeps widening.</li>
          <li>The average outcome is pulled up by a few very good ones. The median is what a typical investor gets.</li>
          <li>Once you add or withdraw money, the order of the returns matters as much as their average.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="how-much-to-bet">How Much to Bet</LessonLink>, where maximising growth rather than the average leads to an exact rule.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
