import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TransitionModel } from '@/components/EconomicGrowth/Demography/TransitionModel';
import { FertilityAndIncome } from '@/components/EconomicGrowth/Demography/FertilityAndIncome';
import { QuantityQuality } from '@/components/EconomicGrowth/Demography/QuantityQuality';

export const metadata: Metadata = {
  title: 'The Demographic Transition | Economic Growth | MathAtlas',
  description:
    'Death rates fall, birth rates follow a generation later and populations boom in between. Fit the transition to World Bank data, watch fertility fall with income across countries, and run the quantity–quality trade-off.',
};

export default function DemographicTransitionPage() {
  return (
    <EconomicGrowthPageLayout slug="demographic-transition">
      <PageHeader title="The Demographic Transition" theme="emerald">
        <p>
          In the Malthusian world, richer meant more children. Then, country after country, the link broke: first deaths fell, then births, and
          families became smaller as they became richer. The escape from the Malthusian trap needed both halves: growth in output, and a fall in
          fertility that let income per person keep rising.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Four Stages"
          theme="emerald"
          description={
            <p>
              Set when the death rate falls and how long births take to follow, and watch the population boom in between. Then choose a country and
              try to bring the model’s curves through its data.
            </p>
          }
        />
        <TransitionModel />
        <DeepDive title="The Transition in History" accentColor="emerald">
          <p>
            The demographer Warren Thompson described the pattern in 1929, and Frank Notestein named it after the Second World War. In stage one,
            births and deaths are both high, around 35 to 40 per thousand, and the population barely grows. In stage two, better food supplies,
            sanitation and later vaccines cut the death rate while birth rates stay high, and the population grows quickly. In stage three, birth
            rates fall too. In stage four both are low and growth stops.
          </p>
          <p>
            In north-west Europe the transition was slow: deaths began falling in the eighteenth century and births about a century later, from the
            1870s. In countries that followed after 1945, imported medicine cut death rates within a couple of decades, while births took a generation
            or more to follow. That is why world population growth peaked at about 2% a year in the late 1960s, and why the sliders reproduce the
            world’s data best with a fast, recent fall in deaths. Many rich countries are now in what some call a fifth stage, with fertility well
            below replacement and populations beginning to shrink.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Richer Countries, Fewer Children"
          theme="emerald"
          description={
            <p>
              Each bubble is a country, sized by population. Slide through the years from 1990 to 2023, then switch to life expectancy to see the
              Preston curve.
            </p>
          }
        />
        <FertilityAndIncome />
        <DeepDive title="Why Fertility Falls" accentColor="emerald">
          <p>
            Across countries today, fertility falls steeply with income: a tenfold difference in income goes with roughly half as many births per
            woman. Several forces are at work. When child mortality falls, parents need fewer births to have the family they want. Urbanisation and
            the end of child labour make children more expensive. Women’s education and wages raise the cost, in forgone earnings, of time spent
            on children. And, as the next demo shows, when skills pay, parents invest more in each child and have fewer.
          </p>
          <p>
            The relationship is not only about income. The whole cloud has moved down since 1990: Bangladesh’s fertility fell from over four to about
            two at a low income, helped by family planning programmes, and countries such as South Korea, at 0.72 births per woman in 2023, are far
            below what their income alone would predict. Fertility at these levels raises new growth questions, since in the semi-endogenous models
            of the Where Ideas Come From lesson, long-run growth depends on a growing population of researchers.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Quantity and Quality"
          theme="emerald"
          description={
            <p>
              A family chooses how many children to have and how much to educate them. Raise the wage from near subsistence, then raise the return
              to education. When does fertility rise with income, and when does it fall?
            </p>
          }
        />
        <QuantityQuality />
        <DeepDive title="Unified Growth Theory" accentColor="emerald">
          <p>
            Gary Becker and H. Gregg Lewis (1973) pointed out that the number of children and the resources spent on each interact: spending more
            per child makes each additional child more expensive. Oded Galor and David Weil (American Economic Review, 2000) built this into a single
            model of the whole of history. In the Malthusian era, technology improves slowly and the return to education is low, so extra income
            goes into more children and income per person stays near subsistence. As population and knowledge grow, technical change speeds up and
            raises the value of skills, which can adapt to new technology. Parents switch from quantity to quality, fertility falls, and the economy
            escapes into sustained growth.
          </p>
          <p>
            Evidence for the mechanism includes Becker, Cinnirella and Woessmann’s work on nineteenth-century Prussia (2010), where counties with
            more schooling had lower fertility, and the finding that the demographic transition in Europe began when returns to industrial skills
            rose. Galor’s The Journey of Humanity (2022) tells the story for a general reader.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Death rates fall first and birth rates follow after a lag; the population grows fastest in between.</li>
          <li>Across countries, fertility falls steeply with income, and it has fallen at every level of income since 1990.</li>
          <li>Life expectancy rises with income along the Preston curve, which has shifted upward over time.</li>
          <li>When returns to education rise, families have fewer children and invest more in each: the quantity–quality trade-off.</li>
          <li>Below subsistence, extra income meant more children; above it, the link reverses, which is how the Malthusian trap was escaped.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
