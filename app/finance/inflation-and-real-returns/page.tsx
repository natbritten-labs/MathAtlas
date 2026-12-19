import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { PurchasingPowerDemo } from '@/components/Finance/Inflation/PurchasingPowerDemo';
import { FisherDemo } from '@/components/Finance/Inflation/FisherDemo';
import { RealReturnsDemo } from '@/components/Finance/Inflation/RealReturnsDemo';

export const metadata: Metadata = {
  title: 'Inflation and Real Returns | Finance | MathAtlas',
  description: 'What a dollar bought in any year since 1913, the Fisher relation between interest and inflation, and what cash, bills, bonds and stocks earned after inflation.',
};

export default function InflationPage() {
  return (
    <FinancePageLayout slug="inflation-and-real-returns">
      <PageHeader title="Inflation and Real Returns" theme="purple">
        <p>
          A dollar is a ruler that shrinks. An account can show more dollars every year while the dollars buy less, so a return means little until you know what happened to prices. A return measured in dollars is called nominal. Measured in
          what the dollars buy, it is called real.
        </p>
      </PageHeader>

      <DemoSection
        title="What a Dollar Used to Buy"
        intro="The rose line shows how many dollars it took, in each year, to match the buying power of your starting amount. Drag along it, or try a preset. One of them has falling prices."
        demo={<PurchasingPowerDemo />}
      >
        <Prose>
          From 1913 to 2024 US prices rose almost 32-fold, at an average of 3.2% a year. The index tracks the cost of a typical basket of goods, and the basket has to change as people’s lives do, so comparisons across a century are rougher than
          those across a decade. <ModuleLink href="/macroeconomics/inflation">Inflation</ModuleLink> in the Macroeconomics module covers how the index is built and why prices rise.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Fisher Relation"
        intro="Set the interest rate and the rate of inflation. The green curve is the exact real rate, and the dashed line is the shortcut of subtracting one from the other."
        demo={<FisherDemo />}
      >
        <TheoremProof
          kind="Formula"
          name="Fisher"
          accent="purple"
          statement={
            <>
              With interest i and inflation π, the real rate r satisfies 1 + r = (1 + i) / (1 + π).
            </>
          }
        >
          <p>
            Suppose a basket costs $1 today, so $1 buys one basket. In a year the dollar has become 1 + i dollars and a basket costs 1 + π dollars. You can now buy (1 + i) / (1 + π) baskets, and your gain in baskets is the real rate. Multiplying
            out gives i = r + π + rπ, so subtraction misses only the product rπ, which is tiny when both rates are small.
          </p>
        </TheoremProof>
        <DeepDive title="Who bears the surprise" accentColor="purple">
          <p>
            Irving Fisher worked this out in <em>Appreciation and Interest</em> (1896) and built a theory on it in <em>The Theory of Interest</em> (1930). Lenders care about what they can buy when they are repaid, so the rate they ask for should
            include the inflation they expect. The real rate they get also depends on the inflation that arrives.
          </p>
          <p>
            That difference moves wealth between people. If prices rise faster than expected, borrowers repay in cheaper money and lenders lose. If prices fall, as they did in the early 1930s, debts grow in real terms while incomes shrink.
            The US Treasury has sold bonds that remove the guesswork since January 1997: their principal is adjusted with the price index, so the yield they quote is a real one.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="What Savings Kept After Inflation"
        intro="Follow $1 in stocks, Treasury bonds, Treasury bills and a drawer of banknotes. Switch between dollars and buying power, then move the starting year."
        demo={<RealReturnsDemo />}
        minHeight={760}
      >
        <Prose>
          Start in 2000 and bills end up behind prices. Start in 2010 and 10-year Treasuries do too. Stocks did far better over this record, and also fell much further on the way: <LessonLink to="risk-and-return">Risk and Return</LessonLink> is about
          that trade. The starting year matters a great deal, which is a good reason to distrust any single figure for “the” return on stocks.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A real return measures what your money can buy. A nominal return only counts the dollars.</li>
          <li>The exact relation is 1 + r = (1 + i) / (1 + π). Subtracting inflation is a good shortcut when rates are low.</li>
          <li>Inflation compounds, so a few percent a year takes away most of a dollar’s buying power within a lifetime.</li>
          <li>An investment can pay interest every year and still leave you poorer.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="compound-interest">Compound Interest</LessonLink> for why small yearly rates add up to so much.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
