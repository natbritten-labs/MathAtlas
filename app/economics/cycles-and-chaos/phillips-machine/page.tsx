import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PhillipsMachine } from '@/components/Economics/CyclesAndChaos/PhillipsMachine/PhillipsMachine';
import { MultiplierCascade } from '@/components/Economics/CyclesAndChaos/PhillipsMachine/MultiplierCascade';
import { ParadoxOfThrift } from '@/components/Economics/CyclesAndChaos/PhillipsMachine/ParadoxOfThrift';

export const metadata: Metadata = {
  title: 'The Phillips Machine | Cycles and Chaos | Economics Atlas',
  description:
    'Bill Phillips’s 1949 hydraulic computer of the economy: turn the tax, saving and spending valves and watch the national-income tank settle at the multiplier, see the multiplier as a cascade of spending rounds, and the paradox of thrift in water.',
};

export default function PhillipsMachinePage() {
  return (
    <EconomicsPageLayout moduleId="cycles-and-chaos" slug="phillips-machine">
      <PageHeader title="The Phillips Machine" theme="fuchsia">
        <p>
          In 1949 a New Zealand student at the London School of Economics built an economy out of plastic tanks, pipes and
          valves. Coloured water stood for money. It flowed down as income, drained off into taxes, saving and imports, and was
          pumped back up as spending. Turn a valve and the water levels found a new balance. Bill Phillips’s machine was a
          working analogue computer of the Keynesian economy, and it made the circular flow of income something you could
          watch.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Machine"
          theme="fuchsia"
          description={
            <p>
              Follow the water: spending pours into the national-income tank, income drains from its base through the tax,
              saving and import valves, and consumption is pumped back to the top. Raise government spending and watch the
              level rise to the dashed line. Then open the saving valve wider, and raise taxes.
            </p>
          }
        />
        <PhillipsMachine />
        <DeepDive title="Bill Phillips and MONIAC" accentColor="fuchsia">
          <p>
            Alban William Phillips, born in 1914, had an unusual route into economics. He left school in New Zealand, worked as
            an electrician and, by some accounts, a crocodile hunter in Australia, travelled across China and Russia to Britain,
            and spent much of the Second World War as a prisoner of the Japanese. Afterwards he studied sociology at the LSE,
            found economics confusing, and realised that its stocks and flows behaved like the hydraulic systems he knew as an
            engineer.
          </p>
          <p>
            With help from the economist Walter Newlyn he built the first machine in a garage in Croydon in 1949 and
            demonstrated it at the LSE, where it was an immediate sensation. It became known as MONIAC, the Monetary National
            Income Analogue Computer. About a dozen were built for universities, central banks and companies, and some were made
            to be linked together to model trade between countries. Several survive, including working machines at the Reserve
            Bank of New Zealand Museum in Wellington and at the University of Cambridge, and one in London’s Science Museum.
          </p>
          <p>
            Phillips became better known for something else. In 1958 he published the curve relating unemployment to the rate
            of change of money wages in Britain over almost a century: the Phillips curve, the same relationship that drives
            the wage share in{' '}
            <Link href="/economics/cycles-and-chaos/goodwin-cycle" className="text-module hover:underline">the Goodwin cycle</Link>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Multiplier, Round by Round"
          theme="fuchsia"
          description={
            <p>
              Ten units of new spending pour into the first basin. Watch part of each basin spill into the next as someone
              else’s income while the rest drips away as taxes, saving and imports. Follow the running total below, then open
              the leaks wider and pour again.
            </p>
          }
        />
        <MultiplierCascade />
        <DeepDive title="A Geometric Series in Disguise" accentColor="fuchsia">
          <p>
            The multiplier was introduced by Richard Kahn in 1931 and made central by Keynes in 1936. If each unit of income
            leads to a fraction r of new spending at home, then an injection of 10 creates income of 10 in the first round, 10r
            in the second, 10r² in the third, and so on. The total is 10 × (1 + r + r² + …) = 10/(1 − r). With 20% taxes and a
            quarter of disposable income saved or spent on imports, r = 0.8 × 0.75 = 0.6 and the multiplier is 2.5.
          </p>
          <p>
            In the machine the same sum appears without any rounds at all. The income tank keeps rising until the water
            draining out through the leaks equals the water pouring in from investment, government and exports; that level is
            the multiplier times the injections. Phillips’s machine solved the equations by letting gravity balance the flows.
          </p>
          <p>
            Real multipliers are hotly debated, and estimates for government spending range from well below 1 to above 2.
            They are larger when interest rates are stuck near zero and there is idle capacity, and smaller when a central bank
            raises rates in response or when people expect higher taxes later. The water model leaves all of that out. See also:{' '}
            <Link href="/economics/cycles-and-chaos/multiplier-accelerator" className="text-module hover:underline">The Multiplier and the Accelerator</Link>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Paradox of Thrift"
          theme="fuchsia"
          description={
            <p>
              A simple economy with no government: income leaks only into saving. Press “Everyone saves twice as much” and
              watch saving jump, then income fall, then saving drift back to exactly where it started.
            </p>
          }
        />
        <ParadoxOfThrift />
        <DeepDive title="When Virtue Becomes a Vice" accentColor="fuchsia">
          <p>
            For a single household, saving more means having more. For a whole economy it need not. If everyone spends less,
            incomes fall, because spending is income. In the machine income keeps falling until saving out of the smaller income
            once again matches investment. Total saving ends where it began, and the economy is poorer. This is a{' '}
            <em>fallacy of composition</em>: what is true for each part is false for the whole.
          </p>
          <p>
            The idea is old. Bernard Mandeville’s <em>Fable of the Bees</em> (1714) told of a hive that collapsed when its bees
            became frugal, and Keynes gave the argument its modern form in 1936. It applies most strongly in a slump, when
            interest rates cannot fall to encourage investment, and it is the same mechanism that sank the{' '}
            <Link href="/economics/cycles-and-chaos/babysitting-coop" className="text-module hover:underline">babysitting co-op</Link>.
          </p>
          <p>
            Over longer horizons, and when the economy is at full capacity, the classical view reasserts itself: saving finances
            investment, and higher saving can mean more capital and higher future incomes. Which view applies depends on whether
            the economy is short of demand or short of capacity.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Bill Phillips built a hydraulic model of the economy in 1949, with water flows standing for money flows.</li>
          <li>National income settles where leakages (taxes, saving, imports) equal injections (investment, government, exports).</li>
          <li>That level is the multiplier times the injections: the sum of ever-smaller rounds of re-spending.</li>
          <li>Higher tax, saving or import rates mean bigger leaks, a smaller multiplier and a lower income for the same injections.</li>
          <li>When everyone tries to save more, income falls until saving is back to what it was: the paradox of thrift.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
