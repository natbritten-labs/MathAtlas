import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { AmortisationDemo } from '@/components/Finance/Loans/AmortisationDemo';
import { OverpayDemo } from '@/components/Finance/Loans/OverpayDemo';
import { CompareDemo } from '@/components/Finance/Loans/CompareDemo';

export const metadata: Metadata = {
  title: 'Loans and Mortgages | Finance | MathAtlas',
  description: 'How a loan payment is worked out, why early payments are mostly interest, what overpaying saves, and how to compare offers with different rates, terms and fees.',
};

export default function LoansPage() {
  return (
    <FinancePageLayout slug="loans-and-mortgages">
      <PageHeader title="Loans and Mortgages" theme="purple">
        <p>
          Borrow $300,000 at 6% and pay it back over 30 years. After five years of payments you have handed over about $108,000, yet you still owe about $279,000. Nobody has cheated you. It follows from one rule: each
          month, interest is charged on what you still owe.
        </p>
      </PageHeader>

      <DemoSection
        title="Where Each Payment Goes"
        intro="Every payment is the same size, but its make-up changes. Orange is interest, blue pays off the loan. Drag along either chart to pick a payment."
        demo={<AmortisationDemo />}
        minHeight={760}
      >
        <TheoremProof
          kind="Formula"
          name="the level payment"
          accent="purple"
          statement={
            <>
              A loan of L at a rate i a month is repaid by n equal payments of L i / (1 − (1 + i)<sup>−n</sup>).
            </>
          }
        >
          <p>
            The lender gives up L today and receives n payments of M, so the two must have the same <LessonLink to="present-value">present value</LessonLink> at the loan’s own rate. Equal payments of M are worth M (1 − (1 + i)
            <sup>−n</sup>) / i today. Set that equal to L and solve for M.
          </p>
        </TheoremProof>
        <Prose>
          The same argument gives the balance at any moment without adding up a schedule: what you owe is the present value of the payments still to come. Early on there are many left, so the balance barely moves. The amount paid off grows by
          the factor 1 + i from each payment to the next, which is why the blue region is an exponential curve.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Paying More Than You Must"
        intro="Add a little to every payment, or pay one lump sum. The green region is debt you no longer carry. Then move the lump sum later and see what the delay costs."
        demo={<OverpayDemo />}
      >
        <Prose>
          An extra dollar comes straight off the balance, so it stops that dollar’s interest for every remaining month, and the interest on that interest. Paid k months before the end, it removes (1 + i)<sup>k</sup> dollars of later payments. It
          is the same sum as <LessonLink to="compound-interest">compound interest</LessonLink>, working in your favour at the loan’s rate.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Comparing Two Offers"
        intro="A lower rate with a fee, or a shorter term? The chart adds up the interest and fees paid so far on each offer. Start with the presets, then change either one."
        demo={<CompareDemo />}
        minHeight={860}
      >
        <Formula>
          L − fee = M (1 − (1 + i)<sup>−n</sup>) / i
        </Formula>
        <Prose>
          With a fee you receive less than you borrow, but your payments are the same. Solving this equation for i gives the rate you are really paying, if you keep the loan to the end. Repay early and the fee is spread over fewer years, so the
          true rate is higher than the one quoted.
        </Prose>
        <DeepDive title="Why a small change in the rate matters so much" accentColor="purple">
          <p>
            On a 30-year loan of $200,000, moving from 5% to 6% raises the payment from about $1,074 to $1,199, or 12%. It raises the total interest by about 24%. The loan is long, so most of what you pay is interest, and interest is roughly
            proportional to the rate.
          </p>
          <p>
            There is also a smallest payment for any loan. Pay only the interest, L i a month, and the balance never falls. As the term grows, the level payment sinks towards that floor and never passes it: at 6%, a 40-year loan costs only 8%
            less a month than a 30-year one, but takes ten more years to clear.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Interest is charged on the balance, so early payments are mostly interest and late ones mostly principal.</li>
          <li>The payment is whatever makes the present value of all the payments equal to the loan.</li>
          <li>Overpaying cancels future interest at the loan’s rate, and it cancels more the earlier you do it.</li>
          <li>A fee raises the true rate, and raises it more if you repay early.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="bonds">Bonds</LessonLink>, which are loans seen from the lender’s side.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
