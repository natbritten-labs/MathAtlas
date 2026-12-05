import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { UsedCarLot } from '@/components/Economics/LemonsAndSignals/Lemons/UsedCarLot';
import { UnravelingStaircase } from '@/components/Economics/LemonsAndSignals/Lemons/UnravelingStaircase';
import { InspectionStation } from '@/components/Economics/LemonsAndSignals/Lemons/InspectionStation';

export const metadata: Metadata = {
  title: 'The Market for Lemons | Lemons and Signals | Economics Atlas',
  description:
    'Watch a used-car market unravel when only sellers know quality: the price falls, the best cars leave, and only lemons remain, until inspection brings the good cars back.',
};

export default function MarketForLemonsPage() {
  return (
    <EconomicsPageLayout moduleId="lemons-and-signals" slug="market-for-lemons">
      <PageHeader title="The Market for Lemons" theme="orange">
        <p>
          Every used car on this lot is worth more to a buyer than to its owner, so every sale would make both sides better off.
          There is one catch: the owner knows whether her car is a gem or a lemon, and the buyer doesn’t. That single asymmetry
          can empty the lot.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Used-Car Lot"
          theme="orange"
          description={
            <p>
              Press Play and watch the haggling round by round. Then hide the colours to see the lot as buyers do, raise the worst
              car’s worth to see the market survive in part, and switch on inspections to rescue it.
            </p>
          }
        />
        <UsedCarLot />
        <DeepDive title="Adverse Selection" accentColor="orange">
          <p>
            A buyer who can’t tell good cars from bad will pay at most what the <em>average</em> car is worth to her. But the
            average depends on who is selling, and at a middling price the owners of the best cars would rather keep them. The
            cars on offer are a worse-than-average selection, the price drops to match, the next-best owners leave, and so on.
            Economists call this <em>adverse selection</em>: the price itself selects which goods come to market, and it selects
            the wrong ones.
          </p>
          <p>
            George Akerlof described the mechanism in “The Market for ‘Lemons’” in 1970. The paper was turned down by three
            journals. The <em>American Economic Review</em> found it trivial; the <em>Review of Economic Studies</em> rejected it
            for the same reason; and a referee at the <em>Journal of Political Economy</em> objected that if it were right, no
            goods could be traded at all, so economics would be wrong. The <em>Quarterly Journal of Economics</em> published it,
            and it became one of the most cited papers in the field. In 2001 Akerlof shared the Nobel Prize with Michael Spence and
            Joseph Stiglitz for their analyses of markets with asymmetric information, the subject of this whole module.
          </p>
          <p>
            Akerlof’s own examples went well beyond cars: health insurance for people over 65 (those most eager to buy are the
            likeliest to claim), credit in markets where lenders cannot judge borrowers, and hiring when employers rely on crude
            group statistics. Used cars were simply the clearest case.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Unraveling Staircase"
          theme="orange"
          description={
            <p>
              The same story on a chart. Each step takes this round’s price to next round’s. Push the buyer’s multiple toward 2 and
              watch the staircase slow down; lift the worth of the worst car and see where it stops.
            </p>
          }
        />
        <UnravelingStaircase />
        <DeepDive title="A Fixed Point" accentColor="orange">
          <p>
            Let quality θ be uniform between a worst car <em>a</em> and a best car <em>h</em>, worth θ to its owner and kθ to a
            buyer, with k &gt; 1. At price p the cars offered are those with θ ≤ p, whose average is (a + p)/2, so buyers will
            pay k(a + p)/2. An equilibrium is a price that reproduces itself: p = k(a + p)/2, or p* = ka/(2 − k).
          </p>
          <p>
            When the worst car is worthless (a = 0) the only fixed point is p* = 0 for any k below 2: the market collapses
            completely, even though every buyer values every car above its owner. When k ≥ 2 the average car is worth more to a
            buyer than the best car is to its owner, so all cars trade. In between, a market for the bottom slice of qualities
            survives. The staircase is the cobweb picture familiar from dynamical systems: because the curve’s slope k/2 is below 1,
            every step shrinks the distance to the fixed point by that factor.
          </p>
          <p>
            Equilibrium here means that buyers correctly anticipate the average quality offered at the going price, a rational
            expectations equilibrium. With other quality distributions there can be several self-confirming prices, as Charles
            Wilson showed in 1979, and a high-price equilibrium can coexist with a low-price one.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/supply-and-demand/surplus-and-efficiency" className="text-module hover:underline">
              Surplus and Efficiency
            </Link>{' '}
            for gains from trade when information is shared.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Inspections Save the Market"
          theme="orange"
          description={
            <p>
              Now a mechanic can certify a car’s quality for a fee. Slide the fee down from expensive to free and watch cars move
              from the driveway into the market, first the best ones with certificates, then the rest.
            </p>
          }
        />
        <InspectionStation />
        <DeepDive title="Certificates, Warranties and Reputations" accentColor="orange">
          <p>
            Inspection splits the market in two. Owners of good cars pay to prove it and sell at full value. The uncertified
            cars sell too, but at a lower price, because buyers understand that “not certified” means “not worth certifying”.
            Silence itself carries information. When proof is free this logic runs all the way down, as Sanford Grossman and
            Paul Milgrom each showed, independently and in separate papers, in 1981: the best sellers disclose, then the next best, until everyone does. Adverse selection
            unravels the market; costless disclosure unravels the secrecy.
          </p>
          <p>
            Real markets have invented many such fixes. Warranties work because they are cheap to offer on a good car and
            expensive on a lemon. Dealers and brands stake a reputation that would be lost by selling lemons. Certified
            pre-owned programs, vehicle history reports and lemon laws all shrink the gap between what the seller knows and what
            the buyer can find out. Each costs something, which is why the gains from trade with inspection fall short of the
            full-information ideal.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>When sellers know quality and buyers don’t, buyers pay for the average car on offer.</li>
          <li>Owners of the best cars withdraw, the average falls, and the market can unravel to only lemons, or to nothing.</li>
          <li>The equilibrium price is a fixed point: it must equal what the cars offered at that price are worth to buyers.</li>
          <li>Certification, warranties and reputation restore trade by making quality visible, at a cost.</li>
          <li>Akerlof’s 1970 paper, rejected three times, began the economics of asymmetric information.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
