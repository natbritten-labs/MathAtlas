import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RuleOf70 } from '@/components/EconomicGrowth/Compounding/RuleOf70';
import { CompoundingRace } from '@/components/EconomicGrowth/Compounding/CompoundingRace';
import { OnePercentagePoint } from '@/components/EconomicGrowth/Compounding/OnePercentagePoint';

export const metadata: Metadata = {
  title: 'The Arithmetic of Compounding | Economic Growth | MathAtlas',
  description:
    'The rule of 70 against the exact doubling time, a race between two real economies growing at their own rates, and what one percentage point a year since 1870 would have done to the United States.',
};

export default function CompoundGrowthPage() {
  return (
    <EconomicGrowthPageLayout slug="compound-growth">
      <PageHeader title="The Arithmetic of Compounding" theme="emerald">
        <p>
          Growth compounds: each year’s increase is a percentage of an income that already includes every earlier increase. That makes small rates
          enormous over time, and turns differences that are invisible from one year to the next into the gaps that separate rich countries from
          poor ones.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Rule of 70"
          theme="emerald"
          description={
            <p>
              Slide the growth rate and read off how long income takes to double. The green curve is exact; the gold and violet dashed curves are
              the rules of thumb. Where do they part company?
            </p>
          }
        />
        <RuleOf70 />
        <DeepDive title="Where 70 Comes From" accentColor="emerald">
          <p>
            Income growing at rate g for t years is multiplied by (1 + g)<sup>t</sup>. It has doubled when (1 + g)<sup>t</sup> = 2, that is when
            t = ln 2 / ln(1 + g). For small g the natural logarithm ln(1 + g) is very close to g itself (the next term of its series is −g²/2), so t ≈
            0.693 / g. Writing the rate in percent gives t ≈ 69.3 / rate, and 70 is the round number nearby.
          </p>
          <p>
            With continuous compounding the formula is exactly ln 2 / g, which is why economists so often work with growth rates measured in log
            points: a change in the natural log of income of 0.01 is a growth of very nearly 1%, and log growth rates add up over time where
            percentages do not. The rule is old: Luca Pacioli stated the rule of 72 for doubling money at interest in his Summa de arithmetica of
            1494.
          </p>
          <p>
            The same arithmetic runs in reverse. Robert Lucas, in “On the Mechanics of Economic Development” (1988), noted that Indian incomes, growing
            at 1.4% a year from 1960 to 1980, would double every 50 years, while Korean incomes, growing at 7.0%, would double every 10, and wrote that once one starts to
            think about such questions “it is hard to think about anything else.”
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Compounding Race"
          theme="emerald"
          description={
            <p>
              Choose a chaser and a leader. Each starts from its 2022 income, growing at its own average rate from 1990 to 2022. Drag the rates and
              find out how long catching up would take, if it happens at all.
            </p>
          }
        />
        <CompoundingRace />
        <DeepDive title="Why Catching Up Is Slow" accentColor="emerald">
          <p>
            Take logs and the race becomes a straight-line chase: the log of the gap shrinks by the difference in growth rates every year. A chaser
            behind by a factor R, growing Δ faster, needs ln R / Δ years. India against the United States in 2022 is a gap of about 7.5, so ln R ≈ 2.0;
            even a sustained lead of three percentage points a year takes about 67 years.
          </p>
          <p>
            No country has kept a constant rate for that long. Fast growers slow as they approach the frontier, which the Solow Model and Convergence
            lessons explain, and growth collapses are common (see Miracles and Disasters). Projections like this one are arithmetic, not forecasts.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Percentage Point"
          theme="emerald"
          description={
            <p>
              The sky-blue line is United States income per person since 1870. Change its growth rate by a fraction of a point every year and see
              where the gold line ends, and which country it would resemble today.
            </p>
          }
        />
        <OnePercentagePoint />
        <DeepDive title="Barro’s Calculation" accentColor="emerald">
          <p>
            Robert Barro and Xavier Sala-i-Martin open their textbook Economic Growth (1995) with this experiment: had US income per person grown one
            percentage point a year slower after 1870, the country would have ended the twentieth century about as rich as Mexico, not as the
            richest large economy in the world. With the Maddison Project’s current numbers the slower path lands among today’s middle-income countries, at around a fifth of actual US income.
          </p>
          <p>
            The point is that the welfare stakes of growth dwarf most other questions in economics. Lucas estimated in Models of Business Cycles
            (1987) that eliminating all US business-cycle fluctuations would be worth less than a tenth of a percent of consumption, while a
            permanent one-point rise in growth is worth, within a few decades, more than everything a recession costs.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>At g percent a year, income doubles in about 70 / g years; the exact answer is ln 2 / ln(1 + g).</li>
          <li>Gaps between countries shrink or grow at the difference of their growth rates, so ln(gap) / Δg years to catch up.</li>
          <li>One percentage point a year, sustained for 150 years, is the difference between the United States and a middle-income country.</li>
          <li>Equal growth rates preserve proportional gaps; only faster growth closes them.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
