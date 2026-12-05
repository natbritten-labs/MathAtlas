import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { UtilityHill } from '@/components/Economics/ConsumerChoice/shared/UtilityHill';
import { IndifferenceMap } from '@/components/Economics/ConsumerChoice/Preferences/IndifferenceMap';
import { TradingDownTheCurve } from '@/components/Economics/ConsumerChoice/Preferences/TradingDownTheCurve';

export const metadata: Metadata = {
  title: 'Preferences and Utility | Consumer Choice | Economics Atlas',
  description:
    'A 3D utility hill whose contour lines are indifference curves, indifference maps for substitutes, complements, Cobb-Douglas and quasilinear tastes, and diminishing marginal rate of substitution.',
};

export default function PreferencesAndUtilityPage() {
  return (
    <EconomicsPageLayout moduleId="consumer-choice" slug="preferences-and-utility">
      <PageHeader title="Preferences and Utility" theme="violet">
        <p>
          The budget says what a buyer <em>can</em> have. Preferences say what they <em>want</em>. Economists describe
          tastes by ranking bundles, and draw the ranking as a map of indifference curves, the contour lines of a
          landscape whose height is satisfaction.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Utility Hill"
          theme="violet"
          description={
            <p>
              Height is utility. Lift the slice to cut the hill at a chosen level and watch where the slice meets the floor:
              that curve is an indifference curve. Switch the kind of preferences, then change the hill&apos;s height to U²
              or √U and check whether the floor map moves.
            </p>
          }
        />
        <UtilityHill mode="map" />
        <DeepDive title="Utility Is a Ranking, Not a Measurement" accentColor="violet">
          <p>
            A <em>utility function</em> U(x, y) assigns a number to each bundle so that preferred bundles get bigger
            numbers. An <em>indifference curve</em> is a set of bundles with the same utility: the buyer is indifferent
            among them. On the hill, that is a contour line, exactly like the contour lines of height on a hiking map.
          </p>
          <p>
            The numbers themselves mean nothing beyond their order. If U ranks bundles correctly, so do U², √U, or any
            other increasing transformation; each gives a differently shaped hill with the same contours on the floor and
            leads to the same choices. This is called <em>ordinal</em> utility. Nineteenth-century economists such as
            Jevons hoped to measure utility like temperature; Vilfredo Pareto and later John Hicks showed that the whole
            theory of demand needs only the ranking.
          </p>
          <p>
            Behind a utility function lie a few assumptions about preferences: any two bundles can be compared
            (completeness), rankings are consistent (transitivity: if A beats B and B beats C, then A beats C), and more is
            better (monotonicity). Together with continuity they guarantee a utility function exists.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Four Indifference Maps"
          theme="violet"
          description={
            <p>
              Drag the bundle around the chart. The pink curve is everything just as good; the shaded region is
              everything better. Switch between coffee with books, tea, milk and everything else, and change the slider to
              reshape each kind of taste.
            </p>
          }
        />
        <IndifferenceMap />
        <DeepDive title="The Shapes of Taste" accentColor="violet">
          <p>
            <strong>Perfect substitutes</strong>, U = ax + by, have straight-line indifference curves: the buyer will
            always trade the goods at the same rate. Two brands of bottled water are close to this for many people.
          </p>
          <p>
            <strong>Perfect complements</strong>, U = min(x/a, y/b), have L-shaped curves: the goods are only useful in a
            fixed proportion, like left and right shoes, or coffee with exactly one portion of milk.
          </p>
          <p>
            <strong>Cobb-Douglas</strong>, U = x<sup>a</sup>y<sup>1−a</sup>, sits between the two: smooth curves, bowed
            toward the origin, that never touch the axes. It was popularized by the mathematician Charles Cobb and the
            economist Paul Douglas in 1928, as a model of production rather than taste.
          </p>
          <p>
            <strong>Quasilinear</strong> tastes, U = v(x) + y with y measured in dollars, have every curve a vertical copy
            of every other. They describe goods that take a small slice of the budget, where income barely affects how
            much you buy.
          </p>
          <p>
            The <em>marginal rate of substitution</em>, MRS = MU<sub>x</sub>/MU<sub>y</sub>, is minus the slope of the
            indifference curve: how many units of y the buyer would give up for one more unit of x. The ratio of{' '}
            <em>marginal utilities</em> survives any increasing transformation of U, which is why the MRS, unlike utility
            itself, has an economic meaning.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Trading Down the Curve"
          theme="violet"
          description={
            <p>
              Step along one indifference curve a cup at a time. Each red drop is how much of the other good the buyer
              would give up for one more cup and feel no worse off. Watch the bars shrink, then compare with coffee and
              tea.
            </p>
          }
        />
        <TradingDownTheCurve />
        <DeepDive title="Diminishing MRS and Convexity" accentColor="violet">
          <p>
            Along a Cobb-Douglas curve the MRS falls as you gain coffee and lose books: the more coffee you already have,
            the less of anything else you will give up for another cup. This <em>diminishing marginal rate of
            substitution</em> is what makes indifference curves bow toward the origin.
          </p>
          <p>
            Geometrically it means preferences are <em>convex</em>: the better-than set is convex, so averages are at least
            as good as extremes. A buyer indifferent between (2 cups, 12 books) and (12 cups, 2 books) prefers (7 cups, 7
            books). Convexity is what makes the best affordable bundle (see 
            <Link href="/economics/consumer-choice/optimal-choice" className="text-module hover:underline">Optimal Choice</Link>) a single well-behaved point.
          </p>
          <p>
            It is related to, but not the same as, diminishing marginal utility of each good on its own: that idea depends
            on the units of utility, while the MRS does not. The staircase is a finite version of the MRS: each bar is the
            average exchange rate over one whole cup, while the dashed tangent shows the rate for a very small change.
          </p>
        </DeepDive>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        See also:{' '}
        <Link href="/vector-calculus/functions-of-several-variables" className="text-module hover:underline">
          Functions of Several Variables
        </Link>{' '}
        for contour lines of surfaces like the utility hill, and{' '}
        <Link href="/optimization/convex-sets" className="text-module hover:underline">
          Convex Sets
        </Link>{' '}
        for the convexity behind bowed indifference curves.
      </p>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A utility function ranks bundles; its contour lines are indifference curves.</li>
          <li>Utility is ordinal: any increasing transformation describes the same tastes and the same choices.</li>
          <li>Substitutes give straight lines, complements L-shapes, Cobb-Douglas smooth bowed curves.</li>
          <li>The MRS is minus the slope of an indifference curve: what you would swap for one more unit of x.</li>
          <li>Diminishing MRS makes indifference curves convex, so mixtures beat extremes.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
