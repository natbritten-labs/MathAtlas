import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { CountTheCopies } from '@/components/Fractals/Dimension/CountTheCopies';
import { DimensionMeter } from '@/components/Fractals/Dimension/DimensionMeter';
import { UnequalPieces } from '@/components/Fractals/Dimension/UnequalPieces';

export default function MeasuringRoughnessPage() {
  return (
    <FractalsPageLayout slug="measuring-roughness">
      <PageHeader title="Measuring Roughness" theme="teal">
        <p>
          A Koch curve is infinitely long and has no area. Asking for its length or its area gets you nowhere. Ask instead how fast the number of pieces grows as you look closer, and you get a sensible number between one and two.
        </p>
      </PageHeader>

      <DemoSection title="Count the Copies" try="Split a line and a square first, then the shapes that are neither." demo={<CountTheCopies />} minHeight={700}>
        <Prose>
          Halve the scale and a line splits into 2 copies of itself, a square into 4, a cube into 8. The power of two is the dimension. So for any shape made of N copies of itself, each 1/m of its size, define the <strong>similarity dimension</strong> as the
          power D that satisfies m<sup>D</sup> = N:
        </Prose>
        <Formula>D = log N / log m</Formula>
        <Prose>For the Koch curve N = 4 and m = 3, so D = log 4 / log 3, about 1.262. It takes up more room than a line and less than a patch of the plane.</Prose>
      </DemoSection>

      <DemoSection title="The Dimension Meter" try="Measure a coastline, then draw something of your own and measure that." demo={<DimensionMeter />} minHeight={1000}>
        <Prose>
          Most rough things are not made of exact copies. Lay a grid over them instead and count the boxes they touch. If the count grows like the power D of the number of boxes along a side, D is the <strong>box dimension</strong>. On logarithmic
          scales a power law is a straight line, and its slope is the dimension.
        </Prose>
        <Prose>
          The box dimension is defined by a limit, as the boxes shrink to nothing. A computer cannot take that limit. What it can give is a slope over a stated range of sizes, which is an estimate. It is thrown off by the coarsest grids, where a few
          boxes cover everything, and by the finest, where the drawing runs out of detail.
        </Prose>
        <DeepDive title="Four kinds of dimension" accentColor="teal">
          <p>
            The <strong>topological dimension</strong> is always a whole number: any curve has 1, however rough. The <strong>similarity dimension</strong> needs exact copies. The <strong>box dimension</strong> works for any bounded shape, though its limit can fail to
            exist. The <strong>Hausdorff dimension</strong>, defined by Felix Hausdorff in 1918, allows covers by pieces of different sizes, and is the one most theorems are about.
          </p>
          <p>
            They need not agree. The fractions between 0 and 1 have Hausdorff dimension 0, since they can be listed, but box dimension 1, since every box contains some. For self-similar shapes whose pieces do not overlap, the last three are equal.
            Mandelbrot’s first definition of a fractal was a set whose Hausdorff dimension exceeds its topological dimension.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Pieces of Different Sizes" try="Change the three sizes until two pieces overlap." demo={<UnequalPieces />} minHeight={780}>
        <Prose>When the copies have different sizes r<sub>1</sub>, r<sub>2</sub>, …, no single scale will do. The right equation was found by Pat Moran in 1946:</Prose>
        <TheoremProof
          kind="Theorem"
          name="Moran’s equation"
          statement={<>If a shape is made of non-overlapping copies of itself with ratios r<sub>1</sub>, …, r<sub>k</sub>, all less than 1, its dimension is the one number s with r<sub>1</sub><sup>s</sup> + … + r<sub>k</sub><sup>s</sup> = 1.</>}
        >
          <p>
            There is exactly one such s, because the sum falls steadily from k at s = 0 towards 0. For the box dimension, let N(δ) be the number of boxes of side δ that the shape needs. The i-th copy is the whole shape scaled by r<sub>i</sub>, so it needs
            as many boxes of side δ as the whole needs of side δ/r<sub>i</sub>. Up to boxes shared at the joins,
          </p>
          <Formula>
            N(δ) = N(δ/r<sub>1</sub>) + … + N(δ/r<sub>k</sub>).
          </Formula>
          <p>
            A power law N(δ) = C δ<sup>−s</sup> satisfies this exactly when 1 = r<sub>1</sub><sup>s</sup> + … + r<sub>k</sub><sup>s</sup>. Bounding N above and below by two such laws, and carrying the bounds from large boxes to small, shows that the power must be s. The full
            proof, which also covers the Hausdorff dimension, spreads a unit of mass so that the i-th copy receives r<sub>i</sub><sup>s</sup> of it.
          </p>
        </TheoremProof>
        <Prose>
          “Non-overlapping” has a precise meaning, called the open set condition: there must be an open region that contains its own k images, and those images must not meet. The copies may touch at their edges. When they really overlap, the equation gives only an upper limit, and
          finding the true dimension can be a research problem.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Dimension is a power: how fast the count of pieces grows as the pieces shrink.</li>
          <li>For N copies at 1/m of the size, the similarity dimension is log N / log m.</li>
          <li>A box count works on anything you can draw. It is an estimate, and it depends on the range of sizes used.</li>
          <li>For copies of different sizes, solve Moran’s equation. If the copies overlap it gives only an upper limit.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/diophantine-approximation/metric-theory">Metric Theory</ModuleLink> for the Hausdorff dimension of sets of numbers, <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the measures behind it, and{' '}
          <LessonLink slug="how-long-is-a-coastline">How Long Is a Coastline?</LessonLink> for the measurement that started the subject.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
