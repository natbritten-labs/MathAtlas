'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SchurLab } from '@/components/RamseyTheory/OnTheIntegers/SchurLab';
import { VanDerWaerdenLab } from '@/components/RamseyTheory/OnTheIntegers/VanDerWaerdenLab';
import { NumberLineColouring } from '@/components/RamseyTheory/OnTheIntegers/NumberLineColouring';
import { RamseyIsEverywhere } from '@/components/RamseyTheory/OnTheIntegers/RamseyIsEverywhere';

export default function OnTheIntegersPage() {
  return (
    <RamseyTheoryPageLayout slug="on-the-integers">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Same Theorem, Without the Graph
        </h2>
        <p className="text-foreground/80">
          Ramsey theory works on plain whole numbers too. Colour 1, 2, 3, &hellip; and
          some pattern is always forced into one colour.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Keep the Sums Apart
        </h2>
        <p className="text-foreground/80 mb-4">
          Colour the numbers and try to keep x, y and x + y out of any single colour.
          Start with five numbers and two colours, then try thirteen with three colours.
        </p>
        <SchurLab />
        <DeepDive title="Keep the Sums Apart" accentColor="rose">
          <p>
            Ramsey theory did not begin with graphs. In 1916, fourteen years before
            Frank Ramsey wrote his paper, Issai Schur proved that however you split
            the numbers 1, 2, 3, … into finitely many classes, one class contains a
            solution of <strong>x + y = z</strong>. He needed it as a lemma about
            Fermat&rsquo;s equation modulo a prime. Eleven years after that, Bartel
            van der Waerden proved that one class always contains an{' '}
            <strong>arithmetic progression</strong> of any length you care to name.
          </p>
          <p>
            These are the same statement as the party problem in different
            clothing. You have a structure, you chop it into pieces however you
            like, and past a certain size one piece contains an intact copy of the
            pattern you were trying to break. On the number line you can do the
            chopping yourself, one integer at a time, and watch it fail.
          </p>
          <p>
            Give each number a colour, and try to make sure that no colour class
            ever contains two of its members together with their sum. With two
            colours you can manage 1 to 4: put 1 and 4 in one class, 2 and 3 in the
            other, and check every sum. Add a fifth number and no split survives.
            The largest n that works is the <strong>Schur number</strong> S(k), and
            the known list is four entries long before a supercomputer is required.
          </p>
          <p>
            <strong>Try it:</strong> Start where it opens — five numbers, two
            colours — and convince yourself by hand that nothing works. Then take
            three colours and thirteen numbers, which is possible but genuinely
            fiddly, and fourteen, which is not. The pattern in the values is
            brutal: 1, 4, 13, 44, 160. Each one costs vastly more to establish
            than the last, and S(5) took a SAT solver in 2017.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Keep the Progressions Apart
        </h2>
        <p className="text-foreground/80 mb-4">
          Colour the numbers and try to avoid three evenly spaced in one colour. Press
          W(3,3) = 27, then Solve it for me; then try W(4,3) = 76 and watch the search run
          out of budget.
        </p>
        <VanDerWaerdenLab />
        <DeepDive title="Keep the Progressions Apart" accentColor="rose">
          <p>
            Now the pattern to avoid is three numbers evenly spaced — 4, 9, 14 or
            2, 3, 4 or 1, 5, 9. Two colours will get you to eight: rose, rose, sky,
            sky, rose, rose, sky, sky avoids every three-term progression. At nine
            it is over, so <strong>W(2,3) = 9</strong>. Three colours reach 26, and
            progressions of length four with two colours reach 34.
          </p>
          <p>
            <strong>Try it:</strong> Press W(3,3) = 27 and then{' '}
            <strong>Solve it for me</strong>. The search exhausts every
            three-colouring of 1 to 27 in about 110,000 steps and reports that
            none escapes. Then press W(4,3) = 76 and watch the same search run
            out of budget entirely — one extra colour, and the problem leaves the
            reach of a browser.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Any Pattern You Like
        </h2>
        <p className="text-foreground/80 mb-4">
          Run each pattern family in turn and read the status line. Sum triples fail at 5;
          Pythagorean triples hold out to 7,824.
        </p>
        <NumberLineColouring />
        <DeepDive title="Any Pattern You Like" accentColor="rose">
          <p>
            Sums and progressions are two choices out of many. Fix any family of
            finite patterns with enough arithmetic structure and the same question
            appears: how far up the number line can you colour before one pattern
            is forced into a single colour? The answers differ wildly, and the
            difference is roughly how sparse the family is. Sum triples are dense
            and collapse at 5. Pythagorean triples are sparse, and hold out for
            <strong> 7,824</strong>.
          </p>
          <p>
            <strong>Try it:</strong> Run each family in turn and read the status
            line as carefully as the number. Sum triples and short progressions
            are settled exhaustively in a fraction of a second. Longer
            progressions blow the step budget and the demo says so rather than
            guessing. Pythagorean triples simply never fail inside the range it
            is allowed to look — the wall is at 7,825, about forty times further
            out.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Idea Wearing Six Costumes
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each row and compare the last column with the first: a short proof that the
          number exists, and almost never the number itself.
        </p>
        <RamseyIsEverywhere />
        <DeepDive title="One Idea Wearing Six Costumes" accentColor="rose">
          <p>
            Read across the rows below and the theorems stop looking like separate
            results. Graphs, integers, Pythagorean triples, points in the plane and
            high-dimensional tic-tac-toe all say the identical thing: complete
            disorder is impossible, and the only question is how much room you need
            before order reappears.
          </p>
          <p>
            <strong>Try it:</strong> Open each row and compare the last column
            with the first. Every one of these theorems has a proof of a page or
            two. Not one of them tells you the number, and in most cases nobody
            knows it — the existence and the value are separated by the whole
            difficulty of the subject.
          </p>
        </DeepDive>
        <DeepDive title="Why the Numbers Are So Hard" accentColor="rose">
          <p>
            Van der Waerden&rsquo;s original proof produces a bound that grows
            faster than any tower of exponentials — a genuinely
            non-primitive-recursive function. Shelah brought it down to something
            merely enormous in 1988, and Gowers to a tower of fixed height in 2001.
            None of that helps with the actual values, which is why fewer than ten
            van der Waerden numbers and five Schur numbers are known after a
            century of effort, and why the last few arrived as certificates rather
            than arguments.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          See also:{' '}
          <Link
            href="/ramsey-theory/machine-age"
            className="text-module hover:underline"
          >
            the machine age
          </Link>
          , where proofs stopped being things people read, and{' '}
          <Link
            href="/ramsey-theory/small-numbers"
            className="text-module hover:underline"
          >
            small Ramsey numbers
          </Link>
          , which are unknown for exactly the same reason.
        </p>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Schur (1916): every finite colouring of 1, 2, 3, &hellip; has x + y = z in one colour.</li>
          <li>Van der Waerden (1927): one colour holds arithmetic progressions of any length.</li>
          <li>Sparse patterns hold out longer: Pythagorean triples last until 7,825.</li>
          <li>Only a handful of these numbers are known, the last few from SAT solvers.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
