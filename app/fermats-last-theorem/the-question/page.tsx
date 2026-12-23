import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TileTriple } from '@/components/Fermat/TheQuestion/TileTriple';
import { PowerScan } from '@/components/Fermat/TheQuestion/PowerScan';
import { CalculatorTrap } from '@/components/Fermat/TheQuestion/CalculatorTrap';

export const metadata: Metadata = {
  title: 'The Question in the Margin | Fermat’s Last Theorem | MathAtlas',
  description: 'Two squares can add to a square. Rearrange the tiles, scan cubes and higher powers for near misses, and expose the twelfth powers that fool a calculator.',
};

export default function TheQuestionPage() {
  return (
    <FermatPageLayout slug="the-question">
      <PageHeader title="The Question in the Margin" theme="emerald">
        <p>
          3² + 4² = 5². There are infinitely many whole-number triples like this one, and a formula that produces them all. Now change the 2 to a 3. Can two cubes add to a cube?
          Around 1637 Pierre de Fermat wrote that they cannot, and neither can two powers of any higher exponent. The claim takes one line to state. It resisted proof for more than 350 years.
        </p>
      </PageHeader>

      <Part
        title="Squares That Add to Squares"
        intro="Choose two whole numbers m and n. Euclid’s formula turns them into three sides a, b and c. Move the tiles through the three stages to see why they always fit."
        demo={<TileTriple />}
        minHeight={820}
      >
        <TheoremProof
          accent="emerald"
          name="Euclid, Elements X"
          statement={<>For whole numbers m &gt; n &gt; 0, the numbers a = m² − n², b = 2mn and c = m² + n² satisfy a² + b² = c². Every triple with no common factor arises this way, up to swapping a and b.</>}
        >
          <p>
            Subtracting, c² − a² = (c − a)(c + a) = 2n² · 2m² = (2mn)². For the second half, take a triple with no common factor. One leg is odd and one is even; call the even one b. Then (c − a)/2 and
            (c + a)/2 are whole numbers with no common factor whose product is the square (b/2)². Two numbers with nothing in common can multiply to a square only if each is a
            square, so they are n² and m².
          </p>
        </TheoremProof>
        <Prose>
          The last step, “each factor must be a square”, is the engine of almost every early attack on Fermat’s problem. For why right triangles obey this equation at all, see{' '}
          <ModuleLink href="/geometry/pythagoras">Pythagoras’s theorem</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Now Try Cubes"
        intro="Each cell is a pair x, y. It is bright when xⁿ + yⁿ is close to a perfect n-th power and green when it is one exactly. Start with cubes, then compare with n = 2."
        demo={<PowerScan />}
        minHeight={980}
      >
        <Prose>
          9³ + 10³ = 1729 and 12³ = 1728, a miss by one. The number 1729 is famous for a story G. H. Hardy told about Srinivasa Ramanujan: it is also 1³ + 12³, which makes it the
          smallest number that is a sum of two positive cubes in two ways. For cubes there are infinitely many misses by one, so closeness alone proves nothing either way.
        </Prose>
        <Theorem accent="emerald" name="Fermat’s Last Theorem">
          If n is a whole number greater than 2, there are no positive whole numbers x, y and z with xⁿ + yⁿ = zⁿ.
        </Theorem>
        <DeepDive title="What the margin says, and how we know" accentColor="emerald">
          <p>
            Fermat was reading Diophantus’s <em>Arithmetica</em> in the Greek and Latin edition that Claude-Gaspard Bachet published in 1621. Beside the problem of splitting a square into two squares he noted,
            in Latin, that a cube cannot be split into two cubes nor any higher power into two of the same kind, and that he had found a marvellous proof which the margin was too narrow to contain.
          </p>
          <p>
            His copy of the book is lost. We have the note only because his son Samuel printed the <em>Arithmetica</em> again in 1670, five years after Fermat’s death, with his father’s
            observations included. The usual date of about 1637 is an inference from Fermat’s letters. In later letters he set others the cases of cubes and fourth powers, and
            never mentioned the general claim again. It was called his last theorem because it was the last of his assertions that nobody could prove or refute.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="The Sum That Fools a Calculator"
        intro="Raise 3987 and 4365 to the 12th power, add, and take the 12th root. A pocket calculator answers 4472. Give the calculator more digits, or look at the exact sums."
        demo={<CalculatorTrap />}
        minHeight={860}
      >
        <Prose>
          Both sums of twelfth powers appeared in <em>The Simpsons</em>. The one with 1922 floats past in “Treehouse of Horror VI” (1995), and the one with 4472 is on a blackboard in “The Wizard of
          Evergreen Terrace” (1998). They were chosen to pass on the calculators of the day. The first falls to a glance at the last digits: an even number plus an odd one cannot be even. The second survives
          that test, but 3 divides 3987 and 4365 and does not divide 4472.
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Two squares add to a square infinitely often, and a = m² − n², b = 2mn, c = m² + n² gives every triple without a common factor.</li>
          <li>Fermat’s Last Theorem says that nothing similar happens for any exponent above 2. It was proved in 1995.</li>
          <li>However far a search goes, it covers finitely many numbers. Near misses such as 9³ + 10³ = 12³ + 1 show how close the sums can come.</li>
          <li>Remainders can expose a false equation at once, as they do for the twelfth powers.</li>
          <li>The note in the margin is known only from the edition Samuel Fermat printed in 1670.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/clocks-are-not-enough" className={LINK}>
            Clocks Are Not Enough
          </Link>{' '}
          for how far remainders can go, and{' '}
          <Link href="/fermats-last-theorem/infinite-descent" className={LINK}>
            Infinite Descent
          </Link>{' '}
          for the one proof of Fermat’s that survives.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
