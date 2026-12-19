import type { Metadata } from 'next';
import Link from 'next/link';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, Prose } from '@/components/Finance/shared/DemoSection';
import { DiscountDemo } from '@/components/Finance/PresentValue/DiscountDemo';
import { ProjectDemo } from '@/components/Finance/PresentValue/ProjectDemo';
import { AnnuityDemo } from '@/components/Finance/PresentValue/AnnuityDemo';

export const metadata: Metadata = {
  title: 'Present Value | Finance | MathAtlas',
  description: 'What a future payment is worth today: discounting, net present value, internal rates of return that can fail, and the value of a stream of equal payments.',
};

export default function PresentValuePage() {
  return (
    <FinancePageLayout slug="present-value">
      <PageHeader title="Present Value" theme="purple">
        <p>
          Would you rather have $1,000 today or $1,000 in twenty years? Today, of course: you could put it in the bank and have more by then. How much less than $1,000 would you accept today? That number is the
          present value, and it lets you compare payments at any dates by moving them all to the same one.
        </p>
      </PageHeader>

      <DemoSection
        title="Discounting One Payment"
        intro="The green curve shows what the payment is worth today, depending on how far off it is. Drag along it, then change the rate and watch the distant end move most."
        demo={<DiscountDemo />}
      >
        <Formula>
          present value = C / (1 + r)<sup>t</sup>
        </Formula>
        <Prose>
          This is{' '}
          <Link href="/finance/compound-interest" className="text-module hover:underline">
            compound interest
          </Link>{' '}
          run backwards. The rate r is what the money could earn elsewhere, at similar risk. Choosing it is the hard part, and for payments far away it decides almost everything: at 2%, a payment 60 years off is
          worth about 30% of its face value today, and at 10% about a third of one percent.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Is a Project Worth It?"
        intro="Pale bars are yearly cash flows, solid bars are their values today, and the net present value is the sum of the solid ones. Try the quarry, which costs money at both ends."
        demo={<ProjectDemo />}
        minHeight={860}
      >
        <Prose>
          The rule is simple: at a given discount rate, a positive net present value means the project is worth more than it costs. The internal rate of return, the rate at which the value is exactly zero, is
          popular because it sounds like an interest rate. But it is a root of a polynomial, and a polynomial can have several. Descartes’s rule of signs says there are at most as many positive roots for 1 + r
          as there are changes of sign in the cash flows, so money out followed only by money in gives a single rate, and the quarry can give two.
        </Prose>
        <DeepDive title="Comparing projects of different sizes" accentColor="purple">
          <p>
            Even when there is a single internal rate, it can rank projects wrongly. Turning $1 into $2 in a year returns 100%; turning $1,000 into $1,500 returns 50%. If you can only do one, and money costs 10%,
            the second is worth about $364 today and the first 82 cents. Net present value measures how much richer you end up, which is usually the question.
          </p>
          <p>
            The choice of rate matters most for projects whose benefits arrive late. Economists disagree about the rate to use for damage from climate change a century away, and their recommended policies differ
            largely for that reason. The Stern Review for the British government in 2006 used about 1.4% a year, which makes $1 million in 100 years worth about $249,000 today. William Nordhaus preferred about 4.3%, which makes it about $15,000.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="A Lump Sum or Payments for Years?"
        intro="Prizes, pensions and court settlements often come with this choice. Each grey bar is a payment, and the green part is what it is worth today. Find the rate that makes the two options equal."
        demo={<AnnuityDemo />}
      >
        <TheoremProof
          kind="Formula"
          name="the value of equal payments"
          accent="purple"
          statement={
            <>
              Payments of 1 at the end of each of n years are worth (1 − (1 + r)<sup>−n</sup>) / r today. Payments that never stop are worth 1/r.
            </>
          }
        >
          <p>
            Put 1/r in an account. Each year it earns exactly 1, which you can take out, leaving 1/r untouched. So an endless stream of payments of 1 is worth 1/r. Payments for n years are an endless stream that
            starts now, less an endless stream that starts n years later, and the second is worth (1/r)(1 + r)<sup>−n</sup> today. Subtract, and the formula follows.
          </p>
        </TheoremProof>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A payment of C in t years is worth C / (1 + r)<sup>t</sup> today, because that sum would grow into it.</li>
          <li>The further away the payment, the more its value depends on the rate you choose.</li>
          <li>Net present value adds payments at different dates fairly. An internal rate of return may not exist, or may not be unique.</li>
          <li>Equal payments for ever have a finite value, 1/r for each 1 a year.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/finance/loans-and-mortgages" className="text-module hover:underline">
            Loans and Mortgages
          </Link>{' '}
          and{' '}
          <Link href="/finance/bonds" className="text-module hover:underline">
            Bonds
          </Link>
          , which are both streams of payments valued this way.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
