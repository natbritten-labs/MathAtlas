import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FieldTrial } from '@/components/Statistics/Experiments/FieldTrial';
import { PolioTrial } from '@/components/Statistics/Experiments/PolioTrial';
import { PeekingProblem } from '@/components/Statistics/Experiments/PeekingProblem';

export const metadata: Metadata = {
  title: 'Designing Experiments | Statistics | MathAtlas',
  description:
    'The most important statistical decisions are made before any data exist. Lay out a field trial on land with a hidden fertility gradient, see why the two designs of the 1954 polio vaccine trial disagreed, and watch an A/B test of nothing turn into a win when you peek.',
};

export default function DesigningExperimentsPage() {
  return (
    <StatisticsPageLayout slug="designing-experiments">
      <PageHeader title="Designing Experiments" theme="teal">
        <p>
          The most important statistical decisions are made before any data exist: who gets the treatment, who is
          compared with whom, and when you will stop. Get those right and the analysis is easy. Get them wrong and no
          analysis can rescue the result.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Field Trial"
          theme="teal"
          description={
            <p>
              Half of these 48 plots get a fertiliser, and the land is better in some places than others in a way you
              cannot see. Paint your own layout or pick a systematic one, then turn the hidden gradient and compare
              2,000 seasons of your layout with 2,000 seasons of randomising.
            </p>
          }
        />
        <FieldTrial />
        <DeepDive title="Randomisation, Replication and Blocking" accentColor="teal">
          <p>
            R. A. Fisher joined Rothamsted Experimental Station in 1919 and worked out there the principles that
            experiments in every science now follow. He set them out in <em>Statistical Methods for Research Workers</em>{' '}
            (1925) and <em>The Design of Experiments</em> (1935). There are three. <em>Replication</em>: each treatment
            goes on many plots, so that the variation between plots treated alike can be measured.{' '}
            <em>Randomisation</em>: chance, not the experimenter, decides which plots get which treatment.{' '}
            <em>Blocking</em>, which Fisher called local control: plots are grouped into blocks of similar land, and the
            treatments are compared within each block.
          </p>
          <p>
            A fixed layout has a fixed imbalance. If its treated plots sit on land that is better by b, the estimate is
            the true effect plus b in every season, and more seasons only make the wrong answer more precise. Randomising
            does not remove the difference in fertility in any one season. It makes the difference equally likely to
            favour either treatment, so that over repetitions it averages to zero and shows up as spread instead of bias.
            With half of N plots treated at random, the fertility pattern contributes a variance of 4S²/N to the
            estimate, where S² is the variance of fertility across the field. Blocking replaces S² with the variance{' '}
            <em>within</em> blocks. When the blocks lie across the gradient, so that each is nearly uniform, most of S²
            disappears; when they lie along it, nothing is gained. The usual summary is “block what you can, randomise
            what you cannot”, a maxim usually attributed to George Box.
          </p>
          <p>
            Randomisation does a second job: it justifies the analysis. Because the labels were assigned by chance, we
            know exactly how the estimate would behave if the treatment did nothing, by re-assigning the labels in every
            way the randomisation could have. That is the permutation test of the Hypothesis Tests lesson, and it is
            valid <em>because</em> the labels were assigned by chance. A systematic layout offers no such guarantee. The
            checkerboard in this demo is balanced against any straight gradient and does well on these fields, but it
            would fail against a pattern that alternates the way it does, and nobody can list in advance every pattern a
            field might hide. Randomisation is insurance against the ones nobody thought of.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Polio Trial"
          theme="teal"
          description={
            <p>
              The 1954 trial of the Salk vaccine ran as two designs at once. Find the puzzle in the published rates,
              then slide the risk in consenting families up and down and watch one design’s estimate drift while the
              other stays on the truth.
            </p>
          }
        />
        <PolioTrial />
        <DeepDive title="Comparable Controls, Placebos and Blinding" accentColor="teal">
          <p>
            The 1954 field trial of Jonas Salk’s polio vaccine was the largest public health experiment of its time,
            involving well over a million children. The National Foundation for Infantile Paralysis first proposed to
            vaccinate second-graders whose parents consented and to use all first- and third-graders as controls. Some
            areas ran the trial that way. Others used a randomised design: among children whose parents
            consented, chance decided who received the vaccine and who received a placebo, and neither the families nor
            the doctors diagnosing cases knew which. On 12 April 1955 Thomas Francis Jr., who directed the evaluation,
            announced that the vaccine was safe and effective.
          </p>
          <p>
            Two kinds of number appear in the demo’s top chart. The counts for the two randomised arms are exact: 57
            cases among 200,745 vaccinated children and 142 among 201,229 given the placebo, which are rates of 28 and
            71 per 100,000. The other group sizes and rates are the rounded figures tabulated from the Francis report in
            Freedman, Pisani and Purves’s textbook <em>Statistics</em>.
          </p>
          <p>
            The explanation usually given for the puzzle is that better-off families consented more often, and their
            children were more vulnerable to paralytic polio: growing up in more hygienic surroundings, they tended to
            meet the virus later, without the protection that an early infection gives. So the observed-control
            comparison set a higher-risk vaccinated group against lower-risk controls and understated the benefit. In
            the model, if consenters’ children have r times the risk of the rest and a share c of parents consent, a
            vaccine of true efficacy e appears to have efficacy 1 − r(1 − e)/(cr + 1 − c). That equals e only when r =
            1. The model is a simulation built to reproduce the direction of the bias; it is not a reconstruction of
            1954.
          </p>
          <p>
            The general points outlast the vaccine. Controls must be like the treated group in everything but the
            treatment, and the only reliable way to arrange that is to form both groups from the same people by chance.
            Volunteers differ from non-volunteers, often in ways that matter for the outcome. A placebo keeps the two
            groups’ experience the same, and blinding keeps expectations from shaping the measurement: polio was hard to
            diagnose in mild cases, and a doctor who knows a child was vaccinated may read a borderline case
            differently.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Peeking Problem"
          theme="teal"
          description={
            <p>
              This A/B test compares two identical versions. Press Run one experiment and stop the first time z crosses
              the line, then raise the number of looks and watch the false wins multiply. Switch stopping rules to
              repair it, and finally give B a real advantage.
            </p>
          }
        />
        <PeekingProblem />
        <DeepDive title="Repeated Looks and Group-Sequential Designs" accentColor="teal">
          <p>
            A significance test at the 5% level promises a 5% false-positive rate for one test at a sample size fixed in
            advance. Testing again and again as the data accumulate, and stopping at the first significant result,
            breaks the promise. Armitage, McPherson and Rowe computed by how much in 1969: for normal
            data and two-sided 5% tests, the chance of at least one “significant” result is 8.3% with two equally spaced
            looks, 14.2% with five, 19.3% with ten, 24.8% with twenty and 32.0% with fifty. The looks are not
            independent, since each uses all the earlier data, which is why ten looks give 19% and not 1 − 0.95
            <sup>10</sup> = 40%.
          </p>
          <p>
            There is no ceiling. The law of the iterated logarithm says that the running z statistic of a true null
            hypothesis will, with probability 1, eventually exceed any fixed threshold if you wait long enough. An
            experimenter who can keep collecting until the result is significant is certain to get there.
          </p>
          <p>
            The remedy is to choose the looks and the thresholds before starting, so that the chance of crossing at any
            of them adds up to 5%. Stuart Pocock (1977) used the same critical value at every look: 2.413 for five
            looks. Peter O’Brien and Thomas Fleming (1979) made the early thresholds very strict and the last one close
            to the usual value: for five looks, 4.562/√k at look k, which is 4.56 at the first and 2.04 at the last.
            Gordon Lan and David DeMets (1983) introduced alpha-spending functions, which allow the number and timing of
            looks to change as the trial goes on. These <em>group-sequential</em> designs are standard in clinical
            trials, where an independent data monitoring committee reviews interim results because it would be
            unethical to continue a trial whose answer is already clear.
          </p>
          <p>
            A sequential design trades a little power, or a slightly larger maximum sample, for the chance to stop early
            when the effect is large, and on average it needs fewer participants than a fixed design of the same power.
            The same problem is endemic in online A/B testing, where dashboards update continuously and it is tempting
            to stop the moment a result turns significant. What makes early stopping honest is that the stopping rule
            was fixed in advance.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A fixed layout carries a fixed bias that no amount of repetition removes; randomising turns it into spread.</li>
          <li>Blocking compares treatments within similar units, and gains precision when the blocks really are uniform.</li>
          <li>
            Controls must be comparable to the treated group: volunteers differ from non-volunteers, and blinding keeps
            expectations out of the measurements.
          </li>
          <li>Stopping at the first significant look inflates false positives; fix the stopping rule in advance.</li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
