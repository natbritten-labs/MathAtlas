import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { PayoffDemo } from '@/components/Finance/Options/PayoffDemo';
import { ParityDemo } from '@/components/Finance/Options/ParityDemo';
import { BuilderDemo } from '@/components/Finance/Options/BuilderDemo';

export const metadata: Metadata = {
  title: 'Options | Finance | MathAtlas',
  description: 'Calls and puts and what they pay, put–call parity shown by building one payoff two ways, and how to assemble any bent line from a handful of pieces.',
};

export default function OptionsPage() {
  return (
    <FinancePageLayout slug="options">
      <PageHeader title="Options" theme="purple">
        <p>
          An option is a right without an obligation. A call lets you buy a share at a fixed price, the strike, on a set date. A put lets you sell at one. If the day comes and the deal is a bad one, you walk away. What a choice like that is worth is
          a surprising question, and it starts with drawing what it pays.
        </p>
      </PageHeader>

      <DemoSection
        title="What an Option Pays"
        intro="The orange line is your profit for every price the share might have on the last day. Drag along it. Then switch from a call to a put, and from buyer to seller."
        demo={<PayoffDemo />}
        minHeight={740}
      >
        <Formula>call pays max(S − K, 0) &nbsp;&nbsp;&nbsp; put pays max(K − S, 0)</Formula>
        <Prose>
          Here S is the share price on the last day and K the strike. The corner in the line is the whole point. A share goes up and down with its price, but an option’s holder keeps one side and sheds the other. The seller takes the opposite view,
          so every dollar one makes the other loses. Options are used as insurance, which limits a loss you already face, and for speculation, where a small stake controls a large position and is often lost entirely.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Same Thing Built Twice"
        intro="One package holds a call and enough cash to pay the strike. The other holds a put and a share. Switch between them and the pale line doesn’t move. Now look at what each costs."
        demo={<ParityDemo />}
        minHeight={960}
      >
        <TheoremProof
          kind="Theorem"
          name="put–call parity"
          accent="purple"
          statement={
            <>
              For a share that pays no dividend, a call and a put with the same strike K and the same date T satisfy C + K e<sup>−rT</sup> = P + S.
            </>
          }
        >
          <p>
            If the share ends above K, the call pays S − K and the cash has grown to K, making S. The put is worthless and the share is worth S. If it ends below K, the call is worthless and the cash is K, while the put pays K − S and the share is
            worth S, making K. Either way both packages are worth the larger of S and K.
          </p>
          <p>
            Two things certain to be worth the same on the last day must cost the same today. Otherwise you could sell the dear one, buy the cheap one, and keep the difference with nothing at risk.
          </p>
        </TheoremProof>
        <Prose>
          Notice what the argument never mentions: how likely the share is to rise, or how far it might move. This kind of reasoning, that identical things must have one price, is called no arbitrage, and{' '}
          <LessonLink to="pricing-options">Pricing Options</LessonLink> takes it much further. Hans Stoll set out this relation in a 1969 paper, though traders had used versions of it long before.
        </Prose>
        <DeepDive title="Where the argument needs care" accentColor="purple">
          <p>
            Selling the dear package may mean selling a share you don’t own, which has to be borrowed, at a price. Trades have costs and interest rates differ for borrowers and lenders. So in practice parity holds within a narrow band, not to the
            penny.
          </p>
          <p>
            It also needs options that can only be used on the last day, called European. American options can be used at any time. Without dividends nobody should use an American call early, since selling it brings more than using it. An American put is
            different: if the share has collapsed, taking the strike now and earning interest on it can be worth more than waiting.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Build Any Shape"
        intro="Add and remove pieces and watch the orange line bend. Start from a ready-made shape, or choose a target and try to match the pale dashed line."
        demo={<BuilderDemo />}
        minHeight={900}
      >
        <Prose>
          Any payoff made of straight pieces can be built this way. Read the line from left to right. Cash sets its height, shares set its first slope, and wherever the slope changes by some amount, hold that many calls with a strike there. A curve can
          be approximated as closely as you like with enough strikes. So if you know the price of calls at every strike, you know the price of every payoff that depends only on where the share ends.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A call is the right to buy at the strike, and a put is the right to sell at it. The holder can always walk away.</li>
          <li>A buyer can lose only the option’s price. A seller’s gain is limited to that price, and a call seller’s loss has no limit.</li>
          <li>Put–call parity: a call plus the discounted strike equals a put plus the share, because the two always end up the same.</li>
          <li>Shares, cash and options at enough strikes can build any payoff that depends on the final price.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="present-value">Present Value</LessonLink> for the discounting in the parity formula.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
