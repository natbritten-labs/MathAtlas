import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { VennDiagramDemo } from '@/components/Combinatorics/InclusionExclusion/VennDiagramDemo';
import { ForbiddenSquares } from '@/components/Combinatorics/InclusionExclusion/ForbiddenSquares';
import { EulerTotientDemo } from '@/components/Combinatorics/InclusionExclusion/EulerTotientDemo';

export default function InclusionExclusionPage() {
  return (
    <CombinatoricsPageLayout slug="inclusion-exclusion">
      <Opening title="Inclusion and Exclusion">
        Count too much, take off what you counted twice, put back what you took off too often. The corrections swing up and down, and when they stop the answer is exact. It is one of the few ways to count things by what they must not be.
      </Opening>

      <DemoSection title="Counting What Overlaps" try="Drag the circles over the dots. Then add the corrections one at a time and watch the number on each dot turn to 1." demo={<VennDiagramDemo />} minHeight={1000}>
        <Result
          name="inclusion–exclusion"
          proof={
            <p>
              Look at one dot that lies in exactly m of the sets. It is counted C(m, 1) times among the single sets, C(m, 2) times among the pairs, and so on. Its total is C(m, 1) − C(m, 2) + C(m, 3) − …, and since (1 − 1)<sup>m</sup> = 0 that is exactly 1. Every dot in the
              union ends up counted once.
            </p>
          }
        >
          The size of a union is the sum of the sizes of the sets, minus the sizes of all overlaps of two, plus those of all overlaps of three, and so on with alternating signs.
        </Result>
        <Prose>
          Stop early and the total is wrong in a known direction: too high after adding, too low after taking off. These are the Bonferroni inequalities. They are useful when the later overlaps are too many to work out.
        </Prose>
      </DemoSection>

      <DemoSection title="Forbidden Squares" try="Paint squares that no rook may stand on, and see how the sum corrects itself." demo={<ForbiddenSquares />} minHeight={1080}>
        <Prose>
          A row for each person, a column for each coat, a cross where a person must not get that coat. A placement of rooks that do not attack each other is a way to hand out the coats. How many avoid every cross? Forbidden placements are hard to count directly, but
          placements with at least some chosen rooks on crosses are easy: put those rooks down, and let the rest go anywhere.
        </Prose>
        <Formula>
          n! − r<sub>1</sub> (n − 1)! + r<sub>2</sub> (n − 2)! − r<sub>3</sub> (n − 3)! + …
        </Formula>
        <Prose>
          Here r<sub>k</sub> is the number of ways to put k rooks on crosses. Pierre de Montmort asked in 1708 how often no card in a shuffled deck comes out at its own number. The answer is n! / e, rounded to the nearest whole number. Édouard Lucas’s question about seating
          couples, from 1891, is the board with two crosses in every row.
        </Prose>
      </DemoSection>

      <DemoSection title="A Sieve on a Wheel" try="Drag round the wheel to pick a number. Strike the multiples of each prime factor of n, and see what is left." demo={<EulerTotientDemo />} minHeight={980}>
        <Result name="Euler">
          The number of k from 1 to n with no factor in common with n is φ(n) = n · (1 − 1/p<sub>1</sub>)(1 − 1/p<sub>2</sub>) … (1 − 1/p<sub>r</sub>), with one bracket for each different prime factor of n.
        </Result>
        <Prose>
          Multiply the brackets out and the alternating sum appears by itself: n, less n/p for each prime, plus n/pq for each pair. The spokes left standing are the numbers whose fraction k/n cannot be reduced.
        </Prose>
        <Drawer title="The same idea, turned into a machine">
          <p>
            Strike multiples of all primes up to a bound and you have the sieve of Eratosthenes. Asking how many numbers survive, as an alternating sum, was Adrien-Marie Legendre’s idea. With many primes the sum has far too many terms, and the small rounding error in each one
            adds up.
          </p>
          <p>
            Viggo Brun’s way round this, from 1915 on, was to stop the sum early and use the fact that the error has a known sign. That simple step made sieves strong enough to say something about <ModuleLink href="/twin-primes">twin primes</ModuleLink>.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'Alternating corrections count every element of a union exactly once.',
          'Stopping after an added term gives too much, stopping after a subtracted one too little.',
          'To count arrangements that avoid something, count those that do it in chosen places and let the signs take care of the rest.',
          'About 37% of all shuffles leave nothing in its own place, whatever the size of the deck.',
        ]}
      >
        <LessonLink slug="permutations">Permutations</LessonLink> for the loops behind these counts, <LessonLink slug="latin-squares">Latin Squares</LessonLink>, where every new row must avoid all the rows above it, and{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for more about φ.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
