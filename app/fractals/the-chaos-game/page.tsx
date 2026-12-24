import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { ChaosGame } from '@/components/Fractals/ChaosGame/ChaosGame';
import { AnyStart } from '@/components/Fractals/ChaosGame/AnyStart';
import { IfsStudio } from '@/components/Fractals/ChaosGame/IfsStudio';
import { Fern } from '@/components/Fractals/ChaosGame/Fern';

export default function ChaosGamePage() {
  return (
    <FractalsPageLayout slug="the-chaos-game">
      <PageHeader title="The Chaos Game" theme="teal">
        <p>
          Mark three corners. Start anywhere, pick a corner at random, jump half-way towards it and make a dot. Do it again, a few thousand times. Random jumps ought to leave a random smudge. They draw the Sierpiński triangle.
        </p>
      </PageHeader>

      <DemoSection title="Random Jumps, Exact Picture" try="Keep jumping until the pattern shows, then drag a corner or change the rule." demo={<ChaosGame />} minHeight={900}>
        <Prose>
          Jumping half-way towards a corner is the same as shrinking the whole picture by half about that corner. A dot that lies on the triangle always lands on the triangle again, inside the copy that belongs to the chosen corner. A dot that starts off it
          is only half as far away after each jump, so within a few jumps the eye cannot see the difference.
        </Prose>
        <Prose>The dice decide the order in which the picture is visited. They have no say in what the picture is.</Prose>
      </DemoSection>

      <DemoSection title="Any Start Will Do" try="Step through the rounds, then draw your own starting picture." demo={<AnyStart />} minHeight={860}>
        <Prose>
          Here there are no dice. Take any picture at all, make a shrunken copy for each map, and put the copies together. Then do the same to the result. Every starting picture leads to the same limit.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Hutchinson, 1981"
          statement={<>Let f<sub>1</sub>, …, f<sub>k</sub> be maps that each shrink every distance by a factor of r or less, with r below 1. There is exactly one non-empty, closed and bounded set A with A = f<sub>1</sub>(A) ∪ … ∪ f<sub>k</sub>(A), and repeating the maps leads to it from any starting set.</>}
        >
          <p>
            Say that two sets are within distance d if every point of each has a point of the other within d. The least such d is the <strong>Hausdorff distance</strong>. Write F(S) for f<sub>1</sub>(S) ∪ … ∪ f<sub>k</sub>(S). If S and T are within d, then each f<sub>i</sub>(S) and
            f<sub>i</sub>(T) are within r·d, and so
          </p>
          <Formula>distance(F(S), F(T)) ≤ r · distance(S, T).</Formula>
          <p>
            Two different sets with F(A) = A and F(B) = B would have to be closer together than they are, so there is at most one. For existence, start anywhere: the distances between successive rounds shrink at least as fast as 1, r, r², …, whose sum is finite, so
            the rounds settle to a limit. The space of closed and bounded sets has no gaps for the limit to fall through, and the limit is unchanged by F.
          </p>
        </TheoremProof>
        <DeepDive title="The same argument elsewhere" accentColor="teal">
          <p>
            This is Banach’s fixed point theorem, applied to a space whose points are pictures. Applied to a space whose points are functions, it proves that differential equations have solutions. Applied to numbers, it explains why pressing the cosine key
            again and again on a calculator set to radians always ends at 0.739085…
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Studio" try="Drag a frame by its corner, or turn it by the end of its base." demo={<IfsStudio />} minHeight={1000}>
        <Prose>
          A set of shrinking maps is called an <strong>iterated function system</strong>, and the set it settles to is its <strong>attractor</strong>. Each frame shows where one map sends the dashed square. The two ways of drawing agree: cutting the shape into smaller and smaller pieces, and
          following one point that jumps at random.
        </Prose>
        <Prose>
          When the frames are true copies and the pieces do not overlap, <LessonLink slug="measuring-roughness">Moran’s equation</LessonLink> gives the dimension from the sizes alone. The box count knows nothing about the frames and measures the picture, so it is a fair check. It
          comes from a grid of limited fineness, so expect it to be a few hundredths off.
        </Prose>
      </DemoSection>

      <DemoSection title="Barnsley’s Fern" try="Look at one map at a time, then curl the fern by a few degrees." demo={<Fern />} minHeight={1000}>
        <Prose>
          The maps may also squash and slant. In 1988 Michael Barnsley published four that make a fern. One map gives the stem, one gives the lowest leaf on each side, and one gives everything else, by shrinking the fern a little and moving it up its own
          stem.
        </Prose>
        <Prose>
          For any picture you care to draw there is a system of maps whose attractor is as close to it as you like. Barnsley called this the collage theorem: cover the picture with small copies of itself, and the better the cover, the closer the attractor. The hard part is
          finding a <em>short</em> list of maps. Image compression built on the idea was sold in the 1990s, and it lost out to other methods.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A few shrinking maps determine exactly one shape, the one made of its own images under them.</li>
          <li>Any starting picture leads to that shape, and the distance to it falls by a fixed factor every round.</li>
          <li>Following one random point draws the same shape. The dice choose the order and not the result.</li>
          <li>The sizes of the maps give the dimension when the pieces do not overlap.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="fractal-geometry">Fractal Geometry</LessonLink> for the shapes built by hand, <LessonLink slug="growing-plants">Growing Plants</LessonLink> for a rule that rewrites words, and <ModuleLink href="/probability">Probability</ModuleLink> for long runs of random choices.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
