import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { BandOfHeights } from '@/components/MeasureTheory/Functions/BandOfHeights';
import { StepsFromBelow } from '@/components/MeasureTheory/Functions/StepsFromBelow';
import { BuyUniformity } from '@/components/MeasureTheory/Functions/BuyUniformity';

export default function MeasurableFunctionsPage() {
  return (
    <MeasureTheoryPageLayout slug="measurable-functions">
      <PageHeader title="Measurable Functions" theme="rose">
        <p>
          For how much of the day is it warmer than 20 degrees? To answer, collect the moments when it is, and measure that set of moments. A function is measurable when every question of this kind has an answer. That turns out to be a very mild demand.
        </p>
      </PageHeader>

      <DemoSection title="Where Does It Land?" try="Drag the two blue edges of the band, then type a function of your own." demo={<BandOfHeights />} minHeight={860}>
        <Theorem kind="Definition" accent="rose">
          A function f is <strong>measurable</strong> when, for every height t, the set of points where f(x) &gt; t is measurable.
        </Theorem>
        <Prose>
          Bands follow from this, since a band is “above one height, but not above another”. Every continuous function passes: where it is above t it stays above t for a while, so the set is a union of open intervals. Sums, products and limits of measurable functions are measurable as well. To leave the family you need something like the sets of <LessonLink slug="non-measurable-sets">Non-Measurable Sets</LessonLink>, which take endless choosing to make.
        </Prose>
        <DeepDive title="Why limits stay in the family" accentColor="rose">
          <p>Let f be the greatest value among f<sub>1</sub>, f<sub>2</sub>, f<sub>3</sub>, … at each point. Then f(x) &gt; t exactly when some f<sub>n</sub>(x) &gt; t, so</p>
          <Formula>
            {'{f > t}'} = {'{'}f<sub>1</sub> &gt; t{'}'} ∪ {'{'}f<sub>2</sub> &gt; t{'}'} ∪ {'{'}f<sub>3</sub> &gt; t{'}'} ∪ …
          </Formula>
          <p>
            A list of measurable sets has a measurable union, so f is measurable. Least values work in the same way, and a limit is made from the two. Limits of continuous functions do not stay continuous. This is a main reason for working with the larger family.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Staircases from Below" try="Raise n and watch the steps fill the space under the curve. Try the function that runs off to infinity." demo={<StepsFromBelow />} minHeight={840}>
        <TheoremProof
          kind="Theorem"
          accent="rose"
          statement={<>Every measurable function that is never negative is the limit of a rising sequence of <strong>simple functions</strong>, which take only finitely many values.</>}
        >
          <p>
            At stage n round f(x) down to a multiple of 2<sup>−n</sup>, and use n in place of anything larger. Only finitely many heights are left. Each is taken where f lies in a band, and that set is measurable. Halving the spacing never lowers a rounded value, so the steps rise. As soon as n is larger than f(x), the step lies within 2<sup>−n</sup> of it.
          </p>
        </TheoremProof>
        <Prose>
          The steps cut the height, not the axis. That is what lets them follow a function that jumps about wildly, and <LessonLink slug="lebesgue-integration">The Lebesgue Integral</LessonLink> is built on them.
        </Prose>
      </DemoSection>

      <DemoSection title="Uniform Convergence for a Small Fee" try="Lower the tolerance, choose how much length to give up, and jump to the first n that will do." demo={<BuyUniformity />} minHeight={900}>
        <Theorem name="Severini 1910, Egorov 1911" accent="rose">
          Suppose measurable functions on a set of finite measure converge at almost every point. Then for every δ &gt; 0 a set of measure less than δ can be taken away so that on the rest they converge uniformly.
        </Theorem>
        <Prose>
          The powers of x go to 0 at each point below 1, but never all together: near 1 there is always one that lags. Cut off any sliver at that end, and the rest goes down as one. Carlo Severini and Dmitri Egorov found independently that this always works. The amber line in the demo is the greatest value still to come at each point, and where it is under the tolerance the matter is settled for good.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A function is measurable when the set where it exceeds any given height can be measured.</li>
          <li>The family is closed under limits, as the continuous functions are not.</li>
          <li>Simple functions with finitely many values climb to any function that is never negative.</li>
          <li>On a set of finite measure, convergence at almost every point is nearly uniform convergence.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="modes-of-convergence">Modes of Convergence</LessonLink> for the other ways to converge, <LessonLink slug="probability-as-measure">Probability as Measure</LessonLink>, where measurable functions are called random variables, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for uniform convergence itself.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
