import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { SliceTheLand } from '@/components/MeasureTheory/Products/SliceTheLand';
import { TheLedger } from '@/components/MeasureTheory/Products/TheLedger';
import { BallsBySlices } from '@/components/MeasureTheory/Products/BallsBySlices';

export default function ProductMeasuresPage() {
  return (
    <MeasureTheoryPageLayout slug="product-measures-and-fubini">
      <PageHeader title="Product Measures and Fubini’s Theorem" theme="rose">
        <p>
          Slice a loaf and add up the slices, and you have the volume of the loaf. Slice it the other way and you must get the same. For loaves that is plain enough. For functions on a plane it is a theorem, and it has a condition that can fail.
        </p>
      </PageHeader>

      <DemoSection title="Slice the Land Both Ways" try="Move the cut, change its direction, then drag the hilltops on the plan." demo={<SliceTheLand />} minHeight={1080}>
        <Prose>
          On a product of two spaces, a rectangle A × B should have measure μ(A) ν(B). Rectangles are the tiles, and the method of <LessonLink slug="building-measures">Building Measures</LessonLink> extends their prices to all measurable sets of the plane. If both spaces are finite, or can be cut into a list of finite parts, there is only one way to do it.
        </Prose>
        <Theorem name="Tonelli 1909, Fubini 1907" accent="rose">
          If f is measurable and never negative, then ∬ f = ∫ (∫ f(x, y) dy) dx = ∫ (∫ f(x, y) dx) dy, with infinity allowed. If f takes both signs, the same holds whenever ∬ |f| is finite.
        </Theorem>
        <Prose>
          In practice the two are used together. First take |f| and integrate it in whichever order is easier. If the answer is finite, the order no longer matters for f itself.
        </Prose>
      </DemoSection>

      <DemoSection title="A Ledger with Two Totals" try="Add up the rows first, then the columns. Then make the block one column wider." demo={<TheLedger />} minHeight={860}>
        <Prose>
          The entry is 1 on the diagonal, −1 just after it, and 0 everywhere else. A sum over rows and columns is an integral in which each cell has measure 1, so this is a case of Fubini’s theorem with the condition left out. The entries without their signs add up to infinity, and the two orders give different answers. No answer is the right one. A total over all the cells at once is not defined.
        </Prose>
        <Prose>
          Measurability matters too, as Wacław Sierpiński showed. In 1920 he used the axiom of choice to build a set in the plane that no line meets in more than two points, and that is still not measurable. If the continuum hypothesis is assumed as well, there is a set in the unit square that meets every vertical line in almost all its points and every horizontal line in at most a list of points. Each slice has a measure, and the two orders give 1 and 0. So that set cannot be measurable in the plane either.
        </Prose>
      </DemoSection>

      <DemoSection title="Balls in Every Dimension" try="Tap a dimension, and drag the teal handle to widen the band about the middle." demo={<BallsBySlices />} minHeight={980}>
        <TheoremProof
          kind="Theorem"
          accent="rose"
          statement={<>The ball of radius 1 in n dimensions has volume V<sub>n</sub> = (2π / n) V<sub>n−2</sub>, with V<sub>0</sub> = 1 and V<sub>1</sub> = 2.</>}
        >
          <p>
            Split the n coordinates into the first two, a point of the disc at distance r from its centre, and the other n − 2. Over such a point the slice of the ball is a ball of radius √(1 − r<sup>2</sup>) in n − 2 dimensions. By Fubini’s theorem, integrating over rings of length 2πr,
          </p>
          <Formula>
            V<sub>n</sub> = ∫<sub>0</sub><sup>1</sup> V<sub>n−2</sub> (1 − r<sup>2</sup>)<sup>(n−2)/2</sup> 2πr dr = (2π / n) V<sub>n−2</sub>.
          </Formula>
        </TheoremProof>
        <Prose>
          As soon as n is larger than 2π, each step shrinks the volume. The largest ball of all is in dimension 5, with volume 8π<sup>2</sup>/15, about 5.26. In dimension 30 it is about 0.00002, inside a cube of volume 2<sup>30</sup>.
        </Prose>
        <DeepDive title="The bell curve inside a ball" accentColor="rose">
          <p>
            The slice at height t is (1 − t<sup>2</sup>)<sup>(n−1)/2</sup> times the widest one, and for large n this is close to e<sup>−nt²/2</sup>, the bell curve with spread 1/√n. So nearly all of the volume lies within a few times 1/√n of the equator, for every equator at once. Many surprises of high-dimensional geometry and of statistics with many variables come from this.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Length times length extends from rectangles to all measurable sets of the plane.</li>
          <li>For functions that are never negative, slices may be added in either order.</li>
          <li>With both signs, check first that the total without signs is finite. Otherwise the order can matter.</li>
          <li>Slicing gives the volume of a ball in every dimension, and in high dimensions it is all near the middle.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for high-dimensional balls, <LessonLink slug="convergence-theorems">The Convergence Theorems</LessonLink> for the other exchange of limits, and <ModuleLink href="/probability/independence">Independence</ModuleLink>, which is what a product measure means in probability.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
