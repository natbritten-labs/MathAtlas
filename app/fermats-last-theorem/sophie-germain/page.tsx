import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AuxiliaryClock } from '@/components/Fermat/Germain/AuxiliaryClock';
import { GermainTable } from '@/components/Fermat/Germain/GermainTable';
import { GrandPlan } from '@/components/Fermat/Germain/GrandPlan';

export const metadata: Metadata = {
  title: 'Sophie Germain’s Theorem | Fermat’s Last Theorem | MathAtlas',
  description: 'Germain’s test for a prime exponent: find an auxiliary prime, check two conditions on its clock, and half the problem is gone. With her table and her larger plan.',
};

export default function SophieGermainPage() {
  return (
    <FermatPageLayout slug="sophie-germain">
      <PageHeader title="Sophie Germain’s Theorem" theme="emerald">
        <p>
          Early proofs dealt with one exponent at a time. Around 1819 Sophie Germain found the first argument that works on many exponents at once. For a prime p she looks for a second prime q that keeps the p-th
          powers well apart. If one exists, any solution must hide a factor of p² in x, y or z.
        </p>
      </PageHeader>

      <Part
        title="The Test on a Clock"
        intro="Take a clock with q = 2kp + 1 hours, where q is prime. Only a few hours are p-th powers. Germain asks that no two of them be neighbours, and that p itself not be one of them."
        demo={<AuxiliaryClock />}
        minHeight={940}
      >
        <TheoremProof
          accent="emerald"
          name="Sophie Germain"
          statement={
            <>
              Let p be an odd prime. Suppose there is a prime q such that (1) no two non-zero p-th powers modulo q differ by 1, and (2) p is not a p-th power modulo q. Then in any solution of xᵖ + yᵖ = zᵖ, one of
              x, y, z is divisible by p².
            </>
          }
        >
          <p>
            The first condition does this much at once. If q divided none of x, y, z, we could divide xᵖ + yᵖ ≡ zᵖ by xᵖ and get 1 + (y/x)ᵖ ≡ (z/x)ᵖ, two neighbouring p-th powers. So q divides one of
            the three. The rest of the argument splits xᵖ + yᵖ into x + y and a cofactor. If p divided none of the three, x + y, z − x and z − y would all be p-th powers, and following them modulo q
            would make p a p-th power too, against the second condition. A closer look at powers of p improves “divisible by p” to p².
          </p>
        </TheoremProof>
        <Prose>
          Since then the problem has been split in two. In <strong>case I</strong> the exponent p divides none of x, y, z, and in <strong>case II</strong> it divides one. Germain’s
          theorem settles case I. Case II is much harder, and her theorem says only that a solution there must involve p².
        </Prose>
      </Part>

      <Part
        title="Her Table, Continued"
        intro="One working clock is enough for each exponent. This table finds the first for every odd prime. Tap a tile to see the prime q and its powers."
        demo={<GermainTable />}
        minHeight={760}
      >
        <DeepDive title="Monsieur Le Blanc, and who got the credit" accentColor="emerald">
          <p>
            Women could not enrol at the École Polytechnique, which opened in Paris in 1794. Germain, then eighteen, obtained lecture notes and handed in work under the name of a former student, Antoine-Auguste Le Blanc. From
            1804 she used the same name in letters to Carl Friedrich Gauss about his <em>Disquisitiones Arithmeticae</em>. He learned who his correspondent was in 1807, and wrote back with evident admiration.
          </p>
          <p>
            Her theorem reached print in 1823, in a memoir by Adrien-Marie Legendre on Fermat’s problem. A footnote credits her with the proof and with the table of auxiliary primes for exponents below
            100. For a long time that footnote was all that most mathematicians knew of her number theory. When Reinhard Laubenbacher and David Pengelley studied her manuscripts and letters (<em>Historia Mathematica</em> 37, 2010),
            they found much more: a worked-out plan to prove the whole theorem, methods for checking the conditions that go beyond Legendre’s, and results usually credited to others.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="The Larger Plan"
        intro="Condition 1 by itself forces q to divide x, y or z. If infinitely many primes q satisfied it for one exponent, that exponent would be finished. Pick an exponent and look along the list."
        demo={<GrandPlan />}
        minHeight={680}
      >
        <Prose>
          Germain described this plan to Gauss in a letter of 12 May 1819. She already knew that the primes she had found forced any solution to consist of enormously large numbers. She also saw that the plan
          fails for exponent 3, and she never managed to make it work for another. It cannot be made to work: for every exponent the good primes run out, for a reason explained in{' '}
          <Link href="/fermats-last-theorem/clocks-are-not-enough" className={LINK}>
            Clocks Are Not Enough
          </Link>
          .
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An auxiliary prime q = 2kp + 1 has only 2k non-zero p-th powers, so they can be spread out on its clock.</li>
          <li>If no two are neighbours and p is not one of them, then case I of Fermat’s Last Theorem holds for p.</li>
          <li>Such a q turns up quickly for every prime anyone has tried, but it is not known that every prime has one.</li>
          <li>Germain also had a plan for the whole theorem. It needs infinitely many good primes for one exponent, and there are only finitely many.</li>
          <li>Legendre credited her in a footnote. Her manuscripts show that she had gone much further.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/number-theory">Number Theory</ModuleLink> for primes and modular arithmetic, and{' '}
          <Link href="/fermats-last-theorem/regular-primes" className={LINK}>
            Regular Primes
          </Link>{' '}
          for Kummer’s test, which covers both cases.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
