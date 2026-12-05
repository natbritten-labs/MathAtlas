import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CircularFlow } from '@/components/Macroeconomics/Measuring/CircularFlow';
import { ThreeWays } from '@/components/Macroeconomics/Measuring/ThreeWays';
import { ValueAdded } from '@/components/Macroeconomics/Measuring/ValueAdded';

export const metadata: Metadata = {
  title: 'Measuring an Economy | Macroeconomics | MathAtlas',
  description:
    'GDP three ways: the circular flow of income and spending, value added along a supply chain, and US GDP by spending and by income since 1929 from BEA data.',
};

export default function MeasuringAnEconomyPage() {
  return (
    <MacroeconomicsPageLayout slug="measuring-an-economy">
      <PageHeader title="Measuring an Economy" theme="blue">
        <p>
          The United States produced about thirty-one trillion dollars of goods and services in 2025. How could anyone know that?
          Nobody watches every sale. The answer is an accounting trick: every dollar spent on what an economy produces is a
          dollar of someone’s income, and every sale adds some value to what the seller bought. So GDP can be measured three
          ways, by spending, by income and by production, and all three must give the same answer.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Circular Flow"
          theme="blue"
          description={
            <p>
              Money flows from households to firms as spending and back as income. Some leaks out as saving, taxes and imports;
              some flows in as investment, government purchases and exports. Change the leakages and injections and play the
              rounds: income keeps moving until the two balance.
            </p>
          }
        />
        <CircularFlow />
        <DeepDive title="Why Spending Equals Income" accentColor="blue">
          <p>
            A firm that sells a car for $40,000 pays that money out to someone: wages to its workers, payments to its suppliers,
            interest to its lenders, and whatever is left is profit for its owners. Profit is the balancing item, so the sum of
            incomes always equals the value of what was sold. That is the identity behind the circular flow, and it is why the
            Bureau of Economic Analysis can publish gross domestic product from spending data and gross domestic income from tax
            and payroll data and expect them to agree.
          </p>
          <p>
            Write Y for income, C for consumption, S for saving, T for taxes and M for imports. Households use income for
            Y = C + S + T, counting imported goods inside C. Spending on domestic output is Y = C + I + G + X − M. Subtracting,
            S + T + M = I + G + X: leakages equal injections. In the demo this holds only once the flow has settled; in the
            national accounts it holds every year by definition, because unplanned changes in firms’ inventories count as
            investment.
          </p>
          <p>
            The idea is old. François Quesnay drew a zigzag <em>Tableau économique</em> of flows between farmers, landlords and
            artisans in 1758, and the modern accounts were built in the 1930s by Simon Kuznets for the US Commerce Department and
            by Richard Stone and James Meade in Britain, when the Depression made governments desperate to know how big the
            collapse was. Kuznets won the 1971 Nobel Prize and Stone the 1984 prize largely for this work.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Value Added"
          theme="blue"
          description={
            <p>
              Follow a sandwich from the wheat field to the café. Set what each business charges and compare adding up every sale
              with adding up only what each stage adds. Then import the wheat.
            </p>
          }
        />
        <ValueAdded />
        <DeepDive title="Final Goods, Intermediate Goods and What GDP Leaves Out" accentColor="blue">
          <p>
            GDP is the market value of all <em>final</em> goods and services produced within a country in a period. Flour sold to
            a bakery is an intermediate good, already inside the price of the bread; counting both would count the flour twice.
            Measuring value added at every stage sidesteps the problem without anyone needing to know which sales are final.
          </p>
          <p>
            Some things are deliberately in, and some deliberately out. Owner-occupied housing is in: the BEA imputes the rent
            homeowners pay themselves. Used goods are out, because they were counted when new; only the dealer’s margin is new
            production. Financial transfers such as pensions and unemployment benefits are out, because nothing is produced in
            exchange. Household work, volunteering and leisure are out altogether, as is the depletion of natural resources,
            which is why GDP is a measure of market production and not of welfare.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="US GDP, Three Ways"
          theme="blue"
          description={
            <p>
              Real data for every year since 1929. The top bars split GDP by who spent it and GDI by who earned it; the chart
              follows each spending share across the century. Drag across the chart or move the slider to change the year.
            </p>
          }
        />
        <ThreeWays />
        <DeepDive title="The Statistical Discrepancy and the Income Side" accentColor="blue">
          <p>
            In practice the two sides never match exactly, because they are built from different sources: retail sales, shipments
            and government budgets for spending; tax returns, payroll records and company reports for income. The BEA publishes
            the gap as the <em>statistical discrepancy</em>. It is usually under 1% of GDP, but it can move by enough to change
            the story. In 2022, for example, the first estimates showed real GDP falling for two quarters in a row while GDI kept
            rising, fuelling a debate about whether the US was in recession; later revisions erased the second fall.
          </p>
          <p>
            The shares tell a long history. Investment, the most volatile component, fell from 16% of GDP in 1929 to under 2% in
            1932. Government purchases rose above 40% during the Second World War. Since the 1980s net exports have been
            negative, meaning Americans buy more than they produce and borrow the difference from abroad. On the income side,
            compensation of employees, wages, salaries and benefits, has been roughly half of GDI for decades.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>GDP is the market value of final goods and services produced in a country over a period.</li>
          <li>Every dollar spent is a dollar of income, so GDP can be measured by spending (C + I + G + X − M) or by income.</li>
          <li>Adding up value added at each stage of production gives the same total without double counting.</li>
          <li>In the circular flow, income settles where leakages (saving, taxes, imports) equal injections (investment, government, exports).</li>
          <li>Consumption is about two-thirds of US spending, and compensation about half of income.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/real-and-nominal" className="text-module hover:underline">
            Real and Nominal
          </Link>{' '}
          for taking inflation out of GDP, and the{' '}
          <Link href="/cycles-and-chaos/multiplier-accelerator" className="text-module hover:underline">
            Multiplier and the Accelerator
          </Link>{' '}
          for what happens when investment reacts to the flow.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
