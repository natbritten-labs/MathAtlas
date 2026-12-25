import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { FerrersDiagramDemo } from '@/components/Combinatorics/Partitions/FerrersDiagramDemo';
import { OddMeetsDistinct } from '@/components/Combinatorics/Partitions/OddMeetsDistinct';
import { PartitionLimitShape } from '@/components/Combinatorics/Partitions/PartitionLimitShape';
import { RanksInFive } from '@/components/Combinatorics/Partitions/RanksInFive';

export default function PartitionsPage() {
  return (
    <CombinatoricsPageLayout slug="partitions">
      <Opening title="Integer Partitions">
        Split a whole number into smaller ones and forget the order: 4 is 4, 3 + 1, 2 + 2, 2 + 1 + 1 or 1 + 1 + 1 + 1. A child can list them. Yet there are 3,972,999,029,388 partitions of 200, and their count hides patterns that took a century to explain.
      </Opening>

      <DemoSection title="Turn It Over" try="Drag the edge of the diagram in or out. Then turn it over the diagonal." demo={<FerrersDiagramDemo />} minHeight={900}>
        <Prose>
          Draw each part as a row of squares, longest on top, and a partition becomes a shape: a Ferrers diagram. The same squares read by columns give another partition of the same number, called the conjugate. That one move proves a theorem.
        </Prose>
        <Result name="conjugation">The partitions of n into exactly k parts are as many as the partitions of n with largest part k.</Result>
        <Prose>
          A diagram that is its own mirror image can be peeled into L-shaped layers. Each layer has an odd number of squares and no two are the same size, so such partitions are as many as the partitions into different odd parts. The largest square in the corner,
          the Durfee square, measures how much of the shape is shared with its mirror image.
        </Prose>
      </DemoSection>

      <DemoSection title="Odd Parts, Different Parts" try="Tap a bar that has an equal, and the two join. Go on until no two are alike." demo={<OddMeetsDistinct />} minHeight={920}>
        <Result
          name="Euler, 1748"
          proof={
            <>
              <p>
                Start with odd parts and join equal ones in pairs until all differ. An odd number v that appears m times ends up as the bars v · 2<sup>i</sup>, one for each 1 in the binary form of m. Bars from different odd numbers can never be equal, because halving
                them as often as possible leads back to different odd numbers.
              </p>
              <p>
                Halving every even bar until none is left undoes this exactly. So each partition into odd parts has one partner with different parts, and each partition with different parts comes from one with odd parts.
              </p>
            </>
          }
        >
          Every number has as many partitions into odd parts as partitions into different parts.
        </Result>
        <Prose>Euler proved it with an infinite product. The pairing by joining and halving is James Glaisher’s, from 1883.</Prose>
      </DemoSection>

      <DemoSection title="The Shape of a Typical Partition" try="Move the size up and draw a few. Slide the marker along to compare one partition with the curve." demo={<PartitionLimitShape />} minHeight={1000}>
        <Prose>
          Pick a partition of a million, each with the same chance, and draw it. Pick another. They come out nearly the same. Scaled so that the area is one, the edge settles on a single curve, first found by Harold Temperley in 1952 while he was thinking about the growth of
          crystals, and made precise by Anatoly Vershik and his students.
        </Prose>
        <Formula>
          e<sup>−cx</sup> + e<sup>−cy</sup> = 1, where c = π / √6
        </Formula>
        <Drawer title="How to draw a partition of a million fairly">
          <p>
            Listing them is hopeless: there are more than 10<sup>1100</sup>. Instead, decide separately for each size v how many parts of that size there are, with chances that fall by a fixed ratio each time. Given that the total comes out right, every partition is then equally
            likely (Bert Fristedt, 1993).
          </p>
          <p>
            Waiting for the total to come out right would take long, so the sampler here leaves the ones for last. It fills whatever is missing with ones and keeps the draw with the probability that this many ones deserve. Richard Arratia and Stephen DeSalvo described this
            step in 2011. The tests of this site compare the sampler with full lists for small numbers.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Five Equal Boxes" try="Compare the three ways to sort. Then try 4 and 14, and the seven and eleven boxes." demo={<RanksInFive />} minHeight={920}>
        <Prose>
          In 1919 Srinivasa Ramanujan proved that the number of partitions of 4, 9, 14, 19 and so on is always divisible by 5. He found the same for 5, 12, 19, … and 7, and for 6, 17, 28, … and 11. A proof with series does not say how to share the partitions out. Freeman Dyson, a
          student in 1944, guessed one rule: take the largest part minus the number of parts, his rank, and look at the remainder.
        </Prose>
        <Prose>
          Oliver Atkin and Peter Swinnerton-Dyer proved in 1954 that the rank works for 5 and 7. For 11 it fails, and Dyson had said that some other statistic, which he named the crank, must exist. George Andrews and Frank Garvan found it in 1988, and it settles all three cases
          at once.
        </Prose>
        <Drawer title="What the crank is">
          <p>If a partition has no ones, its crank is its largest part. If it has some, count the parts that are larger than the number of ones, and subtract the number of ones.</p>
          <p>
            Ramanujan expected nothing as simple for other primes. Scott Ahlgren and Ken Ono showed around 2000 that such patterns do exist for every number that has no factor 2 or 3, though the first examples are enormous.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'A partition is a shape, and turning the shape over exchanges the number of parts with the largest part.',
          'Joining equal parts and halving even ones pairs up odd partitions with partitions into different parts.',
          'Large random partitions all look alike: their edge follows one fixed curve.',
          'A good way to explain that 5 divides a count is a rule that sorts the objects into five equal boxes.',
        ]}
      >
        <LessonLink slug="young-tableaux-and-growing-shapes">Young Tableaux</LessonLink> for numbers written into these shapes, <LessonLink slug="generating-functions">Generating Functions</LessonLink> for Euler’s product, and{' '}
        <ModuleLink href="/representation-theory/young-tableaux">Young Tableaux in Representation Theory</ModuleLink>, where partitions name the symmetries of a set.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
