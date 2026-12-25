import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { GrowingShapes } from '@/components/Combinatorics/Tableaux/GrowingShapes';
import { HookLengths } from '@/components/Combinatorics/Tableaux/HookLengths';
import { RskLive } from '@/components/Combinatorics/Tableaux/RskLive';

export default function YoungTableauxPage() {
  return (
    <CombinatoricsPageLayout slug="young-tableaux-and-growing-shapes">
      <Opening title="Young Tableaux and Growing Shapes">
        Take a shape made of rows of squares, each row no longer than the one above. Fill it with numbers that rise along every row and down every column. Such a filling is a Young tableau. Pairs of them turn out to be permutations in disguise, and random ones grow into a shape you
        could draw with a formula.
      </Opening>

      <DemoSection title="A Permutation Becomes Two Tableaux" try="Drag a point up or down and watch both tableaux follow. Then read the numbers one at a time." demo={<RskLive />} minHeight={1150}>
        <Prose>
          Read the numbers from first to last. Each one enters the first row. If it is larger than everything there, it goes to the end. If not, it takes the place of the first number larger than itself, and the number pushed out enters the next row in the same way. The tableau P holds
          the numbers, and Q records when each new square appeared.
        </Prose>
        <Result
          name="Robinson and Schensted"
          proof={
            <>
              <p>
                Every step can be undone. The largest entry of Q shows which square of P came last. Take its number out and send it up: in the row above it replaces the last number smaller than itself, and so on, until a number leaves the first row. That is the last number of the
                permutation. Repeat to recover the rest.
              </p>
              <p>
                For the first row, note where each number enters it. Two numbers of a rising run cannot enter at the same square, or in the wrong order, so the row is at least as long as any rising run. In the other direction, whenever a number enters square k, the number in square
                k − 1 at that moment came earlier and is smaller. Following these back from the last square gives a rising run as long as the row.
              </p>
            </>
          }
        >
          This matches the permutations of n numbers with the pairs of tableaux of the same shape with n squares, one to one. The first row is as long as the longest rising run.
        </Result>
        <Drawer title="Symmetries, and what the other rows mean">
          <p>
            Flipping the points over the diagonal turns the permutation into its inverse, and P and Q change places. Reading backwards turns P over its diagonal, so rows become columns. That is why the first column measures the longest falling run.
          </p>
          <p>
            The second row has a meaning too. The first two rows together hold as many squares as two rising runs can cover between them, and the first three rows as many as three runs can. Curtis Greene proved this in 1974.
          </p>
          <p>
            Counting both sides gives an identity: add up the squares of the numbers of tableaux over all shapes with n squares, and you get n!. The same identity appears in <ModuleLink href="/representation-theory/young-tableaux">representation theory</ModuleLink>, where each shape stands for one
            way the permutations can act on space.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Counting with Hooks" try="Pull the edge of the shape in and out, and tap a square to see its hook. Then fill the shape at random in two ways." demo={<HookLengths />} minHeight={900}>
        <Result name="Frame, Robinson and Thrall, 1954" kind="Hook length formula">
          The number of tableaux of a shape with n squares is n! divided by the product of all its hook lengths. The hook of a square is the square itself, everything to its right and everything below it.
        </Result>
        <Prose>
          There is a tempting argument. Throw the numbers in at random. A square is right if it holds the smallest number of its hook, and that has chance 1 over the hook length. Multiply these chances and you have the formula. The answer is correct but the argument is not, because the events
          are not independent of one another.
        </Prose>
        <Prose>
          Curtis Greene, Albert Nijenhuis and Herbert Wilf found an honest version in 1979. Start on a random square and keep jumping to a random square of its hook until you are stuck in a corner. Put the largest number there and go on with the rest. The chance of any filling comes out as
          the product of hook lengths divided by n!, the same for all of them.
        </Prose>
      </DemoSection>

      <DemoSection title="The Shape of Pure Chance" try="Let a shape grow to forty thousand squares, then change the rule. Turn to “Many first rows” and measure how far they fall short." demo={<GrowingShapes />} minHeight={840}>
        <Prose>
          Insert random numbers one after another and forget everything but the shape. Here it is turned to stand on its corner. The outline is ragged at first. Then it settles on one curve, found in 1977 by Benjamin Logan and Lawrence Shepp in America and by Anatoly Vershik and Sergei Kerov
          in Leningrad. It reaches the axes at 2√n, which is how long the longest rising run in a shuffled deck of n cards tends to be.
        </Prose>
        <Prose>
          How far does a single shuffle stray from 2√n? By about the sixth root of n, much less than the usual square-root law of averages would suggest. Jinho Baik, Percy Deift and Kurt Johansson proved in 1999 that the differences follow the{' '}
          <ModuleLink href="/random-matrix/tracy-widom">Tracy–Widom law</ModuleLink>, first found for the largest eigenvalue of a random matrix. The same law describes the edge of the frozen region in some <LessonLink slug="tilings">random tilings</LessonLink>.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'Every permutation is a pair of tableaux of the same shape, and the pair gives the permutation back.',
          'The first row measures the longest rising run and the first column the longest falling run.',
          'The number of tableaux of a shape is n! divided by the product of its hook lengths.',
          'Large random shapes settle on a fixed curve, and what is left of chance at its tip follows the Tracy–Widom law.',
        ]}
      >
        <LessonLink slug="partitions">Partitions</LessonLink> for the shapes themselves, <LessonLink slug="pigeonhole-and-extremes">Pigeonhole and Extremes</LessonLink> for what must happen in every arrangement, and{' '}
        <ModuleLink href="/representation-theory/young-tableaux">Young tableaux in Representation Theory</ModuleLink>.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
