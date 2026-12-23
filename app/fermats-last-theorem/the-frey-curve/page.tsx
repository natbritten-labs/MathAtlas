import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FreyBuilder } from '@/components/Fermat/FreyCurve/FreyBuilder';
import { LevelStripper } from '@/components/Fermat/FreyCurve/LevelStripper';
import { HolesOfX0 } from '@/components/Fermat/FreyCurve/HolesOfX0';

export const metadata: Metadata = {
  title: 'The Frey Curve | Fermat’s Last Theorem | MathAtlas',
  description: 'Turn a sum into an elliptic curve, compute its conductor with Tate’s algorithm, strip primes from the level, and see why a solution of Fermat’s equation would need a form of level 2.',
};

export default function FreyCurvePage() {
  return (
    <FermatPageLayout slug="the-frey-curve">
      <PageHeader title="The Frey Curve" theme="emerald">
        <p>
          In 1984 Gerhard Frey proposed a way to connect Fermat’s equation with elliptic curves. If aᵖ + bᵖ = cᵖ had a solution, one could use it to write down a curve so peculiar that it should not be modular. Jean-Pierre Serre said exactly what
          was missing, and in 1986 Kenneth Ribet proved it. From then on, modularity implied Fermat.
        </p>
      </PageHeader>

      <Part
        title="From a Sum to a Curve"
        intro="Type A and B. The curve y² = x(x − A)(x + B) meets the axis at 0, A and −B, and its bad primes are the primes that divide A, B or A + B. Look at what the conductor keeps and what it forgets."
        demo={<FreyBuilder />}
        minHeight={980}
      >
        <Formula>conductor of the Frey curve of aᵖ + bᵖ = cᵖ &nbsp;=&nbsp; the product of the primes dividing abc</Formula>
        <Prose>
          The curve of an ordinary sum has a discriminant and a conductor of moderate size. For a solution of Fermat’s equation the discriminant would be (abc)²ᵖ/2⁸, an enormous perfect power up to the factor 2⁸, while the conductor stays as small as the primes in abc allow. The formula needs p ≥ 5 and the
          terms arranged so that b is even and aᵖ leaves 3 when divided by 4, which is always possible after swapping terms and signs. For how unusual this imbalance is, see{' '}
          <ModuleLink href="/abc-conjecture/szpiro-and-the-frey-curve">abc Conjecture: Szpiro and the Frey Curve</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Strip the Level"
        intro="If the curve is modular, it has a form whose level is the conductor. Ribet’s theorem lets you remove a prime from the level whenever p divides that prime’s exponent in the discriminant. Start with a supposed solution, then try real sums."
        demo={<LevelStripper />}
        minHeight={820}
      >
        <Theorem accent="emerald" name="Ribet, proved 1986, published 1990; semistable case">
          Let E be a semistable elliptic curve that is modular, and p ≥ 3 a prime for which the p-torsion of E is irreducible. Then the p-torsion of E also comes from a form of weight 2 whose level is the product of the primes q
          dividing the conductor for which p does not divide the exponent of q in the minimal discriminant.
        </Theorem>
        <DeepDive title="What “the p-torsion comes from a form” means" accentColor="emerald">
          <p>
            The points of E whose p-th multiple is zero form a small grid of p² points. Symmetries of the algebraic numbers, the elements of the Galois group, shuffle this grid. For each good prime q there is a shuffle whose trace is a<sub>q</sub> modulo p. So the p-torsion remembers the point counts, but only as remainders modulo p.
          </p>
          <p>
            Two different forms can agree modulo p. Ribet’s theorem says that when E looks better at a prime q than its conductor suggests, as seen through the p-torsion, there is another form that agrees with it modulo p and does without q in
            its level. The grid is <em>irreducible</em> when no line in it is carried to itself by all the shuffles. For Frey curves of solutions with p ≥ 5 this follows from Barry Mazur’s theorems of 1977 and 1978. For the
            grid itself see <ModuleLink href="/langlands-program/galois-representations">The Langlands Program: Galois Representations</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Nothing at Level 2"
        intro="How many forms are there at a given level? As many as there are holes in a certain surface. Glue the surface from its pieces and count."
        demo={<HolesOfX0 />}
        minHeight={860}
      >
        <TheoremProof
          accent="emerald"
          kind="Corollary"
          name="Frey, Serre, Ribet"
          statement={<>If every semistable elliptic curve over the rationals is modular, then Fermat’s Last Theorem is true for every prime exponent p ≥ 5.</>}
        >
          <p>
            Suppose aᵖ + bᵖ = cᵖ with no common factor and abc ≠ 0. Its Frey curve is semistable, so by assumption it is modular. Every odd prime q dividing abc has exponent 2p·v in the minimal discriminant, a multiple of p, and Ribet’s theorem removes them all. The
            exponent of 2 is 2p·v − 8, not a multiple of p, so 2 remains. There would be a cusp form of weight 2 and level 2. There is none, because the surface at level 2 is a sphere.
          </p>
        </TheoremProof>
        <Prose>
          The exponents 3 and 4 have proofs of their own, by Euler and Fermat, so this covers everything. In 1986 the one missing piece was the assumption.
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A sum A + B = C gives the curve y² = x(x − A)(x + B), whose bad primes divide ABC.</li>
          <li>For a solution of Fermat’s equation the curve would be semistable, with a discriminant that is almost a perfect 2p-th power.</li>
          <li>Ribet’s theorem removes from the level every prime whose exponent is a multiple of p. For a solution only 2 is left.</li>
          <li>There is no cusp form of weight 2 and level 2, since the modular curve of level 2 has no holes. The first one appears at level 11.</li>
          <li>So modularity for semistable curves implies Fermat’s Last Theorem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/wiles" className={LINK}>
            Wiles and the Modularity of Semistable Curves
          </Link>{' '}
          for the assumption, and{' '}
          <Link href="/fermats-last-theorem/two-worlds-that-match" className={LINK}>
            Two Worlds That Match
          </Link>{' '}
          for modular forms.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
