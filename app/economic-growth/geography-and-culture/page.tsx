import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HorseRace } from '@/components/EconomicGrowth/Geography/HorseRace';
import { ContinentalAxes } from '@/components/EconomicGrowth/Geography/ContinentalAxes';
import { ReversalOfFortune } from '@/components/EconomicGrowth/Geography/ReversalOfFortune';

export const metadata: Metadata = {
  title: 'Geography, Disease and Culture | Economic Growth | MathAtlas',
  description:
    'Is prosperity a matter of geography? Latitude and malaria against institutions in a live regression horse race, Jared Diamond’s continental axes simulated, and the reversal of fortune among former colonies.',
};

export default function GeographyPage() {
  return (
    <EconomicGrowthPageLayout slug="geography-and-culture">
      <PageHeader title="Geography, Disease and Culture" theme="emerald">
        <p>
          Put the world’s countries on a map coloured by income and a pattern jumps out: the tropics are poor. Perhaps heat, disease and soils hold
          economies back directly. Perhaps geography mattered long ago, through which crops and animals were at hand, and the effect has faded. Or
          perhaps geography works mainly through the institutions it encouraged. This lesson puts the hypotheses against each other on real data.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Horse Race"
          theme="emerald"
          description={
            <p>
              Start with all countries: income against distance from the equator. Then switch to the former colonies and enter latitude, malaria
              and institutions in any combination. Which survive when the others are in the regression?
            </p>
          }
        />
        <HorseRace />
        <DeepDive title="Institutions Rule, or Do They?" accentColor="emerald">
          <p>
            Jeffrey Sachs and John Gallup argued through the late 1990s that tropical location hurts growth directly: malaria and other diseases
            sap workers and children, tropical soils are poor, and agricultural technology developed for temperate climates transfers badly. In
            regressions across countries, malaria prevalence is one of the strongest negative correlates of income.
          </p>
          <p>
            Dani Rodrik, Arvind Subramanian and Francesco Trebbi (Journal of Economic Growth, 2004) ran the horse race with institutions
            instrumented by settler mortality and trade instrumented by geography, and titled their paper “Institutions rule”: once institutions
            are in, geography has at most a weak direct effect. William Easterly and Ross Levine (Journal of Monetary Economics, 2003) reached a
            similar conclusion about “tropics, germs and crops”. Sachs replied (NBER working paper, 2003, “Institutions don’t rule”) that malaria,
            properly instrumented by the ecology of mosquitoes, matters on its own.
          </p>
          <p>
            Regressions like these lean on few observations and contested variables, and they cannot fully separate channels that run together:
            disease shaped settlement, settlement shaped institutions, and both shaped income. The demo shows the strength of the case on each side;
            the 95% intervals show how much uncertainty remains. The Statistics module explains what controlling for a variable does and does not
            achieve.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Continental Axes"
          theme="emerald"
          description={
            <p>
              Two continents with the same area, one wide and one tall. Press play and watch a newly domesticated crop spread from the middle of
              each. Then make crossing latitudes harder or easier.
            </p>
          }
        />
        <ContinentalAxes />
        <DeepDive title="Guns, Germs, and Steel" accentColor="emerald">
          <p>
            In Guns, Germs, and Steel (1997), the geographer Jared Diamond asked why Eurasians conquered the Americas rather than the reverse. His
            answer starts ten thousand years ago. The Fertile Crescent happened to have many wild plants and large animals suitable for
            domestication, and Eurasia’s long east–west axis let wheat, barley, sheep, goats and cattle spread to places with similar day lengths
            and climates, from Spain to China. The Americas and Africa run north to south, across deserts and tropics, so crops and animals spread
            slowly between their centres of domestication. An early start in farming meant earlier cities, states, writing and, from living with
            livestock, resistance to epidemic diseases.
          </p>
          <p>
            Economists have tested pieces of the argument. Louis Putterman and David Weil (Quarterly Journal of Economics, 2010) found that the
            length of a population’s history with agriculture and states predicts income today, once you follow where people’s ancestors lived in
            1500 rather than where countries are. Critics note that the argument explains differences between continents far better than the
            divergence within them, such as Europe overtaking China after 1500 (see the Industrial Revolution lesson).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Reversal of Fortune"
          theme="emerald"
          description={
            <p>
              Among former colonies, compare how prosperous each place was in 1500 with its income in 1995. Switch between urbanisation and
              population density as the measure of past prosperity.
            </p>
          }
        />
        <ReversalOfFortune />
        <DeepDive title="Culture, and Why It Is Hard to Measure" accentColor="emerald">
          <p>
            If geography determined income directly, the places that were prosperous in 1500 should still be prosperous. Among former colonies the
            opposite is true. Acemoglu, Johnson and Robinson (2002) argued that Europeans set up extractive institutions where there were dense,
            wealthy populations to exploit and settled themselves where land was empty, so the reversal is evidence for institutions over
            geography. Others read it as a story about who lives in each place now: Areendam Chanda, Justin Cook and Louis Putterman (American
            Economic Journal: Macroeconomics, 2014) found that once each country’s early development is measured by where its people’s ancestors
            lived in 1500, the reversal turns into persistence.
          </p>
          <p>
            That points to the third candidate, culture: the values, beliefs and norms people carry with them. Max Weber’s The Protestant Ethic
            and the Spirit of Capitalism (1905) is the classic claim. Sascha Becker and Ludger Woessmann (Quarterly Journal of Economics, 2009)
            found that Prussian Protestants were indeed richer, but mainly because Luther’s insistence on reading the Bible made them more literate.
            Nathan Nunn and Leonard Wantchekon (American Economic Review, 2011) showed that Africans whose ancestors’ ethnic groups were heavily
            raided in the slave trades trust their neighbours and local governments less today. Guido Tabellini (2010) linked regional trust and
            respect for others in Europe to historical political institutions and to income, and Joel Mokyr’s A Culture of Growth (2016) traces the
            Industrial Revolution to an early-modern European belief in useful knowledge and progress.
          </p>
          <p>
            Culture is the hardest of the three to measure, because the survey answers used to capture it, such as whether most people can be
            trusted, are themselves shaped by income and institutions. This lesson has no culture dataset for that reason: the evidence comes from
            careful historical natural experiments rather than cross-country scatterplots. For how inequality can emerge even among identical people,
            see{' '}
            <ModuleLink href="/emergent-economies">
              Emergent Economies
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Countries further from the equator are richer, and malaria is strongly associated with poverty.</li>
          <li>In regressions on former colonies, much of geography’s apparent effect shrinks once institutions are included, though the debate continues.</li>
          <li>Continents that run east–west spread crops and animals faster, one route by which geography mattered early.</li>
          <li>Former colonies that were prosperous in 1500 are poorer today: a reversal that pure geography cannot explain.</li>
          <li>Culture matters in careful historical studies, but it is hard to separate from institutions and income in the data.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
