import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CoopTown } from '@/components/Economics/CyclesAndChaos/Babysitting/CoopTown';
import { SavingForSummer } from '@/components/Economics/CyclesAndChaos/Babysitting/SavingForSummer';
import { MoneyCurve } from '@/components/Economics/CyclesAndChaos/Babysitting/MoneyCurve';

export const metadata: Metadata = {
  title: 'The Babysitting Co-op | Cycles and Chaos | Economics Atlas',
  description:
    'The Capitol Hill babysitting co-op ran short of scrip and fell into a recession. Watch households with coupon wallets go out or stay in, push the co-op into a slump and out again, and see why money matters when prices are fixed.',
};

export default function BabysittingCoopPage() {
  return (
    <EconomicsPageLayout moduleId="cycles-and-chaos" slug="babysitting-coop">
      <PageHeader title="The Babysitting Co-op" theme="fuchsia">
        <p>
          In the 1970s a group of young couples on Capitol Hill in Washington ran a babysitting club. Instead of paying cash,
          members paid each other in coupons: babysit for another couple and you earn coupons; go out for the evening and you
          hand some over. It worked until there were not quite enough coupons to go round. Then something remarkable happened:
          the club fell into a recession. Nothing real had changed. Everyone still wanted evenings out, and everyone was still
          willing to babysit. The problem was money.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Week in the Co-op"
          theme="fuchsia"
          description={
            <p>
              Press Play and watch the ring of households: blue rings want a night out, amber rings offer to sit, and coupons
              float from one house to another. Then drag the coupon supply down to 1 and watch the ring turn amber. Push it up
              to 7 and see what changes.
            </p>
          }
        />
        <CoopTown />
        <DeepDive title="The Great Capitol Hill Baby-Sitting Co-op Crisis" accentColor="fuchsia">
          <p>
            The co-op had about 150 member couples, many of them young professionals working for Congress. Each coupon was
            worth half an hour of babysitting; couples received coupons when they joined and gave them back when they left. Joan
            and Richard Sweeney, both members and both economists, described what went wrong in a 1977 article in the Journal of
            Money, Credit and Banking, “Monetary Theory and the Great Capitol Hill Baby Sitting Co-op Crisis.”
          </p>
          <p>
            Because evenings out are unpredictable, couples liked to keep a reserve of coupons. When the number of coupons in
            circulation was small compared with the reserves people wanted, couples tried to build up their holdings by sitting
            more and going out less. But one couple’s evening out is another couple’s earnings: if everyone tries to earn and
            nobody spends, nobody earns. Babysitting opportunities dried up, members grew frustrated, and some left.
          </p>
          <p>
            Paul Krugman made the story famous in a 1998 essay, “Baby-Sitting the Economy”, as a parable of how an economy can
            slump for purely monetary reasons. The demo is a stylised model of the mechanism, with 24 households and illustrative
            rules, not a reconstruction of the co-op’s records.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Saving for Summer"
          theme="fuchsia"
          description={
            <p>
              This co-op runs on its own. Press “Everyone saves up for summer” and watch evenings out collapse, even though the
              coupon supply has not changed. Then cure the slump by issuing more coupons. Try overdoing it, and try taking
              coupons away.
            </p>
          }
        />
        <SavingForSummer />
        <DeepDive title="Monetary Policy in Miniature" accentColor="fuchsia">
          <p>
            Krugman imagines couples building up coupons in the winter to spend in the summer. Whatever the reason, the effect
            is the same: when the demand for reserves rises and the supply of coupons does not, activity falls. This is the{' '}
            <em>paradox of thrift</em> in its purest form. Each couple can save more coupons by going out less, but the co-op as a
            whole cannot, because the coupons only change hands.
          </p>
          <p>
            According to Krugman, the co-op’s first response was a rule requiring couples to go out more often. What actually
            worked was issuing more coupons. With more money in circulation, couples felt secure enough to spend, which gave
            others the chance to earn, and the co-op revived. That is what a central bank does when it cuts interest rates or
            expands the money supply in a recession.
          </p>
          <p>
            The opposite mistake is visible too. Flood the co-op with coupons and everyone wants to go out while hardly anyone
            wants to sit. At the fixed price of one coupon per evening the excess shows up as frustrated couples; in an economy
            with flexible prices it would show up as inflation. See also:{' '}
            <Link href="/economics/cycles-and-chaos/phillips-machine" className="text-module hover:underline">The Phillips Machine</Link>,
            where the paradox of thrift appears in water.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Money Matters When Prices Stick"
          theme="fuchsia"
          description={
            <p>
              Each point on the curve is a long run of the co-op with a different coupon supply. Slide along the hump from
              scarce to plentiful, then let the price of an evening float and compare the two curves.
            </p>
          }
        />
        <MoneyCurve />
        <DeepDive title="Neutral Money and Sticky Prices" accentColor="fuchsia">
          <p>
            Classical economics holds that money is <em>neutral</em>: double the money and, in the long run, prices double and
            nothing real changes. In the floating-price co-op that is exactly what happens. Scarce coupons make evenings cheaper
            until each household’s coupons again buy the reserve of evenings it wants, and the number of evenings out barely
            depends on the coupon supply. The price simply scales with the money, as the quantity theory of money predicts.
          </p>
          <p>
            The real co-op’s price was fixed by its rules: half an hour of sitting for one coupon. Real economies have sticky
            prices and wages too, set by contracts, menus and norms, and they adjust slowly. While they are stuck, the quantity
            of money affects how much real activity takes place. That is the core of the Keynesian case for monetary policy, and
            the reason this small club’s troubles became one of the best-known stories in economics.
          </p>
          <p>
            Krugman used the co-op to think about Japan’s long slump in the 1990s, when interest rates were near zero and
            monetary policy seemed to lose its grip. See also:{' '}
            <Link href="/economics/bubbles-and-panics" className="text-module hover:underline">Bubbles and Panics</Link>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The Capitol Hill co-op fell into a recession because members wanted to hold more coupons than existed.</li>
          <li>Everyone trying to save at once makes the club as a whole poorer: one couple’s spending is another’s income.</li>
          <li>Issuing more coupons cured the slump, a miniature of monetary policy; too many coupons cause excess demand.</li>
          <li>With a fixed price, activity peaks when the money supply matches the reserves people want to hold.</li>
          <li>When the price floats, money is roughly neutral: the price scales with the coupons and activity barely changes.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
