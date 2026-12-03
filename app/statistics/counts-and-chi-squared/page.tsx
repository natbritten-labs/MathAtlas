import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LoadedDice } from '@/components/Statistics/ChiSquared/LoadedDice';
import { TablesAndIndependence } from '@/components/Statistics/ChiSquared/TablesAndIndependence';
import { TooGoodToBeTrue } from '@/components/Statistics/ChiSquared/TooGoodToBeTrue';

export const metadata: Metadata = {
  title: 'Counts and Chi-Squared | Statistics | MathAtlas',
  description:
    'When the data are counts in boxes. Load a die and see whether Pearson’s chi-squared statistic catches it, test the Salk vaccine trial for independence, and find out why Mendel’s peas fit his theory a little too well.',
};

export default function CountsAndChiSquaredPage() {
  return (
    <StatisticsPageLayout slug="counts-and-chi-squared">
      <PageHeader title="Counts and Chi-Squared" theme="teal">
        <p>
          A great deal of data is not measurements but counts: how many rolls came up six, how many children caught
          polio, how many peas were wrinkled. In 1900 Karl Pearson found one number that says how far a set of counts
          lies from what a theory predicts, and one curve that says how large that number gets by chance alone.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Is the Die Loaded?"
          theme="teal"
          description={
            <p>
              The die is slightly loaded towards six, and the statistician does not know it. Press Roll again a few
              times at 600 rolls, then slide the number of rolls down to 60 and up to 6,000 and watch the amber stack
              against the sky histogram of fair dice.
            </p>
          }
        />
        <LoadedDice />
        <DeepDive title="Pearson’s Statistic and Degrees of Freedom" accentColor="teal">
          <p>
            Karl Pearson published the test in the <em>Philosophical Magazine</em> in 1900. For each box, take the
            observed count O and the count E that the hypothesis expects, and add up the scaled squared differences:
            χ² = Σ (O − E)² / E. Dividing by E puts every box on the same footing, because a count that is expected to
            be E varies by roughly √E from one experiment to the next. If the hypothesis is true, each term is about 1
            in size; if it is false, the terms grow in proportion to the number of observations.
          </p>
          <p>
            The chi-squared distribution with k degrees of freedom is the distribution of a sum of k independent
            squared standard normal variables. Its mean is k and its variance is 2k. A die has six faces but only five
            degrees of freedom: the six counts must add up to n, so once five of them are known the sixth is fixed, and
            only five of the six deviations are free to vary.
          </p>
          <p>
            The curve is an approximation to the true distribution of χ², which is discrete because counts are whole
            numbers. It is good when the expected counts are large and poor when they are small; the usual rule of
            thumb asks for an expected count of at least 5 in every box. The histogram in the demo is the honest
            answer in either case, since it comes from actually rolling fair dice.
          </p>
          <p>
            Every parameter estimated from the data costs one more degree of freedom. If the expected counts come from
            a model whose parameters were fitted to the same counts, the fit is closer than it would be to a model
            fixed in advance, and the reference distribution must be shifted down to match. Pearson did not make this
            adjustment; R. A. Fisher showed in the 1920s that it is required, and the two men never agreed about it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tables and Independence"
          theme="teal"
          description={
            <p>
              The table holds the real counts from the 1954 Salk vaccine trial. Drag the shrink slider to run the same
              trial with fewer children, press Simulate to see what chance alone does to χ², then type your own counts
              into any cell.
            </p>
          }
        />
        <TablesAndIndependence />
        <DeepDive title="Expected Counts, Fisher’s Exact Test and Effect Size" accentColor="teal">
          <p>
            A two-way table classifies each individual twice, by row and by column. The test of independence asks
            whether the two classifications are unrelated: whether, for instance, the share of children who caught
            polio is the same in the vaccine and placebo arms. If it were, the expected count in each cell would be
            its row total × its column total / the grand total. Pearson’s statistic compares the observed counts with
            these, and for a table with r rows and c columns it is referred to the chi-squared distribution with
            (r − 1)(c − 1) degrees of freedom: once the margins are fixed, that many cells are free.
          </p>
          <p>
            In the randomised part of the 1954 field trial, 57 of 200,745 vaccinated children and 142 of 201,229
            children given placebo were recorded as polio cases: about 28 against 71 per 100,000. If the vaccine did
            nothing, each arm would expect about 99.5 of the 199 cases. That gives χ² of about 36 on one degree of
            freedom and a p-value near 2 in a billion. The trial enrolled over a million children in all; about
            400,000 of them were in the randomised, double-blind, placebo-controlled part shown here. See also:
            Designing Experiments.
          </p>
          <p>
            When counts are small the chi-squared curve cannot be trusted, and Fisher’s exact test replaces it. With
            the margins of a 2 × 2 table held fixed, the top-left count has a hypergeometric distribution if rows and
            columns are independent, so the probability of every possible table can be written down exactly. This is
            the same calculation as in the tea-tasting experiment, where the table is “milk first or tea first” against
            “what the lady said”. The Simulate button does the same thing by brute force for tables of any shape.
          </p>
          <p>
            A tiny p-value does not measure the size of an effect. It says that chance is a poor explanation; how much
            the vaccine helps is a separate number, the risk ratio (0.40, with a 95% interval from 0.30 to 0.55, so
            about 60% fewer cases) or the risk difference (about 42 fewer cases per 100,000 children). The shrink
            slider shows the other side of this: with the same rates and only 4,000 children per arm, the trial would
            have seen about one case against three and decided nothing. Rare outcomes need enormous trials.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Too Good to Be True"
          theme="teal"
          description={
            <p>
              Mendel’s two pea counts sit comfortably among honest experiments, and so does each one alone. Now look
              at the total of 84 experiments below, where the amber line is Mendel’s, and move the violet slider to
              see what a little tidying of the data does.
            </p>
          }
        />
        <TooGoodToBeTrue />
        <DeepDive title="Fisher on Mendel, and the Left Tail" accentColor="teal">
          <p>
            A chi-squared test has two tails. A large χ² says the data are too far from the theory to be chance. A very
            small χ² says they are closer to the theory than chance would normally leave them, and that is evidence
            too. If independent experiments have statistics on k<sub>1</sub>, k<sub>2</sub>, … degrees of freedom, their
            sum follows the chi-squared distribution on k<sub>1</sub> + k<sub>2</sub> + … degrees of freedom, so many
            small agreements can be added into one test.
          </p>
          <p>
            In Mendel’s 1866 paper, 5,474 round seeds to 1,850 wrinkled is a ratio of 2.96 : 1, and 6,022 yellow to
            2,001 green is 3.01 : 1, against a predicted 3 : 1. The chi-squared values are 0.26 and 0.015, each on one
            degree of freedom, and neither is remarkable alone. R. A. Fisher went through all of the experiments in
            the paper in “Has Mendel’s Work Been Rediscovered?” (<em>Annals of Science</em>, 1936) and found a total χ²
            of 41.6 on 84 degrees of freedom, where about 84 would be expected. He gave the probability of a worse fit
            as 0.99993, which leaves about 7 chances in 100,000 of a fit that good; evaluating the chi-squared
            distribution directly at 41.6 gives about 3 in 100,000. Either way it is far out in the left tail.
          </p>
          <p>
            Fisher did not doubt Mendel’s laws, and he suspected an assistant who knew too well what was expected. What
            actually happened has been debated ever since and has never been settled. The suggestions include
            unconscious bias in classifying ambiguous peas, stopping the count when the numbers looked right, and
            nothing untoward at all once Mendel’s procedures are properly understood. The violet slider simulates one
            such mechanism to show that mild selection is enough; it is an illustration, not a finding about Mendel.
          </p>
          <p>
            The demo uses only the two experiments above as raw counts. The figures 41.6 and 84 are Fisher’s published
            totals, quoted and not recomputed. The general lesson has outlived the argument: data that fit too well
            are evidence too, and checks of this kind are used today to screen for fabricated or selectively reported
            results.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Pearson’s χ² adds up (observed − expected)² / expected over the boxes: one number for how far counts are from a theory.</li>
          <li>
            If the theory is true, χ² follows the chi-squared curve for its degrees of freedom, approximately, and well
            only when expected counts are not small.
          </li>
          <li>
            In a table, expected counts come from the margins; a tiny p-value shows an association exists, not how large
            it is.
          </li>
          <li>A fit can also be too good: a total χ² far below its degrees of freedom is evidence that something shaped the data.</li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
