import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { CantorSetDemo } from '@/components/MeasureTheory/Cantor/CantorSetDemo';
import { DevilsStaircaseDemo } from '@/components/MeasureTheory/Cantor/DevilsStaircaseDemo';
import { AddTheDust } from '@/components/MeasureTheory/Cantor/AddTheDust';
import { FatDust } from '@/components/MeasureTheory/Cantor/FatDust';

export default function CantorSetPage() {
  return (
    <MeasureTheoryPageLayout slug="cantor-set">
      <PageHeader title="The Cantor Set and the Devil’s Staircase" theme="rose">
        <p>
          Take away the middle third of a line, then the middle third of each piece that is left, and never stop. What remains has length 0 and as many points as the whole line. Henry Smith described sets like it in the 1870s, and Georg Cantor gave this one in 1883. It has been testing ideas about size ever since.
        </p>
      </PageHeader>

      <DemoSection title="Down into the Dust" try="Press Dive, or scroll into any piece. Then type a fraction and ask when it is removed." demo={<CantorSetDemo />} minHeight={820}>
        <TheoremProof kind="Theorem" accent="rose" statement={<>The Cantor set has length 0, and its points cannot be listed.</>}>
          <p>After k rounds there are 2<sup>k</sup> pieces, each of length 3<sup>−k</sup>. The set lies inside them, so its length is at most</p>
          <Formula>
            2<sup>k</sup> · 3<sup>−k</sup> = (⅔)<sup>k</sup> → 0.
          </Formula>
          <p>
            Its points are the numbers that can be written in base three with only the digits 0 and 2. Change every 2 to a 1 and read the result in base two: every number from 0 to 1 comes out. So the set has at least as many points as the interval, which cannot be listed.
          </p>
        </TheoremProof>
        <Prose>
          The ends of the pieces are fractions such as 1/3 and 7/9, and they can be listed. So nearly every point of the set is <em>not</em> an end. The number 1/4 is one of these: it is 0.020202… in base three, and it lies strictly inside a piece in every round.
        </Prose>
      </DemoSection>

      <DemoSection title="A Staircase with No Risers" try="Climb closer to 1/4, then type a fraction such as 1/2 or 1/13 to read off its height." demo={<DevilsStaircaseDemo />} minHeight={860}>
        <Prose>
          The <strong>Cantor function</strong> rises from 0 to 1. Over each gap it is level: height 1/2 over the first gap, 1/4 and 3/4 over the next two. The gaps have total length 1, so the slope is 0 almost everywhere. And yet the function has no jumps, because its values already fill the interval from 0 to 1.
        </Prose>
        <Theorem kind="Consequence" accent="rose">
          A continuous function can have slope 0 at almost every point and still rise. So a function is not always the integral of its slope.
        </Theorem>
        <DeepDive title="When the fundamental theorem does hold" accentColor="rose">
          <p>
            In Lebesgue’s theory F(b) − F(a) equals the integral of F′ exactly when F is <strong>absolutely continuous</strong>: for every ε there is a δ such that F rises by less than ε in total over any finite collection of separate intervals of total length less than δ. The staircase fails. The 2<sup>k</sup> pieces of round k have total length (⅔)<sup>k</sup>, as small
            as you like, and the staircase does all its climbing over them.
          </p>
          <p>
            Weighing intervals by the staircase gives the <strong>Cantor measure</strong>, which puts all its mass on the dust and none on any single point. <LessonLink slug="densities-and-radon-nikodym">Densities</LessonLink> shows where it belongs among the measures.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Add the Dust to Itself" try="Drag the amber line anywhere between the two far corners. It never misses." demo={<AddTheDust />} minHeight={920}>
        <Theorem name="Steinhaus, 1917" accent="rose">
          Every number from 0 to 2 is the sum of two points of the Cantor set.
        </Theorem>
        <Prose>
          There is a proof in the picture, and one in digits. Halve the number and write the half in base three. Each digit 0, 1 or 2 is half of a sum of two digits from 0 and 2: 0 + 0, 0 + 2 or 2 + 2. That gives the digits of x and y one place at a time, and it is how the demo finds them. So sums of two numbers from a set of length 0 fill an interval of length 2.
        </Prose>
      </DemoSection>

      <DemoSection title="Dust That Weighs Something" try="Choose a length to leave behind, and throw darts at the finished set." demo={<FatDust />} minHeight={900}>
        <Prose>
          Take away less at each round and the gaps no longer use up the whole line. The result still contains no interval, since the pieces of round k are shorter than 2<sup>−k</sup>. But it has positive length, as close to 1 as you like. It is all holes, and a dart hits it regularly.
        </Prose>
        <Prose>
          Such a set defeats Riemann’s integral. The function that is 1 on the set and 0 off it breaks at every point of the set, and Riemann’s sums never settle. In 1881 Vito Volterra used a set of this kind to build a function with a bounded slope at every point, whose slope Riemann could not integrate.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A set of length 0 can have as many points as the whole line.</li>
          <li>The devil’s staircase climbs without a jump, and only on a set of length 0.</li>
          <li>Sums of two points of the Cantor set give every number from 0 to 2.</li>
          <li>A set with no interval in it can have any length less than that of the line it is cut from.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink> for shapes made of smaller copies, <LessonLink slug="hausdorff-measure">Hausdorff Measure</LessonLink> for a scale on which the dust weighs exactly 1, and <LessonLink slug="lebesgue-integration">The Lebesgue Integral</LessonLink> for the integral that copes with fat dust.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
