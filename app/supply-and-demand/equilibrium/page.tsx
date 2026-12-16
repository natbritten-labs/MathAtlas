import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { SupplyAndDemandPageLayout } from '@/components/SupplyAndDemand/SupplyAndDemandPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PriceAdjustment } from '@/components/SupplyAndDemand/Equilibrium/PriceAdjustment';
import { DoubleShift } from '@/components/SupplyAndDemand/Equilibrium/DoubleShift';
import { Cobweb } from '@/components/SupplyAndDemand/Equilibrium/Cobweb';

export const metadata: Metadata = {
  title: 'Market Equilibrium | Supply and Demand | MathAtlas',
  description:
    'Watch shortages and surpluses push a price to equilibrium, shift demand and supply to see the new outcome, and trace the cobweb cycles of farm markets.',
};

export default function EquilibriumPage() {
  return (
    <SupplyAndDemandPageLayout slug="equilibrium">
      <PageHeader title="Market Equilibrium" theme="amber">
        <p>
          Put buyers and sellers in the same market and one price stands out: the one at which the amount buyers want is
          exactly the amount sellers offer. Nobody calculates it or announces it. Shortages and surpluses push the price
          towards it, as you can watch here, and when the curves shift, it moves.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Finding the Price"
          theme="amber"
          description={
            <p>
              Drag the price anywhere and let the market adjust. Below equilibrium a shortage pushes the price up; above it a
              surplus pushes it down. Turn up how hard sellers react and watch the price overshoot.
            </p>
          }
        />
        <PriceAdjustment />
        <DeepDive title="Equilibrium, Shortage and Surplus" accentColor="amber">
          <p>
            A market is in <em>equilibrium</em> at the price where quantity demanded equals quantity supplied, the{' '}
            <em>market-clearing</em> price. With demand P = a − bQ and supply P = c + dQ, setting the two prices equal gives
            Q* = (a − c)/(b + d), and P* follows from either curve. In the demo, demand P = 8 − 0.5Q meets supply P = 1 + 0.2Q at
            10 thousand cups and $3.
          </p>
          <p>
            Below P* there is a <em>shortage</em> (excess demand): some buyers who would happily pay the going price cannot
            find a seller, and sellers notice they could charge more. Above P* there is a <em>surplus</em> or{' '}
            <em>glut</em> (excess supply): sellers are stuck with stock and undercut each other. Only at P* does nobody have
            a reason to change what they are doing.
          </p>
          <p>
            Léon Walras imagined an auctioneer calling out prices and raising them when demand exceeds supply, a process
            called <em>tâtonnement</em> (“groping”), which the demo animates. The rule here moves the price by a fixed
            fraction of the gap each round. If that fraction is too large, the price jumps past equilibrium and zigzags;
            push it further and it would never settle. Real markets have no auctioneer, but stock exchanges, auctions and
            even shop managers marking down unsold stock all do some version of this groping.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When the Curves Move"
          theme="amber"
          description={
            <p>
              Shift demand, supply or both and compare the new equilibrium with the old. The table lights up what theory can
              predict for sure, and where the answer depends on which shift is bigger.
            </p>
          }
        />
        <DoubleShift />
        <DeepDive title="Comparative Statics" accentColor="amber">
          <p>
            Comparing two equilibria, before and after a change, is called <em>comparative statics</em>. It is the most used
            tool in the supply-and-demand kit, and it takes just four rules:
          </p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Demand rises: price and quantity both rise.</li>
            <li>Demand falls: price and quantity both fall.</li>
            <li>Supply rises: price falls, quantity rises.</li>
            <li>Supply falls: price rises, quantity falls.</li>
          </ul>
          <p>
            When both curves shift, combine the rules. If they push a variable in the same direction, its direction is
            certain; if they push it in opposite directions, the answer depends on the sizes. Incomes rising and a frost in
            Brazil both raise the price of coffee, but one raises quantity while the other lowers it, so what happens to
            quantity is an empirical question.
          </p>
          <p>
            Comparative statics also works backwards. If the price of coffee and the amount sold both went up, demand must
            have increased (a supply shift alone would move them in opposite directions). This is how economists read news:
            the pattern of price and quantity changes reveals which curve moved.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Cobweb"
          theme="amber"
          description={
            <p>
              Farmers plant this year for the price they saw last year. Plant and harvest year by year and watch price and
              quantity spiral around the equilibrium. Make farmers more responsive than buyers and the spiral turns outwards.
            </p>
          }
        />
        <Cobweb />
        <DeepDive title="Lags, Expectations and Hog Cycles" accentColor="amber">
          <p>
            The first two demos assume the market adjusts instantly. Many markets have lags: crops are planted months before
            they are sold, pigs take a year to raise, engineers take years to train. In the <em>cobweb model</em> producers
            expect this year’s price to equal last year’s. A high price leads to heavy planting, a glut, a low price, light
            planting, a shortage, a high price, and so on.
          </p>
          <p>
            Each year the gap from equilibrium is multiplied by minus the ratio of the slopes, b/d, which with the curves
            drawn through the same point is the ratio of the supply elasticity to the demand elasticity. If supply is less
            elastic than demand the cycles die out; if more elastic they grow; if equal they repeat for ever. The growth
            has a limit, though: a price can’t fall below zero, and in the demo a bust that hits $0 ends the
            growth and locks the market into a two-year cycle between $0 and the most any buyer will pay.
          </p>
          <p>
            Economists in the 1920s and 1930s noticed regular cycles in pig prices in Germany and the United States, and in
            1938 Mordecai Ezekiel gave the theory its name in “The Cobweb Theorem”. The model’s weak point is that farmers
            never learn: they keep expecting last year’s price despite years of being wrong. John Muth’s 1961 theory of{' '}
            <em>rational expectations</em> began as a critique of exactly this assumption, and storage, futures markets and
            better forecasts all damp real cycles.
          </p>
          <p>
            Mathematically the cobweb is a linear <em>difference equation</em>, the discrete cousin of the differential
            equations in{' '}
            <ModuleLink href="/diff-equations">
              Differential Equations
            </ModuleLink>
            : the deviation from equilibrium is multiplied by a fixed factor each period, so it shrinks when that factor is
            smaller than one in size and grows when it is larger.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Equilibrium is where quantity demanded equals quantity supplied; there nobody has a reason to change the price.</li>
          <li>Shortages push prices up and surpluses push them down, without anyone being in charge.</li>
          <li>A demand shift moves price and quantity together; a supply shift moves them in opposite directions.</li>
          <li>When both curves shift, only one of price and quantity has a predictable direction.</li>
          <li>With production lags, prices can cycle around equilibrium, damping or growing with the ratio of elasticities.</li>
        </ul>
      </SummaryCard>
    </SupplyAndDemandPageLayout>
  );
}
