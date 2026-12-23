import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ExponentReducer } from '@/components/Fermat/OneExponent/ExponentReducer';
import { SettledTimeline } from '@/components/Fermat/OneExponent/SettledTimeline';
import { Coverage } from '@/components/Fermat/OneExponent/Coverage';

export const metadata: Metadata = {
  title: 'One Exponent Is Enough | Fermat’s Last Theorem | MathAtlas',
  description: 'Why Fermat’s Last Theorem only needs exponent 4 and the odd primes, with a reducer for any exponent and a timeline of who settled which.',
};

export default function OneExponentPage() {
  return (
    <FermatPageLayout slug="one-exponent-is-enough">
      <PageHeader title="One Exponent Is Enough" theme="emerald">
        <p>
          Fermat’s claim is about infinitely many exponents, but most of them come free. A sixth power is a cube of something, so if two cubes never make a cube, two sixth powers never make a sixth power.
          Follow that idea to the end and only 4 and the odd primes are left.
        </p>
      </PageHeader>

      <Part title="Pull an Exponent Apart" intro="Choose any exponent and pick one of its divisors. The powers regroup, and the equation turns into the same equation for a smaller number." demo={<ExponentReducer />} minHeight={620}>
        <TheoremProof
          accent="emerald"
          kind="Proposition"
          statement={<>If xⁿ + yⁿ = zⁿ has no solutions in positive whole numbers for n = 4 and for every odd prime n, then it has none for any n ≥ 3.</>}
        >
          <p>
            Let n ≥ 3. If an odd prime p divides n, write n = mp. If not, n is a power of 2 and at least 4, so write n = 4m. In either case n = md with d equal to 4 or an odd prime. A solution would give
            (xᵐ)ᵈ + (yᵐ)ᵈ = (zᵐ)ᵈ, a solution for d.
          </p>
        </TheoremProof>
      </Part>

      <Part
        title="Who Settled What, and When"
        intro="Every square is an exponent up to 200. Move through the years to see which ones each advance settled, directly or through a divisor."
        demo={<SettledTimeline />}
        minHeight={780}
      >
        <Prose>
          For two centuries progress came one exponent at a time, and each was harder than the last. Gabriel Lamé’s proof for 7 was so intricate that nobody attempted 11 by the same route. Then Ernst Kummer
          found an argument for a whole class of primes at once. By the 1990s computers had carried his tests to four million, and there was still no reason why the next prime could not fail.
        </Prose>
      </Part>

      <Part
        title="How Far Do a Few Primes Go?"
        intro="Switch settled exponents on and off and count how many others they take care of. The green line is your count, and the amber curve is what happens if every prime up to P is done."
        demo={<Coverage />}
        minHeight={760}
      >
        <DeepDive title="Almost every exponent, ten years before Wiles" accentColor="emerald">
          <p>
            In 1983 Gerd Faltings proved that for each n ≥ 4 the equation xⁿ + yⁿ = zⁿ has only finitely many solutions without a common factor. Take a prime p ≥ 5 and those finitely many solutions. A
            solution for exponent mp gives one for p whose entries are m-th powers, and when m is large enough none of the finitely many solutions has entries like that, apart from trivial ones with a zero.
            So for each p, all but finitely many multiples of p are settled.
          </p>
          <p>
            Every exponent divisible by some prime up to P is then settled, with finitely many exceptions, and the amber curve says those make up a share that tends to 100%. Roger Heath-Brown and Andrew
            Granville each noticed this in 1985. It proves Fermat’s Last Theorem for almost all exponents, in the sense of density, without telling us a single one of them.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>If d divides n, a proof for exponent d settles exponent n.</li>
          <li>Every n ≥ 3 is divisible by 4 or by an odd prime, so those are the only exponents that need a proof.</li>
          <li>Exponents 4 and 3 alone settle half of all exponents.</li>
          <li>The order was 4 (Fermat), 3 (Euler), 5 (Dirichlet and Legendre), 14 (Dirichlet), 7 (Lamé), and then Kummer’s regular primes.</li>
          <li>Computers had covered every exponent below four million by 1993, and that was still not a proof.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/regular-primes" className={LINK}>
            Regular Primes
          </Link>{' '}
          for Kummer’s class, and{' '}
          <Link href="/fermats-last-theorem/curves-and-rational-points" className={LINK}>
            Curves and Rational Points
          </Link>{' '}
          for what Faltings proved.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
