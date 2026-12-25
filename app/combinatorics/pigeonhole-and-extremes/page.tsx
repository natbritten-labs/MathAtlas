import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { NoThreeInLine } from '@/components/Combinatorics/Extremes/NoThreeInLine';
import { DistinctSums } from '@/components/Combinatorics/Extremes/DistinctSums';
import { SpernerLattice } from '@/components/Combinatorics/Extremes/SpernerLattice';

export default function PigeonholeAndExtremesPage() {
  return (
    <CombinatoricsPageLayout slug="pigeonhole-and-extremes">
      <Opening title="The Pigeonhole Principle and Extremes">
        Put more letters than there are pigeonholes and some hole gets two. That plain remark sets a ceiling on how many things can keep out of each other’s way. The interesting question comes next: can the ceiling be reached?
      </Opening>

      <DemoSection title="No Three in Line" try="Tap the grid to add points. Avoid three on any straight line, slanted ones included." demo={<NoThreeInLine />} minHeight={900}>
        <Prose>
          A row may hold at most two points, so an n by n grid holds at most 2n. Henry Dudeney set the puzzle for a chessboard in 1900, and 16 points can indeed be placed there. For every small grid the ceiling is reached. For huge grids nobody knows, and the
          guess is that it is not: Richard Guy’s heuristic argument puts the best possible near π/√3 ≈ 1.81 points for each row.
        </Prose>
        <Prose>
          From the 1990s on, full sets were known up to about 50 by 50. In 2026 the record moved fast. Thomas Prellberg published full sets of 2n points for every grid up to 60 by 60, and Achim Flammenkamp’s catalogue, as of December 2026, has them for every size up to 76. What can be proved for
          all large n is weaker, about 1.5 points for each row.
        </Prose>
      </DemoSection>

      <DemoSection title="Sums That Never Collide" try="Drag a number on the ruler. Keep every subset’s sum different, and make the largest number as small as you can." demo={<DistinctSums />} minHeight={960}>
        <Prose>
          Four numbers have 16 subsets. If all 16 sums are to differ, they need 16 pigeonholes, and that forces the numbers to be fairly large. The powers of two always work, because every total can be written in binary in only one way. They are not the best,
          though: 3, 5, 6, 7 does with 7 what 1, 2, 4, 8 does with 8.
        </Prose>
        <Formula>
          2<sup>k</sup> sums must fit between 0 and k × N,
          <br />
          so N ≥ (2<sup>k</sup> − 1) / k
        </Formula>
        <Drawer title="An Erdős problem with a dated answer">
          <p>
            Paul Erdős asked whether the largest number N must always be at least some fixed fraction of 2<sup>k</sup>, however many numbers there are, and offered 500 dollars. The best lower limit that has been proved is the middle binomial coefficient C(k, k/2)
            rounded, by Quentin Dubroff, Jacob Fox and Max Xu. It falls short of a fixed fraction by a factor of about √k.
          </p>
          <p>
            In September 2026 an argument written by OpenAI’s GPT-6 Astra claimed that the answer is no: for any fraction, however small, there are sets that do better. A second paper claims that N can be as small as 2<sup>k</sup> divided by the cube root of k, up to
            a constant. Both come with Lean proofs, and Thomas Bloom’s Erdős problems site links to them and explains the first. As of December 2026 they are{' '}
            <em>claimed, with a Lean proof</em>, and not yet refereed.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="No Set Inside Another" try="Choose as many sets as you can with none lying inside another. Then switch to the chains." demo={<SpernerLattice />} minHeight={880}>
        <Result
          name="Emanuel Sperner, 1928"
          proof={
            <p>
              Build the full set one element at a time. There are n! ways to do it, and each way is a ladder of n + 1 sets. A set of size k lies on k!(n − k)! of the ladders, which is a share of 1/C(n, k). No ladder can meet the family twice, since of two sets on a
              ladder one holds the other. So the shares of the chosen sets add up to at most 1. Each share is at least 1/C(n, ⌊n/2⌋), because the middle binomial coefficient is the largest. The family therefore has at most C(n, ⌊n/2⌋) members.
            </p>
          }
        >
          Among the subsets of n things, a family with no member inside another has at most C(n, ⌊n/2⌋) members.
        </Result>
        <Prose>
          The chains give a second proof, and here the pigeonholes can be seen. Every subset is on exactly one thick chain, and there are exactly as many chains as sets in the middle row. Two chosen sets on one chain would be nested, so each chain is a pigeonhole
          with room for one.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'A pigeonhole argument gives a ceiling. Reaching the ceiling, or proving that you cannot, is a separate question.',
          'On an n by n grid, 2n points with no three in line is possible for every small grid; for large grids it is open.',
          'If all subsets have different sums, the numbers cannot all be small.',
          'The largest family of subsets with none inside another is a whole middle row.',
        ]}
      >
        <ModuleLink href="/proof-techniques/pigeonhole-principle">The Pigeonhole Principle</ModuleLink> as a way of proving things, <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for order that cannot be avoided, and{' '}
        <LessonLink slug="combinations">Combinations</LessonLink> for the numbers in the middle row.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
