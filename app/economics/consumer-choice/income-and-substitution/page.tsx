import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { IncomeExpansion } from '@/components/Economics/ConsumerChoice/IncomeSubstitution/IncomeExpansion';
import { SplitThePriceChange } from '@/components/Economics/ConsumerChoice/IncomeSubstitution/SplitThePriceChange';
import { TwoDemandCurves } from '@/components/Economics/ConsumerChoice/IncomeSubstitution/TwoDemandCurves';

export const metadata: Metadata = {
  title: 'Income and Substitution Effects | Consumer Choice | Economics Atlas',
  description:
    'Engel curves and the income-consumption path, an animated Hicks and Slutsky decomposition of a price change, normal, inferior and Giffen goods, and compensated demand.',
};

export default function IncomeAndSubstitutionPage() {
  return (
    <EconomicsPageLayout moduleId="consumer-choice" slug="income-and-substitution">
      <PageHeader title="Income and Substitution Effects" theme="violet">
        <p>
          When the price of rice goes up, two things happen at once. Rice becomes expensive compared with meat, and the
          buyer becomes poorer, because the same money buys less. Separating those two forces explains why demand curves
          almost always slope down, and the rare case where one does not.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="More Income, More of Everything?"
          theme="violet"
          description={
            <p>
              Sweep income from low to high and watch the best bundle trace a path, while the right-hand chart plots the
              quantity bought against income. Try all three pairs: the rice buyer&apos;s curve bends back.
            </p>
          }
        />
        <IncomeExpansion />
        <DeepDive title="Engel Curves, Normal and Inferior Goods" accentColor="violet">
          <p>
            Holding prices fixed and varying income, the best bundles form the <em>income-consumption path</em>. Plotting
            the quantity of one good against income gives its <em>Engel curve</em>, named after the nineteenth-century
            statistician Ernst Engel, who found that the share of a family&apos;s budget spent on food falls as income
            rises (Engel&apos;s law).
          </p>
          <p>
            A good is <em>normal</em> if you buy more of it when income rises, and <em>inferior</em> if you buy less.
            Inferior does not mean low quality in any absolute sense; it means a good people move away from as they can
            afford alternatives: instant noodles, bus travel, or, for very poor households, staple grains. Whether a good is
            normal or inferior depends on the buyer and on their income, as the rice curve shows: it rises, then falls.
          </p>
          <p>
            The responsiveness is measured by the <em>income elasticity</em>, the percentage change in quantity per
            percentage change in income. Cobb-Douglas tastes give an income elasticity of exactly 1 for every good;
            quasilinear tastes give 0 for coffee once the buyer can afford their preferred amount.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Split the Price Change"
          theme="violet"
          description={
            <p>
              Press Play to watch a rise in the price of rice happen in two steps. First the budget line rolls along the
              old indifference curve to the new price ratio: the substitution effect. Then it slides back in to the true new
              budget: the income effect. Compare the normal, inferior and Giffen presets.
            </p>
          }
        />
        <SplitThePriceChange />
        <DeepDive title="Hicks, Slutsky and the Signs of the Effects" accentColor="violet">
          <p>
            The <em>substitution effect</em> is the change in quantity when relative prices change but the buyer is
            compensated so that their real income is unchanged. John Hicks defined &quot;unchanged&quot; as staying on the
            same indifference curve; Eugen Slutsky, in 1915, as being just able to afford the original bundle. The two
            agree for small price changes, and Slutsky&apos;s version can be computed from observed prices and quantities
            without knowing utility.
          </p>
          <p>
            Because indifference curves are convex, the substitution effect <strong>always</strong> moves quantity opposite
            to the price: a dearer good is bought less when satisfaction is held fixed. The <em>income effect</em> can go
            either way. For a normal good it reinforces the substitution effect; for an inferior good it offsets part of
            it. For small changes the two combine in the <em>Slutsky equation</em>:
          </p>
          <p className="text-center font-mono">
            ∂x/∂p<sub>x</sub> = ∂h/∂p<sub>x</sub> − x·∂x/∂I
          </p>
          <p>
            where h is compensated demand. The first term is negative; the second is negative for a normal good and
            positive for an inferior one, and it is weighted by x, so it matters most for goods that take a large part of
            the budget.
          </p>
          <p>
            A <em>Giffen good</em> is an inferior good whose income effect is so large that it beats the substitution
            effect, and demand rises with price. Alfred Marshall attributed the idea to Robert Giffen and Victorian bread;
            the historical evidence for bread is weak. The best modern evidence comes from Robert Jensen and Nolan Miller
            (2008), who subsidized rice for very poor households in Hunan, China, and found that many bought{' '}
            <em>less</em> rice when it became cheaper, switching to meat. The rice buyer here is modelled the same way:
            meat is preferred, but going hungry is costly, so rice is the cheap way to stay fed.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Demand Curves"
          theme="violet"
          description={
            <p>
              The sky-blue curve is ordinary demand, with income fixed. The dashed teal curve is compensated demand, with
              utility fixed. Move the new price and read the substitution and income effects as horizontal gaps between
              them, then switch to the Giffen preset.
            </p>
          }
        />
        <TwoDemandCurves />
        <DeepDive title="Marshallian and Hicksian Demand" accentColor="violet">
          <p>
            <em>Marshallian</em> (ordinary) demand x(p, I) is the best bundle at given prices and income. <em>Hicksian</em>{' '}
            (compensated) demand h(p, u) is the cheapest bundle that reaches utility u at given prices; the least cost is
            the <em>expenditure function</em> e(p, u). The two are linked by duality: h(p, u) = x(p, e(p, u)), the
            cheapest way to reach u is what a buyer with exactly e(p, u) to spend would choose.
          </p>
          <p>
            Hicksian demand is the substitution effect alone, so it always slopes down. Its area to the left, between two
            prices, measures exactly how much money would compensate a buyer for a price rise, which is why welfare
            economists prefer it to ordinary demand when costing taxes and price changes. For quasilinear tastes the two
            curves coincide, and ordinary consumer surplus is exact.
          </p>
        </DeepDive>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for consumer surplus and what a price change does in a whole market.
      </p>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Engel curves show quantity against income: rising for normal goods, falling for inferior ones.</li>
          <li>A price change splits into a substitution effect (relative prices) and an income effect (purchasing power).</li>
          <li>The substitution effect always opposes the price change; the income effect&apos;s sign depends on the good.</li>
          <li>A Giffen good is so inferior that its income effect wins and demand rises with price; rice in Hunan is the best evidence.</li>
          <li>Compensated demand holds utility fixed, isolates the substitution effect, and always slopes down.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
