import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { PriceYieldDemo } from '@/components/Finance/Bonds/PriceYieldDemo';
import { DurationDemo } from '@/components/Finance/Bonds/DurationDemo';
import { HorizonDemo } from '@/components/Finance/Bonds/HorizonDemo';
import { YieldCurveDemo } from '@/components/Finance/Bonds/YieldCurveDemo';

export const metadata: Metadata = {
  title: 'Bonds | Finance | MathAtlas',
  description: 'Why bond prices fall when yields rise, what duration and convexity measure, how long a bond takes to recover from a rate rise, and the US yield curve since 1990.',
};

export default function BondsPage() {
  return (
    <FinancePageLayout slug="bonds">
      <PageHeader title="Bonds" theme="purple">
        <p>
          A bond is a loan you can sell. The borrower promises fixed payments: a coupon every six months and the face value at the end. The promises never change, so when interest rates move, the price has to.
        </p>
      </PageHeader>

      <DemoSection
        title="Price and Yield"
        intro="The blue curve is the price at every yield. The pale dashed line is a quick estimate, drawn from the pale dot. Drag along the curve to change the yield and see how far the estimate can be trusted."
        demo={<PriceYieldDemo />}
        minHeight={780}
      >
        <Formula>
          price = Σ payment<sub>t</sub> / (1 + y/2)<sup>2t</sup>
        </Formula>
        <Prose>
          The price is the <LessonLink to="present-value">present value</LessonLink> of the payments, and the yield y is the one rate that makes the two agree. Raise the yield and every term shrinks, so price and yield always move in opposite
          directions. Suppose you own a bond paying 4% and new ones pay 6%. Nobody will give you full price for yours, and the discount they ask for is what makes it worth buying.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Where a Bond Balances"
        intro="Treat each payment as a weight on a beam, as heavy as its value today. The orange marker sits where the beam balances. Remove the coupons and watch where it goes."
        demo={<DurationDemo />}
      >
        <TheoremProof
          kind="Theorem"
          name="duration is sensitivity"
          accent="purple"
          statement={
            <>
              Let D be the average time of the payments, weighted by present value. If the yield rises by a small amount δ, the price falls by a fraction of about D δ / (1 + y/2).
            </>
          }
        >
          <p>
            One payment C at time t is worth C (1 + y/2)<sup>−2t</sup>. Differentiate with respect to y and you get that value multiplied by −t / (1 + y/2). Add up all the payments and divide by the price. The values become weights, the weighted
            average of t is D, and the total is −D / (1 + y/2).
          </p>
        </TheoremProof>
        <DeepDive title="Macaulay, and the second term" accentColor="purple">
          <p>
            Frederick Macaulay introduced duration in a 1938 study of American bond yields for the National Bureau of Economic Research. Maturity alone is a poor measure of a bond’s length, he argued, because it ignores when the earlier payments
            arrive.
          </p>
          <p>
            Duration gives the slope of the price curve. Convexity gives its bend: it is the second derivative divided by the price, and the next term of the Taylor series is ½ × convexity × δ². For a bond with fixed payments it is always
            positive, so prices rise more when yields fall than they drop when yields rise by the same amount. That advantage isn’t free. Bonds with more of it tend to offer a slightly lower yield.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Waiting Out a Rise in Rates"
        intro="Buy a bond at face value, and the next day yields jump. The blue line is what you have, coupons included, and the pale line is what you would have had. Find where they cross."
        demo={<HorizonDemo />}
        minHeight={720}
      >
        <Prose>
          Two things happen when yields rise. The price drops at once, and from then on each coupon is reinvested at a better rate. The second effect catches up with the first after about one duration. This is how a pension fund can protect
          itself: if its payments to pensioners have the same present value and the same duration as its bonds, a small shift in rates moves both sides together.
        </Prose>
        <DeepDive title="Why the lines cross at the duration" accentColor="purple">
          <p>
            If the yield moves to y straight after you buy and you reinvest everything at y, your wealth at time T is P(y)(1 + y/2)<sup>2T</sup>. Take the logarithm and differentiate. The price contributes −D / (1 + y/2), by the theorem above, and
            the reinvestment contributes +T / (1 + y/2). They cancel exactly when T = D.
          </p>
          <p>
            So at that horizon wealth is flat in y, to first order. It is in fact at its lowest there: a fixed-payment bond held for its duration gains a little from a parallel shift in either direction. Real yield curves also twist and bend,
            which this calculation leaves out.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Yield Curve Since 1990"
        intro="Plot the yield of US Treasuries against the time until they are repaid and you get the yield curve. Play the months, or drag along the lower chart. Rose marks the times when the curve was inverted."
        demo={<YieldCurveDemo />}
        minHeight={860}
      >
        <Prose>
          A long yield reflects the short rates people expect over its life, plus some extra pay for tying money up. So an inverted curve means investors expect rates to fall, and rates usually fall in recessions. An inversion of the 10-year and
          3-month yields came before each of the eight US recessions from 1969 to 2020. It isn’t a law. The Federal Reserve Bank of Cleveland lists false alarms in 1966 and 1998, and the long inversion from late 2022 to late 2024 had not been
          followed by a recession by December 2026. <ModuleLink href="/macroeconomics/central-banks">Central Banks</ModuleLink> covers who sets the short end and why.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A bond’s payments are fixed, so its price must fall when yields rise.</li>
          <li>Duration is the value-weighted average time of the payments, and it is also the price’s sensitivity to the yield.</li>
          <li>The true price curve bends upwards, so duration alone overstates losses and understates gains.</li>
          <li>Hold a bond for about its duration, and a single shift in yields at the start barely changes what you end up with.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="loans-and-mortgages">Loans and Mortgages</LessonLink> for the borrower’s side, and <LessonLink to="inflation-and-real-returns">Inflation and Real Returns</LessonLink> for what fixed payments are worth when prices
          rise.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
