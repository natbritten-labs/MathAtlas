import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { CutAndRebuild } from '@/components/MeasureTheory/Why/CutAndRebuild';
import { SameNumberOfPoints } from '@/components/MeasureTheory/Why/SameNumberOfPoints';
import { CoverTheFractions } from '@/components/MeasureTheory/Why/CoverTheFractions';

export default function WhyMeasureIsHardPage() {
  return (
    <MeasureTheoryPageLayout slug="why-measure-is-hard">
      <PageHeader title="Why Measure Is Hard" theme="rose">
        <p>
          How long is a piece of string? Lay a ruler along it. How long is the set of all fractions between 0 and 1? No ruler helps, and yet the question has an answer. A theory of size must agree with rulers and scissors where they work, and still make sense where they do not.
        </p>
      </PageHeader>

      <DemoSection title="Scissors Keep Area" try="Rebuild the arrow as a square, then drag its corners and do it again." demo={<CutAndRebuild />} minHeight={900}>
        <Prose>
          Two polygons with the same area can always be cut into finitely many matching pieces. William Wallace, Farkas Bolyai and Paul Gerwien each found a proof in the early nineteenth century. So for polygons, “same area” means “same pieces, moved about”, and a theory of area could begin with scissors.
        </Prose>
        <Prose>
          The rule that makes it work is <strong>additivity</strong>: the size of a whole is the sum of the sizes of its parts. The trouble starts when the parts are allowed to be strange. <LessonLink slug="banach-tarski">The Banach–Tarski Paradox</LessonLink> does for a solid ball what this demo does for an arrow, and ends with two balls.
        </Prose>
      </DemoSection>

      <DemoSection title="Counting Points Is No Help" try="Drag the amber point along the line and see where the stretch behind it lands." demo={<SameNumberOfPoints />} minHeight={860}>
        <Prose>
          A line is made of points, so perhaps its length is some count of them. Georg Cantor showed in the 1870s that this cannot work. A short line, a long line, an endless line and a square can all be matched point for point. Each point alone has length 0, and there are always equally many.
        </Prose>
        <DeepDive title="So what may be added up?" accentColor="rose">
          <p>
            If sizes could be added over any collection of points, however large, every set would have length 0, since each point does. If they could be added only over finite collections, a set made of infinitely many intervals would have no length. Émile Borel’s choice, made in 1898, lies between: sizes add up over
            lists, that is, over collections that can be numbered first, second, third and so on. The points of a line cannot be listed, so nothing goes wrong there. This is <strong>countable additivity</strong>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="All the Fractions, for Next to Nothing" try="Cut the budget, zoom in on a crowded spot, then try to cover every point." demo={<CoverTheFractions />} minHeight={760}>
        <TheoremProof kind="Theorem" accent="rose" statement={<>The fractions between 0 and 1 can be covered by intervals whose total length is as small as you like.</>}>
          <p>The fractions can be listed: 0, 1, 1/2, 1/3, 2/3, 1/4, 3/4 and so on by denominator. Let ε be your budget. Give the nth fraction in the list an interval of length ε / (n(n + 1)) around it. The total is</p>
          <Formula>
            ε/2 + ε/6 + ε/12 + … = ε (1 − ½) + ε (½ − ⅓) + ε (⅓ − ¼) + … = ε.
          </Formula>
        </TheoremProof>
        <Prose>
          So the only sensible length for the set of fractions is 0. For the same reason any set that can be listed has length 0. The whole line from 0 to 1 resists: intervals that cover it must have total length more than 1 if they are open, however many there are. Borel proved this in his thesis, and it is what gives the word “length” a meaning.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Finite cutting and moving preserves area, and for polygons it is all there is to area.</li>
          <li>Sets with equally many points can have any sizes, so size is not a count.</li>
          <li>Sizes should add up over lists. Then the fractions, crowded as they are, have total length 0.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink> for why the line cannot be listed, <ModuleLink href="/topology/compactness">Compactness</ModuleLink> for the idea behind Borel’s covering theorem, and <LessonLink slug="lebesgue-measure">Lebesgue Measure</LessonLink> for the ruler that
          came out of it.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
