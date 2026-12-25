import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { OuterMeasureDemo } from '@/components/MeasureTheory/Lebesgue/OuterMeasureDemo';
import { StretchTheSet } from '@/components/MeasureTheory/Lebesgue/StretchTheSet';
import { DensityLens } from '@/components/MeasureTheory/Lebesgue/DensityLens';

export default function LebesgueMeasurePage() {
  return (
    <MeasureTheoryPageLayout slug="lebesgue-measure">
      <PageHeader title="Lebesgue Measure" theme="rose">
        <p>
          To find the area of a lake, lay a grid over the map. The squares wholly in the water give a lower bound, and the squares that touch water give an upper one. Finer squares bring the two together. Henri Lebesgue’s thesis of 1902 turned this into a theory of size that reaches far past lakes.
        </p>
      </PageHeader>

      <DemoSection title="The Measuring Table" try="Keep cutting the boxes, then try the fat dust, the fractions, and a shape of your own." demo={<OuterMeasureDemo />} minHeight={980}>
        <Prose>
          The bounds are certain. A box counts as inside or outside only when that has been worked out for the whole box, corners and all, and every box that is not settled goes on the upper bill. For the snowflake that means the finished curve, not one of its polygons.
        </Prose>
        <Theorem kind="Definition" accent="rose">
          The <strong>outer measure</strong> of a set is the greatest lower bound of the total areas of all lists of boxes that cover it, endless lists included.
        </Theorem>
        <Prose>
          The endless lists are the whole difference. With finitely many boxes, the points with fractional coordinates cost a full square, because their boxes must cover the gaps too. With an endless list they cost nothing. For the lower bound, Lebesgue did not fill the set from inside. He covered what is <em>outside</em> it and subtracted.
        </Prose>
      </DemoSection>

      <DemoSection title="Push the Plane About" try="Drag the two arrows and watch every box change by the same factor." demo={<StretchTheSet />} minHeight={860}>
        <TheoremProof
          kind="Theorem"
          accent="rose"
          statement={<>Moving a set does not change its measure, and a linear map T multiplies every measure by |det T|.</>}
        >
          <p>
            Sliding a cover gives a cover of the slid set at the same price, so slides change nothing. A linear map takes every small square of a grid to the same parallelogram, slid about. So it multiplies the area of each square by one number c(T), and the squares inside and around a set carry that factor over to the set. It remains to find c. Applying one
            map after another gives
          </p>
          <Formula>c(ST) = c(S) c(T).</Formula>
          <p>
            Every invertible map is a chain of stretches along one axis, slants and swaps of the axes. A stretch by s has c = |s|, a swap has c = 1, and a slant has c = 1, because it slides each row of a rectangle and the overhang fits back in. These agree with |det|, which multiplies along chains in the same way.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="A Magnifying Lens" try="Put the lens on the rim, on a corner, and in the dust, and magnify." demo={<DensityLens />} minHeight={1080}>
        <Prose>
          Lebesgue’s <strong>density theorem</strong> says that a measurable set has no soft edges, except on a set of measure 0. At almost every point of the set, the set fills nearly all of any tiny window. At almost every point outside, it fills nearly none.
        </Prose>
        <DeepDive title="What the density theorem is good for" accentColor="rose">
          <p>
            Suppose a set E of positive length is cut out of the line, and slide a copy of it by a tiny amount t. Choose an interval that E fills to 99%. The slid copy fills it to nearly 99% as well, and two sets that each fill 99% of an interval must overlap. So for all small enough t there are two points of E at distance exactly t. Hugo Steinhaus proved this
            in 1920, and <LessonLink slug="non-measurable-sets">Non-Measurable Sets</LessonLink> uses it.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A set has a measure when covers from outside and covers of its complement agree on the answer.</li>
          <li>Endless lists of boxes measure sets that no finite grid can: dust, fractions, and dust with area.</li>
          <li>The measure ignores slides and turns, and a linear map multiplies it by the size of its determinant.</li>
          <li>Seen closely enough, a measurable set is almost everywhere either all there or not there at all.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="building-measures">Building Measures</LessonLink> for the construction in general, <LessonLink slug="cantor-set">The Cantor Set</LessonLink> for the dust, <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink> for the snowflake, and <ModuleLink href="/real-analysis/integration">Integration</ModuleLink> for
          Riemann’s use of finite sums.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
