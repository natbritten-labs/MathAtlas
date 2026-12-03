import React from 'react';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RentControl } from '@/components/Economics/SupplyAndDemand/PriceControls/RentControl';
import { PriceFloor } from '@/components/Economics/SupplyAndDemand/PriceControls/PriceFloor';
import { GasLines } from '@/components/Economics/SupplyAndDemand/PriceControls/GasLines';

export const metadata: Metadata = {
  title: 'Price Ceilings and Floors | Supply and Demand | Economics Atlas',
  description:
    'Rent control, minimum wages, farm price supports and gasoline lines: how binding price controls create shortages, gluts, queues and deadweight loss.',
};

export default function PriceControlsPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="price-controls">
      <PageHeader title="Price Ceilings and Floors" theme="amber">
        <p>
          Governments often decide that a market price is too high or too low and set a legal limit. A cap on rents, a
          minimum wage, a guaranteed price for milk: each one helps some people, and each one leaves the market unable to
          clear. These demos show what fills the gap.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rent Control"
          theme="amber"
          description={
            <p>
              Drag the rent cap below the market rent and watch the shortage open. Switch to the long run, when landlords can
              convert, sell or stop building, and see the same cap do more damage. Then hand out the apartments by lottery.
            </p>
          }
        />
        <RentControl />
        <DeepDive title="Price Ceilings and Their Hidden Costs" accentColor="amber">
          <p>
            A <em>price ceiling</em> is a legal maximum price. Set above the equilibrium it does nothing; set below it, it{' '}
            <em>binds</em>. At the capped price buyers want more than sellers offer, and since nobody can be made to sell,
            the quantity traded is the quantity supplied. The result is a <em>shortage</em>, and a deadweight loss: the
            units between the capped quantity and the equilibrium would have been worth more to renters than they cost
            landlords, but are not supplied.
          </p>
          <p>
            Renters who get a controlled apartment gain the difference between the old and new rent; landlords lose it, plus
            the surplus on the apartments they withdraw. The demo assumes, generously, that the scarce apartments go to the
            renters who value them most. In practice they go to whoever is already living in them, whoever finds them first
            or whoever knows the landlord. A lottery is the simplest version of that misallocation, and it lowers renters’
            surplus further: someone who would pay $2,800 can lose out to someone who would pay $1,400.
          </p>
          <p>
            And the gap between the cap and what the marginal renter would pay does not simply vanish. It shows up as hours
            of searching, waiting lists, key money paid under the table, and landlords skimping on maintenance, since they no
            longer need to compete for tenants. Supply is far more elastic in the long run, as buildings are converted to
            condominiums or offices and fewer are built, so the shortage grows with time.
          </p>
          <p>
            Rent control is one of the few policies on which economists across the political spectrum mostly agree, in its
            simple form at least. A 2019 study of San Francisco by Rebecca Diamond, Tim McQuade and Franklin Qian found that
            extending rent control helped the tenants covered, but landlords responded by converting and redeveloping, cutting
            the supply of rental housing by 15% and pushing up rents elsewhere in the city. Modern “second-generation” rent
            regulations, which cap increases for sitting tenants but let rents reset between tenancies, are designed to soften
            these effects.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Minimum Wages and Price Supports"
          theme="amber"
          description={
            <p>
              Raise the floor above the market price and a glut opens: workers who cannot find jobs, or milk nobody buys. In the
              milk market, let the government buy the surplus and watch the bill.
            </p>
          }
        />
        <PriceFloor />
        <DeepDive title="Price Floors, From Labour to Butter Mountains" accentColor="amber">
          <p>
            A <em>price floor</em> is a legal minimum price. When it binds, sellers want to sell more than buyers want to buy:
            a <em>surplus</em> or glut. Only the quantity demanded is traded, and the triangle of trades that would have been
            worth making is lost, exactly mirroring a ceiling.
          </p>
          <p>
            In a labour market the roles are reversed from what you might expect: workers are the sellers and employers the
            buyers. A minimum wage above the market wage raises pay for those who keep their jobs and, in this competitive
            model, reduces the number of jobs. The glut of labour is unemployment.
          </p>
          <p>
            The real evidence is more nuanced. David Card and Alan Krueger’s 1994 study compared fast-food restaurants in New
            Jersey, which raised its minimum wage, with neighbouring Pennsylvania, which did not, and found no fall in
            employment. Many later studies find small effects for moderate increases. One explanation is <em>monopsony</em>:
            when employers have some power to set wages, as many do, a minimum wage can raise both pay and employment, up to
            a point. Card shared the 2021 Nobel prize partly for this work. Large increases relative to local wages remain
            more contested.
          </p>
          <p>
            Farm price supports usually come with a promise to buy whatever is not sold. That turns the glut into a stockpile:
            in the 1980s the European Community held over a million tonnes of surplus butter, the “butter mountain”, along
            with lakes of wine and milk. Producers gain, consumers pay higher prices, and taxpayers pay for the surplus,
            which is why the European Union moved to direct payments to farmers instead.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Waiting in Line"
          theme="amber"
          description={
            <p>
              Cap the price of gasoline and watch the line at the pump. Drivers pay less in money but spend time waiting, and the
              full price, money plus time, ends up higher than the market price.
            </p>
          }
        />
        <GasLines />
        <DeepDive title="Queues and the Full Price" accentColor="amber">
          <p>
            Under a binding ceiling something other than money must decide who gets the scarce goods, and very often it is
            time. If drivers compete by arriving early and waiting, the line grows until the cost of the wait makes the
            marginal driver indifferent: the money price plus the waiting cost equals the <em>full price</em>, the price at
            which buyers would want only the quantity available. On the chart that is the height of the demand curve above the
            quantity supplied.
          </p>
          <p>
            The striking result is that drivers as a group can end up paying more in total than they would without the cap.
            The money they save at the pump is spent standing in line, and unlike a higher price, time spent waiting is not
            received by anyone: the grey rectangle is lost on top of the usual deadweight triangle.
          </p>
          <p>
            The United States controlled gasoline prices through the 1970s. During the oil shocks of 1973 and 1979 there were
            hours-long lines, odd-even rationing by number plate, and stations with “no gas” signs. When the controls were
            removed in 1981 the lines vanished. The same mechanism shows up wherever prices are held below market levels, from
            bread queues in the Soviet Union to tickets for popular concerts sold at face value.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A ceiling below equilibrium creates a shortage; a floor above it creates a glut. Controls that do not bind do nothing.</li>
          <li>Both cut the quantity traded and create a deadweight loss.</li>
          <li>Who gets the scarce good matters: random rationing, search and queues add losses on top of the triangle.</li>
          <li>Supply and demand are more elastic in the long run, so the damage from controls grows over time.</li>
          <li>Real labour markets are not always competitive, which is why minimum wage effects are an empirical question.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
