import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SamplingDistribution } from '@/components/Statistics/Sampling/SamplingDistribution';
import { PollOfMillions } from '@/components/Statistics/Sampling/PollOfMillions';
import { SquareRootLaw } from '@/components/Statistics/Sampling/SquareRootLaw';

export const metadata: Metadata = {
  title: 'Samples and Populations | Statistics | MathAtlas',
  description:
    'Draw a population, sample it thousands of times and watch the sampling distribution build. Play pollster against a mail-in poll of millions that gets it wrong, and see why a random sample of a thousand is enough for a whole country.',
};

export default function SamplesAndPopulationsPage() {
  return (
    <StatisticsPageLayout slug="samples-and-populations">
      <PageHeader title="Samples and Populations" theme="teal">
        <p>
          You cannot ask everyone. Statistics rests on a surprising fact: a sample chosen by chance tells you about
          the whole, with an error you can calculate before you collect a single answer. A sample chosen any other
          way can be enormous and still wrong.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Sampling Distribution"
          theme="teal"
          description={
            <p>
              Press Step to watch one sample fall out of the population and its mean drop into the pile, then press
              + 1,000. Redraw the population with your pointer, change n, and switch the statistic to Maximum.
            </p>
          }
        />
        <SamplingDistribution />
        <DeepDive title="Three Distributions, the Standard Error, and Where the Bell Comes From" accentColor="teal">
          <p>
            Three different distributions are on the screen, and most confusion about statistics comes from merging
            them. The <em>population</em> is the distribution of single values, with mean μ and standard deviation σ;
            it is fixed and usually unknown. The <em>sample</em> is the n values you happened to draw; it looks
            roughly like the population, with its own mean x̄ and standard deviation s. The{' '}
            <em>sampling distribution</em> is the distribution of a statistic such as x̄ over every sample you might
            have drawn. In practice you see one sample and so one value from it; the simulation shows the rest.
          </p>
          <p>
            For n independent draws the sample mean has expected value μ and standard deviation σ/√n, whatever the
            shape of the population, provided σ is finite. That standard deviation is called the{' '}
            <em>standard error</em> of the mean. It is exact, not an approximation, and it says how far x̄ typically
            lands from μ. The <em>central limit theorem</em> adds the shape: as n grows, the distribution of x̄
            approaches a normal curve with that mean and that spread. How large n must be depends on the population.
            One that is already roughly bell-shaped needs only a handful of values; a strongly skewed one, or the Wild preset with its far
            lump, needs many more. See also the Probability module’s lesson on the central limit theorem.
          </p>
          <p>
            The theorem is about sums and averages. Other statistics have sampling distributions too, but each must
            be worked out for itself. The sample median is approximately normal for large n, with a standard error
            that depends on the height of the density at the population median; for normal data it is about 1.2533
            σ/√n, where 1.2533 is √(π/2), so the median is a little noisier than the mean there. The sample maximum
            is not approximately normal at all. If F is the population’s cumulative distribution and f its density,
            the largest of n values has density n F(x)<sup>n−1</sup> f(x), which piles up against the upper edge of
            the population and always falls short of it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Poll of Millions"
          theme="teal"
          description={
            <p>
              You are the pollster. Take a random sample, run the mail-in poll, and press Play to repeat both; then
              reveal the truth. Try to rescue the mail-in poll by mailing more ballots.
            </p>
          }
        />
        <PollOfMillions />
        <DeepDive title="The Literary Digest, 1936: Bias Does Not Average Away" accentColor="teal">
          <p>
            In 1936 the magazine <em>The Literary Digest</em> mailed about ten million mock ballots for the American
            presidential election and got about 2.4 million back. They predicted that Alf Landon would win with 57%
            of the vote. Franklin Roosevelt won with about 61% and carried 46 of the 48 states. George Gallup, with
            a sample of about 50,000, predicted Roosevelt’s win.
          </p>
          <p>
            Two things went wrong, and the demo has a control for each. The Digest’s mailing list came from its own
            subscribers, telephone directories and car registrations, which in 1936 described people wealthier than
            the electorate as a whole. That is <em>selection bias</em>: some voters were far likelier than others to
            be asked. Then only about a quarter of those asked replied, and the people who reply to a poll can differ
            from those who do not. That is <em>non-response bias</em>, and it made matters worse.
          </p>
          <p>
            An estimate’s error has two parts. <em>Sampling error</em> is the scatter from one sample to the next; it
            shrinks like 1/√n, and the margin of error measures it. <em>Bias</em> is the distance between the truth
            and the value the method is aiming at; it does not depend on n at all. A larger sample cures sampling
            error, not bias, so a biased poll of millions is confidently wrong: its margin of error closes in on the
            wrong number. A margin of error is a statement about a random sample, and says nothing about a sample
            chosen another way.
          </p>
          <p>
            Gallup’s own method, quota sampling, in which interviewers choose respondents to fill quotas, failed in
            its turn in 1948, the election of the “Dewey Defeats Truman” headline. Probability sampling, in which
            chance and not the interviewer decides who is asked, became the standard afterwards. The demo’s
            electorate is simulated; its parameters are chosen to echo 1936, not to reconstruct it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Square-Root Law"
          theme="teal"
          description={
            <p>
              Slide your sample size along the line and press Play to check it by simulation. Then shrink the
              population from 300 million to 10,000, and press New groups to see who tops the league table.
            </p>
          }
        />
        <SquareRootLaw />
        <DeepDive title="De Moivre’s Equation and Why Pollsters Stop Near a Thousand" accentColor="teal">
          <p>
            For a proportion p estimated from a random sample of n, the standard error is √(p(1 − p)/n), and the
            usual 95% margin of error is 1.96 times that. It is largest at p = ½, where it is about 0.98/√n: ±10
            points at n = 100, ±3.1 at n = 1,000, ±1.0 at n = 10,000. For a mean the same law reads σ/√n. It appears
            in Abraham de Moivre’s work on the binomial distribution in the 1730s. Because of the square root,
            precision is expensive: halving the error takes four times the sample, and one more decimal place takes
            a hundred times.
          </p>
          <p>
            The size of the population enters only through the <em>finite population correction</em>. When n people
            are drawn without replacement from N, the standard error is multiplied by √((N − n)/(N − 1)). For 1,000
            people out of 300 million that factor is 0.999998; out of 10,000 it is still 0.95. So a sample of 1,000
            serves a country as well as it serves a city, and pollsters commonly stop at 1,000 to 2,000
            people: beyond that, each extra interview buys little. The margin of error covers sampling error only.
            It says nothing about a skewed list, people who do not reply, or a badly worded question, which are
            often the larger problem.
          </p>
          <p>
            Howard Wainer called σ/√n “the most dangerous equation”, because of what happens when it is forgotten.
            Rank schools, counties or hospitals by an average, and the smallest units crowd both ends of the table,
            since their averages are the noisiest. Seeing small units at the top, it is tempting to conclude that
            being small is good, while the same units fill the bottom for the same reason. A funnel plot, with the
            lines μ ± 1.96 σ/√n drawn in, shows how much of a league table is sampling error. It does not show that
            every difference is noise: a unit well outside the funnel deserves a second look.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>
            A statistic varies from sample to sample; its sampling distribution, not the population’s, tells you how
            far to trust it.
          </li>
          <li>
            The sample mean centres on μ with standard error σ/√n, and for large n its distribution is close to
            normal.
          </li>
          <li>
            Halving the error takes four times the sample, and the size of the population barely matters.
          </li>
          <li>A bigger sample shrinks sampling error and leaves bias untouched: a biased poll of millions is confidently wrong.</li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
