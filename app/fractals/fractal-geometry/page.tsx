import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { CantorSet } from '@/components/Fractals/Geometry/CantorSet';
import { KochSnowflake } from '@/components/Fractals/Geometry/KochSnowflake';
import { SierpinskiTriangle } from '@/components/Fractals/Geometry/SierpinskiTriangle';
import { MengerSponge } from '@/components/Fractals/Geometry/MengerSponge';
import { DragonCurve } from '@/components/Fractals/Geometry/DragonCurve';

export default function FractalGeometryPage() {
  return (
    <FractalsPageLayout slug="fractal-geometry">
      <PageHeader title="Fractal Geometry" theme="teal">
        <p>
          Five famous shapes, each made by doing one simple thing again and again. All of them were built to be awkward: lines with no length, edges with no end, solids with no volume. The numbers beside each picture are exact.
        </p>
      </PageHeader>

      <DemoSection title="Cantor’s Dust" try="Add rounds, then pick a fraction and see whether it is ever cut out." demo={<CantorSet />} minHeight={680}>
        <Prose>
          Take a line of length 1, remove the middle third, and do the same to every piece that is left. After n rounds the total length is (2/3)<sup>n</sup>, which goes to 0. You might expect only the ends of the pieces to survive. But 1/4 survives too, and it is
          not the end of anything.
        </Prose>
        <TheoremProof kind="Theorem" name="Cantor, 1883" statement={<>The Cantor set has length 0, and as many points as the whole line it was cut from.</>}>
          <p>The length is less than (2/3)<sup>n</sup> for every n, so it is 0.</p>
          <p>
            Write numbers between 0 and 1 in base three. The first round removes those whose first digit has to be 1, the second those whose second digit has to be 1, and so on. What stays is every number that can be written with the digits 0 and 2
            alone. Replace each 2 by a 1 and read the result in base two: every number between 0 and 1 appears. So the set has at least as many points as the line, and since it is part of the line, no more.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Koch’s Snowflake" try="Raise the rounds. The edge gets longer for ever, and the area stops almost at once." demo={<KochSnowflake />} minHeight={760}>
        <Prose>
          Helge von Koch published this curve in 1904 as an example, open to anyone with a ruler, of a continuous curve with no tangent at any point. Each round replaces every straight piece by four pieces a third as long, so the length is multiplied by
          4/3. The added triangles are a different matter. There are four times as many each time, each with a ninth of the area, so together they add
        </Prose>
        <Formula>
          1/3 · (1 + 4/9 + (4/9)² + …) = 1/3 · 9/5 = 3/5
        </Formula>
        <Prose>
          of the first triangle, and the whole snowflake has an area of 8/5. Any stretch of the edge, however short, is infinitely long.
        </Prose>
      </DemoSection>

      <DemoSection title="Sierpiński’s Triangle and Carpet" try="Remove the middle of every piece, and compare how fast the two shapes thin out." demo={<SierpinskiTriangle />} minHeight={760}>
        <Prose>
          Wacław Sierpiński described the triangle in 1915 and the carpet a year later. Patterns like the triangle are much older: craftsmen of the Cosmati family laid them in the floors of Italian churches in the Middle Ages. The triangle also turns up
          uninvited, in <LessonLink slug="cellular-automata">Pascal’s triangle</LessonLink>, in{' '}
          <LessonLink slug="the-chaos-game">random jumps</LessonLink>, and in the moves of the Tower of Hanoi puzzle.
        </Prose>
      </DemoSection>

      <DemoSection title="Menger’s Sponge" try="Turn the sponge, then slice it across the diagonal." demo={<MengerSponge />} minHeight={760}>
        <Prose>
          Karl Menger built this cousin of the carpet in 1926, while working out what the word <em>dimension</em> ought to mean. Of the 27 small cubes in each cube, the one at the centre and the six in the middles of the faces are taken out, and twenty
          stay. In the limit it has no volume and an infinite surface. Menger showed that every curve, even one tangled through many dimensions, has a bent copy somewhere inside it.
        </Prose>
      </DemoSection>

      <DemoSection title="The Paper Dragon" try="Bend the strip from flat, then set four of them round a point." demo={<DragonCurve />} minHeight={820}>
        <Prose>
          Fold a strip of paper in half, always the same way, ten times. Open it so that every crease is a right angle and look at it from the side. John Heighway, a physicist at NASA, and his colleagues Bruce Banks and William Harter studied what appears in 1966, and Martin Gardner made it famous
          the year after. The order of left and right turns for n + 1 folds is the order for n folds, then a left turn, then the same order reversed with left and right exchanged.
        </Prose>
        <DeepDive title="Why it never crosses itself" accentColor="teal">
          <p>
            Work backwards. Undoing one fold replaces each pair of neighbouring panels by the diagonal of a square, so a dragon of n + 1 folds is a dragon of n folds with every panel bent into a right angle, alternately to one side and to the other.
          </p>
          <p>
            Colour the points of the grid like a chessboard. The panels of the smaller dragon run between the two colours, and the bending rule sends each grid line into its own two half-squares, never shared with a neighbour. So if the smaller dragon uses
            no line twice, neither does the larger. One panel uses no line twice, and the claim follows by induction.
          </p>
          <p>
            Since each round has twice as many panels, each shorter by √2, the dimension of the limit is log 2 / log √2 = 2. It is a region with an area, and its edge is a fractal of dimension about 1.52.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Length, area and volume can all go to zero, or to infinity, while the shape itself settles down to something definite.</li>
          <li>The Cantor set has length 0 and still has as many points as a full line.</li>
          <li>Koch’s snowflake has infinite length round an area of exactly 8/5 of its first triangle.</li>
          <li>Length and area are the wrong questions for such shapes. The right one is their dimension.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="measuring-roughness">Measuring Roughness</LessonLink> for their dimensions, <ModuleLink href="/set-theory">Set Theory</ModuleLink> for sizes of infinite sets, <ModuleLink href="/topology/strange-spaces">Strange Spaces</ModuleLink>{' '}
          for the Cantor set as a space, and <ModuleLink href="/kakeya-conjecture/measuring-the-unmeasurable">Measuring the Unmeasurable</ModuleLink> for shapes of area zero that hold a line in every direction.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
