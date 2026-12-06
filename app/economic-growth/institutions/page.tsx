import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwoKoreas } from '@/components/EconomicGrowth/Institutions/TwoKoreas';
import { SettlerMortality } from '@/components/EconomicGrowth/Institutions/SettlerMortality';
import { PoliticalReplacement } from '@/components/EconomicGrowth/Institutions/PoliticalReplacement';

export const metadata: Metadata = {
  title: 'Institutions | Economic Growth | MathAtlas',
  description:
    'Do institutions make countries rich? The two Koreas, Acemoglu, Johnson and Robinson’s settler-mortality instrument re-run live with Albouy’s critique, and a model of why elites block innovation.',
};

export default function InstitutionsPage() {
  return (
    <EconomicGrowthPageLayout slug="institutions">
      <PageHeader title="Institutions" theme="emerald">
        <p>
          Capital, schooling and technology are the proximate causes of income, but why do some societies accumulate them and others not? One
          answer is the rules of the game: secure property, courts that enforce contracts, limits on the powerful. In 2024 Daron Acemoglu, Simon
          Johnson and James Robinson shared the Nobel memorial prize in economics “for studies of how institutions are formed and affect prosperity”.
          This lesson runs their best-known evidence, and the strongest objection to it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Peninsula, Two Systems"
          theme="emerald"
          description={
            <p>
              Slide through the years to compare South and North Korea. Which half was richer before the division, and what happened after?
            </p>
          }
        />
        <TwoKoreas />
        <DeepDive title="A Natural Experiment, With Caveats" accentColor="emerald">
          <p>
            Korea is the closest thing economics has to a controlled experiment in institutions. Before 1945 the peninsula shared a language, an
            ethnic identity, centuries of history as one kingdom, and thirty-five years of Japanese colonial rule. The line at the 38th parallel was
            drawn by American and Soviet officials for military convenience. Afterwards the North built a centrally planned economy under the Kim
            family; the South, after decades of authoritarian but market-oriented rule, became a democracy in 1987.
          </p>
          <p>
            The comparison is vivid but it is one pair, and the halves were not identical: the North had most of the industry and the South most of
            the rice land, and both received large amounts of aid, the South from the United States and the North from the Soviet Union and China. Acemoglu and Robinson use it in Why Nations Fail (2012) as an illustration,
            not a proof. A proof needs many countries and a way around the obvious problem that rich countries can afford good institutions, which
            is what the next demo is about.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Settler Mortality as an Instrument"
          theme="emerald"
          description={
            <p>
              The left panel is the first stage, the right panel the payoff. Switch on Albouy’s corrections one at a time and watch the first-stage F
              statistic and the IV estimate. Which change does the most damage?
            </p>
          }
        />
        <SettlerMortality />
        <DeepDive title="Why an Instrument, and What Albouy Found" accentColor="emerald">
          <p>
            Regressing income on a measure of institutions, such as the Political Risk Services index of protection against expropriation, cannot
            tell cause from effect: rich countries may simply buy better institutions, and both may be driven by something else. Acemoglu, Johnson and
            Robinson (American Economic Review, 2001) needed something that shifted institutions but affected income today through no other channel.
            Their argument: where European settlers died in large numbers from malaria and yellow fever, they did not settle, and set up extractive
            states to ship out resources; where they survived, they settled and brought institutions that protected property. Those institutions
            persisted. So mortality among soldiers, bishops and sailors in the seventeenth to nineteenth centuries should predict institutions now.
          </p>
          <p>
            It does: the first-stage slope is about −0.61, and the two-stage least squares estimate of the effect of institutions on log income is
            0.94, larger than the OLS estimate of 0.52. The instrumental-variables logic is the subject of causal inference in the Statistics module.
            The exclusion restriction, that old mortality affects income only through institutions, cannot be tested; critics such as Jeffrey Sachs
            argued that the diseases that killed settlers still burden the same places, which is why the geography lesson runs a horse race.
          </p>
          <p>
            David Albouy (American Economic Review, 2012) went back to the mortality data. Of the 64 countries, only 28 have rates measured within
            their own borders; the rest were assigned from neighbours, sometimes across very different disease environments. Rates also came from
            different kinds of people: soldiers on campaign died at much higher rates than men in barracks. Using only the 28 countries, or
            controlling for the source of each rate, weakens the first stage, sometimes below conventional thresholds. Acemoglu, Johnson and
            Robinson replied in the same issue that capping implausible mortality rates at 250 per thousand and other corrections leave the result
            intact. The demo lets you run both sides’ checks on their data.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Elites Block Progress"
          theme="emerald"
          description={
            <p>
              Move the elite’s security of tenure from total entrenchment to open competition. Where does it block an innovation that would make it
              richer? Then make the innovation more valuable or more destabilising.
            </p>
          }
        />
        <PoliticalReplacement />
        <DeepDive title="Inclusive and Extractive Institutions" accentColor="emerald">
          <p>
            If good institutions make everyone richer, why does anyone choose bad ones? Acemoglu and Robinson’s answer is that institutions
            distribute power as well as income. Extractive institutions concentrate both; inclusive ones spread them. A ruling group may rationally
            refuse a change that enlarges the pie if it also loosens the group’s grip on its slice. Their models of the “political replacement effect”
            predict that the most resistance comes from elites that are neither fully secure nor already doomed, which is the hump of blocking in the
            demo.
          </p>
          <p>
            The idea has a long history. Douglass North (Nobel 1993) argued that the Glorious Revolution of 1688, by constraining the English crown,
            made government borrowing and private investment safer. Critics, including Edward Glaeser and coauthors (2004), argued that the measures
            used are outcomes of prosperity rather than durable rules, and that education may drive institutions rather than the reverse. Others
            point to fast growth under governments with few formal checks on their power, such as China since 1978, as a challenge. The debate is far from settled.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>North and South Korea started from similar incomes; under different institutions the South became roughly twenty-five times richer.</li>
          <li>Correlations between institutions and income cannot show causation; AJR used settler mortality as an instrument.</li>
          <li>Their IV estimate (0.94) exceeds OLS (0.52), but Albouy showed it depends on how the mortality data are constructed.</li>
          <li>Elites may block growth-enhancing change when it threatens their hold on power, most of all when that hold is contested but not lost.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
