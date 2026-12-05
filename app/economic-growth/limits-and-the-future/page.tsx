import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SteadyGrowth } from '@/components/EconomicGrowth/Future/SteadyGrowth';
import { AutomatedResearch } from '@/components/EconomicGrowth/Future/AutomatedResearch';
import { ClimateDamages } from '@/components/EconomicGrowth/Future/ClimateDamages';

export const metadata: Metadata = {
  title: 'Limits and the Future | Economic Growth | MathAtlas',
  description:
    'Will growth continue? A century and a half of steady American growth and the TFP slowdown, a growth model in which AI automates research, and what level and growth-rate climate damages do to income in 2100.',
};

export default function FuturePage() {
  return (
    <EconomicGrowthPageLayout slug="limits-and-the-future">
      <PageHeader title="Limits and the Future" theme="emerald">
        <p>
          Two centuries of growth have made the richest countries perhaps twenty times richer than in 1800. Will it continue? Some economists think
          the great inventions are behind us and growth is slowing for good. Others think artificial intelligence could make it faster than ever.
          And growth itself has a cost, in a changing climate. This lesson puts each argument into a model you can run. The forecasts it discusses
          are dated, and some will look wrong within a few years.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Steady at Two Percent?"
          theme="emerald"
          description={
            <p>
              Fit a constant-growth trend to US income over any window and see where it lands in 2022 and 2050. Below, compare productivity growth
              decade by decade, for the US and other rich economies.
            </p>
          }
        />
        <SteadyGrowth />
        <DeepDive title="The Rise and Fall of American Growth" accentColor="emerald">
          <p>
            Income per person in the United States has grown at close to 2% a year since 1870, and a line fitted to the years before 1929 misses
            today’s level by less than a fifth, Great Depression and world wars notwithstanding. Charles Jones (“The Facts of Economic Growth”, 2016)
            calls this stability one of the central facts a theory must explain. In the semi-endogenous model of the Where Ideas Come From lesson it
            holds because ever more researchers offset ideas that are ever harder to find.
          </p>
          <p>
            Robert Gordon (The Rise and Fall of American Growth, 2016) argues that the steadiness hides a one-time event. Electricity, the internal
            combustion engine, running water, chemicals and telephones transformed life between 1870 and 1970, with productivity growth fastest from
            the 1920s to the early 1970s. Digital technology has mattered less for productivity, apart from a burst around 1995–2005, and he expects
            slowing population growth, plateauing education, inequality and debt to act as headwinds. The Penn World Table panel starts in 1960 and
            so misses Gordon’s golden age, but in every economy listed productivity grew far more slowly in the 2010s than in the 1960s. Whether it is permanent is exactly what is in
            dispute.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Machines Do Research"
          theme="emerald"
          description={
            <p>
              Raise the share of research tasks that machines can do. At what point does growth stop settling down and start to accelerate? How does
              the answer depend on whether ideas get harder to find?
            </p>
          }
        />
        <AutomatedResearch />
        <DeepDive title="Explosive Growth, and the Sceptics (as of 2026)" accentColor="emerald">
          <p>
            In semi-endogenous growth models, ideas come from people, so growth is limited by the growth of the research population. If machines can
            do research, that limit goes: more output buys more machine researchers, which produce more ideas, which raise output. Philippe Aghion,
            Benjamin Jones and Charles Jones (“Artificial Intelligence and Economic Growth”, in The Economics of Artificial Intelligence, 2019) showed
            that automating a growing share of tasks can raise growth, while tasks that stay hard to automate, an effect named after William Baumol,
            can hold it back. With full automation of idea production, their models can produce growth that rises without limit.
          </p>
          <p>
            Tom Davidson’s report for Open Philanthropy (“Could Advanced AI Drive Explosive Economic Growth?”, 2021) and Ege Erdil and Tamay Besiroglu’s
            review (“Explosive growth from AI automation”, 2023) argued that growth above 30% a year this century is a serious possibility if AI can
            substitute for human researchers. William Nordhaus (“Are We Approaching an Economic Singularity?”, American Economic Journal:
            Macroeconomics, 2021) ran tests of such a takeoff on the data and found that, so far, they mostly fail. At the other end, Daron Acemoglu
            (“The Simple Macroeconomics of AI”, NBER working paper 2024, Economic Policy 2025) estimated, from the share of tasks AI could profitably
            do and the cost savings, that it would add no more than about 0.66% to total factor productivity over ten years.
          </p>
          <p>
            These estimates differ by orders of magnitude, and all of them were made before most of the evidence was in. They are a snapshot of the
            debate in 2026; treat them as claims to check against what happens, not as settled results.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Climate and the Arithmetic of Growth"
          theme="emerald"
          description={
            <p>
              Choose how much the world warms by 2100 and whether damages hit the level of output or its growth rate. How much poorer is 2100, and is it
              still richer than today?
            </p>
          }
        />
        <ClimateDamages />
        <DeepDive title="Limits to Growth, Then and Now" accentColor="emerald">
          <p>
            Worries about limits are old. Malthus feared the land would run out. The Limits to Growth (Meadows and colleagues, 1972) projected
            collapse within a century from resource depletion and pollution. In 1980 the biologist Paul Ehrlich bet the economist Julian Simon that
            the prices of five metals would rise over the decade, a sign of scarcity; all five fell in inflation-adjusted terms, and Simon won. Prices signal scarcity, which
            spurs substitution and invention, the mechanism behind the Ideas lessons. That argument works for resources that are traded and priced.
          </p>
          <p>
            The climate is not priced, so the market gives no such signal. William Nordhaus (Nobel 2018) built the DICE model to put the two systems
            together; its 2016 version (DICE-2016R) assumes damages of about 0.236% of output per degree squared, around 2.1% at 3°C. Marshall Burke,
            Solomon Hsiang and Edward Miguel (Nature, 2015) instead estimated how temperature affects growth across countries and projected that
            unmitigated warming could cut average global income by roughly 23% by 2100 relative to a world without it. Melissa Dell, Benjamin Jones and
            Benjamin Olken (2012) found hot years lower growth in poor countries. Estimates continue to change as new data and methods arrive, so the
            demo lets you choose the damage rather than asserting one.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>US income per person has followed a remarkably steady trend of close to 2% a year since 1870, though growth since 2007 has been slower.</li>
          <li>Productivity growth slowed after the early 1970s across rich economies; Gordon argues the great inventions are behind us.</li>
          <li>If machines can do enough research, growth models can accelerate without limit; how plausible that is remains contested.</li>
          <li>Climate damages that hit output levels look small next to growth; damages that hit growth rates compound into large losses.</li>
          <li>Claims about the future of growth are dated; check them against what actually happens.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
