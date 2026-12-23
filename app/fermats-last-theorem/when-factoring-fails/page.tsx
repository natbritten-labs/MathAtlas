import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { TwoWays } from '@/components/Fermat/FactoringFails/TwoWays';
import { LameFactors } from '@/components/Fermat/FactoringFails/LameFactors';
import { ClassNumbers } from '@/components/Fermat/FactoringFails/ClassNumbers';

export const metadata: Metadata = {
  title: 'When Factoring Fails | Fermat’s Last Theorem | MathAtlas',
  description: 'In March 1847 Gabriel Lamé announced a proof of Fermat’s Last Theorem. See why it needed unique factorisation, and where that fails: first in Z[√−5], then at p = 23.',
};

export default function WhenFactoringFailsPage() {
  return (
    <FermatPageLayout slug="when-factoring-fails">
      <PageHeader title="When Factoring Fails" theme="emerald">
        <p>
          On 1 March 1847 Gabriel Lamé told the Paris Academy of Sciences that he had proved Fermat’s Last Theorem. His idea was sound: use p-th roots of 1 to split xᵖ + yᵖ into p factors. Joseph Liouville
          stood up after him and asked whether numbers of that kind factor into primes in only one way. Within weeks it was clear that they do not.
        </p>
      </PageHeader>

      <Part
        title="Six, Two Ways"
        intro="Take all numbers a + b√−5 with whole a and b. In this system 6 breaks into pieces that cannot be split any further, in two different ways. Try other numbers and other systems."
        demo={<TwoWays />}
        minHeight={760}
      >
        <Theorem accent="emerald" kind="Example">
          In ℤ[√−5], 6 = 2 · 3 = (1 + √−5)(1 − √−5), and none of the four factors can be split further.
        </Theorem>
        <Prose>
          This breaks the rule behind every descent: if two numbers with nothing in common multiply to a square, each is a square. Here 2 and 3 have no common factor and 2 · 3
          equals (1 + √−5)(1 − √−5), yet neither 2 nor 3 divides either factor on the right.
        </Prose>
      </Part>

      <Part
        title="Lamé’s Factors"
        intro="Let ζ be the point 1/p of the way round the circle. Then xᵖ + yᵖ = (x + y)(x + ζy)(x + ζ²y)…, with p factors. Multiply them one at a time and watch ζ disappear at the last step."
        demo={<LameFactors />}
        minHeight={840}
      >
        <Prose>
          The same splitting with p = 3 proves the case of{' '}
          <Link href="/fermats-last-theorem/cubes" className={LINK}>
            cubes
          </Link>
          , and it works there because factoring is unique. Lamé took it for granted in general. Augustin-Louis Cauchy pursued the idea too, and for some weeks both deposited sealed notes with the Academy. On 24 May Liouville read out a letter
          from Ernst Kummer in Breslau, who enclosed a paper he had published three years earlier. It showed that unique factorisation fails.
        </Prose>
      </Part>

      <Part
        title="The First Failure"
        intro="The class number measures how far a number system is from unique factorisation, and 1 means it holds. Each bar is Kummer’s first factor of it, computed here from his formula."
        demo={<ClassNumbers />}
        minHeight={900}
      >
        <DeepDive title="How 47 shows that 23 fails" accentColor="emerald">
          <p>
            If p-th roots of 1 gave unique factorisation, every prime q that leaves 1 when divided by p would be a product of p − 1 conjugate cyclotomic integers. For p = 23 and q = 47 there would be a number α whose 22 conjugates
            multiply to 47. Multiply only the 11 conjugates that correspond to squares modulo 23. The result lies in the smaller system built from √−23, so it has the form u + v(1 + √−23)/2, and multiplying it by its own conjugate gives
          </p>
          <Formula>u² + uv + 6v² = 47.</Formula>
          <p>
            For |v| ≥ 3 the left side is at least 23 · 9/4 = 51.75, so only v = 0, ±1 and ±2 are left, and none works. So 47 has no such α. Kummer did calculations of this kind by hand. Up to p = 19 there is no trouble, and at 23 it starts.
          </p>
        </DeepDive>
        <DeepDive title="Ideal numbers" accentColor="emerald">
          <p>
            Kummer did not give up on factoring. He found that the missing factors leave traces: one can say what it means for a number to be divisible by an “ideal prime number” even when no such number exists. With ideal numbers added, factorisation is unique again. Richard Dedekind later replaced them by sets of ordinary numbers, the
            ideals of modern algebra; see <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink>.
          </p>
          <p>
            Ideal numbers fall into finitely many classes, and the class number counts them. If p does not divide the class number, then an ideal number whose p-th power is an actual number is itself an actual number. That is enough to
            rescue Lamé’s step, and it leads to{' '}
            <Link href="/fermats-last-theorem/regular-primes" className={LINK}>
              regular primes
            </Link>
            .
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>In some number systems a number has several factorisations into pieces that cannot be split.</li>
          <li>With p-th roots of 1, xᵖ + yᵖ becomes a product of p factors.</li>
          <li>Lamé’s proof of 1847 assumed that those factors obey unique factorisation. It holds for p ≤ 19 and fails for every larger prime.</li>
          <li>The class number measures the failure, and at p = 23 it is 3.</li>
          <li>Kummer restored unique factorisation by adding ideal numbers, the origin of ideals in algebra.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/proof-techniques/when-proofs-go-wrong">When Proofs Go Wrong</ModuleLink> for other famous gaps.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
