import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SimpsonsParadox } from '@/components/Statistics/Causation/SimpsonsParadox';
import { ArrowsAndConfounders } from '@/components/Statistics/Causation/ArrowsAndConfounders';
import { TheCoinFlip } from '@/components/Statistics/Causation/TheCoinFlip';

export const metadata: Metadata = {
  title: 'Correlation and Causation | Statistics | MathAtlas',
  description:
    'Why correlation is not causation, and what to do about it. Split the 1973 Berkeley admissions by department and watch the gap reverse, rewire a causal diagram to see when adjusting for a third variable helps and when it hurts, and compare a study where patients choose their treatment with one where a coin does.',
};

export default function CorrelationAndCausationPage() {
  return (
    <StatisticsPageLayout slug="correlation-and-causation">
      <PageHeader title="Correlation and Causation" theme="teal">
        <p>
          Everyone knows that correlation is not causation. Fewer know why, or what to do about it. The trouble has a
          shape: a third variable sitting in one of three positions, and in two of them the standard advice, “adjust
          for it”, makes things worse.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Simpson’s Paradox"
          theme="teal"
          description={
            <p>
              Press “Split by department” and watch a 14-point gap in favour of men break into six departments, most
              of which favour women. Then open “Who applied where”, and drag the slider to let women apply like men.
            </p>
          }
        />
        <SimpsonsParadox />
        <DeepDive title="Berkeley, 1973, and Which Table to Believe" accentColor="teal">
          <p>
            The data come from Peter Bickel, Eugene Hammel and J. William O’Connell, “Sex Bias in Graduate Admissions:
            Data from Berkeley” (Science, 1975). Across the whole campus for autumn 1973, about 44% of 8,442 male
            applicants were admitted and about 35% of 4,321 female applicants, which looked like bias against women.
            Department by department there was no such pattern, and if anything a small bias the other way. Women had
            applied disproportionately to departments that were hard to get into for everyone. The demo uses the six
            largest departments, where the pooled figures are 44.5% of 2,691 men and 30.4% of 1,835 women.
          </p>
          <p>
            The arithmetic is that a pooled rate is a weighted average of the departmental rates, with weights equal
            to the share of the group applying to each department. If p<sub>k</sub> is a group’s admission rate in
            department k and w<sub>k</sub> the share of its applications sent there, the pooled rate is the sum of
            w<sub>k</sub>p<sub>k</sub>. Two groups with different weights can have pooled rates in the opposite order
            to every one of their p<sub>k</sub>. <em>Direct standardisation</em>, the slider in the demo, gives both
            groups the same weights: with the men’s weights the women’s rate becomes 51.6% against the men’s 44.5%.
            In the vector picture each department is a step of (applicants, admitted), a rate is a slope, and a sum
            of steeper steps can still be the shallower vector if its long steps are the shallow ones.
          </p>
          <p>
            The reversal is named after Edward Simpson, who described it in 1951, though Udny Yule had noted the
            same effect in 1903. In its strict form one group leads in every stratum and trails overall. Berkeley is
            the milder and more common case: women led in four departments of the six, and the large pooled gap
            vanished.
          </p>
          <p>
            Arithmetic alone does not say which table to believe. Whether the pooled or the split comparison answers
            the question depends on the causal story: here, on the fact that applicants choose a department before
            any committee decides. Splitting is right for asking whether committees treated men and women
            differently. It does not show that nothing unfair happened, and the authors noted that the data cannot
            say why women applied where they did. In other problems the pooled table is the right one, as the
            mediator in the next demo shows.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Arrows and Confounders"
          theme="teal"
          description={
            <p>
              Choose a preset, then switch the analysis between “Everyone”, “Adjust for Z” and “Only high Z”, and see
              which one lands on the dashed line of truth. Click the links in the diagram to rewire it yourself.
            </p>
          }
        />
        <ArrowsAndConfounders />
        <DeepDive title="Forks, Chains and Colliders" accentColor="teal">
          <p>
            A causal diagram has a node for each variable and an arrow from each cause to its effect. Sewall Wright
            introduced the idea as path analysis in the 1920s, and from the 1990s Judea Pearl and others developed it
            into a general graphical theory of causation. With three variables, a third variable Z can sit between X
            and Y in three ways: as a <em>fork</em> (X ← Z → Y, a common cause), a <em>chain</em> (X → Z → Y, a
            mediator) or a <em>collider</em> (X → Z ← Y, a common effect). Larger diagrams are assembled from these
            three junctions.
          </p>
          <p>
            A fork and a chain both let association flow between X and Y, and holding Z fixed blocks it. For a fork
            that is the cure: the association was never an effect of X. For a chain it removes the very effect being
            studied, and what remains is only the direct effect that bypasses Z. A collider is the reverse of both:
            it blocks association when left alone and opens a path when it is held fixed. In the demo’s linear model
            with unit noise, a collider built with strengths a and b gives a slope of exactly zero using everyone and
            −ab/(1 + b²) after adjusting for Z.
          </p>
          <p>
            Selecting a sample on a collider does the same as adjusting for it. Joseph Berkson pointed out in 1946
            that two diseases unrelated in the population can appear associated among hospital patients, because
            either disease makes admission more likely; this is now called Berkson’s paradox. So “control for
            everything available” is not safe advice. Whether to adjust for a variable depends on where it sits.
          </p>
          <p>
            The diagram has to come from knowledge of the subject, because the data cannot supply it. The preset
            “Same scatter, X causes Y” produces X and Y with exactly the same joint distribution as the Confounder
            preset, from a world in which X really does drive Y. Measuring Z can rule out some diagrams, since a
            fork and a chain both predict no association within a slice of Z and a collider does not, but a fork and
            a chain cannot be told apart from correlations at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Coin Flip"
          theme="teal"
          description={
            <p>
              The drug helps, and yet the patients who chose it do worse. Switch to “A coin chooses” and watch the two
              groups even out, then raise the number of patients and see which histogram closes in on the truth.
            </p>
          }
        />
        <TheCoinFlip />
        <DeepDive title="Why Randomisation Works, and What to Do Without It" accentColor="teal">
          <p>
            In an observational study the treated and untreated differ in the treatment and in whatever led them to
            it. In this demo that is severity: the sicker take the drug, and sickness lowers the recovery score. The
            difference in means converges to the true effect minus (cost of one unit of severity) × (severity gap
            between the groups), and no sample size shrinks the second term. Adjusting for the confounder removes it
            only if every confounder is measured, measured accurately, and modelled correctly.
          </p>
          <p>
            Randomisation makes the treatment independent of every other cause of the outcome, measured or not. The
            two groups then differ only by chance and by the treatment, the difference in means is an unbiased
            estimate of the average effect, and the size of the chance differences is known from the randomisation
            itself, which is what justifies the significance test. R. A. Fisher introduced randomisation for
            agricultural field experiments in the 1920s. The first widely cited randomised clinical trial is the
            British Medical Research Council’s trial of streptomycin for tuberculosis, published in 1948 and designed
            by Austin Bradford Hill.
          </p>
          <p>
            Some questions cannot be put to an experiment. Nobody can assign people to smoke. The conclusion that
            smoking causes lung cancer rests on many kinds of observational evidence together: the studies of Richard
            Doll and Bradford Hill from 1950 onwards, Jerome Cornfield’s argument of 1959 that a confounder strong
            enough to explain the association would itself have to be implausibly powerful, and the list of
            considerations Hill set out in 1965 for judging when an association is causal.
          </p>
          <p>
            Fisher himself disputed the conclusion. He suggested that a common genetic cause might dispose people
            both to smoke and to develop cancer, which is a confounder of exactly the kind in the second demo. The
            suggestion was a legitimate question, and it was answered by evidence and argument of the sort Cornfield
            gave, since no coin could be flipped.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A comparison can point one way overall and the other way within groups; which to believe depends on the causal story.</li>
          <li>Adjust for a common cause of X and Y, but not for a step on the path between them if you want the total effect.</li>
          <li>Adjusting for a common effect, or selecting a sample on it, creates an association out of nothing.</li>
          <li>Randomisation balances every cause, measured or not; without it, more data only sharpens a biased answer.</li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
