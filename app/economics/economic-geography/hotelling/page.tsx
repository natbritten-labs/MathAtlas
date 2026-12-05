import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BeachVendors } from '@/components/Economics/EconomicGeography/Hotelling/BeachVendors';
import { ManyVendors } from '@/components/Economics/EconomicGeography/Hotelling/ManyVendors';
import { PriceAndPlace } from '@/components/Economics/EconomicGeography/Hotelling/PriceAndPlace';

export const metadata: Metadata = {
  title: 'Ice Cream on the Beach | Economic Geography | Economics Atlas',
  description:
    'Hotelling’s linear city: two ice-cream vendors crowd into the middle of the beach, three never settle, and vendors who also compete on price flee to opposite ends.',
};

export default function HotellingPage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="hotelling">
      <PageHeader title="Ice Cream on the Beach" theme="teal">
        <p>
          Why do petrol stations, fast-food restaurants and phone shops so often cluster together, when spreading out would seem
          to give each its own customers? In 1929 Harold Hotelling put the question on a beach, with two ice-cream vendors and a
          long line of sunbathers, and found an answer that reaches all the way to politics.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Vendors, One Beach"
          theme="teal"
          description={
            <p>
              Both vendors charge the same price, so sunbathers simply walk to the nearer cart. Let the vendors compete for
              customers and watch them leapfrog toward the middle. Then put them back at the quarter marks and ask why that
              tidy arrangement does not last.
            </p>
          }
        />
        <BeachVendors />
        <DeepDive title="Hotelling’s Principle of Minimum Differentiation" accentColor="teal">
          <p>
            Harold Hotelling’s paper <em>Stability in Competition</em> (1929) imagined customers spread evenly along a line, a
            main street or a railway, buying from whichever seller is cheapest once the trip is counted. With prices fixed, a
            seller’s customers are everyone on its side of the halfway point between it and its rival. Moving toward the rival
            keeps everyone behind you and wins some of the middle, so each seller always wants to edge inward, until both stand
            back to back at the centre.
          </p>
          <p>
            That outcome is a Nash equilibrium, but a wasteful one. With the vendors at the quarter marks, each would still serve
            half the beach and nobody would walk more than 250 m; with both in the middle the average walk doubles, from 125 m to
            250 m, and the people at the ends walk half a kilometre. The vendors gain nothing from the move, yet each is driven to
            it by the fear of the other doing it first.
          </p>
          <p>
            Hotelling saw the same force everywhere: in products made too alike (his example was cider, all made equally
            sweet), in churches, and in politics, where two parties competing for votes along a left–right line converge on the
            middle. Duncan Black made it a theorem, the median voter theorem, in 1948, and Anthony Downs built a theory of party competition on it in 1957.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/social-choice/median-voter" className="text-module hover:underline">
              The Median Voter
            </Link>{' '}
            in Voting and Social Choice, and{' '}
            <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">
              Nash Equilibrium
            </Link>{' '}
            in the Game Theory module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three’s a Crowd"
          theme="teal"
          description={
            <p>
              Add more vendors. Each in turn jumps to its best spot, and the trails below record the history of the game. Compare
              two vendors with four, and then watch what happens with three.
            </p>
          }
        />
        <ManyVendors />
        <DeepDive title="Equilibria With More Sellers" accentColor="teal">
          <p>
            The tidy story of two sellers in the middle does not generalise. B. Curtis Eaton and Richard Lipsey (1975) worked out
            the equilibria with fixed prices. Four sellers pair off at the quarter marks, back to back, each pair splitting
            half the beach, and no seller can win more customers by moving. Five sellers form two outer pairs at one sixth and five sixths with one alone in the centre.
          </p>
          <p>
            Three sellers have no equilibrium at all. Whoever is in the middle has only the strip between the other two, and can
            always do better by jumping outside one of them; but then someone else is squeezed in the middle. The location game
            cycles for ever, and the braided trails in the demo are that endless chase.
          </p>
          <p>
            Even when an equilibrium exists, sellers moving one at a time need not find it. With five or six vendors here they
            tend to chase each other in clumps instead. That gap between having an equilibrium and reaching it runs through game
            theory and is one reason economists study dynamics as well as equilibria.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Competing on Price Too"
          theme="teal"
          description={
            <p>
              Now the vendors choose prices as well as places. The curves show what a sunbather pays at each cart, price plus the
              cost of the walk. Drag the carts together and watch a price war; pull them apart and prices rise. Then let the
              vendors choose where to stand.
            </p>
          }
        />
        <PriceAndPlace />
        <DeepDive title="Maximum Differentiation" accentColor="teal">
          <p>
            Hotelling also let his sellers set prices, and believed they would still cluster. Fifty years later Claude
            d’Aspremont, Jean Gabszewicz and Jacques-François Thisse (1979) found the flaw: with walking costs proportional to
            distance, there is no price equilibrium at all when the sellers are close together, because each is tempted to
            undercut the other and steal its entire market.
          </p>
          <p>
            They repaired the model by making walking cost rise with the square of the distance. Then equilibrium prices always
            exist, and with sellers at x₁ and x₂ they are p₁ = c + ⅔tΔ(1 + m) and p₂ = c + ⅔tΔ(2 − m), where Δ is the gap
            between them and m its midpoint. Prices rise with the gap: the further apart the sellers, the more each one’s nearby
            customers would rather pay a little more than walk to the rival. So each seller now wants to move away, softening the
            price competition by more than it loses in customers. They end at opposite ends of the beach.
          </p>
          <p>
            Neither extreme is best for the sunbathers. With price competition the carts end too far apart, at the ends rather
            than at the quarter marks; with fixed prices they end too close. Real markets mix both forces: shops that compete on
            price look for niches, while sellers whose prices are fixed or regulated cluster where the customers are.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/firms-and-markets/monopolistic-competition" className="text-module hover:underline">
              Monopolistic Competition
            </Link>{' '}
            for Salop’s circular city, and{' '}
            <Link href="/economics/firms-and-markets/oligopoly" className="text-module hover:underline">
              Oligopoly
            </Link>{' '}
            for the Bertrand price war.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>With fixed prices, two sellers on a line cluster in the middle: Hotelling’s principle of minimum differentiation.</li>
          <li>The clustered equilibrium doubles the average walk compared with sellers at the quarter marks.</li>
          <li>Three sellers have no stable arrangement; four and five do, but sellers moving in turn may not find it.</li>
          <li>When sellers also compete on price, closeness means a price war, so they move apart: maximum differentiation.</li>
          <li>The same logic of competition on a line explains why political parties converge on the median voter.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
