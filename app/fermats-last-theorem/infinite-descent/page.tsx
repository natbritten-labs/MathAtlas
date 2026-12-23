import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DescentTower } from '@/components/Fermat/InfiniteDescent/DescentTower';
import { SquareArea } from '@/components/Fermat/InfiniteDescent/SquareArea';
import { TwoSquares } from '@/components/Fermat/InfiniteDescent/TwoSquares';

export const metadata: Metadata = {
  title: 'Infinite Descent | Fermat’s Last Theorem | MathAtlas',
  description: 'Fermat’s own method for fourth powers, step by step on exact numbers, the right triangle whose area is never a square, and a descent that ends in success.',
};

export default function InfiniteDescentPage() {
  return (
    <FermatPageLayout slug="infinite-descent">
      <PageHeader title="Infinite Descent" theme="emerald">
        <p>
          Suppose a puzzle had the property that every solution in positive whole numbers led to a smaller one. Then it can have no solutions, because positive whole numbers cannot get smaller for
          ever. Fermat called this <em>descente infinie</em>. He used it on fourth powers, and it is the one case of his theorem for which his own proof survives.
        </p>
      </PageHeader>

      <Part
        title="Down the Tower"
        intro="Start at the top with three large numbers that nearly solve x⁴ + y⁴ = z². Each step extracts square roots and lands on a smaller triple of the same kind. Go down until it breaks."
        demo={<DescentTower />}
        minHeight={760}
      >
        <TheoremProof accent="emerald" name="the case n = 4" statement={<>There are no positive whole numbers with x⁴ + y⁴ = z². In particular no fourth power is a sum of two fourth powers.</>}>
          <p>
            Take the solution with the smallest z. Then x and y share no factor, and we may call the odd one x. Since (x²)² + (y²)² = z² is a Pythagorean triple, there are coprime a and b with
          </p>
          <Formula>x² = a² − b², &nbsp; y² = 2ab, &nbsp; z = a² + b².</Formula>
          <p>
            The first equation says x² + b² = a², another triple with x odd, so x = c² − d², b = 2cd and a = c² + d² with c and d coprime. Now y² = 2ab = 4acd, so a·c·d is a square. No two of a, c and d share a
            factor, so each of them is a square: a = r², c = s², d = t². But then a = c² + d² reads
          </p>
          <Formula>s⁴ + t⁴ = r²,</Formula>
          <p>a new solution, with r ≤ a &lt; z. That contradicts the choice of z.</p>
        </TheoremProof>
        <Prose>
          “Take the smallest and find a smaller” is the same argument as “go down for ever”. Both rest on the{' '}
          <ModuleLink href="/proof-techniques/well-ordering-principle">well-ordering principle</ModuleLink>: every non-empty set of positive whole numbers has a least member.
        </Prose>
      </Part>

      <Part
        title="A Triangle With a Square Area"
        intro="Fermat’s own proof was about right triangles. Pick a cell to draw one. Its area is a product of four numbers with no common factors, and each of them would have to be a square."
        demo={<SquareArea />}
        minHeight={920}
      >
        <DeepDive title="How a square area would shrink" accentColor="emerald">
          <p>
            A right triangle without a common factor has legs m² − n² and 2mn, so its area is mn(m − n)(m + n). If the area is a square, then m = p², n = q², m + n = r² and m − n = s². Both r and s are odd,
            and (r + s)/2 and (r − s)/2 are the legs of a new right triangle, because the sum of their squares is
          </p>
          <Formula>(r² + s²)/2 = m = p².</Formula>
          <p>
            Its area is (r² − s²)/8 = n/4 = (q/2)², a square again, and its hypotenuse p is smaller than the one we started with. So the triangles would shrink for ever.
          </p>
          <p>
            Fermat wrote this out beside the last problems of Diophantus, and it was printed in the 1670 edition with the marginal notes. It also shows that a difference of two fourth powers is never a square,
            which gives exponent 4 as well. A right triangle with rational sides can have area 5, 6 or 7, but not 1, and which numbers are possible is the{' '}
            <ModuleLink href="/birch-swinnerton-dyer/the-question">congruent number problem</ModuleLink>. The full answer rests on the Birch and Swinnerton-Dyer conjecture, whose status is in{' '}
            <ModuleLink href="/birch-swinnerton-dyer/where-it-stands">Where It Stands</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="A Descent That Lands"
        intro="Descent can also build something. Type a prime that leaves remainder 1 when divided by 4. The demo starts from a multiple of it that is a sum of two squares, and shrinks the multiple."
        demo={<TwoSquares />}
        minHeight={620}
      >
        <Prose>
          In August 1659 Fermat described his discoveries in a letter meant for Christiaan Huygens and sent through Pierre de Carcavi. He said there that descent also proves this theorem, that every prime of
          the form 4k + 1 is a sum of two squares, and that he had needed new ideas to turn a method for proving things impossible into one for finding them. He named cubes among the cases he could handle. He gave no
          details of either. Leonhard Euler found a proof about the two squares almost ninety years later, by a descent like the one above.
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>If every solution in positive whole numbers yields a smaller one, there are no solutions.</li>
          <li>For x⁴ + y⁴ = z² the step uses the formula for Pythagorean triples twice, and that settles exponent 4.</li>
          <li>The key fact is that coprime numbers whose product is a square are themselves squares.</li>
          <li>Fermat’s surviving proof says that the area of a right triangle with whole-number sides is never a square.</li>
          <li>Descent can end well too: it writes every prime 4k + 1 as a sum of two squares.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/cubes" className={LINK}>
            Two Cubes Never Make a Cube
          </Link>{' '}
          for a descent among more unusual numbers, and{' '}
          <ModuleLink href="/geometry/pythagoras">Pythagoras’s theorem</ModuleLink>.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
