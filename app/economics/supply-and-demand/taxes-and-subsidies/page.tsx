import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TaxWedge } from '@/components/Economics/SupplyAndDemand/Taxes/TaxWedge';
import { TaxIncidence } from '@/components/Economics/SupplyAndDemand/Taxes/TaxIncidence';
import { Subsidy } from '@/components/Economics/SupplyAndDemand/Taxes/Subsidy';

export const metadata: Metadata = {
  title: 'Taxes and Subsidies | Supply and Demand | Economics Atlas',
  description:
    'The tax wedge, tax revenue and deadweight loss, the Laffer curve, who really bears a tax, and why a subsidy costs more than it delivers.',
};

export default function TaxesAndSubsidiesPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="taxes-and-subsidies">
      <PageHeader title="Taxes and Subsidies" theme="amber">
        <p>
          A tax on gasoline is collected from stations, but does that mean stations pay it? Not necessarily. A tax drives a
          wedge between what buyers pay and what sellers keep, and where the wedge lands depends on the curves, not on the
          law. A subsidy is the same wedge pointing the other way.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Tax Wedge"
          theme="amber"
          description={
            <p>
              Raise the tax per gallon and watch the wedge open between the price drivers pay and the price stations keep. Switch
              who hands the tax over and see that nothing changes. On the right, follow revenue and deadweight loss as the tax
              grows.
            </p>
          }
        />
        <TaxWedge />
        <DeepDive title="Revenue, Deadweight Loss and the Laffer Curve" accentColor="amber">
          <p>
            A per-unit tax of t means buyers pay a price P<sub>b</sub> and sellers keep P<sub>s</sub> = P<sub>b</sub> − t. The
            quantity traded is the one at which demand at P<sub>b</sub> equals supply at P<sub>s</sub>: on the chart, the place
            where the vertical gap between the curves is exactly t. If the law makes sellers pay, the supply curve shifts up by
            t; if buyers pay, demand shifts down by t. Both land at the same quantity and the same two prices. The legal
            assignment of a tax, its <em>statutory incidence</em>, does not decide who bears it.
          </p>
          <p>
            Tax revenue is the violet rectangle, t times the quantity still traded. The rose triangle is the{' '}
            <em>deadweight loss</em> or <em>excess burden</em>: trades that no longer happen, so nobody, not even the
            government, gets their surplus. With linear curves it equals t²/(2(b + d)), so it grows with the square of the
            tax. Doubling a tax quadruples its deadweight loss, which is why economists prefer broad bases with low rates
            to narrow bases with high ones.
          </p>
          <p>
            Revenue first rises with the tax, then falls as the quantity traded shrinks, reaching zero when the tax closes off
            the market entirely. That hump is the <em>Laffer curve</em>, named after Arthur Laffer, who is said to have sketched
            it on a napkin in 1974, though the idea goes back to Ibn Khaldun and Adam Smith. The curve itself is uncontroversial;
            the argument is always about which side of the peak a real tax is on.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Really Pays?"
          theme="amber"
          description={
            <p>
              Keep the tax fixed and change how elastic demand and supply are. The bar shows how the tax is split between buyers
              and sellers. Try the presets for cigarettes, luxury boats and land.
            </p>
          }
        />
        <TaxIncidence />
        <DeepDive title="Tax Incidence" accentColor="amber">
          <p>
            The <em>economic incidence</em> of a tax is who ends up worse off: how far the buyers’ price rises and how far the
            sellers’ price falls. For a small tax the buyers’ share is E<sub>s</sub>/(E<sub>s</sub> + |E<sub>d</sub>|), where
            E<sub>s</sub> and E<sub>d</sub> are the elasticities of supply and demand. The side that is less able to walk away
            from the market bears more of the tax.
          </p>
          <p>
            This explains a lot of real policy. Cigarette taxes are paid largely by smokers. Payroll taxes, split by law between
            employers and workers, fall mostly on workers in most studies, because the supply of labour is less elastic than
            the demand for it. And Henry George argued in <em>Progress and Poverty</em> (1879) that a tax on land values would
            fall entirely on landowners and cause no deadweight loss at all, since the supply of land cannot shrink.
          </p>
          <p>
            The 1991 US luxury tax on yachts over $100,000 is the cautionary tale. It was meant to tax the rich, but wealthy
            buyers simply bought fewer new boats, bought abroad or bought used. Sales of new yachts fell sharply, boatbuilders
            laid off thousands of workers, and Congress repealed the tax in 1993.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Subsidies"
          theme="amber"
          description={
            <p>
              Now the government pays a subsidy on each electric bike. Slide it up and watch the government’s spending box split
              into buyers’ gains, sellers’ gains and a triangle that no one receives.
            </p>
          }
        />
        <Subsidy />
        <DeepDive title="The Arithmetic of a Subsidy" accentColor="amber">
          <p>
            A per-unit subsidy s is a negative tax: sellers receive P<sub>s</sub> = P<sub>b</sub> + s. The quantity rises past the
            equilibrium, buyers pay less and sellers receive more, and how the benefit divides depends on the elasticities in
            exactly the same way as a tax. A rebate paid to buyers and a payment to manufacturers end in the same place.
          </p>
          <p>
            The government spends s times the new, larger quantity. Buyers gain the blue area and sellers the orange, but
            together these fall short of the spending by the rose triangle, which is the cost of the extra units whose cost of
            production exceeds what their buyers are willing to pay. So, judged within this market alone, a subsidy creates a
            deadweight loss just as a tax does, also growing with the square of its size.
          </p>
          <p>
            That is not the end of the argument. If a good benefits people other than its buyer, such as cleaner air from fewer
            car trips or a vaccination that protects neighbours too, the demand curve understates its value to society. A
            subsidy can then <em>correct</em> the market and increase total surplus, just as a tax on pollution can. These{' '}
            <em>externalities</em> are the main economic case for both taxes and subsidies beyond raising revenue.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A tax drives a wedge between the price buyers pay and the price sellers keep; who hands it over makes no difference.</li>
          <li>Tax revenue is the wedge times the quantity still traded; deadweight loss grows with the square of the tax.</li>
          <li>Revenue rises and then falls as the tax increases: the Laffer curve.</li>
          <li>The less elastic side of the market bears more of a tax, in the ratio of the other side’s elasticity.</li>
          <li>A subsidy costs more than the gains it creates in its own market, unless it corrects an externality.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/economics/firms-and-markets" className="text-module hover:underline">
            Firms and Markets
          </Link>{' '}
          for markets where sellers have the power to set prices.
        </p>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
