import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EulerSums } from '@/components/Fermat/Beyond/EulerSums';
import { ExponentSorter } from '@/components/Fermat/Beyond/ExponentSorter';
import { BealTester } from '@/components/Fermat/Beyond/BealTester';
import { AS_OF } from '@/lib/fermat/history';

export const metadata: Metadata = {
  title: 'Beyond Fermat | Fermat’s Last Theorem | MathAtlas',
  description: 'Search for four fifth powers that add to a fifth power, sort equations with three different exponents by one number, and test Beal’s conjecture on numbers of your own.',
};

export default function BeyondFermatPage() {
  return (
    <FermatPageLayout slug="beyond-fermat">
      <PageHeader title="Beyond Fermat" theme="emerald">
        <p>
          Change Fermat’s equation a little and the answer can change completely. Allow more terms, and a natural guess of Euler’s turns out to be false. Allow three different exponents, and the equation has no solutions, a few, or endlessly
          many, depending on the size of one fraction.
        </p>
      </PageHeader>

      <Part
        title="Euler’s Guess"
        intro="Two cubes never make a cube, but three can: 3³ + 4³ + 5³ = 6³. In 1769 Euler guessed that a sum of n-th powers needs at least n terms to be an n-th power. Test it for fifth powers, where the guess says that four are too few."
        demo={<EulerSums />}
        minHeight={980}
      >
        <Formula>27⁵ + 84⁵ + 110⁵ + 133⁵ = 144⁵</Formula>
        <Prose>
          Leon Lander and Thomas Parkin published this in 1966, in a paper of two sentences. Fourth powers took longer. In 1988 Noam Elkies published an example with eight-digit numbers and showed that there are infinitely many. Roger Frye then found the smallest one, 95800⁴ + 217519⁴ + 414560⁴ = 422481⁴. For sixth powers and
          above nobody knows a counterexample, and nobody can prove that there is none.
        </Prose>
        <DeepDive title="How Elkies found fourth powers" accentColor="emerald">
          <p>
            Divide a⁴ + b⁴ + c⁴ = d⁴ by d⁴. The problem becomes one of rational points on the surface x⁴ + y⁴ + z⁴ = 1. On this surface there are families of curves of genus 1. Remainders rule out most of them quickly. Elkies looked for one that survives, found it, and located a rational point on it with a computer.
          </p>
          <p>
            A curve of genus 1 with a rational point is an elliptic curve, and new points can be made from old ones. This one has a point that never comes back to where it started, so it carries infinitely many, and each gives a counterexample. The idea of making points from points is in{' '}
            <Link href="/fermats-last-theorem/curves-and-rational-points" className={LINK}>
              Curves and Rational Points
            </Link>
            .
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Three Different Exponents"
        intro={<>Now let the exponents differ: x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup>. Add up 1/p, 1/q and 1/r and compare the total with 1. Try each side of the mark and watch the list of solutions.</>}
        demo={<ExponentSorter />}
        minHeight={980}
      >
        <Theorem accent="emerald" name="Darmon and Granville, 1995">
          If 1/p + 1/q + 1/r &lt; 1, the equation x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup> has only finitely many solutions in whole numbers x, y, z without a common factor.
        </Theorem>
        <Prose>
          The proof turns solutions into points on curves of genus at least 2 and uses Faltings’s theorem, so it gives no way to find them all. Ten solutions are known over all exponents together, if 1 + 2³ = 3² is counted once. Each of them uses the exponent 2. The full list is in{' '}
          <ModuleLink href="/abc-conjecture/fermat-from-abc">abc Conjecture: Fermat from abc</ModuleLink>.
        </Prose>
        <DeepDive title="Wiles’s method on other equations" accentColor="emerald">
          <p>
            The route through Frey curves, modularity and level lowering did not stop at Fermat. In 1997 Henri Darmon and Loïc Merel used it to prove that xⁿ + yⁿ = z² has no solution in non-zero coprime integers for n ≥ 4, and that xⁿ + yⁿ = z³ has none for n ≥ 3. For the smallest exponents, where Frey curves are no help,
            Bjorn Poonen supplied separate arguments.
          </p>
          <p>
            What makes Fermat’s case so clean is that the level drops to 2, where there are no forms. Other equations lead to levels such as 32 or 27, where a form does exist. Then one has to show that this form cannot come from a solution, and that takes extra ideas each time.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Beal’s Conjecture"
        intro="Look at true equations in which every exponent is 3 or more, such as 3³ + 6³ = 3⁵. The bases always seem to share a factor. Try to find one where they do not."
        demo={<BealTester />}
        minHeight={940}
      >
        <TheoremProof
          accent="emerald"
          kind="Corollary"
          name="Beal implies Fermat"
          statement={<>Suppose that A<sup>x</sup> + B<sup>y</sup> = C<sup>z</sup> with positive whole numbers and x, y, z ≥ 3 always forces A, B and C to share a prime factor. Then Fermat’s Last Theorem holds.</>}
        >
          <p>
            Take a solution of aⁿ + bⁿ = cⁿ with n ≥ 3, and divide out every common factor of a, b and c. The equation survives, because all three exponents are the same. Now the bases share no prime, which the assumption forbids.
          </p>
        </TheoremProof>
        <Prose>
          Andrew Beal, a banker in Texas, arrived at the question in 1993 and offers a prize for an answer, now one million dollars, held by the American Mathematical Society. In December 2026 OpenAI released a proof written in Lean, a language in which a computer checks every step. Andrew Sutherland at MIT re-checked it independently, and
          every check passed. The papers that came with it have not been refereed, and as of {AS_OF} we have found no decision on the prize. More about what such a check means is in{' '}
          <Link href="/fermats-last-theorem/checked-by-machine" className={LINK}>
            Checked by Machine
          </Link>
          .
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Euler guessed that n-th powers need at least n terms to add to an n-th power. For fifth and fourth powers this is false.</li>
          <li>The first counterexample came from a direct computer search, and the first for fourth powers from elliptic curves.</li>
          <li>For x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup> the sum 1/p + 1/q + 1/r separates endless families from finite lists.</li>
          <li>Beal’s conjecture says that with all exponents 3 or more the bases share a prime. Fermat’s Last Theorem is a special case.</li>
          <li>Beal’s conjecture has a Lean proof, re-checked independently and not yet refereed ({AS_OF}).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/abc-conjecture/where-it-stands">abc Conjecture: Where It Stands</ModuleLink> for the proofs released in December 2026, and{' '}
          <Link href="/fermats-last-theorem/curves-and-rational-points" className={LINK}>
            Curves and Rational Points
          </Link>{' '}
          for genus.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
