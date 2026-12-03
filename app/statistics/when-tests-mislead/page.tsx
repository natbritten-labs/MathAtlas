import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PowerExplorer } from '@/components/Statistics/Misleading/PowerExplorer';
import { JellyBeans } from '@/components/Statistics/Misleading/JellyBeans';
import { PHackingMachine } from '@/components/Statistics/Misleading/PHackingMachine';

export const metadata: Metadata = {
  title: 'When Tests Mislead | Statistics | MathAtlas',
  description:
    'A significance test keeps its promise only if you run one test, chosen in advance, and report it whatever happens. See what low power does to the results that reach significance, test twenty jelly beans at once, and p-hack a study of nothing into a publishable finding.',
};

export default function WhenTestsMisleadPage() {
  return (
    <StatisticsPageLayout slug="when-tests-mislead">
      <PageHeader title="When Tests Mislead" theme="teal">
        <p>
          A significance test is honest only if you run one test, decided in advance, and report it whatever happens.
          Test twenty things, or keep trying analyses until one looks good, or publish only the wins, and “p &lt;
          0.05” stops meaning what it says. This lesson lets you break the machinery yourself.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Power and the Winner’s Curse"
          theme="teal"
          description={
            <p>
              Drag the sample size up and watch the two curves pull apart, then drag the rose line to trade false
              alarms against misses. Set a small effect and a small sample, and look at where the significant studies
              sit in the bottom panel.
            </p>
          }
        />
        <PowerExplorer />
        <DeepDive title="Two Kinds of Error, and What Low Power Costs" accentColor="teal">
          <p>
            Jerzy Neyman and Egon Pearson set out the framework in 1933. A test can go wrong in two ways. A{' '}
            <em>Type I error</em> is a false alarm: declaring an effect when there is none. Its probability, α, is
            chosen by the researcher. A <em>Type II error</em> is a miss: failing to declare an effect that is real.
            Its probability is written β, and 1 − β is the <em>power</em> of the test. Power is not one number: it
            depends on how large the real effect is.
          </p>
          <p>
            Four quantities are tied together: the effect size, the sample size, α and the power. Any three fix the
            fourth. In the demo the test statistic z has a normal distribution with standard deviation 1, centred at 0
            if there is no effect and at d·√(n/2) if the true difference between the groups is d standard deviations
            with n people in each. For 80% power at α = 0.05 the centre must sit about 2.8 from zero, which gives
            n ≈ 2 × (2.8/d)²: about 63 per group for d = 0.5, and about 393 for d = 0.2. A t test, which has to
            estimate the standard deviation from the data, needs one more in each case: the familiar table values 64
            and 394.
          </p>
          <p>
            Jacob Cohen proposed the conventions d = 0.2, 0.5 and 0.8 for small, medium and large effects, and in a
            1962 survey of a year of published research in one psychology journal he found that typical studies had
            about an even chance of detecting a medium-sized effect. This is why a non-significant result from a
            small study says little. A miss was a likely outcome whether or not the effect is real, so “not
            significant” is not evidence of “no effect”.
          </p>
          <p>
            Low power also damages the results that do reach significance. To clear the bar, an estimate must be at
            least about twice its standard error, and in a small study that is larger than the true effect. So the
            significant estimates are the lucky overestimates. Andrew Gelman and John Carlin (2014) named the two
            consequences: a <em>Type M</em> (magnitude) error, the factor by which significant estimates exaggerate
            the truth, and a <em>Type S</em> (sign) error, a significant estimate pointing the wrong way. Both shrink
            towards harmlessness as power rises.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Twenty Jelly Beans"
          theme="teal"
          description={
            <p>
              No bean does anything, yet press Run the study a few times and count how often one lights up. Then make
              some effects real, reveal them, and switch between the corrections to see which beans each one keeps.
            </p>
          }
        />
        <JellyBeans />
        <DeepDive title="Controlling Errors Across Many Tests" accentColor="teal">
          <p>
            The scenario comes from Randall Munroe’s xkcd comic “Significant” (no. 882, 2011): scientists test twenty
            colours of jelly bean for a link with acne, one colour gives p &lt; 0.05, and that colour makes the front
            page. If every null hypothesis is true and the m tests are independent, the chance that at least one is
            significant at level α is 1 − (1 − α)<sup>m</sup>. For m = 20 and α = 0.05 that is 1 − 0.95<sup>20</sup> ≈
            64%. This probability of any false alarm in the whole family of tests is the{' '}
            <em>family-wise error rate</em>.
          </p>
          <p>
            The oldest remedy takes its name from Carlo Bonferroni’s inequality of 1936: the chance that any of m
            events happens is at most the sum of their chances. Holding each test to α/m therefore keeps the
            family-wise rate at or below α, with no assumption about how the tests depend on one another. Sture Holm’s
            step-down method (1979) gives the same guarantee and is never less powerful: compare the smallest p-value
            with α/m, the next with α/(m − 1), the next with α/(m − 2), and stop at the first that fails.
          </p>
          <p>
            With thousands of tests, avoiding even one false alarm costs nearly all the power. Yoav Benjamini and
            Yosef Hochberg (1995) proposed a different target: the <em>false discovery rate</em>, the expected
            proportion of the announced discoveries that are false. Sort the p-values, find the largest rank k with
            p<sub>(k)</sub> ≤ k·q/m, and reject the k smallest. For independent tests this holds the false discovery
            rate at q times the share of hypotheses that are truly null. It is the working standard in genomics and
            other fields that test thousands of hypotheses at once.
          </p>
          <p>
            The arithmetic does not care what the twenty things are. Twenty subgroups, twenty outcome measures or
            twenty time points within a single study behave like twenty jelly beans, though tests on the same people
            are usually correlated, which lowers the family-wise rate somewhat without making it 5%.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The p-Hacking Machine"
          theme="teal"
          description={
            <p>
              You have run a study of a treatment that does nothing, and it shows nothing. Pull the levers one at a
              time until Publish lights up, then see how 2,000 researchers fare with the same levers and what a
              publication filter does to 500 honest studies.
            </p>
          }
        />
        <PHackingMachine />
        <DeepDive title="Researcher Degrees of Freedom" accentColor="teal">
          <p>
            Everything in this demo is simulated. Each study has two groups of 20, two outcome measures with
            correlation 0.5, a subgroup label unrelated to either, and a treatment with no effect at all. The four
            levers together open 36 analyses of the same data, and a researcher who reports the best of them finds p
            &lt; 0.05 in roughly 43% of studies in this simulation, against the 5% that a single planned test
            delivers. No single lever does much more than double the rate; it is the combinations that multiply.
          </p>
          <p>
            Joseph Simmons, Leif Nelson and Uri Simonsohn made this point in “False-Positive Psychology”
            (Psychological Science, 2011). They showed by simulation that a few common and individually defensible
            choices, which they called <em>researcher degrees of freedom</em>, can together raise the false-positive
            rate above 60%. Andrew Gelman and Eric Loken’s “garden of forking paths” adds that none of this needs
            conscious cheating. A researcher who runs only one analysis, but chooses it after seeing the data, has
            still walked one path out of many that were open.
          </p>
          <p>
            Selection also operates between studies. If journals print mainly significant results, the published
            record of a non-existent effect is a set of confident overestimates that agree with each other, as the
            funnel plot shows. John Ioannidis argued in his 2005 essay “Why Most Published Research Findings Are
            False” that low power, flexible analysis and selective publication together could make false findings the
            majority in some fields. In 2015 the Open Science Collaboration repeated 100 published psychology studies:
            97% of the originals had reported statistically significant results, and 36% of the replications did.
          </p>
          <p>
            The remedies all remove the freedom to choose after looking. Pre-registration fixes the hypothesis, the
            sample size and the analysis in advance. Registered reports have journals accept a study on its design,
            before the results exist. Reporting every analysis that was run, replicating important findings, and
            judging evidence by estimates and their intervals instead of by which side of a threshold a p-value fell
            all help too.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Power is the chance of detecting a real effect; effect size, sample size, α and power fix one another.</li>
          <li>In a low-powered study a miss means little, and a significant result overstates the effect.</li>
          <li>
            Twenty tests of nothing give at least one “significant” result 64% of the time; Bonferroni, Holm and
            Benjamini–Hochberg correct for it.
          </li>
          <li>
            A p-value keeps its meaning only for an analysis fixed in advance and reported whatever it shows.
          </li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
