import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OwnDemand } from '@/components/Economics/FirmsAndMarkets/MonopolisticCompetition/OwnDemand';
import { LongRunTangency } from '@/components/Economics/FirmsAndMarkets/MonopolisticCompetition/LongRunTangency';
import { SalopCircle } from '@/components/Economics/FirmsAndMarkets/MonopolisticCompetition/SalopCircle';

export const metadata: Metadata = {
  title: 'Monopolistic Competition | Firms and Markets | Economics Atlas',
  description:
    'Sell a product a little different from everyone else’s: your own demand curve and markup, entry until demand is tangent to average cost, excess capacity, and Salop’s circular city of coffee shops.',
};

export default function MonopolisticCompetitionPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="monopolistic-competition">
      <PageHeader title="Monopolistic Competition" theme="emerald">
        <p>
          Walk down a busy street: restaurants, hair salons, coffee shops, bakeries. There are many of them and anyone can open
          another, as in perfect competition. But no two are quite the same, so each has a little pricing power, as a monopoly
          does. Edward Chamberlin and Joan Robinson, working separately, both described this middle ground in 1933.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Your Own Demand Curve"
          theme="emerald"
          description={
            <p>
              A bakery with a signature sourdough. Raise its price and some customers leave for other bakeries, but its regulars
              stay. Make the loaf more or less distinctive and watch the markup between price and marginal cost.
            </p>
          }
        />
        <OwnDemand />
        <DeepDive title="Product Differentiation and the Markup" accentColor="emerald">
          <p>
            <em>Product differentiation</em> is anything that makes buyers see one seller’s product as different from another’s:
            location, quality, recipe, brand, service, opening hours. Because of it, a firm faces its own downward-sloping demand
            curve rather than a horizontal one. Close substitutes still exist, so the curve is flatter (more elastic) than a true
            monopolist’s.
          </p>
          <p>
            The firm behaves like a small monopolist: it produces where marginal revenue equals marginal cost and charges the
            price its demand curve allows. The markup over marginal cost depends on how distinctive the product is, through the
            Lerner rule (P − MC)/P = 1/elasticity. A nearly generic loaf faces very elastic demand and earns a thin markup; a
            beloved one can charge well above cost.
          </p>
          <p>
            This is also why firms spend so much on advertising and branding. Unlike a wheat farmer, a differentiated firm gains
            from persuading customers that its product has no perfect substitute, which steepens its demand curve.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Entry Until the Curves Touch"
          theme="emerald"
          description={
            <p>
              Three bakeries are making healthy profits. Let new ones open, each with its own speciality, and watch every
              bakery’s demand curve slide left until it barely touches the average cost curve. Compare the final output with the
              efficient scale.
            </p>
          }
        />
        <LongRunTangency />
        <DeepDive title="The Tangency Solution and Excess Capacity" accentColor="emerald">
          <p>
            Short-run profits attract entrants with their own variations. Each newcomer takes some customers from everyone, so each
            existing firm’s demand curve shifts left (and in practice becomes flatter, as substitutes multiply). Entry continues
            until profit is zero. Since the firm is choosing its best price, zero profit means the demand curve can touch the
            average total cost curve but never rise above it: it is <em>tangent</em> to ATC. This is Chamberlin’s tangency
            solution.
          </p>
          <p>
            Because the demand curve slopes down, the point of tangency is on the downward-sloping part of ATC, to the left of its
            minimum. So in the long run, unlike perfect competition, price exceeds marginal cost (a markup remains), and each firm
            produces less than its efficient scale. Chamberlin called this gap <em>excess capacity</em>: too many half-empty
            restaurants, each with spare tables.
          </p>
          <p>
            Is that wasteful? Not necessarily. Fewer, bigger firms could each produce more cheaply, but there would be less variety,
            and people value variety. Joan Robinson’s <em>The Economics of Imperfect Competition</em> and Chamberlin’s{' '}
            <em>The Theory of Monopolistic Competition</em> both appeared in 1933 and started a long debate about that trade-off.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Coffee Shops Round a Lake"
          theme="emerald"
          description={
            <p>
              Customers live all round a lake and walk to whichever coffee shop is cheapest once the walk is counted. Add shops and
              watch prices fall and profits shrink. Let shops open freely, then compare with the number that would minimise rent plus
              walking for everyone.
            </p>
          }
        />
        <SalopCircle />
        <DeepDive title="Salop’s Circular City" accentColor="emerald">
          <p>
            Steven Salop’s 1979 model makes differentiation concrete: the difference between shops is where they are. Customers are
            spread evenly round a circle and pay a travel cost t per unit of distance. With n evenly spaced shops, each shop’s
            nearest rivals are 1/n away, and in equilibrium every shop charges marginal cost plus t/n. More shops mean shorter walks
            and smaller markups.
          </p>
          <p>
            Each shop sells to 1/n of the customers, so with free entry, shops open until t·L/n² equals the fixed cost F, giving
            n = √(tL/F). The number that minimises society’s total cost, rent nF plus the average walk tL/(4n), is exactly half
            that. The market gives <em>too many</em> shops, because a new shop counts the customers it steals from rivals as profit,
            while for society they only save a slightly shorter walk.
          </p>
          <p>
            The general lesson, explored by Avinash Dixit, Joseph Stiglitz and Michael Spence in the 1970s, is that free entry with
            differentiated products need not give the right amount of variety: there can be too many firms or too few, depending on
            how much buyers value the new products compared with the business they steal. The same reasoning is used for radio
            stations, airline schedules and the placement of shops along a high street, following Harold Hotelling’s 1929 model of
            competition along a line.
          </p>
          <p>
            See also: <Link href="/economics/consumer-choice" className="text-module hover:underline">Consumer Choice</Link> for how
            buyers choose among goods, and <Link href="/game-theory" className="text-module hover:underline">Game Theory</Link> for
            strategic location choices.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Monopolistic competition combines many firms and free entry with differentiated products.</li>
          <li>Each firm faces its own downward-sloping demand, sets MR = MC, and charges a markup over marginal cost.</li>
          <li>Entry drives long-run profit to zero, where demand is tangent to average total cost.</li>
          <li>In the long run price exceeds marginal cost and firms operate with excess capacity: the cost of variety.</li>
          <li>Free entry need not give the efficient number of firms; in Salop’s circular city it gives twice the optimum.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
