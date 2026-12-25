import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { PriceJump } from '@/components/MeasureTheory/Hausdorff/PriceJump';
import { CheapestCover } from '@/components/MeasureTheory/Hausdorff/CheapestCover';
import { WeighWithABall } from '@/components/MeasureTheory/Hausdorff/WeighWithABall';

export default function HausdorffMeasurePage() {
  return (
    <MeasureTheoryPageLayout slug="hausdorff-measure">
      <PageHeader title="Hausdorff Measure and Dimension" theme="rose">
        <p>
          A curve has length and no area. A sheet has area and infinite length. Each shape seems to have one scale on which its size is neither 0 nor infinite. In 1918 Felix Hausdorff found that the scale need not be a whole number. For the Cantor set it is log 2 / log 3, about 0.631.
        </p>
      </PageHeader>

      <DemoSection title="One Power Is Right" try="Move s across the dashed line, raise the number of rounds, and try each shape." demo={<PriceJump />} minHeight={940}>
        <Prose>
          Cover a shape by small pieces and charge size<sup>s</sup> for each. With s = 1 this adds up lengths, and with s = 2 it adds up areas, apart from a constant. Now let s be any number, and let the pieces shrink. The price rushes to infinity for small s and to 0 for large s, and it changes over at a single value.
        </Prose>
        <Theorem kind="Definition" accent="rose">
          The <strong>Hausdorff measure</strong> H<sup>s</sup>(A) is the limit, as δ → 0, of the lowest total of (diam U<sub>i</sub>)<sup>s</sup> over all lists of sets U<sub>i</sub> of diameter at most δ that cover A. The <strong>Hausdorff dimension</strong> of A is the value of s at which H<sup>s</sup>(A) falls from ∞ to 0.
        </Theorem>
        <Prose>
          For each s this is a measure on the sets that <LessonLink slug="building-measures">Carathéodory’s test</LessonLink> admits, and those include all the usual ones. Hausdorff started from Carathéodory’s paper of 1914, which had treated whole-number dimensions.
        </Prose>
      </DemoSection>

      <DemoSection title="Find the Cheapest Cover" try="Draw something, move s, and see large squares break up into small ones." demo={<CheapestCover />} minHeight={920}>
        <Prose>
          The definition asks for the cheapest cover of all, and that is the hard part. The demo solves an easier version exactly. It allows only squares that come from halving the frame again and again, and decides for each one whether to keep it or to pay for its four quarters. This lowest price differs from the one with free sets by a constant factor at most, for each s, so it finds the same dimension.
        </Prose>
        <Prose>
          The drawing here is made of small squares, so once the squares match the ink it is an ordinary patch of dimension 2. A true curve or a true dust would go on for ever.
        </Prose>
      </DemoSection>

      <DemoSection title="Weigh Dust with a Ball" try="Change the sizes of the two copies, pick a point of the dust, and shrink the ball." demo={<WeighWithABall />} minHeight={960}>
        <TheoremProof
          kind="Theorem"
          name="mass distribution"
          accent="rose"
          statement={<>Suppose a mass μ sits on A, and every set U has μ(U) ≤ c (diam U)<sup>s</sup>. Then H<sup>s</sup>(A) ≥ μ(A) / c.</>}
        >
          <p>Take any cover of A by sets U<sub>i</sub>. They must hold all the mass, so</p>
          <Formula>
            μ(A) ≤ Σ μ(U<sub>i</sub>) ≤ c Σ (diam U<sub>i</sub>)<sup>s</sup>.
          </Formula>
          <p>So no cover is cheaper than μ(A) / c.</p>
        </TheoremProof>
        <Prose>
          A cover gives an upper bound on the price, and a mass gives a lower one. For a set made of separate copies of itself with ratios p and q, sharing the mass as p<sup>s</sup> to q<sup>s</sup> with p<sup>s</sup> + q<sup>s</sup> = 1 makes the two meet at the same s. So that s is the dimension. For the middle-thirds set the bounds even give the measure itself, and it is exactly 1.
        </Prose>
        <DeepDive title="What is still unknown" accentColor="rose">
          <p>
            Finding the dimension is much easier than finding the measure. The Sierpiński triangle has dimension log 3 / log 2, and its Hausdorff measure in that dimension lies between 0.77 and 0.82. As far as we could find in December 2026, nobody knows its exact value. The same is true of the Koch curve. The natural covers are not the cheapest ones, and no one has a way to find the best.
          </p>
          <p>
            <ModuleLink href="/kakeya-conjecture">The Kakeya Conjecture</ModuleLink> is about dimension in this sense: how small can a set be that contains a line segment in every direction?
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Charge size to the power s for each piece of a cover, and at most one s can give a price that is neither 0 nor infinite.</li>
          <li>That s is the dimension, and it can be any number from 0 up.</li>
          <li>Covers bound the measure from above, and masses from below.</li>
          <li>Even for well-known fractals the exact measure can be out of reach.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fractals/measuring-roughness">Measuring Roughness</ModuleLink> for dimension by counting boxes, and <LessonLink slug="cantor-set">The Cantor Set</LessonLink> for the dust itself.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
