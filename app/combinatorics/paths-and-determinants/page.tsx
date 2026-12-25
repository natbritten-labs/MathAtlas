import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { CrossingPaths } from '@/components/Combinatorics/Paths/CrossingPaths';
import { NetworkMinors } from '@/components/Combinatorics/Paths/NetworkMinors';
import { StayingApart } from '@/components/Combinatorics/Paths/StayingApart';

export default function PathsAndDeterminantsPage() {
  return (
    <CombinatoricsPageLayout slug="paths-and-determinants">
      <Opening title="Paths and Determinants">
        A determinant is a sum with plus and minus signs, and it is not obvious what it counts. Here it counts something you can draw: families of paths that never touch. Everything else cancels, and you can do the cancelling with your own hands.
      </Opening>

      <DemoSection title="Swap the Tails" try="Pull the corners so that the paths meet. Then swap the tails, and swap them again." demo={<CrossingPaths />} minHeight={1000}>
        <Result
          name="Lindström, Gessel and Viennot"
          proof={
            <>
              <p>
                Multiply the determinant out. Each product stands for all families in which path i runs from start i to some end, with the ends shuffled by a permutation and the sign of that permutation in front. Take a family in which two paths meet, go to the first meeting, and
                swap the two tails from there on.
              </p>
              <p>
                The steps are the same, so nothing is lost. But two ends have changed places, so the sign is reversed. Doing it again brings the first family back, because the first meeting has not moved. So all families with a meeting cancel in pairs. If paths that never meet can
                only join each start to its own end, what remains is their number.
              </p>
            </>
          }
        >
          Let entry (i, j) of a matrix be the number of paths from start i to end j in a network drawn in the plane without crossings and without loops. If the starts and ends are in matching order, its determinant is the number of families of paths, one from each start to
          its own end, that never meet.
        </Result>
        <Prose>
          Bernt Lindström proved it in 1973 for a question about matroids. Ira Gessel and Gérard Viennot saw in 1985 how much counting it does. Samuel Karlin and James McGregor had found a version for random motion in 1959.
        </Prose>
      </DemoSection>

      <DemoSection title="A Matrix You Can Walk Through" try="Drag a weight up or down. Tap a start or an end to choose which part of the matrix you look at." demo={<NetworkMinors />} minHeight={1000}>
        <Prose>
          Give each road a weight and let a route count as the product of its roads. The same theorem now explains every minor of the matrix, that is, the determinant of any choice of rows and columns. Each is a sum of positive terms, one for each family of routes that do not touch,
          so all 19 minors are positive at once. Such matrices are called totally positive.
        </Prose>
        <Drawer title="Every such matrix is a network">
          <p>
            The converse holds as well. Every 3 × 3 matrix whose 19 minors are all positive comes from this network, for exactly one choice of the nine weights. It goes back to work of Charles Loewner and Anne Whitney in the 1950s. Matrices of this kind first turned up in the study of
            vibrating strings and beams.
          </p>
          <p>
            One need not check all 19 minors either. Nine well-chosen ones are enough. Working out which sets of nine will do led Sergey Fomin and Andrei Zelevinsky to cluster algebras around the year 2000.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Walkers Who Keep Their Distance" try="Watch the two kinds of family pile up their gaps side by side. Then change the number of walkers." demo={<StayingApart />} minHeight={1000}>
        <Prose>
          Several walkers toss coins and step up or down. How likely is it that no two ever meet? The determinant answers at once, and it does more. From any position it says how many good ways are left, so a program can choose each step with exactly the right chance and never has to
          throw a family away.
        </Prose>
        <Prose>
          Walkers under this rule behave as if they repelled each other. Michael Fisher studied them in 1984 as “vicious walkers”, a model of walls between regions of a crystal. In the limit of many small steps their positions follow the same law as the eigenvalues of a{' '}
          <ModuleLink href="/random-matrix">random matrix</ModuleLink>.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'A determinant can count families of paths that never meet, because all other families cancel in pairs.',
          'Swapping two tails after the first meeting is a perfect undo: doing it twice changes nothing.',
          'If a matrix comes from a network with positive weights, all its minors are positive or zero.',
          'Paths that must not touch seem to repel each other.',
        ]}
      >
        <LessonLink slug="tilings">Random Tilings</LessonLink>, where such paths run through every stack of boxes, <LessonLink slug="catalan-numbers">Catalan Numbers</LessonLink> for another reflection, and{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for determinants as volumes.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
