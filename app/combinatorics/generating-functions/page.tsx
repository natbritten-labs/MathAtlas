import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { SeriesMachine } from '@/components/Combinatorics/GeneratingFunctions/SeriesMachine';
import { CoinChangeDemo } from '@/components/Combinatorics/GeneratingFunctions/CoinChangeDemo';
import { DicePolynomials } from '@/components/Combinatorics/GeneratingFunctions/DicePolynomials';

export default function GeneratingFunctionsPage() {
  return (
    <CombinatoricsPageLayout slug="generating-functions">
      <Opening title="Generating Functions">
        Take a list of answers, one for each size, and hang it on a line: 1 + 2z + 5z² + 14z³ + … Now the whole list is a single object. You can multiply it, solve for it and look for the points where it breaks, and all of that says something about counting.
      </Opening>

      <DemoSection title="A Counting Machine" try="Pick a rule or write your own. Then drag z across the edge of the circle and watch the sum fall apart." demo={<SeriesMachine />} minHeight={1500}>
        <Prose>
          The rule says how an object is put together. “Or” becomes a sum of series, “and then” becomes a product, and a list of things becomes 1/(1 − F). So a sentence about shapes turns into an equation for a function, and there is nothing left to think up.
        </Prose>
        <Formula>
          T = z / (1 − T), so T = (1 − √(1 − 4z)) / 2
        </Formula>
        <Prose>
          That is the first rule, for trees. The square root has trouble at z = 1/4, where what stands under it is zero, and this one point decides that the number of trees grows like 4<sup>n</sup>. The machine compares 49 exact terms with every simple equation and
          recurrence it can think of. What it finds fits all of them, which is strong evidence and not a proof.
        </Prose>
        <Drawer title="What Seq, Set and Cyc do to a series">
          <p>
            A list of A-objects is empty, or one A-object, or two, and so on: 1 + A + A² + A³ + … = 1/(1 − A). That only makes sense when no A-object has size 0, or there would be infinitely many lists of each size, and the machine says so if you try.
          </p>
          <p>
            A set with repeats allowed needs more care, because the order must be forgotten. Its series is exp(A(z) + A(z²)/2 + A(z³)/3 + …), and a ring uses logarithms with Euler’s φ. Philippe Flajolet and Robert Sedgewick built a whole theory from this dictionary in
            Analytic Combinatorics (2009).
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Small Change" try="Choose your coins, then drag along the bars to choose an amount." demo={<CoinChangeDemo />} minHeight={1080}>
        <Prose>
          In how many ways can you pay 60 when order does not matter? Any number of ones, times any number of fives, times any number of tens: each kind of coin gives a series 1 + z<sup>c</sup> + z<sup>2c</sup> + …, which is 1/(1 − z<sup>c</sup>), and the answer sits in
          their product. Euler used this for partitions, and George Pólya for American coins: a dollar can be changed in 292 ways with 1, 5, 10, 25 and 50 cents.
        </Prose>
        <Prose>
          Take away the 1 and some amounts cannot be paid at all. For two coins a and b without a common factor, the largest such amount is ab − a − b. For three or more there is no simple formula, and finding it for many coins is a hard computational problem.
        </Prose>
      </DemoSection>

      <DemoSection title="Strange Dice" try="Tap a factor to move it to the other die. Can you find a second pair of real dice?" demo={<DicePolynomials />} minHeight={1080}>
        <Prose>
          Write a die as z + z<sup>2</sup> + z<sup>3</sup> + z<sup>4</sup> + z<sup>5</sup> + z<sup>6</sup>. Throwing two dice multiplies two such polynomials, and the coefficients of the product are the famous 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1. Polynomials factor in only one way,
          so any other pair of dice with the same sums must share out the same factors differently.
        </Prose>
        <Result kind="Fact" name="George Sicherman">
          There is exactly one other way to number two six-sided dice with whole numbers from 1 up so that every sum is as likely as with ordinary dice.
        </Result>
        <Prose>Martin Gardner told the readers of Scientific American about it in 1978. Finding the pair by trial would be tedious. With the factors in your hand it takes a minute.</Prose>
      </DemoSection>

      <Closing
        points={[
          'A generating function keeps a whole sequence as the coefficients of one function.',
          '“Or” is addition, “and then” is multiplication, and “a list of” is 1/(1 − F).',
          'The point nearest zero at which the function breaks down gives the growth rate of the numbers.',
          'Factoring polynomials can settle a question about dice.',
        ]}
      >
        <LessonLink slug="recurrences-and-growth">Recurrences and Growth</LessonLink> for the numbers behind the crosses, <LessonLink slug="counting-up-to-symmetry">Counting up to Symmetry</LessonLink> for polynomials that keep track of colours, and{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for functions of z.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
