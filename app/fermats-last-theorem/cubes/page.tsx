import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EisensteinLattice } from '@/components/Fermat/Cubes/EisensteinLattice';
import { ThreeFactors } from '@/components/Fermat/Cubes/ThreeFactors';
import { EulerStep } from '@/components/Fermat/Cubes/EulerStep';

export const metadata: Metadata = {
  title: 'Two Cubes Never Make a Cube | Fermat’s Last Theorem | MathAtlas',
  description: 'Exponent 3: factor in the Eisenstein integers, split x³ + y³ into three factors, and see the gap in Euler’s proof and how it is filled.',
};

export default function CubesPage() {
  return (
    <FermatPageLayout slug="cubes">
      <PageHeader title="Two Cubes Never Make a Cube" theme="emerald">
        <p>
          A difference of squares factors into two pieces, and that is what makes right triangles easy. A sum of cubes factors only once with ordinary numbers. Allow a cube root of 1 that is not 1 itself, and it
          falls into three. The price is a new number system, and the question whether factoring still works there.
        </p>
      </PageHeader>

      <Part
        title="A Lattice of Numbers"
        intro="Let ω be the point a third of the way round the unit circle, so that ω³ = 1 and 1 + ω + ω² = 0. The numbers a + bω form a triangular lattice. Tap any point to factor it."
        demo={<EisensteinLattice />}
        minHeight={900}
      >
        <Theorem accent="emerald" name="unique factorisation">
          Every Eisenstein integer other than 0 and the six units is a product of primes, in only one way up to order and units.
        </Theorem>
        <Prose>
          The reason is geometric. The lattice points are so close together that dividing one by another always leaves a remainder smaller than the divisor, so Euclid’s algorithm runs and everything
          that follows from it for whole numbers follows here. Gotthold Eisenstein studied these numbers in the 1840s. For lattices where the remainder can be too big, see{' '}
          <Link href="/fermats-last-theorem/when-factoring-fails" className={LINK}>
            When Factoring Fails
          </Link>
          .
        </Prose>
      </Part>

      <Part
        title="Three Factors Instead of One"
        intro="Choose x and y. The three factors of x³ + y³ sit at the ends of three spokes around x, a third of a turn apart. The table shows how often λ = 1 − ω divides each."
        demo={<ThreeFactors />}
        minHeight={900}
      >
        <TheoremProof
          accent="emerald"
          name="the case n = 3"
          statement={<>There are no non-zero whole numbers with x³ + y³ = z³. The same is true for non-zero Eisenstein integers.</>}
        >
          <p>
            Here is the plan. Cubes of numbers not divisible by 3 leave 1 or 8 when divided by 9, and 1 or 8 plus 1 or 8 never leaves 1 or 8. So 3 divides one of the three numbers, and after moving terms around we
            may take it to be z. Write z = λⁿγ, with γ not divisible by λ, and factor:
          </p>
          <Formula>(x + y)(x + ωy)(x + ω²y) = λ³ⁿγ³.</Formula>
          <p>
            All three factors are divisible by λ, and they share nothing else. By unique factorisation each is a unit times a power of λ times a cube: two of them carry a single λ and the third carries λ³ⁿ⁻². (Replacing y by ωy or ω²y if necessary, let the third be x + y.) Now use
          </p>
          <Formula>(x + y) + ω(x + ωy) + ω²(x + ω²y) = 0.</Formula>
          <p>
            Put the three cubes in and divide by λ. What remains is an equation of the same kind, two cubes adding to a unit times λ³ⁿ⁻³ times a cube. (Checking remainders modulo λ² shows that the unit in front of the second cube is ±1, so it is a cube itself.) The
            exponent n has dropped by 1. It cannot drop for ever, and n = 1 is impossible by the remainders modulo 9 in this lattice.
          </p>
        </TheoremProof>
      </Part>

      <Part
        title="The Step Euler Needed"
        intro="Euler avoided ω and worked with numbers p + q√−3. His proof turns on one claim: if p² + 3q² is a cube, then p + q√−3 is a cube too. Change the 3 and see whether the claim survives."
        demo={<EulerStep />}
        minHeight={760}
      >
        <DeepDive title="Was Euler’s proof wrong?" accentColor="emerald">
          <p>
            Euler announced the case of cubes in a letter to Christian Goldbach on 4 August 1753, and printed a proof in his <em>Algebra</em> of 1770. It is a descent, and everything in it is
            right except the reason given for one step. He argued that if a product of numbers a + b√−3 is a cube and the two have nothing in common, each must be a cube, just as for whole numbers. That principle
            is false in general, as the demo shows with other values of D.
          </p>
          <p>
            For D = 3 the claim itself is true when p and q are coprime. Euler had already published the tools for an honest proof, in his work on primes of the form a² + 3b², but he did not make the
            connection in the <em>Algebra</em>. Historians therefore usually credit him with the theorem and note the gap. It matters less for cubes than for what came next: the same tempting step, with
            higher powers, is where Lamé went wrong in 1847.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>With ω, a cube root of 1, a sum of cubes factors completely: x³ + y³ = (x + y)(x + ωy)(x + ω²y).</li>
          <li>The Eisenstein integers a + bω factor uniquely into primes, up to six units.</li>
          <li>The prime λ = 1 − ω, a square root of 3 up to a unit, divides all three factors or none.</li>
          <li>Counting powers of λ gives an infinite descent, and that proves the case n = 3.</li>
          <li>Euler’s printed proof assumed a step that is true for √−3 but false for similar numbers such as √−11.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/infinite-descent" className={LINK}>
            Infinite Descent
          </Link>{' '}
          for the method, and <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for number systems in general.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
