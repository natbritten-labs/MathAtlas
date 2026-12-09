import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MalthusDiagram } from '@/components/EconomicGrowth/Malthus/MalthusDiagram';
import { MalthusSimulation } from '@/components/EconomicGrowth/Malthus/MalthusSimulation';
import { BlackDeath } from '@/components/EconomicGrowth/Malthus/BlackDeath';

export const metadata: Metadata = {
  title: 'The Malthusian Trap | Economic Growth | MathAtlas',
  description:
    'The Malthusian model of the world before 1800: birth and death schedules that fix income, technology that becomes population, a live simulation with plagues and new crops, and England after the Black Death.',
};

export default function MalthusianTrapPage() {
  return (
    <EconomicGrowthPageLayout slug="malthusian-trap">
      <PageHeader title="The Malthusian Trap" theme="emerald">
        <p>
          For thousands of years, people invented better ploughs, new crops, windmills and printing presses, and yet the average person in 1750 lived
          little better than the average person in ancient Rome. The Malthusian model explains how that can be: when land is fixed and population
          responds to income, every gain in productivity ends up as more people rather than richer ones.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Births, Deaths and the Land"
          theme="emerald"
          description={
            <p>
              The top panel shows how the birth rate (pink) and death rate (grey) depend on income; the bottom panel shows the income the land gives
              each size of population (blue). Move the sliders and watch where the gold equilibrium settles, compared with the faint starting curves.
            </p>
          }
        />
        <MalthusDiagram />
        <DeepDive title="Malthus, Clark and the Iron Law" accentColor="emerald">
          <p>
            Thomas Robert Malthus’s Essay on the Principle of Population (1798) set out two forces: population, unchecked, grows geometrically, while
            the food supply from a fixed area of land grows far more slowly. Something must hold population back, either “positive checks” that raise
            deaths (famine, disease, war) or “preventive checks” that lower births (later marriage, celibacy).
          </p>
          <p>
            The modern version, laid out most vividly by Gregory Clark in A Farewell to Alms (2007), turns this into two curves. Births rise with income
            and deaths fall with it, so there is exactly one income, y*, at which population is stable. A technology schedule with diminishing returns
            to labour on fixed land, here y = A (X / N)<sup>β</sup>, then fixes how many people the land supports at y*. Notice what decides y*: only
            the birth and death schedules. Productivity A does not appear. That gives the model’s startling implications, which Clark spells out:
            anything that raised death rates (dirty cities, warfare, epidemics) raised living standards, and anything that lowered them made people
            poorer.
          </p>
          <p>
            The model has a natural home on a phase line, the one-dimensional picture of a differential equation in which population flows towards a
            stable rest point (see the{' '}
            <ModuleLink href="/diff-equations">
              Differential Equations
            </ModuleLink>{' '}
            module).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Running the Malthusian Economy"
          theme="emerald"
          description={
            <p>
              The economy runs year by year: gold is income per person, blue is population. Send a plague or a new crop, or set technology improving,
              and see which changes last.
            </p>
          }
        />
        <MalthusSimulation />
        <DeepDive title="Why Progress Was Invisible" accentColor="emerald">
          <p>
            With technology improving at rate g, population on a steady path must grow at g / β so that income per person stays constant. Births must
            then exceed deaths by that margin, which requires income to sit a little above the no-growth equilibrium, but only a little. At the
            progress rates historians estimate for the pre-industrial world, well under 0.1% a year globally, income barely moved while population
            grew.
          </p>
          <p>
            Michael Kremer (1993) turned this around into evidence for ideas-driven growth: if technology grows faster when there are more people to
            invent, then population growth itself should speed up as population rises, which is roughly what happened over the million years before
            1950. Larger regions, he showed, had higher population densities in 1500, as the model predicts. The Ideas Are Different lesson takes up
            the idea that more people means more ideas.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="England After the Black Death"
          theme="emerald"
          description={
            <p>
              Red is England’s real GDP per person; gold is the model hit by the Black Death in 1348. Adjust the death toll, then switch on recurring
              plagues and tune them until the model follows England.
            </p>
          }
        />
        <BlackDeath />
        <DeepDive title="The Golden Age of the Labourer" accentColor="emerald">
          <p>
            The Black Death reached England in 1348 and killed between a third and a half of the population within two years. It returned in 1361,
            1369 and 1375, and repeatedly through the fifteenth century, so England’s population did not regain its 1300 level until the seventeenth
            century. Real wages roughly doubled, and the fifteenth century became known to historians as the golden age of the English labourer.
          </p>
          <p>
            Broadberry and his co-authors’ reconstruction, shown here, finds GDP per person about 40% higher in 1400 than in 1348. As population
            recovered in the sixteenth century, living standards fell back, just as the model predicts, though not all the way: some of the gain
            persisted, and the late-marriage pattern of northwestern Europe that held births down may have helped. Whether the Black Death set Europe
            on a different path, a “little divergence” from the rest of Eurasia, is debated (Voigtländer and Voth, 2013). The Industrial Revolution
            lesson follows what came next.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>In the Malthusian model, income settles where births equal deaths; technology determines only how many people the land supports.</li>
          <li>Plagues raise income and better hygiene lowers it, for as long as population responds to income.</li>
          <li>Slow technological progress shows up as population growth of g / β, with income barely above subsistence.</li>
          <li>England’s high incomes after the Black Death lasted as long as the plague kept returning, as the model implies.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
